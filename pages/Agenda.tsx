
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  ChevronLeft, ChevronRight, Users, Calendar as CalendarIcon, 
  Search, Sun, Moon, Sunrise, 
  MapPin, Clock, LayoutGrid, List, Filter, AlertTriangle
} from 'lucide-react';
import { Badge, Button, StatusChip } from '../components/UI';
import { Status, Turno, Session, Instructor, InstructorActivity, Area } from '../types';

type ViewMode = 'day' | 'week' | 'list';

interface AgendaProps {
  sessions: Session[];
  setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
  instructors: Instructor[];
  activities?: InstructorActivity[];
}

const slugify = (str: string) => 
  str.toLowerCase()
     .normalize("NFD")
     .replace(/[\u0300-\u036f]/g, "")
     .replace(/[^a-z0-9]/g, "")
     .trim();

export const Agenda: React.FC<AgendaProps> = ({ sessions, setSessions, instructors, activities = [] }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArea, setSelectedArea] = useState<Area | 'TODOS'>('TODOS');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isScrollingInternal = useRef(false);

  // Inicializa a data com base na primeira sessão disponível
  useEffect(() => {
    if (sessions.length > 0) {
      const firstDateStr = sessions[0].data;
      if (firstDateStr) {
        const targetDate = new Date(firstDateStr + 'T12:00:00');
        if (!isNaN(targetDate.getTime())) {
          setCurrentDate(targetDate);
        }
      }
    }
  }, [sessions]);

  const getISODate = (d: Date) => d.toISOString().split('T')[0];

  const isMatchInstructor = (inst: Instructor, session: Session) => {
    if (session.instrutorId === inst.id) return true;
    if (!session.instrutor) return false;
    return slugify(session.instrutor) === slugify(inst.nome);
  };

  // Gera uma janela de 14 dias (7 antes, 7 depois) para permitir rolagem
  const weekDays = useMemo(() => {
    const days = [];
    const base = new Date(currentDate);
    // Ajustamos para começar na segunda-feira da semana atual
    const day = base.getDay();
    const diff = base.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(base.setDate(diff));

    for (let i = -7; i < 14; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      if (d.getDay() !== 0) days.push(d); // Pula domingos
    }
    return days;
  }, [currentDate]);

  // Sincroniza o Scroll com a Data do Header
  const handleScroll = () => {
    if (!scrollContainerRef.current || isScrollingInternal.current) return;
    
    const container = scrollContainerRef.current;
    const scrollLeft = container.scrollLeft;
    const itemWidth = 220; // Largura da coluna definida no th
    const index = Math.round(scrollLeft / itemWidth);
    
    if (weekDays[index]) {
      const newDate = weekDays[index];
      if (getISODate(newDate) !== getISODate(currentDate)) {
        setCurrentDate(new Date(newDate));
      }
    }
  };

  const navigateDate = (dir: 'prev' | 'next') => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const itemWidth = 220;
    const move = dir === 'next' ? itemWidth * 3 : -itemWidth * 3;
    
    isScrollingInternal.current = true;
    container.scrollBy({ left: move, behavior: 'smooth' });
    
    setTimeout(() => {
      isScrollingInternal.current = false;
    }, 600);
  };

  const getTurnoConfig = (turno: Turno) => {
    switch (turno) {
      case Turno.MANHA: return { icon: <Sunrise size={10} />, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' };
      case Turno.TARDE: return { icon: <Sun size={10} />, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' };
      case Turno.NOITE: return { icon: <Moon size={10} />, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-200' };
      default: return { icon: <Clock size={10} />, color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-200' };
    }
  };

  const availableAreas = useMemo(() => {
    const areas = instructors.map(i => i.area);
    const unique = Array.from(new Set(areas)).sort();
    return unique.map(area => ({
      name: area,
      count: instructors.filter(i => i.area === area).length
    }));
  }, [instructors]);

  const filteredInstructors = useMemo(() => {
    return instructors.filter(i => {
      const matchesSearch = i.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           i.area.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesArea = selectedArea === 'TODOS' || i.area === selectedArea;
      return matchesSearch && matchesArea;
    }).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [instructors, searchTerm, selectedArea]);

  const SessionCard: React.FC<{ s: Session }> = ({ s }) => {
    const cfg = getTurnoConfig(s.turno);
    const hasError = s.status === Status.CONFLITO || s.status === Status.MULTI_TURMA || s.status === Status.UNMAPPED_SHIFT;
    
    return (
      <div className={`group relative p-4 rounded-[1.5rem] bg-white border transition-all duration-300 animate-in fade-in zoom-in-95 ${
        hasError ? 'border-rose-200 shadow-rose-100 shadow-lg ring-2 ring-rose-50' : 'border-slate-100 shadow-sm hover:shadow-2xl hover:border-indigo-200'
      }`}>
        <div className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${hasError ? 'bg-rose-500' : 'bg-indigo-400'}`} />
        <div className="flex items-center justify-between mb-3">
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color} text-[8px] font-black uppercase tracking-wider`}>
            {cfg.icon} {s.turno}
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg">
             <Clock size={10} className="text-slate-400" />
             <span className="text-[9px] font-black text-slate-700">{s.inicio}</span>
          </div>
        </div>
        <div className="flex justify-between items-start gap-2">
          <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-tighter leading-tight mb-1 truncate">{s.turmas[0]}</h4>
          {hasError && <AlertTriangle size={14} className="text-rose-500 animate-pulse shrink-0" />}
        </div>
        <p className="text-[9px] font-bold text-slate-400 uppercase leading-snug line-clamp-1 mb-3">{s.unidadeCurricular}</p>
        <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-auto">
          <div className="flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-slate-400">
            <MapPin size={10} className="text-indigo-400" />
            <span className="truncate max-w-[60px]">{s.ambiente || 'S/ AMB'}</span>
          </div>
          <StatusChip status={s.status} />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-12 pb-40">
      {/* HEADER DE NAVEGAÇÃO */}
      <div className="flex flex-wrap items-center gap-6 animate-in fade-in duration-1000">
        <div className="bg-slate-100/50 p-2 rounded-full border border-slate-200 flex items-center shadow-sm">
          <button onClick={() => setViewMode('week')} className={`flex items-center gap-3 px-8 py-3 rounded-full text-[11px] font-black uppercase tracking-widest transition-all ${viewMode === 'week' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400'}`}>
            <LayoutGrid size={16} /> Semana
          </button>
          <button onClick={() => setViewMode('list')} className={`flex items-center gap-3 px-8 py-3 rounded-full text-[11px] font-black uppercase tracking-widest transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400'}`}>
            <List size={16} /> Lista
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={() => navigateDate('prev')} className="w-12 h-12 bg-white border border-slate-100 rounded-full flex items-center justify-center text-slate-400 shadow-sm hover:shadow-md hover:bg-slate-50 transition-all active:scale-90">
            <ChevronLeft size={20} />
          </button>
          <div className="relative group">
            <div className="bg-white border-2 border-slate-100 rounded-[1.8rem] px-8 py-3 shadow-sm flex items-center gap-4 hover:border-indigo-200 transition-all cursor-pointer">
               <span className="text-sm font-black text-slate-800 tracking-tight">{currentDate.toLocaleDateString('pt-BR')}</span>
               <CalendarIcon size={18} className="text-indigo-500" />
               <input type="date" className="absolute inset-0 opacity-0 cursor-pointer" value={getISODate(currentDate)} onChange={(e) => setCurrentDate(new Date(e.target.value + 'T12:00:00'))} />
            </div>
          </div>
          <button onClick={() => navigateDate('next')} className="w-12 h-12 bg-white border border-slate-100 rounded-full flex items-center justify-center text-slate-400 shadow-sm hover:shadow-md hover:bg-slate-50 transition-all active:scale-90">
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="relative flex-1 min-w-[300px]">
           <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
           <input type="text" placeholder="Pesquisar docente..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-white border-2 border-slate-100 rounded-[1.8rem] pl-14 pr-8 py-3 text-sm font-medium outline-none focus:border-indigo-400 transition-all shadow-sm" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <button onClick={() => setSelectedArea('TODOS')} className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border ${selectedArea === 'TODOS' ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500'}`}>
          Todos ({instructors.length})
        </button>
        {availableAreas.map(area => (
          <button key={area.name} onClick={() => setSelectedArea(area.name as Area)} className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border flex items-center gap-3 ${selectedArea === area.name ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500'}`}>
            {area.name} <span className="opacity-50 text-[8px]">{area.count}</span>
          </button>
        ))}
      </div>

      {/* GRID DA AGENDA COM SNAP SCROLLING */}
      <div className="relative bg-white rounded-[3.5rem] border border-slate-200 shadow-2xl overflow-hidden">
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory"
        >
          <table className="w-full text-left border-separate border-spacing-0 table-fixed">
            <thead className="bg-white/90 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-100">
              <tr>
                <th className="w-[280px] px-10 py-12 sticky left-0 bg-white/95 z-50 border-r border-slate-100 shadow-[10px_0_30px_-15px_rgba(0,0,0,0.05)]">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200">
                      <Users size={22} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-slate-900 uppercase tracking-[0.25em] block mb-1">Docentes</span>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Grade PCP</span>
                    </div>
                  </div>
                </th>
                {weekDays.map((date, idx) => {
                  const isToday = getISODate(date) === getISODate(new Date());
                  const isCurrent = getISODate(date) === getISODate(currentDate);
                  return (
                    <th key={idx} className="w-[220px] px-6 py-12 border-r border-slate-100 text-center align-middle snap-start">
                      <p className={`text-[9px] font-black uppercase tracking-[0.2em] mb-4 transition-colors ${isToday ? 'text-indigo-600' : isCurrent ? 'text-slate-900' : 'text-slate-400 opacity-60'}`}>
                        {date.toLocaleDateString('pt-BR', { weekday: 'long' })}
                      </p>
                      <div className="flex items-center justify-center gap-3">
                         <div className={`w-12 h-12 flex items-center justify-center rounded-full transition-all duration-500 ${isToday ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100 scale-110' : isCurrent ? 'bg-slate-100 text-slate-900' : 'bg-transparent text-slate-900'}`}>
                           <span className="text-2xl font-black tracking-tighter leading-none">{date.getDate()}</span>
                         </div>
                         <div className="h-8 w-px bg-slate-100 mx-1" />
                         <span className={`text-[11px] font-black uppercase tracking-widest ${isToday ? 'text-indigo-600' : 'text-slate-400'}`}>
                           {date.toLocaleDateString('pt-BR', { month: 'short' })}
                         </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInstructors.map(inst => (
                <tr key={inst.id} className="group hover:bg-slate-50/40 transition-all duration-300">
                  <td className="px-10 py-10 sticky left-0 bg-white group-hover:bg-white/95 z-20 border-r border-slate-100 shadow-[10px_0_30px_-15px_rgba(0,0,0,0.04)] backdrop-blur-md">
                    <div className="flex items-center gap-5">
                      <div className={`w-14 h-14 rounded-[1.5rem] flex items-center justify-center font-black text-sm shadow-sm ${inst.tipoContrato === 'MENSALISTA' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {inst.nome.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-[11px] font-black text-slate-800 uppercase tracking-tighter leading-none mb-1.5 truncate group-hover:text-indigo-600 transition-colors">
                          {inst.nome}
                        </p>
                        <Badge color="slate" className="scale-75 origin-left opacity-60">{inst.area}</Badge>
                      </div>
                    </div>
                  </td>
                  {weekDays.map((date, idx) => {
                    const isoDateStr = getISODate(date);
                    const daySessions = sessions.filter(s => s.data === isoDateStr && isMatchInstructor(inst, s));
                    const dayActivities = activities.filter(a => a.instructorId === inst.id && a.date === isoDateStr);
                    
                    return (
                      <td key={idx} className="p-4 border-r border-slate-50 align-top snap-start">
                        <div className="min-h-[160px] flex flex-col gap-4">
                          {daySessions.map(s => <SessionCard key={s.id} s={s} />)}
                          {daySessions.length === 0 && dayActivities.length === 0 && (
                            <div className="flex-1 rounded-[1.5rem] border-2 border-dashed border-slate-50 group-hover:border-slate-100 transition-colors duration-500" />
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};
