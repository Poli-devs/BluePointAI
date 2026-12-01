# Diseño en AWS (Arquitectura de Referencia)

## Diagrama de Arquitectura

```mermaid
flowchart LR
  Cliente["Clientes / ERP Distribuidoras"] --> ALB["Application Load Balancer (HTTPS)"]
  ALB --> Compute["EC2 Auto Scaling / ECS Fargate (API NestJS)"]
  Compute --> Proxy["Amazon RDS Proxy (Connection Pool)"]
  Proxy --> RDS["Amazon RDS PostgreSQL (Multi-AZ)"]
  Compute -.-> Secrets["AWS Secrets Manager (Credenciales BD)"]
  Compute -.-> Logs["Amazon CloudWatch (Logs y Métricas)"]
```

## 1. ¿Ejecutarías este servicio en Lambda o en EC2? ¿Por qué?
Ejecutaría la API en **EC2 con Auto Scaling Group** (o su evolución administrada en contenedores **ECS Fargate**) detrás de un Application Load Balancer, antes que en AWS Lambda.

- **Estabilidad de conexiones y bloqueos:** `POST /movimientos` usa transacciones ACID y bloqueo pesimista (`SELECT ... FOR UPDATE`) sobre PostgreSQL. Un entorno persistente mantiene pools de conexiones estables y predecibles; en Lambda, ráfagas concurrentes disparan múltiples invocaciones aisladas que saturan conexiones rápidamente.
- **Latencia predecible:** Evita *cold starts* de Node.js + NestJS + inicialización de Prisma Client en operaciones críticas de venta en tiempo real.
- **Costo bajo tráfico sostenido:** Las distribuidoras operan en jornadas continuas; EC2/Fargate resulta más predecible en costo que pagar por invocación y tiempo de espera de bloqueos en Lambda.

## 2. ¿Cómo gestionarías las conexiones a PostgreSQL y los secretos?
- **Conexiones a PostgreSQL:** Ubicaría **Amazon RDS Proxy** entre las instancias EC2 y **RDS PostgreSQL Multi-AZ**. El proxy multiplexa conexiones desde los procesos Node.js, protege al motor contra agotamiento de `max_connections` ante picos de escalado horizontal y reduce el impacto de *failovers* automáticos. Además, se acota `connection_limit` en el pool de Prisma por instancia.
- **Gestión de secretos:** Almacenaría `DATABASE_URL` y credenciales de base de datos en **AWS Secrets Manager** con rotación automática habilitada. Las instancias EC2 accederían mediante un **IAM Instance Profile** con privilegio mínimo (`secretsmanager:GetSecretValue`), inyectando los valores en memoria al iniciar el servicio sin guardar `.env` ni secretos en el repositorio o disco.

## 3. ¿Cuándo separarías el cálculo de reposición en otro microservicio, y cómo se comunicarían?
Mantenerlo en un **monolito modular** es la mejor opción inicial porque evita latencia de red, transacciones distribuidas y complejidad operativa innecesaria. Lo separaría únicamente si se cumple alguno de estos disparadores medibles:
1. **Aislamiento de carga:** El volumen de SKUs/almacenes crece al punto de que consultas analíticas de reposición degradan la latencia de `POST /movimientos` (carga OLTP vs OLAP).
2. **Evolución algorítmica:** El motor de reposición pasa de fórmulas deterministas a modelos estadísticos pesados o ML en otro runtime (ej. Python).
3. **Escalado o despliegue independiente:** Equipos distintos necesitan liberar reglas de compra sin riesgo sobre el registro transaccional de ventas.

**Comunicación al separar:**
- **Asíncrona por eventos (preferida):** La API de inventario publica eventos (`MovimientoRegistrado`) vía **Amazon EventBridge / SNS + SQS** hacia el servicio de reposición, que mantiene su propia proyección de demanda agregada (patrón CQRS).
- **Síncrona bajo demanda:** Para consultas interactivas en tiempo real cuando no baste una proyección eventual, comunicación interna mediante **gRPC** o REST privado sobre ALB interno.
