import { useState } from 'react';
import './App.css';
import './auth.css';
import DashboardLayout from './dashboard/DashboardLayout';
import { cerrarSesion, iniciarSesion, obtenerSesion } from './services/authService';
import userIcon from './assets/icono_de_usuario.svg';

function Home({ onAccess }) {
  return (
    <main className="home">

      <header className="home-header">
        <div className="brand">
          <span className="brand-name">DMOTK - </span>
          <span className="brand-description">
            DATA MASTER TOOLS KIT
          </span>
        </div>

        <button
          className="header-access"
          type="button"
          onClick={onAccess}
        >
          Acceder
        </button>
      </header>

      <section className="hero">

        <div className="hero-content">
          <span className="hero-tag">
            HERRAMIENTAS PARA DATOS MAESTROS
          </span>

          <h1>
            GESTIONA Y AUDITA 
            <span> DATOS MAESTROS</span>
          </h1>

          <p>
            Una aplicacion web para auditar, administrar y suministrar
            datos maestros. Con herramientas para facilitar las actividades del
            analista de datos maestros en la crecion de plantilla gigantes
            para la carga masiva de datos, auditoria de datos y generacion de reportes.
          </p>

          <button
            className="primary-button"
            type="button"
            onClick={onAccess}
          >
            Acceder al sistema
            <span aria-hidden="true"> →</span>
          </button>
        </div>

        <div className="hero-visual">
          {/* Aquí iría una ilustración o vista
              conceptual de la herramienta */}
        </div>

      </section>

    </main>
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
      const sesion = await iniciarSesion(
        data.get('username'),
        data.get('password')
      );

      onSuccess(sesion);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'No fue posible iniciar sesión. Inténtalo nuevamente.'
      );

      setLoading(false);
    }
  }

  return (
    <main className="login-page">

      {/* Encabezado */}
      <header className="login-topbar">

        <div className="login-brand">
          <span className="login-brand-mark">DM</span>

          <div className="login-brand-copy">
            <strong>DMOTK</strong>
            <span>DATA MASTER TOOLS KIT</span>
          </div>
        </div>

        <button
          className="login-home-link"
          type="button"
          onClick={onBack}
        >
          <span aria-hidden="true">←</span> Inicio
        </button>

      </header>

      {/* Contenedor principal */}
      <section className="login-main">

        <div className="login-card">

          {/* Formulario */}
          <div className="login-card-form">

            <div className="login-heading">

              <span className="login-eyebrow">
                <span className="login-indicator"></span>
                ACCESO INTERNO
              </span>

              <h1>Iniciar sesión</h1>

              <p>
                Ingresa tus credenciales para continuar
                al entorno de trabajo.
              </p>

            </div>

            <form
              className="login-form"
              onSubmit={handleSubmit}
              aria-busy={loading}
            >

              <div className="field-group">

                <label htmlFor="username">
                  Usuario
                </label>

                <input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Ingresa tu usuario"
                  autoComplete="username"
                  maxLength={50}
                  required
                  disabled={loading}
                />

              </div>

              <div className="field-group">

                <label htmlFor="password">
                  Contraseña
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Ingresa tu contraseña"
                  autoComplete="current-password"
                  maxLength={400}
                  required
                  disabled={loading}
                />

              </div>

              <button
                className="login-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'Verificando...'
                  : 'Acceder al sistema'}

                {!loading && (
                  <span aria-hidden="true"> →</span>
                )}
              </button>

              <p
                className={`login-message ${message ? 'is-error' : ''}`}
                role={message ? 'alert' : 'status'}
                aria-live="polite"
              >
                {message}
              </p>

            </form>

          </div>

          {/* Panel informativo */}
          <aside className="login-card-aside">

            <span className="login-aside-kicker">
              DMOTK / ORACLE ERP
            </span>

            <div className="login-aside-content">

              <span className="login-aside-decoration">
                DM
              </span>

              <h2>
                Gestión de datos maestros.
              </h2>

              <p>
                Herramientas internas para apoyar
                las actividades del analista de datos maestros.
              </p>

            </div>

            <div className="login-aside-footer">
              <span className="login-aside-dot"></span>
              PORTAL DE USO INTERNO
            </div>

          </aside>

        </div>

      </section>

      {/* Pie de página */}
      <footer className="login-footer">
        DATA MASTER TOOLS KIT
        <span>·</span>
        ACCESO PARA PERSONAL AUTORIZADO
      </footer>

    </main>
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