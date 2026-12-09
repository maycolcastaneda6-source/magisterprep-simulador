import { useState, type ChangeEvent } from 'react';
import { Check, Copy, Download, PlusCircle, Trash2, Upload } from 'lucide-react';
import { validateCuadernilloJson } from '../data/catalog';
import type { Cuadernillo } from '../types/exam';

interface SchemaArchitectureViewProps {
  embedded?: boolean;
  customCuadernillos: Cuadernillo[];
  onImportCuadernillo: (cuadernillo: Cuadernillo) => void;
  onDeleteCustomCuadernillo: (id: string) => void;
  onStartCuadernillo: (cuadernillo: Cuadernillo) => void;
}

const EXAMPLE_JSON = `{
  "id": "nombramiento-2025-ejemplo",
  "titulo": "Nombramiento Docente 2025 · Bloque Común (Ejemplo)",
  "descripcion": "Cuadernillo modelo escalable para incorporar nuevas especialidades y años sin modificar la lógica de la aplicación.",
  "anio": 2025,
  "proceso": "Nombramiento",
  "especialidad": "Todas las especialidades",
  "nivel": "Todos los niveles",
  "bloque": "Bloque Común",
  "duracionMinutos": 20,
  "puntajeTotal": 200,
  "preguntas": [
    {
      "id": "ej-01",
      "numero": 1,
      "area": "Evaluación Formativa",
      "enunciado": "Durante el desarrollo de un proyecto, un docente devuelve los avances con preguntas que orientan al estudiante a detectar por sí mismo qué mejorar. ¿Qué tipo de retroalimentación aplica?",
      "opciones": {
        "A": "Retroalimentación elemental.",
        "B": "Retroalimentación por descubrimiento o reflexión.",
        "C": "Retroalimentación incorrecta.",
        "D": "Evaluación sumativa de cierre."
      },
      "respuestaCorrecta": "B",
      "retroalimentacion": "La retroalimentación por descubrimiento guía al estudiante mediante preguntas abiertas para que analice su desempeño y construya estrategias de mejora autónoma."
    }
  ]
}`;

export function SchemaArchitectureView({
  embedded = false,
  customCuadernillos,
  onImportCuadernillo,
  onDeleteCustomCuadernillo,
  onStartCuadernillo,
}: SchemaArchitectureViewProps) {
  const [jsonInput, setJsonInput] = useState(EXAMPLE_JSON);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EXAMPLE_JSON);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([EXAMPLE_JSON], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cuadernillo_plantilla.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setJsonInput(reader.result);
        setImportError(null);
        setImportSuccess(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportSubmit = () => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = JSON.parse(jsonInput);
      const validation = validateCuadernilloJson(parsed);
      if (!validation.valid || !validation.data) {
        setImportError(validation.error || 'El JSON no cumple con el esquema requerido.');
        return;
      }
      onImportCuadernillo(validation.data);
      setImportSuccess(
        `Cuadernillo "${validation.data.titulo}" agregado al catálogo (${validation.data.preguntas.length} preguntas).`
      );
    } catch (err) {
      setImportError(
        err instanceof Error ? `Error de sintaxis JSON: ${err.message}` : 'JSON inválido.'
      );
    }
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-8'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10'
      }
    >
      {!embedded && (
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Arquitectura modular y esquema JSON escalable
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
            Cada examen se almacena como un archivo JSON desacoplado con metadatos de año, especialidad, bloque y arreglo de reactivos. Puedes agregar nuevos cuadernillos sin modificar la lógica del motor evaluador.
          </p>
        </div>
      )}

      {/* Architecture Layers */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-blue-700 mb-2">01. Capa de Datos JSON</p>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Cuadernillos independientes
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Cada archivo JSON define <span className="font-mono text-xs">id</span>, <span className="font-mono text-xs">anio</span>, <span className="font-mono text-xs">bloque</span>, <span className="font-mono text-xs">duracionMinutos</span> y el arreglo <span className="font-mono text-xs">preguntas</span> con alternativas A–D y retroalimentación pedagógica.
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-blue-700 mb-2">02. Motor de Evaluación</p>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Estado único en cliente
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Un estado centralizado gestiona <span className="font-mono text-xs">respuestasUsuario</span>, <span className="font-mono text-xs">marcadas</span>, <span className="font-mono text-xs">modo</span> (Simulacro o Práctica) y el cronómetro regresivo sincronizado con el navegador numérico.
          </p>
        </div>

        <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-blue-700 mb-2">03. Persistencia Híbrida</p>
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Firestore y respaldo local
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Al finalizar o agotarse el tiempo, los intentos se guardan de forma inmutable en Firestore para usuarios autenticados y en <span className="font-mono text-xs">localStorage</span> para práctica inmediata.
          </p>
        </div>
      </section>

      {/* Interactive Schema & Importer Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 flex flex-col shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Esquema JSON estándar</h2>
              <p className="text-xs text-slate-500">Estructura base compatible con el validador de la plataforma</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar plantilla</span>
              </button>
            </div>
          </div>

          <pre className="flex-1 bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{EXAMPLE_JSON}</code>
          </pre>
        </div>

        <div className="lg:col-span-6 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 flex flex-col shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Importar nuevo cuadernillo</h2>
              <p className="text-xs text-slate-500">Sube un archivo .json o edita el contenido para añadirlo al catálogo</p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>Subir .json</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            rows={15}
            aria-label="Contenido JSON del cuadernillo"
            className="w-full flex-1 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-900 focus:outline-none focus:border-blue-600 mb-4"
          />

          {importError && (
            <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
              {importError}
            </div>
          )}

          {importSuccess && (
            <div className="mb-4 p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800">
              {importSuccess}
            </div>
          )}

          <button
            type="button"
            onClick={handleImportSubmit}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Validar y añadir al catálogo</span>
          </button>
        </div>
      </section>

      {/* Imported Custom Cuadernillos */}
      {customCuadernillos.length > 0 && (
        <section className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 space-y-4 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Cuadernillos importados por ti ({customCuadernillos.length})
          </h2>
          <div className="divide-y divide-slate-200">
            {customCuadernillos.map((c) => (
              <div
                key={c.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.titulo}</p>
                  <p className="text-xs text-slate-500">
                    {c.anio} · {c.bloque} · {c.preguntas.length} preguntas · {c.duracionMinutos} min
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartCuadernillo(c)}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    Iniciar Examen
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomCuadernillo(c.id)}
                    aria-label={`Eliminar cuadernillo ${c.titulo}`}
                    className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
