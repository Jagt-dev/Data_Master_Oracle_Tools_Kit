import { obtenerSesion } from './authService';

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

function descargar(blob, disposicion) {
  const nombre = /filename="?([^";]+)"?/i.exec(disposicion ?? '')?.[1] ?? 'Plantilla_Oracle.xlsx';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function pedir(ruta, opciones = {}) {
  const sesion = obtenerSesion();
  if (!sesion) throw new Error('Tu sesión expiró. Cierra sesión y vuelve a entrar.');
  const r = await fetch(`${API}/api/maestros/${ruta}`, {
    ...opciones,
    headers: { ...opciones.headers, Authorization: `Bearer ${sesion.token}` },
  }).catch(() => { throw new Error('No se pudo conectar con la API.'); });
  if (r.ok && r.headers.get('Content-Type')?.includes('spreadsheetml')) {
    descargar(await r.blob(), r.headers.get('Content-Disposition'));
    return { valido: true, descargado: true, errores: [] };
  }
  const datos = await r.json().catch(() => null);
  if (r.ok || r.status === 422) return datos;
  const mensajes = { 401: 'Sesión no válida.', 403: 'Tu rol no permite insertar.' };
  throw new Error(mensajes[r.status] ?? datos?.title ?? 'No se pudo completar la operación.');
}

export const filtrarRegistros = (entidad, filtros = {}) =>
  pedir(`${entidad}?${new URLSearchParams(filtros)}`);

export const insertarManual = (entidad, datos) =>
  pedir(`${entidad}/manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });

export function insertarPlantilla(entidad, archivo) {
  const body = new FormData();
  body.append('archivo', archivo);
  return pedir(`${entidad}/plantilla`, { method: 'POST', body });
}