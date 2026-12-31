import React, { useState, useRef } from 'react';
import {
  Card, CardContent, Typography, List, ListItem, ListItemText, Box, Chip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions, Button, Tooltip, Stack, Select, MenuItem, FormControl
} from '@mui/material';
import {
  Inventory2, Layers, DeleteOutlined, EditOutlined, Grid4x4, ViewStream,
  ChevronLeft, ChevronRight, FirstPage, LastPage
} from '@mui/icons-material';
import { deleteAsset } from '../services/api';
import lidImg from '../assets/lid.png';
import { useAuth } from '../context/AuthContext';

const TYPE_BADGE = {
  Pallet: { icon: <Inventory2 sx={{ fontSize: 18 }} />, color: '#F5B041' },
  Sleeve: { icon: <Layers sx={{ fontSize: 18 }} />,     color: '#2E90FA' },
  Lid:    { icon: <Box component="img" src={lidImg} alt="Lid" sx={{ width: 20, height: 20, objectFit: 'contain' }} />, color: '#5B5BD6' },
  Insert: { icon: <Grid4x4 sx={{ fontSize: 18 }} />, color: '#E67E22' },
  'Layer Pad': { icon: <ViewStream sx={{ fontSize: 18 }} />, color: '#8E44AD' },
};

const getTypeDetail = (asset) => {
  if (asset.type === 'Pallet' && asset.pallet_type) return asset.pallet_type;
  if (asset.type === 'Sleeve' && asset.sleeve_fold_type) return asset.sleeve_fold_type;
  if (asset.type === 'Lid'    && asset.lid_hinge_type)   return asset.lid_hinge_type;
  if (asset.type === 'Insert' && asset.insert_type)      return asset.insert_type;
  if (asset.type === 'Layer Pad' && asset.layer_pad_type) return asset.layer_pad_type;
  return null;
};

const statusColor = (s) =>
  s === 'available' ? 'success'
  : s === 'in_use' ? 'info'
  : s === 'missing' ? 'error'
  : s === 'under_repair' ? 'warning'
  : 'default';

const MAX_JUMP_PAGES = 100; // page-jump dropdown is hidden beyond this

const AssetList = ({ assets, totalCount, page, rowsPerPage, onPageChange, onRowsPerPageChange, onRefresh, onEdit }) => {
  const { user } = useAuth();
  const canDelete = user?.role_id === 1;
  const canEdit = user?.role_id === 1 || user?.role_id === 2;

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / rowsPerPage));
  const from = totalCount === 0 ? 0 : page * rowsPerPage + 1;
  const to = Math.min(totalCount, (page + 1) * rowsPerPage);
  const isFirst = page <= 0;
  const isLast = page >= totalPages - 1;

  const goTo = (p) => {
    onPageChange(p);
    // bring the list back to the top so the new page starts at its first item
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteAsset(pending.id);
      setPending(null);
      onRefresh();
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const navBtnSx = {
    minHeight: 44,
    borderRadius: 2,
    textTransform: 'none',
    fontWeight: 600,
    borderColor: '#D0D5DD',
    color: '#344054',
    '&.Mui-disabled': { borderColor: '#EAECF0', color: '#D0D5DD' },
  };

  const iconNavSx = {
    width: 44, height: 44, borderRadius: 2,
    border: '1px solid #D0D5DD', color: '#344054',
    display: { xs: 'none', sm: 'inline-flex' },
    '&.Mui-disabled': { borderColor: '#EAECF0', color: '#D0D5DD' },
  };

  return (
    <>
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '0px 4px 20px rgba(16,24,40,0.05)' }}>
        <CardContent sx={{
          flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0,
          p: { xs: 1.5, sm: 2 },
          '&:last-child': { pb: { xs: 1.5, sm: 2 } },
        }}>

          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: 16, sm: 18 } }}>
              Registered Assets
            </Typography>
            <Chip
              label={totalCount}
              size="small"
              sx={{ fontWeight: 700, bgcolor: '#F4F3FF', color: '#5B5BD6', height: 24 }}
            />
          </Box>

          {/* Scrollable list */}
          <Box ref={scrollRef} sx={{ flex: 1, overflow: 'auto', minHeight: 0, overflowAnchor: 'none', WebkitOverflowScrolling: 'touch' }}>
            <List dense disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {assets.map((a) => {
                const badge = TYPE_BADGE[a.type] || TYPE_BADGE.Pallet;
                const detail = getTypeDetail(a);
                return (
                  <ListItem
                    key={a.id}
                    disableGutters
                    sx={{
                      display: 'block',
                      p: 1.25,
                      border: '1px solid #EAECF0',
                      borderRadius: 2,
                      bgcolor: '#fff',
                    }}
                  >
                    {/* Row 1: badge + id/type + status */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                      <Box sx={{
                        width: 36, height: 36, borderRadius: 1.5, flexShrink: 0,
                        bgcolor: `${badge.color}22`, color: badge.color,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {badge.icon}
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.3 }} noWrap>
                          {a.asset_id}
                        </Typography>
                        <Typography sx={{ fontSize: 12, color: '#667085' }} noWrap>
                          {a.type}{detail ? ` · ${detail}` : ''}
                        </Typography>
                      </Box>

                      <Chip
                        label={a.status}
                        size="small"
                        color={statusColor(a.status)}
                        sx={{ fontSize: 11, height: 22, flexShrink: 0 }}
                      />
                    </Box>

                    {/* Row 2: tag + location, actions on the right */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontSize: 11.5, color: '#667085', wordBreak: 'break-all', lineHeight: 1.4 }}>
                          Tag: {a.rfid_tag_id}
                        </Typography>
                        {a.location_name && (
                          <Typography sx={{ fontSize: 11.5, color: '#667085' }} noWrap>
                            📍 {a.location_name}
                          </Typography>
                        )}
                      </Box>

                      <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                        {canEdit && (
                          <Tooltip title="Edit asset">
                            <IconButton
                              onClick={() => onEdit && onEdit(a)}
                              aria-label={`Edit ${a.asset_id}`}
                              sx={{ width: 40, height: 40, bgcolor: '#F9FAFB', color: '#667085', '&:hover': { color: '#5B5BD6', bgcolor: '#F4F3FF' } }}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canDelete && (
                          <Tooltip title="Delete asset">
                            <IconButton
                              onClick={() => setPending(a)}
                              aria-label={`Delete ${a.asset_id}`}
                              sx={{ width: 40, height: 40, bgcolor: '#F9FAFB', color: '#667085', '&:hover': { color: '#F04438', bgcolor: '#FEF3F2' } }}
                            >
                              <DeleteOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </Box>
                  </ListItem>
                );
              })}

              {assets.length === 0 && (
                <ListItem><ListItemText primary="No assets found" secondary="Use the form on the left to add one." /></ListItem>
              )}
            </List>
          </Box>

          {/* Pagination: big thumb targets, always visible at the bottom */}
          <Box sx={{ borderTop: '1px solid #EAECF0', mt: 1.5, pt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25, flexShrink: 0 }}>

            {/* Range + rows per page */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Typography sx={{ fontSize: 13, color: '#475467' }}>
                <strong>{from}–{to}</strong> of {totalCount}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Typography sx={{ fontSize: 12, color: '#667085' }}>Per page</Typography>
                <FormControl size="small">
                  <Select
                    value={rowsPerPage}
                    onChange={(e) => { onRowsPerPageChange(parseInt(e.target.value, 10)); goTo(0); }}
                    inputProps={{ 'aria-label': 'Rows per page' }}
                    sx={{ fontSize: 13, minWidth: 68, '& .MuiSelect-select': { py: 0.75 } }}
                  >
                    {[10, 25, 50].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {/* Navigation */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton onClick={() => goTo(0)} disabled={isFirst} aria-label="First page" sx={iconNavSx}>
                <FirstPage />
              </IconButton>

              <Button
                variant="outlined"
                onClick={() => goTo(page - 1)}
                disabled={isFirst}
                startIcon={<ChevronLeft />}
                sx={{ ...navBtnSx, flex: 1 }}
              >
                Prev
              </Button>

              {totalPages <= MAX_JUMP_PAGES ? (
                <FormControl size="small" sx={{ minWidth: 96 }}>
                  <Select
                    value={page}
                    onChange={(e) => goTo(e.target.value)}
                    inputProps={{ 'aria-label': 'Jump to page' }}
                    renderValue={(v) => `${v + 1} / ${totalPages}`}
                    MenuProps={{ PaperProps: { sx: { maxHeight: 280 } } }}
                    sx={{
                      fontWeight: 700, fontSize: 14, borderRadius: 2,
                      '& .MuiSelect-select': { py: 1.25, textAlign: 'center' },
                    }}
                  >
                    {Array.from({ length: totalPages }, (_, i) => (
                      <MenuItem key={i} value={i} sx={{ minHeight: 44 }}>Page {i + 1}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <Typography sx={{ fontWeight: 700, fontSize: 14, minWidth: 96, textAlign: 'center' }}>
                  {page + 1} / {totalPages}
                </Typography>
              )}

              <Button
                variant="contained"
                onClick={() => goTo(page + 1)}
                disabled={isLast}
                endIcon={<ChevronRight />}
                sx={{ ...navBtnSx, flex: 1, bgcolor: '#5B5BD6', color: '#fff', border: 'none', boxShadow: 'none', '&:hover': { bgcolor: '#4A4AC4', boxShadow: 'none' }, '&.Mui-disabled': { bgcolor: '#EAECF0', color: '#98A2B3' } }}
              >
                Next
              </Button>

              <IconButton onClick={() => goTo(totalPages - 1)} disabled={isLast} aria-label="Last page" sx={iconNavSx}>
                <LastPage />
              </IconButton>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Dialog open={!!pending} onClose={() => !busy && setPending(null)}>
        <DialogTitle>Delete asset?</DialogTitle>
        <DialogContent>
          <DialogContentText>This will permanently delete <strong>{pending?.asset_id}</strong> ({pending?.type}). This cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)} disabled={busy}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AssetList;