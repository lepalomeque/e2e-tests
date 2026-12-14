import { expect, test } from '@playwright/test';
import { adminApi, createDoctor, login, uniqueSuffix } from './helpers';

test('un médico ve la agenda pero no puede agendar ni registrar médicos', async ({ page }) => {
  const suffix = uniqueSuffix();
  const email = `medico${suffix}@clinica.test`;
  const password = 'Medico1234';

  const api = await adminApi();
  const res = await api.post('/api/auth/users', {
    data: { email, password, fullName: `Dr. Rol ${suffix}`, role: 'doctor' },
  });
  expect(res.status()).toBe(201);
  const user = (await res.json()) as { id: number };
  await createDoctor(api, `Dr. Rol ${suffix}`, user.id);
  await api.dispose();

  await login(page, email, password);

  await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  await expect(page.getByText(`${email} · Médico`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Agendar cita' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Médicos' }).click();
  await expect(page.getByText(`Dr. Rol ${suffix}`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registrar médico' })).toHaveCount(0);
});
