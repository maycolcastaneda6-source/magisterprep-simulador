import type { Cuadernillo, OptionKey, Question } from '../types/exam';

import cuadernillo2024Comun from './cuadernillos/2024_bloque_comun.json';
import cuadernillo2024Primaria from './cuadernillos/2024_educacion_primaria.json';
import cuadernillo2023Innovacion from './cuadernillos/2023_innovacion_pedagogica.json';
import cuadernillo2023Ept from './cuadernillos/2023_ept.json';
import cuadernillo2022Comun from './cuadernillos/2022_bloque_comun.json';
import cuadernillo2021Primaria from './cuadernillos/2021_educacion_primaria.json';
import cuadernillo2019Innovacion from './cuadernillos/2019_innovacion_pedagogica.json';
import cuadernillo2019Ept from './cuadernillos/2019_ept.json';
import cuadernillo2018Comun from './cuadernillos/2018_bloque_comun.json';

export const BUILTIN_CUADERNILLOS: Cuadernillo[] = [
  cuadernillo2024Comun as Cuadernillo,
  cuadernillo2024Primaria as Cuadernillo,
  cuadernillo2023Innovacion as Cuadernillo,
  cuadernillo2023Ept as Cuadernillo,
  cuadernillo2022Comun as Cuadernillo,
  cuadernillo2021Primaria as Cuadernillo,
  cuadernillo2019Innovacion as Cuadernillo,
  cuadernillo2019Ept as Cuadernillo,
  cuadernillo2018Comun as Cuadernillo,
];

const VALID_OPTIONS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function validateCuadernilloJson(raw: unknown): {
  valid: boolean;
  data?: Cuadernillo;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'El archivo debe ser un objeto JSON válido.' };
  }

  const obj = raw as Record<string, unknown>;
  const requiredStrings = ['id', 'titulo', 'descripcion', 'especialidad', 'nivel', 'bloque', 'proceso'] as const;

  for (const field of requiredStrings) {
    if (typeof obj[field] !== 'string' || !(obj[field] as string).trim()) {
      return { valid: false, error: `Falta el campo de texto obligatorio "${field}".` };
    }
  }

  if (typeof obj.anio !== 'number' || obj.anio < 2000 || obj.anio > 2100) {
    return { valid: false, error: 'El campo "anio" debe ser un número válido (ej. 2024).' };
  }
  if (typeof obj.duracionMinutos !== 'number' || obj.duracionMinutos <= 0) {
    return { valid: false, error: 'El campo "duracionMinutos" debe ser un número mayor a 0.' };
  }
  if (typeof obj.puntajeTotal !== 'number' || obj.puntajeTotal <= 0) {
    return { valid: false, error: 'El campo "puntajeTotal" debe ser un número mayor a 0.' };
  }
  if (!Array.isArray(obj.preguntas) || obj.preguntas.length === 0) {
    return { valid: false, error: 'El campo "preguntas" debe ser un arreglo con al menos una pregunta.' };
  }

  const normalizedQuestions: Question[] = [];
  for (let i = 0; i < obj.preguntas.length; i++) {
    const q = obj.preguntas[i] as Record<string, unknown>;
    if (!q || typeof q !== 'object') {
      return { valid: false, error: `La pregunta en la posición ${i + 1} no es un objeto válido.` };
    }
    if (typeof q.id !== 'string' || !q.id.trim()) {
      return { valid: false, error: `La pregunta ${i + 1} requiere un "id" de texto.` };
    }
    if (typeof q.enunciado !== 'string' || !q.enunciado.trim()) {
      return { valid: false, error: `La pregunta ${i + 1} requiere un "enunciado".` };
    }
    if (typeof q.retroalimentacion !== 'string' || !q.retroalimentacion.trim()) {
      return { valid: false, error: `La pregunta ${i + 1} requiere "retroalimentacion".` };
    }
    const opts = q.opciones as Record<string, unknown> | undefined;
    if (!opts || typeof opts !== 'object') {
      return { valid: false, error: `La pregunta ${i + 1} requiere el objeto "opciones" (A, B, C, D).` };
    }
    for (const key of VALID_OPTIONS) {
      if (typeof opts[key] !== 'string' || !(opts[key] as string).trim()) {
        return { valid: false, error: `La pregunta ${i + 1} requiere la alternativa "${key}".` };
      }
    }
    if (!VALID_OPTIONS.includes(q.respuestaCorrecta as OptionKey)) {
      return { valid: false, error: `La pregunta ${i + 1} requiere "respuestaCorrecta" igual a A, B, C o D.` };
    }

    normalizedQuestions.push({
      id: q.id.trim(),
      numero: typeof q.numero === 'number' ? q.numero : i + 1,
      area: typeof q.area === 'string' && q.area.trim() ? q.area.trim() : 'General',
      enunciado: q.enunciado.trim(),
      opciones: {
        A: (opts.A as string).trim(),
        B: (opts.B as string).trim(),
        C: (opts.C as string).trim(),
        D: (opts.D as string).trim(),
      },
      respuestaCorrecta: q.respuestaCorrecta as OptionKey,
      retroalimentacion: q.retroalimentacion.trim(),
    });
  }

  return {
    valid: true,
    data: {
      id: (obj.id as string).trim(),
      titulo: (obj.titulo as string).trim(),
      descripcion: (obj.descripcion as string).trim(),
      anio: obj.anio as number,
      proceso: obj.proceso as Cuadernillo['proceso'],
      especialidad: (obj.especialidad as string).trim(),
      nivel: (obj.nivel as string).trim(),
      bloque: obj.bloque as Cuadernillo['bloque'],
      duracionMinutos: obj.duracionMinutos as number,
      puntajeTotal: obj.puntajeTotal as number,
      preguntas: normalizedQuestions,
    },
  };
}
