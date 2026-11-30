# ADR-002: Aislamiento Multi-empresa por Discriminador de Columna y Contexto Obligatorio

## Contexto
La plataforma atiende múltiples distribuidoras identificadas por la cabecera `X-Empresa-Id` sin requerir autenticación JWT. Ninguna empresa puede ver ni modificar información de otra.

## Opciones Evaluadas
1. **Base de datos o esquema separado por empresa:** Sobreingeniería para el alcance actual; dificulta migraciones rápidas y semillas unificadas.
2. **Columna `empresa_id` en tablas de negocio + filtro explícito obligatorio en cada puerto/repositorio + validación en guardia HTTP:** Simplicidad operacional, índices compuestos eficientes `(empresa_id, ...)` y control estricto desde el borde HTTP hasta la consulta SQL.

## Decisión
Utilizar aislamiento por columna `empresa_id` con índices compuestos y validación de pertenencia en todas las consultas y mutaciones, exigiendo `X-Empresa-Id` (UUID v4) mediante un `Guard` global/de módulo en NestJS.

## Consecuencias
- **Positivas:** Aislamiento verificable en tests E2E, migraciones simples y alto rendimiento mediante índices compuestos.
- **Riesgos mitigados:** Al validar la existencia de los recursos filtrando siempre por `empresa_id` en el `WHERE`, cualquier intento de acceder a recursos ajenos devuelve `404 Not Found` sin filtrar información.
- **Evolución futura:** En producción con múltiples nodos o mayor criticidad regulatoria, puede complementarse con *Row-Level Security (RLS)* en PostgreSQL.
