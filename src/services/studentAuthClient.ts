import type { ExamAttempt } from '../types/exam';

export interface StudentSessionUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'student';
  authMethod: 'code' | 'credentials';
}

export interface AuthGateStatus {
  needsBootstrap: boolean;
  hasEnvCode: boolean;
  hasAccessCode: boolean;
  totalStudents: number;
}

export interface ManagedStudentItem {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'student';
  createdAt: string;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la solicitud.');
  }
  return data;
}

export async function fetchAuthGateStatus(): Promise<AuthGateStatus> {
  const res = await fetch('/api/auth/status');
  return parseJsonResponse<AuthGateStatus>(res);
}

export async function bootstrapAccessGate(params: {
  accessCode: string;
  username: string;
  displayName: string;
  password: string;
}): Promise<{ token: string; user: StudentSessionUser }> {
  const res = await fetch('/api/auth/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: StudentSessionUser }>(res);
}

export async function loginWithAccessCode(params: {
  studentName: string;
  accessCode: string;
}): Promise<{ token: string; user: StudentSessionUser }> {
  const res = await fetch('/api/auth/login-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: StudentSessionUser }>(res);
}

export async function loginWithCredentials(params: {
  username: string;
  password: string;
}): Promise<{ token: string; user: StudentSessionUser }> {
  const res = await fetch('/api/auth/login-credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: StudentSessionUser }>(res);
}

export async function registerStudentAccount(params: {
  accessCode: string;
  displayName: string;
  username: string;
  password: string;
}): Promise<{ token: string; user: StudentSessionUser }> {
  const res = await fetch('/api/auth/register-student', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: StudentSessionUser }>(res);
}

export async function fetchManagedStudents(token: string): Promise<{
  envCodeConfigured: boolean;
  envTeacherCodeConfigured?: boolean;
  students: ManagedStudentItem[];
}> {
  const res = await fetch('/api/students', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function createManagedStudent(
  token: string,
  params: { displayName: string; username: string; password: string }
): Promise<{ student: ManagedStudentItem }> {
  const res = await fetch('/api/students', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  return parseJsonResponse(res);
}

export async function deleteManagedStudent(token: string, studentId: string): Promise<void> {
  const res = await fetch(`/api/students/${encodeURIComponent(studentId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export async function updateAccessCode(token: string, accessCode: string): Promise<void> {
  const res = await fetch('/api/auth/access-code', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ accessCode }),
  });
  await parseJsonResponse(res);
}

export async function fetchServerAttempts(token: string): Promise<ExamAttempt[]> {
  const res = await fetch('/api/attempts', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonResponse<{ attempts: ExamAttempt[] }>(res);
  return data.attempts.map((a) => ({ ...a, origen: 'cloud' as const }));
}

export async function saveServerAttempt(
  token: string,
  attempt: ExamAttempt
): Promise<ExamAttempt> {
  const res = await fetch('/api/attempts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(attempt),
  });
  const data = await parseJsonResponse<{ attempt: ExamAttempt }>(res);
  return { ...data.attempt, origen: 'cloud' as const };
}

export async function deleteServerAttempt(token: string, attemptId: string): Promise<void> {
  const res = await fetch(`/api/attempts/${encodeURIComponent(attemptId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export interface IntegrationStatus {
  storageMode: 'upstash-redis' | 'ephemeral-local';
  cronKeyConfigured: boolean;
  cronSecretConfigured: boolean;
  healthUrl: string;
}

export interface CronJobItem {
  jobId: number;
  title: string;
  url: string;
  enabled: boolean;
  lastStatus: number;
}

export async function fetchIntegrationStatus(token: string): Promise<IntegrationStatus> {
  const res = await fetch('/api/integrations/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse<IntegrationStatus>(res);
}

export async function fetchCronJobs(token: string): Promise<{ jobs: CronJobItem[] }> {
  const res = await fetch('/api/integrations/cronjob/jobs', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse<{ jobs: CronJobItem[] }>(res);
}

export async function registerCronJobMonitor(
  token: string,
  intervalMinutes: number
): Promise<{ created: boolean; jobId?: number; monitoredUrl: string; intervalMinutes: number }> {
  const res = await fetch('/api/integrations/cronjob/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ intervalMinutes }),
  });
  return parseJsonResponse(res);
}

