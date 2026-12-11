# Plan de Trabajo, SDLC y Metodología SDD

## 1. Relación entre SDLC y SDD en este Proyecto
Para evitar programación improvisada (*vibe coding*), el proyecto sigue el **Ciclo de Vida de Ingeniería de Software (SDLC)** guiado por **SDD (Spec-Driven Development)** con un esquema propio equivalente a **OpenSpec**:

| Fase SDLC | Artefacto SDD en el Repositorio | Propósito |
| :--- | :--- | :--- |
| **1. Análisis de Requerimientos** | `specs/especificacion.md` | Reglas invariantes, identificación de casos no definidos, supuestos, contratos HTTP y criterios `CA-01`..`CA-06`. |
| **2. Diseño de Arquitectura** | `specs/adrs/`, `AGENTS.md`, `.agents/rules/reglas-ingenieria.md` | Decisiones técnicas justificadas (concurrencia, multi-tenant, idempotencia) y reglas estrictas previas al código. |
| **3. Planificación** | `specs/plan-trabajo.md`, `specs/tareas.md` | Desglose en capas limpias y tareas verificables con trazabilidad. |
| **4. Desarrollo (TDD)** | `src/dominio/`, `src/aplicacion/`, `src/infraestructura/` | Núcleo puro validado primero con pruebas unitarias antes de construir adaptadores NestJS/Prisma. |
| **5. Pruebas y Calidad** | `test/unitarias/`, `test/integracion/`, `scripts/probar-concurrencia.ts` | Validación de linting estricto, compilación, aislamiento, idempotencia y concurrencia real en PostgreSQL. |
| **6. Despliegue y Operación** | `docker-compose.yml`, `prisma/migrations/`, `docs/aws.md` | Arranque reproducible en 3 comandos y arquitectura objetivo en AWS. |

> **Nota sobre OpenSpec vs flujo propio:** En lugar de instalar un generador externo, se aplicó una estructura ligera inspirada en OpenSpec dentro de `specs/` complementada con reglas nativas de Antigravity IDE en `AGENTS.md` y `.agents/`.

## 2. Arquitectura por Capas (Clean Architecture + SOLID)
- **Dominio (`src/dominio/`):** Lógica pura de cálculo de reposición, validaciones de invariantes y excepciones de negocio. No depende de nadie (Inversión de Dependencias).
- **Aplicación (`src/aplicacion/`):** Casos de uso (`RegistrarMovimientoCasoUso`, `ConsultarStockCasoUso`, `SugerirReposicionCasoUso`) que orquestan puertos/interfaces (`IInventarioRepositorio`, `IReposicionRepositorio`).
- **Infraestructura (`src/infraestructura/`):**
  - Adaptadores HTTP: controladores delgados, DTOs validados con `class-validator` y Swagger.
  - Adaptadores de Persistencia: Prisma ORM + PostgreSQL usando `SELECT ... FOR UPDATE` y `pg_advisory_xact_lock`.
  - Transversales: Guardia de `X-Empresa-Id` y filtro global de excepciones HTTP.

## 3. Estrategia de Ramas y Commits en Git
- Rama principal estable: `main`.
- Rama de integración progresiva: `develop`.
- Commits atómicos en español bajo convención *Conventional Commits* (`docs(...)`, `chore(...)`, `feat(...)`, `test(...)`).
- Al finalizar las fases, integración ordenada vía Pull Request de `develop` hacia `main`.
