import React, { useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, Divider, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { Schedule } from '@mui/icons-material';
import { getDailyMisEmailSchedule, saveDailyMisEmailSchedule, getScheduledReportEmailSchedule, saveScheduledReportEmailSchedule } from '../services/api';

const REPORT_SCHEDULES = [
  { key: 'weekly_operational', label: 'Weekly Operational Email', description: 'Every Monday at 12:00 AM' },
  { key: 'weekly_mis', label: 'Weekly MIS Email', description: 'Every Monday at 12:00 AM' },
  { key: 'monthly_operational', label: 'Monthly Operational Email', description: '1st day of each month at 12:00 AM' },
  { key: 'monthly_mis', label: 'Monthly MIS Email', description: '1st day of each month at 12:00 AM' },
  { key: 'yearly_operational', label: 'Yearly Operational Email', description: 'January 1 at 12:00 AM' },
  { key: 'yearly_mis', label: 'Yearly MIS Email', description: 'January 1 at 12:00 AM' },
];

export default function EmailAutomation() {
  const [misSchedule, setMisSchedule] = useState({ enabled: false, time: '00:00', timezone: 'Asia/Kolkata' });
  const [loadingMisSchedule, setLoadingMisSchedule] = useState(true);
  const [savingMisSchedule, setSavingMisSchedule] = useState(false);
  const [reportSchedules, setReportSchedules] = useState(() => Object.fromEntries(REPORT_SCHEDULES.map(item => [item.key, false])));
  const [loadingReportSchedules, setLoadingReportSchedules] = useState(true);
  const [savingReportSchedule, setSavingReportSchedule] = useState('');
  const [status, setStatus] = useState(null);

  useEffect(() => {
    getDailyMisEmailSchedule().then(({ data }) => setMisSchedule(data))
      .catch(() => setStatus({ type: 'error', message: 'Could not load daily MIS email settings.' }))
      .finally(() => setLoadingMisSchedule(false));
    Promise.all(REPORT_SCHEDULES.map(async item => {
      const { data } = await getScheduledReportEmailSchedule(item.key);
      return [item.key, data.enabled === true];
    })).then(entries => setReportSchedules(Object.fromEntries(entries)))
      .catch(() => setStatus({ type: 'error', message: 'Could not load weekly, monthly and yearly report email settings. These automations remain paused until settings load successfully.' }))
      .finally(() => setLoadingReportSchedules(false));
  }, []);

  const toggleMisSchedule = async event => {
    const enabled = event.target.checked;
    setSavingMisSchedule(true);
    try {
      const { data } = await saveDailyMisEmailSchedule({ enabled });
      setMisSchedule(data);
      setStatus({ type: 'success', message: enabled ? 'Daily MIS automation enabled for the next midnight IST run. No email was sent now.' : 'Daily MIS automation paused.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Could not update daily MIS automation.' });
    } finally { setSavingMisSchedule(false); }
  };

  const toggleReportSchedule = async (scheduleKey, enabled) => {
    setSavingReportSchedule(scheduleKey);
    try {
      const { data } = await saveScheduledReportEmailSchedule(scheduleKey, { enabled });
      setReportSchedules(current => ({ ...current, [scheduleKey]: data.enabled === true }));
      const label = REPORT_SCHEDULES.find(item => item.key === scheduleKey)?.label || 'Scheduled report';
      setStatus({ type: 'success', message: enabled ? label + ' enabled for its next scheduled run. No email was sent now.' : label + ' paused.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Could not update scheduled report automation.' });
    } finally { setSavingReportSchedule(''); }
  };

  return (
    <Stack spacing={3}>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center"><Schedule color="action" /><Typography variant="h6" fontWeight={700}>Daily MIS email</Typography></Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Controls the daily MIS report for the previous completed day. Independent of Daily stock email.</Typography>
              <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>Every day at 12:00 AM · Asia/Kolkata</Typography>
              <Typography variant="caption" color="text.secondary">Changes apply to the next scheduled run; no email is sent immediately.</Typography>
            </Box>
            <FormControlLabel control={<Switch checked={misSchedule.enabled === true} onChange={toggleMisSchedule} disabled={loadingMisSchedule || savingMisSchedule} />} label={loadingMisSchedule ? 'Loading…' : misSchedule.enabled ? 'Enabled' : 'Paused'} />
          </Stack>
        </CardContent>
      </Card>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <Schedule color="action" />
            <Typography variant="h6" fontWeight={700}>Weekly, monthly &amp; yearly report emails</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Control each scheduled Operational and MIS report independently. Enabling a switch only affects its next calendar run; it does not send an email immediately.
          </Typography>
          <Stack divider={<Divider flexItem />}>
            {REPORT_SCHEDULES.map(item => (
              <Stack key={item.key} direction="row" justifyContent="space-between" alignItems="center" gap={2} sx={{ py: 1.25, width: '100%' }}>
                <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
                  <Typography variant="body2" fontWeight={700}>{item.label}</Typography>
                  <Typography variant="caption" color="text.secondary">{item.description} · Asia/Kolkata</Typography>
                </Box>
                <FormControlLabel
                  sx={{ mr: 0, ml: 'auto', flexShrink: 0 }}
                  control={<Switch checked={reportSchedules[item.key] === true} onChange={event => toggleReportSchedule(item.key, event.target.checked)} disabled={loadingReportSchedules || !!savingReportSchedule} />}
                  label={savingReportSchedule === item.key ? 'Saving…' : loadingReportSchedules ? 'Loading…' : reportSchedules[item.key] ? 'Enabled' : 'Paused'}
                />
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>
      {status && <Alert severity={status.type} onClose={() => setStatus(null)}>{status.message}</Alert>}
    </Stack>
  );
}
