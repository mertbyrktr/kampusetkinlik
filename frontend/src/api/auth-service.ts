import { api } from './client'
import type { Credentials, Registration, Session, User } from '../types/user'
export async function register(data: Registration) { return (await api.post<User>('/auth/register', data)).data }
export async function login(data: Credentials) { return (await api.post<Session>('/auth/login', data)).data }
export async function getCurrentUser() { return (await api.get<User>('/auth/me')).data }
