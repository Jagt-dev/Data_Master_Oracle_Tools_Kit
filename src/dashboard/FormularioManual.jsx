export default function FormularioManual({ campos, valores, onCambiar }) {
  return (
    <div className="formulario">
      {campos.filter(([, , tipo]) => tipo !== null).map(([nombre, etiqueta, tipo = 'text']) => (
        <label key={nombre}>
          {etiqueta}
          <input type={tipo} step="any" value={valores[nombre] ?? ''}
            onChange={(e) => onCambiar({ ...valores, [nombre]: e.target.value })} />
        </label>
      ))}
    </div>
  );
}
