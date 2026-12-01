import { BadRequestException, CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Request } from 'express';

export interface PeticionConEmpresa extends Request {
  empresaId: string;
}

@Injectable()
export class EmpresaRequeridaGuardia implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const peticion = context.switchToHttp().getRequest<PeticionConEmpresa>();
    const cabecera = peticion.headers['x-empresa-id'];
    const empresaId = Array.isArray(cabecera) ? cabecera[0] : cabecera;

    if (!empresaId || typeof empresaId !== 'string' || empresaId.trim() === '') {
      throw new BadRequestException({
        codigoError: 'EMPRESA_HEADER_REQUERIDO',
        mensaje: 'La cabecera X-Empresa-Id es obligatoria.',
      });
    }

    const valorLimpio = empresaId.trim();
    if (!isUUID(valorLimpio)) {
      throw new BadRequestException({
        codigoError: 'EMPRESA_HEADER_INVALIDO',
        mensaje: 'La cabecera X-Empresa-Id debe ser un UUID válido.',
      });
    }

    peticion.empresaId = valorLimpio;
    return true;
  }
}
