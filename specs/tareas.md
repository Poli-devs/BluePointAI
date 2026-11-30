# Lista de Tareas y Trazabilidad

- [x] **T-01:** Analizar requerimientos, identificar ambigüedades y definir supuestos en `specs/especificacion.md`.
- [x] **T-02:** Documentar decisiones técnicas críticas en `specs/adrs/` (concurrencia, multi-tenancy, idempotencia).
- [x] **T-03:** Inicializar proyecto NestJS con TypeScript estricto, ESLint, Prettier y `docker-compose.yml` con PostgreSQL 16.
- [x] **T-04:** Implementar dominio puro de reposición (`CalculadoraReposicion`) e inventario con pruebas unitarias (CA-01, CA-02).
- [x] **T-05:** Modelar esquema Prisma, generar migración inicial y crear `prisma/semilla.ts` con datos para 2 empresas.
- [x] **T-06:** Implementar repositorios Prisma con bloqueo pesimista `FOR UPDATE` e idempotencia transaccional (CA-04, CA-05).
- [x] **T-07:** Implementar casos de uso, controladores HTTP, guardia `X-Empresa-Id`, filtro de errores y Swagger/OpenAPI (CA-03).
- [x] **T-08:** Ejecutar suite E2E contra PostgreSQL real y script de prueba de concurrencia en vivo.
- [x] **T-09:** Redactar diseño en AWS (`docs/aws.md`), bitácora de IA (`specs/bitacora-ia.md`) y `README.md` final (CA-06).
