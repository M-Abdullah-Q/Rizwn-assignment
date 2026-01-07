import React from 'react';
import { PollProvider, usePoll } from './context/PollContext';
import { Landing } from './pages/Landing';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { StudentApp } from './pages/StudentApp';

const AppContent = () => {
  const { currentUser } = usePoll();

  if (!currentUser.role) {
    return <Landing />;
  }

  if (currentUser.role === 'TEACHER') {
    return <TeacherDashboard />;
  }

  if (currentUser.role === 'STUDENT') {
    return <StudentApp />;
  }

  return <div>Error: Unknown Role</div>;
};

const App = () => {
  return (
    <PollProvider>
      <AppContent />
    </PollProvider>
  );
};

export default App;
