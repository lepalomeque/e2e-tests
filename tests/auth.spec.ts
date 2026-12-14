import { expect, test } from '@playwright/test';
import { ADMIN, login } from './helpers';

test.describe('Inicio de sesión', () => {
  test('el admin entra y ve la agenda', async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);

    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
    await expect(page.getByText(`${ADMIN.email} · Administrador`)).toBeVisible();
  });

  test('una contraseña incorrecta muestra un error y no entra', async ({ page }) => {
    await login(page, ADMIN.email, 'clave-incorrecta');

    await expect(page.getByRole('alert')).toContainText(/credenciales/i);
    await expect(page.getByRole('heading', { name: 'Agenda' })).toHaveCount(0);
  });

  test('la sesión sobrevive a recargar la página y se cierra con "Salir"', async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  });
});
