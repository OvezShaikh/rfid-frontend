import React, { useState, useRef, useEffect } from 'react';
import { Box, Typography, Tabs, Tab, IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import EmailSettings from '../components/EmailSettings';
import EmailGroups from '../components/EmailGroups';
import EmailTemplates from '../components/EmailTemplates';
import EmailLog from '../components/EmailLog';
import MailComposerStock from '../components/MailComposerStock';
import SmsNotifications from '../components/SmsNotifications';

export default function EmailSettingsPage() {
  const [tab, setTab] = useState(0);
  const tabsRef = useRef(null);
  const [showArrows, setShowArrows] = useState(false);
  const scrollTabs = (direction) => {
    const scroller = tabsRef.current?.querySelector('.MuiTabs-scroller');

    if (!scroller) return;

    scroller.scrollBy({
      left: direction * 180,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    const checkTabOverflow = () => {
      const scroller = tabsRef.current?.querySelector('.MuiTabs-scroller');
      if (!scroller) return;

      setShowArrows(scroller.scrollWidth > scroller.clientWidth + 1);
    };

    checkTabOverflow();

    const resizeObserver = new ResizeObserver(checkTabOverflow);

    if (tabsRef.current) {
      resizeObserver.observe(tabsRef.current);
    }

    window.addEventListener('resize', checkTabOverflow);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', checkTabOverflow);
    };
  }, []);

  useEffect(() => {
    const scroller = tabsRef.current?.querySelector('.MuiTabs-scroller');
    const selectedTab = tabsRef.current?.querySelector('.MuiTab-root.Mui-selected');

    if (!scroller || !selectedTab) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const tabRect = selectedTab.getBoundingClientRect();

    const currentTabCenter =
      tabRect.left - scrollerRect.left + scroller.scrollLeft + tabRect.width / 2;

    const targetScroll = currentTabCenter - scroller.clientWidth / 2;

    scroller.scrollTo({
      left: Math.max(
        0,
        Math.min(targetScroll, scroller.scrollWidth - scroller.clientWidth)
      ),
      behavior: 'smooth',
    });
  }, [tab]);
  return (
    <Box sx={{ p: 3, width: '100%', maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>Email & Notifications</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Manage email and SMS recipients, templates, manual notifications and delivery activity.
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 3,
          borderBottom: 1,
          borderColor: 'divider',
          borderRadius: '10px 10px 0 0',
          bgcolor: 'background.paper',
          minWidth: 0,
        }}
      >
        {/* LEFT ARROW */}
        {showArrows && (
          <IconButton
            onClick={() => scrollTabs(-1)}
            aria-label="Scroll tabs left"
            sx={{
              flexShrink: 0,
              width: 42,
              height: 54,
              borderRadius: 0,
              borderRight: 1,
              borderColor: 'divider',
              color: 'text.primary',
              bgcolor: 'background.default',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <ChevronLeft />
          </IconButton>
        )}

        {/* TABS */}
        <Box ref={tabsRef} sx={{ flex: 1, minWidth: 0 }}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            variant="scrollable"
            scrollButtons={false}
            aria-label="Email and notification settings"
            sx={{
              minHeight: 54,

              '& .MuiTabs-indicator': {
                height: 3,
                borderRadius: '3px 3px 0 0',
              },

              '& .MuiTab-root': {
                minHeight: 54,
                minWidth: { xs: 125, sm: 145 },
                px: 2,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: { xs: '0.8rem', sm: '0.875rem' },
                whiteSpace: 'nowrap',
              },

              '& .MuiTabs-scroller': {
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': {
                  display: 'none',
                },
              },
            }}
          >
            <Tab label="Recipients" />
            <Tab label="Groups by Location" />
            <Tab label="Templates" />
            <Tab label="Compose & Stock" />
            <Tab label="Delivery Log" />
            <Tab label="SMS Notifications" />
          </Tabs>
        </Box>

        {/* RIGHT ARROW */}
        {showArrows && (
          <IconButton
            onClick={() => scrollTabs(1)}
            aria-label="Scroll tabs right"
            sx={{
              flexShrink: 0,
              width: 42,
              height: 54,
              borderRadius: 0,
              borderLeft: 1,
              borderColor: 'divider',
              color: 'text.primary',
              bgcolor: 'background.default',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <ChevronRight />
          </IconButton>
        )}
      </Box>
      {tab === 0 && <EmailSettings />}
      {tab === 1 && <EmailGroups />}
      {tab === 2 && <EmailTemplates />}
      {tab === 3 && <MailComposerStock />}
      {tab === 4 && <EmailLog />}
      {tab === 5 && <SmsNotifications />}
    </Box>
  );
}
