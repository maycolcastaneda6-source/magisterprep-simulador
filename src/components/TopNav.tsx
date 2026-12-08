import type { User } from 'firebase/auth';
import { LogOut, Settings } from 'lucide-react';
import type { StudentSessionUser } from '../services/studentAuthClient';
import { BrandMark } from './BrandMark';

export type AppSection = 'catalog' | 'history' | 'settings';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  firebaseUser: User | null;
  studentUser: StudentSessionUser | null;
  authLoading: boolean;
  onOpenStudentsModal?: () => void;
  onSignOut: () => void;
}

export function TopNav({
  activeSection,
  onNavigate,
  firebaseUser,
  studentUser,
  authLoading,
  onOpenStudentsModal,
  onSignOut,
}: TopNavProps) {
  const isAdmin = studentUser?.role === 'admin';

  const baseItems: { id: AppSection; label: string }[] = [
    { id: 'catalog', label: 'Catálogo' },
    { id: 'history', label: 'Mi Historial' },
  ];

  const displayName =
    studentUser?.displayName?.split(' ')[0] ||
    firebaseUser?.displayName?.split(' ')[0] ||
    'Cuenta';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg py-1"
        >
          <BrandMark size="sm" />
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav aria-label="Navegación principal" className="flex items-center gap-6 overflow-x-auto">
          {baseItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-slate-900 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {isAdmin && onOpenStudentsModal && (
            <button
              type="button"
              onClick={onOpenStudentsModal}
              className="text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              Alumnos
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                activeSection === 'settings'
                  ? 'text-slate-900 border-blue-700'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Ajustes</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onSignOut}
            disabled={authLoading}
            title="Cerrar sesión"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="max-w-[110px] truncate">{displayName}</span>
            <LogOut className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          </button>
        </div>
      </div>
    </header>
  );
}
