import axios from 'axios';

const mongoApi = axios.create({
  baseURL: import.meta.env.VITE_MONGO_API_BASE_URL || '/api/mongo',
  withCredentials: true,
  timeout: 15000,
});

export function apiErrorMessage(err) {
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (err?.code === 'ERR_NETWORK') return 'Cannot reach the API. Is the backend running on port 5000?';
  return err?.message || 'Unexpected error';
}

export default mongoApi;
