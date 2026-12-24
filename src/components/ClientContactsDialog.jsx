import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, FormControlLabel, IconButton,
  Stack, TextField, Typography
} from '@mui/material';
import { Add, DeleteOutline, EditOutlined, Phone, Email } from '@mui/icons-material';
import {
  getClientContacts, createClientContact, updateClientContact, deleteClientContact
} from '../services/api';

const blank = {
  contact_name: '', role: '', email: '', phone: '', is_active: true,
  notify_dc_created_email: false, notify_dc_created_sms: false,
  notify_dc_acknowledged_email: false, notify_dc_acknowledged_sms: false,
  notify_mis_email: false, notify_operational_email: false
};

const groups = [
  { title: 'Delivery challan created', fields: [['notify_dc_created_email', 'Email'], ['notify_dc_created_sms', 'SMS']] },
  { title: 'Delivery challan acknowledged', fields: [['notify_dc_acknowledged_email', 'Email'], ['notify_dc_acknowledged_sms', 'SMS']] },
  { title: 'Reports', fields: [['notify_mis_email', 'MIS email'], ['notify_operational_email', 'Operational email']] }
];

export default function ClientContactsDialog({ client, open, onClose }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blank);

  const load = async () => {
    if (!client?.id) return;
    setLoading(true); setError('');
    try { const res = await getClientContacts(client.id); setContacts(Array.isArray(res.data) ? res.data : []); }
    catch (e) { setError(e.response?.data?.error || 'Unable to load customer contacts. Apply the reviewed contact migration first.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (open) load(); }, [open, client?.id]);

  const startAdd = () => { setEditingId(null); setForm({ ...blank }); setEditorOpen(true); };
  const startEdit = (contact) => {
    setEditingId(contact.id);
    setForm(Object.fromEntries(Object.keys(blank).map((key) => [key, key.startsWith('notify_') || key === 'is_active' ? Boolean(contact[key]) : (contact[key] || '')])));
    setEditorOpen(true);
  };
  const save = async () => {
    if (!form.contact_name.trim() || (!form.email.trim() && !form.phone.trim())) {
      setError('Enter a contact name and at least one email address or mobile number.'); return;
    }
    setSaving(true); setError('');
    try {
      if (editingId) await updateClientContact(client.id, editingId, form);
      else await createClientContact(client.id, form);
      setEditorOpen(false); await load();
    } catch (e) { setError(e.response?.data?.error || 'Unable to save this contact.'); }
    finally { setSaving(false); }
  };
  const remove = async (contact) => {
    if (!window.confirm(`Delete contact ${contact.contact_name}? This removes only this contact record.`)) return;
    try { await deleteClientContact(client.id, contact.id); await load(); }
    catch (e) { setError(e.response?.data?.error || 'Unable to delete contact.'); }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {client?.name} — Customer Contacts
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Super Admin controls who receives each customer email or SMS.
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="subtitle2" color="text.secondary">{contacts.length} contact(s)</Typography>
          <Button startIcon={<Add />} variant="contained" onClick={startAdd}>Add Contact</Button>
        </Stack>
        {loading ? <Box sx={{ py: 5, textAlign: 'center' }}><CircularProgress /></Box> : contacts.length === 0 ? (
          <Alert severity="info">No additional contacts yet. Existing client email and phone fields are preserved and are not changed by this panel.</Alert>
        ) : contacts.map((contact) => (
          <Box key={contact.id} sx={{ border: '1px solid #EAECF0', borderRadius: 2, p: 2, mb: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={700}>{contact.contact_name}</Typography>
                  <Chip size="small" label={contact.is_active ? 'Active' : 'Inactive'} color={contact.is_active ? 'success' : 'default'} />
                </Stack>
                <Typography variant="caption" color="text.secondary">{contact.role || 'No responsibility assigned'}</Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 1 }}>
                  {contact.email && <Typography variant="body2"><Email fontSize="inherit" /> {contact.email}</Typography>}
                  {contact.phone && <Typography variant="body2"><Phone fontSize="inherit" /> {contact.phone}</Typography>}
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                  {groups.map(g => g.fields.filter(([key]) => Boolean(contact[key])).map(([, label]) => label + ' · ' + g.title).join(', ')).filter(Boolean).join(' | ') || 'No notification subscriptions'}
                </Typography>
              </Box>
              <Stack direction="row">
                <IconButton onClick={() => startEdit(contact)} aria-label="Edit contact"><EditOutlined /></IconButton>
                <IconButton onClick={() => remove(contact)} aria-label="Delete contact"><DeleteOutline /></IconButton>
              </Stack>
            </Stack>
          </Box>
        ))}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
      <Dialog open={editorOpen} onClose={() => !saving && setEditorOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Customer Contact' : 'Add Customer Contact'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Contact person" required value={form.contact_name} onChange={e => setForm({ ...form, contact_name: e.target.value })} />
            <TextField label="Responsibility / Role" placeholder="Receiving, Dispatch, MIS, Accounts..." value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} />
            <TextField label="Email address" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            <TextField label="Mobile number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <FormControlLabel control={<Checkbox checked={Boolean(form.is_active)} onChange={e => setForm({ ...form, is_active: e.target.checked })} />} label="Contact is active" />
            <Divider />
            <Typography fontWeight={700}>Notification subscriptions</Typography>
            <Alert severity="info">Every subscription starts OFF. Enable only the messages this person is responsible for receiving.</Alert>
            {groups.map(group => (
              <Box key={group.title}>
                <Typography variant="subtitle2">{group.title}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
                  {group.fields.map(([key, label]) => (
                    <Box key={key} sx={{ width: { xs: '100%', sm: '50%' } }}>
                      <FormControlLabel control={<Checkbox
                        checked={Boolean(form[key])}
                        disabled={(key.endsWith('_email') && !form.email.trim()) || (key.endsWith('_sms') && !form.phone.trim())}
                        onChange={e => setForm({ ...form, [key]: e.target.checked })}
                      />} label={label} />
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditorOpen(false)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Contact'}</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
