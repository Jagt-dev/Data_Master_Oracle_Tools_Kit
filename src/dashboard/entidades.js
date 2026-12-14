// [columna, etiqueta, tipo de input]. Tipo null: solo aparece en la tabla.
export const ENTIDADES = {
  articulos: [
    ['Codigo_Articulo', 'Codigo Articulo', 'number'], ['Descripcion', 'Descripcion'],
    ['Bodega', 'Bodega'], ['Unidad_Principal', 'UMP'], ['Unidad_Secundaria', 'UMS'],
    ['Factor', 'Factor', 'number'], ['Marca', 'Marca', null],
  ],
  clientes: [
    ['Codigo_Organizacion', 'Codigo Org.', 'number'], ['Nombre_Organizacion', 'Nombre Org.'],
    ['Codigo_Sitio', 'Codigo Sitio', 'number'], ['Nombre_Sitio', 'Nombre Sitio'],
    ['Agente', 'Agente'], ['Lista_de_Precios', 'Lista de Precios'],
  ],
  precios: [
    ['Codigo_Articulo', 'Codigo Articulo', 'number'], ['Descripcion', 'Descripcion'],
    ['Unidad_de_Medida', 'UMS'], ['Unidad_de_Medida_Principal', 'UMP'],
    ['Precio_Base', 'Precio Base', 'number'], ['Lista_de_Precios', 'Lista_de_Precios'],
  ],
  descuentos: [
    ['Codigo_Articulo', 'Codigo Articulo', 'number'], ['Descripcion', 'Descripcion'],
    ['Unidad_de_Medida', 'UM'], ['Regla_de_Descuento', 'Regla_de_Desc'],
    ['Porcentaje', 'Porcentaje', 'number'], ['Codigo_Sitio', 'Codigo Sitio', 'number'],
    ['Fecha_Inicio', 'Fecha Inicio', 'date'], ['Fecha_Final', 'Fecha Final', 'date'],
  ],
};
