
import React, { useState } from 'react';
import { Card, Button, Badge } from '../components/UI';
import { 
  Settings as SettingsIcon, Clock, CalendarDays, Plus, Trash2, 
  Save, AlertCircle, Info
} from 'lucide-react';
import { MatrizTurno, Turno } from '../types';

interface SettingsProps {
  matrizTurno: MatrizTurno[];
  setMatrizTurno: React.Dispatch<React.SetStateAction<MatrizTurno[]>>;
}

export const Settings: React.FC<SettingsProps> = ({ 
  matrizTurno, setMatrizTurno 
}) => {
  const [newInicio, setNewInicio] = useState('');
  const [newTurno, setNewTurno] = useState<Turno>(Turno.MANHA);

  const addMatriz = () => {
    if (!newInicio) return;
    setMatrizTurno(prev => [...prev, { id: Math.random().toString(), inicioString: newInicio, turno: newTurno }]);
    setNewInicio('');
  };

  const removeMatriz = (id: string) => {
    setMatrizTurno(prev => prev.filter(m => m.id !== id));
  };

  return (
    <div className="space-y-10 max-w-4xl mx-auto">
      <div className="flex items-center justify-between bg-white p-10 rounded-[3rem] border border-slate-200 shadow-xl">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
            <SettingsIcon size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Ajustes Estratégicos PCP</h2>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Configure as regras de negócio de 2026</p>
          </div>
        </div>
        <Button variant="primary" className="h-14 px-8 rounded-2xl shadow-xl shadow-indigo-100"><Save size={18}/> Salvar Tudo</Button>
      </div>

      <div className="grid grid-cols-1 gap-10">
        <Card title="Matriz de Lookup de Turnos (Excel)" className="p-0 overflow-hidden shadow-2xl">
          <div className="p-8 bg-slate-50 border-b border-slate-100 flex gap-4">
             <input 
               type="text" placeholder="Horário Texto (Ex: 07:30 08:25...)"
               className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-indigo-500"
               value={newInicio} onChange={(e) => setNewInicio(e.target.value)}
             />
             <select 
               className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-black uppercase"
               value={newTurno} onChange={(e) => setNewTurno(e.target.value as Turno)}
             >
               <option value={Turno.MANHA}>Manhã</option>
               <option value={Turno.TARDE}>Tarde</option>
               <option value={Turno.NOITE}>Noite</option>
             </select>
             <Button variant="primary" size="sm" onClick={addMatriz}><Plus size={16}/></Button>
          </div>
          <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-50">
            {matrizTurno.map(m => (
              <div key={m.id} className="p-6 flex items-center justify-between group hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400"><Clock size={16} /></div>
                  <div>
                    <p className="text-[10px] font-mono font-black text-slate-800 leading-none mb-1">{m.inicioString}</p>
                    <span className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">{m.turno}</span>
                  </div>
                </div>
                <button onClick={() => removeMatriz(m.id)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16}/></button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="bg-indigo-900 p-10 border-none text-white shadow-3xl overflow-hidden relative">
           <div className="relative z-10 flex items-start gap-8">
              <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center text-indigo-400 border border-white/10 shadow-inner">
                <Info size={40} />
              </div>
              <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter mb-4">Disponibilidade Dinâmica</h3>
                <p className="text-indigo-200 text-sm font-medium leading-relaxed max-w-2xl">
                  O sistema agora calcula automaticamente a quantidade de dias úteis (Segunda a Sexta) de cada mês. 
                  Isso elimina a necessidade de configuração manual e garante precisão nos cálculos de saturação docente e ocupação de áreas.
                </p>
                <div className="flex gap-4 mt-8">
                  <Badge color="indigo" className="bg-white/5 border-white/10 text-white">Segunda a Sexta</Badge>
                  <Badge color="indigo" className="bg-white/5 border-white/10 text-white">Auto-Cálculo</Badge>
                </div>
              </div>
           </div>
           <CalendarDays className="absolute -right-20 -bottom-20 text-white/5 w-96 h-96 opacity-30 rotate-12" />
        </Card>
      </div>
    </div>
  );
};
