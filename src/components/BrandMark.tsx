interface BrandMarkProps {
  size?: 'sm' | 'lg';
}

export function BrandMark({ size = 'sm' }: BrandMarkProps) {
  const isLarge = size === 'lg';

  return (
    <span className="inline-flex items-center gap-3 select-none">
      <img
        src="/assets/aistudio/ProSkill_Academy_Logo_sin_metadatos_e3c52a6b.png"
        alt="Logo de ProSkill Academy"
        className={`${
          isLarge ? 'w-12 h-12' : 'w-10 h-10'
        } rounded-full object-cover shrink-0 bg-slate-950 ring-1 ring-amber-600/40 shadow-xs`}
      />
      <span className="flex flex-col text-left leading-none">
        <span
          className={`font-brand font-bold tracking-tight text-slate-900 ${
            isLarge ? 'text-xl sm:text-2xl' : 'text-[17px]'
          }`}
        >
          ProSkill
        </span>
        <span
          className={`font-brand font-semibold tracking-[0.08em] text-amber-800 ${
            isLarge ? 'text-xs sm:text-sm mt-0.5' : 'text-[11px] mt-0.5'
          }`}
        >
          Academy
        </span>
      </span>
    </span>
  );
}
