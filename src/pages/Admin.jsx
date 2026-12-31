import React from 'react';
import PageHeader from '../components/PageHeader';
import { Box, Typography } from '@mui/material';
import AdminDashboard from '../components/AdminDashboard';

export default function Admin() {
  return (
    <Box>
      <PageHeader title="Inventory" subtitle="Raw view of every table — for debugging and audits" />
      <AdminDashboard />
    </Box>
  );
}

//database view for admin users to see all tables and their contents