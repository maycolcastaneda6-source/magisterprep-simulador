import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Search } from 'lucide-react';
import type { Cuadernillo, ExamAttempt } from '../types/exam';

interface CatalogViewProps {
  cuadernillos: Cuadernillo[];
  attempts: ExamAttempt[];
  onSelectCuadernillo: (cuadernillo: Cuadernillo) => void;
  onOpenHistory: () => void;
}

const HERO_SLIDES = [
  {
    src: '/assets/aistudio/Gemini_Generated_Image_g1qrvvg1qrvvg1qr_5ae6d0f2.jpeg',
    alt: 'Docente preparando examen en laptop y cuaderno de apuntes',
    imgClassName: 'absolute top-0 right-0 h-full w-[186%] max-w-none object-cover object-[100%_50%]',
  },
  {
    src: '/assets/aistudio/Teacher_studying_at_computer_b82ea6db_2K_5f5c43f8.jpg',
    alt: 'Docente estudiando en su laptop con libros de enseñanza y apuntes',
    imgClassName: 'absolute inset-0 w-full h-full object-cover object-[50%_38%]',
  },
] as const;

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
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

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
      {/* Hero Banner — Precise 50/50 Center Split */}
      <section className="grid grid-cols-1 md:grid-cols-2 rounded-2xl overflow-hidden bg-[#0B172A] border border-slate-800/70">
        {/* Left 50%: Editorial Content & Actions */}
        <div className="p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-amber-200/95 tracking-wide">
              Preparación Docente · Nombramiento y Contrato
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-bold tracking-tight text-white leading-[1.1] text-balance">
              Simuladores de examen docente
            </h1>
            <p className="text-base sm:text-lg font-medium text-slate-200 leading-snug">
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

        {/* Right 50%: Auto-Rotating Clean Photo Panel with Exact Center Division */}
        <div className="relative min-h-[260px] sm:min-h-[300px] md:min-h-[440px] lg:min-h-[460px] overflow-hidden border-t md:border-t-0 md:border-l border-amber-300/30 bg-slate-900">
          {!heroImageError ? (
            <>
              {HERO_SLIDES.map((slide, index) => (
                <div
                  key={slide.src}
                  aria-hidden={activeSlide !== index}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    activeSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageError(true)}
                    className={slide.imgClassName}
                  />
                </div>
              ))}

              {/* Subtle Slide Switcher */}
              <div className="absolute bottom-3.5 right-4 z-20 flex items-center gap-1.5 bg-slate-950/55 backdrop-blur-xs px-2.5 py-1.5 rounded-full">
                {HERO_SLIDES.map((slide, index) => (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Mostrar imagen ${index + 1} de ${HERO_SLIDES.length}`}
                    className={`h-1.5 rounded-full transition-all ${
                      activeSlide === index
                        ? 'w-5 bg-amber-300'
                        : 'w-1.5 bg-white/55 hover:bg-white/85'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-300">
              <BookOpen className="w-10 h-10 text-amber-300 mb-3" />
              <p className="text-sm font-medium">Banco de Cuadernillos Docentes</p>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Summary Strip (Full Width Below Hero Split) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 shadow-xs">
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-300/70 pb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Catálogo de cuadernillos
            </h2>
            <p className="text-sm text-slate-700 mt-1">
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
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white/80 backdrop-blur-[8px] border border-slate-200/70 rounded-lg w-fit">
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

          <div className="flex flex-wrap items-center gap-1 p-1 bg-white/80 backdrop-blur-[8px] border border-slate-200/70 rounded-lg w-fit">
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
          <div className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-12 text-center shadow-xs">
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
                  className="bg-white/[0.94] backdrop-blur-[8px] border border-slate-200/80 rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-slate-300 shadow-xs"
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
