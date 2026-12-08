import type { User } from 'firebase/auth';
import { History, Settings, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import type { StudentSessionUser } from '../services/studentAuthClient';
import type { ExamAttempt } from '../types/exam';

interface ProfileModalProps {
  open: boolean;
  firebaseUser: User | null;
  studentUser: StudentSessionUser | null;
  attempts: ExamAttempt[];
  onClose: () => void;
  onOpenHistory: () => void;
  onOpenSettings?: () => void;
}

export function ProfileModal({
  open,
  firebaseUser,
  studentUser,
  attempts,
  onClose,
  onOpenHistory,
  onOpenSettings,
}: ProfileModalProps) {
  if (!open) return null;

  const isAdmin = studentUser?.role === 'admin';
  const fullName =
    studentUser?.displayName || firebaseUser?.displayName || 'Usuario validado';
  const identifier = studentUser?.username
    ? `@${studentUser.username}`
    : firebaseUser?.email || 'Sesión institucional';
  const roleLabel = isAdmin ? 'Docente administrador' : 'Estudiante';
  const accessMethod = firebaseUser
    ? 'Cuenta Google'
    : isAdmin
      ? 'Acceso docente validado'
      : 'Acceso estudiantil validado';

  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          (attempts.reduce((acc, a) => acc + a.porcentajeAcierto, 0) / attempts.length) * 10
        ) / 10
      : 0;
  const bestScore =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.puntajeObtenido)) : 0;

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-slate-900 text-white font-semibold text-sm flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 id="profile-modal-title" className="text-lg font-bold text-slate-900 truncate">
                {fullName}
              </h2>
              <p className="text-xs text-slate-500 truncate">{identifier}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-slate-400" />
              <span>Rol</span>
            </span>
            <span className="font-semibold text-slate-900">{roleLabel}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              <span>Tipo de acceso</span>
            </span>
            <span className="font-medium text-slate-800">{accessMethod}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
          <div>
            <p className="text-[11px] text-slate-500 mb-0.5">Simulacros</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">{attempts.length}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 mb-0.5">Promedio</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">{avgAccuracy}%</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 mb-0.5">Mejor nota</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">{bestScore}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          {isAdmin && onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Ir a Ajustes</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>Ver Mi Historial</span>
          </button>
        </div>
      </div>
    </div>
  );
}
