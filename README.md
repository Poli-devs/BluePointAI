# API de Reposición de Inventario (Bluepoint AI)

API multi-empresa desarrollada en **TypeScript estricto, NestJS, Prisma y PostgreSQL** bajo arquitectura limpia, principios SOLID y flujo **Spec-Driven Development (SDD)**.

---

## Arranque desde cero (3 comandos)

Requisitos previos: **Node.js >= 20**, **npm** y **Docker Compose**.

```bash
cp .env.example .env && npm install && docker compose up -d
npx prisma migrate deploy && npm run db:semilla
npm run start:dev
```

- **Documentación OpenAPI (Swagger):** `http://localhost:3000/docs`
- **Verificación de salud:** `GET http://localhost:3000/salud`
- **Pruebas:** `npm run test:unit`, `npm run test:e2e` (PostgreSQL real) y `npm run test:concurrencia`.

### Datos de ejemplo cargados por la semilla
- **Empresa 1 (`Distribuidora Andina S.A.`):** `X-Empresa-Id: 11111111-1111-4111-8111-111111111111`
  - Almacén Principal (ejemplo `168`): `aaaa1111-1111-4111-8111-111111111111` | Producto Filtro FH-300: `bbbb1111-1111-4111-8111-111111111111`
- **Empresa 2 (`Comercializadora Pacífico Ltda.`):** `X-Empresa-Id: 22222222-2222-4222-8222-222222222222`
  - Almacén Central Cali: `aaaa2222-2222-4222-8222-111111111111`

---

## Flujo SDD y Uso Crítico de IA

### 1. Etapas del flujo (SDLC + SDD) y herramientas
Se aplicó un flujo SDD propio (alineado con enfoques tipo OpenSpec) integrado con reglas de Antigravity IDE:
1. **Reglas base:** [AGENTS.md](AGENTS.md) y [.agents/rules/reglas-ingenieria.md](.agents/rules/reglas-ingenieria.md) fijan restricciones de arquitectura limpia, TypeScript estricto y *spec-first* antes de escribir código.
2. **Especificación y ADRs:** [specs/especificacion.md](specs/especificacion.md) y [specs/adrs/](specs/adrs) definen supuestos, contratos y criterios `CA-01`..`CA-06`.
3. **Plan y TDD:** [specs/plan-trabajo.md](specs/plan-trabajo.md) y [specs/tareas.md](specs/tareas.md) guían primero el dominio puro (`Jest`) y luego los adaptadores NestJS/Prisma.
4. **Verificación:** ESLint estricto, `tsc`, pruebas unitarias y E2E en Docker.

### 2. Mapa de archivos clave
| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [AGENTS.md](AGENTS.md) y [.agents/](.agents) | Reglas estrictas de ingeniería y flujo `/cambio-sdd` para cambios controlados con IA. |
| [specs/especificacion.md](specs/especificacion.md) | Reglas de negocio, supuestos ante ambigüedades, contratos y `CA-01`..`CA-06`. |
| [specs/adrs/](specs/adrs) | Decisiones: bloqueo pesimista (`ADR-001`), multi-empresa (`ADR-002`) e idempotencia (`ADR-003`). |
| [specs/bitacora-ia.md](specs/bitacora-ia.md) | Casos concretos donde se corrigieron o rechazaron propuestas de IA. |
| [docs/aws.md](docs/aws.md) | Diagrama y justificación de arquitectura en AWS. |
| [src/dominio/](src/dominio), [src/aplicacion/](src/aplicacion), [src/infraestructura/](src/infraestructura) | Núcleo puro sin dependencias, casos de uso con puertos e infraestructura NestJS/Prisma. |

### 3. Cómo la especificación guió el código y cambios durante el desarrollo
La especificación impuso el aislamiento de `src/dominio/` y los criterios `CA-01`..`CA-06`. Ajustes documentados durante el desarrollo:
1. **`X-Idempotency-Key` opcional:** evita bloquear ráfagas concurrentes independientes; cuando se envía, deduplica exactamente y responde `422` ante payloads distintos.
2. **`pg_advisory_xact_lock` transaccional:** serializa reintentos idénticos simultáneos dentro de la misma transacción ACID para evitar carreras al leer `registros_idempotencia`.

### 4. Verificación frente a criterios de aceptación
- `CA-01` (Ejemplo `168`): Validado en unitarias (`calculadora-reposicion.spec.ts`) y E2E (`inventario-e2e.spec.ts`).
- `CA-02` (Desacoplamiento): `src/dominio/` no importa `@nestjs/*` ni `@prisma/client`.
- `CA-03` (Aislamiento): Pruebas E2E cruzadas entre ambas empresas (`400` sin cabecera, `404` sobre recursos ajenos).
- `CA-04` (Concurrencia): 10 ventas simultáneas de 1 unidad sobre stock `5` (`test:e2e` y `test:concurrencia`) → `5` devuelven `201`, `5` devuelven `409`, stock final `0`.
- `CA-05` (Idempotencia): Reintentos secuenciales, 5 paralelos idénticos y conflicto de payload (`422`).
- `CA-06` (Arranque): Levantado desde cero con los 3 comandos superiores.

### 5. Uso crítico de IA (casos corregidos / rechazados)
Detalle completo en [specs/bitacora-ia.md](specs/bitacora-ia.md):
1. **Ventana de 30 días en fecha de corte:** Se rechazó restar `30` días desde `now()` local (cubría 31 días y dependía de zona horaria) → ventana cerrada UTC `[fechaCorte - 29 días 00:00:00.000Z, fechaCorte 23:59:59.999Z]`.
2. **Validación de stock en memoria:** Se rechazó `findUnique` + `if` en TypeScript antes de `update` (vulnerable a *race condition*) → `SELECT ... FOR UPDATE` + `CHECK ("stock_actual" >= 0)` en PostgreSQL.

---

## Declaración de Autoría y Terceros
Desarrollo individual usando únicamente paquetes estándar declarados en `package.json` (NestJS, Prisma, class-validator, Swagger, Jest).
