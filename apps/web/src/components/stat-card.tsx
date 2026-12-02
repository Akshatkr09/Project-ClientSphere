import type { LucideIcon } from 'lucide-react';
export function StatCard({label,value,change,icon:Icon,tone='blue'}:{label:string;value:string;change:string;icon:LucideIcon;tone?:'blue'|'violet'|'amber'|'green'}) {
 const tones={blue:'bg-blue-50 text-blue-700',violet:'bg-violet-50 text-violet-700',amber:'bg-amber-50 text-amber-700',green:'bg-emerald-50 text-emerald-700'};
 return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/60"><div className="flex items-start justify-between"><span className="text-[12px] font-medium text-slate-500">{label}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}><Icon size={17}/></span></div><div className="mt-3 text-[27px] font-semibold tracking-tight text-slate-900">{value}</div><div className="mt-2 text-[11px] text-emerald-700">↗ {change}</div></div>;
}
