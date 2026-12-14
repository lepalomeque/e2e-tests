import { expect, test, type Page } from '@playwright/test';
import { ADMIN, adminApi, createDoctor, createPatient, login, randomFutureDay, uniqueSuffix } from './helpers';

/** Prepara por API un médico y un paciente propios de la prueba y abre la agenda en un día libre. */
async function setup(page: Page) {
  const api = await adminApi();
  const suffix = uniqueSuffix();
  const doctor = await createDoctor(api, `Dra. Agenda ${suffix}`);
  const patient = await createPatient(api, `Paciente${suffix}`);
  await api.dispose();

  const day = randomFutureDay();
  await login(page, ADMIN.email, ADMIN.password);
  await page.getByLabel('Día', { exact: true }).fill(day);
  await expect(page.getByText('Sin citas para este día.')).toBeVisible();

  return { doctor, patient, day };
}

async function schedule(page: Page, ids: { doctorId: number; patientId: number }, time: string, reason: string) {
  const form = page.locator('form', { hasText: 'Nueva cita' });
  await form.getByLabel('Paciente').selectOption(String(ids.patientId));
  await form.getByLabel('Médico').selectOption(String(ids.doctorId));
  await form.getByLabel('Hora').fill(time);
  await form.getByLabel('Duración (min)').fill('30');
  await form.getByLabel('Motivo').fill(reason);
  await form.getByRole('button', { name: 'Agendar cita' }).click();
}

test('agenda una cita y aparece en el día elegido a la hora local', async ({ page }) => {
  const { doctor, patient } = await setup(page);

  await schedule(page, { doctorId: doctor.id, patientId: patient.id }, '19:30', 'Control de presión');

  const row = page.getByRole('row', { name: /Control de presión/ });
  await expect(row).toContainText('19:30');
  await expect(row).toContainText(doctor.fullName);
  await expect(row).toContainText('Agendada');
});

test('rechaza una cita que se cruza con otra del mismo médico', async ({ page }) => {
  const { doctor, patient } = await setup(page);
  const ids = { doctorId: doctor.id, patientId: patient.id };

  await schedule(page, ids, '09:00', 'Primera consulta');
  await expect(page.getByRole('row', { name: /Primera consulta/ })).toBeVisible();

  await schedule(page, ids, '09:15', 'Consulta solapada');
  await expect(page.getByRole('alert')).toHaveText('El médico ya tiene una cita en ese horario');
  await expect(page.getByRole('row', { name: /Consulta solapada/ })).toHaveCount(0);
});

test('cancelar una cita libera el horario', async ({ page }) => {
  const { doctor, patient } = await setup(page);
  const ids = { doctorId: doctor.id, patientId: patient.id };

  await schedule(page, ids, '11:00', 'Cita a cancelar');
  const row = page.getByRole('row', { name: /Cita a cancelar/ });
  await row.getByRole('button', { name: 'Cancelar' }).click();
  await expect(row).toContainText('Cancelada');
  await expect(row.getByRole('button')).toHaveCount(0);

  await schedule(page, ids, '11:00', 'Cita en el hueco libre');
  await expect(page.getByRole('row', { name: /Cita en el hueco libre/ })).toContainText('Agendada');
});

test('marcar una cita como atendida', async ({ page }) => {
  const { doctor, patient } = await setup(page);

  await schedule(page, { doctorId: doctor.id, patientId: patient.id }, '15:00', 'Revisión de exámenes');
  const row = page.getByRole('row', { name: /Revisión de exámenes/ });
  await row.getByRole('button', { name: 'Atendida' }).click();
  await expect(row).toContainText('Atendida');
});
