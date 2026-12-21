import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress,
  Divider, Grid, IconButton, LinearProgress, Stack as MuiStack, TextField, Tooltip,
  Typography, FormControl, InputLabel, MenuItem, Select,
} from '@mui/material';
import {
  AssessmentRounded, AutorenewRounded, DownloadRounded, LocalShippingRounded,
  Inventory2Rounded, AssignmentReturnRounded, ScheduleRounded,
  WarningAmberRounded, ArrowOutwardRounded, CalendarMonthRounded,
  MoreHorizRounded, TrendingUpRounded, BusinessRounded, RefreshRounded,
} from '@mui/icons-material';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as ChartTooltip, LineChart, Line, Legend, PieChart, Pie, Cell,
} from 'recharts';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import { getMisDashboard } from '../services/api';

// MUI Stack no longer forwards layout props in this app's current MUI version.
// Normalize them into sx so they are applied as CSS and never reach the DOM.
const Stack = React.forwardRef(function DashboardStack(
  { alignItems, justifyContent, flexWrap, sx, ...props }, ref
) {
  return (
    <MuiStack
      ref={ref}
      {...props}
      sx={[{ alignItems, justifyContent, flexWrap }, ...(Array.isArray(sx) ? sx : [sx || {}])]}
    />
  );
});

const today = dayjs().format('YYYY-MM-DD');
const monthStart = dayjs().startOf('month').format('YYYY-MM-DD');
const palette = {
  ink: '#172B4D', muted: '#66758B', faint: '#91A0B5', border: '#E7ECF3',
  canvas: '#F4F7FB', navy: '#132744', blue: '#3977D5', teal: '#159B8A',
  amber: '#D99126', red: '#D45B62', purple: '#7665C8',
};
const number = (value) => Number(value || 0).toLocaleString('en-IN');
const cardSx = {
  height: '100%', border: `1px solid ${palette.border}`, borderRadius: '14px',
  boxShadow: '0 2px 10px rgba(20, 42, 74, 0.035)', bgcolor: '#FFFFFF',
  backgroundImage: 'none',
};
const sectionTitle = { color: palette.ink, fontSize: 15, fontWeight: 750, letterSpacing: '-0.2px' };
const sectionSub = { color: palette.muted, fontSize: 11.5, mt: 0.45 };

function SectionHeading({ title, subtitle, action }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 2 }}>
      <Box>
        <Typography sx={sectionTitle}>{title}</Typography>
        {subtitle && <Typography sx={sectionSub}>{subtitle}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

function MetricCard({ title, value, note, icon, color, tag }) {
  return (
    <Card sx={{ ...cardSx, transition: 'transform .18s ease, box-shadow .18s ease', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 22px rgba(20,42,74,.08)' } }}>
      <CardContent sx={{ p: '18px !important' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography sx={{ fontSize: 11.5, color: palette.muted, fontWeight: 700, letterSpacing: '.35px', textTransform: 'uppercase' }}>{title}</Typography>
          <Avatar variant="rounded" sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: `${color}14`, color }}>
            {icon}
          </Avatar>
        </Stack>
        <Typography sx={{ mt: 1.5, color: palette.ink, fontSize: { xs: 25, md: 29 }, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-1px', fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 1.1, minHeight: 18 }}>
          {tag && <Chip size="small" label={tag} sx={{ height: 20, fontSize: 10, fontWeight: 700, bgcolor: `${color}12`, color, borderRadius: '6px' }} />}
          <Typography sx={{ color: palette.faint, fontSize: 10.5 }}>{note}</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

function Panel({ children, sx = {} }) {
  return <Card sx={{ ...cardSx, ...sx }}><CardContent sx={{ p: { xs: 2, md: 2.5 } }}>{children}</CardContent></Card>;
}

function StatusChip({ status }) {
  const value = String(status || '—').toLowerCase();
  const returned = value.includes('return') || value.includes('complete');
  const pending = value.includes('dispatch') || value.includes('transit') || value.includes('pending');
  const color = returned ? '#16866F' : pending ? '#B7791F' : '#64748B';
  const bg = returned ? '#E8F6F2' : pending ? '#FFF5E5' : '#F0F3F7';
  return <Chip size="small" label={status || '—'} sx={{ height: 23, bgcolor: bg, color, fontSize: 10.5, fontWeight: 700, borderRadius: '6px', textTransform: 'capitalize' }} />;
}

export default function MISDashboard() {
  const [startDate, setStartDate] = useState(monthStart);
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [componentLocation, setComponentLocation] = useState('all');

  const load = useCallback(async () => {
    if (startDate && endDate && startDate > endDate) {
      setError('The start date must be earlier than or equal to the end date.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await getMisDashboard(startDate, endDate);
      setData(response.data);
      setLastUpdated(new Date());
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

  const componentLocations = data?.componentStructure || [];
  const selectedComponentLocations = componentLocation === 'all' ? componentLocations
    : componentLocations.filter(row => String(row.location_id) === String(componentLocation));
  const componentTotals = selectedComponentLocations.reduce((totals, location) => {
    totals.dcGenerated += Number(location.dc_generated || 0);
    (location.components || []).forEach(component => {
      totals.inward += Number(component.inward || 0);
      totals.outward += Number(component.outward || 0);
      totals.stock += Number(component.stock || 0);
    });
    return totals;
  }, { dcGenerated: 0, inward: 0, outward: 0, stock: 0 });
  const componentStockChart = (() => {
    const grouped = new Map();
    selectedComponentLocations.forEach(location => (location.components || []).forEach(component => {
      if (component.component_type !== 'Layer Pad') grouped.set(component.component_type,
        (grouped.get(component.component_type) || 0) + Number(component.stock || 0));
    }));
    return [...grouped.entries()].map(([name, value]) => ({ name, value })).filter(row => row.value > 0);
  })();
  const componentColors = [palette.blue, palette.teal, palette.purple, palette.amber, '#5E91B9', '#8D9AAF'];

  const exportWorkbook = () => {
    if (!data) return;
    const workbook = XLSX.utils.book_new();
    const summaryRows = [
      { Metric: 'Delivery Challans', Value: kpis.challans },
      { Metric: 'Sets Dispatched in Selected Period', Value: kpis.dispatchedSets },
      { Metric: 'Sets Returned in Selected Period', Value: kpis.returnedSets },
      { Metric: 'Currently Outstanding Sets', Value: kpis.outstandingSets },
      { Metric: 'Average Turnaround Hours', Value: Number(kpis.averageTurnaroundHours || 0).toFixed(2) },
      { Metric: 'Exceptions', Value: kpis.exceptions },
      { Metric: 'Overdue Dispatched Challans (>24h)', Value: kpis.overdueChallans },
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), 'Executive Summary');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.customerSummary || []), 'Customer Summary');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.stockByLocation || []), 'Location Stock');
    const componentRows = [['Location', 'Component', 'DC Generated', 'Inward', 'Outward', 'Current Stock']];
    const subtotalRows = [];
    selectedComponentLocations.forEach(location => {
      const first = componentRows.length + 1;
      (location.components || []).forEach(component => componentRows.push([
        location.location_name, component.component_type, '', Number(component.inward || 0),
        Number(component.outward || 0), Number(component.stock || 0),
      ]));
      const last = componentRows.length;
      const subtotal = componentRows.length + 1;
      componentRows.push([location.location_name + ' TOTAL', '', Number(location.dc_generated || 0),
        { f: `SUM(D${first}:D${last})` }, { f: `SUM(E${first}:E${last})` },
        { f: `SUM(F${first}:F${last})` }]);
      subtotalRows.push(subtotal);
    });
    componentRows.push(['GRAND TOTAL', '',
      { f: subtotalRows.map(row => `C${row}`).join('+') || '0' },
      { f: subtotalRows.map(row => `D${row}`).join('+') || '0' },
      { f: subtotalRows.map(row => `E${row}`).join('+') || '0' },
      { f: subtotalRows.map(row => `F${row}`).join('+') || '0' }]);
    const componentSheet = XLSX.utils.aoa_to_sheet(componentRows);
    componentSheet['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 16 }];
    componentSheet['!autofilter'] = { ref: `A1:F${componentRows.length}` };
    XLSX.utils.book_append_sheet(workbook, componentSheet, 'Component Structure');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.dailyDispatch || []), 'Daily Dispatch');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data.recentChallans || []), 'Challan Register');
    XLSX.writeFile(workbook, `UnoTrace-MIS-${startDate}-to-${endDate}.xlsx`);
  };

  const setPreset = (days) => {
    setStartDate(dayjs().subtract(days - 1, 'day').format('YYYY-MM-DD'));
    setEndDate(today);
  };

  const totalStock = stockChart.reduce((sum, row) => sum + row.quantity, 0);
  const totalCustomerSets = (data?.customerSummary || []).reduce((sum, row) => sum + Number(row.sets || 0), 0);

  return (
    <Box sx={{ mx: 'auto', maxWidth: 1720, color: palette.ink }}>
      {/* Executive header */}
      <Box sx={{
        position: 'relative', overflow: 'hidden', mb: 2.5, p: { xs: 2.5, md: 3.25 },
        borderRadius: '16px', color: '#FFFFFF',
        background: 'linear-gradient(112deg, #142B4B 0%, #1C4168 62%, #285B86 100%)',
        '&:after': { content: '""', position: 'absolute', width: 310, height: 310, borderRadius: '50%', border: '1px solid rgba(255,255,255,.09)', right: -80, top: -180, boxShadow: '0 0 0 35px rgba(255,255,255,.025), 0 0 0 75px rgba(255,255,255,.02)' },
      }}>
        <Stack direction={{ xs: 'column', lg: 'row' }} alignItems={{ xs: 'stretch', lg: 'center' }} justifyContent="space-between" spacing={2.5} sx={{ position: 'relative', zIndex: 1 }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <AssessmentRounded sx={{ color: '#9CC7FF', fontSize: 21 }} />
              <Typography sx={{ color: '#B9D2EE', fontSize: 10.5, fontWeight: 800, letterSpacing: '1.5px' }}>UNOSTAR VALUE CHAIN  /  INTELLIGENCE</Typography>
            </Stack>
            <Typography sx={{ fontSize: { xs: 23, md: 29 }, fontWeight: 800, letterSpacing: '-.8px', lineHeight: 1.2 }}>Management Information System</Typography>
            <Typography sx={{ mt: 0.75, color: '#C4D4E6', fontSize: 12.5, maxWidth: 600 }}>
              A consolidated view of dispatch performance, asset circulation and operational exceptions.
            </Typography>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 2 }}>
              <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#5BE0B4', boxShadow: '0 0 0 4px rgba(91,224,180,.13)' }} />
              <Typography sx={{ color: '#D5E5F4', fontSize: 10.5 }}>Live data from the RFID operations system</Typography>
              {lastUpdated && <Typography sx={{ color: '#9FB7D0', fontSize: 10.5 }}>· Updated {dayjs(lastUpdated).format('DD MMM, hh:mm A')}</Typography>}
            </Stack>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.1} alignItems={{ xs: 'stretch', sm: 'center' }}>
            <TextField label="From date" type="date" size="small" value={startDate} onChange={(e) => setStartDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }} sx={{ width: { xs: '100%', sm: 150 }, '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,.08)', borderRadius: '9px', '& fieldset': { borderColor: 'rgba(255,255,255,.24)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,.5)' } }, '& .MuiInputLabel-root': { color: '#B9D2EE' }, '& input::-webkit-calendar-picker-indicator': { filter: 'invert(1)' } }} />
            <TextField label="To date" type="date" size="small" value={endDate} onChange={(e) => setEndDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }} sx={{ width: { xs: '100%', sm: 150 }, '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,.08)', borderRadius: '9px', '& fieldset': { borderColor: 'rgba(255,255,255,.24)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,.5)' } }, '& .MuiInputLabel-root': { color: '#B9D2EE' }, '& input::-webkit-calendar-picker-indicator': { filter: 'invert(1)' } }} />
            <Button onClick={load} disabled={loading} startIcon={loading ? <CircularProgress size={14} color="inherit" /> : <RefreshRounded />}
              sx={{ height: 40, px: 2, borderRadius: '9px', color: palette.navy, bgcolor: '#FFFFFF', fontSize: 11.5, fontWeight: 750, textTransform: 'none', whiteSpace: 'nowrap', '&:hover': { bgcolor: '#EAF2FC' } }}>
              Refresh data
            </Button>
            <Button onClick={exportWorkbook} disabled={!data} startIcon={<DownloadRounded />}
              sx={{ height: 40, px: 2, borderRadius: '9px', color: '#FFFFFF', border: '1px solid rgba(255,255,255,.3)', bgcolor: 'rgba(255,255,255,.08)', fontSize: 11.5, fontWeight: 750, textTransform: 'none', whiteSpace: 'nowrap', '&:hover': { bgcolor: 'rgba(255,255,255,.16)' } }}>
              Export Excel
            </Button>
          </Stack>
        </Stack>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} sx={{ mb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <CalendarMonthRounded sx={{ color: palette.muted, fontSize: 17 }} />
          <Typography sx={{ fontSize: 11.5, color: palette.muted, fontWeight: 700 }}>
            REPORTING PERIOD  <Box component="span" sx={{ color: palette.ink, ml: 0.5 }}>{dayjs(startDate).format('DD MMM YYYY')} - {dayjs(endDate).format('DD MMM YYYY')}</Box>
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5}>
          {[['7D', 7], ['30D', 30], ['90D', 90]].map(([label, days]) => (
            <Button key={label} size="small" onClick={() => setPreset(days)} sx={{ minWidth: 38, px: 1, py: 0.35, borderRadius: '6px', color: palette.muted, bgcolor: '#FFFFFF', border: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 750, '&:hover': { bgcolor: '#EDF3FA' } }}>{label}</Button>
          ))}
        </Stack>
      </Stack>

      {loading && !data ? (
        <Box sx={{ p: 8, textAlign: 'center', bgcolor: '#fff', border: `1px solid ${palette.border}`, borderRadius: 3 }}>
          <CircularProgress size={28} />
          <Typography sx={{ mt: 1.5, color: palette.muted, fontSize: 12 }}>Loading operational intelligence…</Typography>
        </Box>
      ) : data && (
        <>
          {loading && <LinearProgress sx={{ mb: 1.5, borderRadius: 2, height: 3 }} />}
          <SectionHeading title="Executive overview" subtitle="Key operational indicators for the selected reporting period." />
          <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 12, sm: 6, xl: 3 }}><MetricCard title="Delivery challans" value={number(kpis.challans)} icon={<LocalShippingRounded fontSize="small" />} color={palette.blue} note="Created in selected period" tag="DISPATCH" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 3 }}><MetricCard title="Sets dispatched" value={number(kpis.dispatchedSets)} icon={<Inventory2Rounded fontSize="small" />} color={palette.purple} note="Linked challan set movements" tag="OUTBOUND" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 3 }}><MetricCard title="Sets returned" value={number(kpis.returnedSets)} icon={<AssignmentReturnRounded fontSize="small" />} color={palette.teal} note="Completed returns in period" tag="INBOUND" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 3 }}><MetricCard title="Outstanding sets" value={number(kpis.outstandingSets)} icon={<Inventory2Rounded fontSize="small" />} color={palette.amber} note="Current dispatched status" tag="IN CIRCULATION" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 4 }}><MetricCard title="Average turnaround" value={Number(kpis.averageTurnaroundHours || 0).toFixed(1) + ' hrs'} icon={<ScheduleRounded fontSize="small" />} color={palette.blue} note="Returned sets with dispatch timestamps" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 4 }}><MetricCard title="Operational exceptions" value={number(kpis.exceptions)} icon={<WarningAmberRounded fontSize="small" />} color={palette.red} note="Recorded during selected period" /></Grid>
            <Grid size={{ xs: 12, sm: 6, xl: 4 }}><MetricCard title="Overdue challans" value={number(kpis.overdueChallans)} icon={<ScheduleRounded fontSize="small" />} color={palette.amber} note="Currently dispatched over 24 hours" /></Grid>
          </Grid>

          <Panel sx={{ mb: 2 }}>
            <SectionHeading title="Component Structure" subtitle="Component movement and current stock by location for the selected reporting period."
              action={<Chip size="small" label="COMPONENT REGISTER" sx={{ bgcolor: '#EEF4FC', color: palette.blue, fontWeight: 800, fontSize: 9.5, borderRadius: '5px' }} />} />
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" spacing={1.25} sx={{ mb: 1.5 }}>
              <Stack direction="row" flexWrap="wrap" spacing={1}>
                {[
                  ['DC Generated', componentTotals.dcGenerated, palette.blue],
                  ['Inward', componentTotals.inward, palette.teal],
                  ['Outward', componentTotals.outward, palette.amber],
                  ['Total Component Stock', componentTotals.stock, palette.ink],
                ].map(([label, value, color]) => (
                  <Box key={label} sx={{ minWidth: 112, px: 1.35, py: 1, bgcolor: '#F6F8FB', border: `1px solid ${palette.border}`, borderRadius: '9px' }}>
                    <Typography sx={{ color: palette.muted, fontSize: 9.5, fontWeight: 750, textTransform: 'uppercase', letterSpacing: '.35px' }}>{label}</Typography>
                    <Typography sx={{ color, fontSize: 20, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{number(value)}</Typography>
                  </Box>
                ))}
              </Stack>
              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 190 } }}>
                <InputLabel id="component-location-label">Location</InputLabel>
                <Select labelId="component-location-label" label="Location" value={componentLocation} onChange={event => setComponentLocation(event.target.value)}>
                  <MenuItem value="all">All locations</MenuItem>
                  {componentLocations.map(location => <MenuItem key={location.location_id} value={String(location.location_id)}>{location.location_name}</MenuItem>)}
                </Select>
              </FormControl>
            </Stack>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, xl: 8 }}>
                <Box sx={{ overflowX: 'auto', border: `1px solid ${palette.border}`, borderRadius: '9px' }}>
                  <Box component="table" sx={{ width: '100%', minWidth: 620, borderCollapse: 'collapse' }}>
                    <Box component="thead"><Box component="tr" sx={{ bgcolor: '#F3F6FA' }}>
                      {['LOCATION / COMPONENT', 'DC GENERATED', 'INWARD', 'OUTWARD', 'CURRENT STOCK'].map(label => (
                        <Box component="th" key={label} sx={{ p: '10px 9px', textAlign: label === 'LOCATION / COMPONENT' ? 'left' : 'right', color: palette.muted, fontSize: 9, letterSpacing: '.45px', fontWeight: 800, whiteSpace: 'nowrap', borderBottom: `1px solid ${palette.border}` }}>{label}</Box>
                      ))}
                    </Box></Box>
                    <Box component="tbody">
                      {selectedComponentLocations.map(location => {
                        const subtotal = (location.components || []).reduce((sum, row) => ({
                          inward: sum.inward + Number(row.inward || 0), outward: sum.outward + Number(row.outward || 0),
                          stock: sum.stock + Number(row.stock || 0),
                        }), { inward: 0, outward: 0, stock: 0 });
                        return <React.Fragment key={location.location_id}>
                          <Box component="tr" sx={{ bgcolor: '#F8FAFD' }}>
                            <Box component="td" sx={{ p: '9px', color: palette.ink, fontSize: 11, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{location.location_name}</Box>
                            <Box component="td" sx={{ p: '9px', textAlign: 'right', color: palette.blue, fontSize: 11, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{number(location.dc_generated)}</Box>
                            <Box component="td" colSpan={3} sx={{ p: '9px', textAlign: 'right', color: palette.faint, fontSize: 9.5, borderBottom: `1px solid ${palette.border}` }}>Distinct challans created at this location</Box>
                          </Box>
                          {(location.components || []).map(component => <Box component="tr" key={component.component_type}>
                            <Box component="td" sx={{ p: '8px 9px 8px 18px', color: palette.muted, fontSize: 10.5, borderBottom: `1px solid ${palette.border}` }}>{component.component_type}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.faint, fontSize: 10.5, borderBottom: `1px solid ${palette.border}` }}>—</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.teal, fontSize: 10.5, borderBottom: `1px solid ${palette.border}` }}>{number(component.inward)}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.amber, fontSize: 10.5, borderBottom: `1px solid ${palette.border}` }}>{number(component.outward)}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.ink, fontSize: 10.5, fontWeight: 750, borderBottom: `1px solid ${palette.border}` }}>{number(component.stock)}</Box>
                          </Box>)}
                          <Box component="tr" sx={{ bgcolor: '#F8FAFD' }}>
                            <Box component="td" sx={{ p: '8px 9px', color: palette.ink, fontSize: 10, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{location.location_name} TOTAL</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.blue, fontSize: 10, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{number(location.dc_generated)}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.teal, fontSize: 10, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{number(subtotal.inward)}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.amber, fontSize: 10, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{number(subtotal.outward)}</Box>
                            <Box component="td" sx={{ p: '8px 9px', textAlign: 'right', color: palette.ink, fontSize: 10, fontWeight: 800, borderBottom: `1px solid ${palette.border}` }}>{number(subtotal.stock)}</Box>
                          </Box>
                        </React.Fragment>;
                      })}
                      <Box component="tr" sx={{ bgcolor: '#EAF1F9' }}>
                        <Box component="td" sx={{ p: '10px 9px', color: palette.ink, fontSize: 10.5, fontWeight: 900 }}>GRAND TOTAL</Box>
                        <Box component="td" sx={{ p: '10px 9px', textAlign: 'right', color: palette.blue, fontSize: 10.5, fontWeight: 900 }}>{number(componentTotals.dcGenerated)}</Box>
                        <Box component="td" sx={{ p: '10px 9px', textAlign: 'right', color: palette.teal, fontSize: 10.5, fontWeight: 900 }}>{number(componentTotals.inward)}</Box>
                        <Box component="td" sx={{ p: '10px 9px', textAlign: 'right', color: palette.amber, fontSize: 10.5, fontWeight: 900 }}>{number(componentTotals.outward)}</Box>
                        <Box component="td" sx={{ p: '10px 9px', textAlign: 'right', color: palette.ink, fontSize: 10.5, fontWeight: 900 }}>{number(componentTotals.stock)}</Box>
                      </Box>
                    </Box>
                  </Box>
                  {!selectedComponentLocations.length && <Typography sx={{ p: 3, color: palette.faint, fontSize: 11, textAlign: 'center' }}>No component data is available for this location.</Typography>}
                </Box>
              </Grid>
              <Grid size={{ xs: 12, xl: 4 }}>
                <Typography sx={{ color: palette.ink, fontSize: 12, fontWeight: 750, mb: 0.5 }}>Current stock distribution</Typography>
                <Typography sx={{ color: palette.muted, fontSize: 10.5, mb: 1 }}>Physical RFID assets by component type</Typography>
                <Box sx={{ height: 205 }}>
                  {componentStockChart.length ? <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={componentStockChart} dataKey="value" nameKey="name" cx="50%" cy="48%" outerRadius={72} innerRadius={35} paddingAngle={2}>
                        {componentStockChart.map((entry, index) => <Cell key={entry.name} fill={componentColors[index % componentColors.length]} />)}
                      </Pie>
                      <ChartTooltip formatter={(value, name) => [number(value), name]} contentStyle={{ border: `1px solid ${palette.border}`, borderRadius: 8, fontSize: 10.5 }} />
                      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, color: palette.muted }} />
                    </PieChart>
                  </ResponsiveContainer> : <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}><Typography sx={{ color: palette.faint, fontSize: 11 }}>No physical stock available.</Typography></Box>}
                </Box>
                <Typography sx={{ color: palette.faint, fontSize: 9.5, mt: 0.5 }}>Layer Pads are virtual and excluded from the physical stock chart.</Typography>
              </Grid>
            </Grid>
          </Panel>

          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, xl: 7 }}>
              <Panel>
                <SectionHeading title="Dispatch activity" subtitle="Daily challan and set movement volume." action={<Chip size="small" label="TREND" sx={{ bgcolor: '#EEF4FC', color: palette.blue, fontWeight: 800, fontSize: 9.5, borderRadius: '5px' }} />} />
                <Box sx={{ height: 285 }}>
                  {data.dailyDispatch?.length ? <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.dailyDispatch} margin={{ top: 8, right: 10, left: -18, bottom: 2 }}>
                      <CartesianGrid stroke="#EDF1F6" strokeDasharray="3 4" vertical={false} />
                      <XAxis dataKey="day" tickFormatter={(v) => dayjs(v).format('DD MMM')} axisLine={false} tickLine={false} tick={{ fill: '#8997AA', fontSize: 10 }} dy={9} minTickGap={22} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#8997AA', fontSize: 10 }} />
                      <ChartTooltip contentStyle={{ border: '1px solid #E7ECF3', borderRadius: 9, boxShadow: '0 8px 24px rgba(20,42,74,.1)', fontSize: 11 }} labelFormatter={(v) => dayjs(v).format('DD MMM YYYY')} />
                      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10.5, color: palette.muted, paddingTop: 12 }} />
                      <Line type="monotone" dataKey="challans" name="Challans" stroke={palette.blue} strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                      <Line type="monotone" dataKey="sets" name="Sets" stroke={palette.teal} strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    </LineChart>
                  </ResponsiveContainer> : <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}><Typography sx={{ color: palette.faint, fontSize: 12 }}>No dispatch activity recorded for this period.</Typography></Box>}
                </Box>
              </Panel>
            </Grid>
            <Grid size={{ xs: 12, xl: 5 }}>
              <Panel>
                <SectionHeading title="Component distribution" subtitle="Current component stock by location." action={<Tooltip title="Current stock snapshot"><IconButton size="small"><MoreHorizRounded fontSize="small" /></IconButton></Tooltip>} />
                <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mb: 1 }}>
                  <Typography sx={{ color: palette.ink, fontSize: 26, fontWeight: 800, letterSpacing: '-.7px' }}>{number(totalStock)}</Typography>
                  <Typography sx={{ color: palette.muted, fontSize: 10.5 }}>components across {stockChart.length} locations</Typography>
                </Stack>
                <Box sx={{ height: 230 }}>
                  {stockChart.length ? <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockChart} layout="vertical" margin={{ top: 2, right: 12, left: 8, bottom: 2 }} barCategoryGap={15}>
                      <CartesianGrid stroke="#EDF1F6" strokeDasharray="3 4" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#8997AA', fontSize: 10 }} />
                      <YAxis type="category" dataKey="location" width={100} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 10.5 }} />
                      <ChartTooltip contentStyle={{ border: '1px solid #E7ECF3', borderRadius: 9, fontSize: 11 }} />
                      <Bar dataKey="quantity" name="Components" fill={palette.teal} radius={[0, 5, 5, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer> : <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}><Typography sx={{ color: palette.faint, fontSize: 12 }}>No location stock available.</Typography></Box>}
                </Box>
              </Panel>
            </Grid>
          </Grid>

          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, xl: 4 }}>
              <Panel sx={{ minHeight: 320 }}>
                <SectionHeading title="Destination performance" subtitle="Challan and set volumes by destination." action={<BusinessRounded sx={{ color: palette.faint, fontSize: 19 }} />} />
                <Stack direction="row" spacing={2} sx={{ mb: 1.5 }}>
                  <Box><Typography sx={{ color: palette.faint, fontSize: 9.5, fontWeight: 800, letterSpacing: '.5px' }}>DESTINATIONS</Typography><Typography sx={{ color: palette.ink, fontSize: 22, fontWeight: 800 }}>{(data.customerSummary || []).length}</Typography></Box>
                  <Divider orientation="vertical" flexItem />
                  <Box><Typography sx={{ color: palette.faint, fontSize: 9.5, fontWeight: 800, letterSpacing: '.5px' }}>SETS MOVED</Typography><Typography sx={{ color: palette.ink, fontSize: 22, fontWeight: 800 }}>{number(totalCustomerSets)}</Typography></Box>
                </Stack>
                <Stack spacing={1.6}>
                  {(data.customerSummary || []).slice(0, 6).map((row, index) => {
                    const share = totalCustomerSets ? Math.round((Number(row.sets || 0) / totalCustomerSets) * 100) : 0;
                    return <Box key={row.customer}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.55 }}>
                        <Typography sx={{ color: palette.ink, fontSize: 11.5, fontWeight: 650 }}>{row.customer}</Typography>
                        <Typography sx={{ color: palette.muted, fontSize: 10.5, fontWeight: 700 }}>{number(row.sets)} <Box component="span" sx={{ color: palette.faint, fontWeight: 500 }}>sets</Box></Typography>
                      </Stack>
                      <Box sx={{ height: 6, borderRadius: 8, bgcolor: '#EEF2F7', overflow: 'hidden' }}>
                        <Box sx={{ width: `${share}%`, height: '100%', borderRadius: 8, bgcolor: [palette.blue, palette.teal, palette.purple, '#D49A42', '#5E91B9', '#8D9AAF'][index % 6], transition: 'width .35s ease' }} />
                      </Box>
                      <Typography sx={{ color: palette.faint, fontSize: 9.5, mt: 0.35 }}>{number(row.challans)} challans · {share}% of sets</Typography>
                    </Box>;
                  })}
                  {!data.customerSummary?.length && <Typography sx={{ color: palette.faint, fontSize: 12 }}>No destination activity in this period.</Typography>}
                </Stack>
              </Panel>
            </Grid>
            <Grid size={{ xs: 12, xl: 8 }}>
              <Panel sx={{ minHeight: 320 }}>
                <SectionHeading title="Recent delivery challans" subtitle="Latest challan records within the selected reporting period." action={<Chip size="small" label={`${data.recentChallans?.length || 0} records`} sx={{ bgcolor: '#F0F3F7', color: palette.muted, fontSize: 10, fontWeight: 700 }} />} />
                <Box sx={{ overflowX: 'auto' }}>
                  <Box component="table" sx={{ width: '100%', minWidth: 650, borderCollapse: 'separate', borderSpacing: 0 }}>
                    <Box component="thead">
                      <Box component="tr">
                        {['CHALLAN', 'MOVEMENT', 'VEHICLE', 'SETS', 'STATUS', 'DATE'].map((heading) => (
                          <Box component="th" key={heading} sx={{ textAlign: 'left', p: '10px 9px', color: palette.faint, fontSize: 9, letterSpacing: '.65px', fontWeight: 800, borderBottom: `1px solid ${palette.border}`, whiteSpace: 'nowrap' }}>{heading}</Box>
                        ))}
                      </Box>
                    </Box>
                    <Box component="tbody">
                      {(data.recentChallans || []).map((row, index) => (
                        <Box component="tr" key={row.challan_no || index} sx={{ '&:hover': { bgcolor: '#F8FAFD' } }}>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}`, color: palette.blue, fontSize: 11.5, fontWeight: 750, whiteSpace: 'nowrap' }}>{row.challan_no || '—'}</Box>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}`, minWidth: 150 }}>
                            <Typography sx={{ color: palette.ink, fontSize: 10.5, fontWeight: 650 }}>{row.from_location || '—'}</Typography>
                            <Typography sx={{ color: palette.faint, fontSize: 10 }}>to {row.to_location || '—'}</Typography>
                          </Box>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}`, color: palette.muted, fontSize: 10.5, whiteSpace: 'nowrap' }}>{row.vehicle_no || '—'}</Box>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}`, color: palette.ink, fontSize: 11, fontWeight: 750 }}>{number(row.sets)}</Box>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}` }}><StatusChip status={row.status} /></Box>
                          <Box component="td" sx={{ p: '12px 9px', borderBottom: `1px solid ${palette.border}`, color: palette.muted, fontSize: 10.5, whiteSpace: 'nowrap' }}>{row.created_at ? dayjs(row.created_at).format('DD MMM YY') : '—'}</Box>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                  {!data.recentChallans?.length && <Box sx={{ py: 5, textAlign: 'center' }}><Typography sx={{ color: palette.faint, fontSize: 12 }}>No challans found for this reporting period.</Typography></Box>}
                </Box>
              </Panel>
            </Grid>
          </Grid>

          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1} sx={{ px: 0.5, pb: 1 }}>
            <Typography sx={{ color: palette.faint, fontSize: 10 }}>UnoTrace MIS · Figures are derived from recorded challan, container and component data.</Typography>
            <Typography sx={{ color: palette.faint, fontSize: 10 }}>Outstanding and stock figures represent current system status.</Typography>
          </Stack>
        </>
      )}
    </Box>
  );
}
