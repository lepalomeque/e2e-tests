# e2e-tests

Pruebas de extremo a extremo con [Playwright](https://playwright.dev/) para el sistema de citas médicas:

- [medical-appointments-api](../medical-appointments-api): API REST (Node.js, Express, PostgreSQL).
- [medical-appointments-web](../medical-appointments-web): panel web (React, Vite).

Las pruebas abren el panel en Chromium, como lo haría la recepción de una clínica, y hablan con la API real y una base de datos PostgreSQL real. No hay mocks. Todos los datos son ficticios.

## Qué se prueba

| Archivo | Casos |
| --- | --- |
| `tests/auth.spec.ts` | Login correcto, contraseña incorrecta, sesión que sobrevive a recargar y cierre de sesión |
| `tests/patients.spec.ts` | Registrar un paciente y encontrarlo por cédula; cédula duplicada rechazada |
| `tests/agenda.spec.ts` | Agendar una cita y verla a la hora local; rechazo de citas que se cruzan (409); cancelar libera el horario; marcar como atendida |
| `tests/roles.spec.ts` | Un usuario con rol médico ve la agenda, pero no puede agendar ni registrar médicos |

## Decisiones

- **Datos propios por prueba.** Cada prueba crea su médico y su paciente con la API (más rápido que hacerlo por la interfaz) y usa un día futuro aleatorio. Así no depende del orden ni de ejecuciones anteriores, y no hace falta vaciar la base entre pruebas.
- **Zona horaria fija.** El navegador corre en `America/Guayaquil` (UTC-5), para comprobar que una cita de las 19:30 aparece en su día local y no en el siguiente (en UTC ya serían las 00:30).
- **Selectores accesibles.** Se usa `getByRole` y `getByLabel` en lugar de clases CSS, así que si un campo pierde su etiqueta la prueba falla.
- **Servidores gestionados por Playwright.** `webServer` aplica la migración, arranca la API y el panel, y los apaga al terminar. En local reutiliza los que ya estén levantados.

## Ejecutar en local

Requisitos: Node.js 22, Docker, y los tres repositorios en la misma carpeta:

```
portafolio/
├── medical-appointments-api/
├── medical-appointments-web/
└── e2e-tests/
```

```bash
# 1. Base de datos de la API
cd medical-appointments-api && docker compose up -d db && npm ci && cd ..

# 2. Dependencias del panel
cd medical-appointments-web && npm ci && cd ..

# 3. Pruebas
cd e2e-tests
npm ci
npx playwright install chromium
npm test            # sin ventana
npm run test:headed # viendo el navegador
npm run report      # informe HTML de la última ejecución
```

Variables opcionales: `API_DIR`, `WEB_DIR`, `API_URL`, `WEB_URL` y `DATABASE_URL`.

## CI

`.github/workflows/ci.yml` descarga los tres repositorios, levanta PostgreSQL como servicio y ejecuta las pruebas. Si alguna falla, sube el informe de Playwright (con trazas y capturas) como artefacto.
