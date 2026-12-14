import { expect, request, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../playwright.config';

export const ADMIN = { email: 'admin@clinica.test', password: 'Admin1234' };

/** Sufijo único por prueba para no chocar con datos de ejecuciones anteriores. */
export function uniqueSuffix(): string {
  return `${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(-7);
}

/** Cédula ficticia de 10 dígitos. */
export function fakeDocumentId(): string {
  return `09${Math.floor(Math.random() * 1e8).toString().padStart(8, '0')}`;
}

/** Día futuro aleatorio (YYYY-MM-DD) para que cada prueba tenga su agenda vacía. */
export function randomFutureDay(): string {
  const d = new Date(Date.UTC(2030, 0, 1));
  d.setUTCDate(d.getUTCDate() + Math.floor(Math.random() * 3000));
  return d.toISOString().slice(0, 10);
}

/** Cliente de la API autenticado como admin, para preparar datos sin pasar por la interfaz. */
export async function adminApi(): Promise<APIRequestContext> {
  const anon = await request.newContext({ baseURL: API_URL });
  const res = await anon.post('/api/auth/login', { data: ADMIN });
  expect(res.ok(), 'login de admin en la API').toBeTruthy();
  const { token } = (await res.json()) as { token: string };
  await anon.dispose();
  return request.newContext({ baseURL: API_URL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
}

export async function createDoctor(api: APIRequestContext, fullName: string, userId?: number) {
  const res = await api.post('/api/doctors', { data: { fullName, specialty: 'Medicina general', userId } });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: number; fullName: string };
}

export async function createPatient(api: APIRequestContext, lastName: string) {
  const res = await api.post('/api/patients', {
    data: { documentId: fakeDocumentId(), firstName: 'Ana', lastName, birthDate: '1990-05-20' },
  });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: number; documentId: string };
}

export async function login(page: Page, email: string, password: string) {
  await page.goto('/');
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}
