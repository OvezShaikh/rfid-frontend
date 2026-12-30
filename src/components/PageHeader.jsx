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
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box sx={{ minWidth: 0, position: 'relative' }}>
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
        {children && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', flexShrink: 0, position: 'relative' }}>{children}</Box>}
      </Stack>
    </Box>
  );
}
