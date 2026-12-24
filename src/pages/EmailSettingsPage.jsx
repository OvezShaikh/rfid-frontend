import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Paper, Stack, Chip } from '@mui/material';
import { MarkEmailRead, Groups, Description, Send, Sms, History } from '@mui/icons-material';
import EmailSettings from '../components/EmailSettings';
import EmailGroups from '../components/EmailGroups';
import EmailTemplates from '../components/EmailTemplates';
import CommonDeliveryLog from '../components/CommonDeliveryLog';
import MailComposerStock from '../components/MailComposerStock';
import SmsNotifications from '../components/SmsNotifications';

const tabs = [
  { label: 'Recipients', icon: <MarkEmailRead fontSize="small" /> },
  { label: 'Groups by Location', icon: <Groups fontSize="small" /> },
  { label: 'Email Templates', icon: <Description fontSize="small" /> },
  { label: 'Compose & Stock', icon: <Send fontSize="small" /> },
  { label: 'SMS Center', icon: <Sms fontSize="small" /> },
  { label: 'Delivery Log', icon: <History fontSize="small" /> }
];

export default function EmailSettingsPage() {
  const [tab, setTab] = useState(0);
  return (
    <Box sx={{ p: { xs: 1.5, md: 3 }, width: '100%', maxWidth: 1440, mx: 'auto' }}>
      <Paper elevation={0} sx={{
        p: { xs: 2, md: 3 }, mb: 2.5, borderRadius: 3,
        color: '#fff', background: 'linear-gradient(120deg, #10243a 0%, #174b67 58%, #137c83 100%)'
      }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
          <Box>
            <Typography variant="overline" sx={{ letterSpacing: 2, opacity: .8 }}>UNOSTAR · UNOTRACE</Typography>
            <Typography variant="h4" fontWeight={800}>Communications Hub</Typography>
            <Typography sx={{ opacity: .82, mt: .5 }}>Manage recipients, notification templates, SMS automation and delivery history.</Typography>
          </Box>
          <Chip icon={<MarkEmailRead />} label="Email protected · UI improvements only" sx={{ bgcolor: 'rgba(255,255,255,.14)', color: '#fff', '& .MuiChip-icon': { color: '#fff' } }} />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto"
          allowScrollButtonsMobile sx={{
            px: 1, bgcolor: 'background.paper',
            '& .MuiTab-root': { minHeight: 62, textTransform: 'none', fontWeight: 700, minWidth: 130 },
            '& .MuiTabs-indicator': { height: 3, borderRadius: 3 }
          }}>
          {tabs.map((item) => <Tab key={item.label} icon={item.icon} iconPosition="start" label={item.label} />)}
        </Tabs>
      </Paper>

      <Box sx={{ mt: 2.5 }}>
        {tab === 0 && <EmailSettings />}
        {tab === 1 && <EmailGroups />}
        {tab === 2 && <EmailTemplates />}
        {tab === 3 && <MailComposerStock />}
        {tab === 4 && <SmsNotifications />}
        {tab === 5 && <CommonDeliveryLog />}
      </Box>
    </Box>
  );
}
