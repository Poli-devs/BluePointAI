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
- **Pruebas:** `npm run test:unit` (dominio y casos de uso), `npm run test:e2e` (integración real contra PostgreSQL) y `npm run test:concurrencia` (demostración en vivo de ventas simultáneas).

### Datos de ejemplo cargados por la semilla
- **Empresa 1 (`Distribuidora Andina S.A.`):** `X-Empresa-Id: 11111111-1111-4111-8111-111111111111`
  - Almacén Principal (reproduce el ejemplo del enunciado, sugerencia `168`): `aaaa1111-1111-4111-8111-111111111111`
  - Producto Filtro FH-300: `bbbb1111-1111-4111-8111-111111111111`
- **Empresa 2 (`Comercializadora Pacífico Ltda.`):** `X-Empresa-Id: 22222222-2222-4222-8222-222222222222`
  - Almacén Central Cali: `aaaa2222-2222-4222-8222-111111111111`

---

## Flujo SDD y Uso Crítico de IA

### 1. Etapas del flujo y herramientas
1. **Especificación:** Definición de reglas, supuestos ante ambigüedades, contratos HTTP y criterios de aceptación antes de codificar (`specs/especificacion.md` y ADRs en `specs/adrs/`).
2. **Planificación:** Descomposición en arquitectura por capas y tareas verificables (`specs/plan-trabajo.md`, `specs/tareas.md`).
3. **Implementación guiada por pruebas (TDD en dominio):** Núcleo puro en `src/dominio/` validado con Jest antes de conectar Prisma o NestJS.
4. **Verificación integral:** ESLint estricto, compilación `tsc`, pruebas unitarias y pruebas E2E reales sobre PostgreSQL en Docker.

Trabajar así evita que el framework o la base de datos contaminen las reglas de negocio y obliga a resolver casos borde antes de escribir infraestructura.

### 2. Mapa de archivos clave
| Archivo / Carpeta | Propósito |
| :--- | :--- |
| [specs/especificacion.md](specs/especificacion.md) | Reglas de negocio, supuestos ante casos no definidos, contratos y criterios `CA-01`..`CA-06`. |
| [specs/adrs/](specs/adrs) | Decisiones técnicas: bloqueo pesimista (`ADR-001`), multi-empresa (`ADR-002`) e idempotencia (`ADR-003`). |
| [specs/plan-trabajo.md](specs/plan-trabajo.md) y [specs/tareas.md](specs/tareas.md) | Plan por fases, arquitectura limpia y checklist de trazabilidad. |
| [specs/bitacora-ia.md](specs/bitacora-ia.md) | Registro completo de correcciones aplicadas a respuestas de IA. |
| [docs/aws.md](docs/aws.md) | Diagrama de arquitectura en AWS y respuestas de diseño cloud. |
| [src/dominio/](src/dominio) | Reglas puras de inventario y calculadora de reposición (cero dependencias externas). |
| [src/aplicacion/](src/aplicacion) | Casos de uso y puertos/interfaces de repositorio (Inversión de Dependencias). |
| [src/infraestructura/](src/infraestructura) | Controladores NestJS, DTOs, guardia `X-Empresa-Id`, filtro de errores y repositorios Prisma. |

### 3. Cómo la especificación guió el código y cambios durante el desarrollo
La especificación fijó la independencia de `src/dominio/` y los 6 criterios `CA-01`..`CA-06`. Durante el desarrollo se ajustaron dos puntos documentados respecto al borrador inicial:
1. **`X-Idempotency-Key` opcional en lugar de obligatoria:** Permitir peticiones sin clave evita bloquear clientes simples o ráfagas de ventas concurrentes independientes; cuando sí se envía, garantiza deduplicación exacta y detecta cambios de payload con `422`.
2. **Lock transaccional por clave de idempotencia (`pg_advisory_xact_lock`):** Al implementar la concurrencia se identificó que dos reintentos idénticos en el mismo milisegundo podían competir antes de leer `registros_idempotencia`; se añadió serialización transaccional por `(empresaId, clave)` sin afectar otros SKUs.

### 4. Verificación frente a criterios de aceptación
- `CA-01` (Ejemplo de cálculo `168`): Validado en pruebas unitarias (`calculadora-reposicion.spec.ts`) y E2E (`inventario-e2e.spec.ts`) contra datos sembrados en PostgreSQL.
- `CA-02` (Desacoplamiento): Verificado por importaciones; `src/dominio/` no referencia `@nestjs/*` ni `@prisma/client`.
- `CA-03` (Aislamiento multi-empresa): Verificado en E2E con pruebas cruzadas entre Empresa Andina y Empresa Pacífico (`400` sin cabecera, `404` sobre recursos ajenos).
- `CA-04` (Concurrencia): Verificado lanzando 10 ventas simultáneas de 1 unidad sobre stock `5` (`test:e2e` y `test:concurrencia`): exactamente `5` retornan `201`, `5` retornan `409` y el stock final es `0`.
- `CA-05` (Idempotencia): Verificado con reintentos secuenciales, 5 peticiones paralelas con la misma clave y colisión de payload (`422`).
- `CA-06` (Arranque limpio): Verificado desde cero con los 3 comandos superiores.

### 5. Uso crítico de IA (casos corregidos / rechazados)
Detalle completo en [specs/bitacora-ia.md](specs/bitacora-ia.md). Dos casos principales corregidos:
1. **Ventana de 30 días en fecha de corte:** Se rechazó la sugerencia inicial de restar `30` días desde `now()` local (abarcaba 31 días y dependía de la zona horaria del host) y se corrigió a una ventana cerrada exacta en UTC: `[fechaCorte - 29 días 00:00:00.000Z, fechaCorte 23:59:59.999Z]`.
2. **Validación de stock en memoria antes de actualizar:** Se rechazó la propuesta de consultar el stock con `findUnique` y validar en TypeScript antes del `update` (vulnerable a *race conditions*), reemplazándola por `SELECT ... FOR UPDATE` en transacción ACID + restricción `CHECK ("stock_actual" >= 0)` en PostgreSQL.

---

## Declaración de Autoría y Terceros
Desarrollo individual. No se utilizaron plantillas de negocio de terceros; únicamente paquetes estándar del ecosistema declarado en `package.json` (NestJS, Prisma, class-validator, Swagger, Jest).
