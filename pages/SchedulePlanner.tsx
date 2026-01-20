
import React, { useState, useMemo, useRef } from 'react';
import { 
  Trash2, Plus, LayoutGrid, ChevronLeft, ChevronRight, 
  Repeat, ArrowLeft, Check, X, Search, MapPin, Calendar, Sparkles, Filter, Briefcase
} from 'lucide-react';
import { Card, Badge, Button } from '../components/UI';
import { Session, Instructor, TurmaCurso, Status, Turno, Area } from '../types';

interface SchedulePlannerProps {
  turmas: TurmaCurso[];
  instructors: Instructor[];
  sessions: Session[];
  setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
}

export const SchedulePlanner: React.FC<SchedulePlannerProps> = ({ turmas, instructors, sessions, setSessions }) => {
  const [selectedTurmaId, setSelectedTurmaId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  
  const [tempAlloc, setTempAlloc] = useState({ 
    instrutorId: '', 
    ucId: '', 
    ambiente: '',
    recorrencia: false 
  });

  const selectedTurma = useMemo(() => 
    turmas.find(t => t.id === selectedTurmaId), 
  [turmas, selectedTurmaId]);

  // Lógica de Geração de Slots com Intervalo de 20min após a 2ª aula
  const slots = useMemo(() => {
    if (!selectedTurma) return [];
    const [startH, startM] = selectedTurma.horarioInicio.split(':').map(Number);
    const [endH, endM] = selectedTurma.horarioFim.split(':').map(Number);
    let currentTotalMinutes = startH * 60 + startM;
    const endTotalMinutes = endH * 60 + endM;
    const calculatedSlots = [];
    let aulaCounter = 1;

    while (currentTotalMinutes + selectedTurma.horaAula <= endTotalMinutes) {
      const h = Math.floor(currentTotalMinutes / 60);
      const m = currentTotalMinutes % 60;
      const nextTotal = currentTotalMinutes + selectedTurma.horaAula;
      
      calculatedSlots.push({ 
        label: `${aulaCounter}ª Aula`, 
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} - ${String(Math.floor(nextTotal / 60)).padStart(2, '0')}:${String(nextTotal % 60).padStart(2, '0')}`,
        start: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      });
      
      currentTotalMinutes = nextTotal;
      // Aplica intervalo de 20 minutos após a segunda aula
      if (aulaCounter === 2) {
        currentTotalMinutes += 20;
      }
      aulaCounter++;
    }
    return calculatedSlots;
  }, [selectedTurma]);

  const allDays = useMemo(() => {
    if (!selectedTurma) return [];
    const days = [];
    const start = new Date(selectedTurma.dataInicio + 'T12:00:00');
    const end = new Date(selectedTurma.dataFim + 'T12:00:00');
    let curr = new Date(start);
    while (curr <= end) {
      if (curr.getDay() !== 0) days.push(new Date(curr));
      curr.setDate(curr.getDate() + 1);
    }
    return days;
  }, [selectedTurma]);

  // Filtro inteligente de instrutores baseado na área da turma e disponibilidade
  const suggestedInstructors = useMemo(() => {
    if (!selectedTurma) return [];
    return instructors.filter(inst => {
      const isSameArea = inst.area === selectedTurma.area;
      return isSameArea;
    }).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [instructors, selectedTurma]);

  const otherInstructors = useMemo(() => {
    if (!selectedTurma) return instructors;
    return instructors.filter(inst => inst.area !== selectedTurma.area)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [instructors, selectedTurma]);

  const toggleSlotSelection = (dateStr: string, slotIdx: number) => {
    const key = `${dateStr}|${slotIdx}`;
    setSelectedSlots(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleAllocateSelected = () => {
    if (!selectedTurma) return;
    const instructor = instructors.find(i => i.id === tempAlloc.instrutorId);
    const uc = selectedTurma.matriz.find(u => u.id === tempAlloc.ucId);
    
    let targetKeys = Array.from(selectedSlots);

    // Se a recorrência estiver ativa, replicamos para as próximas semanas
    if (tempAlloc.recorrencia) {
      const expandedKeys = new Set(selectedSlots);
      selectedSlots.forEach(key => {
        const [dateStr, slotIdx] = key.split('|');
        let currDate = new Date(dateStr + 'T12:00:00');
        const endDate = new Date(selectedTurma.dataFim + 'T12:00:00');
        
        // Pula de 7 em 7 dias até o fim da turma
        while (currDate <= endDate) {
          currDate.setDate(currDate.getDate() + 7);
          if (currDate <= endDate) {
            expandedKeys.add(`${currDate.toISOString().split('T')[0]}|${slotIdx}`);
          }
        }
      });
      targetKeys = Array.from(expandedKeys);
    }

    const newSessions: Session[] = targetKeys.map(key => {
      // FIX: Cast element to string explicitly
      const [dateStr, slotIdxStr] = (key as string).split('|');
      const slotIdx = parseInt(slotIdxStr);
      const slot = slots[slotIdx];
      const [inicio, fim] = slot.time.split(' - ');

      return {
        id: `sess-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        data: dateStr,
        inicio,
        fim,
        turno: selectedTurma.turno,
        turmas: [selectedTurma.nome],
        instrutor: instructor?.nome || null,
        instrutorId: instructor?.id,
        ambiente: tempAlloc.ambiente || 'SALA PENDENTE',
        unidadeCurricular: uc?.nome || 'UC PENDENTE',
        status: instructor ? Status.OK : Status.PENDENTE
      };
    });

    // Filtra sessões existentes para evitar duplicatas exatas no mesmo slot
    setSessions(prev => {
      const filteredPrev = prev.filter(p => 
        !targetKeys.some(tk => {
          // FIX: Cast element to string explicitly
          const [d, idxStr] = (tk as string).split('|');
          const idx = parseInt(idxStr);
          return p.data === d && p.inicio === slots[idx].start && p.turmas.includes(selectedTurma.nome);
        })
      );
      return [...filteredPrev, ...newSessions];
    });

    setSelectedSlots(new Set());
    setAllocationModalOpen(false);
    setTempAlloc(prev => ({ ...prev, recorrencia: false }));
  };

  if (!selectedTurmaId) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div>
            <h2 className="text-2xl font-black uppercase text-slate-800 dark:text-white tracking-tight">Planejador de Grade</h2>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Selecione uma turma para iniciar o planejamento</p>
          </div>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar turmas..." 
              className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-indigo-500 dark:text-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {turmas.filter(t => t.nome.toLowerCase().includes(searchTerm.toLowerCase())).map(turma => (
            <Card key={turma.id} className="hover:border-indigo-400 transition-all cursor-pointer group rounded-[2.5rem] p-8" onClick={() => setSelectedTurmaId(turma.id)}>
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100"><LayoutGrid size={28} /></div>
                <Badge color="indigo">{turma.area}</Badge>
              </div>
              <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight mb-3">{turma.nome}</h3>
              <div className="space-y-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <p className="flex items-center gap-2"><Sparkles size={12} className="text-indigo-500"/> Turno: <span className="text-slate-800 dark:text-slate-200">{turma.turno}</span></p>
                <p className="flex items-center gap-2"><Calendar size={12} className="text-indigo-500"/> Vigência: <span className="text-slate-800 dark:text-slate-200">{turma.dataInicio} - {turma.dataFim}</span></p>
              </div>
              <Button variant="primary" className="w-full mt-8 h-12 rounded-xl shadow-lg shadow-indigo-100">Abrir Planejador</Button>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-160px)] flex flex-col gap-6 animate-in fade-in duration-500">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between rounded-3xl shadow-sm shrink-0">
        <div className="flex items-center gap-6">
          <button onClick={() => setSelectedTurmaId(null)} className="w-12 h-12 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-2xl flex items-center justify-center text-slate-600 dark:text-slate-400 transition-all active:scale-90"><ArrowLeft size={24} /></button>
          <div>
            <h2 className="text-xl font-black uppercase text-slate-800 dark:text-white leading-none tracking-tight">{selectedTurma?.nome}</h2>
            <p className="text-[10px] font-black text-indigo-600 uppercase mt-2 tracking-widest">{selectedTurma?.area} • {selectedTurma?.turno}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {selectedSlots.size > 0 && (
            <Button variant="primary" className="rounded-2xl h-12 px-8 animate-in slide-in-from-right-4 shadow-xl shadow-indigo-100" onClick={() => setAllocationModalOpen(true)}>
              Alocar {selectedSlots.size} Aulas
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-x-auto no-scrollbar bg-slate-100 dark:bg-slate-950 rounded-[2.5rem] relative border border-slate-200 dark:border-slate-800">
        <div className="flex h-full p-6 gap-6 min-w-max">
          {allDays.map((date, dayIdx) => {
            const dateStr = date.toISOString().split('T')[0];
            return (
              <div key={dayIdx} className="w-[260px] flex flex-col gap-4">
                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center bg-white dark:bg-slate-900 shadow-sm">
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">{date.toLocaleDateString('pt-BR', { weekday: 'long' })}</p>
                  <p className="text-sm font-black text-slate-800 dark:text-white tracking-tighter">{date.toLocaleDateString('pt-BR')}</p>
                </div>
                
                <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
                  {slots.map((slot, sIdx) => {
                    const session = sessions.find(s => s.data === dateStr && s.inicio === slot.time.split(' - ')[0] && s.turmas.includes(selectedTurma?.nome || ''));
                    const isSelected = selectedSlots.has(`${dateStr}|${sIdx}`);

                    return (
                      <div 
                        key={sIdx}
                        onClick={() => !session && toggleSlotSelection(dateStr, sIdx)}
                        className={`p-5 rounded-2xl border-2 transition-all cursor-pointer min-h-[110px] flex flex-col justify-between group/slot ${
                          session 
                            ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-sm' 
                            : isSelected 
                              ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-500 shadow-lg shadow-indigo-100/50' 
                              : 'bg-white/60 dark:bg-slate-900/40 border-dashed border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{slot.label} • {slot.time}</span>
                          {session && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); setSessions(prev => prev.filter(s => s.id !== session.id)); }} 
                              className="text-slate-300 hover:text-rose-500 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                        {session ? (
                          <div className="mt-2">
                            <p className="text-[11px] font-black text-slate-800 dark:text-white uppercase leading-none truncate mb-1">{session.instrutor || 'DOCENTE PENDENTE'}</p>
                            <div className="flex items-center gap-2">
                              <Badge color="slate" className="scale-75 origin-left opacity-70">{session.unidadeCurricular}</Badge>
                              <MapPin size={10} className="text-indigo-400" />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center opacity-0 group-hover/slot:opacity-40 transition-opacity">
                            {isSelected ? <Check size={24} className="text-indigo-600" /> : <Plus size={20} />}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {allocationModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-md flex items-center justify-center p-6">
          <Card className="w-full max-w-xl p-10 animate-in zoom-in-95 duration-200 rounded-[3rem] shadow-3xl">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white"><Briefcase size={24}/></div>
                <h3 className="text-2xl font-black uppercase text-slate-800 dark:text-white tracking-tighter">Configurar Alocação</h3>
              </div>
              <button onClick={() => setAllocationModalOpen(false)} className="text-slate-400 hover:text-rose-500 transition-colors"><X size={32} /></button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Docente Alocado</label>
                <select 
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl px-5 py-4 text-sm font-black outline-none focus:border-indigo-500 dark:text-white transition-all"
                  value={tempAlloc.instrutorId}
                  onChange={(e) => setTempAlloc({...tempAlloc, instrutorId: e.target.value})}
                >
                  <option value="">Selecione um instrutor...</option>
                  <optgroup label="Sugestões da MesMA ÁREA">
                    {suggestedInstructors.map(inst => (
                      <option key={inst.id} value={inst.id}>⭐ {inst.nome}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Outras Áreas">
                    {otherInstructors.map(inst => (
                      <option key={inst.id} value={inst.id}>{inst.nome} ({inst.area})</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Unidade Curricular</label>
                <select 
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl px-5 py-4 text-sm font-black outline-none focus:border-indigo-500 dark:text-white transition-all"
                  value={tempAlloc.ucId}
                  onChange={(e) => setTempAlloc({...tempAlloc, ucId: e.target.value})}
                >
                  <option value="">Selecione a UC...</option>
                  {selectedTurma?.matriz.map(uc => (
                    <option key={uc.id} value={uc.id}>{uc.nome} ({uc.ch}h)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Ambiente / Sala</label>
                <div className="relative">
                  <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Ex: Sala 204 ou Lab TI"
                    className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl pl-14 pr-6 py-4 text-sm font-black outline-none focus:border-indigo-500 dark:text-white transition-all"
                    value={tempAlloc.ambiente}
                    onChange={(e) => setTempAlloc({...tempAlloc, ambiente: e.target.value})}
                  />
                </div>
              </div>

              <div className="p-5 bg-indigo-50 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100 dark:border-indigo-900/30">
                <label className="flex items-center gap-4 cursor-pointer">
                  <div className="relative">
                    <input 
                      type="checkbox" 
                      className="peer hidden"
                      checked={tempAlloc.recorrencia}
                      onChange={(e) => setTempAlloc({...tempAlloc, recorrencia: e.target.checked})}
                    />
                    <div className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer-checked:bg-indigo-600 transition-all after:content-[''] after:absolute after:top-1 after:left-1 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-tight">Ativar Recorrência Semanal</p>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Replica essas aulas nos mesmos dias até o fim da turma.</p>
                  </div>
                  <Repeat size={20} className={tempAlloc.recorrencia ? 'text-indigo-600 animate-spin-slow' : 'text-slate-300'} />
                </label>
              </div>

              <div className="pt-6 flex gap-4">
                <Button variant="ghost" className="flex-1 h-14 rounded-2xl" onClick={() => setAllocationModalOpen(false)}>Cancelar</Button>
                <Button variant="primary" className="flex-[2] h-14 rounded-2xl shadow-xl shadow-indigo-100" onClick={handleAllocateSelected} disabled={!tempAlloc.ucId}>
                  Confirmar {tempAlloc.recorrencia ? 'Recorrência' : 'Alocação'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .animate-spin-slow { animation: spin 4s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};
