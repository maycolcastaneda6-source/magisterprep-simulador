import { useState, type FormEvent } from 'react';
import { BookOpen, Eye, EyeOff, KeyRound, Lock, LogIn, UserCheck, UserPlus } from 'lucide-react';
import {
  bootstrapAccessGate,
  loginWithAccessCode,
  loginWithCredentials,
  registerStudentAccount,
  type AuthGateStatus,
  type StudentSessionUser,
} from '../services/studentAuthClient';
import { BrandMark } from './BrandMark';

interface AccessGateViewProps {
  status: AuthGateStatus | null;
  statusLoading: boolean;
  onAuthenticated: (token: string, user: StudentSessionUser) => void;
  onGoogleSignIn: () => void;
  googleLoading: boolean;
  externalError?: string | null;
}

type AccessTab = 'code' | 'credentials' | 'register';

export function AccessGateView({
  status,
  statusLoading,
  onAuthenticated,
  onGoogleSignIn,
  googleLoading,
  externalError,
}: AccessGateViewProps) {
  const [activeTab, setActiveTab] = useState<AccessTab>('code');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);

  // First-run bootstrap state
  const [bootAccessCode, setBootAccessCode] = useState('');
  const [bootDisplayName, setBootDisplayName] = useState('');
  const [bootUsername, setBootUsername] = useState('');
  const [bootPassword, setBootPassword] = useState('');

  // Code login state
  const [studentName, setStudentName] = useState('');
  const [accessCode, setAccessCode] = useState('');

  // Credentials login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Student registration state
  const [regAccessCode, setRegAccessCode] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await bootstrapAccessGate({
        accessCode: bootAccessCode,
        username: bootUsername,
        displayName: bootDisplayName,
        password: bootPassword,
      });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la configuración inicial.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCodeLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await loginWithAccessCode({
        studentName,
        accessCode,
      });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo validar el código.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCredentialsLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await loginWithCredentials({ username, password });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Credenciales incorrectas.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterStudent = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await registerStudentAccount({
        accessCode: regAccessCode,
        displayName: regDisplayName,
        username: regUsername,
        password: regPassword,
      });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo registrar la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = errorMsg || externalError;

  return (
    <div className="min-h-screen flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto">
        {/* Top Wordmark */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <BrandMark size="lg" />
          <span className="text-xs font-medium text-slate-700 text-right">
            Acceso validado para docentes
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Editorial Visual Column */}
          <div className="lg:col-span-5 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col shadow-sm">
            <div className="aspect-video lg:aspect-auto lg:h-60 bg-slate-100 relative overflow-hidden">
              {!heroImageError ? (
                <img
                  src="/assets/aistudio/Espacio_de_estudio_con_quiz_en_l_nea_c5d67109.png"
                  alt="Espacio de estudio con laptop mostrando simulador de preguntas A, B, C y D junto a cuaderno de apuntes"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-slate-200">
                  <BookOpen className="w-9 h-9 text-slate-500 mb-2" />
                  <p className="text-sm font-medium text-slate-700">Simuladores Docentes</p>
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance mb-3">
                  Ingresa para acceder al catálogo de simuladores
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Valida tu ingreso con el código asignado por tu docente, con tu usuario y contraseña personal o mediante tu cuenta de Google.
                </p>
              </div>

              <div className="pt-5 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                <p>Cuadernillos de Bloque Común, Primaria, Innovación Pedagógica y EPT</p>
                <p>Modo Simulacro cronometrado y Modo Práctica con feedback</p>
                <p>Historial de puntajes y revisión pedagógica pregunta por pregunta</p>
              </div>
            </div>
          </div>

          {/* Right Auth Form Column */}
          <div className="lg:col-span-7 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-2xl p-6 sm:p-9 flex flex-col justify-between shadow-sm">
            {statusLoading ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Verificando configuración de acceso...
              </div>
            ) : status?.needsBootstrap ? (
              /* First-Run Initial Setup Form */
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">
                    Configuración inicial
                  </p>
                  <h2 className="text-xl font-bold text-slate-900">
                    Define el acceso para tus alumnos
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    Aún no se ha configurado un código institucional ni una cuenta administradora. Completa estos datos por única vez para proteger el acceso al catálogo.
                  </p>
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
                  >
                    {displayError}
                  </div>
                )}

                <form onSubmit={handleBootstrap} autoComplete="off" className="space-y-4">
                  <div>
                    <label
                      htmlFor="boot-access-code"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Código de acceso para alumnos
                    </label>
                    <input
                      id="boot-access-code"
                      type="text"
                      required
                      minLength={4}
                      maxLength={40}
                      autoComplete="off"
                      value={bootAccessCode}
                      onChange={(e) => setBootAccessCode(e.target.value)}
                      placeholder="Ingresa un código de acceso"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Comparte este código con tus alumnos para que validen su ingreso o creen su usuario.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="boot-display-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Tu nombre completo
                      </label>
                      <input
                        id="boot-display-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        autoComplete="off"
                        value={bootDisplayName}
                        onChange={(e) => setBootDisplayName(e.target.value)}
                        placeholder="Nombre completo"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="boot-username"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Usuario administrador
                      </label>
                      <input
                        id="boot-username"
                        type="text"
                        required
                        minLength={3}
                        maxLength={40}
                        autoComplete="off"
                        value={bootUsername}
                        onChange={(e) => setBootUsername(e.target.value)}
                        placeholder="Nombre de usuario"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="boot-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Contraseña de administrador (mínimo 6 caracteres)
                    </label>
                    <div className="relative">
                      <input
                        id="boot-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        maxLength={100}
                        autoComplete="new-password"
                        value={bootPassword}
                        onChange={(e) => setBootPassword(e.target.value)}
                        placeholder="Crea una contraseña segura"
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{submitting ? 'Guardando configuración...' : 'Guardar acceso y entrar'}</span>
                  </button>
                </form>
              </div>
            ) : (
              /* Standard Validation Forms */
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 mb-1">
                    Validación de acceso
                  </h2>
                  <p className="text-sm text-slate-600">
                    Elige cómo deseas ingresar a los cuadernillos de evaluación.
                  </p>
                </div>

                {/* Mode Tabs */}
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('code');
                      setErrorMsg(null);
                      setShowPassword(false);
                      setUsername('');
                      setPassword('');
                      setRegAccessCode('');
                      setRegDisplayName('');
                      setRegUsername('');
                      setRegPassword('');
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'code'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Código de acceso</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('credentials');
                      setErrorMsg(null);
                      setShowPassword(false);
                      setStudentName('');
                      setAccessCode('');
                      setRegAccessCode('');
                      setRegDisplayName('');
                      setRegUsername('');
                      setRegPassword('');
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'credentials'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Usuario y contraseña</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setErrorMsg(null);
                      setShowPassword(false);
                      setStudentName('');
                      setAccessCode('');
                      setUsername('');
                      setPassword('');
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Crear usuario</span>
                  </button>
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
                  >
                    {displayError}
                  </div>
                )}

                {activeTab === 'code' && (
                  <form onSubmit={handleCodeLogin} autoComplete="off" className="space-y-4">
                    <div>
                      <label
                        htmlFor="student-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Tu nombre completo o identificador
                      </label>
                      <input
                        id="student-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        autoComplete="off"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Ingresa tu nombre completo"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="access-code-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Código de acceso (Alumno o Docente)
                      </label>
                      <input
                        id="access-code-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={accessCode}
                        onChange={(e) => setAccessCode(e.target.value)}
                        placeholder="Ingresa el código de alumno o docente"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{submitting ? 'Validando código...' : 'Validar e ingresar al catálogo'}</span>
                    </button>
                  </form>
                )}

                {activeTab === 'credentials' && (
                  <form onSubmit={handleCredentialsLogin} autoComplete="off" className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-username"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Usuario
                      </label>
                      <input
                        id="login-username"
                        type="text"
                        required
                        autoComplete="off"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Tu nombre de usuario"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Contraseña
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Tu contraseña"
                          className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{submitting ? 'Verificando...' : 'Iniciar sesión'}</span>
                    </button>
                  </form>
                )}

                {activeTab === 'register' && (
                  <form onSubmit={handleRegisterStudent} autoComplete="off" className="space-y-4">
                    <div>
                      <label
                        htmlFor="reg-access-code"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Código de autorización (Alumno o Docente)
                      </label>
                      <input
                        id="reg-access-code"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={regAccessCode}
                        onChange={(e) => setRegAccessCode(e.target.value)}
                        placeholder="Ingresa el código de alumno o docente"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="reg-name"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Nombre completo
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          minLength={2}
                          maxLength={80}
                          autoComplete="off"
                          value={regDisplayName}
                          onChange={(e) => setRegDisplayName(e.target.value)}
                          placeholder="Nombre completo"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-username"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Usuario deseado
                        </label>
                        <input
                          id="reg-username"
                          type="text"
                          required
                          minLength={3}
                          maxLength={40}
                          autoComplete="off"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="Nombre de usuario"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Contraseña personal (mínimo 6 caracteres)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        maxLength={100}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Crea tu contraseña"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{submitting ? 'Registrando cuenta...' : 'Registrarme e ingresar'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Secondary Google Auth option */}
            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                ¿Prefieres sincronizar directamente con tu cuenta Google?
              </span>
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={googleLoading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{googleLoading ? 'Conectando...' : 'Ingresar con Google'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
