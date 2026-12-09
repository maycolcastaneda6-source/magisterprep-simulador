import { BookOpen, Compass, Cpu, GraduationCap, Lightbulb } from 'lucide-react';

export function getBlockTheme(bloque: string) {
  const normalized = bloque.toLowerCase();
  if (normalized.includes('común') || normalized.includes('comun')) {
    return {
      gradient: 'from-[#1E3A8A] to-[#3B82F6]',
      badgeClass: 'bg-blue-50 text-blue-800 border border-blue-200/80',
      softBgClass: 'bg-blue-50/70 text-blue-800 border-blue-200/80',
      Icon: Compass,
    };
  }
  if (normalized.includes('primaria')) {
    return {
      gradient: 'from-[#065F46] to-[#10B981]',
      badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200/80',
      softBgClass: 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80',
      Icon: GraduationCap,
    };
  }
  if (normalized.includes('innovación') || normalized.includes('innovacion')) {
    return {
      gradient: 'from-[#92400E] to-[#F59E0B]',
      badgeClass: 'bg-amber-50 text-amber-900 border border-amber-200/80',
      softBgClass: 'bg-amber-50/70 text-amber-900 border-amber-200/80',
      Icon: Lightbulb,
    };
  }
  if (normalized.includes('ept') || normalized.includes('trabajo')) {
    return {
      gradient: 'from-[#9A3412] to-[#F59E0B]',
      badgeClass: 'bg-orange-50 text-orange-900 border border-orange-200/80',
      softBgClass: 'bg-orange-50/70 text-orange-900 border-orange-200/80',
      Icon: Cpu,
    };
  }
  return {
    gradient: 'from-slate-800 to-slate-600',
    badgeClass: 'bg-slate-100 text-slate-800 border border-slate-200',
    softBgClass: 'bg-slate-100/80 text-slate-800 border-slate-200/80',
    Icon: BookOpen,
  };
}
