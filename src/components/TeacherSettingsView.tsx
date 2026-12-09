import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Cloud,
  Copy,
  Database,
  FileJson,
  RefreshCw,
} from 'lucide-react';
import {
  fetchCronJobs,
  fetchIntegrationStatus,
  registerCronJobMonitor,
  type CronJobItem,
  type IntegrationStatus,
} from '../services/studentAuthClient';
import type { Cuadernillo } from '../types/exam';
import { SchemaArchitectureView } from './SchemaArchitectureView';

interface TeacherSettingsViewProps {
  token: string;
  customCuadernillos: Cuadernillo[];
  onImportCuadernillo: (cuadernillo: Cuadernillo) => void;
  onDeleteCustomCuadernillo: (id: string) => void;
  onStartCuadernillo: (cuadernillo: Cuadernillo) => void;
}

type SettingsTab = 'infrastructure' | 'schema';

export function TeacherSettingsView({
  token,
  customCuadernillos,
  onImportCuadernillo,
  onDeleteCustomCuadernillo,
  onStartCuadernillo,
}: TeacherSettingsViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('infrastructure');

  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);
  const [cronJobs, setCronJobs] = useState<CronJobItem[]>([]);
  const [cronInterval, setCronInterval] = useState<number>(10);
  const [loading, setLoading] = useState(true);
  const [cronLoading, setCronLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    fetchIntegrationStatus(token)
      .then((statusRes) => {
        if (cancelled) return;
        setIntegrationStatus(statusRes);
        if (statusRes.cronKeyConfigured) {
          fetchCronJobs(token)
            .then((jobsRes) => {
              if (!cancelled) setCronJobs(jobsRes.jobs);
            })
            .catch(() => {
              // Keep integration status visible if upstream list is unavailable
            });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar la configuración de disponibilidad.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-300/70 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Ajustes y configuración docente
          </h1>
          <p className="text-sm text-slate-700 mt-1 max-w-2xl leading-relaxed">
            Administra la persistencia en disco efímero, el keep-alive con cron-job.org y la estructura JSON de cuadernillos.
          </p>
        </div>

        {/* Settings Sub-tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white/80 backdrop-blur-[8px] border border-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setActiveTab('infrastructure');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'infrastructure'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Disco efímero y cron-job.org</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('schema');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'schema'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Esquema JSON</span>
          </button>
        </div>
      </div>

      {activeTab === 'infrastructure' ? (
        <div className="space-y-6 max-w-4xl">
          {errorMsg && (
            <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">
              {successMsg}
            </div>
          )}

          {loading ? (
            <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-10 text-center text-sm text-slate-500">
              Cargando estado de infraestructura y monitores...
            </div>
          ) : (
            <>
              {/* Ephemeral Disk / Upstash Status */}
              <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 space-y-2.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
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
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Las cuentas de alumnos, el código institucional y el historial de intentos se almacenan en Upstash Redis vía HTTPS, por lo que no se pierden aunque el servidor reinicie o use disco efímero.
                  </p>
                ) : (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    En plataformas con disco efímero (Render Free, Cloud Run, etc.), define{' '}
                    <span className="font-mono text-xs">UPSTASH_REDIS_REST_URL</span> y{' '}
                    <span className="font-mono text-xs">UPSTASH_REDIS_REST_TOKEN</span> en las variables de entorno para persistir usuarios e historial fuera del contenedor.
                  </p>
                )}
              </div>

              {/* Health URL for cron-job.org */}
              <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Clock className="w-4 h-4 text-blue-700" />
                  <span>Endpoint de monitoreo para cron-job.org</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Registra esta URL en{' '}
                  <span className="font-semibold text-slate-800">console.cron-job.org</span> con método{' '}
                  <span className="font-mono text-xs">GET</span> cada 5 o 10 minutos para mantener la instancia activa:
                </p>

                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-slate-800 truncate">
                    {integrationStatus?.healthUrl || '/api/health'}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHealthUrl}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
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
              <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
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
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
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
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Para crear monitores directamente desde aquí, genera tu API Key en{' '}
                    <span className="font-semibold text-slate-800">console.cron-job.org → Settings</span>{' '}
                    y agrégala como secreto <span className="font-mono text-xs">CRONJOB_API_KEY</span> en tu entorno.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <SchemaArchitectureView
          embedded
          customCuadernillos={customCuadernillos}
          onImportCuadernillo={onImportCuadernillo}
          onDeleteCustomCuadernillo={onDeleteCustomCuadernillo}
          onStartCuadernillo={onStartCuadernillo}
        />
      )}
    </div>
  );
}
