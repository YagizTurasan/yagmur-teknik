import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // httpOnly oturum cookie'sinin gönderilmesi için şart
});

// 401 alan istekleri (giriş sayfası hariç) login'e yönlendir.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isLoginRequest = error?.config?.url?.includes('/auth/login');

    if (status === 401 && !isLoginRequest && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }

    return Promise.reject(error);
  },
);

export interface ApiErrorShape {
  message: string | string[];
  error?: string;
  statusCode?: number;
}

/** Backend'in { message: string | string[] } hata gövdesini tek bir okunur metne çevirir. */
export function extractErrorMessage(error: unknown, fallback = 'Bir hata oluştu.'): string {
  const data = (error as { response?: { data?: ApiErrorShape } })?.response?.data;
  if (!data?.message) return fallback;
  return Array.isArray(data.message) ? data.message.join(' ') : data.message;
}
