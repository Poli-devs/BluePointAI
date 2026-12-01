import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { PeticionConEmpresa } from '../guardias/empresa-requerida.guardia';

export const EmpresaActual = createParamDecorator(
  (_datos: unknown, contexto: ExecutionContext): string => {
    const peticion = contexto.switchToHttp().getRequest<PeticionConEmpresa>();
    return peticion.empresaId;
  },
);
