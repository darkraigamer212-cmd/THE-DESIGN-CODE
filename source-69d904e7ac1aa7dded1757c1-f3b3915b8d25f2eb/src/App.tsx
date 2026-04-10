import { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ProjectEditor from './components/ProjectEditor';
import { Project, AppView } from './types';

export default function App() {
  const [view, setView] = useState<AppView>('login');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    const auth = sessionStorage.getItem('auth');
    if (auth === 'true') {
      setView('dashboard');
    }
  }, []);

  function handleLogin() {
    setView('dashboard');
  }

  function handleLogout() {
    sessionStorage.removeItem('auth');
    setView('login');
    setSelectedProject(null);
  }

  function handleCreateProject() {
    setSelectedProject(null);
    setView('editor');
  }

  function handleEditProject(project: Project) {
    setSelectedProject(project);
    setView('editor');
  }

  function handleBack() {
    setView('dashboard');
    setSelectedProject(null);
  }

  function handleProjectSaved(project: Project) {
    setSelectedProject(project);
  }

  if (view === 'login') {
    return <Login onLogin={handleLogin} />;
  }

  if (view === 'editor') {
    return (
      <ProjectEditor
        project={selectedProject}
        onBack={handleBack}
        onSaved={handleProjectSaved}
      />
    );
  }

  return (
    <Dashboard
      onCreateProject={handleCreateProject}
      onEditProject={handleEditProject}
      onLogout={handleLogout}
    />
  );
}
