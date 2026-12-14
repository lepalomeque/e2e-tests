import { expect, test } from '@playwright/test';
import { ADMIN, fakeDocumentId, login, uniqueSuffix } from './helpers';

test('la recepción registra un paciente y lo encuentra por cédula', async ({ page }) => {
  const documentId = fakeDocumentId();
  const lastName = `Prueba${uniqueSuffix()}`;

  await login(page, ADMIN.email, ADMIN.password);
  await page.getByRole('button', { name: 'Pacientes' }).click();

  const form = page.locator('form', { has: page.getByRole('heading', { name: 'Nuevo paciente' }) });
  await form.getByLabel('Cédula').fill(documentId);
  await form.getByLabel('Nombres').fill('Carlos');
  await form.getByLabel('Apellidos').fill(lastName);
  await form.getByLabel('Fecha de nacimiento').fill('1985-03-14');
  await form.getByLabel('Teléfono').fill('0991234567');
  await form.getByRole('button', { name: 'Registrar paciente' }).click();

  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.getByLabel('Buscar paciente').fill(documentId);
  await page.getByRole('button', { name: 'Buscar' }).click();

  const row = page.getByRole('row', { name: new RegExp(documentId) });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(`${lastName}, Carlos`);
});

test('no deja registrar dos pacientes con la misma cédula', async ({ page }) => {
  const documentId = fakeDocumentId();

  await login(page, ADMIN.email, ADMIN.password);
  await page.getByRole('button', { name: 'Pacientes' }).click();
  const form = page.locator('form', { has: page.getByRole('heading', { name: 'Nuevo paciente' }) });

  for (const attempt of [1, 2]) {
    await form.getByLabel('Cédula').fill(documentId);
    await form.getByLabel('Nombres').fill('Lucía');
    await form.getByLabel('Apellidos').fill(`Duplicada${attempt}`);
    await form.getByLabel('Fecha de nacimiento').fill('1992-11-02');
    await form.getByRole('button', { name: 'Registrar paciente' }).click();
    if (attempt === 1) await expect(page.getByRole('row', { name: new RegExp(documentId) })).toHaveCount(1);
  }

  await expect(page.getByRole('alert')).toBeVisible();
});
