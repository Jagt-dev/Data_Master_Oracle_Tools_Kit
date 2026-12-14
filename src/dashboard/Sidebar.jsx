const OPCIONES = ['articulos', 'clientes', 'precios', 'descuentos', 'masters'];

export default function Sidebar({ activa, onElegir, onLogout }) {
  return (
    <nav className="sidebar">
      <div className="marca"><span />DMOTK</div>
      {OPCIONES.map((o) => (
        <button key={o} className={o === activa ? 'activa' : ''} onClick={() => onElegir(o)}
          aria-current={o === activa ? 'page' : undefined}>
          {o.toUpperCase()}
        </button>
      ))}
      <button className="salir" onClick={onLogout}>Cerrar sesión</button>
    </nav>
  );
}
