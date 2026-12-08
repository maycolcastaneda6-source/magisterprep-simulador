export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type ExamMode = 'simulacro' | 'practica';

export type ExamBlock =
  | 'Bloque Común'
  | 'Educación Primaria'
  | 'Innovación Pedagógica'
  | 'Educación para el Trabajo (EPT)';

export type ExamProcess = 'Nombramiento' | 'Contrato' | 'Nombramiento y Contrato';

export interface Question {
  id: string;
  numero: number;
  area: string;
  enunciado: string;
  opciones: Record<OptionKey, string>;
  respuestaCorrecta: OptionKey;
  retroalimentacion: string;
}

export interface Cuadernillo {
  id: string;
  titulo: string;
  descripcion: string;
  anio: number;
  proceso: ExamProcess;
  especialidad: string;
  nivel: string;
  bloque: ExamBlock;
  duracionMinutos: number;
  puntajeTotal: number;
  preguntas: Question[];
}

export interface ExamSessionState {
  cuadernilloId: string;
  modo: ExamMode;
  respuestasUsuario: Record<string, OptionKey>;
  marcadas: string[];
  preguntaActualIndex: number;
  tiempoRestanteSegundos: number;
  tiempoTotalSegundos: number;
  pausado: boolean;
  iniciadoEnISO: string;
}

export interface AreaBreakdown {
  area: string;
  total: number;
  correctas: number;
  incorrectas: number;
  omitidas: number;
  porcentaje: number;
}

export interface ExamAttempt {
  id: string;
  userId?: string;
  cuadernilloId: string;
  cuadernilloTitulo: string;
  anio: number;
  bloque: string;
  especialidad: string;
  modo: ExamMode;
  puntajeObtenido: number;
  puntajeTotal: number;
  totalPreguntas: number;
  correctas: number;
  incorrectas: number;
  omitidas: number;
  porcentajeAcierto: number;
  tiempoUtilizadoSegundos: number;
  duracionTotalSegundos: number;
  respuestasUsuario: Record<string, OptionKey>;
  marcadas: string[];
  completadoEnISO: string;
  origen?: 'cloud' | 'local';
}
