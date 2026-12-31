import React, { useState, useEffect } from 'react';
import {
  AppBar, Toolbar, Typography, IconButton, Box, InputBase,
  Avatar, Button, Tooltip, Paper, List, ListItemButton,
  ListItemText, Chip, CircularProgress, Menu, MenuItem, Divider, ListItemIcon
} from '@mui/material';
import {
  Menu as MenuIcon, MenuOpen, Menu as MenuClosed, Search,
  Add, Inventory2, Layers, Grid4x4, ViewStream,
  Person, Lock, Logout, NotificationsNone, Close, Sms, Email, Refresh
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getAssets, getAllContainers, getUnifiedDeliveryLog } from '../services/api';
import lidImg from '../assets/lid.png';
import UserProfileModal from './UserProfileModal';
import { useAuth } from '../context/AuthContext';

const TYPE_ICON = {
  Pallet: <Inventory2 fontSize="small" sx={{ color: '#F5B041' }} />,
  Sleeve: <Layers fontSize="small" sx={{ color: '#2E90FA' }} />,
  Lid: (
    <Box component="img" src={lidImg} alt="Lid" sx={{ width: 18, height: 18, objectFit: 'contain', display: 'block' }} />
  ),
  Insert: <Grid4x4 fontSize="small" sx={{ color: '#E67E22' }} />,
  'Layer Pad': <ViewStream fontSize="small" sx={{ color: '#8E44AD' }} />,
};

export default function TopBar({ onMenuClick, onToggleCollapse, collapsed }) {
  const navigate = useNavigate();
  const { user, logout, updateUserInContext } = useAuth(); // ✅ Added updateUserInContext
  
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  // User Menu State
  const [anchorEl, setAnchorEl] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const canViewNotifications = [1, 2].includes(Number(user?.role_id));

  const loadNotifications = async () => {
    if (!canViewNotifications) return;
    setNotificationsLoading(true);
    setNotificationsError('');
    try {
      const response = await getUnifiedDeliveryLog({ limit: 30 });
      setNotifications(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setNotificationsError(error.response?.data?.error || 'Recent notifications are unavailable.');
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (canViewNotifications) loadNotifications();
  }, [canViewNotifications]);

  // ✅ REMOVED the conflicting useEffect that was reading from localStorage

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }

    setSearching(true);
    setOpen(true);

    const timer = setTimeout(async () => {
      try {
        const assetRes = await getAssets(1, 5, query.trim()); 
        const assetMatches = assetRes.data.data.map(a => ({ kind: 'asset', ...a }));

        const containerRes = await getAllContainers();
        const containerMatches = (containerRes.data || [])
          .filter(c => c.set_id?.toLowerCase().includes(query.toLowerCase()))
          .map(c => ({ kind: 'container', ...c }))
          .slice(0, 3);

        setResults([...assetMatches, ...containerMatches]);
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (item) => {
    setOpen(false);
    setQuery('');
    if (item.kind === 'asset') {
      navigate('/assets', { state: { viewAssetId: item.id, timestamp: Date.now() } });
    } else {
      navigate('/containers', { state: { searchSetId: item.set_id, timestamp: Date.now() } });
    }
  };

  const handleMenuClick = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // ✅ Fixed: Update the Context instead of local state
  const handleUserUpdate = (updatedUser) => {
    if (updateUserInContext) {
      updateUserInContext(updatedUser); // Update the global context state
    }
    // Optionally update localStorage for persistence across page reloads
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#FFFFFF', color: '#101828', borderBottom: '1px solid #EAECF0' }}>
      <Toolbar sx={{ gap: 1, minHeight: 64, px: { xs: 1, sm: 2 } }}>
        <IconButton onClick={onMenuClick} sx={{ display: { md: 'none' } }}><MenuIcon /></IconButton>
        <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} arrow>
          <IconButton onClick={onToggleCollapse} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
            {collapsed ? <MenuOpen /> : <MenuClosed />}
          </IconButton>
        </Tooltip>

        <Box sx={{ position: 'relative', flex: 1, maxWidth: { xs: '100%', sm: 400 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, border: '1px solid #EAECF0', borderRadius: 2, px: 1.5, py: 0.5, bgcolor: '#FFFFFF' }}>
            <Search fontSize="small" sx={{ color: '#667085' }} />
            <InputBase
              placeholder="Search asset, tag, set ID…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => { if (query) setOpen(true); }}
              onBlur={() => setTimeout(() => setOpen(false), 200)}
              sx={{ flex: 1, fontSize: 13 }}
            />
            {searching && <CircularProgress size={16} sx={{ color: '#667085' }} />}
          </Box>

          {open && (
            <Paper elevation={8} sx={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 1300, maxHeight: 360, overflow: 'auto', border: '1px solid #EAECF0' }}>
              <List dense disablePadding>
                {results.map((item) => (
                  <ListItemButton key={`${item.kind}-${item.id}`} onMouseDown={(e) => { e.preventDefault(); handleSelect(item); }}>
                    <Box sx={{ mr: 1.5, display: 'flex', alignItems: 'center', width: 20, justifyContent: 'center' }}>
                      {item.kind === 'asset' ? (TYPE_ICON[item.type] || <Inventory2 fontSize="small" />) : <Inventory2 fontSize="small" sx={{ color: '#5B5BD6' }} />}
                    </Box>
                    <ListItemText
                      primary={<Typography sx={{ fontSize: 13, fontWeight: 600 }}>{item.kind === 'asset' ? item.asset_id : item.set_id}</Typography>}
                      secondary={<Typography sx={{ fontSize: 11, color: '#667085' }}>{item.kind === 'asset' ? `${item.type} · Tag: ${item.rfid_tag_id}` : `Container · Status: ${item.status}`}</Typography>}
                    />
                    <Chip label={item.kind === 'asset' ? 'Asset' : 'Set'} size="small" sx={{ fontSize: 10, height: 18 }} />
                  </ListItemButton>
                ))}
              </List>
            </Paper>
          )}
        </Box>

        <Box sx={{ flex: 1, display: { xs: 'none', md: 'block' } }} />
        <Button size="small" variant="contained" startIcon={<Add />} onClick={() => navigate('/assets')} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>New</Button>

        {canViewNotifications && (
          <Tooltip title="Recent notifications">
            <IconButton aria-label="Open recent notifications" onClick={() => { setNotificationOpen(true); loadNotifications(); }}>
              <NotificationsNone />
            </IconButton>
          </Tooltip>
        )}
        
        {/* Dynamic Avatar */}
        <Tooltip title="Account settings">
          <IconButton onClick={handleMenuClick} sx={{ p: 0, ml: 0.5 }}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: '#5B5BD6', fontSize: 13, textTransform: 'uppercase' }}>
              {user?.username ? user.username.charAt(0) : 'U'}
            </Avatar>
          </IconButton>
        </Tooltip>


        {canViewNotifications && (
          <Menu
            anchorReference="anchorPosition"
            anchorPosition={{ top: 64, left: typeof window !== 'undefined' ? window.innerWidth : 0 }}
            open={notificationOpen}
            onClose={() => setNotificationOpen(false)}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'top' }}
            PaperProps={{ sx: { width: { xs: 'calc(100vw - 24px)', sm: 390 }, maxWidth: 'calc(100vw - 24px)', maxHeight: 'min(70vh, 620px)', mt: 1, border: '1px solid #EAECF0', borderRadius: 2, overflow: 'hidden' } }}
          >
            <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography fontWeight={800}>Recent notifications</Typography>
                <Typography variant="caption" color="text.secondary">Latest email and SMS delivery activity</Typography>
              </Box>
              <Box>
                <IconButton size="small" aria-label="Refresh notifications" onClick={loadNotifications} disabled={notificationsLoading}><Refresh /></IconButton>
                <IconButton size="small" aria-label="Close notifications" onClick={() => setNotificationOpen(false)}><Close /></IconButton>
              </Box>
            </Box>
            <Divider />
            {notificationsLoading ? (
              <Box sx={{ py: 4, display: 'grid', placeItems: 'center' }}><CircularProgress size={24} /></Box>
            ) : notificationsError ? (
              <Box sx={{ p: 2 }}><Typography variant="body2" color="error">{notificationsError}</Typography></Box>
            ) : notifications.length === 0 ? (
              <Box sx={{ p: 3, textAlign: 'center' }}><NotificationsNone sx={{ color: 'text.disabled', fontSize: 30 }} /><Typography variant="body2" color="text.secondary">No recent delivery activity.</Typography></Box>
            ) : (
              <List dense disablePadding sx={{ maxHeight: 'min(58vh, 500px)', overflowY: 'auto' }}>
                {notifications.map((item) => (
                  <ListItemButton key={item.log_id || item.id} alignItems="flex-start" sx={{ px: 2, py: 1.25, borderBottom: '1px solid #F2F4F7' }}>
                    <ListItemIcon sx={{ minWidth: 34, mt: 0.4 }}>
                      {String(item.channel).toLowerCase() === 'sms' ? <Sms fontSize="small" color="action" /> : <Email fontSize="small" color="action" />}
                    </ListItemIcon>
                    <ListItemText
                      primary={<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}><Typography variant="body2" fontWeight={700}>{item.event_key || item.channel || 'Notification'}</Typography><Chip size="small" label={item.status || 'unknown'} color={String(item.status).toLowerCase() === 'sent' ? 'success' : String(item.status).toLowerCase() === 'failed' ? 'error' : 'default'} /></Box>}
                      secondary={<><Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>{item.channel} · {item.recipient || 'Recipient unavailable'}</Typography><Typography component="span" variant="caption" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.summary || item.error_message || 'No message details'}</Typography><Typography component="span" variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.4 }}>{item.created_at ? new Date(item.created_at).toLocaleString('en-IN') : ''}</Typography></>}
                    />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Menu>
        )}

        {/* User Dropdown Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{ elevation: 3, sx: { mt: 1, minWidth: 200, borderRadius: 2, border: '1px solid #EAECF0' } }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 14, textTransform: 'capitalize' }}>{user?.username || 'User'}</Typography>
            <Typography sx={{ fontSize: 12, color: '#667085' }}>{user?.role_name || 'Standard User'}</Typography>
          </Box>
          <Divider />
          
          <MenuItem onClick={() => { handleMenuClose(); setProfileModalOpen(true); }} sx={{ fontSize: 13, py: 1 }}>
            <ListItemIcon><Person fontSize="small" /></ListItemIcon> My Profile
          </MenuItem>
          
          <MenuItem onClick={() => { handleMenuClose(); setProfileModalOpen(true); }} sx={{ fontSize: 13, py: 1 }}>
            <ListItemIcon><Lock fontSize="small" /></ListItemIcon> Change Password
          </MenuItem>
          
          <Divider />
          
          <MenuItem onClick={handleLogout} sx={{ fontSize: 13, py: 1, color: '#F04438' }}>
            <ListItemIcon><Logout fontSize="small" sx={{ color: '#F04438' }} /></ListItemIcon> Logout
          </MenuItem>
        </Menu>

        {/* Profile Edit Modal */}
        <UserProfileModal 
          open={profileModalOpen} 
          onClose={() => setProfileModalOpen(false)} 
          user={user}
          onUpdateSuccess={handleUserUpdate}
        />
      </Toolbar>
    </AppBar>
  );
}