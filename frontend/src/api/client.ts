import axios from 'axios'

export const TOKEN_KEY = 'token'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL, timeout: 15000 })
api.interceptors.request.use((config) => {
  if (!import.meta.env.VITE_API_BASE_URL) throw new Error('VITE_API_BASE_URL tanımlanmalı.')
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
export function errorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error.message : 'Bir hata oluştu.'
  if (!error.response) return 'Sunucuya ulaşılamadı.'
  switch (error.response.status) {
    case 401: return 'Giriş yapmalısınız.'
    case 403: return 'Bu etkinlik size ait değil.'
    case 404: return 'Kayıt bulunamadı.'
    case 409: return 'Bu e-posta zaten kayıtlı.'
    default: return error.response.data?.error?.message || 'İşlem tamamlanamadı.'
  }
}
export function isUnauthorized(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401
}
