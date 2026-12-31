import React from 'react';
import { useLocation } from 'react-router-dom';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Landing from './pages/Landing';
import Overview from './pages/Overview';
import Assets from './pages/Assets';
import Containers from './pages/Containers';
import Scanner from './pages/Scanner';
import Exceptions from './pages/Exceptions';
import DeliveryChallan from './pages/DeliveryChallan';
import History from './pages/History';
import AdminDashboard from './pages/Admin';
import Users from './pages/Users';
import Reports from './pages/Reports';
import MISDashboard from './pages/MISDashboard';
import WhatsAppBot from './pages/WhatsAppBot';
import Devices from './pages/Devices';
import Clients from './pages/Clients';
import RfidWarehouseSandbox from './pages/RfidWarehouseSandbox';
import EmailSettingsPage from './pages/EmailSettingsPage';
import DcAcknowledgement from './pages/DcAcknowledgement';

const PublicRoute = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const redirectTo = new URLSearchParams(location.search).get('redirect') || '/dashboard';
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  if (user) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
};

const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
};

const RoleRoute = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  if (!user || !allowedRoles.includes(user.role_id)) return <Navigate to="/dashboard" replace />;
  return children;
};

export default function AppRouting() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/acknowledge/:token" element={<DcAcknowledgement />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Overview />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/containers" element={<Containers />} />
          <Route path="/scanner" element={<Scanner />} />
          <Route path="/exceptions" element={<Exceptions />} />
          <Route path="/challans" element={<DeliveryChallan />} />
          <Route path="/history" element={<History />} />
          <Route path="/admin" element={<RoleRoute allowedRoles={[1, 2]}><AdminDashboard /></RoleRoute>} />
          <Route path="/users" element={<Users />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/mis" element={<RoleRoute allowedRoles={[1, 2]}><MISDashboard /></RoleRoute>} />
          <Route path="/rfid-warehouse-sandbox" element={<RfidWarehouseSandbox />} />
          <Route path="/whatsapp" element={<RoleRoute allowedRoles={[1, 2]}><WhatsAppBot /></RoleRoute>} />
          <Route path="/devices" element={<RoleRoute allowedRoles={[1]}><Devices /></RoleRoute>} />
          <Route path="/clients" element={<RoleRoute allowedRoles={[1]}><Clients /></RoleRoute>} />
          <Route path="/email-settings" element={<RoleRoute allowedRoles={[1, 2]}><EmailSettingsPage /></RoleRoute>} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
