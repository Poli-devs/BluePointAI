import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ErrorConflictoIdempotencia,
  ErrorDominio,
  ErrorParametroInvalido,
  ErrorRecursoNoEncontrado,
  ErrorStockInsuficiente,
} from '../../../dominio/inventario/inventario.errores';

interface RespuestaErrorUniforme {
  codigoEstado: number;
  codigoError: string;
  mensaje: string;
  detalles?: string[];
  ruta: string;
  marcaTiempo: string;
}

@Catch()
export class ExcepcionesHttpFiltro implements ExceptionFilter {
  private readonly logger = new Logger(ExcepcionesHttpFiltro.name);

  catch(excepcion: unknown, host: ArgumentsHost): void {
    const contexto = host.switchToHttp();
    const respuesta = contexto.getResponse<Response>();
    const peticion = contexto.getRequest<Request>();

    const cuerpo = this.construirRespuesta(excepcion, peticion.url);
    respuesta.status(cuerpo.codigoEstado).json(cuerpo);
  }

  private construirRespuesta(excepcion: unknown, ruta: string): RespuestaErrorUniforme {
    const marcaTiempo = new Date().toISOString();

    if (excepcion instanceof ErrorDominio) {
      return {
        codigoEstado: this.mapearEstadoDominio(excepcion),
        codigoError: excepcion.codigo,
        mensaje: excepcion.message,
        ruta,
        marcaTiempo,
      };
    }

    if (excepcion instanceof HttpException) {
      const codigoEstado = excepcion.getStatus();
      const respuestaHttp = excepcion.getResponse();

      if (typeof respuestaHttp === 'object' && respuestaHttp !== null) {
        const objeto = respuestaHttp as Record<string, unknown>;
        const mensajeRaw = objeto.message ?? objeto.mensaje ?? excepcion.message;
        const detalles = Array.isArray(mensajeRaw)
          ? mensajeRaw.map((item) => String(item))
          : undefined;

        return {
          codigoEstado,
          codigoError:
            typeof objeto.codigoError === 'string'
              ? objeto.codigoError
              : this.codigoPorEstadoHttp(codigoEstado),
          mensaje: detalles
            ? 'Error de validación en los parámetros de entrada.'
            : String(mensajeRaw),
          ...(detalles ? { detalles } : {}),
          ruta,
          marcaTiempo,
        };
      }

      return {
        codigoEstado,
        codigoError: this.codigoPorEstadoHttp(codigoEstado),
        mensaje: String(respuestaHttp),
        ruta,
        marcaTiempo,
      };
    }

    this.logger.error(
      'Error inesperado no controlado',
      excepcion instanceof Error ? excepcion.stack : '',
    );
    return {
      codigoEstado: HttpStatus.INTERNAL_SERVER_ERROR,
      codigoError: 'ERROR_INTERNO',
      mensaje: 'Error interno inesperado del servidor.',
      ruta,
      marcaTiempo,
    };
  }

  private mapearEstadoDominio(error: ErrorDominio): number {
    if (error instanceof ErrorParametroInvalido) {
      return HttpStatus.BAD_REQUEST;
    }
    if (error instanceof ErrorRecursoNoEncontrado) {
      return HttpStatus.NOT_FOUND;
    }
    if (error instanceof ErrorStockInsuficiente) {
      return HttpStatus.CONFLICT;
    }
    if (error instanceof ErrorConflictoIdempotencia) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }
    return HttpStatus.BAD_REQUEST;
  }

  private codigoPorEstadoHttp(estado: number): string {
    const mapa: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: 'SOLICITUD_INVALIDA',
      [HttpStatus.NOT_FOUND]: 'RECURSO_NO_ENCONTRADO',
      [HttpStatus.CONFLICT]: 'CONFLICTO',
      [HttpStatus.UNPROCESSABLE_ENTITY]: 'ENTIDAD_NO_PROCESABLE',
    };
    return mapa[estado] ?? 'ERROR_HTTP';
  }
}
