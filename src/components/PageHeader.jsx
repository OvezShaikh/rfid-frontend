import React from 'react';
import { Box, Stack, Typography } from '@mui/material';

export default function PageHeader({ title, subtitle, children, eyebrow = 'UNOSTAR · UNOTRACE' }) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        isolation: 'isolate',
        mb: 2.5,
        px: { xs: 2, sm: 2.5, md: 3 },
        py: { xs: 2.25, sm: 2.75, md: 3 },
        borderRadius: 3,
        color: '#FFFFFF',
        background: 'linear-gradient(112deg, #142B4B 0%, #1C4168 62%, #285B86 100%)',
        '&::after': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          width: 230,
          height: 230,
          right: -75,
          top: -125,
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.13)',
          boxShadow: '0 0 0 28px rgba(255,255,255,0.035), 0 0 0 58px rgba(255,255,255,0.025)',
          pointerEvents: 'none',
        },
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems="flex-start"
        justifyContent="space-between"
        spacing={{ xs: 2, sm: 2.5 }}
      >
        <Box sx={{ minWidth: 0, position: 'relative', flex: '1 1 auto' }}>
          <Typography variant="overline" sx={{ display: 'block', letterSpacing: 1.8, lineHeight: 1.5, opacity: 0.78, fontWeight: 700 }}>
            {eyebrow}
          </Typography>
          <Typography variant="h4" sx={{ mt: 0.25, fontSize: { xs: 25, sm: 29, md: 32 }, lineHeight: 1.2, fontWeight: 800, letterSpacing: '-0.025em' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ mt: 0.65, maxWidth: 760, fontSize: { xs: 13, sm: 14 }, lineHeight: 1.55, color: 'rgba(255,255,255,0.82)' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {children && (
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: { xs: 'flex-start', sm: 'flex-end' },
              alignSelf: { xs: 'stretch', sm: 'flex-start' },
              width: { xs: '100%', sm: 'auto' },
              maxWidth: { sm: '52%' },
              flex: { sm: '0 1 auto' },
              flexWrap: 'wrap',
              gap: 1.25,
              '& .MuiButton-root': {
                minHeight: 40,
                boxSizing: 'border-box',
                whiteSpace: 'nowrap',
              },
              '& .MuiFormControl-root': {
                minWidth: 0,
              },
              '& .MuiOutlinedInput-root': {
                minHeight: 40,
                boxSizing: 'border-box',
                bgcolor: '#FFFFFF',
              },
              '& .MuiInputBase-input': {
                boxSizing: 'border-box',
              },
            }}
          >
            {children}
          </Box>
        )}
      </Stack>
    </Box>
  );
}
