import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  Pause,
  Play,
  Send,
  XCircle,
} from 'lucide-react';
import type { Cuadernillo, ExamMode, ExamSessionState, OptionKey } from '../types/exam';
import { formatDurationClock } from '../utils/examCalculations';

interface ExamSimulatorProps {
  cuadernillo: Cuadernillo;
  mode: ExamMode;
  onFinish: (finalSession: ExamSessionState) => void;
  onExit: () => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function ExamSimulator({ cuadernillo, mode, onFinish, onExit }: ExamSimulatorProps) {
  const totalSeconds = cuadernillo.duracionMinutos * 60;

  const [session, setSession] = useState<ExamSessionState>(() => ({
    cuadernilloId: cuadernillo.id,
    modo: mode,
    respuestasUsuario: {},
    marcadas: [],
    preguntaActualIndex: 0,
    tiempoRestanteSegundos: totalSeconds,
    tiempoTotalSegundos: totalSeconds,
    pausado: false,
    iniciadoEnISO: new Date().toISOString(),
  }));

  const [showConfirmFinish, setShowConfirmFinish] = useState(false);
  const [showMobileNavigator, setShowMobileNavigator] = useState(false);

  // Countdown timer effect
  useEffect(() => {
    if (session.pausado || showConfirmFinish) return;

    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (prev.tiempoRestanteSegundos <= 1) {
          window.clearInterval(timer);
          return { ...prev, tiempoRestanteSegundos: 0 };
        }
        return { ...prev, tiempoRestanteSegundos: prev.tiempoRestanteSegundos - 1 };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [session.pausado, showConfirmFinish]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (session.tiempoRestanteSegundos === 0) {
      onFinish(session);
    }
  }, [session, onFinish]);

  const currentQuestion = cuadernillo.preguntas[session.preguntaActualIndex];
  const answeredCount = Object.keys(session.respuestasUsuario).length;
  const totalQuestions = cuadernillo.preguntas.length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);
  const isLowTime = session.tiempoRestanteSegundos <= 300;

  const currentAnswer = session.respuestasUsuario[currentQuestion.id];
  const isMarked = session.marcadas.includes(currentQuestion.id);
  const isPracticeAnswered = mode === 'practica' && Boolean(currentAnswer);

  const handleSelectOption = (opt: OptionKey) => {
    if (session.pausado) return;
    setSession((prev) => ({
      ...prev,
      respuestasUsuario: {
        ...prev.respuestasUsuario,
        [currentQuestion.id]: opt,
      },
    }));
  };

  const handleClearSelection = () => {
    if (session.pausado) return;
    setSession((prev) => {
      const nextAnswers = { ...prev.respuestasUsuario };
      delete nextAnswers[currentQuestion.id];
      return {
        ...prev,
        respuestasUsuario: nextAnswers,
      };
    });
  };

  const handleToggleMark = () => {
    setSession((prev) => {
      const exists = prev.marcadas.includes(currentQuestion.id);
      return {
        ...prev,
        marcadas: exists
          ? prev.marcadas.filter((id) => id !== currentQuestion.id)
          : [...prev.marcadas, currentQuestion.id],
      };
    });
  };

  const handleGoToQuestion = (index: number) => {
    setSession((prev) => ({
      ...prev,
      preguntaActualIndex: Math.max(0, Math.min(totalQuestions - 1, index)),
    }));
    setShowMobileNavigator(false);
  };

  const handleTogglePause = () => {
    setSession((prev) => ({ ...prev, pausado: !prev.pausado }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Fixed Top Exam Control Bar (compact for mobile <=15% height) */}
      <header className="sticky top-0 z-40 bg-white/[0.94] backdrop-blur-[8px] border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowConfirmFinish(true)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Salir
            </button>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate max-w-[170px] sm:max-w-xs md:max-w-md">
                {cuadernillo.titulo}
              </p>
              <p className="text-xs text-slate-500 hidden sm:block">
                {mode === 'practica' ? 'Modo Práctica' : 'Modo Simulacro'} · Pregunta {session.preguntaActualIndex + 1} de {totalQuestions}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Progress pill-free counter */}
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 tabular-nums mr-2">
              <span>Respondidas: {answeredCount}/{totalQuestions}</span>
              <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Countdown Timer */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                isLowTime
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
              aria-live="polite"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{formatDurationClock(session.tiempoRestanteSegundos)}</span>
            </div>

            <button
              type="button"
              onClick={handleTogglePause}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              {session.pausado ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reanudar</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pausar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowConfirmFinish(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Finalizar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Exam Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Stage: Question Card */}
          <div className="flex-1 w-full">
            {session.pausado ? (
              <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-10 sm:p-14 text-center shadow-xs">
                <Pause className="w-10 h-10 text-slate-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                  Examen en pausa
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                  El cronómetro se ha detenido y el enunciado permanece oculto para conservar la integridad de tu práctica.
                </p>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>Reanudar examen</span>
                </button>
              </div>
            ) : (
              <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
                {/* Question Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      Pregunta {currentQuestion.numero} de {totalQuestions}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.area}</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleMark}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      isMarked
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isMarked ? 'Marcada para revisar' : 'Marcar para revisar'}</span>
                  </button>
                </div>

                {/* Enunciado */}
                <div className="text-base sm:text-[17px] text-slate-900 leading-[1.65] max-w-[72ch]">
                  {currentQuestion.enunciado}
                </div>

                {/* Options A-D */}
                <div className="space-y-3 pt-2" role="radiogroup" aria-label="Alternativas">
                  {OPTION_KEYS.map((key) => {
                    const isSelected = currentAnswer === key;
                    const isCorrectOption = currentQuestion.respuestaCorrecta === key;

                    let cardStyle =
                      'border-slate-200 bg-white hover:border-slate-300 text-slate-900';
                    let letterStyle = 'bg-slate-100 text-slate-700 border-slate-200';
                    let statusIndicator: React.ReactNode = null;

                    if (isPracticeAnswered) {
                      if (isCorrectOption) {
                        cardStyle = 'border-emerald-300 bg-emerald-50/70 text-slate-900';
                        letterStyle = 'bg-emerald-700 text-white border-emerald-700';
                        statusIndicator = (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Correcta</span>
                          </span>
                        );
                      } else if (isSelected && !isCorrectOption) {
                        cardStyle = 'border-red-300 bg-red-50/70 text-slate-900';
                        letterStyle = 'bg-red-700 text-white border-red-700';
                        statusIndicator = (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-800 shrink-0">
                            <XCircle className="w-4 h-4" />
                            <span>Incorrecta</span>
                          </span>
                        );
                      }
                    } else if (isSelected) {
                      cardStyle = 'border-blue-700 bg-blue-50/60 text-slate-900';
                      letterStyle = 'bg-blue-700 text-white border-blue-700';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectOption(key)}
                        role="radio"
                        aria-checked={isSelected}
                        className={`w-full text-left flex items-start gap-4 p-4 rounded-xl border transition-colors min-h-[52px] focus-visible:outline-2 focus-visible:outline-blue-600 ${cardStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-md border text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono ${letterStyle}`}
                        >
                          {key}
                        </span>
                        <span className="flex-1 text-sm sm:text-[15px] leading-relaxed">
                          {currentQuestion.opciones[key]}
                        </span>
                        {statusIndicator}
                      </button>
                    );
                  })}
                </div>

                {/* Immediate Pedagogical Feedback in Practice Mode */}
                {isPracticeAnswered && (
                  <div
                    className={`rounded-xl border p-5 space-y-2 ${
                      currentAnswer === currentQuestion.respuestaCorrecta
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      {currentAnswer === currentQuestion.respuestaCorrecta ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span className="text-emerald-800">
                            Respuesta correcta ({currentQuestion.respuestaCorrecta})
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                          <span className="text-red-800">
                            Marcaste {currentAnswer} · La respuesta correcta es {currentQuestion.respuestaCorrecta}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {currentQuestion.retroalimentacion}
                    </p>
                  </div>
                )}

                {/* Bottom Question Controls */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGoToQuestion(session.preguntaActualIndex - 1)}
                      disabled={session.preguntaActualIndex === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Anterior</span>
                    </button>

                    {currentAnswer && (
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Eraser className="w-4 h-4" />
                        <span>Limpiar selección</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMobileNavigator((v) => !v)}
                      className="lg:hidden px-3.5 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                    >
                      Preguntas ({answeredCount}/{totalQuestions})
                    </button>

                    {session.preguntaActualIndex < totalQuestions - 1 ? (
                      <button
                        type="button"
                        onClick={() => handleGoToQuestion(session.preguntaActualIndex + 1)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>Siguiente</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowConfirmFinish(true)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Send className="w-4 h-4" />
                        <span>Finalizar examen</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Question Navigator */}
          <aside
            className={`lg:w-80 w-full shrink-0 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 lg:sticky lg:top-24 shadow-xs ${
              showMobileNavigator ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900">
                Navegador de preguntas
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {answeredCount}/{totalQuestions} resp.
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 mb-6">
              {cuadernillo.preguntas.map((q, index) => {
                const isCurrent = index === session.preguntaActualIndex;
                const answer = session.respuestasUsuario[q.id];
                const flagged = session.marcadas.includes(q.id);

                let btnClass =
                  'bg-white border-slate-200 text-slate-700 hover:border-slate-400';

                if (mode === 'practica' && answer) {
                  if (answer === q.respuestaCorrecta) {
                    btnClass = 'bg-emerald-600 border-emerald-600 text-white';
                  } else {
                    btnClass = 'bg-red-600 border-red-600 text-white';
                  }
                } else if (answer) {
                  btnClass = 'bg-blue-700 border-blue-700 text-white';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleGoToQuestion(index)}
                    aria-label={`Ir a pregunta ${q.numero}${answer ? ', respondida' : ''}${
                      flagged ? ', marcada para revisar' : ''
                    }`}
                    className={`relative h-11 rounded-lg border text-sm font-semibold font-mono tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${btnClass} ${
                      isCurrent ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                    }`}
                  >
                    {q.numero}
                    {flagged && (
                      <Flag
                        className="w-3 h-3 text-amber-500 fill-amber-400 absolute top-1 right-1"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explicit Legend */}
            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded border-2 border-slate-900 inline-block" />
                  Actual
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white inline-block" />
                  Sin responder
                </span>
              </div>
              <div className="flex items-center justify-between">
                {mode === 'practica' ? (
                  <>
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded bg-emerald-600 inline-block" />
                      Correcta
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded bg-red-600 inline-block" />
                      Incorrecta
                    </span>
                  </>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded bg-blue-700 inline-block" />
                    Respondida
                  </span>
                )}
                <span className="flex items-center gap-2">
                  <Flag className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                  Marcada ({session.marcadas.length})
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Finish / Exit Confirmation Modal */}
      {showConfirmFinish && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-finish-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <h2 id="confirm-finish-title" className="text-lg font-bold text-slate-900">
                ¿Finalizar y calificar examen?
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Tienes{' '}
              <strong className="text-slate-900 tabular-nums">
                {answeredCount} de {totalQuestions}
              </strong>{' '}
              preguntas respondidas
              {totalQuestions - answeredCount > 0
                ? ` (${totalQuestions - answeredCount} sin responder)`
                : ''}
              {session.marcadas.length > 0
                ? ` y ${session.marcadas.length} marcadas para revisar`
                : ''}
              .
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onExit}
                className="text-xs font-medium text-slate-500 hover:text-red-700 transition-colors"
              >
                Abandonar sin guardar
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowConfirmFinish(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Seguir respondiendo
                </button>
                <button
                  type="button"
                  onClick={() => onFinish(session)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                >
                  Enviar y ver resultados
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
