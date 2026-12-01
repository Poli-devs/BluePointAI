export interface EntradaCalculoReposicion {
  unidadesVendidas30Dias: number;
  stockActual: number;
  stockEnTransito: number;
  plazoEntregaDias: number;
  stockSeguridad: number;
  loteCompra: number;
  diasCobertura?: number;
}

export interface ResultadoCalculoReposicion {
  demandaDiaria: number;
  posicion: number;
  puntoReorden: number;
  requiereReposicion: boolean;
  cantidadBruta: number;
  cantidadSugerida: number;
  diasCobertura: number;
  motivo: string;
}

export interface VentanaFechasUtc {
  inicio: Date;
  fin: Date;
}
