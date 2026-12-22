import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL,
  timeout: 15000,
});

export const fetchBranches = () => api.get('/branches').then((r) => r.data);

export const fetchBranchAccounts = (branchId) =>
  api.get(`/branches/${branchId}/accounts`).then((r) => r.data);

export const fetchAccounts = (city) =>
  api
    .get('/accounts', { params: city && city !== 'All' ? { city } : {} })
    .then((r) => r.data);

export const fetchTransactions = (city) =>
  api
    .get('/transactions', { params: city && city !== 'All' ? { city } : {} })
    .then((r) => r.data);

export const fetchCustomers = () => api.get('/customers').then((r) => r.data);

export const fetchLoans = () => api.get('/loans').then((r) => r.data);

export const fetchSchemaObjects = () => api.get('/schema/tables').then((r) => r.data);

export const fetchSchemaObject = (name, page = 1, limit = 15) =>
  api.get(`/schema/tables/${encodeURIComponent(name)}`, { params: { page, limit } }).then((r) => r.data);

export const runSql = (sql) => api.post('/sql/run', { sql }).then((r) => r.data);

export default api;
