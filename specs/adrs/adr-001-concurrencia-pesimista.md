# ADR-001: Bloqueo Pesimista (`SELECT ... FOR UPDATE`) para Concurrencia de Stock

## Contexto
El endpoint `POST /movimientos` permite registrar ventas concurrentes sobre un mismo producto y almacén. La regla de negocio exige que el stock nunca quede negativo, incluso bajo peticiones simultáneas.

## Opciones Evaluadas
1. **Validación en memoria sin bloqueo:** Leer stock y luego actualizar. Rechazada por condición de carrera clásica (*lost update* / *TOCTOU*).
2. **Bloqueo optimista (versionado / retry loop):** Útil cuando la contención es muy baja, pero bajo ráfagas sobre un producto de alta rotación provoca múltiples reintentos o fallos artificiales `409` aunque exista stock disponible.
3. **Bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE` dentro de transacción ACID):** Serializa únicamente las operaciones sobre la tupla `(empresa_id, almacen_id, producto_id)` afectada, sin bloquear el resto del almacén.

## Decisión
Adoptar **bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE`)** dentro de una transacción Prisma, complementado con una restricción `CHECK ("stock_actual" >= 0)` en PostgreSQL como última línea de defensa en base de datos.

## Consecuencias
- **Positivas:** Garantía matemática de cero stock negativo y cero *lost updates* sin necesidad de lógica compleja de reintentos en el cliente.
- **Negativas:** Las transacciones simultáneas sobre exactamente el mismo SKU en el mismo almacén esperan brevemente en cola a nivel de fila en PostgreSQL, lo cual es aceptable y deseable para mantener consistencia financiera/logística.
