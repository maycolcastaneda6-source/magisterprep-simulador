import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Search } from 'lucide-react';
import type { Cuadernillo, ExamAttempt } from '../types/exam';

interface CatalogViewProps {
  cuadernillos: Cuadernillo[];
  attempts: ExamAttempt[];
  onSelectCuadernillo: (cuadernillo: Cuadernillo) => void;
  onOpenHistory: () => void;
}

export function CatalogView({
  cuadernillos,
  attempts,
  onSelectCuadernillo,
  onOpenHistory,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('todos');
  const [selectedBlock, setSelectedBlock] = useState<string>('todos');
  const [heroImageError, setHeroImageError] = useState(false);

  const years = useMemo(() => {
    const uniqueYears = Array.from(new Set(cuadernillos.map((c) => c.anio))).sort((a, b) => b - a);
    return uniqueYears;
  }, [cuadernillos]);

  const blocks = useMemo(() => {
    return Array.from(new Set(cuadernillos.map((c) => c.bloque)));
  }, [cuadernillos]);

  const totalQuestions = useMemo(
    () => cuadernillos.reduce((acc, c) => acc + c.preguntas.length, 0),
    [cuadernillos]
  );

  const latestAttemptByExam = useMemo(() => {
    const map = new Map<string, ExamAttempt>();
    for (const attempt of attempts) {
      if (!map.has(attempt.cuadernilloId)) {
        map.set(attempt.cuadernilloId, attempt);
      }
    }
    return map;
  }, [attempts]);

  const filteredCuadernillos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cuadernillos
      .filter((c) => {
        if (selectedYear !== 'todos' && String(c.anio) !== selectedYear) return false;
        if (selectedBlock !== 'todos' && c.bloque !== selectedBlock) return false;
        if (!q) return true;
        return (
          c.titulo.toLowerCase().includes(q) ||
          c.descripcion.toLowerCase().includes(q) ||
          c.especialidad.toLowerCase().includes(q) ||
          c.bloque.toLowerCase().includes(q) ||
          String(c.anio).includes(q)
        );
      })
      .sort((a, b) => b.anio - a.anio);
  }, [cuadernillos, searchQuery, selectedYear, selectedBlock]);

  const scrollToCatalog = () => {
    const el = document.getElementById('catalogo-cuadernillos');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B172A] border border-slate-800/70 min-h-[380px] sm:min-h-[420px] lg:min-h-[450px] flex items-center">
        {/* Right-aligned Photo Layer with Exact Aspect Masking */}
        {!heroImageError && (
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-y-0 right-0 h-full aspect-[1365/768] pointer-events-none select-none"
          >
            <img
              src="/assets/aistudio/Gemini_Generated_Image_g1qrvvg1qrvvg1qr_5ae6d0f2.jpeg"
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroImageError(true)}
              className="w-full h-full object-cover object-center"
            />
            {/* Seamless left fade covering source text region */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B172A] from-[37%] via-[#0B172A]/85 via-[44%] to-transparent to-[58%]" />
            {/* Upper-left soft shield over headline region above the laptop */}
            <div className="absolute top-0 left-0 right-0 h-[48%] bg-gradient-to-r from-[#0B172A] from-[43%] via-[#0B172A]/75 via-[49%] to-transparent to-[56%]" />
          </div>
        )}

        {/* Extra tablet contrast fade so foreground text stays crisp on md viewports */}
        <div
          aria-hidden="true"
          className="hidden md:block lg:hidden absolute inset-0 bg-gradient-to-r from-[#0B172A] from-45% via-[#0B172A]/80 via-65% to-transparent pointer-events-none"
        />

        {/* Foreground Interactive Content */}
        <div className="relative z-10 w-full max-w-2xl p-7 sm:p-10 lg:p-12 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-amber-200/95 tracking-wide">
              Preparación Docente · Nombramiento y Contrato
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-white leading-[1.1] text-balance">
              Simuladores de examen docente
            </h1>
            <p className="text-base sm:text-xl font-medium text-slate-200 leading-snug">
              Con casuística y retroalimentación
            </p>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Modo Simulacro con cronómetro regresivo</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Modo Práctica con explicación pedagógica</span>
            </li>
            <li className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Casos prácticos y cuadernillos 2018–2024</span>
            </li>
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-gradient-to-r from-[#F2DFC0] to-[#DFC194] hover:from-[#F6E8CE] hover:to-[#E6CBA1] rounded-lg transition-all shadow-sm whitespace-nowrap"
            >
              <span>Entrenar Ahora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white border border-white/20 hover:border-white/35 bg-white/5 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Revisar mis intentos</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Summary Strip (Full Width Below Hero Split) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 bg-white border border-slate-200 rounded-xl p-6">
        <div>
          <p className="text-xs text-slate-500 mb-1">Cuadernillos activos</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{cuadernillos.length}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-1">Reactivos comentados</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{totalQuestions}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-1">Ediciones cubiertas</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {years.length > 0 ? `${years[years.length - 1]}–${years[0]}` : '2024'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 mb-1">Intentos registrados</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{attempts.length}</p>
        </div>
      </section>

      {/* Catalog Filter & Grid Section */}
      <section id="catalogo-cuadernillos" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Catálogo de cuadernillos
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Filtra por año de convocatoria, bloque o especialidad para iniciar tu evaluación.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por año, tema o nivel..."
              aria-label="Buscar cuadernillos"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSelectedBlock('todos')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedBlock === 'todos'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos los bloques
            </button>
            {blocks.map((block) => (
              <button
                key={block}
                type="button"
                onClick={() => setSelectedBlock(block)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedBlock === block
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {block}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSelectedYear('todos')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedYear === 'todos'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos los años
            </button>
            {years.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(String(year))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  selectedYear === String(year)
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        </div>

        {/* Cards Grid */}
        {filteredCuadernillos.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <p className="text-base font-semibold text-slate-900 mb-1">
              No hay cuadernillos que coincidan con tu filtro
            </p>
            <p className="text-sm text-slate-600 mb-5">
              Prueba limpiando la búsqueda o seleccionando otro año o bloque temático.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedYear('todos');
                setSelectedBlock('todos');
              }}
              className="px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCuadernillos.map((item) => {
              const lastAttempt = latestAttemptByExam.get(item.id);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-slate-300"
                >
                  <div>
                    {/* Quiet Unboxed Text Metadata */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5 tabular-nums">
                      <span className="font-medium text-blue-700">{item.anio}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.bloque}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.proceso}</span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug mb-2">
                      {item.titulo}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-5">
                      {item.descripcion}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                      <span>
                        {item.preguntas.length} preguntas · {item.duracionMinutos} min
                      </span>
                      <span className="font-medium text-slate-700">
                        {item.puntajeTotal} pts
                      </span>
                    </div>

                    {lastAttempt && (
                      <p className="text-xs text-emerald-700 font-medium tabular-nums">
                        Último intento: {lastAttempt.puntajeObtenido}/{lastAttempt.puntajeTotal} pts ({lastAttempt.porcentajeAcierto}%)
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectCuadernillo(item)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Iniciar Examen</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
