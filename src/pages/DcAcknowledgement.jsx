import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, CircularProgress, Divider,
  Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography
} from '@mui/material';
import {
  AssignmentTurnedIn, CheckCircleOutlined, Inventory2, LocalShipping, Verified
} from '@mui/icons-material';
import unostarLogo from '../assets/unostarlogo.png';
import unostarCompactLogo from '../assets/ulogo.png';
import { useAuth } from '../context/AuthContext';
import { getDcAcknowledgement, confirmDcAcknowledgement } from '../services/api';

const displayValue = (value) => (value === null || value === undefined || value === '' ? '-' : value);

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
};

const formatDateTime = (value) => {
  if (!value) return 'recorded time';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
};

const quantity = (value) => Number(value || 0).toLocaleString('en-IN');

function Detail({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.35 }}>{label}</Typography>
      <Typography variant="body1" fontWeight={650} sx={{ overflowWrap: 'anywhere' }}>{displayValue(value)}</Typography>
    </Box>
  );
}

function SummaryTile({ label, value, icon }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, height: '100%', minWidth: 0, borderRadius: 2, bgcolor: '#FBFCFE' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" fontWeight={800} sx={{ fontSize: { xs: '1.35rem', sm: '1.75rem' } }}>{quantity(value)}</Typography>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
        </Box>
        <Box sx={{ color: 'primary.main', display: 'flex' }}>{icon}</Box>
      </Stack>
    </Paper>
  );
}

export default function DcAcknowledgement() {
  const { token } = useParams();
  const { user } = useAuth();
  const [dc, setDc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAuthorized = [1, 2].includes(Number(user?.role_id));

  const loadDc = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getDcAcknowledgement(token);
      setDc(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load this delivery challan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDc();
  }, [token]);

  const sets = Array.isArray(dc?.sets) ? dc.sets : [];
  const components = Array.isArray(dc?.components) ? dc.components : [];
  const componentTotal = components.reduce((total, item) => total + Number(item.qty || 0), 0);
  const motorcycleCount = sets.filter((item) => String(item.vehicle_type || '').trim().toLowerCase() === 'motorcycle').length;
  const scooterCount = sets.filter((item) => String(item.vehicle_type || '').trim().toLowerCase() === 'scooter').length;

  const handleConfirm = async () => {
    try {
      setSubmitting(true);
      setError('');
      const response = await confirmDcAcknowledgement(token);
      setSuccess('Delivery challan acknowledgement confirmed successfully.');
      setDc((current) => ({
        ...current,
        acknowledgement_status: 'acknowledged',
        acknowledged_by: response.data.acknowledged_by,
        acknowledged_at: response.data.acknowledged_at,
      }));
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to confirm acknowledgement.');
      if (err.response?.status === 409) await loadDc();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>;
  }

  if (!dc) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#F4F6F9', p: { xs: 2, md: 4 } }}>
        <Alert severity="error" sx={{ maxWidth: 720, mx: 'auto', mt: 5 }}>{error || 'Unable to load this delivery challan.'}</Alert>
      </Box>
    );
  }

  const isAcknowledged = dc.acknowledgement_status === 'acknowledged';

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F4F6F9', px: { xs: 1.25, sm: 3, md: 4 }, py: { xs: 2, md: 4 } }}>
      <Box sx={{ maxWidth: 1040, mx: 'auto' }}>
        <Paper elevation={0} sx={{ border: '1px solid #E5EAF0', borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: 3, bgcolor: '#102A43', color: '#fff' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={2}>
              <Stack direction="row" spacing={1.75} alignItems="center">
                <Box
                  component="img"
                  src={unostarLogo}
                  alt="Unostar Value Chain"
                  sx={{
                    display: { xs: 'none', md: 'block' },
                    width: { md: 190, lg: 220, xl: 240 },
                    height: 'auto',
                    maxWidth: '100%',
                    objectFit: 'contain',
                    flexShrink: 0,
                    bgcolor: '#FFFFFF',
                    borderRadius: 1.5,
                    p: 0.75,
                  }}
                />
                <Box
                  component="img"
                  src={unostarCompactLogo}
                  alt="Unostar"
                  sx={{
                    display: { xs: 'block', md: 'none' },
                    width: 52,
                    height: 52,
                    objectFit: 'contain',
                    flexShrink: 0,
                    bgcolor: '#FFFFFF',
                    borderRadius: 1.5,
                    p: 0.5,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" fontWeight={800}>UNOSTAR VALUE CHAIN</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.72)' }}>Digital delivery challan acknowledgement</Typography>
                </Box>
              </Stack>
              <Chip
                label={String(dc.dispatch_status || 'Unknown').toUpperCase()}
                color={String(dc.dispatch_status).toLowerCase() === 'dispatched' ? 'info' : 'default'}
                variant="filled"
                sx={{ fontWeight: 800 }}
              />
            </Stack>
          </Box>

          <Box sx={{ p: { xs: 2, sm: 3, md: 3.5 } }}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

            <Typography variant="overline" color="text.secondary" fontWeight={700}>DELIVERY CHALLAN NUMBER</Typography>
            <Typography variant="h4" fontWeight={850} sx={{ mb: 0.5, overflowWrap: 'anywhere', fontSize: { xs: '1.65rem', sm: '2.125rem' } }}>
              {displayValue(dc.challan_no)}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>Review the complete dispatch information and material quantities below.</Typography>

            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
              gap: 2,
            }}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0, height: '100%', bgcolor: '#FBFCFE' }}>
                <Typography variant="overline" color="text.secondary" fontWeight={750}>DISPATCH ORIGIN</Typography>
                <Typography variant="h6" fontWeight={750} sx={{ overflowWrap: 'anywhere' }}>{displayValue(dc.from_location)}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0, height: '100%', bgcolor: '#FBFCFE' }}>
                <Typography variant="overline" color="text.secondary" fontWeight={750}>DELIVERY DESTINATION</Typography>
                <Typography variant="h6" fontWeight={750} sx={{ overflowWrap: 'anywhere' }}>{displayValue(dc.to_location)}</Typography>
              </Paper>
            </Box>

            <Typography variant="h6" fontWeight={800} sx={{ mt: 3, mb: 1.75 }}>Challan information</Typography>
            <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2, bgcolor: '#FFFFFF' }}>
              <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
                columnGap: { xs: 2, sm: 3 },
                rowGap: 2.5,
              }}>
                <Detail label="Challan date" value={formatDate(dc.challan_date || dc.created_at)} />
                <Detail label="L.R. number" value={dc.lr_no} />
                <Detail label="Dispatch status" value={dc.dispatch_status} />
                <Detail label="Vehicle number" value={dc.vehicle_no} />
                <Detail label="Driver name" value={dc.driver_name} />
                <Detail label="Driver mobile" value={dc.driver_mob} />
              </Box>
            </Paper>

            <Typography variant="h6" fontWeight={800} sx={{ mt: 3.5, mb: 1.75 }}>Dispatch summary</Typography>
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
              gap: 1.5,
              alignItems: 'stretch',
            }}>
              <SummaryTile label="Total sets" value={sets.length} icon={<Inventory2 />} />
              <SummaryTile label="Motorcycle sets" value={motorcycleCount} icon={<LocalShipping />} />
              <SummaryTile label="Scooter sets" value={scooterCount} icon={<LocalShipping />} />
              <SummaryTile label="Loose components" value={dc.loose_components_count} icon={<AssignmentTurnedIn />} />
            </Box>

            <Typography variant="h6" fontWeight={800} sx={{ mt: 3.5, mb: 1.75 }}>Component quantities</Typography>
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, width: '100%', overflowX: 'auto' }}>
              <Table size="medium" sx={{ minWidth: 420 }}>
                <TableHead sx={{ bgcolor: '#F7F9FC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Component</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>Quantity</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {components.length ? components.map((item, index) => (
                    <TableRow key={item.type || index}>
                      <TableCell>{displayValue(item.type)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{quantity(item.qty)}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow><TableCell colSpan={2} align="center">No component quantities recorded.</TableCell></TableRow>
                  )}
                  <TableRow sx={{ bgcolor: '#F7F9FC' }}>
                    <TableCell sx={{ fontWeight: 800 }}>Total components</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>{quantity(componentTotal)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="h6" fontWeight={800} sx={{ mt: 3.5, mb: 1.75 }}>Dispatched set details</Typography>
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, width: '100%', overflowX: 'auto' }}>
              <Table size="medium" sx={{ minWidth: 620 }}>
                <TableHead sx={{ bgcolor: '#F7F9FC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Sr. no.</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Set ID</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Vehicle type</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>Parts</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sets.length ? sets.map((item, index) => (
                    <TableRow key={item.set_id || index}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 650, overflowWrap: 'anywhere' }}>{displayValue(item.set_id)}</TableCell>
                      <TableCell>{displayValue(item.vehicle_type)}</TableCell>
                      <TableCell align="right">{quantity(item.parts_count)}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow><TableCell colSpan={4} align="center">No assembled sets are linked to this challan.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Divider sx={{ my: 3 }} />
            <Typography variant="h6" fontWeight={800} sx={{ mb: 1.5 }}>Receipt acknowledgement</Typography>
            {isAcknowledged ? (
              <Alert icon={<Verified />} severity="success" sx={{ alignItems: 'flex-start' }}>
                <Typography fontWeight={800}>Delivery challan already acknowledged</Typography>
                <Typography variant="body2">Confirmed by {dc.acknowledged_by || 'authorized user'} on {formatDateTime(dc.acknowledged_at)}.</Typography>
              </Alert>
            ) : !isAuthorized ? (
              <Alert severity="warning">Only Admin and Super Admin accounts can confirm a delivery challan acknowledgement. You can review the complete challan details, but cannot confirm receipt with this account.</Alert>
            ) : (
              <Stack spacing={2}>
                <Alert severity="info">
                  Signed in as <strong>{user?.username}</strong>. Please verify the destination, transport details and component quantities before confirming receipt.
                </Alert>
                <Button
                  fullWidth
                  size="large"
                  variant="contained"
                  startIcon={<CheckCircleOutlined />}
                  onClick={handleConfirm}
                  disabled={submitting}
                  sx={{ py: 1.5, fontWeight: 800, textTransform: 'none', borderRadius: 2 }}
                >
                  {submitting ? 'Confirming acknowledgement...' : 'Confirm DC Acknowledgement'}
                </Button>
              </Stack>
            )}
          </Box>
        </Paper>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 2 }}>
          Unostar Value Chain Pvt. Ltd. · Digital dispatch record
        </Typography>
      </Box>
    </Box>
  );
}
