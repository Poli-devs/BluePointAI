# Especificación Técnica — API de Reposición de Inventario

## 1. Propósito y Alcance
Servicio back-end multi-empresa para registrar movimientos de inventario (`INGRESO` y `VENTA`), consultar el stock actual y en tránsito por almacén/producto, y calcular sugerencias de reposición de forma determinista y desacoplada del framework e infraestructura.

---

## 2. Reglas de Negocio Invariantes

### 2.1 Aislamiento Multi-empresa (Tenant)
- Toda petición HTTP debe incluir la cabecera `X-Empresa-Id` con un **UUID v4** válido.
- Ninguna empresa puede consultar, modificar ni inferir la existencia de recursos pertenecientes a otra empresa.
- Cualquier consulta por `almacenId` o `productoId` que no pertenezca a la empresa del contexto responde `404 Not Found` (sin filtrar si el recurso existe en otro tenant).

### 2.2 Registro de Movimientos (`POST /movimientos`)
- Tipos permitidos: `INGRESO` (suma al stock actual) y `VENTA` (resta del stock actual).
- La `cantidad` debe ser un número entero estrictamente mayor que cero (`cantidad >= 1`).
- **Invariante de stock no negativo:** una `VENTA` nunca puede dejar `stockActual < 0`, incluso bajo concurrencia simultánea sobre el mismo producto y almacén. Si no alcanza el stock, responde `409 Conflict`.
- **Idempotencia:** la cabecera `X-Idempotency-Key` (también se acepta `Idempotency-Key`) permite repetir la misma petición sin duplicar el movimiento ni alterar el stock dos veces.
  - Si se repite la clave para la misma empresa con el **mismo cuerpo**, se devuelve la respuesta original almacenada (`201 Created` o el código original) sin ejecutar el movimiento nuevamente.
  - Si se reutiliza la misma clave para la misma empresa con un **cuerpo distinto** (hash SHA-256 diferente), responde `422 Unprocessable Entity` para prevenir corrupción silenciosa.

### 2.3 Consulta de Stock (`GET /stock`)
- Devuelve el inventario por `(productoId, almacenId)` perteneciente a la empresa actual, incluyendo `stockActual`, `stockEnTransito`, parámetros logísticos (`plazoEntregaDias`, `stockSeguridad`, `loteCompra`) y datos descriptivos de producto/almacén.
- Admite filtros opcionales por `almacenId` y `productoId`.

### 2.4 Regla de Cálculo de Reposición (`GET /sugerencias-reposicion`)
Parámetros obligatorios: `almacenId` (UUID) y `fechaCorte` (`YYYY-MM-DD`).
Cobertura por defecto: `14` días (configurable opcionalmente por query param `diasCobertura` entre 1 y 365 si se desea ajustar en pruebas, por defecto `14`).

Para cada producto configurado en el almacén dentro de la empresa:
1. `demandaDiaria = unidadesVendidas30Dias / 30`
2. `posicion = stockActual + stockEnTransito`
3. `puntoReorden = demandaDiaria * plazoEntregaDias + stockSeguridad`
4. **Condición de evaluación:** `posicion <= puntoReorden`
5. `cantidadBruta = demandaDiaria * (plazoEntregaDias + diasCobertura) + stockSeguridad - posicion`
6. **Cantidad sugerida:** si se cumple la condición y `cantidadBruta > 0`, redondear `cantidadBruta` hacia arriba al múltiplo entero del `loteCompra` (`ceil(cantidadBruta / loteCompra) * loteCompra`). En caso contrario, no se sugiere pedido.

---

## 3. Supuestos y Decisiones ante Casos No Definidos

| Caso no definido en el enunciado | Decisión tomada | Justificación |
| :--- | :--- | :--- |
| **Ventana de "30 días que terminan en la fecha de corte (incluida)"** | Rango cerrado en UTC: desde `(fechaCorte - 29 días) 00:00:00.000Z` hasta `fechaCorte 23:59:59.999Z`. | Garantiza exactamente 30 días calendario sin ambigüedad por zona horaria del servidor. |
| **Precisión decimal en `demandaDiaria`** | Se conserva la precisión decimal completa durante el cálculo intermedio; solo se redondea hacia arriba al aplicar `loteCompra`. | Evita subestimar o sobreestimar el punto de reorden antes de consolidar el lote final. |
| **Imprecisión binaria IEEE-754 en división por lote** | Se normaliza la razón `cantidadBruta / loteCompra` a 10 decimales antes de aplicar `Math.ceil`. | Evita que `24.000000000000004 / 24` escale erróneamente a 2 lotes en lugar de 1. |
| **Condición `posicion <= puntoReorden` con `cantidadBruta <= 0`** | No se genera sugerencia (`cantidadSugerida = 0`). | Respeta literalmente la regla *"solo se sugiere si es mayor que 0"* (ej. si `demanda = 0`, `posicion = 0`, `stockSeguridad = 0`). |
| **`loteCompra <= 0` o `plazoEntregaDias < 0`** | Validado como inválido (`loteCompra >= 1`, `plazoEntregaDias >= 0`, `stockSeguridad >= 0`). | Previene división por cero y parámetros logísticos absurdos. |
| **`X-Idempotency-Key` opcional vs obligatoria** | Es opcional en `POST /movimientos`: si se envía, garantiza idempotencia; si se omite, el movimiento se ejecuta normalmente. | Permite que clientes simples o ráfagas de ventas concurrentes independientes funcionen sin forzar generación de claves cuando no aplica reintento. |
| **Gestión de `stockEnTransito`** | Almacenado como campo del registro de inventario por producto y almacén, inicializado con datos de ejemplo en el seed. | El enunciado indica explícitamente que puede cargarse con datos de ejemplo; queda modelado para evolucionar luego con órdenes de compra. |
| **Fecha de movimiento en `POST /movimientos`** | Opcional (`fechaMovimiento` ISO-8601); si no se envía, usa `now()` en UTC. | Permite registrar ventas en tiempo real y facilita cargar históricos en pruebas sin alterar el comportamiento productivo. |

---

## 4. Contratos HTTP y Errores Consistentes

### Formato estándar de errores
Todas las respuestas de error siguen una estructura uniforme:
```json
{
  "codigoEstado": 409,
  "codigoError": "STOCK_INSUFICIENTE",
  "mensaje": "Stock insuficiente para completar la venta. Disponible: 2, solicitado: 5.",
  "ruta": "/movimientos",
  "marcaTiempo": "2026-12-01T14:30:00.000Z"
}
```

### Endpoints principales
- `POST /movimientos`
  - Headers: `X-Empresa-Id` (UUID, obligatorio), `X-Idempotency-Key` (string <= 128 chars, opcional).
  - Body: `{ almacenId: uuid, productoId: uuid, tipo: 'INGRESO' | 'VENTA', cantidad: int >= 1, fechaMovimiento?: ISO8601 }`.
  - Respuestas: `201` (creado o replay idempotente), `400` (validación), `404` (empresa/almacén/producto no encontrado en tenant), `409` (stock insuficiente), `422` (conflicto de payload con misma clave de idempotencia).
- `GET /stock`
  - Headers: `X-Empresa-Id` (UUID, obligatorio).
  - Query: `almacenId?` (UUID), `productoId?` (UUID).
  - Respuestas: `200`, `400`, `404` (empresa inexistente).
- `GET /sugerencias-reposicion`
  - Headers: `X-Empresa-Id` (UUID, obligatorio).
  - Query: `almacenId` (UUID, obligatorio), `fechaCorte` (`YYYY-MM-DD`, obligatorio), `diasCobertura?` (entero >= 1, default `14`).
  - Respuestas: `200`, `400`, `404` (empresa o almacén no encontrado en tenant).

---

## 5. Criterios de Aceptación Verificables
1. **CA-01 (Cálculo exacto):** Con 300 unidades vendidas en 30 días, plazo 7, seguridad 20, stock 50, tránsito 20, cobertura 14 y lote 24 -> punto de reorden = `90`, posición = `70`, cantidad bruta = `160`, cantidad sugerida = `168`.
2. **CA-02 (Desacoplamiento):** `src/dominio/` no importa ningún módulo de `@nestjs/*` ni `@prisma/client`.
3. **CA-03 (Aislamiento multi-empresa):** Una empresa B no puede ver stock, generar sugerencias ni registrar movimientos sobre almacenes/productos de una empresa A (recibe `404`).
4. **CA-04 (Concurrencia sin stock negativo):** Con stock inicial `5`, al lanzar `10` peticiones `POST /movimientos` simultáneas de `VENTA` por `1` unidad cada una, exactamente `5` retornan `201`, `5` retornan `409`, y el stock final en PostgreSQL es `0`.
5. **CA-05 (Idempotencia):** Enviar 2 o más veces el mismo `POST /movimientos` con la misma `X-Idempotency-Key` ejecuta un único movimiento en base de datos y retorna el mismo resultado.
6. **CA-06 (Arranque en <= 3 comandos):** El sistema levanta PostgreSQL, aplica migraciones, carga semilla de 2 empresas e inicia el servidor en máximo 3 comandos documentados.
