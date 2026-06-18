import { type FormEvent, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Signup.css';

export function Signup() {
  const { signup } = useAuth();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError('Please enter a username');
      return;
    }
    if (trimmed.length < 2) {
      setError('Username must be at least 2 characters');
      return;
    }
    signup(trimmed);
  }

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-icon">💬</div>
        <h1>Ollama Chat</h1>
        <p className="signup-subtitle">Sign up to start chatting with AI</p>

        <form onSubmit={handleSubmit} className="signup-form">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError('');
            }}
            autoFocus
          />
          {error && <p className="signup-error">{error}</p>}
          <button type="submit">Start Chatting</button>
        </form>
      </div>
    </div>
  );
}
