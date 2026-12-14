import { defineConfig, devices } from '@playwright/test';

// Rutas a los otros dos repositorios. Por defecto se esperan como carpetas hermanas.
const API_DIR = process.env.API_DIR ?? '../medical-appointments-api';
const WEB_DIR = process.env.WEB_DIR ?? '../medical-appointments-web';

export const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const WEB_URL = process.env.WEB_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',
  // Las pruebas comparten la base de datos; cada una crea sus propios datos, pero en serie es más fácil de depurar.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: WEB_URL,
    locale: 'es-EC',
    timezoneId: 'America/Guayaquil',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Crea las tablas y el usuario admin, y arranca la API.
      command: 'npm run migrate && npm run dev',
      cwd: API_DIR,
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        PORT: '3000',
        DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://clinic:clinic@localhost:5432/clinic',
        JWT_SECRET: process.env.JWT_SECRET ?? 'secreto-solo-para-e2e',
        JWT_EXPIRES_IN: '1h',
        ADMIN_EMAIL: 'admin@clinica.test',
        ADMIN_PASSWORD: 'Admin1234',
      },
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      cwd: WEB_DIR,
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: { VITE_API_URL: API_URL },
    },
  ],
});
