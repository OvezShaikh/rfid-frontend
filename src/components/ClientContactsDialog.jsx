import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, FormControlLabel, IconButton,
  Stack, TextField, Typography, Paper
} from '@mui/material';
import { Add, DeleteOutlined, EditOutlined, Phone, Email, Close } from '@mui/icons-material';
import {
  getClientContacts, createClientContact, updateClientContact, deleteClientContact
} from '../services/api';

const blank = {
  contact_name: '', role: '', email: '', phone: '', is_active: true,
  notify_dc_created_email: false, notify_dc_created_sms: false,
  notify_dc_acknowledged_email: false, notify_dc_acknowledged_sms: false,
  notify_component_dispatch_sms: false,
  notify_component_received_sms: false,
  notify_component_returned_sms: false,
  notify_mis_email: false, notify_mis_sms: false,
  notify_operational_email: false, notify_operational_sms: false
};

const notificationGroups = [
  {
    title: 'Delivery challan created',
    description: 'When a new delivery challan is generated.',
    items: [{ label: 'Delivery challan created', email: 'notify_dc_created_email', sms: 'notify_dc_created_sms' }]
  },
  {
    title: 'Delivery challan acknowledged',
    description: 'When the receiving acknowledgement is completed.',
    items: [{ label: 'Delivery challan acknowledged', email: 'notify_dc_acknowledged_email', sms: 'notify_dc_acknowledged_sms' }]
  },
  {
    title: 'Handheld component movements',
    description: 'Notifications based on RFID component scans. Vehicle and driver details are not used.',
    items: [
      { label: 'Components dispatched', sms: 'notify_component_dispatch_sms' },
      { label: 'Components received', sms: 'notify_component_received_sms' },
      { label: 'Components returned', sms: 'notify_component_returned_sms' }
    ]
  },
  {
    title: 'Reports',
    description: 'Choose channels separately for each report.',
    items: [
      { label: 'MIS report', email: 'notify_mis_email', sms: 'notify_mis_sms' },
      { label: 'Operational report', email: 'notify_operational_email', sms: 'notify_operational_sms' }
    ]
  }
];

const channelLabels = {
  notify_dc_created_email: 'DC created · Email',
  notify_dc_created_sms: 'DC created · SMS',
  notify_dc_acknowledged_email: 'DC acknowledged · Email',
  notify_dc_acknowledged_sms: 'DC acknowledged · SMS',
  notify_component_dispatch_sms: 'Component dispatch · SMS',
  notify_component_received_sms: 'Component received · SMS',
  notify_component_returned_sms: 'Component returned · SMS',
  notify_mis_email: 'MIS · Email',
  notify_mis_sms: 'MIS · SMS',
  notify_operational_email: 'Operational · Email',
  notify_operational_sms: 'Operational · SMS'
};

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
    setLoading(true);
    setError('');
    try {
      const res = await getClientContacts(client.id);
      setContacts(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to load customer contacts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open, client?.id]);

  const startAdd = () => {
    setEditingId(null);
    setForm({ ...blank });
    setError('');
    setEditorOpen(true);
  };

  const startEdit = (contact) => {
    setEditingId(contact.id);
    setForm(Object.fromEntries(Object.keys(blank).map((key) => [
      key,
      key.startsWith('notify_') || key === 'is_active'
        ? Boolean(contact[key])
        : (contact[key] || '')
    ])));
    setError('');
    setEditorOpen(true);
  };

  const save = async () => {
    if (!form.contact_name.trim() || (!form.email.trim() && !form.phone.trim())) {
      setError('Enter a contact name and at least one email address or mobile number.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) await updateClientContact(client.id, editingId, form);
      else await createClientContact(client.id, form);
      setEditorOpen(false);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to save this contact.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (contact) => {
    if (!window.confirm(`Delete contact ${contact.contact_name}? This removes only this contact record.`)) return;
    try {
      await deleteClientContact(client.id, contact.id);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to delete contact.');
    }
  };

  const selectedLabels = (contact) => Object.entries(channelLabels)
    .filter(([key]) => Boolean(contact[key]))
    .map(([, label]) => label);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 2, overflow: 'hidden', maxHeight: 'min(90vh, 900px)' } }}>
      <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2, pr: 7, position: 'relative', borderBottom: '1px solid #EAECF0', bgcolor: '#FFFFFF' }}>
        <Typography variant="h6" fontWeight={750} color="#101828">
          Manage customer contacts
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {client?.name || 'Client'} · Manage recipients and notification preferences
        </Typography>
        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Close contacts"
          sx={{ position: 'absolute', top: 16, right: 16 }}
        >
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ bgcolor: '#F5F7FA', px: { xs: 1.5, sm: 3 }, py: { xs: 2, sm: 2.5 }, overflowX: 'hidden', minWidth: 0 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1.5} sx={{ mb: 2, p: { xs: 1.5, sm: 2 }, bgcolor: '#FFFFFF', border: '1px solid #E4E7EC', borderRadius: 1.5 }}>
          <Box>
            <Typography fontWeight={700} color="#101828">{contacts.length} contact{contacts.length === 1 ? '' : 's'}</Typography>
            <Typography variant="caption" color="text.secondary">Recipients are configured independently for each client.</Typography>
          </Box>
          <Button startIcon={<Add />} variant="contained" onClick={startAdd} disableElevation sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 700 }}>
            Add contact
          </Button>
        </Stack>

        {loading ? (
          <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress size={28} /></Box>
        ) : contacts.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2, bgcolor: '#fff', borderStyle: 'dashed' }}>
            <Typography fontWeight={700} color="#344054">No additional contacts yet</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Add the people who should receive this client's delivery and report notifications.
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {contacts.map((contact) => {
              const labels = selectedLabels(contact);
              return (
                <Paper key={contact.id} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, minWidth: 0, width: '100%', boxSizing: 'border-box', borderRadius: 1.5, bgcolor: '#fff', borderColor: '#E4E7EC', boxShadow: '0 1px 2px rgba(16,24,40,0.04)' }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'flex-start' }} spacing={1.5} sx={{ minWidth: 0, width: '100%' }}>
                    <Box sx={{ minWidth: 0, flex: 1, width: '100%' }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography fontWeight={750} color="#101828">{contact.contact_name}</Typography>
                        <Chip size="small" label={contact.is_active ? 'Active' : 'Inactive'} color={contact.is_active ? 'success' : 'default'} variant="outlined" />
                      </Stack>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{contact.role || 'No role specified'}</Typography>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 2 }} sx={{ mt: 1 }}>
                        {contact.email && <Stack direction="row" spacing={0.75} alignItems="center"><Email sx={{ fontSize: 16, color: '#667085' }} /><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{contact.email}</Typography></Stack>}
                        {contact.phone && <Stack direction="row" spacing={0.75} alignItems="center"><Phone sx={{ fontSize: 16, color: '#667085' }} /><Typography variant="body2">{contact.phone}</Typography></Stack>}
                      </Stack>
                      <Divider sx={{ my: 1.5 }} />
                      <Typography variant="caption" fontWeight={700} color="#475467">NOTIFICATION SUBSCRIPTIONS</Typography>
                      <Box
                        sx={{
                          mt: 1,
                          width: '100%',
                          minWidth: 0,
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                          gap: 0.75,
                          overflow: 'hidden',
                        }}
                      >
                        {labels.length ? labels.map((label) => (
                          <Chip
                            key={label}
                            size="small"
                            label={label}
                            sx={{
                              width: '100%',
                              maxWidth: '100%',
                              minWidth: 0,
                              height: 'auto',
                              minHeight: 30,
                              justifyContent: 'flex-start',
                              bgcolor: '#F2F4F7',
                              color: '#344054',
                              borderRadius: 1,
                              '& .MuiChip-label': {
                                display: 'block',
                                whiteSpace: 'normal',
                                overflowWrap: 'anywhere',
                                textAlign: 'left',
                                px: 1,
                                py: 0.5,
                              },
                            }}
                          />
                        )) : <Typography variant="caption" color="text.secondary">No subscriptions enabled</Typography>}
                      </Box>
                    </Box>
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center" sx={{ flexShrink: 0, alignSelf: { xs: 'flex-end', sm: 'flex-start' } }}>
                      <Button size="small" startIcon={<EditOutlined />} onClick={() => startEdit(contact)} sx={{ textTransform: 'none' }}>Edit</Button>
                      <IconButton size="small" color="error" onClick={() => remove(contact)} aria-label={`Delete ${contact.contact_name}`}><DeleteOutlined fontSize="small" /></IconButton>
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5, borderTop: '1px solid #EAECF0', bgcolor: '#FFFFFF' }}>
        <Button onClick={onClose} sx={{ textTransform: 'none' }}>Close</Button>
      </DialogActions>

      <Dialog open={editorOpen} onClose={() => !saving && setEditorOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2, overflow: 'hidden' } }}>
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" fontWeight={750}>{editingId ? 'Edit contact' : 'Add contact'}</Typography>
          <Typography variant="body2" color="text.secondary">Contact details and notification preferences</Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Contact person" required fullWidth value={form.contact_name} onChange={e => setForm({ ...form, contact_name: e.target.value })} />
            <TextField label="Responsibility / role" placeholder="Receiving, Dispatch, MIS, Accounts..." fullWidth value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} />
            <TextField label="Email address" type="email" fullWidth value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            <TextField label="Mobile number" fullWidth value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <FormControlLabel control={<Checkbox checked={Boolean(form.is_active)} onChange={e => setForm({ ...form, is_active: e.target.checked })} />} label="Contact is active" />
            <Divider />
            <Box>
              <Typography fontWeight={750} color="#101828">Notification preferences</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Select Email, SMS, or both for each event. All options start disabled.
              </Typography>
            </Box>
            <Stack spacing={1.5}>
              {notificationGroups.map((group) => (
                <Paper key={group.title} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 1.5, borderColor: '#E4E7EC', bgcolor: '#FFFFFF' }}>
                  <Typography fontWeight={750} color="#344054">{group.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{group.description}</Typography>
                  <Stack spacing={1.25} sx={{ mt: 1.5 }}>
                    {group.items.map((item) => (
                      <Box key={item.label} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 190px' }, alignItems: 'center', gap: 1, py: 0.5 }}>
                        <Typography variant="body2" fontWeight={600} color="#475467">{item.label}</Typography>
                        <Stack direction="row" spacing={1} justifyContent={{ xs: 'flex-start', sm: 'flex-end' }}>
                          {item.email && <FormControlLabel
                            sx={{ mr: 0, minWidth: 82 }}
                            control={<Checkbox size="small" checked={Boolean(form[item.email])} disabled={!form.email.trim()} onChange={e => setForm({ ...form, [item.email]: e.target.checked })} />}
                            label={<Typography variant="body2">Email</Typography>}
                          />}
                          {item.sms && <FormControlLabel
                            sx={{ mr: 0, minWidth: 72 }}
                            control={<Checkbox size="small" checked={Boolean(form[item.sms])} disabled={!form.phone.trim()} onChange={e => setForm({ ...form, [item.sms]: e.target.checked })} />}
                            label={<Typography variant="body2">SMS</Typography>}
                          />}
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              ))}
            </Stack>
            <Alert severity="info">Email requires an email address. SMS requires a valid Indian mobile number. Enabling a preference does not itself send a message.</Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setEditorOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving} disableElevation sx={{ textTransform: 'none', fontWeight: 700 }}>
            {saving ? 'Saving…' : 'Save contact'}
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
