import type { User } from 'firebase/auth';
import { Cloud, Eye, ShieldCheck, Trash2 } from 'lucide-react';
import type { StudentSessionUser } from '../services/studentAuthClient';
import type { ExamAttempt } from '../types/exam';
import { formatDateTimeShort, formatHumanDuration } from '../utils/examCalculations';

interface HistoryViewProps {
  attempts: ExamAttempt[];
  loading: boolean;
  firebaseUser: User | null;
  studentUser: StudentSessionUser | null;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attempt: ExamAttempt) => void;
  onGoCatalog: () => void;
}

export function HistoryView({
  attempts,
  loading,
  firebaseUser,
  studentUser,
  onInspectAttempt,
  onDeleteAttempt,
  onGoCatalog,
}: HistoryViewProps) {
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          (attempts.reduce((acc, a) => acc + a.porcentajeAcierto, 0) / attempts.length) * 10
        ) / 10
      : 0;

  const bestScore =
    attempts.length > 0
      ? Math.max(...attempts.map((a) => a.puntajeObtenido))
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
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
            <div className="inline-flex items-center gap-2 text-xs text-slate-700 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 px-3.5 py-2 rounded-lg">
              <Cloud className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Sincronizado en la nube ({firebaseUser.email})</span>
            </div>
          ) : studentUser ? (
            <div className="inline-flex items-center gap-2 text-xs text-slate-700 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 px-3.5 py-2 rounded-lg">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Sesión validada: {studentUser.displayName}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <p className="text-xs text-slate-500 mb-1">Evaluaciones completadas</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{attempts.length}</p>
        </div>
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <p className="text-xs text-slate-500 mb-1">Efectividad promedio</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{avgAccuracy}%</p>
        </div>
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <p className="text-xs text-slate-500 mb-1">Mejor puntaje obtenido</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{bestScore} pts</p>
        </div>
      </div>

      {loading ? (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-12 text-center text-sm text-slate-500">
          Cargando historial de evaluaciones...
        </div>
      ) : attempts.length === 0 ? (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-12 text-center shadow-xs">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">
            Aún no has completado ningún simulacro
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            Elige un cuadernillo del catálogo y complétalo en Modo Simulacro o Modo Práctica para comenzar a registrar tu evolución.
          </p>
          <button
            type="button"
            onClick={onGoCatalog}
            className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            Ir al catálogo de exámenes
          </button>
        </div>
      ) : (
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Cuadernillo</th>
                  <th className="py-3.5 px-4">Modalidad</th>
                  <th className="py-3.5 px-4">Puntaje</th>
                  <th className="py-3.5 px-4">Acierto</th>
                  <th className="py-3.5 px-4">Desglose</th>
                  <th className="py-3.5 px-4">Tiempo</th>
                  <th className="py-3.5 px-4">Fecha</th>
                  <th className="py-3.5 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900">
                        {attempt.cuadernilloTitulo}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {attempt.anio} · {attempt.bloque}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      {attempt.modo === 'practica' ? 'Práctica' : 'Simulacro'}
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {attempt.puntajeObtenido} / {attempt.puntajeTotal}
                    </td>
                    <td className="py-4 px-4 tabular-nums whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          attempt.porcentajeAcierto >= 70
                            ? 'text-emerald-700'
                            : attempt.porcentajeAcierto >= 50
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {attempt.porcentajeAcierto}%
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {attempt.correctas} corr. · {attempt.incorrectas} inc. · {attempt.omitidas} om.
                    </td>
                    <td className="py-4 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatHumanDuration(attempt.tiempoUtilizadoSegundos)}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTimeShort(attempt.completadoEnISO)}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectAttempt(attempt)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Revisar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAttempt(attempt)}
                          aria-label={`Eliminar intento ${attempt.cuadernilloTitulo}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
