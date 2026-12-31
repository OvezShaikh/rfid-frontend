import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const loginUser = (data) => api.post('/auth/login', data);
export const getAdminStats = () => api.get('/assets/admin/stats');
export const getUsers = () => api.get('/users');
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/users/${id}`);
export const updateOwnProfile = (data) => api.put('/users/profile', data);
export const updateOwnPassword = (data) => api.put('/users/password', data);

export const getAssets = (page = 1, limit = 10, search = '', type = '', status = '', availableOnly = false) =>
  api.get('/assets', { params: { page, limit, search, type, status, availableOnly } });
export const getAsset = (id) => api.get(`/assets/${id}`);
export const createAsset = (data) => api.post('/assets', data);
export const updateAsset = (id, data) => api.put(`/assets/${id}`, data);
export const deleteAsset = (id) => api.delete(`/assets/${id}`);
export const getAssetHistory = (assetId) => api.get(`/assets/history/${assetId}`);
export const getSetHistory = (setId) => api.get(`/assets/history/set/${setId}`);
export const getScanTrend = () => api.get('/assets/scan-trend');

export const getLocations = () => api.get('/locations');
export const createLocation = (data) => api.post('/locations', data);
export const updateLocation = (id, data) => api.put(`/locations/${id}`, data);
export const deleteLocation = (id) => api.delete(`/locations/${id}`);

export const dispatchScan = (data) => api.post('/scan/dispatch', data);
export const receiveScan = (data) => api.post('/scan/receive', data);
export const returnScan = (data) => api.post('/scan/return', data);
export const unifiedScan = (data) => api.post('/scan/unified', data);
export const bulkReceive = (data) => api.post('/scan/receive-bulk', data);
export const bulkReturn = (data) => api.post('/scan/return-bulk', data);

export const getExceptions = () => api.get('/assets/exceptions');
export const resolveException = (id) => api.put(`/assets/exceptions/${id}/resolve`);
export const getContainers = () => api.get('/assets/containers');

export const getVehicleConfigs = () => api.get('/configs/vehicles');
export const createVehicleConfig = (data) => api.post('/configs/vehicles', data);
export const assembleContainer = (data) => api.post('/containers/assemble', data);
export const getAllContainers = () => api.get('/containers');
export const getContainerDetails = (setId) => api.get(`/containers/${setId}`);
export const disassembleContainer = (setId) => api.patch(`/containers/${setId}`);

export const createChallan = (data) => api.post('/challans', data);
export const getAllChallans = () => api.get('/challans');
export const getChallanById = (id) => api.get(`/challans/${id}`);
export const downloadChallanPdf = (id) => api.get(`/challans/${id}/pdf`, { responseType: 'blob' });
export const getDcAcknowledgement = (token) => api.get(`/challan-acknowledgements/${token}`);
export const confirmDcAcknowledgement = (token) => api.post(`/challan-acknowledgements/${token}/confirm`);

export const getTurnaroundReport = (startDate, endDate) => api.get('/reports/turnaround', { params: { startDate, endDate } });
export const getExceptionRateReport = (startDate, endDate) => api.get('/reports/exception-rate', { params: { startDate, endDate } });
export const getLocationStockReport = () => api.get('/reports/location-stock');
export const getStuckInTransitReport = () => api.get(`/reports/stuck-in-transit?t=${Date.now()}`);
export const getDailyMovementReport = (start, end) => api.get(`/reports/daily-movement?startDate=${start}&endDate=${end}&t=${Date.now()}`);
export const getAuditExceptionsReport = (start, end) => api.get(`/reports/audit-exceptions?startDate=${start}&endDate=${end}&t=${Date.now()}`);

// Additive MIS reporting API
export const getMisDashboard = (startDate, endDate) => api.get('/mis/dashboard', { params: { startDate, endDate } });
export const downloadMisWorkbook = (startDate, endDate) => api.get('/mis/workbook', { params: { startDate, endDate }, responseType: 'blob' });

export const simulateWhatsApp = (message) => api.post('/whatsapp/simulate', { message });
export const getDevices = () => api.get('/devices');
export const getDeviceById = (id) => api.get(`/devices/${id}`);
export const createDevice = (data) => api.post('/devices', data);
export const getClients = () => api.get('/clients');
export const getClientRecipientDirectory = () => api.get('/clients/recipient-directory');
export const createClient = (data) => api.post('/clients', data);
export const updateClient = (id, data) => api.put(`/clients/${id}`, data);
export const deleteClient = (id) => api.delete(`/clients/${id}`);
export const getClientContacts = (id) => api.get(`/clients/${id}/contacts`);
export const createClientContact = (id, data) => api.post(`/clients/${id}/contacts`, data);
export const updateClientContact = (id, contactId, data) => api.put(`/clients/${id}/contacts/${contactId}`, data);
export const deleteClientContact = (id, contactId) => api.delete(`/clients/${id}/contacts/${contactId}`);

export const getEmailSettings = () => api.get('/email-settings');
export const saveEmailSettings = (data) => api.post('/email-settings', data);
export const sendReportEmail = (data) => api.post('/email-settings/send', data);
export const getEmailGroups = () => api.get('/email-groups');
export const createEmailGroup = (data) => api.post('/email-groups', data);
export const updateEmailGroup = (id, data) => api.put(`/email-groups/${id}`, data);
export const deleteEmailGroup = (id) => api.delete(`/email-groups/${id}`);
export const addEmailGroupMember = (id, data) => api.post(`/email-groups/${id}/members`, data);
export const removeEmailGroupMember = (id, email) => api.delete(`/email-groups/${id}/members/${encodeURIComponent(email)}`);
export const getEmailTemplates = () => api.get('/email-templates');
export const updateEmailTemplate = (id, data) => api.put(`/email-templates/${id}`, data);
export const getEmailLog = (params) => api.get('/email-log', { params });
export const testTrigger = (data) => api.post('/email-trigger/test', data);
export const retryEmail = (id) => api.post(`/email-log/${id}/retry`);
export const bulkCreateAssets = (assets) => api.post('/assets/bulk', { assets });


export const getSmsSettings = () => api.get('/sms/settings');
export const getSmsModemStatus = () => api.get('/sms/modem/status');
export const saveSmsSettings = (data) => api.put('/sms/settings', data);
export const getSmsTemplates = () => api.get('/sms/templates');
export const createSmsTemplate = (data) => api.post('/sms/templates', data);
export const updateSmsTemplate = (id, data) => api.put(`/sms/templates/${id}`, data);
export const deleteSmsTemplate = (id) => api.delete(`/sms/templates/${id}`);
export const sendSmsMessage = (data) => api.post('/sms/send', data);
export const getSmsLogs = (params) => api.get('/sms/logs', { params });

export const sendComposedEmail = (data) => api.post('/email-compose/send', data);
export const getDailyStockEmailSchedule = () => api.get('/email-stock/schedule');
export const saveDailyStockEmailSchedule = (data) => api.put('/email-stock/schedule', data);
export const getDailyMisEmailSchedule = () => api.get('/email-mis/schedule');
export const saveDailyMisEmailSchedule = (data) => api.put('/email-mis/schedule', data);
export const sendDailyStockEmailNow = () => api.post('/email-stock/send-now');
export const downloadLocationStockWorkbook = (locationId) => api.get('/email-stock/workbook/' + encodeURIComponent(locationId), { responseType: 'blob' });

export const getSmsEvents = () => api.get('/sms/events');
export const getUnifiedDeliveryLog = (params) => api.get('/sms/delivery-log', { params });

export const getScheduledReportEmailSchedule = (scheduleKey) => api.get('/email-report-schedules/' + encodeURIComponent(scheduleKey));
export const saveScheduledReportEmailSchedule = (scheduleKey, data) => api.put('/email-report-schedules/' + encodeURIComponent(scheduleKey), data);
