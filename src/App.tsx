import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AccessGateView } from './components/AccessGateView';
import { CatalogView } from './components/CatalogView';
import { ExamResultsView } from './components/ExamResultsView';
import { ExamSimulator } from './components/ExamSimulator';
import { HistoryView } from './components/HistoryView';
import { ProfileModal } from './components/ProfileModal';
import { StartModeModal } from './components/StartModeModal';
import { StudentManagementModal } from './components/StudentManagementModal';
import { TeacherSettingsView } from './components/TeacherSettingsView';
import { TopNav, type AppSection } from './components/TopNav';
import { BUILTIN_CUADERNILLOS } from './data/catalog';
import { auth, googleProvider } from './firebase';
import {
  deleteCloudAttempt,
  deleteLocalAttempt,
  ensureUserProfile,
  fetchUserAttempts,
  loadCustomCuadernillos,
  removeCustomCuadernillo,
  saveCloudAttempt,
  saveCustomCuadernillo,
  saveLocalAttempt,
} from './services/attemptsService';
import {
  deleteServerAttempt,
  fetchAuthGateStatus,
  fetchServerAttempts,
  saveServerAttempt,
  type AuthGateStatus,
  type StudentSessionUser,
} from './services/studentAuthClient';
import type { Cuadernillo, ExamAttempt, ExamMode, ExamSessionState } from './types/exam';
import { calculateAttemptResult } from './utils/examCalculations';

type ActiveScreen =
  | { type: 'section'; section: AppSection }
  | { type: 'exam'; cuadernillo: Cuadernillo; mode: ExamMode }
  | { type: 'results'; attempt: ExamAttempt };

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // In-memory student Bearer token session (never stored in localStorage/sessionStorage)
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [studentUser, setStudentUser] = useState<StudentSessionUser | null>(null);
  const [gateStatus, setGateStatus] = useState<AuthGateStatus | null>(null);
  const [gateStatusLoading, setGateStatusLoading] = useState(true);

  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [customCuadernillos, setCustomCuadernillos] = useState<Cuadernillo[]>(() =>
    loadCustomCuadernillos()
  );
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  const [pendingStartCuadernillo, setPendingStartCuadernillo] = useState<Cuadernillo | null>(
    null
  );
  const [screen, setScreen] = useState<ActiveScreen>({
    type: 'section',
    section: 'catalog',
  });

  const allCuadernillos = useMemo(
    () => [...customCuadernillos, ...BUILTIN_CUADERNILLOS],
    [customCuadernillos]
  );

  // Load gate status on mount
  const refreshGateStatus = useCallback(() => {
    setGateStatusLoading(true);
    fetchAuthGateStatus()
      .then((status) => setGateStatus(status))
      .catch(() => {
        setGateStatus({
          needsBootstrap: false,
          hasEnvCode: false,
          hasAccessCode: false,
          totalStudents: 0,
        });
      })
      .finally(() => setGateStatusLoading(false));
  }, []);

  useEffect(() => {
    refreshGateStatus();
  }, [refreshGateStatus]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load attempts for whichever validated session is active
  useEffect(() => {
    if (!authReady) return;

    if (firebaseUser) {
      let cancelled = false;
      setAttemptsLoading(true);
      ensureUserProfile(firebaseUser)
        .then(() => fetchUserAttempts(firebaseUser.uid))
        .then((cloudAttempts) => {
          if (!cancelled) setAttempts(cloudAttempts);
        })
        .catch((err) => {
          console.error('Error loading cloud attempts:', err);
        })
        .finally(() => {
          if (!cancelled) setAttemptsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    if (studentToken && studentUser) {
      let cancelled = false;
      setAttemptsLoading(true);
      fetchServerAttempts(studentToken)
        .then((serverAttempts) => {
          if (!cancelled) setAttempts(serverAttempts);
        })
        .catch((err) => {
          console.error('Error loading student attempts:', err);
        })
        .finally(() => {
          if (!cancelled) setAttemptsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    setAttempts([]);
  }, [authReady, firebaseUser, studentToken, studentUser]);

  const handleGoogleSignIn = async () => {
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setStudentToken(null);
      setStudentUser(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice(
          'No se pudo iniciar sesión con Google. Verifica que las ventanas emergentes estén permitidas.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    setAuthNotice(null);
    setShowStudentsModal(false);
    setShowProfileModal(false);
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      setStudentToken(null);
      setStudentUser(null);
      setAttempts([]);
      setScreen({ type: 'section', section: 'catalog' });
      refreshGateStatus();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStartExam = (cuadernillo: Cuadernillo, mode: ExamMode) => {
    setPendingStartCuadernillo(null);
    setScreen({ type: 'exam', cuadernillo, mode });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleFinishExam = useCallback(
    async (finalSession: ExamSessionState) => {
      const targetCuadernillo =
        allCuadernillos.find((c) => c.id === finalSession.cuadernilloId) || null;
      if (!targetCuadernillo) return;

      const evaluated = calculateAttemptResult(targetCuadernillo, finalSession);
      setScreen({ type: 'results', attempt: evaluated });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

      if (firebaseUser) {
        try {
          const savedCloud = await saveCloudAttempt(firebaseUser, evaluated);
          setAttempts((prev) => [savedCloud, ...prev]);
        } catch (err) {
          console.error('Error saving cloud attempt:', err);
          const updatedLocal = saveLocalAttempt(evaluated);
          setAttempts(updatedLocal);
        }
      } else if (studentToken) {
        try {
          const savedServer = await saveServerAttempt(studentToken, evaluated);
          setAttempts((prev) => [savedServer, ...prev]);
        } catch (err) {
          console.error('Error saving server attempt:', err);
        }
      }
    },
    [allCuadernillos, firebaseUser, studentToken]
  );

  const handleDeleteAttempt = async (attempt: ExamAttempt) => {
    setAuthNotice(null);
    if (firebaseUser && attempt.origen === 'cloud') {
      try {
        await deleteCloudAttempt(firebaseUser.uid, attempt.id);
        setAttempts((prev) => prev.filter((a) => a.id !== attempt.id));
      } catch (err) {
        console.error('Error deleting attempt:', err);
        setAuthNotice(err instanceof Error ? err.message : 'No se pudo eliminar el intento.');
      }
    } else if (studentToken) {
      try {
        await deleteServerAttempt(studentToken, attempt.id);
        setAttempts((prev) => prev.filter((a) => a.id !== attempt.id));
      } catch (err) {
        console.error('Error deleting attempt:', err);
        setAuthNotice(err instanceof Error ? err.message : 'No se pudo eliminar el intento.');
      }
    } else {
      const next = deleteLocalAttempt(attempt.id);
      setAttempts(next);
    }
  };

  const handleImportCuadernillo = (cuadernillo: Cuadernillo) => {
    const next = saveCustomCuadernillo(cuadernillo);
    setCustomCuadernillos(next);
  };

  const handleDeleteCustomCuadernillo = (id: string) => {
    const next = removeCustomCuadernillo(id);
    setCustomCuadernillos(next);
  };

  const isValidated = Boolean(firebaseUser || (studentToken && studentUser));
  const isAdmin = studentUser?.role === 'admin';

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-slate-700 font-medium">
        Cargando plataforma...
      </div>
    );
  }

  // Gate catalog & platform behind student validation screen
  if (!isValidated) {
    return (
      <AccessGateView
        status={gateStatus}
        statusLoading={gateStatusLoading}
        onAuthenticated={(token, user) => {
          setStudentToken(token);
          setStudentUser(user);
          setAuthNotice(null);
          setScreen({ type: 'section', section: 'catalog' });
        }}
        onGoogleSignIn={handleGoogleSignIn}
        googleLoading={authLoading}
        externalError={authNotice}
      />
    );
  }

  if (screen.type === 'exam') {
    return (
      <ExamSimulator
        cuadernillo={screen.cuadernillo}
        mode={screen.mode}
        onFinish={handleFinishExam}
        onExit={() => setScreen({ type: 'section', section: 'catalog' })}
      />
    );
  }

  const activeNavSection: AppSection =
    screen.type === 'section'
      ? screen.section === 'settings' && !(isAdmin && studentToken)
        ? 'catalog'
        : screen.section
      : 'catalog';

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        activeSection={activeNavSection}
        onNavigate={(section) => {
          const safeSection =
            section === 'settings' && !(isAdmin && studentToken) ? 'catalog' : section;
          setScreen({ type: 'section', section: safeSection });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        firebaseUser={firebaseUser}
        studentUser={studentUser}
        authLoading={authLoading}
        onOpenProfileModal={() => setShowProfileModal(true)}
        onOpenStudentsModal={
          isAdmin && studentToken ? () => setShowStudentsModal(true) : undefined
        }
        onSignOut={handleSignOut}
      />

      {authNotice && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg px-4 py-3 flex items-center justify-between gap-4">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="font-semibold hover:underline shrink-0"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {screen.type === 'results' ? (
          <ExamResultsView
            attempt={screen.attempt}
            cuadernillo={
              allCuadernillos.find((c) => c.id === screen.attempt.cuadernilloId) || null
            }
            onRetry={(c) => setPendingStartCuadernillo(c)}
            onBackToHistory={() => {
              setScreen({ type: 'section', section: 'history' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToCatalog={() => setScreen({ type: 'section', section: 'catalog' })}
          />
        ) : screen.section === 'catalog' ? (
          <CatalogView
            cuadernillos={allCuadernillos}
            attempts={attempts}
            onSelectCuadernillo={(c) => setPendingStartCuadernillo(c)}
            onOpenHistory={() => setScreen({ type: 'section', section: 'history' })}
          />
        ) : screen.section === 'history' ? (
          <HistoryView
            attempts={attempts}
            cuadernillos={allCuadernillos}
            loading={attemptsLoading}
            firebaseUser={firebaseUser}
            studentUser={studentUser}
            onInspectAttempt={(attempt) => {
              setScreen({ type: 'results', attempt });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRetryCuadernillo={(c) => setPendingStartCuadernillo(c)}
            onDeleteAttempt={handleDeleteAttempt}
            onGoCatalog={() => setScreen({ type: 'section', section: 'catalog' })}
          />
        ) : screen.section === 'settings' && isAdmin && studentToken ? (
          <TeacherSettingsView
            token={studentToken}
            customCuadernillos={customCuadernillos}
            onImportCuadernillo={handleImportCuadernillo}
            onDeleteCustomCuadernillo={handleDeleteCustomCuadernillo}
            onStartCuadernillo={(c) => setPendingStartCuadernillo(c)}
          />
        ) : (
          <CatalogView
            cuadernillos={allCuadernillos}
            attempts={attempts}
            onSelectCuadernillo={(c) => setPendingStartCuadernillo(c)}
            onOpenHistory={() => setScreen({ type: 'section', section: 'history' })}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/[0.94] backdrop-blur-[8px] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>ProSkill Academy · Simuladores de evaluación docente para nombramiento y contrato</p>
          <p>Acceso validado · Modo Simulacro y Modo Práctica</p>
        </div>
      </footer>

      <StartModeModal
        cuadernillo={pendingStartCuadernillo}
        onClose={() => setPendingStartCuadernillo(null)}
        onStart={handleStartExam}
      />

      {isAdmin && studentToken && (
        <StudentManagementModal
          open={showStudentsModal}
          token={studentToken}
          onClose={() => setShowStudentsModal(false)}
        />
      )}

      <ProfileModal
        open={showProfileModal}
        firebaseUser={firebaseUser}
        studentUser={studentUser}
        attempts={attempts}
        onClose={() => setShowProfileModal(false)}
        onOpenHistory={() => {
          setScreen({ type: 'section', section: 'history' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSettings={
          isAdmin && studentToken
            ? () => {
                setScreen({ type: 'section', section: 'settings' });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            : undefined
        }
      />
    </div>
  );
}
