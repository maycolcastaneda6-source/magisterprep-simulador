import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Cloud,
  Copy,
  Database,
  KeyRound,
  RefreshCw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  createManagedStudent,
  deleteManagedStudent,
  fetchCronJobs,
  fetchIntegrationStatus,
  fetchManagedStudents,
  registerCronJobMonitor,
  updateAccessCode,
  type CronJobItem,
  type IntegrationStatus,
  type ManagedStudentItem,
} from '../services/studentAuthClient';

interface StudentManagementModalProps {
  open: boolean;
  token: string;
  onClose: () => void;
}

type AdminTab = 'students' | 'infrastructure';

export function StudentManagementModal({ open, token, onClose }: StudentManagementModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('students');

  const [students, setStudents] = useState<ManagedStudentItem[]>([]);
  const [envCodeConfigured, setEnvCodeConfigured] = useState(false);
  const [envTeacherCodeConfigured, setEnvTeacherCodeConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newAccessCode, setNewAccessCode] = useState('');

  // Infrastructure & cron-job.org state
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);
  const [cronJobs, setCronJobs] = useState<CronJobItem[]>([]);
  const [cronInterval, setCronInterval] = useState<number>(10);
  const [cronLoading, setCronLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setActiveTab('students');
    setSuccessMsg(null);
    if (!open || !token) {
      setDisplayName('');
      setUsername('');
      setPassword('');
      setNewAccessCode('');
      return;
    }
    setDisplayName('');
    setUsername('');
    setPassword('');
    setNewAccessCode('');
    setLoading(true);
    setErrorMsg(null);
    Promise.all([fetchManagedStudents(token), fetchIntegrationStatus(token)])
      .then(([studentsRes, statusRes]) => {
        setStudents(studentsRes.students);
        setEnvCodeConfigured(studentsRes.envCodeConfigured);
        setEnvTeacherCodeConfigured(Boolean(studentsRes.envTeacherCodeConfigured));
        setIntegrationStatus(statusRes);
        if (statusRes.cronKeyConfigured) {
          fetchCronJobs(token)
            .then((jobsRes) => setCronJobs(jobsRes.jobs))
            .catch(() => {
              // Keep status visible even if upstream cron-job.org list fails
            });
        }
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo cargar la configuración administrativa.'
        );
      })
      .finally(() => setLoading(false));
  }, [open, token]);

  if (!open) return null;

  const handleCreateStudent = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await createManagedStudent(token, { displayName, username, password });
      setStudents((prev) => [...prev, res.student]);
      setDisplayName('');
      setUsername('');
      setPassword('');
      setSuccessMsg(`Alumno "${res.student.displayName}" agregado correctamente.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrar alumno.');
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deleteManagedStudent(token, id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo eliminar el alumno.');
    }
  };

  const handleUpdateCode = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await updateAccessCode(token, newAccessCode);
      setNewAccessCode('');
      setSuccessMsg('Código de acceso institucional actualizado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar el código.');
    }
  };

  const handleCopyHealthUrl = async () => {
    if (!integrationStatus?.healthUrl) return;
    try {
      await navigator.clipboard.writeText(integrationStatus.healthUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleRegisterCronMonitor = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setCronLoading(true);
    try {
      const res = await registerCronJobMonitor(token, cronInterval);
      setSuccessMsg(
        `Monitor registrado en cron-job.org cada ${res.intervalMinutes} min para ${res.monitoredUrl}.`
      );
      const jobsRes = await fetchCronJobs(token);
      setCronJobs(jobsRes.jobs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo registrar el monitor.');
    } finally {
      setCronLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-students-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="manage-students-title" className="text-xl font-bold text-slate-900">
              Administración de accesos y disponibilidad
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestiona las cuentas de alumnos, almacenamiento sin disco efímero y keep-alive en cron-job.org.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel administrativo"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setActiveTab('students');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'students'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Alumnos y código
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('infrastructure');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'infrastructure'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Disco efímero y cron-job.org
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">
            {successMsg}
          </div>
        )}

        {activeTab === 'students' ? (
          <div className="space-y-6">
            {/* Update Access Code */}
            <form onSubmit={handleUpdateCode} autoComplete="off" className="space-y-3 border-b border-slate-200 pb-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-700" />
                <span>Código institucional de grupo</span>
              </div>
              {envCodeConfigured ? (
                <p className="text-xs text-slate-600">
                  El código de alumnos está gestionado desde{' '}
                  <span className="font-mono">STUDENT_ACCESS_CODE</span>
                  {envTeacherCodeConfigured ? (
                    <>
                      {' '}y el acceso docente desde{' '}
                      <span className="font-mono">TEACHER_ACCESS_CODE</span>
                    </>
                  ) : null}
                  .
                </p>
              ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    minLength={4}
                    maxLength={40}
                    required
                    autoComplete="off"
                    value={newAccessCode}
                    onChange={(e) => setNewAccessCode(e.target.value)}
                    placeholder="Nuevo código de acceso (mín. 4 caracteres)"
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Actualizar código
                  </button>
                </div>
              )}
            </form>

            {/* Create Student */}
            <form onSubmit={handleCreateStudent} autoComplete="off" className="space-y-3 border-b border-slate-200 pb-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <UserPlus className="w-4 h-4 text-blue-700" />
                <span>Registrar nuevo alumno</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="off"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nombre completo"
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  autoComplete="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Usuario"
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={100}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Contraseña (mín. 6)"
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Agregar alumno
              </button>
            </form>

            {/* Student List */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Cuentas registradas ({students.length})
              </h3>
              {loading ? (
                <p className="text-xs text-slate-500">Cargando cuentas...</p>
              ) : students.length === 0 ? (
                <p className="text-xs text-slate-500">No hay alumnos registrados aún.</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{s.displayName}</p>
                        <p className="text-xs text-slate-500">
                          @{s.username} · {s.role === 'admin' ? 'Administrador' : 'Alumno'}
                        </p>
                      </div>
                      {s.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          aria-label={`Eliminar alumno ${s.displayName}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Infrastructure & cron-job.org Tab */
          <div className="space-y-6">
            {/* Ephemeral Disk / Upstash Status */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Database className="w-4 h-4 text-blue-700" />
                  <span>Persistencia sin disco estándar (efímero)</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    integrationStatus?.storageMode === 'upstash-redis'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {integrationStatus?.storageMode === 'upstash-redis'
                    ? 'Upstash Redis activo'
                    : 'Modo efímero local'}
                </span>
              </div>

              {integrationStatus?.storageMode === 'upstash-redis' ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Las cuentas de alumnos, el código institucional y el historial de intentos se almacenan en Upstash Redis vía HTTPS, por lo que no se pierden aunque el servidor reinicie o use disco efímero.
                </p>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  En plataformas con disco efímero (Render Free, Cloud Run, etc.), define{' '}
                  <span className="font-mono">UPSTASH_REDIS_REST_URL</span> y{' '}
                  <span className="font-mono">UPSTASH_REDIS_REST_TOKEN</span> en los secretos del entorno para persistir usuarios e historial fuera del contenedor.
                </p>
              )}
            </div>

            {/* Health URL for cron-job.org */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Clock className="w-4 h-4 text-blue-700" />
                <span>Endpoint de monitoreo para cron-job.org</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Registra esta URL en{' '}
                <span className="font-semibold text-slate-800">console.cron-job.org</span> con método{' '}
                <span className="font-mono">GET</span> cada 5 o 10 minutos para mantener la instancia activa:
              </p>

              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 truncate">
                  {integrationStatus?.healthUrl || '/api/health'}
                </code>
                <button
                  type="button"
                  onClick={handleCopyHealthUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  {copiedUrl ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedUrl ? 'Copiado' : 'Copiar URL'}</span>
                </button>
              </div>
            </div>

            {/* Automatic API Registration via CRONJOB_API_KEY */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Cloud className="w-4 h-4 text-blue-700" />
                  <span>Conexión automática con cron-job.org</span>
                </div>
                <span className="text-xs text-slate-500">
                  {integrationStatus?.cronKeyConfigured
                    ? 'API Key configurada'
                    : 'Configuración por secretos'}
                </span>
              </div>

              {integrationStatus?.cronKeyConfigured ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="cron-interval" className="text-xs font-medium text-slate-700">
                      Frecuencia:
                    </label>
                    <select
                      id="cron-interval"
                      value={cronInterval}
                      onChange={(e) => setCronInterval(Number(e.target.value))}
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
                    >
                      <option value={5}>Cada 5 minutos</option>
                      <option value={10}>Cada 10 minutos</option>
                      <option value={15}>Cada 15 minutos</option>
                      <option value={30}>Cada 30 minutos</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleRegisterCronMonitor}
                      disabled={cronLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${cronLoading ? 'animate-spin' : ''}`} />
                      <span>
                        {cronLoading ? 'Registrando...' : 'Crear monitor en cron-job.org'}
                      </span>
                    </button>
                  </div>

                  {cronJobs.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Monitores activos en tu cuenta ({cronJobs.length})
                      </p>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                        {cronJobs.map((job) => (
                          <div
                            key={job.jobId}
                            className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">{job.title}</p>
                              <p className="text-slate-500 font-mono truncate">{job.url}</p>
                            </div>
                            <span
                              className={`shrink-0 font-semibold ${
                                job.enabled ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {job.enabled ? 'Activo' : 'Pausado'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Para crear monitores directamente desde aquí, genera tu API Key en{' '}
                  <span className="font-semibold text-slate-800">console.cron-job.org → Settings</span>{' '}
                  y agrégala como secreto <span className="font-mono">CRONJOB_API_KEY</span> en tu entorno.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
