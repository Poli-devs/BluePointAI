# Reglas del Proyecto — API de Reposición de Inventario

Este repositorio sigue **Spec-Driven Development (SDD)** y **Clean Architecture** sobre TypeScript estricto, NestJS, Prisma y PostgreSQL.

Antes de modificar o agregar código ante cualquier requerimiento nuevo:
1. Lee y actualiza primero `@specs/especificacion.md` (reglas, supuestos, contratos HTTP y criterios de aceptación `CA-*`).
2. Verifica las reglas estrictas en `@.agents/rules/reglas-ingenieria.md`.
3. Respeta el ciclo SDLC completo: Especificación → Diseño/ADR → Dominio puro (TDD) → Adaptadores → Verificación (`npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:e2e`).
