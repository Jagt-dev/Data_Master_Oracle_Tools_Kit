export default function ToggleModo({ modo, onCambiar }) {
  return (
    <div className="toggle">
      {['Manual', 'Plantilla'].map((m) => (
        <button key={m} aria-pressed={modo === m} onClick={() => onCambiar(m)}>{m}</button>
      ))}
    </div>
  );
}
