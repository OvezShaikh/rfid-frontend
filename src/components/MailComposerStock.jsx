import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, FormControlLabel, IconButton, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { AttachFile, FormatBold, FormatItalic, FormatUnderlined, Send, Schedule } from '@mui/icons-material';
import { getDailyStockEmailSchedule, saveDailyStockEmailSchedule, sendComposedEmail, sendDailyStockEmailNow } from '../services/api';

const ACCEPTED = '.pdf,.xlsx,.xls,.csv,.doc,.docx,.png,.jpg,.jpeg,.txt';
const MAX_FILE = 5 * 1024 * 1024;
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, contentType: file.type || 'application/octet-stream', contentBase64: String(reader.result).split(',')[1] || '', size: file.size });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MailComposerStock() {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [runningStock, setRunningStock] = useState(false);
  const [schedule, setSchedule] = useState({ enabled: false, time: '00:00', timezone: 'Asia/Kolkata' });
  const [status, setStatus] = useState(null);

  useEffect(() => {
    getDailyStockEmailSchedule().then(({ data }) => setSchedule(data))
      .catch(() => setStatus({ type: 'error', message: 'Could not load daily stock email settings.' }));
  }, []);

  const handleFiles = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (attachments.length + selected.length > 5) return setStatus({ type: 'error', message: 'You can attach up to 5 files.' });
    try {
      const next = [];
      for (const file of selected) {
        if (file.size > MAX_FILE) throw new Error(`${file.name} is larger than 5 MB.`);
        next.push(await readFile(file));
      }
      if (attachments.reduce((sum, file) => sum + file.size, 0) + next.reduce((sum, file) => sum + file.size, 0) > 8 * 1024 * 1024) throw new Error('Total attachment size must not exceed 8 MB.');
      setAttachments(current => [...current, ...next]);
      setStatus(null);
    } catch (error) { setStatus({ type: 'error', message: error.message || 'Unable to read attachment.' }); }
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
      await sendComposedEmail({ to, cc, bcc, subject, body: bodyText, bodyHtml, attachments: attachments.map(({ name, contentType, contentBase64 }) => ({ name, contentType, contentBase64 })) });
      setStatus({ type: 'success', message: 'Email sent successfully. The delivery has been added to the email log.' });
      setTo(''); setCc(''); setBcc(''); setSubject(''); setBody(''); setAttachments([]);
      if (editorRef.current) editorRef.current.innerHTML = '';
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

  const sendStockNow = async () => {
    if (!window.confirm('Send the current stock report to every active customer email group, with a separate location-specific Excel file for each location?')) return;
    setRunningStock(true); setStatus(null);
    try {
      const { data } = await sendDailyStockEmailNow();
      const result = data.result || {};
      setStatus({ type: result.failed ? 'warning' : 'success', message: `Stock report run finished: ${result.sent || 0} location(s) sent, ${result.skipped || 0} skipped, ${result.failed || 0} failed.` });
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
            <Stack direction="row" spacing={1}>
              {!showCc && <Button size="small" onClick={() => setShowCc(true)}>Add CC</Button>}
              {!showBcc && <Button size="small" onClick={() => setShowBcc(true)}>Add BCC</Button>}
            </Stack>
            {showCc && <TextField label="CC" placeholder="name@company.com" value={cc} onChange={e => setCc(e.target.value)} fullWidth size="small" />}
            {showBcc && <TextField label="BCC" placeholder="name@company.com" value={bcc} onChange={e => setBcc(e.target.value)} fullWidth size="small" />}
            <TextField label="Subject" value={subject} onChange={e => setSubject(e.target.value)} fullWidth size="small" />
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
              <Stack direction="row" spacing={0.5} sx={{ p: 0.75, bgcolor: 'action.hover' }}>
                <Tooltip title="Bold"><IconButton size="small" onClick={() => format('bold')}><FormatBold fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Italic"><IconButton size="small" onClick={() => format('italic')}><FormatItalic fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Underline"><IconButton size="small" onClick={() => format('underline')}><FormatUnderlined fontSize="small" /></IconButton></Tooltip>
              </Stack>
              <Box ref={editorRef} contentEditable suppressContentEditableWarning onInput={event => setBody(event.currentTarget.innerText)}
                sx={{ minHeight: 220, p: 2, outline: 0, fontSize: 14, lineHeight: 1.7, '&:empty:before': { content: '"Write your email..."', color: 'text.disabled', pointerEvents: 'none' } }} />
            </Box>
            <input ref={fileInputRef} hidden type="file" multiple accept={ACCEPTED} onChange={handleFiles} />
            <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1}>
              <Button sx={{marginRight:2}} variant="outlined" startIcon={<AttachFile />} onClick={() => fileInputRef.current?.click()}>Attach files</Button>
              <Typography sx={{alignSelf: 'center'}} variant="caption" color="text.secondary">Up to 5 files · 5 MB each · 8 MB total</Typography>
            </Stack>
            {!!attachments.length && 
            <Stack
              direction="row"
              flexWrap="nowrap"
              gap={1}
              sx={{ overflowX: 'auto', flexShrink: 0, pb: 1, '& .MuiChip-root': { flexShrink: 0 } }}
            >{attachments.map((file, index) => <Chip key={`${file.name}-${index}`} label={`${file.name} · ${(file.size / 1024).toFixed(0)} KB`} onDelete={() => setAttachments(items => items.filter((_, i) => i !== index))} />)}</Stack>}
            <Divider />
            <Stack direction="row" justifyContent="flex-end"><Button variant="contained" startIcon={sending ? <CircularProgress size={16} color="inherit" /> : <Send />} onClick={send} disabled={sending}>{sending ? 'Sending…' : 'Send email'}</Button></Stack>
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
              <Typography variant="caption" color="text.secondary">Automation is initially paused. Enable it after verifying recipients and the report.</Typography>
            </Box>
            <FormControlLabel control={<Switch checked={schedule.enabled} onChange={toggleSchedule} disabled={savingSchedule} />} label={schedule.enabled ? 'Enabled' : 'Paused'} />
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Button variant="outlined" color="primary" onClick={sendStockNow} disabled={runningStock} startIcon={runningStock ? <CircularProgress size={16} /> : <Send />}>{runningStock ? 'Generating and sending…' : 'Send stock report now'}</Button>
          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>This sends real emails to active customer groups. Check the location recipients first.</Typography>
        </CardContent>
      </Card>
      {status && <Alert severity={status.type} onClose={() => setStatus(null)}>{status.message}</Alert>}
    </Stack>
  );
}
