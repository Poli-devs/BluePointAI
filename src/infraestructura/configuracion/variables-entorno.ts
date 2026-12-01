import 'dotenv/config';

export interface VariablesEntorno {
  puerto: number;
  databaseUrl: string;
  diasCoberturaDefecto: number;
}

export function obtenerVariablesEntorno(): VariablesEntorno {
  const puerto = Number(process.env.PUERTO ?? 3000);
  const databaseUrl = process.env.DATABASE_URL ?? '';
  const diasCoberturaDefecto = Number(process.env.DIAS_COBERTURA_DEFECTO ?? 14);

  if (!databaseUrl) {
    throw new Error('La variable de entorno DATABASE_URL es obligatoria.');
  }

  if (!Number.isInteger(puerto) || puerto <= 0) {
    throw new Error('La variable de entorno PUERTO debe ser un entero positivo.');
  }

  if (!Number.isInteger(diasCoberturaDefecto) || diasCoberturaDefecto <= 0) {
    throw new Error('La variable de entorno DIAS_COBERTURA_DEFECTO debe ser un entero positivo.');
  }

  return { puerto, databaseUrl, diasCoberturaDefecto };
}
