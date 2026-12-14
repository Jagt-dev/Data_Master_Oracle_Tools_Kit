import { useState } from 'react';
import './App.css';
import './auth.css';
import DashboardLayout from './dashboard/DashboardLayout';
import { cerrarSesion, iniciarSesion, obtenerSesion } from './services/authService';
import userIcon from './assets/icono_de_usuario.svg';

function Home({ onAccess }) {
  return (
    <section className="hero" aria-labelledby="welcome-title">
      <button className="hero-link" type="button" onClick={onAccess}>
        Acceder
      </button>

      <h1 id="welcome-title" className="hero-title">
        <span>BIENVENIDO AL KIT DE HERRAMIENTAS PARA ANALISTAS DE DATOS MAESTROS</span>
        <span>EN ORACLE ERP</span>
      </h1>
    </section>
  );
}

function Login({ onBack, onSuccess }) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setMessage('');
    setLoading(true);

    try {
      const sesion = await iniciarSesion(data.get('username'), data.get('password'));
      onSuccess(sesion);
    } catch (error) {
      setMessage(error.message);
      setLoading(false);
    }
  }

  return (
    <section className="login-panel" aria-label="Inicio de sesión">
      <button className="login-home-link" type="button" onClick={onBack}>
        Inicio
      </button>

      <form className="login-form" onSubmit={handleSubmit}>
        <img className="user-icon" src={userIcon} alt="Icono de usuario" />

        <div className="field-group">
          <label htmlFor="username">Usuario</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            maxLength={50}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={400}
            required
          />
        </div>

        <button className="login-button" type="submit" disabled={loading}>
          {loading ? 'Verificando…' : 'Acceder'}
        </button>

        <p className="login-message login-message--error" role="status" aria-live="polite">
          {message}
        </p>
      </form>
    </section>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(obtenerSesion);
  const [currentView, setCurrentView] = useState('home');

  function handleLogout() {
    cerrarSesion();
    setSesion(null);
    setCurrentView('home');
  }

  let view;
  if (sesion) {
    return <DashboardLayout sesion={sesion} onLogout={handleLogout} />;
  } else if (currentView === 'home') {
    view = <Home onAccess={() => setCurrentView('login')} />;
  } else {
    view = <Login onBack={() => setCurrentView('home')} onSuccess={setSesion} />;
  }

  return <main className="app-view">{view}</main>;
}