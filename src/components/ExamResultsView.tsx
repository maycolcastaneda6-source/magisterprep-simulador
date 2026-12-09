import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Cuadernillo, ExamAttempt, OptionKey } from '../types/exam';
import {
  calculateAreaBreakdown,
  formatDateTimeShort,
  formatHumanDuration,
} from '../utils/examCalculations';

interface ExamResultsViewProps {
  attempt: ExamAttempt;
  cuadernillo: Cuadernillo | null;
  onRetry: (cuadernillo: Cuadernillo) => void;
  onBackToCatalog: () => void;
}

type ReviewFilter = 'todas' | 'incorrectas' | 'omitidas' | 'marcadas' | 'correctas';

export function ExamResultsView({
  attempt,
  cuadernillo,
  onRetry,
  onBackToCatalog,
}: ExamResultsViewProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('todas');

  const areaBreakdown = useMemo(() => {
    if (!cuadernillo) return [];
    return calculateAreaBreakdown(cuadernillo, attempt.respuestasUsuario);
  }, [cuadernillo, attempt.respuestasUsuario]);

  const filteredQuestions = useMemo(() => {
    if (!cuadernillo) return [];
    return cuadernillo.preguntas.filter((q) => {
      const userAnswer = attempt.respuestasUsuario[q.id];
      const isMarked = attempt.marcadas.includes(q.id);
      if (reviewFilter === 'correctas') return userAnswer === q.respuestaCorrecta;
      if (reviewFilter === 'incorrectas')
        return Boolean(userAnswer) && userAnswer !== q.respuestaCorrecta;
      if (reviewFilter === 'omitidas') return !userAnswer;
      if (reviewFilter === 'marcadas') return isMarked;
      return true;
    });
  }, [cuadernillo, attempt.respuestasUsuario, attempt.marcadas, reviewFilter]);

  const passedThreshold = attempt.porcentajeAcierto >= 60;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Top Score Header Card */}
      <section className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{attempt.anio}</span>
            <span aria-hidden="true">·</span>
            <span>{attempt.bloque}</span>
            <span aria-hidden="true">·</span>
            <span>{attempt.modo === 'practica' ? 'Modo Práctica' : 'Modo Simulacro'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatDateTimeShort(attempt.completadoEnISO)}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {attempt.cuadernilloTitulo}
          </h1>

          <div className="flex flex-wrap items-baseline gap-4 pt-2">
            <span className="text-4xl font-bold text-slate-900 tabular-nums">
              {attempt.puntajeObtenido}{' '}
              <span className="text-lg font-medium text-slate-500">
                / {attempt.puntajeTotal} pts
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                passedThreshold ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {passedThreshold ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <MinusCircle className="w-4 h-4" />
              )}
              <span>{attempt.porcentajeAcierto}% de acierto</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al catálogo</span>
          </button>

          {cuadernillo && (
            <button
              type="button"
              onClick={() => onRetry(cuadernillo)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reintentar Examen</span>
            </button>
          )}
        </div>
      </section>

      {/* 4-Column Quantitative Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Correctas</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.correctas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-red-700 mb-1">
            <XCircle className="w-4 h-4" />
            <span>Incorrectas</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.incorrectas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-1">
            <MinusCircle className="w-4 h-4" />
            <span>Omitidas</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.omitidas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700 mb-1">
            <Clock className="w-4 h-4" />
            <span>Tiempo utilizado</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatHumanDuration(attempt.tiempoUtilizadoSegundos)}
          </p>
        </div>
      </section>

      {/* Breakdown by Area */}
      {areaBreakdown.length > 0 && (
        <section className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Desempeño por área temática</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifica en qué subáreas obtuviste mayor precisión y cuáles requieren repaso.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {areaBreakdown.map((item) => (
              <div key={item.area} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-900">{item.area}</span>
                  <span className="text-xs text-slate-600 tabular-nums">
                    {item.correctas}/{item.total} correctas ({item.porcentaje}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.porcentaje >= 70
                        ? 'bg-emerald-600'
                        : item.porcentaje >= 50
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${item.porcentaje}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Question-by-Question Review */}
      {cuadernillo ? (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-300/70 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Revisión pregunta por pregunta
              </h2>
              <p className="text-sm text-slate-700 mt-0.5">
                Compara tu respuesta con la alternativa correcta y estudia la retroalimentación pedagógica.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white/80 backdrop-blur-[8px] border border-slate-200/70 rounded-lg w-fit">
              {(
                [
                  { id: 'todas', label: `Todas (${cuadernillo.preguntas.length})` },
                  { id: 'incorrectas', label: `Incorrectas (${attempt.incorrectas})` },
                  { id: 'omitidas', label: `Omitidas (${attempt.omitidas})` },
                  { id: 'marcadas', label: `Marcadas (${attempt.marcadas.length})` },
                  { id: 'correctas', label: `Correctas (${attempt.correctas})` },
                ] as { id: ReviewFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    reviewFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-10 text-center text-sm text-slate-600">
              No hay preguntas en esta categoría para este intento.
            </div>
          ) : (
            <div className="space-y-5">
              {filteredQuestions.map((q) => {
                const userAnswer = attempt.respuestasUsuario[q.id] as OptionKey | undefined;
                const isCorrect = userAnswer === q.respuestaCorrecta;
                const isOmitted = !userAnswer;
                const isMarked = attempt.marcadas.includes(q.id);

                return (
                  <article
                    key={q.id}
                    className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 sm:p-7 space-y-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-bold text-slate-900 tabular-nums">
                          Pregunta {q.numero}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{q.area}</span>
                        {isMarked && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <Bookmark className="w-3.5 h-3.5" />
                              Marcada para revisar
                            </span>
                          </>
                        )}
                      </div>

                      {isOmitted ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                          <MinusCircle className="w-4 h-4" />
                          <span>Omitida</span>
                        </span>
                      ) : isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Correcta</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <XCircle className="w-4 h-4" />
                          <span>Incorrecta</span>
                        </span>
                      )}
                    </div>

                    <p className="text-base text-slate-900 leading-relaxed max-w-[75ch]">
                      {q.enunciado}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div
                        className={`p-4 rounded-xl border text-sm ${
                          isOmitted
                            ? 'border-slate-200 bg-slate-50'
                            : isCorrect
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-red-200 bg-red-50/50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-600 mb-1">Tu respuesta</p>
                        {userAnswer ? (
                          <p className="text-slate-900">
                            <span className="font-mono font-bold mr-1.5">{userAnswer}.</span>
                            {q.opciones[userAnswer]}
                          </p>
                        ) : (
                          <p className="text-slate-500 italic">No seleccionaste ninguna alternativa.</p>
                        )}
                      </div>

                      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 text-sm">
                        <p className="text-xs font-semibold text-emerald-800 mb-1">
                          Alternativa correcta
                        </p>
                        <p className="text-slate-900">
                          <span className="font-mono font-bold mr-1.5">
                            {q.respuestaCorrecta}.
                          </span>
                          {q.opciones[q.respuestaCorrecta]}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 leading-relaxed">
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        Retroalimentación pedagógica
                      </p>
                      <p>{q.retroalimentacion}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-8 text-sm text-slate-600">
          El cuadernillo original asociado a este intento ya no está cargado en el catálogo actual, por lo que no se puede mostrar el desglose de enunciados.
        </div>
      )}
    </div>
  );
}
