import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Divider,
  Stack, Typography
} from '@mui/material';
import { CheckCircleOutlined, LocalShipping, Verified } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { getDcAcknowledgement, confirmDcAcknowledgement } from '../services/api';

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
      if (err.response?.status === 409) loadDc();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F5F7FA', p: { xs: 2, md: 4 } }}>
      <Card sx={{ maxWidth: 680, mx: 'auto', mt: { xs: 2, md: 5 }, borderRadius: 3, boxShadow: '0 8px 32px rgba(16,24,40,0.08)' }}>
        <CardContent sx={{ p: { xs: 3, md: 4 } }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
            <LocalShipping color="primary" />
            <Typography variant="h5" fontWeight={800}>Delivery Challan Acknowledgement</Typography>
          </Stack>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Review the dispatch details and confirm receipt using your authorized Unostar account.
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

          {dc && (
            <>
              <Box sx={{ bgcolor: '#F8FAFC', border: '1px solid #E4E7EC', borderRadius: 2, p: 2.5 }}>
                <Typography variant="overline" color="text.secondary">Delivery Challan</Typography>
                <Typography variant="h4" fontWeight={800} sx={{ mb: 2 }}>{dc.challan_no}</Typography>
                <Stack spacing={1.25}>
                  <Detail label="Date" value={dc.challan_date ? new Date(dc.challan_date).toLocaleDateString('en-GB') : new Date(dc.created_at).toLocaleDateString('en-GB')} />
                  <Detail label="From" value={dc.from_location || '-'} />
                  <Detail label="To" value={dc.to_location || '-'} />
                  <Detail label="Vehicle" value={dc.vehicle_no || '-'} />
                  <Detail label="Driver" value={dc.driver_name || '-'} />
                  <Detail label="Dispatch status" value={dc.dispatch_status || '-'} />
                </Stack>
              </Box>

              <Divider sx={{ my: 3 }} />
              {dc.acknowledgement_status === 'acknowledged' ? (
                <Alert icon={<Verified />} severity="success">
                  <Typography fontWeight={700}>Already acknowledged</Typography>
                  <Typography variant="body2">Confirmed by {dc.acknowledged_by || 'authorized user'} on {dc.acknowledged_at ? new Date(dc.acknowledged_at).toLocaleString('en-IN') : 'recorded time'}.</Typography>
                </Alert>
              ) : !isAuthorized ? (
                <Alert severity="warning">Only Admin and Super Admin accounts can confirm a delivery challan acknowledgement.</Alert>
              ) : (
                <Stack spacing={2}>
                  <Alert severity="info">You are signed in as {user?.username}. Confirm only after verifying receipt of this DC.</Alert>
                  <Button
                    fullWidth
                    size="large"
                    variant="contained"
                    startIcon={<CheckCircleOutlined />}
                    onClick={handleConfirm}
                    disabled={submitting}
                    sx={{ py: 1.4, fontWeight: 700, textTransform: 'none' }}
                  >
                    {submitting ? 'Confirming...' : 'Confirm DC Acknowledgement'}
                  </Button>
                </Stack>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

function Detail({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography fontWeight={600} textAlign="right">{value}</Typography>
    </Stack>
  );
}
