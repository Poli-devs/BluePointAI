# Diseño en AWS (Arquitectura de Referencia)

## Diagrama de Arquitectura

```mermaid
flowchart LR
  Cliente["Clientes / ERP Distribuidoras"] --> ALB["Application Load Balancer (HTTPS)"]
  ALB --> Compute["EC2 Auto Scaling / ECS Fargate (API NestJS)"]
  Compute --> Proxy["Amazon RDS Proxy (Connection Pool)"]
  Proxy --> RDS["Amazon RDS PostgreSQL (Multi-AZ)"]
  Compute -.->|Lee credenciales| Secrets["AWS Secrets Manager (Rotación BD)"]
  Compute -.->|Envía logs y métricas| Logs["Amazon CloudWatch"]
```

## 1. ¿Ejecutarías este servicio en Lambda o en EC2? ¿Por qué?
Ejecutaría la API en **EC2 con Auto Scaling Group** (o **ECS Fargate**) detrás de un ALB, antes que en **AWS Lambda**:

- **Transacciones con bloqueo pesimista (`SELECT ... FOR UPDATE`):** El servicio mantiene transacciones ACID activas esperando liberación de fila bajo concurrencia. En EC2/Fargate el pool de conexiones de Prisma es estable y predecible; en Lambda, los picos disparan decenas de instancias efímeras que agotan conexiones en PostgreSQL y obligan a pagar tiempo de cómputo ocioso mientras esperan locks.
- **Latencia sin *cold starts*:** Evita penalizaciones de arranque en frío de Node.js + NestJS + inicialización del cliente Prisma en ventas en tiempo real.
- **Economía bajo tráfico continuo:** Las distribuidoras operan en horarios comerciales sostenidos, donde instancias dimensionadas con autoescalado son más predecibles en costo que Lambda por invocación. *(Lambda sí tendría sentido para jobs nocturnos o webhooks esporádicos).*

## 2. ¿Cómo gestionarías las conexiones a PostgreSQL y los secretos?
- **Conexiones (Amazon RDS Proxy):** Ubicaría **RDS Proxy** delante de **RDS PostgreSQL Multi-AZ** para multiplexar conexiones de los contenedores/instancias, proteger `max_connections` al escalar horizontalmente y absorber *failovers* con menor caída. Al usar `pg_advisory_xact_lock` (nivel transacción y no sesión), el proxy no sufre *pinning* innecesario de conexiones. Además, se limita `connection_limit` en Prisma por instancia.
- **Secretos (AWS Secrets Manager):** Las credenciales y `DATABASE_URL` residirían en **Secrets Manager** con rotación automática habilitada. Las instancias acceden mediante un **IAM Role / Instance Profile** de privilegio mínimo (`secretsmanager:GetSecretValue`), cargándolos en memoria al arrancar sin almacenarlos en disco ni en Git.

## 3. ¿Cuándo separarías el cálculo de reposición en otro microservicio, y cómo se comunicarían?
Mantener un **monolito modular** es superior al inicio: evita latencia de red, consistencia eventual innecesaria y complejidad operativa. Lo separaría solo ante disparadores medibles:
1. **Contención OLTP vs OLAP:** Cuando consultas masivas de reposición degraden el p95 de `POST /movimientos` o bloqueen IOPS de lectura/escritura.
2. **Cambio de stack algorítmico:** Si el cálculo evoluciona de reglas deterministas a modelos de *forecasting* / ML en Python.
3. **Ciclos de despliegue independientes:** Equipos separados iterando reglas de compra sin tocar el núcleo transaccional.

**Comunicación al separar:**
- **Asíncrona por eventos (preferida):** El servicio de inventario publica `MovimientoRegistrado` en **Amazon EventBridge / SNS + SQS**; el servicio de reposición actualiza su propia proyección agregada (patrón CQRS) y recalcula sin impactar ventas.
- **Síncrona bajo demanda:** **gRPC** o REST privado sobre ALB interno únicamente si se exige cálculo inmediato en línea.
