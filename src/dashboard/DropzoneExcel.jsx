export default function DropzoneExcel({ archivo, onArchivo }) {
  return (
    <>
      <h2 className="arrastre">Arrastre el Excel</h2>
      <label className="dropzone" onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); onArchivo(e.dataTransfer.files[0]); }}>
        <span className="mas">+</span>
        {archivo ? archivo.name : 'Suelte o seleccione un archivo .xlsx o .csv'}
        <input type="file" accept=".xlsx,.csv" onChange={(e) => onArchivo(e.target.files[0])} />
      </label>
    </>
  );
}
