import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress, Divider, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { AttachFile, Download, FileUpload, FormatBold, FormatItalic, FormatUnderlined, Send, Schedule, TableView, InfoOutlined } from '@mui/icons-material';
import { getDailyStockEmailSchedule, saveDailyStockEmailSchedule, getDailyMisEmailSchedule, saveDailyMisEmailSchedule, getScheduledReportEmailSchedule, saveScheduledReportEmailSchedule, sendComposedEmail, sendDailyStockEmailNow, getLocations, downloadLocationStockWorkbook, getClientRecipientDirectory } from '../services/api';

const ACCEPTED = '.pdf,.xlsx,.xls,.csv,.doc,.docx,.png,.jpg,.jpeg,.txt';
const MAX_FILE = 5 * 1024 * 1024;
const MAX_TOTAL = 8 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
const WORKBOOK_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, contentType: file.type || 'application/octet-stream', contentBase64: String(reader.result).split(',')[1] || '', size: file.size });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

function getDownloadFilename(response, fallback) {
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1] || fallback;
}

export default function MailComposerStock() {
  const editorRef = useRef(null);
  const subjectEditedRef = useRef(false);
  const bodyEditedRef = useRef(false);
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateRefresh, setTemplateRefresh] = useState(0);
  const [attachments, setAttachments] = useState([]);
  const [stockAttachment, setStockAttachment] = useState(null);
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [generatingWorkbook, setGeneratingWorkbook] = useState(false);
  const [sending, setSending] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [misSchedule, setMisSchedule] = useState({ enabled: true, time: '00:00', timezone: 'Asia/Kolkata' });
  const [savingMisSchedule, setSavingMisSchedule] = useState(false);
  const REPORT_SCHEDULES = [
    { key: 'weekly_operational', label: 'Weekly Operational Email', description: 'Every Monday at 12:00 AM' },
    { key: 'weekly_mis', label: 'Weekly MIS Email', description: 'Every Monday at 12:00 AM' },
    { key: 'monthly_operational', label: 'Monthly Operational Email', description: '1st day of each month at 12:00 AM' },
    { key: 'monthly_mis', label: 'Monthly MIS Email', description: '1st day of each month at 12:00 AM' },
    { key: 'yearly_operational', label: 'Yearly Operational Email', description: 'January 1 at 12:00 AM' },
    { key: 'yearly_mis', label: 'Yearly MIS Email', description: 'January 1 at 12:00 AM' },
  ];
  const [reportSchedules, setReportSchedules] = useState(() => Object.fromEntries(REPORT_SCHEDULES.map(item => [item.key, false])));
  const [loadingReportSchedules, setLoadingReportSchedules] = useState(true);
  const [savingReportSchedule, setSavingReportSchedule] = useState('');
  const [runningStock, setRunningStock] = useState(false);
  const [schedule, setSchedule] = useState({ enabled: false, time: '00:00', timezone: 'Asia/Kolkata' });
  const [status, setStatus] = useState(null);
  const [clientDirectory, setClientDirectory] = useState([]);
  const [selectedRecipientClient, setSelectedRecipientClient] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [selectedCcContactIds, setSelectedCcContactIds] = useState([]);
  const [loadingRecipientDirectory, setLoadingRecipientDirectory] = useState(true);
  const [recipientDirectoryError, setRecipientDirectoryError] = useState('');

  useEffect(() => {
    if (!selectedLocation || !locations.length) return;
    const location = locations.find(item => String(item.id) === String(selectedLocation));
    if (!location) return;
    const reportDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date()).replace(/ /g, '-');
    if (!subjectEditedRef.current) {
      setSubject('Daily Inventory & Stock Position Report | ' + location.location_name + ' | ' + reportDate);
    }
    if (!bodyEditedRef.current && editorRef.current) {
      const message = '<p>Dear Team,</p>' +
        '<p>Please find attached the Daily Inventory &amp; Stock Position Report for <strong>' +
        String(location.location_name).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') +
        '</strong> as of <strong>' + reportDate + '</strong>.</p>' +
        '<p>The attached Excel workbook contains the location-specific stock details for your review.</p>' +
        '<p>Kindly review the report and update or communicate any discrepancies, if applicable.</p>' +
        '<p>Regards,<br/><strong>Unostar Value Chain Pvt. Ltd.</strong></p>';
      editorRef.current.innerHTML = message;
      setBody(editorRef.current.innerText || '');
    }
  }, [selectedLocation, locations, templateRefresh]);

  useEffect(() => {
    getDailyStockEmailSchedule().then(({ data }) => setSchedule(data))
      .catch(() => setStatus({ type: 'error', message: 'Could not load daily stock email settings.' }));
    getDailyMisEmailSchedule().then(({ data }) => setMisSchedule(data))
      .catch(() => setStatus({ type: 'error', message: 'Could not load daily MIS email settings.' }));
    Promise.all(REPORT_SCHEDULES.map(async item => {
      const { data } = await getScheduledReportEmailSchedule(item.key);
      return [item.key, data.enabled === true];
    })).then(entries => setReportSchedules(Object.fromEntries(entries)))
      .catch(() => setStatus({ type: 'error', message: 'Could not load weekly, monthly and yearly report email settings. These automations remain paused until settings load successfully.' }))
      .finally(() => setLoadingReportSchedules(false));
    getLocations().then(({ data }) => {
      const rows = Array.isArray(data) ? data : [];
      setLocations(rows);
      if (rows.length) setSelectedLocation(String(rows[0].id));
    }).catch(() => setStatus({ type: 'error', message: 'Could not load locations. Refresh the page and try again.' }))
      .finally(() => setLoadingLocations(false));

    getClientRecipientDirectory()
      .then(({ data }) => setClientDirectory(Array.isArray(data) ? data : []))
      .catch((error) => setRecipientDirectoryError(error.response?.data?.error || 'Client contact selection is unavailable. You can still enter recipients manually.'))
      .finally(() => setLoadingRecipientDirectory(false));
  }, []);

  const selectedClient = clientDirectory.find((client) => String(client.id) === String(selectedRecipientClient));
  const selectedClientContacts = selectedClient?.contacts || [];
  const addSelectedClientEmails = () => {
    const selectedEmails = selectedClientContacts
      .filter((contact) => selectedContactIds.includes(String(contact.id)))
      .map((contact) => String(contact.email || '').trim().toLowerCase())
      .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    const existingEmails = String(to || '').split(/[;,\n]/).map((email) => email.trim()).filter(Boolean);
    const merged = [...new Map([...existingEmails, ...selectedEmails].map((email) => [email.toLowerCase(), email])).values()];
    setTo(merged.join(', '));
    setSelectedContactIds([]);
  };
  const addSelectedClientEmailsToCc = () => {
    const selectedEmails = selectedClientContacts
      .filter((contact) => selectedCcContactIds.includes(String(contact.id)))
      .map((contact) => String(contact.email || '').trim().toLowerCase())
      .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    const existingEmails = String(cc || '').split(/[;,\n]/).map((email) => email.trim()).filter(Boolean);
    const merged = [...new Map([...existingEmails, ...selectedEmails].map((email) => [email.toLowerCase(), email])).values()];
    setCc(merged.join(', '));
    setSelectedCcContactIds([]);
  };

  const totalAttachmentBytes = attachments.reduce((sum, file) => sum + file.size, 0) + (stockAttachment?.size || 0);
  const attachmentCount = attachments.length + (stockAttachment ? 1 : 0);

  const handleFiles = async event => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (attachmentCount + selected.length > MAX_ATTACHMENTS) return setStatus({ type: 'error', message: 'You can attach up to 5 files, including the stock workbook.' });
    try {
      const next = [];
      for (const file of selected) {
        if (file.size > MAX_FILE) throw new Error(file.name + ' is larger than 5 MB.');
        next.push(await readFile(file));
      }
      if (totalAttachmentBytes + next.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL) throw new Error('Total attachment size must not exceed 8 MB.');
      setAttachments(current => [...current, ...next]);
      setStatus(null);
    } catch (error) { setStatus({ type: 'error', message: error.message || 'Unable to read attachment.' }); }
  };

  const generateStockWorkbook = async () => {
    if (!selectedLocation) return setStatus({ type: 'error', message: 'Select a location first.' });
    setGeneratingWorkbook(true);
    setStatus(null);
    try {
      const location = locations.find(item => String(item.id) === String(selectedLocation));
      const response = await downloadLocationStockWorkbook(selectedLocation);
      const filename = getDownloadFilename(response, 'UnoTrace-Stock-' + (location?.location_name || 'Location') + '.xlsx');
      const file = new File([response.data], filename, { type: WORKBOOK_MIME });
      const prepared = await readFile(file);
      const otherBytes = attachments.reduce((sum, item) => sum + item.size, 0);
      if (file.size > MAX_FILE) throw new Error('The generated workbook exceeds the 5 MB per-file attachment limit.');
      if (attachments.length + 1 > MAX_ATTACHMENTS) throw new Error('Remove an attachment first. You can attach up to 5 files.');
      if (otherBytes + file.size > MAX_TOTAL) throw new Error('The workbook would exceed the 8 MB total attachment limit. Remove another attachment first.');
      downloadBlob(response.data, filename);
      setStockAttachment(prepared);
      setStatus({ type: 'success', message: filename + ' downloaded and attached. Edit it in Excel, then use Replace workbook to attach your revised copy.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || error.message || 'Could not generate the location workbook.' });
    } finally { setGeneratingWorkbook(false); }
  };

  const replaceStockWorkbook = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) return setStatus({ type: 'error', message: 'Please select the revised .xlsx workbook.' });
    if (file.size > MAX_FILE) return setStatus({ type: 'error', message: 'The revised workbook must be 5 MB or smaller.' });
    if (!stockAttachment) return setStatus({ type: 'error', message: 'Generate a stock workbook before replacing it.' });
    const otherBytes = attachments.reduce((sum, item) => sum + item.size, 0);
    if (otherBytes + file.size > MAX_TOTAL) return setStatus({ type: 'error', message: 'The revised workbook would exceed the 8 MB total attachment limit.' });
    try {
      const prepared = await readFile(file);
      setStockAttachment(prepared);
      setStatus({ type: 'success', message: 'Revised workbook attached. The original generated workbook has been replaced.' });
    } catch {
      setStatus({ type: 'error', message: 'Could not read the revised workbook.' });
    }
  };

  const format = command => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    setBody(editorRef.current?.innerText || '');
  };

  const send = async () => {
    const bodyHtml = editorRef.current?.innerHTML || '';
    const bodyText = editorRef.current?.innerText || body;
    if (!to.trim() && !cc.trim() && !bcc.trim()) return setStatus({ type: 'error', message: 'Enter at least one recipient.' });
    if (!subject.trim() || !bodyText.trim()) return setStatus({ type: 'error', message: 'Subject and message are required.' });
    setSending(true); setStatus(null);
    try {
      const allAttachments = [...attachments, ...(stockAttachment ? [stockAttachment] : [])];
      await sendComposedEmail({ to, cc, bcc, subject, body: bodyText, bodyHtml, attachments: allAttachments.map(({ name, contentType, contentBase64 }) => ({ name, contentType, contentBase64 })) });
      setStatus({ type: 'success', message: 'Email sent successfully. The delivery has been added to the email log.' });
      setTo(''); setCc(''); setBcc(''); setAttachments([]); setStockAttachment(null);
      subjectEditedRef.current = false;
      bodyEditedRef.current = false;
      setTemplateRefresh(value => value + 1);
    } catch (error) { setStatus({ type: 'error', message: error.response?.data?.error || 'Email could not be sent. Check the delivery log.' }); }
    finally { setSending(false); }
  };

  const toggleSchedule = async event => {
    const enabled = event.target.checked;
    setSavingSchedule(true);
    try {
      const { data } = await saveDailyStockEmailSchedule({ enabled });
      setSchedule(data);
      setStatus({ type: 'success', message: enabled ? 'Daily stock emails enabled for midnight IST.' : 'Daily stock emails paused.' });
    } catch (error) { setStatus({ type: 'error', message: error.response?.data?.error || 'Could not update the schedule.' }); }
    finally { setSavingSchedule(false); }
  };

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

  const sendStockNow = async () => {
    if (!window.confirm('Send the current stock report to every active customer email group, with a separate location-specific Excel file for each location?')) return;
    setRunningStock(true); setStatus(null);
    try {
      const { data } = await sendDailyStockEmailNow();
      const result = data.result || {};
      setStatus({ type: result.failed ? 'warning' : 'success', message: 'Stock report run finished: ' + (result.sent || 0) + ' location(s) sent, ' + (result.skipped || 0) + ' skipped, ' + (result.failed || 0) + ' failed.' });
    } catch (error) { setStatus({ type: 'error', message: error.response?.data?.error || 'Stock report could not be sent.' }); }
    finally { setRunningStock(false); }
  };

  return (
    <Stack spacing={3}>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
            <Box><Typography variant="h6" fontWeight={700}>Compose email</Typography><Typography variant="body2" color="text.secondary">Send a message using the configured UnoTrace mail server.</Typography></Box>
          </Stack>
          <Stack spacing={1.5}>
            <TextField label="To" placeholder="name@company.com, another@company.com" value={to} onChange={e => setTo(e.target.value)} fullWidth size="small" />
            <Card variant="outlined" sx={{ borderRadius: 2, bgcolor: 'action.hover' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack spacing={1.25}>
                  <Box>
                    <Typography fontWeight={700}>Add recipients from a client</Typography>
                    <Typography variant="caption" color="text.secondary">Choose active contacts belonging to one client. This adds their email addresses to To; manual recipient entry remains available.</Typography>
                  </Box>
                  {recipientDirectoryError && <Alert severity="info">{recipientDirectoryError}</Alert>}
                  <TextField select size="small" fullWidth label="Client" value={selectedRecipientClient}
                    onChange={(event) => { setSelectedRecipientClient(event.target.value); setSelectedContactIds([]); }}
                    disabled={loadingRecipientDirectory || !clientDirectory.length}>
                    {clientDirectory.map((client) => <MenuItem key={client.id} value={String(client.id)}>{client.name}</MenuItem>)}
                  </TextField>
                  {loadingRecipientDirectory ? <Typography variant="caption" color="text.secondary">Loading client contacts…</Typography>
                    : selectedRecipientClient && selectedClientContacts.length === 0
                      ? <Typography variant="caption" color="text.secondary">This client has no active contacts.</Typography>
                      : <>
                        {selectedClientContacts.some((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())) && (
                          <FormControlLabel sx={{ mx: 0 }} control={<Checkbox size="small"
                            checked={selectedClientContacts.filter((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())).every((contact) => selectedContactIds.includes(String(contact.id)))}
                            onChange={(event) => setSelectedContactIds(event.target.checked
                              ? selectedClientContacts.filter((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())).map((contact) => String(contact.id))
                              : [])} />} label={<Typography variant="body2" fontWeight={700}>Select all contacts with email</Typography>} />
                        )}
                        {selectedClientContacts.map((contact) => {
                        const email = String(contact.email || '').trim();
                        const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
                        return <FormControlLabel key={contact.id} sx={{ mx: 0, alignItems: 'flex-start' }}
                          control={<Checkbox size="small" checked={selectedContactIds.includes(String(contact.id))} disabled={!validEmail}
                            onChange={(event) => setSelectedContactIds((current) => event.target.checked
                              ? [...current, String(contact.id)]
                              : current.filter((id) => id !== String(contact.id)))} />}
                          label={<Box sx={{ pt: 0.5 }}><Typography variant="body2" fontWeight={600}>{contact.contact_name}</Typography>
                            <Typography variant="caption" color="text.secondary">{validEmail ? email : 'No valid email address'}{contact.role ? ' · ' + contact.role : ''}</Typography></Box>} />;
                      })}
                      </>}
                  <Stack direction="row" justifyContent="flex-end">
                    <Button size="small" variant="outlined" onClick={addSelectedClientEmails} disabled={!selectedContactIds.length}>Add selected to To</Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
            <Stack direction="row" spacing={1}>
              {!showCc && <Button size="small" onClick={() => setShowCc(true)}>Add CC</Button>}
              {!showBcc && <Button size="small" onClick={() => setShowBcc(true)}>Add BCC</Button>}
            </Stack>
            {showCc && <>
              <TextField label="CC" placeholder="name@company.com" value={cc} onChange={e => setCc(e.target.value)} fullWidth size="small" />
              <Card variant="outlined" sx={{ borderRadius: 2, bgcolor: 'action.hover' }}>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Stack spacing={1.25}>
                    <Box>
                      <Typography fontWeight={700}>Add CC recipients from a client</Typography>
                      <Typography variant="caption" color="text.secondary">Choose active contacts from the selected client. Their email addresses will be added to CC; manual CC entry remains available.</Typography>
                    </Box>
                    {recipientDirectoryError && <Alert severity="info">{recipientDirectoryError}</Alert>}
                    <TextField select size="small" fullWidth label="Client" value={selectedRecipientClient}
                      onChange={(event) => { setSelectedRecipientClient(event.target.value); setSelectedCcContactIds([]); }}
                      disabled={loadingRecipientDirectory || !clientDirectory.length}>
                      {clientDirectory.map((client) => <MenuItem key={client.id} value={String(client.id)}>{client.name}</MenuItem>)}
                    </TextField>
                    {loadingRecipientDirectory ? <Typography variant="caption" color="text.secondary">Loading client contacts…</Typography>
                      : selectedRecipientClient && selectedClientContacts.length === 0
                        ? <Typography variant="caption" color="text.secondary">This client has no active contacts.</Typography>
                        : <>
                          {selectedClientContacts.some((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())) && (
                            <FormControlLabel sx={{ mx: 0 }} control={<Checkbox size="small"
                              checked={selectedClientContacts.filter((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())).every((contact) => selectedCcContactIds.includes(String(contact.id)))}
                              onChange={(event) => setSelectedCcContactIds(event.target.checked
                                ? selectedClientContacts.filter((contact) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact.email || '').trim())).map((contact) => String(contact.id))
                                : [])} />} label={<Typography variant="body2" fontWeight={700}>Select all contacts with email</Typography>} />
                          )}
                          {selectedClientContacts.map((contact) => {
                            const email = String(contact.email || '').trim();
                            const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
                            return <FormControlLabel key={contact.id} sx={{ mx: 0, alignItems: 'flex-start' }}
                              control={<Checkbox size="small" checked={selectedCcContactIds.includes(String(contact.id))} disabled={!validEmail}
                                onChange={(event) => setSelectedCcContactIds((current) => event.target.checked
                                  ? [...current, String(contact.id)]
                                  : current.filter((id) => id !== String(contact.id)))} />}
                              label={<Box sx={{ pt: 0.5 }}><Typography variant="body2" fontWeight={600}>{contact.contact_name}</Typography>
                                <Typography variant="caption" color="text.secondary">{validEmail ? email : 'No valid email address'}{contact.role ? ' · ' + contact.role : ''}</Typography></Box>} />;
                          })}
                        </>}
                    <Stack direction="row" justifyContent="flex-end">
                      <Button size="small" variant="outlined" onClick={addSelectedClientEmailsToCc} disabled={!selectedCcContactIds.length}>Add selected to CC</Button>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </>}
            {showBcc && <TextField label="BCC" placeholder="name@company.com" value={bcc} onChange={e => setBcc(e.target.value)} fullWidth size="small" />}
            <TextField label="Subject" value={subject} onChange={e => { subjectEditedRef.current = true; setSubject(e.target.value); }} fullWidth size="small" />
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
              <Stack direction="row" spacing={0.5} sx={{ p: 0.75, bgcolor: 'action.hover' }}>
                <Tooltip title="Bold"><IconButton size="small" onClick={() => format('bold')}><FormatBold fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Italic"><IconButton size="small" onClick={() => format('italic')}><FormatItalic fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Underline"><IconButton size="small" onClick={() => format('underline')}><FormatUnderlined fontSize="small" /></IconButton></Tooltip>
              </Stack>
              <Box ref={editorRef} contentEditable suppressContentEditableWarning onInput={event => { bodyEditedRef.current = true; setBody(event.currentTarget.innerText); }}
                sx={{ minHeight: 220, p: 2, outline: 0, fontSize: 14, lineHeight: 1.7, '&:empty:before': { content: '"Write your email..."', color: 'text.disabled', pointerEvents: 'none' } }} />
            </Box>

            <Card variant="outlined" sx={{ borderRadius: 2, bgcolor: 'action.hover' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
                  <Box sx={{ flex: 1, minWidth: 220 }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <TableView color="success" fontSize="small" />
                      <Typography fontWeight={700}>Location stock workbook</Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary">Generate a location-specific Excel file. It downloads to your device and is attached to this email automatically.</Typography>
                  </Box>
                  <TextField select size="small" label="Location" value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)} disabled={loadingLocations || generatingWorkbook} sx={{ minWidth: { xs: '100%', sm: 220 } }}>
                    {locations.map(location => <MenuItem key={location.id} value={String(location.id)}>{location.location_name} ({location.location_code})</MenuItem>)}
                  </TextField>
                  <Button variant="contained" startIcon={generatingWorkbook ? <CircularProgress size={16} color="inherit" /> : <Download />} onClick={generateStockWorkbook} disabled={loadingLocations || !selectedLocation || generatingWorkbook}>
                    {generatingWorkbook ? 'Generating…' : 'Generate & attach'}
                  </Button>
                </Stack>
                {stockAttachment && (
                  <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1} sx={{ mt: 1.5 }}>
                    <Chip color="success" variant="outlined" icon={<TableView />} label={stockAttachment.name + ' · ' + (stockAttachment.size / 1024).toFixed(0) + ' KB'} sx={{ maxWidth: '100%' }} />
                    <input ref={replaceInputRef} hidden type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={replaceStockWorkbook} />
                    <Button size="small" variant="outlined" startIcon={<FileUpload />} onClick={() => replaceInputRef.current?.click()}>Replace workbook</Button>
                    <Button size="small" color="error" onClick={() => setStockAttachment(null)}>Remove workbook</Button>
                  </Stack>
                )}
                <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>Edit the downloaded file in Excel, then replace the attached copy with your revised .xlsx file before sending.</Typography>
              </CardContent>
            </Card>

            <input ref={fileInputRef} hidden type="file" multiple accept={ACCEPTED} onChange={handleFiles} />
            <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1}>
              <Button sx={{ marginRight: 2 }} variant="outlined" startIcon={<AttachFile />} onClick={() => fileInputRef.current?.click()}>Attach files</Button>
              <Typography sx={{ alignSelf: 'center' }} variant="caption" color="text.secondary">Up to 5 files · 5 MB each · 8 MB total (including stock workbook)</Typography>
            </Stack>
            {!!attachments.length &&
              <Stack direction="row" flexWrap="nowrap" gap={1} sx={{ overflowX: 'auto', flexShrink: 0, pb: 1, '& .MuiChip-root': { flexShrink: 0 } }}>
                {attachments.map((file, index) => <Chip key={file.name + '-' + index} label={file.name + ' · ' + (file.size / 1024).toFixed(0) + ' KB'} onDelete={() => setAttachments(items => items.filter((_, i) => i !== index))} />)}
              </Stack>}
            <Divider />
            <Stack direction="row" justifyContent="flex-end"><Button variant="contained" startIcon={sending ? <CircularProgress size={16} color="inherit" /> : <Send />} onClick={send} disabled={sending}>{sending ? 'Sending…' : 'Send email'}</Button></Stack>
            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ pt: 0.5 }}>
              <InfoOutlined fontSize="small" color="disabled" />
              <Typography variant="caption" color="text.secondary">This is a system-generated email by UnoTrace</Typography>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center"><Schedule color="action" /><Typography variant="h6" fontWeight={700}>Daily stock email</Typography></Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Sends a separate Excel stock report to each active location email group. Customer locations are not combined.</Typography>
              <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>Every day at 12:00 AM · Asia/Kolkata</Typography>
              <Typography variant="caption" color="text.secondary">Changes apply to the next scheduled run; no email is sent immediately.</Typography>
            </Box>
            <FormControlLabel control={<Switch checked={schedule.enabled} onChange={toggleSchedule} disabled={savingSchedule} />} label={schedule.enabled ? 'Enabled' : 'Paused'} />
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Button variant="outlined" color="primary" onClick={sendStockNow} disabled={runningStock} startIcon={runningStock ? <CircularProgress size={16} /> : <Send />}>{runningStock ? 'Generating and sending…' : 'Send stock report now'}</Button>
          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>This sends real emails to active customer groups. Check the location recipients first.</Typography>
        </CardContent>
      </Card>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center"><Schedule color="action" /><Typography variant="h6" fontWeight={700}>Daily MIS email</Typography></Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Controls the daily MIS report for the previous completed day. Independent of Daily stock email.</Typography>
              <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>Every day at 12:00 AM · Asia/Kolkata</Typography>
              <Typography variant="caption" color="text.secondary">Changes apply to the next scheduled run; no immediate email is sent.</Typography>
            </Box>
            <FormControlLabel control={<Switch checked={misSchedule.enabled} onChange={toggleMisSchedule} disabled={savingMisSchedule} />} label={misSchedule.enabled ? 'Enabled' : 'Paused'} />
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
            Control each scheduled Operational and MIS report independently. All six controls start paused. Enabling a switch only affects its next calendar run; it does not send an email immediately.
          </Typography>
          <Stack divider={<Divider flexItem />}>
            {REPORT_SCHEDULES.map(item => (
              <Stack key={item.key} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={0.5} sx={{ py: 1.25 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700}>{item.label}</Typography>
                  <Typography variant="caption" color="text.secondary">{item.description} · Asia/Kolkata</Typography>
                </Box>
                <FormControlLabel
                  sx={{ mr: 0 }}
                  control={<Switch checked={reportSchedules[item.key] === true} onChange={event => toggleReportSchedule(item.key, event.target.checked)} disabled={loadingReportSchedules || !!savingReportSchedule} />}
                  label={savingReportSchedule === item.key ? 'Saving…' : reportSchedules[item.key] ? 'Enabled' : 'Paused'}
                />
              </Stack>
            ))}
          </Stack>
          {loadingReportSchedules && <Typography variant="caption" color="text.secondary">Loading saved automation settings…</Typography>}
        </CardContent>
      </Card>
      {status && <Alert severity={status.type} onClose={() => setStatus(null)}>{status.message}</Alert>}
    </Stack>
  );
}
