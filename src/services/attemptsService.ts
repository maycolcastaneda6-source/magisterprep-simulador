import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Cuadernillo, ExamAttempt, OptionKey } from '../types/exam';

const LOCAL_ATTEMPTS_KEY = 'magisterprep_attempts_v1';
const LOCAL_CUSTOM_EXAMS_KEY = 'magisterprep_custom_cuadernillos_v1';

function sanitizeIdForFirestore(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `cuadernillo-${Date.now()}`;
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.uid || !user.email) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  const safeName = (user.displayName || user.email.split('@')[0] || 'Docente').slice(0, 120);
  const safeEmail = user.email.slice(0, 200);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.displayName !== safeName || data.email !== safeEmail) {
        await updateDoc(userRef, {
          displayName: safeName,
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function loadLocalAttempts(): ExamAttempt[] {
  try {
    const raw = localStorage.getItem(LOCAL_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ExamAttempt[];
  } catch {
    return [];
  }
}

export function saveLocalAttempt(attempt: ExamAttempt): ExamAttempt[] {
  const existing = loadLocalAttempts();
  const next = [{ ...attempt, origen: 'local' as const }, ...existing].slice(0, 100);
  try {
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteLocalAttempt(attemptId: string): ExamAttempt[] {
  const existing = loadLocalAttempts();
  const next = existing.filter((a) => a.id !== attemptId);
  try {
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export async function fetchUserAttempts(uid: string): Promise<ExamAttempt[]> {
  const attemptsPath = `users/${uid}/attempts`;
  try {
    const q = query(
      collection(db, attemptsPath),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        cuadernilloId: String(data.cuadernilloId),
        cuadernilloTitulo: String(data.cuadernilloTitulo),
        anio: Number(data.anio),
        bloque: String(data.bloque),
        especialidad: String(data.especialidad),
        modo: data.modo === 'practica' ? 'practica' : 'simulacro',
        puntajeObtenido: Number(data.puntajeObtenido),
        puntajeTotal: Number(data.puntajeTotal),
        totalPreguntas: Number(data.totalPreguntas),
        correctas: Number(data.correctas),
        incorrectas: Number(data.incorrectas),
        omitidas: Number(data.omitidas),
        porcentajeAcierto: Number(data.porcentajeAcierto),
        tiempoUtilizadoSegundos: Number(data.tiempoUtilizadoSegundos),
        duracionTotalSegundos: Number(data.duracionTotalSegundos),
        respuestasUsuario: (data.respuestasUsuario || {}) as Record<string, OptionKey>,
        marcadas: Array.isArray(data.marcadas) ? (data.marcadas as string[]) : [],
        completadoEnISO: String(data.completadoEnISO),
        origen: 'cloud',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, attemptsPath);
  }
}

export async function saveCloudAttempt(user: User, attempt: ExamAttempt): Promise<ExamAttempt> {
  await ensureUserProfile(user);

  const attemptId = sanitizeIdForFirestore(attempt.id);
  const attemptsPath = `users/${user.uid}/attempts/${attemptId}`;
  const attemptRef = doc(db, 'users', user.uid, 'attempts', attemptId);

  const payload = {
    userId: user.uid,
    cuadernilloId: sanitizeIdForFirestore(attempt.cuadernilloId),
    cuadernilloTitulo: attempt.cuadernilloTitulo.slice(0, 200),
    anio: Math.round(attempt.anio),
    bloque: attempt.bloque.slice(0, 120),
    especialidad: attempt.especialidad.slice(0, 120),
    modo: attempt.modo,
    puntajeObtenido: Math.round(attempt.puntajeObtenido * 100) / 100,
    puntajeTotal: Math.round(attempt.puntajeTotal * 100) / 100,
    totalPreguntas: Math.round(attempt.totalPreguntas),
    correctas: Math.round(attempt.correctas),
    incorrectas: Math.round(attempt.incorrectas),
    omitidas: Math.round(attempt.omitidas),
    porcentajeAcierto: Math.round(attempt.porcentajeAcierto * 10) / 10,
    tiempoUtilizadoSegundos: Math.max(0, Math.round(attempt.tiempoUtilizadoSegundos)),
    duracionTotalSegundos: Math.max(1, Math.round(attempt.duracionTotalSegundos)),
    respuestasUsuario: attempt.respuestasUsuario,
    marcadas: attempt.marcadas.slice(0, 200),
    completadoEnISO: attempt.completadoEnISO.slice(0, 40),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(attemptRef, payload);
    return {
      ...attempt,
      id: attemptId,
      userId: user.uid,
      origen: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, attemptsPath);
  }
}

export async function deleteCloudAttempt(uid: string, attemptId: string): Promise<void> {
  const safeId = sanitizeIdForFirestore(attemptId);
  const attemptPath = `users/${uid}/attempts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'attempts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, attemptPath);
  }
}

export function loadCustomCuadernillos(): Cuadernillo[] {
  try {
    const raw = localStorage.getItem(LOCAL_CUSTOM_EXAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Cuadernillo[];
  } catch {
    return [];
  }
}

export function saveCustomCuadernillo(cuadernillo: Cuadernillo): Cuadernillo[] {
  const safeCuadernillo: Cuadernillo = {
    ...cuadernillo,
    id: sanitizeIdForFirestore(cuadernillo.id),
  };
  const existing = loadCustomCuadernillos().filter((c) => c.id !== safeCuadernillo.id);
  const next = [safeCuadernillo, ...existing];
  try {
    localStorage.setItem(LOCAL_CUSTOM_EXAMS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeCustomCuadernillo(cuadernilloId: string): Cuadernillo[] {
  const existing = loadCustomCuadernillos();
  const next = existing.filter((c) => c.id !== cuadernilloId);
  try {
    localStorage.setItem(LOCAL_CUSTOM_EXAMS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
