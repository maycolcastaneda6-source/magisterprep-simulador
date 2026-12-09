import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Search,
} from 'lucide-react';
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

function getBlockTheme(bloque: string) {
  const normalized = bloque.toLowerCase();
  if (normalized.includes('común')) {
    return {
      gradient: 'from-[#1E3A8A] to-[#3B82F6]',
      badgeClass: 'bg-blue-50 text-blue-800 border border-blue-200/80',
      Icon: Compass,
    };
  }
  if (normalized.includes('primaria')) {
    return {
      gradient: 'from-[#065F46] to-[#10B981]',
      badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200/80',
      Icon: GraduationCap,
    };
  }
  if (normalized.includes('innovación')) {
    return {
      gradient: 'from-[#92400E] to-[#F59E0B]',
      badgeClass: 'bg-amber-50 text-amber-900 border border-amber-200/80',
      Icon: Lightbulb,
    };
  }
  if (normalized.includes('ept') || normalized.includes('trabajo')) {
    return {
      gradient: 'from-[#9A3412] to-[#F59E0B]',
      badgeClass: 'bg-orange-50 text-orange-900 border border-orange-200/80',
      Icon: Cpu,
    };
  }
  return {
    gradient: 'from-slate-800 to-slate-600',
    badgeClass: 'bg-slate-100 text-slate-800 border border-slate-200',
    Icon: BookOpen,
  };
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

  interface CuadernilloAttemptStats {
    count: number;
    latestAttempt: ExamAttempt;
    bestAttempt: ExamAttempt;
    hasCompleted: boolean;
  }

  const attemptStatsByExam = useMemo(() => {
    const grouped = new Map<string, ExamAttempt[]>();
    for (const attempt of attempts) {
      const list = grouped.get(attempt.cuadernilloId);
      if (list) {
        list.push(attempt);
      } else {
        grouped.set(attempt.cuadernilloId, [attempt]);
      }
    }

    const statsMap = new Map<string, CuadernilloAttemptStats>();
    for (const [cuadernilloId, list] of grouped.entries()) {
      const sorted = [...list].sort((a, b) => {
        const timeA = Date.parse(a.completadoEnISO || '') || 0;
        const timeB = Date.parse(b.completadoEnISO || '') || 0;
        return timeB - timeA;
      });
      const latestAttempt = sorted[0];
      const bestAttempt = sorted.reduce(
        (best, cur) => (cur.puntajeObtenido > best.puntajeObtenido ? cur : best),
        sorted[0]
      );
      const hasCompleted = sorted.some(
        (a) =>
          Boolean(a.completadoEnISO) &&
          !(a.correctas + a.incorrectas === 0 && a.omitidas > 0)
      );

      statsMap.set(cuadernilloId, {
        count: sorted.length,
        latestAttempt,
        bestAttempt,
        hasCompleted,
      });
    }
    return statsMap;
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
              const stats = attemptStatsByExam.get(item.id) ?? null;
              const theme = getBlockTheme(item.bloque);
              const BlockIcon = theme.Icon;

              return (
                <article
                  key={item.id}
                  className="bg-white/[0.94] backdrop-blur-[8px] border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:-translate-y-1 hover:shadow-md hover:border-slate-300 transition-all duration-200"
                >
                  {/* Color-coded Specialty Gradient Header */}
                  <div
                    className={`bg-gradient-to-r ${theme.gradient} px-5 py-3.5 flex items-center justify-between gap-3 text-white`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                        <BlockIcon className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-xs font-semibold tracking-wide truncate">
                        {item.bloque}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-white/85 whitespace-nowrap shrink-0">
                      {item.nivel}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      {/* Year, Process & Completion Status Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${theme.badgeClass}`}
                          >
                            {item.anio}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/80">
                            {item.proceso}
                          </span>
                        </div>

                        {stats && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                              stats.hasCompleted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/90'
                                : 'bg-amber-50 text-amber-800 border border-amber-200/90'
                            }`}
                          >
                            {stats.hasCompleted ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>Completado</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>En progreso</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 leading-snug mb-2 line-clamp-2 min-h-[3.1rem]">
                        {item.titulo}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 min-h-[3.9rem]">
                        {item.descripcion}
                      </p>
                    </div>

                    <div className="space-y-3.5 pt-2">
                      {/* Structured Metadata Bar with Icons */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <ListChecks className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{item.preguntas.length} preguntas</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{item.duracionMinutos} min</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 whitespace-nowrap">
                          <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{item.puntajeTotal} pts</span>
                        </span>
                      </div>

                      {/* Compact Score & Attempt Summary (only when user has >= 1 attempt) */}
                      {stats && (
                        <div
                          className={`rounded-xl px-3.5 py-2.5 border text-xs tabular-nums ${
                            stats.hasCompleted
                              ? 'bg-emerald-50/80 border-emerald-200/80 text-emerald-950'
                              : 'bg-amber-50/80 border-amber-200/80 text-amber-950'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">
                              Última nota:{' '}
                              <strong className="font-bold">
                                {stats.latestAttempt.puntajeObtenido} / {stats.latestAttempt.puntajeTotal} pts
                              </strong>{' '}
                              <span className="opacity-80">
                                ({stats.latestAttempt.porcentajeAcierto}%)
                              </span>
                            </span>
                            <span className="font-semibold whitespace-nowrap shrink-0">
                              {stats.count} {stats.count === 1 ? 'intento' : 'intentos'}
                            </span>
                          </div>
                          {stats.count > 1 && (
                            <p className="text-[11px] opacity-85 mt-1">
                              Mejor puntaje: {stats.bestAttempt.puntajeObtenido} / {stats.bestAttempt.puntajeTotal} pts ({stats.bestAttempt.porcentajeAcierto}%)
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectCuadernillo(item)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shadow-xs"
                      >
                        <span>
                          {stats
                            ? stats.hasCompleted
                              ? 'Volver a intentar'
                              : 'Continuar examen'
                            : 'Iniciar Examen'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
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
