import { useState } from 'react';
import * as api from '../services/maestrosService';
import { ENTIDADES } from './entidades';
import Sidebar from './Sidebar';
import ToggleModo from './ToggleModo';
import FormularioManual from './FormularioManual';
import DropzoneExcel from './DropzoneExcel';
import TablaPreview from './TablaPreview';
import './Dashboard.css';

function Seccion({ entidad }) {
  const campos = ENTIDADES[entidad];
  const esMasters = !campos;
  const [modo, setModo] = useState('Manual');
  const [valores, setValores] = useState({});
  const [archivo, setArchivo] = useState(null);
  const [filas, setFilas] = useState([]);
  const [aviso, setAviso] = useState('');
  const [errores, setErrores] = useState([]);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(accion) {
    setOcupado(true);
    setAviso('');
    setErrores([]);
    try {
      await accion();
    } catch (e) {
      setAviso(e.message);
    }
    setOcupado(false);
  }

  const filtrar = () => ejecutar(async () => {
    const filtros = Object.fromEntries(Object.entries(valores).filter(([, v]) => v));
    setFilas(await api.filtrarRegistros(entidad, filtros));
  });

  const insertar = () => ejecutar(async () => {
    const r = modo === 'Manual'
      ? await api.insertarManual(entidad, valores)
      : await api.insertarPlantilla(entidad, archivo);
    setErrores(r.errores);
    if (!r.valido) return setAviso('No se insertó nada. Corrige estos errores:');
    if (!r.descargado) {
      setFilas(r.registros);
      return setAviso(`Registros insertados: ${r.total}`);
    }
    setAviso('Registros guardados en SQL Server y plantilla de Oracle descargada automáticamente');
    const filtro = modo === 'Manual' ? { Codigo_Articulo: valores.Codigo_Articulo } : {};
    setFilas(await api.filtrarRegistros(entidad, filtro));
  });

  const columnas = esMasters
    ? ['Codigo_Articulo', 'Descripcion', 'Bodega', 'Marca', 'Unidad_de_Medida', 'Lista_de_Precios',
      'Precio_Base', 'Regla_de_Descuento', 'Porcentaje', 'Codigo_Sitio', 'Fecha_Inicio', 'Fecha_Final']
    : campos.map(([c]) => c);
  const manual = modo === 'Manual';

  return (
    <section className="contenido">
      <header>
        <h1>{entidad.toUpperCase()}</h1>
        {!esMasters && <ToggleModo modo={modo} onCambiar={setModo} />}
      </header>

      {manual && !esMasters && (
        <FormularioManual campos={campos} valores={valores} onCambiar={setValores} />
      )}
      {!manual && <DropzoneExcel archivo={archivo} onArchivo={setArchivo} />}

      <p role="status">{aviso}</p>
      {errores.length > 0 && (
        <ul className="errores">
          {errores.map((e, i) => <li key={i}>Fila {e.fila}, {e.columna}: {e.motivo}</li>)}
        </ul>
      )}
      {(manual || filas.length > 0) && <TablaPreview columnas={columnas} filas={filas} />}

      <footer className={manual ? '' : 'centrado'}>
        {manual && <button className="solido" onClick={filtrar} disabled={ocupado}>filtrar</button>}
        <button onClick={insertar} disabled={ocupado || esMasters || (!manual && !archivo)}
          title={esMasters ? 'Inserte desde la sección de cada entidad' : undefined}>
          insertar
        </button>
      </footer>
    </section>
  );
}

export default function DashboardLayout({ sesion, onLogout }) {
  const [entidad, setEntidad] = useState('articulos');
  return (
    <div className="dashboard" data-rol={sesion.rol.codigo}>
      <Sidebar activa={entidad} onElegir={setEntidad} onLogout={onLogout} />
      <Seccion key={entidad} entidad={entidad} />
    </div>
  );
}
