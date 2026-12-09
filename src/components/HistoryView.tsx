import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Eye,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { StudentSessionUser } from '../services/studentAuthClient';
import type { Cuadernillo, ExamAttempt } from '../types/exam';
import { getBlockTheme } from '../utils/blockTheme';
import { formatDateTimeShort, formatHumanDuration } from '../utils/examCalculations';

interface HistoryViewProps {
  attempts: ExamAttempt[];
  cuadernillos: Cuadernillo[];
  loading: boolean;
  firebaseUser: User | null;
  studentUser: StudentSessionUser | null;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onRetryCuadernillo: (cuadernillo: Cuadernillo) => void;
  onDeleteAttempt: (attempt: ExamAttempt) => Promise<void> | void;
  onGoCatalog: () => void;
}

export function HistoryView({
  attempts,
  cuadernillos,
  loading,
  firebaseUser,
  studentUser,
  onInspectAttempt,
  onRetryCuadernillo,
  onDeleteAttempt,
  onGoCatalog,
}: HistoryViewProps) {
  const [deletingAttemptId, setDeletingAttemptId] = useState<string | null>(null);

  const handleDeleteClick = async (attempt: ExamAttempt) => {
    if (deletingAttemptId) return;
    setDeletingAttemptId(attempt.id);
    try {
      await onDeleteAttempt(attempt);
    } finally {
      setDeletingAttemptId((cur) => (cur === attempt.id ? null : cur));
    }
  };
  const cuadernilloById = useMemo(() => {
    const map = new Map<string, Cuadernillo>();
    for (const c of cuadernillos) {
      map.set(c.id, c);
    }
    return map;
  }, [cuadernillos]);

  const sortedAttempts = useMemo(() => {
    return [...attempts].sort((a, b) => {
      const timeA = Date.parse(a.completadoEnISO || '') || 0;
      const timeB = Date.parse(b.completadoEnISO || '') || 0;
      return timeB - timeA;
    });
  }, [attempts]);

  const totalAttempts = attempts.length;

  const avgScore =
    totalAttempts > 0
      ? Math.round(
          (attempts.reduce((acc, a) => acc + a.puntajeObtenido, 0) / totalAttempts) * 10
        ) / 10
      : 0;

  const avgAccuracy =
    totalAttempts > 0
      ? Math.round(
          (attempts.reduce((acc, a) => acc + a.porcentajeAcierto, 0) / totalAttempts) * 10
        ) / 10
      : 0;

  const bestScore =
    totalAttempts > 0 ? Math.max(...attempts.map((a) => a.puntajeObtenido)) : 0;

  const bestPercent =
    totalAttempts > 0 ? Math.max(...attempts.map((a) => a.porcentajeAcierto)) : 0;

  const avgTimeSeconds =
    totalAttempts > 0
      ? Math.round(
          attempts.reduce((acc, a) => acc + a.tiempoUtilizadoSegundos, 0) / totalAttempts
        )
      : 0;

  const completedCuadernillosCount = useMemo(() => {
    return new Set(attempts.map((a) => a.cuadernilloId)).size;
  }, [attempts]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-300/70 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Mi historial de simulacros
          </h1>
          <p className="text-sm text-slate-700 mt-1">
            Revisa tus intentos anteriores, analiza tus aciertos por área y repite evaluaciones para mejorar tu puntaje.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {firebaseUser ? (
            <div className="inline-flex items-center gap-2 text-xs text-slate-700 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 px-3.5 py-2 rounded-lg shadow-xs">
              <Cloud className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Sincronizado en la nube ({firebaseUser.email})</span>
            </div>
          ) : studentUser ? (
            <div className="inline-flex items-center gap-2 text-xs text-slate-700 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 px-3.5 py-2 rounded-lg shadow-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Sesión validada: {studentUser.displayName}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* 4 Compact KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 mb-1">Intentos realizados</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalAttempts}</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {completedCuadernillosCount}{' '}
              {completedCuadernillosCount === 1 ? 'cuadernillo distinto' : 'cuadernillos distintos'}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 mb-1">Promedio de puntaje</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{avgScore} pts</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {avgAccuracy}% de acierto promedio
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 mb-1">Mejor puntaje</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">{bestScore} pts</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Máximo logro: {bestPercent}%
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </span>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 mb-1">Tiempo promedio</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {totalAttempts > 0 ? formatHumanDuration(avgTimeSeconds) : '0 min'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Duración media por examen</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </span>
        </div>
      </section>

      {/* Attempts List / Empty State */}
      {loading ? (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-12 text-center text-sm text-slate-600 shadow-sm">
          Cargando historial de evaluaciones...
        </div>
      ) : sortedAttempts.length === 0 ? (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl p-10 sm:p-14 text-center shadow-sm max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-700 flex items-center justify-center mx-auto mb-5">
            <BookOpen className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Aún no tienes simulacros registrados
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mb-7 max-w-md mx-auto">
            Da tu primer paso hacia el nombramiento o contrato docente: elige un cuadernillo en el catálogo y practica con retroalimentación detallada.
          </p>
          <button
            type="button"
            onClick={onGoCatalog}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <span>Ir al Catálogo y rendir mi primer examen</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900">
              Intentos recientes ({sortedAttempts.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedAttempts.map((attempt) => {
              const theme = getBlockTheme(attempt.bloque);
              const BlockIcon = theme.Icon;
              const matchedCuadernillo = cuadernilloById.get(attempt.cuadernilloId) || null;
              const processLabel = matchedCuadernillo?.proceso || 'Evaluación docente';
              const isHighScore = attempt.porcentajeAcierto >= 70;
              const isMidScore = attempt.porcentajeAcierto >= 50 && attempt.porcentajeAcierto < 70;

              return (
                <article
                  key={attempt.id}
                  className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:-translate-y-1 hover:shadow-md hover:border-slate-300 transition-all duration-200"
                >
                  {/* Color-coded Specialty Gradient Header */}
                  <div
                    className={`bg-gradient-to-r ${theme.gradient} px-5 py-3.5 flex items-center justify-between gap-3 text-white`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                        <BlockIcon className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-xs font-semibold tracking-wide truncate">
                        {attempt.bloque}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteClick(attempt)}
                      disabled={deletingAttemptId === attempt.id}
                      aria-label={`Eliminar intento de ${attempt.cuadernilloTitulo}`}
                      title="Eliminar intento"
                      className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      {/* Year, Process & Mode Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${theme.badgeClass}`}
                          >
                            {attempt.anio}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/80">
                            {processLabel}
                          </span>
                        </div>

                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/80 whitespace-nowrap">
                          {attempt.modo === 'practica' ? 'Modo Práctica' : 'Modo Simulacro'}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 leading-snug mb-2 line-clamp-2 min-h-[3.1rem]">
                        {attempt.cuadernilloTitulo}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatDateTimeShort(attempt.completadoEnISO)}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatHumanDuration(attempt.tiempoUtilizadoSegundos)}</span>
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      {/* Score & Accuracy Highlight Box */}
                      <div className="rounded-xl px-4 py-3 bg-slate-50/90 border border-slate-200/80 tabular-nums space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[11px] text-slate-500 font-medium">
                              Puntaje obtenido
                            </p>
                            <p className="text-base font-bold text-slate-900">
                              {attempt.puntajeObtenido} / {attempt.puntajeTotal} pts
                            </p>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                              isHighScore
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                                : isMidScore
                                ? 'bg-amber-50 text-amber-800 border-amber-200/90'
                                : 'bg-red-50 text-red-700 border-red-200/90'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{attempt.porcentajeAcierto}%</span>
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-200/70">
                          {attempt.correctas} correctas · {attempt.incorrectas} incorrectas ·{' '}
                          {attempt.omitidas} omitidas
                        </p>
                      </div>

                      {/* Card Actions */}
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectAttempt(attempt)}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>Revisar retroalimentación</span>
                        </button>

                        {matchedCuadernillo && (
                          <button
                            type="button"
                            onClick={() => onRetryCuadernillo(matchedCuadernillo)}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Volver a intentar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
