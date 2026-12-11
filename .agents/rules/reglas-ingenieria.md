---
description: Reglas estrictas de ingeniería, SDD, Clean Architecture, SOLID y calidad para cambios en el repositorio.
---

# Reglas Estrictas de Ingeniería (Anti Vibe-Coding)

## 1. Flujo Obligatorio SDD (Spec-First)
- **Ninguna línea de código sin especificación previa:** todo cambio funcional debe reflejarse primero en `specs/especificacion.md` (regla de negocio, supuesto y criterio de aceptación `CA-*`) y en `specs/tareas.md`.
- Si una decisión impacta concurrencia, modelo de datos o arquitectura, documentar un ADR en `specs/adrs/` antes de implementar.

## 2. Arquitectura Limpia y SOLID
- **`src/dominio/` es sagrado:** cero importaciones de `@nestjs/*`, `@prisma/client` o librerías HTTP. Toda lógica matemática y de invariantes vive aquí.
- **`src/aplicacion/` solo orquesta:** los casos de uso dependen únicamente de puertos (`Symbol` + interfaces en `src/aplicacion/puertos/`), nunca de repositorios concretos (Inversión de Dependencias).
- **`src/infraestructura/` adapta:** controladores delgados con DTOs validados (`class-validator` + Swagger `@ApiProperty`), guardia de tenant `X-Empresa-Id` y filtro uniforme de errores.

## 3. Convenciones de Código y Nombrado
- **Idioma del código:** archivos, carpetas, clases, interfaces, DTOs, métodos, variables y commits en **español** claro y consistente.
- **TypeScript estricto y Linting:** prohibido usar `any`, desactivar reglas ESLint o dejar promesas sin manejar (`@typescript-eslint/no-floating-promises`).
- **Comentarios mínimos con propósito:** comentar únicamente el *por qué* de decisiones no obvias (ej. locks de concurrencia, normalización IEEE-754, ventanas UTC).

## 4. Invariantes No Negociables
- **Stock nunca negativo:** toda mutación de stock debe ejecutarse dentro de transacción ACID con bloqueo pesimista `SELECT ... FOR UPDATE` y validación en dominio.
- **Aislamiento multi-empresa:** toda consulta o escritura filtra estrictamente por `empresaId`; recursos ajenos responden `404 Not Found`.
- **Idempotencia transaccional:** si llega `X-Idempotency-Key`, serializar con `pg_advisory_xact_lock` y validar hash SHA-256 del payload (`422` si difiere).

## 5. Puerta de Calidad (Definition of Done)
Ningún cambio se considera terminado hasta ejecutar con éxito:
1. `npm run format:check`
2. `npm run lint`
3. `npm run build`
4. `npm run test:unit`
5. `npm run test:e2e`
