import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Grid,
  Stack, TextField, Typography,
} from '@mui/material';
import {
  Assessment, Autorenew, Download, LocalShipping, Inventory2,
  AssignmentReturn, Schedule, WarningAmber,
} from '@mui/icons-material';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as ChartTooltip, LineChart, Line, Legend,
} from 'recharts';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import { getMisDashboard } from '../services/api';

const today = dayjs().format('YYYY-MM-DD');
const monthStart = dayjs().startOf('month').format('YYYY-MM-DD');
const cardSx = { height: '100%', border: '1px solid #EAECF0', borderRadius: 3, boxShadow: '0 2px 8px rgba(16,24,40,0.04)' };
const number = (value) => Number(value || 0).toLocaleString('en-IN');

function MetricCard({ title, value, suffix = '', icon, color = '#475467', note }) {
  return (
    <Card sx={cardSx}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography sx={{ color: '#667085', fontSize: 13, fontWeight: 600 }}>{title}</Typography>
            <Typography sx={{ mt: 1, fontSize: 29, lineHeight: 1.2, fontWeight: 750, color: '#101828' }}>
              {value}{suffix}
            </Typography>
            {note && <Typography sx={{ mt: 0.75, fontSize: 11, color: '#98A2B3' }}>{note}</Typography>}
          </Box>
          <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2, bgcolor: color + '14', color }}>
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function MISDashboard() {
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMisDashboard(startDate, endDate);
      setData(response.data);
    } catch (err) {
      setError(err?.response?.data?.error || 'Unable to load MIS data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => { load(); }, [load]);

  const kpis = data?.kpis || {};
  const stockChart = useMemo(() => {
    const grouped = new Map();
    (data?.stockByLocation || []).forEach((row) => {
      grouped.set(row.location_name, (grouped.get(row.location_name) || 0) + Number(row.quantity || 0));
    });
    return [...grouped.entries()].map(([location, quantity]) => ({ location, quantity }));
  }, [data]);

  const exportWorkbook = () => {
    if (!data) return;
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
      { Metric: 'Challans', Value: kpis.challans },
      { Metric: 'Dispatched sets in selected period', Value: kpis.dispatchedSets },
      { Metric: 'Returned sets in selected period', Value: kpis.returnedSets },
      { Metric: 'Currently outstanding dispatched sets', Value: kpis.outstandingSets },
      { Metric: 'Average turnaround hours', Value: Number(kpis.averageTurnaroundHours || 0).toFixed(2) },
      { Metric: 'Exceptions', Value: kpis.exceptions },
      { Metric: 'Overdue dispatched challans (>24h)', Value: kpis.overdueChallans },
    ]), 'Executive Summary');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.customerSummary || []), 'Customer Summary');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.stockByLocation || []), 'Location Stock');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.dailyDispatch || []), 'Daily Dispatch');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.recentChallans || []), 'Challan Register');
    XLSX.writeFile(workbook, `UnoTrace-MIS-${startDate}-to-${endDate}.xlsx`);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1600, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Assessment sx={{ color: '#5B5BD6', fontSize: 28 }} />
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#101828' }}>Management Information System</Typography>
          </Stack>
          <Typography sx={{ mt: 0.75, color: '#667085', fontSize: 13 }}>
            Operational performance overview from existing RFID dispatch, return and inventory records.
          </Typography>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} alignItems="center">
          <TextField label="From" type="date" size="small" value={startDate} onChange={(e) => setStartDate(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField label="To" type="date" size="small" value={endDate} onChange={(e) => setEndDate(e.target.value)} InputLabelProps={{ shrink: true }} />
          <Button variant="outlined" startIcon={<Autorenew />} onClick={load} disabled={loading} sx={{ textTransform: 'none', minWidth: 105 }}>Refresh</Button>
          <Button variant="contained" startIcon={<Download />} onClick={exportWorkbook} disabled={!data} sx={{ textTransform: 'none', bgcolor: '#5B5BD6', minWidth: 120 }}>Export Excel</Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && !data ? (
        <Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
      ) : data && (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }} alignItems="center">
            <Chip size="small" label={`${data.period.startDate} to ${data.period.endDate}`} />
            <Typography sx={{ color: '#98A2B3', fontSize: 12 }}>Figures are based on recorded challan, container and component data.</Typography>
          </Stack>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Delivery Challans" value={number(kpis.challans)} icon={<LocalShipping />} color="#175CD3" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Sets Dispatched" value={number(kpis.dispatchedSets)} icon={<Inventory2 />} color="#5B5BD6" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Sets Returned" value={number(kpis.returnedSets)} icon={<AssignmentReturn />} color="#039855" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Outstanding Sets" value={number(kpis.outstandingSets)} icon={<Inventory2 />} color="#B54708" note="Current status: dispatched" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Average Turnaround" value={Number(kpis.averageTurnaroundHours || 0).toFixed(1)} suffix=" hrs" icon={<Schedule />} color="#175CD3" note="Returned sets with dispatch timestamps" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Exceptions" value={number(kpis.exceptions)} icon={<WarningAmber />} color="#D92D20" /></Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}><MetricCard title="Overdue Challans" value={number(kpis.overdueChallans)} icon={<WarningAmber />} color="#B54708" note="Dispatched over 24 hours ago" /></Grid>
          </Grid>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={cardSx}><CardContent sx={{ p: 2.5 }}>
                <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Daily Dispatch Trend</Typography>
                <Typography sx={{ color: '#667085', fontSize: 12, mb: 2 }}>Challans and distinct sets created in the selected period.</Typography>
                <Box sx={{ height: 300 }}>
                  {data.dailyDispatch?.length ? <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.dailyDispatch}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <ChartTooltip /><Legend />
                      <Line type="monotone" dataKey="challans" name="Challans" stroke="#5B5BD6" strokeWidth={3} />
                      <Line type="monotone" dataKey="sets" name="Sets" stroke="#12B76A" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer> : <Typography color="text.secondary" sx={{ pt: 12, textAlign: 'center' }}>No dispatch data for this period.</Typography>}
                </Box>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={cardSx}><CardContent sx={{ p: 2.5 }}>
                <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Current Component Stock by Location</Typography>
                <Typography sx={{ color: '#667085', fontSize: 12, mb: 2 }}>Physical component rows grouped by current location.</Typography>
                <Box sx={{ height: 300 }}>
                  {stockChart.length ? <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockChart} layout="vertical" margin={{ left: 15, right: 15 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="location" width={105} tick={{ fontSize: 11 }} />
                      <ChartTooltip />
                      <Bar dataKey="quantity" name="Components" fill="#12B76A" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer> : <Typography color="text.secondary" sx={{ pt: 12, textAlign: 'center' }}>No stock data available.</Typography>}
                </Box>
              </CardContent></Card>
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={cardSx}><CardContent sx={{ p: 2.5 }}>
                <Typography sx={{ fontWeight: 700, mb: 2 }}>Customer / Destination Summary</Typography>
                {(data.customerSummary || []).length ? data.customerSummary.map((row) => (
                  <Stack key={row.customer} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 1.25, borderBottom: '1px solid #F2F4F7' }}>
                    <Box><Typography sx={{ fontWeight: 600, fontSize: 13 }}>{row.customer}</Typography><Typography sx={{ color: '#98A2B3', fontSize: 11 }}>{number(row.challans)} challans</Typography></Box>
                    <Chip size="small" label={`${number(row.sets)} sets`} />
                  </Stack>
                )) : <Typography color="text.secondary">No customer movement in this period.</Typography>}
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={cardSx}><CardContent sx={{ p: 2.5 }}>
                <Typography sx={{ fontWeight: 700, mb: 2 }}>Recent Challan Register</Typography>
                <Box sx={{ overflowX: 'auto' }}>
                  <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', minWidth: 650 }}>
                    <Box component="thead"><Box component="tr" sx={{ textAlign: 'left', color: '#667085', fontSize: 11 }}>
                      {['Challan', 'From', 'To', 'Vehicle', 'Sets', 'Status', 'Created'].map((h) => <Box component="th" key={h} sx={{ p: 1, borderBottom: '1px solid #EAECF0' }}>{h}</Box>)}
                    </Box></Box>
                    <Box component="tbody">
                      {(data.recentChallans || []).map((row) => <Box component="tr" key={row.challan_no} sx={{ fontSize: 12 }}>
                        {[row.challan_no, row.from_location || '—', row.to_location || '—', row.vehicle_no || '—', number(row.sets), row.status || '—', row.created_at ? dayjs(row.created_at).format('DD MMM YY') : '—'].map((value, index) => <Box component="td" key={index} sx={{ p: 1, borderBottom: '1px solid #F2F4F7', whiteSpace: 'nowrap' }}>{value}</Box>)}
                      </Box>)}
                    </Box>
                  </Box>
                  {!data.recentChallans?.length && <Typography color="text.secondary">No challans in this period.</Typography>}
                </Box>
              </CardContent></Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
