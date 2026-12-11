---
name: cambio-sdd
description: Procedimiento SDLC paso a paso para implementar un cambio o nueva regla de negocio manteniendo SDD, Clean Architecture, TDD y pruebas E2E.
---

# Flujo de Cambio Controlado (SDD + SDLC)

Cuando el usuario solicite un cambio o nueva funcionalidad:

1. **Análisis y Especificación (`specs/especificacion.md`):**
   - Identifica reglas afectadas, casos borde y supuestos.
   - Agrega o actualiza el criterio de aceptación (`CA-*`) antes de tocar `src/`.
2. **Diseño de Impacto:**
   - Determina qué cambia en `src/dominio/` (regla pura), `src/aplicacion/` (caso de uso / puerto) y `src/infraestructura/` (DTO / controlador / Prisma).
3. **Implementación TDD en Dominio (`src/dominio/` + `test/unitarias/`):**
   - Escribe o actualiza primero la prueba unitaria y luego la regla pura.
4. **Adaptadores (`src/aplicacion/` → `src/infraestructura/`):**
   - Actualiza puertos, repositorios Prisma, DTOs (con `class-validator` y `@ApiProperty`) y controladores.
5. **Verificación y Pruebas (`test/integracion/`):**
   - Añade caso E2E verificando el nuevo `CA-*` contra PostgreSQL real.
   - Ejecuta `npm run format && npm run lint && npm run build && npm run test:unit && npm run test:e2e`.
6. **Trazabilidad:**
   - Actualiza `specs/tareas.md` y, si se corrigió una propuesta de IA, regístralo en `specs/bitacora-ia.md`.
