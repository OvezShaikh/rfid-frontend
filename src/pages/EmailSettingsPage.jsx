import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Paper, Stack } from '@mui/material';
import { MarkEmailRead, Groups, Description, Send, Schedule, Sms, History } from '@mui/icons-material';
import EmailSettings from '../components/EmailSettings';
import EmailGroups from '../components/EmailGroups';
import EmailTemplates from '../components/EmailTemplates';
import CommonDeliveryLog from '../components/CommonDeliveryLog';
import MailComposerStock from '../components/MailComposerStock';
import EmailAutomation from '../components/EmailAutomation';
import SmsNotifications from '../components/SmsNotifications';

const tabs = [
  { label: 'Recipients', icon: <MarkEmailRead fontSize="small" /> },
  { label: 'Groups by Location', icon: <Groups fontSize="small" /> },
  { label: 'Email Templates', icon: <Description fontSize="small" /> },
  { label: 'Compose & Stock', icon: <Send fontSize="small" /> },
  { label: 'Email Automation', icon: <Schedule fontSize="small" /> },
  { label: 'SMS Center', icon: <Sms fontSize="small" /> },
  { label: 'Delivery Log', icon: <History fontSize="small" /> }
];

export default function EmailSettingsPage() {
  const [tab, setTab] = useState(0);
  return (
    <Box sx={{ p: { xs: 1.5, md: 3 }, width: '100%', maxWidth: 1440, mx: 'auto' }}>
      <Paper elevation={0} sx={{ minWidth: 0,
        p: { xs: 2, md: 3 }, mb: 2.5, borderRadius: 3,
        color: '#fff', background: 'linear-gradient(120deg, #10243a 0%, #174b67 58%, #137c83 100%)'
      }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
          <Box>
            <Typography variant="overline" sx={{ letterSpacing: 2, opacity: .8 }}>UNOSTAR · UNOTRACE</Typography>
            <Typography variant="h4" sx={{ fontSize: { xs: 25, sm: 32 } }} fontWeight={800}>Communications Hub</Typography>
            <Typography sx={{ opacity: .82, mt: .5 }}>Manage recipients, notification templates, SMS automation and delivery history.</Typography>
          </Box>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden', minWidth: 0 }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto"
          allowScrollButtonsMobile sx={{
            px: 1, bgcolor: 'background.paper',
            '& .MuiTab-root': { minHeight: 62, textTransform: 'none', fontWeight: 700, minWidth: 130 },
            '& .MuiTabs-indicator': { height: 3, borderRadius: 3 }
          }}>
          {tabs.map((item) => <Tab key={item.label} icon={item.icon} iconPosition="start" label={item.label} />)}
        </Tabs>
      </Paper>

      <Box sx={{ mt: { xs: 1.5, sm: 2.5 }, minWidth: 0, '& > *': { minWidth: 0 } }}>
        {tab === 0 && <EmailSettings />}
        {tab === 1 && <EmailGroups />}
        {tab === 2 && <EmailTemplates />}
        {tab === 3 && <MailComposerStock />}
        {tab === 4 && <EmailAutomation />}
        {tab === 5 && <SmsNotifications />}
        {tab === 6 && <CommonDeliveryLog />}
      </Box>
    </Box>
  );
}
