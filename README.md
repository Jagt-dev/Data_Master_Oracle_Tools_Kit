=====================================================
 ORACLE DATA MASTER TOOLS KIT (DMOTK) - DEMO 1
 ====================================================

CONTENIDO
  1. Que hace la demo
 
=====================================================
 1. QUE HACE LA DEMO
=====================================================
Plataforma web para administrar datos maestros que luego se cargan en Oracle
Fusion Cloud (Articulos, Clientes, Precios y Descuentos).

  - Inicio de sesion con roles (JWT).
  - Consulta de registros con filtros (boton "filtrar").
  - Insercion / actualizacion por formulario (modo Manual) o por archivo
    Excel/CSV arrastrado (modo Plantilla).
  - Validacion automatica con Python/Pandas antes de guardar nada.
  - En PRECIOS y DESCUENTOS, al insertar se descarga automaticamente la
    plantilla de Oracle en Excel, con las columnas "operacion" (Create/Update)
    e "Id_Precio" / "Id_Descuento".
  - Auditoria de cada operacion en la tabla dbo.Auditorias.

