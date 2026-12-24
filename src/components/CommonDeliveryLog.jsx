import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, Divider, IconButton, Stack,
  Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography
} from '@mui/material';
import { Refresh, Visibility, Close, Replay, History } from '@mui/icons-material';
import { getUnifiedDeliveryLog, retryEmail } from '../services/api';
import { toastSuccess, toastError } from '../utils/alerts';

const statusColor = (status) => ({ sent: 'success', failed: 'error', pending: 'warning', simulated: 'default' }[status] || 'default');
const statusLabel = (status) => status === 'simulated' ? 'Legacy record' : status;

const getRecipientParts = (recipient) => {
  if (!recipient) return [];
  return String(recipient).split(/[;,]\\s*/).map((value) => value.trim()).filter(Boolean);
};

export default function CommonDeliveryLog() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getUnifiedDeliveryLog({ limit: 150 });
      setRows(response.data || []);
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load the combined delivery history. Check the SMS database migration and backend logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const retry = async () => {
    if (!selected || selected.channel !== 'Email') return;
    try {
      const result = await retryEmail(selected.id);
      if (result.data.sent) {
        toastSuccess('Email retry succeeded', 'The existing email retry service reported success.');
        setSelected(null);
        await load();
      } else {
        toastError('Email retry failed', result.data.error || result.data.reason || 'Unknown error');
      }
    } catch (e) {
      toastError('Email retry failed', e.response?.data?.error || e.message);
    }
  };

  return (
    <Stack spacing={2}>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <History color="primary" />
                <Typography variant="h6" fontWeight={800}>Unified Delivery History</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">Email and SMS activity in one chronological timeline. Email retry continues to use the existing email endpoint.</Typography>
            </Box>
            <Button startIcon={loading ? <CircularProgress size={16} /> : <Refresh />} onClick={load} disabled={loading}>Refresh</Button>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
            <Chip label={`${rows.filter((r) => r.channel === 'Email').length} Email`} variant="outlined" />
            <Chip label={`${rows.filter((r) => r.channel === 'SMS').length} SMS`} variant="outlined" />
            <Chip label={`${rows.length} Recent records`} color="primary" variant="outlined" />
          </Stack>
          {error && <Alert severity="warning" sx={{ mt: 2 }}>{error}</Alert>}
          <Box sx={{ overflowX: 'auto', mt: 2 }}>
            <Table size="small" sx={{ minWidth: 900 }}>
              <TableHead><TableRow>
                <TableCell>Time</TableCell><TableCell>Channel</TableCell><TableCell>Event</TableCell>
                <TableCell>Recipient</TableCell><TableCell>Message / Subject</TableCell><TableCell>Status</TableCell><TableCell />
              </TableRow></TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow hover key={row.log_id} onClick={() => setSelected(row)} sx={{ cursor: 'pointer' }}>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 12 }}>{row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : '—'}</TableCell>
                    <TableCell><Chip size="small" label={row.channel} color={row.channel === 'Email' ? 'primary' : 'secondary'} /></TableCell>
                    <TableCell>{row.event_key || 'Manual'}</TableCell>
                    <TableCell sx={{ width: 210, maxWidth: 210 }}>
                      {(() => {
                        const recipients = getRecipientParts(row.recipient);
                        if (!recipients.length) return '—';
                        return (
                          <Tooltip title={recipients.join(', ')} placement="top" arrow>
                            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0, maxWidth: 195 }}>
                              <Typography variant="body2" noWrap sx={{ minWidth: 0, maxWidth: 155, flex: '1 1 auto' }}>
                                {recipients[0]}
                              </Typography>
                              {recipients.length > 1 && (
                                <Chip size="small" variant="outlined" label={`+${recipients.length - 1}`} sx={{ height: 20, flexShrink: 0, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }} />
                              )}
                            </Stack>
                          </Tooltip>
                        );
                      })()}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 260 }}><Typography variant="body2" noWrap>{row.summary || '—'}</Typography></TableCell>
                    <TableCell><Chip size="small" label={statusLabel(row.status)} color={statusColor(row.status)} /></TableCell>
                    <TableCell><IconButton size="small" aria-label="View delivery details"><Visibility fontSize="small" /></IconButton></TableCell>
                  </TableRow>
                ))}
                {!loading && rows.length === 0 && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>No delivery records found.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
        {selected && <>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box><Typography fontWeight={800}>{selected.channel} delivery #{selected.id}</Typography><Typography variant="caption" color="text.secondary">{selected.created_at ? new Date(selected.created_at).toLocaleString('en-IN') : ''}</Typography></Box>
            <IconButton onClick={() => setSelected(null)}><Close /></IconButton>
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1}><Chip size="small" label={selected.channel} /><Chip size="small" label={statusLabel(selected.status)} color={statusColor(selected.status)} />{selected.event_key && <Chip size="small" label={selected.event_key} variant="outlined" />}</Stack>
              <Box><Typography variant="caption" color="text.secondary">RECIPIENT</Typography><Typography sx={{ overflowWrap: 'anywhere' }}>{selected.recipient || '—'}</Typography></Box>
              <Divider />
              <Box><Typography variant="caption" color="text.secondary">{selected.channel === 'Email' ? 'SUBJECT' : 'MESSAGE'}</Typography><Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{selected.summary || '—'}</Typography></Box>
              {selected.error_message && <Alert severity="error">{selected.error_message}</Alert>}
              {selected.sent_at && <Typography variant="caption" color="text.secondary">Sent: {new Date(selected.sent_at).toLocaleString('en-IN')}</Typography>}
            </Stack>
          </DialogContent>
          <DialogActions>
            {selected.channel === 'Email' && selected.status === 'failed' && <Button startIcon={<Replay />} onClick={retry}>Retry email</Button>}
            <Button onClick={() => setSelected(null)}>Close</Button>
          </DialogActions>
        </>}
      </Dialog>
    </Stack>
  );
}
