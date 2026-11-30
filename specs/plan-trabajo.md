# Plan de Trabajo y Arquitectura

## 1. Flujo SDD (Spec-Driven Development)
1. **Especificación (`specs/especificacion.md`) y ADRs (`specs/adrs/`):** Definición de reglas invariantes, contratos HTTP, casos borde y decisiones técnicas antes de escribir código.
2. **Descomposición (`specs/tareas.md`):** Conversión de la especificación en tareas atómicas y criterios de aceptación verificables.
3. **Núcleo de Dominio Puro (TDD):** Implementación del motor de reposición y entidades de inventario sin dependencias externas, validando primero las pruebas unitarias.
4. **Persistencia e Infraestructura:** Esquema Prisma multi-empresa, migraciones SQL, semilla para 2 empresas y repositorios con bloqueo pesimista.
5. **Capa HTTP y Contratos OpenAPI:** Controladores NestJS, guardias de tenant, filtro global de errores y documentación Swagger.
6. **Verificación Integral:** Pruebas E2E reales contra PostgreSQL (cálculo, aislamiento, idempotencia y concurrencia) y validación de linting/tipado estricto.
7. **Documentación Final:** Arquitectura AWS (`docs/aws.md`), bitácora de uso crítico de IA (`specs/bitacora-ia.md`) y `README.md`.

## 2. Arquitectura por Capas (Clean Architecture + SOLID)
- **Dominio (`src/dominio/`):** Lógica pura de cálculo de reposición, validaciones de invariantes y excepciones de negocio. No depende de nadie (Dependency Inversion).
- **Aplicación (`src/aplicacion/`):** Casos de uso (`RegistrarMovimientoCasoUso`, `ConsultarStockCasoUso`, `SugerirReposicionCasoUso`) que orquestan puertos/interfaces (`IInventarioRepositorio`, `IReposicionRepositorio`, `IIdempotenciaRepositorio`).
- **Infraestructura (`src/infraestructura/`):**
  - Adaptadores HTTP: controladores delgados, DTOs validados con `class-validator` y Swagger.
  - Adaptadores de Persistencia: Prisma ORM + PostgreSQL usando `SELECT ... FOR UPDATE` para control de concurrencia.
  - Transversales: Guardia de `X-Empresa-Id` y filtro global de excepciones HTTP.

## 3. Estrategia de Ramas y Commits en Git
- Rama principal estable: `main`.
- Rama de integración progresiva: `develop`.
- Commits atómicos en español bajo convención *Conventional Commits* (`docs(...)`, `chore(...)`, `feat(...)`, `test(...)`).
- Al finalizar las fases, integración ordenada de `develop` hacia `main`.
