import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Chip, Divider, FormControlLabel, MenuItem, Paper,
  Stack, Switch, Tab, Tabs, TextField, Typography
} from '@mui/material';
import { AutoAwesome, CheckCircle, InfoOutlined, Refresh, Save, Send, Settings, Sms, Tune } from '@mui/icons-material';
import {
  getSmsSettings, saveSmsSettings, getSmsTemplates, createSmsTemplate,
  updateSmsTemplate, deleteSmsTemplate, sendSmsMessage, getSmsLogs, getSmsEvents, getSmsModemStatus, getClientRecipientDirectory
} from '../services/api';
import { toastSuccess, toastError } from '../utils/alerts';

const blankTemplate = { event_key: '', name: '', body_text: '' };
const sampleValues = {
  dc_number: 'DC-2026-001',
  from_location: 'SUPA-HUB',
  to_location: 'MINDA-PLT',
  acknowledged_by: 'Destination Admin',
  set_ids: 'FLC-M-1024, FLC-S-2048',
  component_count: '20',
  component_summary: 'Inserts: 8, Pallets: 4, Sleeves: 4, Lids: 4'
};
const renderPreview = (text) => String(text || '').replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => sampleValues[key] ?? `[${key}]`);
const withBrand = (text) => {
  const value = String(text || '').trim();
  // Keep the signature ASCII-only so it survives older MySQL/client encodings.
  const normalized = value
    .replace(/(?:\?{1,}|[-—])?\s*Unostar Value Chain\s*$/i, '')
    .replace(/(?:\?{1,}|[-—])?\s*UnoTrace\s*$/i, '')
    .trim();
  return `${normalized}${normalized ? '\n\n' : ''}UnoTrace`;
};
const normalizeIndianPhone = (input) => {
  const value = String(input || '').trim().replace(/[\s()-]/g, '');
  const local = value.startsWith('+91') ? value.slice(3) : value.startsWith('91') && value.length === 12 ? value.slice(2) : value;
  return /^[6-9]\d{9}$/.test(local) ? '+91' + local : null;
};

export default function SmsNotifications() {
  const [tab, setTab] = useState(0);
  const [settings, setSettings] = useState({ mode: 'modem', modem_port: '', modem_baud_rate: 9600 });
  const [modemStatus, setModemStatus] = useState({ connected: false, configured: false, message: 'Modem has not been configured.' });
  const [events, setEvents] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [draft, setDraft] = useState(blankTemplate);
  const [editingId, setEditingId] = useState(null);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clientDirectory, setClientDirectory] = useState([]);
  const [selectedRecipientClient, setSelectedRecipientClient] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [recipientDirectoryError, setRecipientDirectoryError] = useState('');
  const [sending, setSending] = useState(false);

  const loadSettings = useCallback(async () => {
    const r = await getSmsSettings();
    setSettings({ mode: 'modem', modem_port: r.data.modem_port || '', modem_baud_rate: r.data.modem_baud_rate || 9600 });
  }, []);
  const loadTemplates = useCallback(async () => { const r = await getSmsTemplates(); setTemplates(r.data || []); }, []);
  const loadLogs = useCallback(async () => { const r = await getSmsLogs({ limit: 100 }); setLogs(r.data || []); }, []);
  const loadEvents = useCallback(async () => { const r = await getSmsEvents(); setEvents(r.data || []); }, []);
  const loadModemStatus = useCallback(async () => { const r = await getSmsModemStatus(); setModemStatus(r.data || { connected: false, configured: false }); }, []);
  const loadRecipientDirectory = useCallback(async () => {
    try {
      const r = await getClientRecipientDirectory();
      setClientDirectory(Array.isArray(r.data) ? r.data : []);
      setRecipientDirectoryError('');
    } catch (e) {
      setRecipientDirectoryError(e.response?.data?.error || 'Client contact selection is unavailable. You can still enter mobile numbers manually.');
    }
  }, []);
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { await Promise.all([loadSettings(), loadTemplates(), loadLogs(), loadEvents(), loadModemStatus(), loadRecipientDirectory()]); }
    catch (e) { setError(e.response?.data?.error || e.message || 'Could not load SMS settings.'); }
    finally { setLoading(false); }
  }, [loadSettings, loadTemplates, loadLogs, loadEvents, loadModemStatus, loadRecipientDirectory]);
  useEffect(() => { refresh(); }, [refresh]);

  const templateByEvent = useMemo(() => new Map(templates.map((t) => [t.event_key, t])), [templates]);
  const automationCount = events.filter((event) => templateByEvent.get(event.key)?.is_active).length;
  const selectedClient = clientDirectory.find((client) => String(client.id) === String(selectedRecipientClient));
  const selectedClientContacts = selectedClient?.contacts || [];
  const addSelectedClientPhones = () => {
    const selectedPhones = selectedClientContacts
      .filter((contact) => selectedContactIds.includes(String(contact.id)))
      .map((contact) => normalizeIndianPhone(contact.phone))
      .filter(Boolean);
    const existingPhones = String(phone || '').split(/[;,\n]/).map((value) => value.trim()).filter(Boolean);
    const merged = [...new Map([...existingPhones, ...selectedPhones].map((value) => [normalizeIndianPhone(value) || value, value])).values()];
    setPhone(merged.join(', '));
    setSelectedContactIds([]);
  };

  const saveSettings = async () => {
    try {
      await saveSmsSettings({ modem_port: settings.modem_port || null, modem_baud_rate: Number(settings.modem_baud_rate) || 9600 });
      toastSuccess('Settings saved', 'Live modem configuration has been saved.');
      await Promise.all([loadSettings(), loadModemStatus()]);
    } catch (e) { toastError('Settings not saved', e.response?.data?.error || e.message); }
  };

  const saveTemplate = async () => {
    try {
      if (editingId) await updateSmsTemplate(editingId, { name: draft.name, body_text: draft.body_text });
      else await createSmsTemplate(draft);
      toastSuccess('Template saved', 'SMS template has been saved.');
      setDraft(blankTemplate); setEditingId(null); await loadTemplates();
    } catch (e) { toastError('Template not saved', e.response?.data?.error || e.message); }
  };
  const editTemplate = (t) => { setEditingId(t.id); setDraft({ event_key: t.event_key, name: t.name, body_text: t.body_text }); setTab(2); };
  const toggleTemplate = async (template, active) => {
    try {
      await updateSmsTemplate(template.id, { name: template.name, body_text: template.body_text, is_active: active });
      toastSuccess(active ? 'Automation enabled' : 'Automation paused', template.name);
      await loadTemplates();
    } catch (e) { toastError('Template status not updated', e.response?.data?.error || e.message); }
  };
  const removeTemplate = async (id) => {
    if (!window.confirm('Delete this SMS template? Automated notifications for its event will stop.')) return;
    try {
      await deleteSmsTemplate(id); toastSuccess('Template deleted', 'The selected SMS template was deleted.');
      if (editingId === id) { setEditingId(null); setDraft(blankTemplate); }
      await loadTemplates();
    } catch (e) { toastError('Delete failed', e.response?.data?.error || e.message); }
  };
  const useTemplateForCompose = (eventKey) => {
    const t = templateByEvent.get(eventKey);
    if (t) setMessage(withBrand(renderPreview(t.body_text)));
  };
  const runLiveSend = async () => {
    const enteredNumbers = String(phone || '').split(/[;,\n]/).map((value) => value.trim()).filter(Boolean);
    const normalizedNumbers = [...new Set(enteredNumbers.map(normalizeIndianPhone).filter(Boolean))];
    const invalidNumbers = enteredNumbers.filter((value) => !normalizeIndianPhone(value));
    if (!enteredNumbers.length) return toastError('Recipient required', 'Enter a mobile number or select contacts from a client.');
    if (invalidNumbers.length) return toastError('Invalid mobile number', 'Correct these numbers before sending: ' + invalidNumbers.join(', '));
    if (!message.trim()) return toastError('Message required', 'Enter an SMS message before sending.');
    if (!window.confirm(`Send a real SMS to ${normalizedNumbers.length} recipient(s)?\n\n${normalizedNumbers.join('\n')}\n\nYour GSM SIM may incur carrier charges for each message.`)) return;

    setSending(true);
    let sent = 0;
    const failed = [];
    try {
      for (const recipient of normalizedNumbers) {
        try {
          await sendSmsMessage({ phone_number: recipient, message });
          sent += 1;
        } catch (e) {
          failed.push({ recipient, error: e.response?.data?.error || e.message || 'Sending failed.' });
        }
      }
      try { await loadLogs(); } catch (logError) { console.warn('[SMS] Messages were processed but the log refresh failed:', logError.message); }
      if (failed.length) {
        toastError('SMS partially sent', sent + ' sent, ' + failed.length + ' failed. Check the SMS delivery log for details.');
      } else {
        toastSuccess('SMS sent to modem', sent + ' message(s) accepted by the GSM modem.');
        setPhone('');
        setSelectedContactIds([]);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Stack spacing={2.5}>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={2}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center"><Sms color="primary" /><Typography variant="h5" fontWeight={800}>UnoTrace SMS Center</Typography><Chip size="small" color={modemStatus.connected ? "success" : "warning"} label={modemStatus.connected ? "Modem connected" : "Modem disconnected"} /></Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Live SMS sending, automated notifications and modem connectivity.</Typography>
            </Box>
            <Button startIcon={<Refresh />} onClick={refresh} disabled={loading}>Refresh data</Button>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
            <Chip icon={<CheckCircle />} label={`${automationCount} event automations configured`} color={automationCount ? 'success' : 'default'} variant="outlined" />
            <Chip label={`${templates.length} templates`} variant="outlined" />
            <Chip label={`${logs.length} recent SMS records`} variant="outlined" />
          </Stack>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mt: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, minHeight: 52 } }}>
            <Tab icon={<AutoAwesome fontSize="small" />} iconPosition="start" label="Overview" />
            <Tab icon={<Tune fontSize="small" />} iconPosition="start" label="Automation" />
            <Tab icon={<Sms fontSize="small" />} iconPosition="start" label="Templates" />
            <Tab icon={<Send fontSize="small" />} iconPosition="start" label="Compose SMS" />
            <Tab icon={<Settings fontSize="small" />} iconPosition="start" label="Modem Settings" />
          </Tabs>
        </CardContent>
      </Card>

      {tab === 0 && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
        {[
          { title: 'Event automations', value: automationCount, note: 'Active event templates' },
          { title: 'Saved templates', value: templates.length, note: 'Reusable SMS formats' },
          { title: 'SMS activity', value: logs.length, note: 'Recent transmission records' }
        ].map((item) => <Card key={item.title} variant="outlined" sx={{ borderRadius: 3 }}><CardContent><Typography color="text.secondary" variant="body2">{item.title}</Typography><Typography variant="h3" fontWeight={800} sx={{ my: 1 }}>{item.value}</Typography><Typography variant="caption" color="text.secondary">{item.note}</Typography></CardContent></Card>)}
        <Card variant="outlined" sx={{ gridColumn: { md: '1 / -1' }, borderRadius: 3 }}><CardContent>
          <Typography fontWeight={800} variant="h6">Unostar message identity</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>SMS is plain text, so an image logo cannot be embedded in a standard SMS. Automated messages append the Unostar Value Chain signature. The UnoTrace panel uses the Unostar communications branding.</Typography>
          <Paper variant="outlined" sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Typography variant="caption" color="text.secondary">EXAMPLE MESSAGE FORMAT</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>UnoTrace update: DC DC-2026-001 dispatched from SUPA-HUB to MINDA-PLT.{"\n"}Sets: FLC-M-1024{"\n"}Scanned components (10): Inserts: 4, Pallets: 2, Sleeves: 2, Lids: 2{"\n\n"}UnoTrace</Typography>
          </Paper>
        </CardContent></Card>
      </Box>}

      {tab === 1 && <Card variant="outlined" sx={{ borderRadius: 3 }}><CardContent>
        <Typography variant="h6" fontWeight={800}>Automatic event notifications</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>The system looks up the active SMS template after a supported event completes. Automated SMS goes only to active customer contacts who have enabled the matching SMS preference; driver and vehicle details are not included.</Typography>
        <Stack divider={<Divider />} spacing={0}>
          {events.map((event) => {
            const t = templateByEvent.get(event.key);
            return <Box key={event.key} sx={{ py: 2, display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <Box sx={{ flex: 1, minWidth: 240 }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap"><Typography fontWeight={700}>{event.label}</Typography><Chip size="small" label={t?.is_active ? 'Template active' : 'Not configured'} color={t?.is_active ? 'success' : 'default'} /></Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{event.description}</Typography>
                <Typography variant="caption" color="text.secondary">Recipient: {event.recipient}</Typography>
                {t && <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{t.body_text}</Typography>}
              </Box>
              <Button size="small" variant={t ? 'outlined' : 'contained'} onClick={() => t ? editTemplate(t) : (setDraft({ ...blankTemplate, event_key: event.key, name: event.label }), setEditingId(null), setTab(2))}>{t ? 'Edit template' : 'Create template'}</Button>
            </Box>;
          })}
        </Stack>
        <Alert severity="info" sx={{ mt: 2 }}>Automated events are triggered by DC creation/acknowledgement and handheld component dispatch, receipt and return workflows. A notification is sent only when its template is active and an eligible contact has opted in. Sending remains unavailable until the GSM modem is connected, the SIM is ready and network registration succeeds.</Alert>
      </CardContent></Card>}

      {tab === 2 && <Stack spacing={2}>
        <Card variant="outlined" sx={{ borderRadius: 3 }}><CardContent>
          <Typography variant="h6" fontWeight={800}>{editingId ? 'Edit SMS template' : 'Create SMS template'}</Typography>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <TextField select label="Event key (auto-fetched)" value={draft.event_key} disabled={Boolean(editingId)} onChange={(e) => setDraft((d) => ({ ...d, event_key: e.target.value }))} helperText="Select an event. The internal key is filled automatically.">
              {events.filter((event) => !templateByEvent.has(event.key)).map((event) => <MenuItem key={event.key} value={event.key}>{event.label} · {event.key}</MenuItem>)}
            </TextField>
            {draft.event_key && <Alert severity="info" icon={<InfoOutlined />}>{events.find((e) => e.key === draft.event_key)?.variables?.map((v) => `{{${v}}}`).join('  ·  ')}</Alert>}
            <TextField label="Template name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
            <TextField label="SMS message" multiline minRows={4} maxRows={8} inputProps={{ maxLength: 1500 }} value={draft.body_text} onChange={(e) => setDraft((d) => ({ ...d, body_text: e.target.value }))} helperText={`${draft.body_text.length}/1500 characters. Insert variables exactly as shown above.`} />
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">MESSAGE PREVIEW · SAMPLE DATA</Typography>
              <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{withBrand(renderPreview(draft.body_text || 'Your message preview will appear here.'))}</Typography>
            </Paper>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" startIcon={<Save />} onClick={saveTemplate} disabled={!draft.event_key || !draft.name.trim() || !draft.body_text.trim()}>Save template</Button>
              {(editingId || draft.event_key) && <Button onClick={() => { setEditingId(null); setDraft(blankTemplate); }}>Cancel</Button>}
            </Stack>
          </Stack>
        </CardContent></Card>
        {templates.map((t) => <Card key={t.id} variant="outlined" sx={{ borderRadius: 3 }}><CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
            <Box sx={{ flex: 1 }}><Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap"><Typography fontWeight={800}>{t.name}</Typography><Chip size="small" label={t.is_active ? 'Active' : 'Inactive'} color={t.is_active ? 'success' : 'default'} /></Stack><Typography variant="caption" color="text.secondary">{t.event_key}</Typography><Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{t.body_text}</Typography></Box>
            <Stack direction="row" spacing={1} alignItems="center"><FormControlLabel control={<Switch size="small" checked={Boolean(t.is_active)} onChange={(e) => toggleTemplate(t, e.target.checked)} />} label={t.is_active ? 'Automation on' : 'Paused'} /><Button size="small" onClick={() => editTemplate(t)}>Edit</Button><Button size="small" color="error" onClick={() => removeTemplate(t.id)}>Delete</Button></Stack>
          </Stack>
        </CardContent></Card>)}
        {templates.length === 0 && <Alert severity="info">No templates yet. Create an event template to activate automatic notifications.</Alert>}
      </Stack>}

      {tab === 3 && <Card variant="outlined" sx={{ borderRadius: 3 }}><CardContent>
        <Typography variant="h6" fontWeight={800}>Compose SMS</Typography>
        <Stack spacing={2} sx={{ mt: 2 }}>
          <Alert severity="warning">This action sends a real SMS through the configured SIM and may incur operator charges. Confirm the recipient before sending.</Alert>
          {!(modemStatus.connected && modemStatus.registered && modemStatus.simReady) && <Alert severity="info">Sending is locked. Connect and configure the GSM dongle, then verify that the SIM is ready and the modem is registered on the network.</Alert>}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Stack spacing={1.25}>
              <Box>
                <Typography fontWeight={700}>Add recipients from a client</Typography>
                <Typography variant="caption" color="text.secondary">Choose active contacts belonging to one client. Manual selection is independent of automated notification preferences.</Typography>
              </Box>
              {recipientDirectoryError && <Alert severity="info">{recipientDirectoryError}</Alert>}
              <TextField select size="small" fullWidth label="Client" value={selectedRecipientClient}
                onChange={(event) => { setSelectedRecipientClient(event.target.value); setSelectedContactIds([]); }}
                disabled={!clientDirectory.length}>
                {clientDirectory.map((client) => <MenuItem key={client.id} value={String(client.id)}>{client.name}</MenuItem>)}
              </TextField>
              {selectedRecipientClient && selectedClientContacts.length === 0
                ? <Typography variant="caption" color="text.secondary">This client has no active contacts.</Typography>
                : <>
                  {selectedClientContacts.some((contact) => normalizeIndianPhone(contact.phone)) && (
                    <FormControlLabel sx={{ mx: 0 }} control={<Checkbox size="small"
                      checked={selectedClientContacts.filter((contact) => normalizeIndianPhone(contact.phone)).every((contact) => selectedContactIds.includes(String(contact.id)))}
                      onChange={(event) => setSelectedContactIds(event.target.checked
                        ? selectedClientContacts.filter((contact) => normalizeIndianPhone(contact.phone)).map((contact) => String(contact.id))
                        : [])} />} label={<Typography variant="body2" fontWeight={700}>Select all contacts with mobile numbers</Typography>} />
                  )}
                  {selectedClientContacts.map((contact) => {
                  const normalizedPhone = normalizeIndianPhone(contact.phone);
                  return <FormControlLabel key={contact.id} sx={{ mx: 0, alignItems: 'flex-start' }}
                    control={<Checkbox size="small" checked={selectedContactIds.includes(String(contact.id))} disabled={!normalizedPhone}
                      onChange={(event) => setSelectedContactIds((current) => event.target.checked
                        ? [...current, String(contact.id)]
                        : current.filter((id) => id !== String(contact.id)))} />}
                    label={<Box sx={{ pt: 0.5 }}><Typography variant="body2" fontWeight={600}>{contact.contact_name}</Typography>
                      <Typography variant="caption" color="text.secondary">{normalizedPhone || 'No valid Indian mobile number'}{contact.role ? ' · ' + contact.role : ''}</Typography></Box>} />;
                })}
                  </>}
              <Stack direction="row" justifyContent="flex-end">
                <Button size="small" variant="outlined" onClick={addSelectedClientPhones} disabled={!selectedContactIds.length}>Add selected numbers</Button>
              </Stack>
            </Stack>
          </Paper>
          <TextField label="Load from template" select value="" onChange={(e) => useTemplateForCompose(e.target.value)} helperText="Choose a template to load its sample preview into the message box.">
            {templates.map((t) => <MenuItem key={t.id} value={t.event_key}>{t.name} · {t.event_key}</MenuItem>)}
          </TextField>
          <TextField label="Indian mobile number(s)" placeholder="+91 9876543210, +91 9876501234" value={phone} onChange={(e) => setPhone(e.target.value)} helperText="Enter one or more numbers separated by commas, or add contacts from a client above." />
          <TextField label="Message" multiline minRows={4} inputProps={{ maxLength: 1600 }} value={message} onChange={(e) => setMessage(e.target.value)} helperText={`${message.length}/1600 characters`} />
          <Button variant="contained" startIcon={<Send />} onClick={runLiveSend} disabled={sending || !phone.trim() || !message.trim() || !(modemStatus.connected && modemStatus.registered && modemStatus.simReady)}>{sending ? 'Sending…' : 'Send SMS'}</Button>
        </Stack>
      </CardContent></Card>}

      {tab === 4 && <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1}>
              <Box>
                <Typography variant="h6" fontWeight={800}>GSM modem connection</Typography>
                <Typography variant="body2" color="text.secondary">Configure the USB modem connected to the UnoTrace Windows server.</Typography>
              </Box>
              <Chip color={modemStatus.connected ? 'success' : modemStatus.configured ? 'warning' : 'default'} label={modemStatus.connected ? 'Connected' : modemStatus.configured ? 'Not responding' : 'Not configured'} />
            </Stack>
            <Alert severity={modemStatus.connected && modemStatus.registered && modemStatus.simReady ? 'success' : 'info'}>
              {modemStatus.connected
                ? `Modem responds on ${modemStatus.port}. Network registration: ${modemStatus.registered ? 'registered' : 'not registered'}; SIM: ${modemStatus.simReady ? 'ready' : 'not ready'}.`
                : modemStatus.message || 'Connect the modem and configure its AT-command COM port.'}
            </Alert>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 2fr) minmax(0, 1fr)' }, gap: 2 }}>
              <TextField fullWidth label="Modem COM port" placeholder="COM3" value={settings.modem_port} onChange={(e) => setSettings((s) => ({ ...s, modem_port: e.target.value.toUpperCase() }))} helperText="Use the modem's AT-command port shown in Windows Device Manager." />
              <TextField fullWidth select label="Baud rate" value={String(settings.modem_baud_rate)} onChange={(e) => setSettings((s) => ({ ...s, modem_baud_rate: Number(e.target.value) }))}>{[9600, 19200, 38400, 57600, 115200].map((rate) => <MenuItem key={rate} value={String(rate)}>{rate}</MenuItem>)}</TextField>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button variant="contained" startIcon={<Save />} onClick={saveSettings} disabled={!/^COM\d{1,3}$/i.test(settings.modem_port.trim())}>Save modem settings</Button>
              <Button variant="outlined" startIcon={<Refresh />} onClick={loadModemStatus}>Check connection</Button>
            </Stack>
            <Typography variant="caption" color="text.secondary">A successful modem connection does not by itself confirm carrier delivery. The modem, SIM, network registration and applicable operator requirements must all be valid before sending.</Typography>
          </Stack>
        </CardContent>
      </Card>}
    </Stack>
  );
}
