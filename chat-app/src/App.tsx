import { AuthProvider, useAuth } from './context/AuthContext';
import { Signup } from './components/Signup';
import { ChatApp } from './components/ChatApp';
import './index.css';

function AppContent() {
  const { user } = useAuth();
  return user ? <ChatApp /> : <Signup />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
