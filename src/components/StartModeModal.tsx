import { useState } from 'react';
import { BookOpenCheck, Clock, Play, Timer, X } from 'lucide-react';
import type { Cuadernillo, ExamMode } from '../types/exam';

interface StartModeModalProps {
  cuadernillo: Cuadernillo | null;
  onClose: () => void;
  onStart: (cuadernillo: Cuadernillo, mode: ExamMode) => void;
}

export function StartModeModal({ cuadernillo, onClose, onStart }: StartModeModalProps) {
  const [selectedMode, setSelectedMode] = useState<ExamMode>('simulacro');

  if (!cuadernillo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              {cuadernillo.anio} · {cuadernillo.bloque} · {cuadernillo.proceso}
            </p>
            <h2 id="start-modal-title" className="text-xl font-bold text-slate-900 text-balance">
              {cuadernillo.titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 pb-5 mb-6 border-b border-slate-200 tabular-nums">
          <span>{cuadernillo.preguntas.length} preguntas</span>
          <span aria-hidden="true">·</span>
          <span>{cuadernillo.duracionMinutos} minutos</span>
          <span aria-hidden="true">·</span>
          <span>Puntaje máximo: {cuadernillo.puntajeTotal} pts</span>
        </div>

        <fieldset className="space-y-3 mb-7">
          <legend className="text-sm font-semibold text-slate-900 mb-2">
            Elige la modalidad de estudio
          </legend>

          <label
            className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
              selectedMode === 'simulacro'
                ? 'border-blue-700 bg-blue-50/60'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <input
              type="radio"
              name="exam-mode"
              value="simulacro"
              checked={selectedMode === 'simulacro'}
              onChange={() => setSelectedMode('simulacro')}
              className="mt-1 accent-blue-700"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                <Timer className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Modo Simulacro</span>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Replica las condiciones reales del examen. El cronómetro corre sin revelar respuestas; obtienes tu puntaje y la revisión completa al finalizar.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
              selectedMode === 'practica'
                ? 'border-blue-700 bg-blue-50/60'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <input
              type="radio"
              name="exam-mode"
              value="practica"
              checked={selectedMode === 'practica'}
              onChange={() => setSelectedMode('practica')}
              className="mt-1 accent-blue-700"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                <BookOpenCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Modo Práctica (Revisión instantánea)</span>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Al seleccionar una alternativa, comprueba de inmediato si es correcta o incorrecta y lee la explicación pedagógica de la casuística.
              </p>
            </div>
          </label>
        </fieldset>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onStart(cuadernillo, selectedMode)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" />
            <span>Comenzar examen</span>
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Puedes pausar el cronómetro o marcar preguntas para revisarlas antes de enviar.</span>
        </div>
      </div>
    </div>
  );
}
