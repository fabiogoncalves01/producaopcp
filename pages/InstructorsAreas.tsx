
import React, { useState } from 'react';
import { Card, Badge, Button } from '../components/UI';
import { Search, Users, Tag, ChevronDown, CheckSquare, Square, Save } from 'lucide-react';
import { Instructor, Area } from '../types';

// Define Props for InstructorsAreas component
interface InstructorsAreasProps {
  instructors: Instructor[];
  setInstructors: React.Dispatch<React.SetStateAction<Instructor[]>>;
}

export const InstructorsAreas: React.FC<InstructorsAreasProps> = ({ instructors, setInstructors }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkOpen, setIsBulkOpen] = useState(false);

  const filtered = instructors.filter(i => 
    i.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.area.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map(i => i.id));
  };

  const applyBulkArea = (area: Area) => {
    setInstructors(prev => prev.map(inst => 
      selectedIds.includes(inst.id) ? { ...inst, area } : inst
    ));
    setSelectedIds([]);
    setIsBulkOpen(false);
  };

  const updateArea = (id: string, area: Area) => {
    setInstructors(prev => prev.map(inst => inst.id === id ? { ...inst, area } : inst));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por nome ou área..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm"
          />
        </div>

        <div className="flex gap-2 relative">
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-indigo-600 uppercase">{selectedIds.length} selecionados</span>
              <div className="relative">
                <Button variant="primary" size="sm" onClick={() => setIsBulkOpen(!isBulkOpen)}>
                  Atribuir Área <ChevronDown size={14} />
                </Button>
                {isBulkOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden">
                    {Object.values(Area).filter(a => a !== Area.NAO_DEFINIDA).map(area => (
                      <button 
                        key={area}
                        onClick={() => applyBulkArea(area)}
                        className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0"
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={selectAll}>
            {selectedIds.length === filtered.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
          </Button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-4 pb-4 w-10 text-center">
                  <button onClick={selectAll} className="text-slate-300 hover:text-indigo-600 transition-colors">
                    {selectedIds.length === filtered.length ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </th>
                <th className="px-4 pb-4">Instrutor</th>
                <th className="px-4 pb-4">Área de Atuação</th>
                <th className="px-4 pb-4">Status</th>
                <th className="px-4 pb-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((inst) => (
                <tr key={inst.id} className={`hover:bg-slate-50 transition-colors group ${selectedIds.includes(inst.id) ? 'bg-indigo-50/30' : ''}`}>
                  <td className="px-4 py-4 text-center">
                    <button onClick={() => toggleSelect(inst.id)} className={`${selectedIds.includes(inst.id) ? 'text-indigo-600' : 'text-slate-200 group-hover:text-slate-400'}`}>
                      {selectedIds.includes(inst.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-indigo-600 font-black text-[10px]">
                        {inst.nome.substring(0,2)}
                      </div>
                      <p className="text-xs font-black text-slate-800 tracking-tight uppercase">{inst.nome}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <select 
                      value={inst.area}
                      onChange={(e) => updateArea(inst.id, e.target.value as Area)}
                      className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                    >
                      {Object.values(Area).map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <Badge color={inst.status === 'Ativo' ? 'emerald' : 'slate'}>{inst.status}</Badge>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Button variant="ghost" size="sm" className="text-slate-400 hover:text-indigo-600">
                      <Save size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      
      {filtered.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-100">
          <Users className="mx-auto text-slate-200 mb-4" size={48} />
          <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Nenhum instrutor encontrado</p>
        </div>
      )}
    </div>
  );
};
