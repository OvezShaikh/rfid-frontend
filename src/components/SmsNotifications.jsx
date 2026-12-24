import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, Divider, MenuItem,
  Stack, Tab, Tabs, TextField, Typography
} from '@mui/material';
import { Refresh, Save, Send, Sms } from '@mui/icons-material';
import {
  getSmsSettings, saveSmsSettings, getSmsTemplates, createSmsTemplate,
  updateSmsTemplate, deleteSmsTemplate, sendSmsMessage, getSmsLogs
} from '../services/api';
import { toastSuccess, toastError } from '../utils/alerts';

const initialTemplate = { event_key: '', name: '', body_text: '' };

export default function SmsNotifications() {
  const [tab, setTab] = useState(0);
  const [settings, setSettings] = useState({ mode: 'mock', modem_port: '', modem_baud_rate: 9600 });
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [templates, setTemplates] = useState([]);
  const [draft, setDraft] = useState(initialTemplate);
  const [editingId, setEditingId] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadSettings = useCallback(async () => {
    const response = await getSmsSettings();
    setSettings({
      mode: response.data.mode || 'mock',
      modem_port: response.data.modem_port || '',
      modem_baud_rate: response.data.modem_baud_rate || 9600
    });
  }, []);
  const loadTemplates = useCallback(async () => {
    const response = await getSmsTemplates();
    setTemplates(response.data);
  }, []);
  const loadLogs = useCallback(async () => {
    const response = await getSmsLogs({ limit: 100 });
    setLogs(response.data);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([loadSettings(), loadTemplates(), loadLogs()]);
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Could not load SMS information.');
    } finally {
      setLoading(false);
    }
  }, [loadSettings, loadTemplates, loadLogs]);

  useEffect(() => { refreshAll(); }, [refreshAll]);

  const saveSettings = async () => {
    try {
      await saveSmsSettings({
        mode: 'mock',
        modem_port: settings.modem_port || null,
        modem_baud_rate: Number(settings.modem_baud_rate) || 9600
      });
      toastSuccess('Settings saved', 'Mock mode remains enforced. No real SMS can be sent.');
      await loadSettings();
    } catch (e) {
      toastError('Settings not saved', e.response?.data?.error || e.message);
    }
  };

  const runMock = async () => {
    try {
      const response = await sendSmsMessage({ phone_number: phone, message });
      toastSuccess('Mock SMS recorded', response.data.message);
      setMessage('');
      await loadLogs();
    } catch (e) {
      toastError('Mock test failed', e.response?.data?.error || e.message);
    }
  };

  const saveTemplate = async () => {
    try {
      if (editingId) {
        await updateSmsTemplate(editingId, draft);
      } else {
        await createSmsTemplate(draft);
      }
      toastSuccess('Template saved', 'SMS template has been saved.');
      setDraft(initialTemplate);
      setEditingId(null);
      await loadTemplates();
    } catch (e) {
      toastError('Template not saved', e.response?.data?.error || e.message);
    }
  };

  const editTemplate = (template) => {
    setEditingId(template.id);
    setDraft({ event_key: template.event_key, name: template.name, body_text: template.body_text });
  };

  const removeTemplate = async (id) => {
    if (!window.confirm('Delete this SMS template? This cannot be undone.')) return;
    try {
      await deleteSmsTemplate(id);
      toastSuccess('Template deleted', 'The selected SMS template was deleted.');
      if (editingId === id) { setEditingId(null); setDraft(initialTemplate); }
      await loadTemplates();
    } catch (e) {
      toastError('Delete failed', e.response?.data?.error || e.message);
    }
  };

  return (
    <Stack spacing={2}>
      <Alert severity="warning" icon={<Sms />}>
        <strong>Development mode:</strong> all SMS activity is mock-only. Tests are recorded in UnoTrace but are
        <strong> not transmitted</strong> to any phone or mobile network. Real modem sending is deliberately disabled
        until the USB dongle model and AT-command support are verified.
      </Alert>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <Card variant="outlined">
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="h6" fontWeight={700}>SMS notifications</Typography>
              <Typography variant="body2" color="text.secondary">Self-hosted SMS foundation for the future USB GSM/LTE modem.</Typography>
            </Box>
            <Button startIcon={<Refresh />} onClick={refreshAll} disabled={loading}>Refresh</Button>
          </Box>
          <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" sx={{ mt: 2 }}>
            <Tab label="Settings" />
            <Tab label="Compose & Test" />
            <Tab label="Templates" />
            <Tab label="SMS Log" />
          </Tabs>
        </CardContent>
      </Card>

      {tab === 0 && (
        <Card variant="outlined"><CardContent>
          <Stack spacing={2}>
            <Typography fontWeight={700}>Provider configuration</Typography>
            <TextField select label="Sending mode" value="mock" disabled helperText="Only mock mode is available in this build. Modem mode will be enabled after hardware verification.">
              <MenuItem value="mock">Mock / Test only</MenuItem>
            </TextField>
            <TextField label="USB modem COM port (optional)" placeholder="Example: COM3" value={settings.modem_port}
              onChange={(e) => setSettings((s) => ({ ...s, modem_port: e.target.value.toUpperCase() }))}
              helperText="This only saves the expected port for later setup. It does not connect to or transmit through a modem." />
            <TextField select label="Baud rate" value={String(settings.modem_baud_rate)}
              onChange={(e) => setSettings((s) => ({ ...s, modem_baud_rate: Number(e.target.value) }))}>
              {[9600, 19200, 38400, 57600, 115200].map((rate) => <MenuItem key={rate} value={String(rate)}>{rate}</MenuItem>)}
            </TextField>
            <Box><Chip color="warning" label="Real SMS transmission disabled" /></Box>
            <Button variant="contained" startIcon={<Save />} onClick={saveSettings}>Save settings</Button>
          </Stack>
        </CardContent></Card>
      )}

      {tab === 1 && (
        <Card variant="outlined"><CardContent>
          <Stack spacing={2}>
            <Typography fontWeight={700}>Send a mock SMS test</Typography>
            <TextField label="Indian mobile number" placeholder="+91 9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <TextField label="Message" multiline minRows={4} inputProps={{ maxLength: 1600 }}
              value={message} onChange={(e) => setMessage(e.target.value)}
              helperText={`${message.length}/1600 characters. This will only create a simulated log entry.`} />
            <Button variant="contained" startIcon={<Send />} onClick={runMock} disabled={!phone.trim() || !message.trim()}>
              Record mock test (no SMS sent)
            </Button>
          </Stack>
        </CardContent></Card>
      )}

      {tab === 2 && (
        <Stack spacing={2}>
          <Card variant="outlined"><CardContent>
            <Stack spacing={2}>
              <Typography fontWeight={700}>{editingId ? 'Edit SMS template' : 'Create SMS template'}</Typography>
              <TextField label="Template key" placeholder="dc_dispatched" value={draft.event_key}
                disabled={Boolean(editingId)} onChange={(e) => setDraft((d) => ({ ...d, event_key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))} />
              <TextField label="Template name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
              <TextField label="Message body" multiline minRows={4} inputProps={{ maxLength: 1600 }}
                value={draft.body_text} onChange={(e) => setDraft((d) => ({ ...d, body_text: e.target.value }))} />
              <Typography variant="caption" color="text.secondary">You can use placeholders such as {'{{dc_number}}'} and {'{{vehicle_no}}'} in future automated notifications.</Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button variant="contained" startIcon={<Save />} onClick={saveTemplate} disabled={!draft.event_key.trim() || !draft.name.trim() || !draft.body_text.trim()}>Save template</Button>
                {editingId && <Button onClick={() => { setEditingId(null); setDraft(initialTemplate); }}>Cancel edit</Button>}
              </Box>
            </Stack>
          </CardContent></Card>
          {templates.map((template) => (
            <Card variant="outlined" key={template.id}><CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography fontWeight={700}>{template.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{template.event_key}</Typography>
                  <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{template.body_text}</Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" onClick={() => editTemplate(template)}>Edit</Button>
                  <Button size="small" color="error" onClick={() => removeTemplate(template.id)}>Delete</Button>
                </Stack>
              </Box>
            </CardContent></Card>
          ))}
          {templates.length === 0 && <Alert severity="info">No SMS templates have been created yet.</Alert>}
        </Stack>
      )}

      {tab === 3 && (
        <Card variant="outlined"><CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography fontWeight={700}>Recent SMS activity</Typography>
            <Button startIcon={<Refresh />} onClick={loadLogs}>Refresh log</Button>
          </Box>
          <Stack divider={<Divider />} spacing={1}>
            {logs.map((row) => (
              <Box key={row.id} sx={{ py: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                  <Typography fontWeight={600}>{row.phone_number}</Typography>
                  <Chip size="small" color={row.status === 'failed' ? 'error' : 'warning'} label={row.status} />
                </Box>
                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.message_text}</Typography>
                <Typography variant="caption" color="text.secondary">{new Date(row.created_at).toLocaleString('en-IN')}</Typography>
              </Box>
            ))}
            {logs.length === 0 && <Alert severity="info">No SMS activity recorded yet.</Alert>}
          </Stack>
        </CardContent></Card>
      )}
    </Stack>
  );
}
