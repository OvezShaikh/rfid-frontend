import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, Button, Table, TableBody, TableCell, TableHead, TableRow,
  Chip, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Alert, Snackbar, InputAdornment, IconButton,
  TableContainer, Stack, useMediaQuery, useTheme
} from '@mui/material';
import {
  Add, Business, Person, Email, Phone, Place, Search, Clear, CheckCircle,
  ErrorOutlined, CorporateFare, Edit, ContactsOutlined
} from '@mui/icons-material';
import { getClients, getLocations, createClient, updateClient } from '../services/api';
import ClientContactsDialog from '../components/ClientContactsDialog';

const inputAdornment = (Icon) => (
  <InputAdornment position="start"><Icon sx={{ color: '#98A2B3' }} /></InputAdornment>
);

const surfaceSx = {
  borderColor: '#E4E7EC',
  borderRadius: 3,
  boxShadow: '0 1px 3px rgba(16,24,40,0.05)'
};

export default function Clients() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmall = useMediaQuery(theme.breakpoints.down('sm'));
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
    color: '#667085',
    backgroundColor: '#F8FAFC',
    fontWeight: 750,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.055em',
    py: 1.8,
    borderBottom: '1px solid #EAECF0',
    whiteSpace: 'nowrap'
  };

  const renderClientActions = (client, compact = false) => (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ width: '100%', justifyContent: compact ? 'stretch' : 'flex-end' }}
    >
      <Button
        size="small"
        variant="outlined"
        startIcon={<ContactsOutlined />}
        onClick={() => setContactsClient(client)}
        sx={{
          flex: compact ? 1 : '0 0 auto',
          minWidth: 0,
          minHeight: 36,
          px: 1.5,
          textTransform: 'none',
          borderRadius: 2,
          fontWeight: 700,
          whiteSpace: 'nowrap',
          borderColor: '#D0D5DD',
          color: '#344054',
          '&:hover': { borderColor: '#98A2B3', bgcolor: '#F9FAFB' }
        }}
      >
        Manage contacts
      </Button>
      <IconButton
        size="small"
        aria-label={`Edit ${client.name}`}
        onClick={() => openEditDialog(client)}
        sx={{
          width: 36,
          height: 36,
          flex: '0 0 36px',
          border: '1px solid #EAECF0',
          borderRadius: 2,
          color: '#475467',
          '&:hover': { bgcolor: '#F2F4F7' }
        }}
      >
        <Edit fontSize="small" />
      </IconButton>
    </Stack>
  );

  if (loading) {
    return (
      <Box sx={{ minHeight: '55vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <CircularProgress size={30} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 1600, minWidth: 0, mx: 'auto', pb: 3, overflowX: 'clip' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 0.65 }}>
            <Box sx={{
              width: 42, height: 42, flex: '0 0 42px', borderRadius: 2.5,
              bgcolor: '#EEF2FF', display: 'grid', placeItems: 'center'
            }}>
              <Business sx={{ color: '#4F46E5', fontSize: 22 }} />
            </Box>
            <Typography
              variant="h4"
              sx={{ fontWeight: 800, color: '#101828', letterSpacing: '-0.035em', fontSize: { xs: 25, sm: 30, md: 32 } }}
            >
              Client Directory
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            Manage customer profiles, delivery locations and notification recipients.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openAddDialog}
          disableElevation
          sx={{
            minHeight: { xs: 48, sm: 42 },
            height: { xs: 48, sm: 42 },
            minWidth: { xs: '100%', sm: 132 },
            px: 2.25,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 750,
            whiteSpace: 'nowrap',
            flex: '0 0 auto'
          }}
        >
          Add client
        </Button>
      </Stack>

      {error && <Alert severity="error" icon={<ErrorOutlined />} sx={{ mb: 2.5 }}>{error}</Alert>}

      <Card variant="outlined" sx={{ ...surfaceSx, p: { xs: 1.5, sm: 2 }, mb: 2.5, overflow: 'visible', height: 'auto', minHeight: 0, flex: '0 0 auto', alignSelf: 'stretch' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.25}
          alignItems="stretch"
          sx={{ width: '100%', minWidth: 0, height: 'auto', minHeight: 0, flex: '0 0 auto', alignContent: 'start' }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search clients, contacts or locations"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{
              flex: '1 1 360px',
              minWidth: 0,
              '& .MuiOutlinedInput-root': {
                minHeight: 42,
                bgcolor: '#FFFFFF',
                borderRadius: 2
              },
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#D0D5DD' },
              '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#98A2B3' },
              '& .MuiInputBase-input': { minWidth: 0 }
            }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search sx={{ color: '#98A2B3' }} /></InputAdornment>,
              endAdornment: searchQuery ? (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Clear search" onClick={() => setSearchQuery('')}>
                    <Clear fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null
            }}
          />
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, whiteSpace: 'nowrap', px: 0.5 }}
          >
            {filteredClients.length} {filteredClients.length === 1 ? 'result' : 'results'}
          </Typography>
        </Stack>
      </Card>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
        gap: 1.5,
        mb: 2.5
      }}>
        <Card variant="outlined" sx={{ ...surfaceSx, p: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={750} letterSpacing="0.04em">TOTAL CLIENTS</Typography>
          <Typography variant="h5" fontWeight={800} color="#101828" sx={{ mt: 0.5 }}>{clients.length}</Typography>
        </Card>
        <Card variant="outlined" sx={{ ...surfaceSx, p: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={750} letterSpacing="0.04em">ACTIVE CLIENTS</Typography>
          <Typography variant="h5" fontWeight={800} color="#027A48" sx={{ mt: 0.5 }}>{clients.filter(c => c.status === 'active').length}</Typography>
        </Card>
        <Card variant="outlined" sx={{ ...surfaceSx, p: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={750} letterSpacing="0.04em">LINKED LOCATIONS</Typography>
          <Typography variant="h5" fontWeight={800} color="#175CD3" sx={{ mt: 0.5 }}>{clients.filter(c => c.location_id || c.location_name).length}</Typography>
        </Card>
      </Box>

      <Card variant="outlined" sx={{ ...surfaceSx, overflow: 'hidden' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={0.5}
          sx={{ px: { xs: 2, sm: 2.5 }, py: 2, borderBottom: '1px solid #EAECF0' }}
        >
          <Box>
            <Typography fontWeight={800} color="#101828">Customers</Typography>
            <Typography variant="caption" color="text.secondary">
              Showing {filteredClients.length} of {clients.length} clients
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Contact recipients and profile actions are available on each client.
          </Typography>
        </Stack>

        {filteredClients.length === 0 ? (
          <Box sx={{ display: 'grid', placeItems: 'center', textAlign: 'center', px: 2, py: 8, gap: 1 }}>
            <Box sx={{ width: 54, height: 54, borderRadius: '50%', bgcolor: '#F2F4F7', display: 'grid', placeItems: 'center' }}>
              <CorporateFare sx={{ fontSize: 27, color: '#98A2B3' }} />
            </Box>
            <Typography fontWeight={750} color="#344054">
              {searchQuery ? 'No matching clients' : 'No clients added yet'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchQuery ? 'Try another name, contact, email or location.' : 'Add your first client to start building the directory.'}
            </Typography>
            {!searchQuery && (
              <Button variant="contained" startIcon={<Add />} onClick={openAddDialog} sx={{ mt: 1, textTransform: 'none' }} disableElevation>
                Add client
              </Button>
            )}
          </Box>
        ) : isMobile ? (
          <Stack spacing={0} divider={<Box sx={{ borderBottom: '1px solid #EAECF0' }} />}>
            {filteredClients.map((client) => (
              <Box key={client.id} sx={{ p: { xs: 1.75, sm: 2.25 }, minWidth: 0 }}>
                <Stack direction="row" spacing={1.25} alignItems="flex-start">
                  <Box sx={{
                    width: 38, height: 38, flex: '0 0 38px', borderRadius: 2,
                    bgcolor: '#F2F4FF', display: 'grid', placeItems: 'center'
                  }}>
                    <Business sx={{ fontSize: 19, color: '#4F46E5' }} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={800} color="#101828" sx={{ overflowWrap: 'anywhere' }}>{client.name}</Typography>
                        <Typography variant="caption" color="text.secondary">Client ID · {client.id}</Typography>
                      </Box>
                      <Chip
                        label={String(client.status || 'inactive').toUpperCase()}
                        size="small"
                        color={client.status === 'active' ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ fontWeight: 750, fontSize: 9, flex: '0 0 auto' }}
                      />
                    </Stack>
                    <Stack spacing={0.8} sx={{ mt: 1.5 }}>
                      {client.contact_person && (
                        <Stack direction="row" spacing={0.8} alignItems="center">
                          <Person sx={{ fontSize: 16, color: '#98A2B3' }} />
                          <Typography variant="body2" color="#344054">{client.contact_person}</Typography>
                        </Stack>
                      )}
                      {client.email && (
                        <Stack direction="row" spacing={0.8} alignItems="flex-start">
                          <Email sx={{ fontSize: 16, color: '#98A2B3', mt: 0.25 }} />
                          <Typography variant="body2" color="#475467" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{client.email}</Typography>
                        </Stack>
                      )}
                      {client.phone && (
                        <Stack direction="row" spacing={0.8} alignItems="center">
                          <Phone sx={{ fontSize: 16, color: '#98A2B3' }} />
                          <Typography variant="body2" color="#475467">{client.phone}</Typography>
                        </Stack>
                      )}
                      {client.location_name && (
                        <Stack direction="row" spacing={0.8} alignItems="center">
                          <Place sx={{ fontSize: 16, color: '#175CD3' }} />
                          <Typography variant="body2" color="#175CD3" sx={{ overflowWrap: 'anywhere' }}>{client.location_name}</Typography>
                        </Stack>
                      )}
                      {!client.contact_person && !client.email && !client.phone && !client.location_name && (
                        <Typography variant="body2" color="text.secondary">No additional contact or location details.</Typography>
                      )}
                    </Stack>
                    <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid #F2F4F7' }}>
                      {renderClientActions(client, true)}
                    </Box>
                  </Box>
                </Stack>
              </Box>
            ))}
          </Stack>
        ) : (
          <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
            <Table sx={{ minWidth: 940, tableLayout: 'fixed' }} aria-label="Client directory">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...headerCell, width: '21%' }}>Client</TableCell>
                  <TableCell sx={{ ...headerCell, width: '16%' }}>Primary contact</TableCell>
                  <TableCell sx={{ ...headerCell, width: '23%' }}>Contact information</TableCell>
                  <TableCell sx={{ ...headerCell, width: '15%' }}>Delivery location</TableCell>
                  <TableCell sx={{ ...headerCell, width: '10%' }} align="center">Status</TableCell>
                  <TableCell sx={{ ...headerCell, width: '15%' }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                    <TableCell sx={{ py: 2.1 }}>
                      <Stack direction="row" spacing={1.2} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ width: 36, height: 36, flex: '0 0 36px', borderRadius: 1.75, bgcolor: '#F2F4FF', display: 'grid', placeItems: 'center' }}>
                          <Business sx={{ fontSize: 19, color: '#4F46E5' }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight={750} color="#101828" sx={{ overflowWrap: 'anywhere' }}>{client.name}</Typography>
                          <Typography variant="caption" color="text.secondary">ID · {client.id}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Person sx={{ fontSize: 16, color: '#98A2B3', flex: '0 0 auto' }} />
                        <Typography variant="body2" color="#344054" sx={{ overflowWrap: 'anywhere' }}>{client.contact_person || '—'}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.65} sx={{ minWidth: 0 }}>
                        {client.email && (
                          <Stack direction="row" spacing={0.75} alignItems="flex-start">
                            <Email sx={{ fontSize: 15, color: '#98A2B3', mt: 0.25, flex: '0 0 auto' }} />
                            <Typography variant="body2" color="#475467" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{client.email}</Typography>
                          </Stack>
                        )}
                        {client.phone && (
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <Phone sx={{ fontSize: 15, color: '#98A2B3', flex: '0 0 auto' }} />
                            <Typography variant="body2" color="#475467">{client.phone}</Typography>
                          </Stack>
                        )}
                        {!client.email && !client.phone && <Typography variant="body2" color="text.disabled">Not provided</Typography>}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {client.location_name ? (
                        <Chip
                          icon={<Place sx={{ fontSize: '15px !important' }} />}
                          label={client.location_name}
                          size="small"
                          sx={{ maxWidth: '100%', bgcolor: '#EFF8FF', color: '#175CD3', fontWeight: 650, borderRadius: 1.25, '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
                        />
                      ) : <Typography variant="body2" color="text.disabled">Not linked</Typography>}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={String(client.status || 'inactive').toUpperCase()}
                        size="small"
                        color={client.status === 'active' ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ fontWeight: 750, fontSize: 10, letterSpacing: '0.035em' }}
                      />
                    </TableCell>
                    <TableCell sx={{ pl: 1, pr: 2 }} align="right">
                      <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<ContactsOutlined />}
                          onClick={() => setContactsClient(client)}
                          sx={{
                            minWidth: 0, px: 1.15, minHeight: 34,
                            textTransform: 'none', borderRadius: 1.75, fontWeight: 700,
                            whiteSpace: 'nowrap', borderColor: '#D0D5DD', color: '#344054',
                            fontSize: 12
                          }}
                        >
                          Manage
                        </Button>
                        <IconButton
                          size="small"
                          aria-label={`Edit ${client.name}`}
                          onClick={() => openEditDialog(client)}
                          sx={{ width: 34, height: 34, border: '1px solid #EAECF0', borderRadius: 1.75 }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <Dialog
        open={open}
        onClose={() => !saving && setOpen(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={isSmall}
        PaperProps={{ sx: { borderRadius: { xs: 0, sm: 3 }, m: { xs: 0, sm: 2 } } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: '#101828', px: { xs: 2.5, sm: 3 }, pt: 3 }}>
          {editingClientId ? 'Edit client details' : 'Add new client'}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
            Maintain the customer's primary profile and linked delivery location.
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 2.5, sm: 3 }, pt: '16px !important' }}>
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
        <DialogActions sx={{ px: { xs: 2.5, sm: 3 }, py: 2.5 }}>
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
