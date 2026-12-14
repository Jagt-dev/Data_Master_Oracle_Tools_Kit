const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
const CLAVE_SESION = 'dmotk.sesion';

const MENSAJES = {
  400: 'Revisa el usuario y la contraseña que escribiste.',
  401: 'Usuario o contraseña incorrectos.',
  429: 'Demasiados intentos. Espera un minuto y vuelve a probar.',
  503: 'La base de datos no está disponible. Intenta más tarde.',
};

export async function iniciarSesion(nombreUsuario, contrasena) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombreUsuario, contrasena }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('No se pudo conectar con la API. Verifica que esté en ejecución.');
  }

  if (!respuesta.ok) {
    throw new Error(MENSAJES[respuesta.status] ?? 'No se pudo iniciar sesión.');
  }

  const sesion = await respuesta.json();
  // El token queda en localStorage hasta cerrar sesión o expirar.
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

export function obtenerSesion() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));
    if (sesion && new Date(sesion.expiraUtc) > new Date()) return sesion;
  } catch {
    // Dato dañado: se descarta.
  }
  cerrarSesion();
  return null;
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
}