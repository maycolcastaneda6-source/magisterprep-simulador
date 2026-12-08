import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Trash2, UserPlus, X } from 'lucide-react';
import {
  createManagedStudent,
  deleteManagedStudent,
  fetchManagedStudents,
  updateAccessCode,
  type ManagedStudentItem,
} from '../services/studentAuthClient';

interface StudentManagementModalProps {
  open: boolean;
  token: string;
  onClose: () => void;
}

export function StudentManagementModal({ open, token, onClose }: StudentManagementModalProps) {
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

  useEffect(() => {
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
    fetchManagedStudents(token)
      .then((studentsRes) => {
        setStudents(studentsRes.students);
        setEnvCodeConfigured(studentsRes.envCodeConfigured);
        setEnvTeacherCodeConfigured(Boolean(studentsRes.envTeacherCodeConfigured));
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo cargar la lista de alumnos.'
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
              Gestión de alumnos y accesos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Administra el código de ingreso del grupo y las cuentas registradas de estudiantes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de alumnos"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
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
      </div>
    </div>
  );
}
