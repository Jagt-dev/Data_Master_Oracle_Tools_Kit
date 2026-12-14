export default function TablaPreview({ columnas, filas }) {
  return (
    <div className="tabla">
      <table>
        <thead><tr>{columnas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i}>{columnas.map((c) => <td key={c}>{fila[c]}</td>)}</tr>
          ))}
          {!filas.length && (
            <tr><td colSpan={columnas.length}>Sin registros. Pulse filtrar para consultar.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
