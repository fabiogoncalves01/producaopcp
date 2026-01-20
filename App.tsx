
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Agenda } from './pages/Agenda';
import { Occupation } from './pages/Occupation';
import { InstructorsAreas } from './pages/InstructorsAreas';
import { ContractCapacity } from './pages/ContractCapacity';
import { Pendencies } from './pages/Pendencies';
import { ImportWizard } from './pages/ImportWizard';
import { Settings } from './pages/Settings';
import { CourseRegistration } from './pages/CourseRegistration';
import { SchedulePlanner } from './pages/SchedulePlanner';
import { ProductivityMatrix } from './pages/ProductivityMatrix';
import { UserProfile, Session, Instructor, InstructorActivity, MatrizTurno, TurmaCurso } from './types';
import { FileStack } from 'lucide-react';
import { INITIAL_MATRIZ_TURNO } from './constants';

const App: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    return localStorage.getItem('pcp_profile') as UserProfile | null;
  });

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('pcp_theme') === 'dark';
  });
  
  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem('pcp_sessions');
    return saved ? JSON.parse(saved) : [];
  });

  const [instructors, setInstructors] = useState<Instructor[]>(() => {
    const saved = localStorage.getItem('pcp_instructors');
    return saved ? JSON.parse(saved) : [];
  });

  const [activities, setActivities] = useState<InstructorActivity[]>(() => {
    const saved = localStorage.getItem('pcp_activities');
    return saved ? JSON.parse(saved) : [];
  });

  const [turmas, setTurmas] = useState<TurmaCurso[]>(() => {
    const saved = localStorage.getItem('pcp_turmas');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [matrizTurno, setMatrizTurno] = useState<MatrizTurno[]>(() => {
    const saved = localStorage.getItem('pcp_matriz');
    return saved ? JSON.parse(saved) : INITIAL_MATRIZ_TURNO;
  });

  const [importHistory, setImportHistory] = useState<any[]>(() => {
    const saved = localStorage.getItem('pcp_history');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    if (profile) localStorage.setItem('pcp_profile', profile);
    else localStorage.removeItem('pcp_profile');
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('pcp_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => localStorage.setItem('pcp_sessions', JSON.stringify(sessions)), [sessions]);
  useEffect(() => localStorage.setItem('pcp_instructors', JSON.stringify(instructors)), [instructors]);
  useEffect(() => localStorage.setItem('pcp_activities', JSON.stringify(activities)), [activities]);
  useEffect(() => localStorage.setItem('pcp_turmas', JSON.stringify(turmas)), [turmas]);
  useEffect(() => localStorage.setItem('pcp_matriz', JSON.stringify(matrizTurno)), [matrizTurno]);
  useEffect(() => localStorage.setItem('pcp_history', JSON.stringify(importHistory)), [importHistory]);

  const handleLogin = (selectedProfile: UserProfile) => setProfile(selectedProfile);

  const handleLogout = () => {
    setProfile(null);
    window.location.hash = '/';
  };

  const handleImportComplete = (newSessions: Session[], newInstructors: Instructor[], fileName: string) => {
    setInstructors(prev => {
      const existingIds = new Set(prev.map(i => i.id));
      const filteredNew = newInstructors.filter(i => !existingIds.has(i.id));
      return [...prev, ...filteredNew];
    });
    setSessions(prev => [...prev, ...newSessions]);
    setImportHistory(prev => [
      { id: Date.now(), name: fileName, date: new Date().toLocaleString(), count: newSessions.length },
      ...prev
    ]);
  };

  const handleSaveTurma = (newTurma: TurmaCurso) => setTurmas([...turmas, newTurma]);
  const hasData = sessions.length > 0 || instructors.length > 0;

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  return (
    <Router>
      <Layout 
        userProfile={profile} 
        onLogout={handleLogout} 
        isDarkMode={isDarkMode} 
        toggleDarkMode={toggleDarkMode}
      >
        <Routes>
          {!profile ? (
            <Route path="*" element={<Login onLogin={handleLogin} />} />
          ) : (
            <>
              {!hasData ? (
                <Route path="*" element={
                  <div className="min-h-[80vh] flex flex-col items-center justify-center p-6">
                    <div className="text-center mb-12">
                      <div className="w-24 h-24 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-100 dark:shadow-indigo-900/20 ring-8 ring-indigo-50 dark:ring-indigo-950">
                        <FileStack size={48} />
                      </div>
                      <h2 className="text-4xl font-black text-slate-800 dark:text-slate-100 uppercase tracking-tighter">Primeiro Acesso</h2>
                      <p className="text-slate-500 dark:text-slate-400 mt-3 max-w-md mx-auto font-medium">Sua base de dados está vazia. Importe um arquivo CSV para começar.</p>
                    </div>
                    <ImportWizard onComplete={handleImportComplete} history={importHistory} />
                  </div>
                } />
              ) : (
                <>
                  <Route path="/dashboard" element={<Dashboard sessions={sessions} instructors={instructors} activities={activities} />} />
                  <Route path="/importar" element={<ImportWizard onComplete={handleImportComplete} history={importHistory} />} />
                  <Route path="/cadastro-turma" element={<CourseRegistration onSave={handleSaveTurma} />} />
                  <Route path="/planejador" element={<SchedulePlanner turmas={turmas} instructors={instructors} sessions={sessions} setSessions={setSessions} />} />
                  <Route path="/agenda" element={<Agenda sessions={sessions} instructors={instructors} setSessions={setSessions} activities={activities} />} />
                  <Route path="/produtividade" element={<ProductivityMatrix sessions={sessions} instructors={instructors} />} />
                  <Route path="/instrutores-areas" element={<InstructorsAreas instructors={instructors} setInstructors={setInstructors} />} />
                  <Route path="/pendencias" element={<Pendencies sessions={sessions} instructors={instructors} activities={activities} setSessions={setSessions} />} />
                  <Route path="/contrato-capacidade" element={<ContractCapacity instructors={instructors} setInstructors={setInstructors} activities={activities} setActivities={setActivities} />} />
                  <Route path="/ocupacao-instrutor" element={<Occupation type="instructor" sessions={sessions} instructors={instructors} />} />
                  <Route path="/ocupacao-area" element={<Occupation type="area" sessions={sessions} instructors={instructors} />} />
                  <Route path="/ocupacao-ambiente" element={<Occupation type="environment" sessions={sessions} instructors={instructors} />} />
                  <Route path="/configuracoes" element={<Settings matrizTurno={matrizTurno} setMatrizTurno={setMatrizTurno} />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </>
              )}
            </>
          )}
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
