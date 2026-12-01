-- CreateEnum
CREATE TYPE "TipoMovimientoDb" AS ENUM ('INGRESO', 'VENTA');

-- CreateTable
CREATE TABLE "empresas" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "empresas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "almacenes" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "almacenes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventarios" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "almacen_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "stock_actual" INTEGER NOT NULL DEFAULT 0,
    "stock_en_transito" INTEGER NOT NULL DEFAULT 0,
    "plazo_entrega_dias" INTEGER NOT NULL,
    "stock_seguridad" INTEGER NOT NULL,
    "lote_compra" INTEGER NOT NULL,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventarios_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_inventarios_stock_actual_no_negativo" CHECK ("stock_actual" >= 0),
    CONSTRAINT "chk_inventarios_stock_transito_no_negativo" CHECK ("stock_en_transito" >= 0),
    CONSTRAINT "chk_inventarios_lote_positivo" CHECK ("lote_compra" >= 1)
);

-- CreateTable
CREATE TABLE "movimientos" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "almacen_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "tipo" "TipoMovimientoDb" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "stock_anterior" INTEGER NOT NULL,
    "stock_posterior" INTEGER NOT NULL,
    "fecha_movimiento" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_movimientos_cantidad_positiva" CHECK ("cantidad" >= 1)
);

-- CreateTable
CREATE TABLE "registros_idempotencia" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "clave" TEXT NOT NULL,
    "hash_peticion" TEXT NOT NULL,
    "codigo_estado" INTEGER NOT NULL,
    "respuesta_json" JSONB NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registros_idempotencia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "empresas_codigo_key" ON "empresas"("codigo");

-- CreateIndex
CREATE INDEX "almacenes_empresa_id_idx" ON "almacenes"("empresa_id");

-- CreateIndex
CREATE UNIQUE INDEX "almacenes_empresa_id_codigo_key" ON "almacenes"("empresa_id", "codigo");

-- CreateIndex
CREATE INDEX "productos_empresa_id_idx" ON "productos"("empresa_id");

-- CreateIndex
CREATE UNIQUE INDEX "productos_empresa_id_sku_key" ON "productos"("empresa_id", "sku");

-- CreateIndex
CREATE INDEX "inventarios_empresa_id_almacen_id_idx" ON "inventarios"("empresa_id", "almacen_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventarios_empresa_id_almacen_id_producto_id_key" ON "inventarios"("empresa_id", "almacen_id", "producto_id");

-- CreateIndex
CREATE INDEX "movimientos_empresa_id_almacen_id_producto_id_tipo_fecha_mo_idx" ON "movimientos"("empresa_id", "almacen_id", "producto_id", "tipo", "fecha_movimiento");

-- CreateIndex
CREATE UNIQUE INDEX "registros_idempotencia_empresa_id_clave_key" ON "registros_idempotencia"("empresa_id", "clave");

-- AddForeignKey
ALTER TABLE "almacenes" ADD CONSTRAINT "almacenes_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventarios" ADD CONSTRAINT "inventarios_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventarios" ADD CONSTRAINT "inventarios_almacen_id_fkey" FOREIGN KEY ("almacen_id") REFERENCES "almacenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventarios" ADD CONSTRAINT "inventarios_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_almacen_id_fkey" FOREIGN KEY ("almacen_id") REFERENCES "almacenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_idempotencia" ADD CONSTRAINT "registros_idempotencia_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
