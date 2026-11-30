# Bitácora de Uso Crítico de IA

Este documento registra cómo se utilizó asistencia de IA durante el flujo SDD y los casos concretos donde una propuesta inicial de la IA fue corregida o rechazada tras revisión técnica.

## Caso 1: Cálculo de la ventana de 30 días en la fecha de corte
- **Propuesta inicial de la IA:** Filtrar los movimientos de venta usando `fechaMovimiento >= fechaCorte - 30 días` con marca de tiempo local del servidor.
- **Problema detectado:** Esa condición abarca **31 días** si ambos extremos se incluyen (o depende de la hora del servidor), lo que viola la regla del enunciado (*"en los 30 días que terminan en la fecha de corte (incluida)"*).
- **Corrección aplicada:** Se rechazó el filtro de 30 días hacia atrás y se especificó una ventana cerrada exacta en UTC: desde `(fechaCorte - 29 días) 00:00:00.000Z` hasta `fechaCorte 23:59:59.999Z`.

## Caso 2: Validación de stock sin bloqueo en ventas concurrentes
- **Propuesta inicial de la IA:** Implementar `POST /movimientos` consultando el inventario con `prisma.inventario.findUnique(...)`, validar `if (stock < cantidad)` en TypeScript y luego ejecutar `prisma.inventario.update(...)`.
- **Problema detectado:** Bajo concurrencia simultánea, dos peticiones leen el mismo stock positivo antes de que ninguna haga `update` (*race condition / lost update*), permitiendo que el stock quede negativo.
- **Corrección aplicada:** Se rechazó la lectura previa sin candado y se reemplazó por una transacción interactiva con bloqueo pesimista `SELECT ... FOR UPDATE` en PostgreSQL más una restricción `CHECK ("stock_actual" >= 0)` en la migración SQL.

## Caso 3: Precisión de punto flotante al redondear múltiplos de lote
- **Propuesta inicial de la IA:** Aplicar directamente `Math.ceil(cantidadBruta / loteCompra) * loteCompra` sobre operaciones aritméticas en JavaScript.
- **Problema detectado:** Ciertas divisiones por 30 en IEEE-754 generan residuos infinitesimales (por ejemplo, `24.000000000000004 / 24`), provocando que `Math.ceil` salte al siguiente lote completo erróneamente.
- **Corrección aplicada:** Se normalizó el cociente con tolerancia controlada antes de aplicar `Math.ceil` y se cubrió explícitamente con pruebas unitarias en el dominio.
