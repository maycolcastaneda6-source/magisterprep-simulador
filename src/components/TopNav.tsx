import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronDown, LogOut, Settings, User as UserIcon } from 'lucide-react';
import type { StudentSessionUser } from '../services/studentAuthClient';
import { BrandMark } from './BrandMark';

export type AppSection = 'catalog' | 'history' | 'settings';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  firebaseUser: User | null;
  studentUser: StudentSessionUser | null;
  authLoading: boolean;
  onOpenProfileModal: () => void;
  onOpenStudentsModal?: () => void;
  onSignOut: () => void;
}

export function TopNav({
  activeSection,
  onNavigate,
  firebaseUser,
  studentUser,
  authLoading,
  onOpenProfileModal,
  onOpenStudentsModal,
  onSignOut,
}: TopNavProps) {
  const isAdmin = studentUser?.role === 'admin';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const baseItems: { id: AppSection; label: string }[] = [
    { id: 'catalog', label: 'Catálogo' },
    { id: 'history', label: 'Mi Historial' },
  ];

  const fullName =
    studentUser?.displayName || firebaseUser?.displayName || 'Cuenta';
  const displayName = fullName.split(' ')[0] || 'Cuenta';
  const subtitle = studentUser?.username
    ? `@${studentUser.username}`
    : firebaseUser?.email || (isAdmin ? 'Docente administrador' : 'Estudiante');

  return (
    <header className="bg-white/[0.94] backdrop-blur-[8px] border-b border-slate-200/80 sticky top-0 z-30">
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
        </nav>

        {/* Zone 3: User Dropdown Menu (Perfil · Ajustes [admin] · Cerrar sesión) */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            disabled={authLoading}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="max-w-[110px] truncate">{displayName}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-600 shrink-0 transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Menú de usuario"
              className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
            >
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-sm font-semibold text-slate-900 truncate">{fullName}</p>
                <p className="text-xs text-slate-500 truncate">{subtitle}</p>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfileModal();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 flex items-center gap-2.5 transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-slate-500" />
                  <span>Perfil</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('settings');
                    }}
                    className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2.5 transition-colors ${
                      activeSection === 'settings'
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Settings
                      className={`w-4 h-4 ${
                        activeSection === 'settings' ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    />
                    <span>Ajustes</span>
                  </button>
                )}
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  disabled={authLoading}
                  className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2.5 transition-colors disabled:opacity-60"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
