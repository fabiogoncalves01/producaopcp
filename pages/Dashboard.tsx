
import React, { useMemo } from 'react';
import { 
  Users, AlertTriangle, Briefcase, Calendar, TrendingUp, BarChart3, Clock
} from 'lucide-react';
import { Card, Badge } from '../components/UI';
import { Session, Status, Instructor, InstructorActivity, ActivityCode } from '../types';

interface DashboardProps {
  sessions: Session[];
  instructors: Instructor[];
  activities: InstructorActivity[];
}

export const Dashboard: React.FC<DashboardProps> = ({ sessions, instructors, activities }) => {
  // Heurística de Nielsen: Visibilidade do Status do Sistema
  const stats = useMemo(() => {
    const totalSessions = sessions.length;
    
    // Soma real das horas extra-classe (administrativas)
    const totalExtraHours = activities.reduce((acc, curr) => acc + curr.hours, 0);
    
    // Identificação de IDs únicos que estão realmente em atividade (aula ou admin)
    const activeInstIds = new Set([
      ...sessions.filter(s => s.instrutorId).map(s => s.instrutorId!),
      ...activities.map(a => a.instructorId)
    ]);

    const conflicts = sessions.filter(s => s.status === Status.CONFLITO || s.status === Status.MULTI_TURMA).length;
    const pendencies = sessions.filter(s => s.status === Status.PENDENTE).length;

    // CÁLCULO CORRIGIDO: Mostrar apenas quem tem atividade administrativa (extra-classe)
    const instructorSaturation = instructors
      .map(inst => {
        // Filtramos apenas as atividades administrativas deste instrutor
        const adminHours = activities
          .filter(a => a.instructorId === inst.id)
          .reduce((sum, a) => sum + a.hours, 0);
        
        // Se não tem horas admin, o total é 0 para este indicador específico
        const capacity = inst.cargaSemanalHoras * 4; // Capacidade mensal
        
        return {
          id: inst.id,
          nome: inst.nome,
          percent: capacity > 0 ? Math.min(Math.round((adminHours / capacity) * 100), 100) : 0,
          adminHours
        };
      })
      // CRITICAL FIX: Filtra para aparecer no BI apenas quem tem horas administrativas lançadas
      .filter(inst => inst.adminHours > 0) 
      .sort((a, b) => b.adminHours - a.adminHours)
      .slice(0, 5);

    // Agrupamento real de atividades por código
    const activityDistribution = activities.reduce((acc, curr) => {
      acc[curr.code] = (acc[curr.code] || 0) + curr.hours;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalSessions,
      totalExtraHours,
      involvedInstructors: activeInstIds.size,
      attentionNeeded: conflicts + pendencies,
      instructorSaturation,
      activityDistribution
    };
  }, [sessions, instructors, activities]);

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Aulas Planejadas', val: stats.totalSessions, icon: <Calendar size={20} />, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Horas Extra-Classe', val: `${stats.totalExtraHours}h`, icon: <Briefcase size={20} />, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Docentes Ativos', val: stats.involvedInstructors, icon: <Users size={20} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Alertas PCP', val: stats.attentionNeeded, icon: <AlertTriangle size={20} />, color: 'text-rose-600', bg: 'bg-rose-50' }
        ].map((item, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center group hover:border-indigo-300 transition-all hover:shadow-md">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{item.label}</p>
              <h4 className="text-3xl font-black text-slate-800 tracking-tighter">{item.val}</h4>
            </div>
            <div className={`w-12 h-12 ${item.bg} ${item.color} rounded-lg flex items-center justify-center transition-colors`}>
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saturação - Agora focada apenas em CARGA ADMINISTRATIVA conforme pedido */}
        <Card title="Carga Administrativa Alocada">
          <div className="space-y-6">
             <p className="text-xs text-slate-500 font-medium">Docentes com maior carga administrativa (extra-sala) alocada.</p>
             {stats.instructorSaturation.length > 0 ? stats.instructorSaturation.map((inst, idx) => (
               <div key={idx} className="space-y-2">
                 <div className="flex justify-between items-end">
                   <span className="text-[11px] font-black text-slate-700 uppercase tracking-tight">{inst.nome}</span>
                   <div className="text-right">
                    <span className="text-xs font-black text-indigo-600">{inst.percent}%</span>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{inst.adminHours}H ALOCADAS</p>
                   </div>
                 </div>
                 <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-50">
                   <div 
                    className="h-full bg-indigo-600 transition-all duration-1000 ease-out" 
                    style={{ width: `${inst.percent}%` }} 
                   />
                 </div>
               </div>
             )) : (
               <div className="py-16 text-center text-slate-300">
                 <Briefcase size={40} className="mx-auto mb-3 opacity-20" />
                 <p className="text-[10px] font-black uppercase tracking-[0.2em]">Nenhum docente com horas <br/> administrativa lançadas</p>
               </div>
             )}
          </div>
        </Card>

        {/* Distribuição de Atividades Extra */}
        <Card title="Distribuição de Atividades Extra">
          <div className="space-y-4">
            <p className="text-xs text-slate-500 font-medium">Compilado de horas administrativas por categoria.</p>
            <div className="grid grid-cols-2 gap-3">
              {Object.keys(stats.activityDistribution).length > 0 ? (
                Object.entries(stats.activityDistribution).map(([code, hours]) => (
                  <div key={code} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between group hover:border-indigo-200 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-lg border border-slate-200 flex items-center justify-center text-indigo-600">
                        <BarChart3 size={14} />
                      </div>
                      <span className="text-[11px] font-black text-slate-600 uppercase">{code}</span>
                    </div>
                    <span className="text-sm font-black text-slate-800">{hours}h</span>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-12 text-center border-2 border-dashed border-slate-100 rounded-xl">
                  <Briefcase size={24} className="mx-auto mb-2 text-slate-200" />
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Nenhuma atividade extra registrada</p>
                </div>
              )}
            </div>
            
            {Object.keys(stats.activityDistribution).length > 0 && (
              <div className="mt-4 p-4 bg-indigo-900 rounded-xl text-white flex items-center justify-between shadow-lg shadow-indigo-100">
                <div className="flex items-center gap-3">
                  <TrendingUp size={20} className="text-indigo-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Total Admin</span>
                </div>
                <span className="text-xl font-black">{stats.totalExtraHours}h</span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {stats.attentionNeeded > 0 && (
        <div className="bg-rose-600 p-6 rounded-xl text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl shadow-rose-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center">
              <AlertTriangle size={24} className="text-white animate-pulse" />
            </div>
            <div>
              <h5 className="text-sm font-black uppercase tracking-tight">Intervenção Necessária</h5>
              <p className="text-[10px] text-rose-100 font-bold uppercase tracking-widest">Existem {stats.attentionNeeded} pendências críticas aguardando resolução no PCP.</p>
            </div>
          </div>
          <button 
            onClick={() => window.location.hash = '/pendencias'}
            className="px-8 py-3 bg-white text-rose-600 rounded-lg font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 transition-all active:scale-95"
          >
            Resolver Agora
          </button>
        </div>
      )}
    </div>
  );
};
