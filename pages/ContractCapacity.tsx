
import React, { useState, useMemo, useRef } from 'react';
import { Card, Badge, Button } from '../components/UI';
import { 
  Clock, Calculator, Calendar, Info, Save, TrendingUp, 
  ChevronLeft, ChevronRight, Plus, Trash2, Briefcase, 
  AlertCircle, Coffee, CalendarDays, X, Calendar as CalendarIcon,
  Sun, Sunrise, Moon, FileUp, Loader2, Check, AlertTriangle
} from 'lucide-react';
import { Instructor, TipoContrato, ActivityCode, InstructorActivity, TurnoTrabalho, Turno } from '../types';

interface ContractCapacityProps {
  instructors: Instructor[];
  setInstructors: React.Dispatch<React.SetStateAction<Instructor[]>>;
  activities: InstructorActivity[];
  setActivities: React.Dispatch<React.SetStateAction<InstructorActivity[]>>;
}

const slugify = (str: string) => 
  str.toLowerCase()
     .normalize("NFD")
     .replace(/[\u0300-\u036f]/g, "")
     .replace(/[^a-z0-9]/g, "")
     .trim();

export const ContractCapacity: React.FC<ContractCapacityProps> = ({ 
  instructors, 
  setInstructors,
  activities,
  setActivities
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date(2026, 0, 1));
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importPreview, setImportPreview] = useState<{ name: string, hours: number, matchedId: string | null }[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados para o Modal de Lançamento
  const [modalInstructor, setModalInstructor] = useState(instructors[0]?.id || '');
  const [modalCode, setModalCode] = useState<ActivityCode>(ActivityCode.PL);
  const [modalHours, setModalHours] = useState(4);
  const [modalTurno, setModalTurno] = useState<Turno>(Turno.MANHA);
  const [tempDates, setTempDates] = useState<string[]>([]);
  const [modalCalendarMonth, setModalCalendarMonth] = useState(new Date(2026, 0, 1));

  const monthYearLabel = useMemo(() => {
    return selectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();
  }, [selectedDate]);

  const monthStr = selectedDate.toISOString().substring(0, 7); // YYYY-MM

  const workingDays = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const date = new Date(year, month, 1);
    let count = 0;
    while (date.getMonth() === month) {
      const day = date.getDay();
      if (day !== 0 && day !== 6) count++;
      date.setDate(date.getDate() + 1);
    }
    return count;
  }, [selectedDate]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(selectedDate.getMonth() + (direction === 'next' ? 1 : -1));
    setSelectedDate(newDate);
  };

  const toggleContractType = (id: string) => {
    setInstructors(prev => prev.map(inst => 
      inst.id === id 
        ? { ...inst, tipoContrato: inst.tipoContrato === TipoContrato.MENSALISTA ? TipoContrato.HORISTA : TipoContrato.MENSALISTA } 
        : inst
    ));
  };

  const updateTurnoTrabalho = (id: string, turno: TurnoTrabalho) => {
    setInstructors(prev => prev.map(inst => 
      inst.id === id ? { ...inst, turnoTrabalho: turno } : inst
    ));
  };

  const updateCarga = (id: string, hours: number) => {
    setInstructors(prev => prev.map(inst => 
      inst.id === id ? { ...inst, cargaSemanalHoras: hours / 4 } : inst
    ));
  };

  // Funções de Importação CSV para Horistas
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
      const delimiter = lines[0].includes(';') ? ';' : ',';
      const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase());
      
      const nameIdx = headers.findIndex(h => ['nome', 'docente', 'professor', 'instrutor'].some(k => h.includes(k)));
      const hoursIdx = headers.findIndex(h => ['carga', 'horas', 'mensal', 'total'].some(k => h.includes(k)));

      const results: { name: string, hours: number, matchedId: string | null }[] = [];

      lines.slice(1).forEach(row => {
        const cols = row.split(delimiter).map(c => c.trim().replace(/"/g, ''));
        const name = cols[nameIdx];
        const rawHours = cols[hoursIdx];
        const hours = parseFloat(rawHours);

        if (name && !isNaN(hours)) {
          const matched = instructors.find(i => slugify(i.nome) === slugify(name));
          results.push({ name, hours, matchedId: matched?.id || null });
        }
      });

      setImportPreview(results);
      setShowImportModal(true);
      setIsProcessing(false);
    };
    reader.readAsText(file, 'ISO-8859-1');
  };

  const confirmImport = () => {
    setInstructors(prev => prev.map(inst => {
      const match = importPreview.find(p => p.matchedId === inst.id);
      if (match) {
        return { ...inst, cargaSemanalHoras: match.hours / 4, tipoContrato: TipoContrato.HORISTA };
      }
      return inst;
    }));
    setShowImportModal(false);
    setImportPreview([]);
  };

  // Funções do Calendário do Modal
  const toggleDateSelection = (dateStr: string) => {
    setTempDates(prev => 
      prev.includes(dateStr) 
        ? prev.filter(d => d !== dateStr) 
        : [...prev, dateStr].sort()
    );
  };

  const modalCalendarDays = useMemo(() => {
    const year = modalCalendarMonth.getFullYear();
    const month = modalCalendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push(d.toISOString().split('T')[0]);
    }
    return days;
  }, [modalCalendarMonth]);

  const addActivitiesBatch = () => {
    if (tempDates.length === 0) return;

    const newActivities: InstructorActivity[] = tempDates.map(date => ({
      id: Math.random().toString(36).substr(2, 9),
      instructorId: modalInstructor,
      code: modalCode,
      hours: modalHours,
      date: date,
      turno: modalTurno
    }));

    setActivities(prev => [...prev, ...newActivities]);
    resetModal();
  };

  const resetModal = () => {
    setShowActivityModal(false);
    setTempDates([]);
    setModalHours(4);
    setModalTurno(Turno.MANHA);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div>
            <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">Contrato e Capacidade</h2>
            <p className="text-indigo-200 text-sm font-medium opacity-80">
              Gerencie instrutores <span className="text-white font-bold">Horistas</span>, <span className="text-white font-bold">Mensalistas</span> e seus turnos de atuação.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-white/5 p-2 rounded-[2rem] border border-white/10 backdrop-blur-xl">
            <button onClick={() => navigateMonth('prev')} className="p-4 hover:bg-white/10 rounded-full transition-all text-indigo-300">
              <ChevronLeft size={24} />
            </button>
            <div className="min-w-[200px] text-center">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 block mb-1">Mês de Referência</span>
              <span className="text-xl font-black tracking-tight">{monthYearLabel}</span>
            </div>
            <button onClick={() => navigateMonth('next')} className="p-4 hover:bg-white/10 rounded-full transition-all text-indigo-300">
              <ChevronRight size={24} />
            </button>
          </div>

          <div className="flex gap-4">
            <input 
              type="file" 
              className="hidden" 
              ref={fileInputRef} 
              accept=".csv" 
              onChange={handleFileUpload}
            />
            <Button 
              variant="outline" 
              className="h-full rounded-3xl px-8 border-white/20 text-white hover:bg-white/10"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
            >
              {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <FileUp size={20} />}
              Importar Carga Horista
            </Button>
            <Button variant="primary" className="h-full rounded-3xl px-8 shadow-xl shadow-indigo-500/20" onClick={() => setShowActivityModal(true)}>
              <Plus size={20} /> Sinalizar Atividade
            </Button>
          </div>
        </div>
        <Calculator className="absolute -right-10 -bottom-10 text-white/5 w-64 h-64 rotate-12" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 p-0 overflow-hidden shadow-2xl border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-6">Docente / Contrato</th>
                  <th className="px-8 py-6">Turno de Trabalho</th>
                  <th className="px-8 py-6">Carga Mensal (Total)</th>
                  <th className="px-8 py-6">Distribuição / Turno</th>
                  <th className="px-8 py-6 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {instructors.map((inst) => {
                  const cargaMensalTotal = (inst.cargaSemanalHoras || 0) * 4;
                  const isMultiTurno = inst.turnoTrabalho === TurnoTrabalho.MATUTINO_VESPERTINO || inst.turnoTrabalho === TurnoTrabalho.VESPERTINO_NOTURNO;
                  const cargaPorTurno = isMultiTurno ? cargaMensalTotal / 2 : cargaMensalTotal;

                  return (
                    <tr key={inst.id} className="hover:bg-indigo-50/20 transition-all group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs transition-all ${
                            inst.tipoContrato === TipoContrato.MENSALISTA ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {inst.tipoContrato === TipoContrato.MENSALISTA ? <Briefcase size={16} /> : <Clock size={16} />}
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 tracking-tight uppercase">{inst.nome}</p>
                            <button 
                              onClick={() => toggleContractType(inst.id)}
                              className={`text-[9px] font-black uppercase tracking-widest mt-1 px-2 py-0.5 rounded border transition-colors ${
                                inst.tipoContrato === TipoContrato.MENSALISTA 
                                  ? 'text-indigo-600 border-indigo-100 bg-indigo-50 hover:bg-indigo-100' 
                                  : 'text-amber-600 border-amber-100 bg-amber-50 hover:bg-amber-100'
                              }`}
                            >
                              {inst.tipoContrato}
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <select 
                          value={inst.turnoTrabalho}
                          onChange={(e) => updateTurnoTrabalho(inst.id, e.target.value as TurnoTrabalho)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-[10px] font-black text-slate-600 outline-none focus:border-indigo-500 uppercase tracking-tighter"
                        >
                          {Object.values(TurnoTrabalho).map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                          <input 
                            type="number" 
                            value={cargaMensalTotal}
                            onChange={(e) => updateCarga(inst.id, Number(e.target.value))}
                            className="w-20 bg-white border-2 border-slate-100 rounded-xl px-3 py-2 text-xs font-black text-slate-700 focus:border-indigo-500 outline-none transition-all"
                          />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">H</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                           <div className="flex items-center gap-2 text-sm font-black text-indigo-600">
                             {cargaPorTurno}h / Turno
                           </div>
                           {isMultiTurno && (
                             <span className="text-[9px] text-rose-400 uppercase font-black tracking-widest mt-1 animate-pulse">Carga Dividida (2 Turnos)</span>
                           )}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <Button variant="ghost" size="sm" className="h-10 w-10 p-0 hover:bg-indigo-50"><Save size={16} /></Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Agenda Administrativa do Mês">
          <div className="space-y-4">
            {activities.filter(a => a.date.startsWith(monthStr)).length === 0 ? (
              <div className="text-center py-10 opacity-40">
                <Coffee size={32} className="mx-auto mb-2" />
                <p className="text-[10px] font-black uppercase tracking-widest">Nenhuma atividade extra neste mês</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto no-scrollbar pr-2">
                {activities
                  .filter(a => a.date.startsWith(monthStr))
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map(act => {
                    const inst = instructors.find(i => i.id === act.instructorId);
                    const formattedDate = new Date(act.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                    return (
                      <div key={act.id} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between group hover:border-indigo-200 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center">
                            <span className="text-[10px] font-black text-slate-800 leading-none">{formattedDate.split('/')[0]}</span>
                            <span className="text-[7px] font-black text-indigo-500 uppercase tracking-tighter">{formattedDate.split('/')[1]}</span>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-800 uppercase leading-none mb-1">{inst?.nome}</p>
                            <div className="flex items-center gap-2">
                               <Badge color="slate" className="scale-75 origin-left">{act.code}</Badge>
                               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{act.hours}h ({act.turno})</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setActivities(prev => prev.filter(a => a.id !== act.id))}
                          className="p-2 text-slate-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Modal de Importação de Horista */}
      {showImportModal && (
        <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl p-0 shadow-3xl animate-in zoom-in-95 duration-200 overflow-hidden rounded-[2.5rem]">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                  <FileUp size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Preview de Importação</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Alocação de carga horária para Horistas</p>
                </div>
              </div>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-rose-500 transition-all">
                <X size={24} />
              </button>
            </div>

            <div className="p-8 max-h-[400px] overflow-y-auto no-scrollbar">
              <div className="space-y-3">
                {importPreview.map((item, i) => (
                  <div key={i} className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${item.matchedId ? 'bg-indigo-50/20 border-indigo-100' : 'bg-rose-50/20 border-rose-100 opacity-80'}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-[10px] ${item.matchedId ? 'bg-indigo-100 text-indigo-600' : 'bg-rose-100 text-rose-600'}`}>
                        {item.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[11px] font-black text-slate-800 uppercase">{item.name}</p>
                        {!item.matchedId && <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1"><AlertTriangle size={8} /> Docente não encontrado</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-slate-700">{item.hours}h</span>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Carga Mensal</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-8 bg-slate-900 flex items-center justify-between">
              <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest">
                {importPreview.filter(p => p.matchedId).length} Matches encontrados
              </div>
              <div className="flex gap-4">
                <Button variant="ghost" className="text-white hover:bg-white/10" onClick={() => setShowImportModal(false)}>Cancelar</Button>
                <Button variant="primary" className="shadow-xl shadow-indigo-500/20 px-10" onClick={confirmImport}>
                  Confirmar e Aplicar
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Modal de Lançamento em Lote com Calendário Interativo */}
      {showActivityModal && (
        <div className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-4xl p-10 shadow-3xl animate-in zoom-in-95 duration-200 relative overflow-hidden">
            <button onClick={resetModal} className="absolute top-8 right-8 text-slate-400 hover:text-rose-500 transition-all z-20">
              <X size={24} />
            </button>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {/* Coluna de Configuração */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-2 flex items-center gap-3">
                    <CalendarDays className="text-indigo-600" /> Agendar Atividade
                  </h3>
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Configure os detalhes e selecione os dias ao lado.</p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Docente</label>
                    <select 
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-indigo-500 transition-all"
                      value={modalInstructor}
                      onChange={(e) => setModalInstructor(e.target.value)}
                    >
                      {instructors.map(i => <option key={i.id} value={i.id}>{i.nome} ({i.turnoTrabalho})</option>)}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Atividade</label>
                      <select 
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-indigo-500 transition-all"
                        value={modalCode}
                        onChange={(e) => setModalCode(e.target.value as ActivityCode)}
                      >
                        {Object.values(ActivityCode).map(code => <option key={code} value={code}>{code}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Horas/Dia</label>
                      <input 
                        type="number" 
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-indigo-500 transition-all"
                        value={modalHours}
                        onChange={(e) => setModalHours(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Turno da Atividade</label>
                    <div className="grid grid-cols-3 gap-2">
                       {[Turno.MANHA, Turno.TARDE, Turno.NOITE].map(t => (
                         <button 
                           key={t}
                           onClick={() => setModalTurno(t)}
                           className={`p-3 rounded-xl border-2 font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${
                             modalTurno === t ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-400 hover:border-indigo-200'
                           }`}
                         >
                           {t === Turno.MANHA && <Sunrise size={14} />}
                           {t === Turno.TARDE && <Sun size={14} />}
                           {t === Turno.NOITE && <Moon size={14} />}
                           {t}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div className="bg-slate-50 border-2 border-slate-100 rounded-3xl p-5">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo Selecionado</p>
                      <Badge color="indigo">{tempDates.length} dias</Badge>
                    </div>
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="text-3xl font-black text-slate-800 tracking-tighter">{tempDates.length * modalHours}h</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase ml-2 tracking-widest">Total no Período</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-2">
                    <Button variant="ghost" className="flex-1 rounded-2xl h-14" onClick={resetModal}>Descartar</Button>
                    <Button 
                      variant="primary" 
                      className="flex-2 rounded-2xl h-14 shadow-xl shadow-indigo-200" 
                      onClick={addActivitiesBatch}
                      disabled={tempDates.length === 0}
                    >
                      Processar Lote
                    </Button>
                  </div>
                </div>
              </div>

              {/* Coluna do Calendário */}
              <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <CalendarIcon className="text-indigo-600" size={20} />
                    <span className="text-sm font-black text-slate-800 uppercase tracking-tighter">
                      {modalCalendarMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setModalCalendarMonth(new Date(modalCalendarMonth.getFullYear(), modalCalendarMonth.getMonth() - 1, 1))} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-all"><ChevronLeft size={20} /></button>
                    <button onClick={() => setModalCalendarMonth(new Date(modalCalendarMonth.getFullYear(), modalCalendarMonth.getMonth() + 1, 1))} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-all"><ChevronRight size={20} /></button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-4">
                  {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'].map(d => (
                    <div key={d} className="text-center text-[9px] font-black text-slate-300 py-2">{d}</div>
                  ))}
                  {modalCalendarDays.map((dateStr, idx) => {
                    if (!dateStr) return <div key={`empty-${idx}`} />;
                    const isSelected = tempDates.includes(dateStr);
                    const day = parseInt(dateStr.split('-')[2]);
                    return (
                      <button 
                        key={dateStr}
                        onClick={() => toggleDateSelection(dateStr)}
                        className={`aspect-square rounded-2xl flex items-center justify-center text-xs font-black transition-all ${isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105' : 'hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 hover:scale-105'}`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 flex items-start gap-3 bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                  <AlertCircle size={16} className="text-indigo-500 shrink-0" />
                  <p className="text-[10px] font-medium text-indigo-800 leading-relaxed uppercase tracking-tighter font-black">
                    Lançamentos Administrativos impactam diretamente a disponibilidade do PCP nos turnos selecionados.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
