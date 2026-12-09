import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  History,
  Lightbulb,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Cuadernillo, ExamAttempt, OptionKey } from '../types/exam';
import { getBlockTheme } from '../utils/blockTheme';
import {
  calculateAreaBreakdown,
  formatDateTimeShort,
  formatHumanDuration,
} from '../utils/examCalculations';

interface ExamResultsViewProps {
  attempt: ExamAttempt;
  cuadernillo: Cuadernillo | null;
  onRetry: (cuadernillo: Cuadernillo) => void;
  onBackToHistory: () => void;
  onBackToCatalog: () => void;
}

type ReviewFilter = 'todas' | 'correctas' | 'incorrectas' | 'sin_responder' | 'marcadas';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function ExamResultsView({
  attempt,
  cuadernillo,
  onRetry,
  onBackToHistory,
  onBackToCatalog,
}: ExamResultsViewProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('todas');

  const blockTheme = getBlockTheme(attempt.bloque);
  const BlockIcon = blockTheme.Icon;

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
      if (reviewFilter === 'sin_responder') return !userAnswer;
      if (reviewFilter === 'marcadas') return isMarked;
      return true;
    });
  }, [cuadernillo, attempt.respuestasUsuario, attempt.marcadas, reviewFilter]);

  const passedThreshold = attempt.porcentajeAcierto >= 60;

  const filterTabs: { id: ReviewFilter; label: string }[] = [
    { id: 'todas', label: `Todas (${cuadernillo ? cuadernillo.preguntas.length : attempt.totalPreguntas})` },
    { id: 'correctas', label: `Correctas (${attempt.correctas})` },
    { id: 'incorrectas', label: `Incorrectas (${attempt.incorrectas})` },
    { id: 'sin_responder', label: `Sin responder (${attempt.omitidas})` },
    ...(attempt.marcadas.length > 0
      ? [{ id: 'marcadas' as const, label: `Marcadas (${attempt.marcadas.length})` }]
      : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Top Result Summary Header Card */}
      <section className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
        <div
          className={`bg-gradient-to-r ${blockTheme.gradient} px-6 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-white`}
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <BlockIcon className="w-4 h-4 shrink-0" />
            <span>{attempt.bloque}</span>
            <span className="opacity-60" aria-hidden="true">·</span>
            <span className="tabular-nums">{attempt.anio}</span>
            {cuadernillo?.proceso && (
              <>
                <span className="opacity-60" aria-hidden="true">·</span>
                <span>{cuadernillo.proceso}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-white/90 tabular-nums">
            <span>{attempt.modo === 'practica' ? 'Modo Práctica' : 'Modo Simulacro'}</span>
            <span className="opacity-60" aria-hidden="true">·</span>
            <span>{formatDateTimeShort(attempt.completadoEnISO)}</span>
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
              {attempt.cuadernilloTitulo}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              <span className="text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
                {attempt.puntajeObtenido}{' '}
                <span className="text-lg font-medium text-slate-500">
                  / {attempt.puntajeTotal} pts
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border tabular-nums ${
                  passedThreshold
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {passedThreshold ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <MinusCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{attempt.porcentajeAcierto}% de acierto</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{attempt.correctas} aciertos</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{attempt.incorrectas} errores</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{attempt.omitidas} sin responder</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatHumanDuration(attempt.tiempoUtilizadoSegundos)}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToHistory}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <History className="w-4 h-4 shrink-0" />
              <span>Volver a Mi Historial</span>
            </button>

            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Volver al Catálogo</span>
            </button>

            {cuadernillo && (
              <button
                type="button"
                onClick={() => onRetry(cuadernillo)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Volver a intentar</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Quantitative Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Correctas</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.correctas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-700 mb-1">
            <XCircle className="w-4 h-4" />
            <span>Incorrectas</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.incorrectas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 mb-1">
            <MinusCircle className="w-4 h-4" />
            <span>Sin responder</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {attempt.omitidas}{' '}
            <span className="text-sm font-normal text-slate-500">de {attempt.totalPreguntas}</span>
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1">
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
        <section className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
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
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-300/70 pb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Revisión pregunta por pregunta
              </h2>
              <p className="text-sm text-slate-700 mt-0.5">
                Analiza cada caso, contrasta tus alternativas marcadas y estudia el sustento pedagógico.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filtrar preguntas por resultado"
              className="flex flex-wrap items-center gap-1 p-1 bg-white/85 backdrop-blur-[8px] border border-slate-200/80 rounded-xl w-fit shadow-xs"
            >
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={reviewFilter === tab.id}
                  onClick={() => setReviewFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    reviewFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-10 text-center space-y-3 shadow-xs">
              <p className="text-sm font-medium text-slate-700">
                No hay preguntas en esta categoría para este intento.
              </p>
              {reviewFilter !== 'todas' && (
                <button
                  type="button"
                  onClick={() => setReviewFilter('todas')}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Ver todas las preguntas
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {filteredQuestions.map((q) => {
                const userAnswer = attempt.respuestasUsuario[q.id] as OptionKey | undefined;
                const isCorrect = userAnswer === q.respuestaCorrecta;
                const isOmitted = !userAnswer;
                const isMarked = attempt.marcadas.includes(q.id);

                return (
                  <article
                    key={q.id}
                    className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm"
                  >
                    {/* Question Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold tabular-nums">
                          Pregunta {q.numero}
                        </span>
                        <span className="font-medium text-slate-700">{q.area}</span>
                        {isMarked && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                            <Bookmark className="w-3 h-3" />
                            <span>Marcada para revisar</span>
                          </span>
                        )}
                      </div>

                      {isOmitted ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/90 whitespace-nowrap">
                          <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Sin responder</span>
                        </span>
                      ) : isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/90 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Respuesta correcta</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200/90 whitespace-nowrap">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Respuesta incorrecta</span>
                        </span>
                      )}
                    </div>

                    {/* Case / Stem */}
                    <p className="text-[15px] sm:text-base text-slate-900 leading-relaxed max-w-[75ch] font-medium">
                      {q.enunciado}
                    </p>

                    {/* Notice if question was left unanswered */}
                    {isOmitted && (
                      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50/85 border border-amber-200/90 text-xs sm:text-sm text-amber-900">
                        <MinusCircle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Pregunta sin marcar: no seleccionaste ninguna alternativa en este reactivo. La respuesta correcta se resalta en verde.
                        </span>
                      </div>
                    )}

                    {/* All 4 Options with Clear Visual Indicators */}
                    <div className="space-y-2.5">
                      {OPTION_KEYS.map((optKey) => {
                        const isOptionCorrect = optKey === q.respuestaCorrecta;
                        const isOptionChosen = optKey === userAnswer;
                        const isWrongChoice = isOptionChosen && !isOptionCorrect;

                        let containerClass =
                          'border-slate-200/90 bg-slate-50/50 text-slate-700';
                        let keyBadgeClass =
                          'bg-white border border-slate-200 text-slate-700';

                        if (isOptionCorrect) {
                          containerClass =
                            'border-emerald-300 bg-emerald-50/80 text-slate-900';
                          keyBadgeClass =
                            'bg-emerald-600 border border-emerald-600 text-white';
                        } else if (isWrongChoice) {
                          containerClass =
                            'border-red-300 bg-red-50/80 text-slate-900';
                          keyBadgeClass =
                            'bg-red-600 border border-red-600 text-white';
                        }

                        return (
                          <div
                            key={optKey}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3.5 rounded-xl border transition-colors ${containerClass}`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${keyBadgeClass}`}
                              >
                                {optKey}
                              </span>
                              <p className="text-sm sm:text-[15px] leading-relaxed">
                                {q.opciones[optKey]}
                              </p>
                            </div>

                            {(isOptionCorrect || isWrongChoice) && (
                              <div className="flex items-center gap-1.5 shrink-0 pl-10 sm:pl-3">
                                {isOptionCorrect && isOptionChosen ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Tu respuesta · Correcta</span>
                                  </span>
                                ) : isOptionCorrect ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Alternativa correcta</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-800 whitespace-nowrap">
                                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>Tu respuesta</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Pedagogical Feedback Block with Lateral Indigo Accent Border */}
                    <div className="p-5 rounded-xl border border-indigo-200/80 border-l-4 border-l-indigo-600 bg-indigo-50/55 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                        <Lightbulb className="w-4 h-4 text-indigo-700 shrink-0" />
                        <span>Retroalimentación pedagógica</span>
                      </div>
                      <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed max-w-[75ch]">
                        {q.retroalimentacion}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-8 text-sm text-slate-600 shadow-xs">
          El cuadernillo original asociado a este intento ya no está cargado en el catálogo actual, por lo que no se puede mostrar el desglose de enunciados.
        </div>
      )}
    </div>
  );
}
