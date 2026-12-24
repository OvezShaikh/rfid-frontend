import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Button, Table, TableBody, TableCell, TableHead, TableRow,
  Chip, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Alert, Snackbar, InputAdornment, IconButton, Divider,
  TableContainer, Stack
} from '@mui/material';
import {
  Add, Business, Person, Email, Phone, Place, Search, Clear, CheckCircle,
  ErrorOutlined, CorporateFare, Edit, ContactsOutlined
} from '@mui/icons-material';
import { getClients, getLocations, createClient, updateClient } from '../services/api';
import ClientContactsDialog from '../components/ClientContactsDialog';

const inputAdornment = (Icon) => <InputAdornment position="start"><Icon sx={{ color: '#98A2B3' }} /></InputAdornment>;

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactsClient, setContactsClient] = useState(null);
  const [editingClientId, setEditingClientId] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    name: '', contact_person: '', email: '', phone: '', location_id: '', status: 'active'
  });
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [clientRes, locRes] = await Promise.all([getClients(), getLocations()]);
      setClients(Array.isArray(clientRes.data) ? clientRes.data : []);
      setLocations(Array.isArray(locRes.data) ? locRes.data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load clients. Ensure the backend is running and you are logged in as Super Admin.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => setFormData({
    name: '', contact_person: '', email: '', phone: '', location_id: '', status: 'active'
  });

  const openAddDialog = () => {
    setEditingClientId(null);
    resetForm();
    setFormError('');
    setOpen(true);
  };

  const openEditDialog = (client) => {
    setEditingClientId(client.id);
    setFormData({
      name: client.name || '',
      contact_person: client.contact_person || '',
      email: client.email || '',
      phone: client.phone || '',
      location_id: client.location_id ?? '',
      status: client.status || 'active'
    });
    setFormError('');
    setOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setFormError('Client name is required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editingClientId) await updateClient(editingClientId, formData);
      else await createClient(formData);
      setOpen(false);
      setToast({
        open: true,
        message: editingClientId ? 'Client updated successfully.' : 'Client added successfully.',
        severity: 'success'
      });
      setEditingClientId(null);
      resetForm();
      await fetchData();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Unable to save this client.');
    } finally {
      setSaving(false);
    }
  };

  const filteredClients = clients.filter((client) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return [client.name, client.contact_person, client.email, client.phone, client.location_name]
      .some((value) => String(value || '').toLowerCase().includes(query));
  });

  const headerCell = {
    color: '#667085', backgroundColor: '#F9FAFB', fontWeight: 700,
    fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em',
    py: 1.75, borderBottom: '1px solid #EAECF0', whiteSpace: 'nowrap'
  };

  if (loading) {
    return <Box sx={{ minHeight: '55vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><CircularProgress size={30} /></Box>;
  }

  return (
    <Box sx={{ maxWidth: 1600, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'flex-end' }} spacing={2.5} sx={{ mb: 3 }}>
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 0.75 }}>
            <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: '#EEF2FF', display: 'grid', placeItems: 'center' }}>
              <Business sx={{ color: '#4F46E5' }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#101828', letterSpacing: '-0.04em' }}>Client Directory</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Maintain customer profiles, linked delivery locations and notification recipients.
          </Typography>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
          <TextField
            size="small" placeholder="Search clients, contacts or locations…" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)} sx={{ width: { xs: '100%', sm: 310 }, bgcolor: '#fff' }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search sx={{ color: '#98A2B3' }} /></InputAdornment>,
              endAdornment: searchQuery ? <InputAdornment position="end"><IconButton size="small" onClick={() => setSearchQuery('')}><Clear fontSize="small" /></IconButton></InputAdornment> : null
            }}
          />
          <Button variant="contained" startIcon={<Add />} onClick={openAddDialog} disableElevation
            sx={{ minHeight: 40, px: 2.5, borderRadius: 2, textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}>
            Add client
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" icon={<ErrorOutlined />} sx={{ mb: 2.5 }}>{error}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2.5 }}>
        <Card variant="outlined" sx={{ flex: 1, p: 2, borderRadius: 2.5, borderColor: '#EAECF0', boxShadow: 'none' }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>TOTAL CLIENTS</Typography>
          <Typography variant="h5" fontWeight={800} color="#101828" sx={{ mt: 0.5 }}>{clients.length}</Typography>
        </Card>
        <Card variant="outlined" sx={{ flex: 1, p: 2, borderRadius: 2.5, borderColor: '#EAECF0', boxShadow: 'none' }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>ACTIVE CLIENTS</Typography>
          <Typography variant="h5" fontWeight={800} color="#027A48" sx={{ mt: 0.5 }}>{clients.filter(c => c.status === 'active').length}</Typography>
        </Card>
        <Card variant="outlined" sx={{ flex: 1, p: 2, borderRadius: 2.5, borderColor: '#EAECF0', boxShadow: 'none' }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>LINKED LOCATIONS</Typography>
          <Typography variant="h5" fontWeight={800} color="#175CD3" sx={{ mt: 0.5 }}>{clients.filter(c => c.location_id || c.location_name).length}</Typography>
        </Card>
      </Stack>

      <Card variant="outlined" sx={{ borderRadius: 2.5, borderColor: '#EAECF0', boxShadow: '0 4px 18px rgba(16,24,40,0.04)', overflow: 'hidden' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={0.5} sx={{ px: 2.5, py: 2, borderBottom: '1px solid #EAECF0' }}>
          <Box>
            <Typography fontWeight={750} color="#101828">Customers</Typography>
            <Typography variant="caption" color="text.secondary">{filteredClients.length} of {clients.length} clients</Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">Manage each customer's notification contacts from the Actions column.</Typography>
        </Stack>
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table sx={{ minWidth: 980 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={headerCell}>Client</TableCell>
                <TableCell sx={headerCell}>Primary contact</TableCell>
                <TableCell sx={headerCell}>Contact information</TableCell>
                <TableCell sx={headerCell}>Delivery location</TableCell>
                <TableCell sx={headerCell} align="center">Status</TableCell>
                <TableCell sx={headerCell} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredClients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 8, borderBottom: 0 }}>
                    <Box sx={{ display: 'grid', placeItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 52, height: 52, borderRadius: '50%', bgcolor: '#F2F4F7', display: 'grid', placeItems: 'center' }}>
                        <CorporateFare sx={{ fontSize: 26, color: '#98A2B3' }} />
                      </Box>
                      <Typography fontWeight={700} color="#344054">{searchQuery ? 'No matching clients' : 'No clients added yet'}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {searchQuery ? 'Try a different search term.' : 'Add your first client to build the customer directory.'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : filteredClients.map((client) => (
                <TableRow key={client.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell sx={{ py: 2.25, minWidth: 190 }}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: 1.75, bgcolor: '#F2F4FF', display: 'grid', placeItems: 'center' }}>
                        <Business sx={{ fontSize: 19, color: '#4F46E5' }} />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={750} color="#101828" sx={{ overflowWrap: 'anywhere' }}>{client.name}</Typography>
                        <Typography variant="caption" color="text.secondary">Client ID · {client.id}</Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Person sx={{ fontSize: 16, color: '#98A2B3' }} />
                      <Typography variant="body2" color="#344054">{client.contact_person || '—'}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ minWidth: 205 }}>
                    <Stack spacing={0.65}>
                      {client.email && <Stack direction="row" spacing={0.75} alignItems="center"><Email sx={{ fontSize: 15, color: '#98A2B3' }} /><Typography variant="body2" color="#475467" sx={{ overflowWrap: 'anywhere' }}>{client.email}</Typography></Stack>}
                      {client.phone && <Stack direction="row" spacing={0.75} alignItems="center"><Phone sx={{ fontSize: 15, color: '#98A2B3' }} /><Typography variant="body2" color="#475467">{client.phone}</Typography></Stack>}
                      {!client.email && !client.phone && <Typography variant="body2" color="text.disabled">Not provided</Typography>}
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ minWidth: 160 }}>
                    {client.location_name ? (
                      <Chip icon={<Place sx={{ fontSize: '15px !important' }} />} label={client.location_name} size="small"
                        sx={{ maxWidth: 180, bgcolor: '#EFF8FF', color: '#175CD3', fontWeight: 650, borderRadius: 1.25 }} />
                    ) : <Typography variant="body2" color="text.disabled">Not linked</Typography>}
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: 100 }}>
                    <Chip label={String(client.status || 'inactive').toUpperCase()} size="small"
                      color={client.status === 'active' ? 'success' : 'default'} variant="outlined"
                      sx={{ fontWeight: 750, fontSize: 10, letterSpacing: '0.04em' }} />
                  </TableCell>
                  <TableCell align="right" sx={{ minWidth: 205 }}>
                    <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                      <Button size="small" variant="outlined" startIcon={<ContactsOutlined />} onClick={() => setContactsClient(client)}
                        sx={{ textTransform: 'none', borderRadius: 1.5, fontWeight: 700, whiteSpace: 'nowrap', borderColor: '#D0D5DD', color: '#344054' }}>
                        Manage contacts
                      </Button>
                      <IconButton size="small" aria-label={`Edit ${client.name}`} onClick={() => openEditDialog(client)}
                        sx={{ border: '1px solid #EAECF0', borderRadius: 1.5 }}>
                        <Edit fontSize="small" />
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={open} onClose={() => !saving && setOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: '#101828', px: 3, pt: 3 }}>
          {editingClientId ? 'Edit client details' : 'Add new client'}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
            Maintain the customer's primary profile and linked delivery location.
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pt: '16px !important' }}>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <TextField label="Client / company name" required fullWidth value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              InputProps={{ startAdornment: inputAdornment(Business) }} />
            <TextField label="Primary contact person" fullWidth value={formData.contact_person}
              onChange={e => setFormData({ ...formData, contact_person: e.target.value })}
              InputProps={{ startAdornment: inputAdornment(Person) }} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
              <TextField label="Email address" type="email" fullWidth value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                InputProps={{ startAdornment: inputAdornment(Email) }} />
              <TextField label="Phone number" fullWidth value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                InputProps={{ startAdornment: inputAdornment(Phone) }} />
            </Box>
            <TextField select label="Client status" fullWidth value={formData.status}
              onChange={e => setFormData({ ...formData, status: e.target.value })}>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
            <TextField select label="Linked delivery location" fullWidth value={formData.location_id}
              onChange={e => setFormData({ ...formData, location_id: e.target.value })}
              helperText="Link this client to a specific customer location."
              InputProps={{ startAdornment: inputAdornment(Place) }}>
              <MenuItem value=""><em>None</em></MenuItem>
              {locations.map(loc => <MenuItem key={loc.id} value={loc.id}>{loc.location_name}</MenuItem>)}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2.5 }}>
          <Button onClick={() => setOpen(false)} disabled={saving} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disableElevation disabled={saving || !formData.name.trim()}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <CheckCircle />}
            sx={{ textTransform: 'none', fontWeight: 750, px: 2.5 }}>
            {saving ? 'Saving…' : editingClientId ? 'Save changes' : 'Save client'}
          </Button>
        </DialogActions>
      </Dialog>

      <ClientContactsDialog client={contactsClient} open={Boolean(contactsClient)} onClose={() => setContactsClient(null)} />
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={toast.severity} sx={{ width: '100%' }}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
