# ADR-003: Idempotencia Transaccional en Base de Datos

## Contexto
El endpoint `POST /movimientos` debe evitar duplicar movimientos cuando un cliente reintenta la misma petición ante fallos de red o *timeouts* usando una clave de idempotencia.

## Opciones Evaluadas
1. **Caché en memoria / Redis sin transacción con PostgreSQL:** Si Redis cae o la escritura en PostgreSQL ocurre antes de guardar la clave en caché, se rompe la atomicidad (*dual-write problem*).
2. **Tabla `registros_idempotencia` en PostgreSQL dentro de la misma transacción ACID del movimiento:** Garantiza consistencia exacta entre la creación del movimiento y el registro de su clave.

## Decisión
Persistir la clave de idempotencia en PostgreSQL con índice único `(empresa_id, clave)` y hash SHA-256 del cuerpo de la petición, dentro de la misma transacción que actualiza el inventario.

## Consecuencias
- **Positivas:** No requiere infraestructura adicional (como Redis) para levantar el proyecto en 3 comandos y garantiza atomicidad total.
- **Manejo de colisiones:** Si llegan dos peticiones simultáneas con la misma clave, la restricción única de PostgreSQL evita la doble ejecución; si el payload difiere, se responde `422 Unprocessable Entity`.
