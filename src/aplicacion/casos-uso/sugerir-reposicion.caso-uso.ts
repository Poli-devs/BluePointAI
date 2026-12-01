import { ErrorRecursoNoEncontrado } from '../../dominio/inventario/inventario.errores';
import {
  calcularSugerenciaReposicion,
  calcularVentana30Dias,
  DIAS_COBERTURA_POR_DEFECTO,
} from '../../dominio/reposicion/calculadora-reposicion';
import { IReposicionRepositorio } from '../puertos/reposicion.repositorio';

export interface ComandoSugerirReposicion {
  empresaId: string;
  almacenId: string;
  fechaCorte: string;
  diasCobertura?: number;
}

export interface SugerenciaProducto {
  productoId: string;
  sku: string;
  nombre: string;
  cantidadSugerida: number;
  cantidadBruta: number;
  motivo: string;
  detalleCalculo: {
    unidadesVendidas30Dias: number;
    demandaDiaria: number;
    stockActual: number;
    stockEnTransito: number;
    posicion: number;
    plazoEntregaDias: number;
    stockSeguridad: number;
    diasCobertura: number;
    puntoReorden: number;
    loteCompra: number;
  };
}

export interface RespuestaSugerenciasReposicion {
  empresaId: string;
  almacenId: string;
  fechaCorte: string;
  ventanaDemanda: {
    desde: string;
    hasta: string;
  };
  diasCobertura: number;
  totalProductosEvaluados: number;
  totalSugerencias: number;
  sugerencias: SugerenciaProducto[];
}

export class SugerirReposicionCasoUso {
  constructor(
    private readonly reposicionRepositorio: IReposicionRepositorio,
    private readonly diasCoberturaPorDefecto: number = DIAS_COBERTURA_POR_DEFECTO,
  ) {}

  async ejecutar(comando: ComandoSugerirReposicion): Promise<RespuestaSugerenciasReposicion> {
    const ventana = calcularVentana30Dias(comando.fechaCorte);
    const existeAlmacen = await this.reposicionRepositorio.existeAlmacenEnEmpresa(
      comando.empresaId,
      comando.almacenId,
    );

    if (!existeAlmacen) {
      throw new ErrorRecursoNoEncontrado('Almacén');
    }

    const diasCobertura = comando.diasCobertura ?? this.diasCoberturaPorDefecto;
    const productos = await this.reposicionRepositorio.obtenerDatosReposicionPorAlmacen({
      empresaId: comando.empresaId,
      almacenId: comando.almacenId,
      inicioVentana: ventana.inicio,
      finVentana: ventana.fin,
    });

    const sugerencias: SugerenciaProducto[] = [];

    for (const producto of productos) {
      const calculo = calcularSugerenciaReposicion({
        unidadesVendidas30Dias: producto.unidadesVendidas30Dias,
        stockActual: producto.stockActual,
        stockEnTransito: producto.stockEnTransito,
        plazoEntregaDias: producto.plazoEntregaDias,
        stockSeguridad: producto.stockSeguridad,
        loteCompra: producto.loteCompra,
        diasCobertura,
      });

      if (calculo.requiereReposicion && calculo.cantidadSugerida > 0) {
        sugerencias.push({
          productoId: producto.productoId,
          sku: producto.productoSku,
          nombre: producto.productoNombre,
          cantidadSugerida: calculo.cantidadSugerida,
          cantidadBruta: calculo.cantidadBruta,
          motivo: calculo.motivo,
          detalleCalculo: {
            unidadesVendidas30Dias: producto.unidadesVendidas30Dias,
            demandaDiaria: calculo.demandaDiaria,
            stockActual: producto.stockActual,
            stockEnTransito: producto.stockEnTransito,
            posicion: calculo.posicion,
            plazoEntregaDias: producto.plazoEntregaDias,
            stockSeguridad: producto.stockSeguridad,
            diasCobertura: calculo.diasCobertura,
            puntoReorden: calculo.puntoReorden,
            loteCompra: producto.loteCompra,
          },
        });
      }
    }

    return {
      empresaId: comando.empresaId,
      almacenId: comando.almacenId,
      fechaCorte: comando.fechaCorte,
      ventanaDemanda: {
        desde: ventana.inicio.toISOString(),
        hasta: ventana.fin.toISOString(),
      },
      diasCobertura,
      totalProductosEvaluados: productos.length,
      totalSugerencias: sugerencias.length,
      sugerencias,
    };
  }
}
