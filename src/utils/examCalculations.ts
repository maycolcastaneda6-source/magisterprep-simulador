import type { AreaBreakdown, Cuadernillo, ExamAttempt, ExamSessionState } from '../types/exam';

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatHumanDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} s`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} s`;
}

export function formatDateTimeShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function calculateAttemptResult(
  cuadernillo: Cuadernillo,
  session: ExamSessionState
): ExamAttempt {
  let correctas = 0;
  let incorrectas = 0;
  let omitidas = 0;

  for (const pregunta of cuadernillo.preguntas) {
    const marcada = session.respuestasUsuario[pregunta.id];
    if (!marcada) {
      omitidas += 1;
    } else if (marcada === pregunta.respuestaCorrecta) {
      correctas += 1;
    } else {
      incorrectas += 1;
    }
  }

  const totalPreguntas = cuadernillo.preguntas.length;
  const puntosPorPregunta = cuadernillo.puntajeTotal / totalPreguntas;
  const puntajeObtenido = Math.round(correctas * puntosPorPregunta * 10) / 10;
  const porcentajeAcierto =
    totalPreguntas > 0 ? Math.round((correctas / totalPreguntas) * 1000) / 10 : 0;
  const tiempoUtilizadoSegundos = Math.max(
    0,
    session.tiempoTotalSegundos - session.tiempoRestanteSegundos
  );

  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cuadernilloId: cuadernillo.id,
    cuadernilloTitulo: cuadernillo.titulo,
    anio: cuadernillo.anio,
    bloque: cuadernillo.bloque,
    especialidad: cuadernillo.especialidad,
    modo: session.modo,
    puntajeObtenido,
    puntajeTotal: cuadernillo.puntajeTotal,
    totalPreguntas,
    correctas,
    incorrectas,
    omitidas,
    porcentajeAcierto,
    tiempoUtilizadoSegundos,
    duracionTotalSegundos: session.tiempoTotalSegundos,
    respuestasUsuario: { ...session.respuestasUsuario },
    marcadas: [...session.marcadas],
    completadoEnISO: new Date().toISOString(),
  };
}

export function calculateAreaBreakdown(
  cuadernillo: Cuadernillo,
  respuestasUsuario: Record<string, string>
): AreaBreakdown[] {
  const map = new Map<string, { total: number; correctas: number; incorrectas: number; omitidas: number }>();

  for (const q of cuadernillo.preguntas) {
    const current = map.get(q.area) || { total: 0, correctas: 0, incorrectas: 0, omitidas: 0 };
    current.total += 1;
    const resp = respuestasUsuario[q.id];
    if (!resp) {
      current.omitidas += 1;
    } else if (resp === q.respuestaCorrecta) {
      current.correctas += 1;
    } else {
      current.incorrectas += 1;
    }
    map.set(q.area, current);
  }

  return Array.from(map.entries()).map(([area, stats]) => ({
    area,
    total: stats.total,
    correctas: stats.correctas,
    incorrectas: stats.incorrectas,
    omitidas: stats.omitidas,
    porcentaje: stats.total > 0 ? Math.round((stats.correctas / stats.total) * 100) : 0,
  }));
}
