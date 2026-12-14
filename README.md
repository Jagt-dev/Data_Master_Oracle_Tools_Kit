===============================================================================
 ORACLE DATA MASTER TOOLS KIT (DMOTK) - DEMO 1
 Guia de funcionamiento, encendido/apagado y archivos del proyecto
 Universidad de Managua - Grupo DI11A
===============================================================================

CONTENIDO
  1. Que hace la demo
  2. Arquitectura y contenedores
  3. Encender y apagar todo
  4. Como funciona cada operacion
  5. Reglas de negocio y validaciones
  6. Base de datos
  7. Archivos del proyecto
  8. Actualizar el codigo (reconstruir contenedores)
  9. Copia de seguridad de la base de datos
 10. Problemas frecuentes
 11. Pendientes y limitaciones de la demo


===============================================================================
 1. QUE HACE LA DEMO
===============================================================================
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


===============================================================================
 2. ARQUITECTURA Y CONTENEDORES
===============================================================================
  Navegador (React, Vite, puerto 5173)
        |  HTTP + JSON (token JWT en el encabezado Authorization)
        v
  DMOTK_API  (C# .NET 10, Clean Architecture)       puerto 8080 publicado
        |                       |
        |  red interna          |  red interna
        v                       v
  DMOTK_PYTHON_ENGINE       DMOTK  (SQL Server 2025)  puerto 1433 publicado
  (FastAPI, Pandas,         base de datos DATOS_MAESTROS
   OpenPyXL) puerto 8000
   solo dentro de la red

Todos los contenedores comparten la red de Podman "dmotk-network".

  Contenedor            Imagen                              Funcion
  --------------------  ----------------------------------  -----------------------
  DMOTK                 mcr.microsoft.com/mssql/server:     Base de datos. Ya
                        2025-latest                         existia; no se recrea.
  DMOTK_PYTHON_ENGINE   localhost/dmotk_python_engine:1.0   Valida datos y genera
                                                            el Excel de Oracle.
  DMOTK_API             localhost/dmotk_api:1.0             API REST, login,
                                                            permisos y trafico
                                                            hacia Python y SQL.

El frontend React NO corre en contenedor: se ejecuta con "npm run dev" desde
la carpeta DMOTK_app.

Secretos de Podman usados por DMOTK_API (se crearon una sola vez):
  dmotk_conn      cadena de conexion a SQL Server
  dmotk_jwt_key   llave con la que se firman los tokens
Los secretos se leen al CREAR el contenedor; si cambian, hay que recrear
DMOTK_API (seccion 8).

Capas de la API (Clean Architecture; las dependencias apuntan hacia Domain):
  OracleDataMaster.Domain          entidades, interfaces de repositorio
  OracleDataMaster.Application     casos de uso, DTOs, puertos
  OracleDataMaster.Infrastructure  Dapper/SQL Server, JWT, cliente HTTP a Python
  OracleDataMaster.WebAPI          controladores, errores, salud, Program.cs


===============================================================================
 3. ENCENDER Y APAGAR TODO
===============================================================================
Los comandos se ejecutan en la terminal del servidor Fedora, con el MISMO
usuario con el que se crearon los contenedores (si se crearon con sudo,
anteponer sudo a todos los comandos podman).

--- 3.1 ENCENDER (en este orden: base de datos, motor Python, API, web) ---

  podman start DMOTK
  sleep 20                      # SQL Server tarda unos segundos en abrir
  podman start DMOTK_PYTHON_ENGINE
  podman start DMOTK_API

  # Comprobar
  podman ps
  curl -i http://localhost:8080/health/ready      # debe responder 200

  # Frontend (en el equipo donde se desarrolla)
  cd ~/Escritorio/UNIVERSIDAD/ING_DE_SOFTWARE/DATA_MASTER_ORACLE_TOOL_KIT/DMOTK_app
  npm run dev                   # abrir http://localhost:5173

--- 3.2 APAGAR (orden inverso) ---

  # Frontend: Ctrl+C en la terminal de npm
  podman stop DMOTK_API
  podman stop DMOTK_PYTHON_ENGINE
  podman stop DMOTK              # ultimo, para que SQL Server cierre limpio

  Los datos NO se pierden al apagar: quedan en el contenedor DMOTK.
  NO usar "podman rm DMOTK": eso si borraria la base de datos.

--- 3.3 REINICIAR UN SOLO SERVICIO ---

  podman restart DMOTK_API
  podman restart DMOTK_PYTHON_ENGINE

--- 3.4 VER ESTADO Y REGISTROS ---

  podman ps -a --filter name=DMOTK
  podman logs --tail 50 DMOTK_API
  podman logs --tail 50 DMOTK_PYTHON_ENGINE
  podman logs --tail 50 DMOTK
  podman logs -f DMOTK_API       # seguir en vivo (Ctrl+C para salir)

--- 3.5 ARRANQUE AUTOMATICO TRAS REINICIAR EL SERVIDOR ---
Los contenedores API y Python se crearon con --restart=unless-stopped, y la
cuenta de usuario debe poder correr servicios sin sesion abierta:

  sudo loginctl enable-linger "$USER"
  systemctl --user enable podman-restart.service

Excepcion: un contenedor detenido a mano con "podman stop" NO vuelve a
arrancar solo tras un reinicio; hay que iniciarlo con "podman start" (3.1).
Si DMOTK no arranca solo despues de reiniciar el servidor, iniciarlo asi.

--- 3.6 AYUDA PARA CONSULTAR SQL SERVER DESDE LA TERMINAL ---

  read -rs -p "Clave de sa: " SA_PASS; export SA_PASS
  sql() { podman exec -i DMOTK /opt/mssql-tools18/bin/sqlcmd -C -I -b \
          -S localhost -U sa -P "$SA_PASS" "$@"; }

  sql -d DATOS_MAESTROS -Q "SELECT NombreUsuario, Activo FROM dbo.Usuarios"
  sql -d DATOS_MAESTROS -Q "SELECT TOP 20 * FROM dbo.Auditorias ORDER BY AuditoriaId DESC"

La opcion -I es obligatoria: las tablas usan indices filtrados que la exigen.

--- 3.7 DIRECCIONES UTILES ---

  Aplicacion web ........ http://localhost:5173
  API (salud) ........... http://IP_DEL_SERVIDOR:8080/health/ready
  Swagger (pruebas API) . http://IP_DEL_SERVIDOR:8080/swagger
  Puerto del firewall ... sudo firewall-cmd --permanent --add-port=8080/tcp
                          sudo firewall-cmd --reload


===============================================================================
 4. COMO FUNCIONA CADA OPERACION
===============================================================================

--- 4.1 INICIO DE SESION ---
  1. React envia POST /api/auth/login { nombreUsuario, contrasena }.
  2. AuthController -> AutenticarUsuarioUseCase -> UsuarioRepository.
  3. El repositorio llama al procedimiento dbo.sp_Usuarios_Autenticar. El hash
     (SHA2_512 + salt) se valida DENTRO de SQL Server; la API nunca ve hashes.
  4. Si es correcto, la API genera un JWT (dura 60 minutos) con el rol en el
     claim "role" y React lo guarda en localStorage.
  5. Credenciales incorrectas -> HTTP 401. Mas de 10 intentos por minuto desde
     la misma IP -> HTTP 429.

--- 4.2 FILTRAR (boton "filtrar") ---
  GET /api/maestros/{entidad}?campo=valor  -> MaestrosController ->
  MaestrosUseCase -> MaestroRepository -> sp_..._Filtrar.
  Maximo 200 filas por consulta. Texto: coincidencia parcial; codigos y
  numeros: coincidencia exacta. MASTERS usa sp_Masters_Consultar (articulos
  con sus precios y descuentos).

--- 4.3 INSERTAR / ACTUALIZAR ---
  Manual:    POST /api/maestros/{entidad}/manual    (JSON del formulario)
  Plantilla: POST /api/maestros/{entidad}/plantilla (archivo .xlsx o .csv)

  Paso a paso:
  1. La API reenvia los datos a Python (/procesar-manual o /procesar-excel).
  2. Python valida columnas, tipos, rangos, fechas y duplicados.
  3. Si hay errores: HTTP 422 con la lista (fila, columna, motivo). NO se guarda
     NADA (todo o nada).
  4. ARTICULOS y CLIENTES: se guardan con sp_..._Insertar y se responde un JSON
     de confirmacion. No se genera Excel.
  5. PRECIOS y DESCUENTOS: dentro de UNA transaccion SQL
       a) sp_Precios_UpsertLote / sp_Descuentos_UpsertLote hace MERGE y
          devuelve "Create" o "Update" por cada fila;
       b) la API envia esas filas a Python (/generar-plantilla-oracle/{entidad});
       c) Python arma el .xlsx y la API lo devuelve al navegador;
       d) React lo descarga solo y refresca la tabla.
     Si falla la generacion del Excel, la transaccion se revierte y no queda
     nada guardado; al reintentar, el registro vuelve a salir como "Create".
  6. Cada operacion (exitosa o con error de base de datos) queda en
     dbo.Auditorias.

--- 4.4 PERMISOS POR ROL ---
  Roles: ADMIN, JEFE, ANALISTA_DE_DATOS_MAESTROS, OTROS_ANALISTAS_DE_VENTAS.
  - Consultar (filtrar): cualquier usuario con sesion iniciada.
  - Insertar / actualizar: solo ADMIN y ANALISTA_DE_DATOS_MAESTROS. Otro rol
    recibe HTTP 403.
  - MASTERS es solo consulta (su boton "insertar" esta deshabilitado).


===============================================================================
 5. REGLAS DE NEGOCIO Y VALIDACIONES
===============================================================================

--- 5.1 CLAVE QUE DECIDE SI UN REGISTRO ES NUEVO O YA EXISTE ---
  Articulos .... Codigo_Articulo
  Clientes ..... (Codigo_Organizacion, Codigo_Sitio)
  Precios ...... (Codigo_Articulo, Unidad_de_Medida, Lista_de_Precios)
  Descuentos ... (Codigo_Articulo, Unidad_de_Medida, Regla_de_Descuento,
                  Codigo_Sitio)

  Misma clave -> se ACTUALIZA ("Update"). Clave distinta -> se CREA ("Create").
  Cambiar la UMS o la lista de un precio crea un precio nuevo; no modifica el
  anterior.

--- 5.2 DEPENDENCIAS ---
  Un precio o un descuento solo se guarda si su articulo existe y esta activo.
  Primero se crea el articulo en ARTICULOS; despues su precio o descuento.
  Error tipico: "El articulo 123 no existe o esta inactivo".

--- 5.3 VALIDACIONES DE PYTHON ---
  - El Excel/CSV debe traer EXACTAMENTE las columnas de la entidad (ni mas ni
    menos) con estos nombres:
      ARTICULOS   Codigo_Articulo, Descripcion, Bodega, Unidad_Principal,
                  Unidad_Secundaria, Factor, Marca
      CLIENTES    Codigo_Organizacion, Nombre_Organizacion, Codigo_Sitio,
                  Nombre_Sitio, Agente, Lista_de_Precios
      PRECIOS     Codigo_Articulo, Descripcion, Unidad_de_Medida,
                  Unidad_de_Medida_Principal, Precio_Base, Lista_de_Precios
      DESCUENTOS  Codigo_Articulo, Descripcion, Unidad_de_Medida,
                  Regla_de_Descuento, Porcentaje, Codigo_Sitio, Fecha_Inicio,
                  Fecha_Final
  - Todos los campos son obligatorios en esta demo, excepto Marca (la columna
    debe existir, pero puede ir vacia).
  - Codigos y Factor: enteros positivos. Precio_Base: numero >= 0, con punto
    decimal. Porcentaje: entre 0 y 100.
  - Fechas: AAAA-MM-DD o DD/MM/AAAA; Fecha_Final no puede ser anterior a
    Fecha_Inicio.
  - Filas duplicadas o con la misma clave dentro del archivo se rechazan.
  - Limite: 10 MB y 20,000 filas por archivo. Solo .xlsx o .csv (el CSV puede
    usar coma o punto y coma).

--- 5.4 EXCEL DE SALIDA (PRECIOS y DESCUENTOS) ---
  Nombre: Plantilla_Oracle_Precios_AAAAMMDD_HHMMSS.xlsx (o ..._Descuentos_...).
  Contiene todas las columnas recibidas mas:
    operacion ........ Create o Update
    Id_Precio ........ Codigo_Articulo_UMS_Lista_de_Precios
    Id_Descuento ..... Codigo_Articulo_UMS_Regla_de_Descuento_Codigo_Sitio
  Ejemplo de Id_Precio: 100001_UND_LISTA_GENERAL


===============================================================================
 6. BASE DE DATOS (DATOS_MAESTROS)
===============================================================================
Tablas: Roles, Usuarios, Codigos_De_Articulos, Clientes, Precios, Descuentos,
        Auditorias.
Vista:  vw_Masters (alimenta la pestana MASTERS).
Todas las tablas maestras llevan Activo, FechaCreacion y FechaActualizacion;
las bajas son logicas (Activo = 0), nunca se borra fisicamente.

Procedimientos que usa la API:
  sp_Usuarios_Autenticar
  sp_Codigos_De_Articulos_Filtrar / _Insertar
  sp_Clientes_Filtrar / _Insertar
  sp_Precios_Filtrar / _UpsertLote
  sp_Descuentos_Filtrar / _UpsertLote
  sp_Masters_Consultar
  sp_Auditorias_Insertar
Existen tambien (sin boton en la web todavia): sp_..._Eliminar de cada tabla,
CRUD de Roles y Usuarios, sp_Auditorias_Filtrar.

Datos de prueba: 4 articulos (100001 a 100004), 4 clientes, 4 precios y
4 descuentos ficticios, y el usuario "admin".
La tabla dbo.MaestrosPreparacion (version anterior de la demo, si se llego a
crear) ya no se usa.

Orden de los scripts (una sola vez, desde la carpeta del proyecto):
  1. database/dmotk_maestros.sql      tablas, procedimientos, vista y datos
  2. database/plantillas_oracle.sql   upsert por lote y clave de descuentos
Ambos con sqlcmd -C -I -b (ver 3.6). El usuario "admin" debe existir y estar
activo antes, porque los datos de prueba se auditan con UsuarioId = 1.


===============================================================================
 7. ARCHIVOS DEL PROYECTO
===============================================================================

--- 7.1 EN EL SERVIDOR: carpeta dmotk/ (dmotk_completo.zip) ---

  backend/
    Containerfile                         imagen de DMOTK_API
    .containerignore
    OracleDataMaster.Domain/
      Entities/Rol.cs, Usuario.cs, CodigosRol.cs
      Repositories/IUsuarioRepository.cs, IRolRepository.cs,
                   IMaestroRepository.cs
    OracleDataMaster.Application/
      DTOs/LoginDtos.cs, MaestrosDtos.cs
      Ports/IJwtTokenGenerator.cs, IMotorPythonService.cs
      UseCases/AutenticarUsuarioUseCase.cs, MaestrosUseCase.cs
    OracleDataMaster.Infrastructure/
      DependencyInjection.cs              registro de servicios
      Persistence/SqlConnectionFactory.cs, UsuarioRepository.cs,
                  RolRepository.cs, MaestroRepository.cs
      Security/JwtOptions.cs, JwtTokenGenerator.cs
      Python/MotorPythonHttpClient.cs     cliente HTTP hacia Python
    OracleDataMaster.WebAPI/
      Program.cs                          CORS, JWT, limite de intentos, Swagger
      appsettings.json
      Controllers/AuthController.cs, MaestrosController.cs
      Middleware/ManejadorErrores.cs
      Health/Comprobaciones.cs            /health y /health/ready

  python_engine/
    Containerfile                         imagen de DMOTK_PYTHON_ENGINE
    requirements.txt                      FastAPI, Pandas, NumPy, OpenPyXL
    main.py                               validaciones y generacion del Excel

  database/
    dmotk_maestros.sql                    tablas, procedimientos, datos de prueba
    plantillas_oracle.sql                 upsert por lote (Create/Update)

  frontend/                               copia de los archivos de React
  comandos_podman_fedora.txt              comandos paso a paso de instalacion
  crear_solucion.sh                       genera la solucion .NET (opcional)
  README.md                               resumen tecnico corto

--- 7.2 EN EL EQUIPO DE DESARROLLO: DMOTK_app/ (React + Vite) ---

  index.html, package.json, vite.config.js, eslint.config.js   (de Vite)
  src/
    main.jsx                              punto de entrada
    index.css, App.css, auth.css          estilos (inicio, login)
    assets/icono_de_usuario.svg
    App.jsx                               inicio, login y paso al panel
    services/authService.js               login y sesion (localStorage)
    services/maestrosService.js           filtrar, insertar y descargar Excel
    dashboard/
      DashboardLayout.jsx                 pantalla principal y botones
      Sidebar.jsx                         menu lateral
      ToggleModo.jsx                      interruptor Manual / Plantilla
      FormularioManual.jsx                formulario por entidad
      DropzoneExcel.jsx                   arrastrar y soltar archivo
      TablaPreview.jsx                    tabla de resultados
      entidades.js                        campos y etiquetas de cada entidad
      Dashboard.css                       estilos del panel
  .env.local (opcional)                   VITE_API_URL=http://IP_SERVIDOR:8080
                                          (solo si la API esta en otro equipo)

--- 7.3 DOCUMENTACION ---

  Oracle_Data_Master_Tools_Kit_Requisitos_Analisis_Diseno.docx
      Documento Word: metodologia en Cascada, requisitos (RF y RNF), actores,
      casos de uso y diagramas UML (puntos 3 al 17).


===============================================================================
 8. ACTUALIZAR EL CODIGO (RECONSTRUIR CONTENEDORES)
===============================================================================
Despues de cambiar archivos del backend o de python_engine, desde la carpeta
del proyecto (la que contiene backend/, python_engine/ y database/):

  # Solo si cambio el motor Python
  podman build -t localhost/dmotk_python_engine:1.0 -f python_engine/Containerfile python_engine
  podman run -d --replace --name DMOTK_PYTHON_ENGINE \
    --network dmotk-network --network-alias dmotk-python-engine \
    --restart=unless-stopped localhost/dmotk_python_engine:1.0

  # Solo si cambio el backend C#
  podman build -t localhost/dmotk_api:1.0 -f backend/Containerfile backend
  podman run -d --replace --name DMOTK_API --network dmotk-network \
    --restart=unless-stopped -p 8080:8080 \
    --secret dmotk_conn,type=env,target=ConnectionStrings__DatosMaestros \
    --secret dmotk_jwt_key,type=env,target=Jwt__Key \
    -e PythonEngine__BaseUrl=http://dmotk-python-engine:8000/ \
    -e Cors__AllowedOrigins__0=http://localhost:5173 \
    -e Swagger__Enabled=true \
    localhost/dmotk_api:1.0

IMPORTANTE: construir la imagen NO basta; hay que recrear el contenedor con
"podman run --replace" para que use la imagen nueva. Estos comandos no tocan
el contenedor DMOTK ni sus datos.

Cambios en React: Vite recarga solo; si no, Ctrl+Shift+R en el navegador.
Si React se abre desde otro equipo o direccion, cambiar el origen permitido:
  -e Cors__AllowedOrigins__0=http://DIRECCION_DE_REACT:5173
y recrear DMOTK_API.


===============================================================================
 9. COPIA DE SEGURIDAD DE LA BASE DE DATOS
===============================================================================
  podman exec DMOTK /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$SA_PASS" \
    -Q "BACKUP DATABASE DATOS_MAESTROS TO DISK='/var/opt/mssql/data/DATOS_MAESTROS.bak' WITH INIT"
  podman cp DMOTK:/var/opt/mssql/data/DATOS_MAESTROS.bak ~/DATOS_MAESTROS.bak

Recomendable antes de cada demostracion importante. ($SA_PASS: ver 3.6.)


===============================================================================
 10. PROBLEMAS FRECUENTES
===============================================================================
  Sintoma                                   Causa y solucion
  ----------------------------------------  ----------------------------------
  404 en /api/maestros/...                  DMOTK_API es una version vieja.
                                            Reconstruir y recrear (seccion 8).
  Login: "Usuario o contrasena incorrectos" Contrasena distinta, o "admin" esta
                                            inactivo:
                                            sql -d DATOS_MAESTROS -Q "UPDATE
                                            dbo.Usuarios SET Activo=1 WHERE
                                            NombreUsuario=N'admin'"
  "Demasiados intentos" (429)               Esperar un minuto.
  503 "base de datos no disponible"         DMOTK apagado o sin red. Ver 3.1 y
                                            "podman logs DMOTK_API".
  503 "motor ... no disponible"             DMOTK_PYTHON_ENGINE apagado.
  Error de CORS en la consola del navegador El origen de React no coincide con
                                            Cors__AllowedOrigins__0 (seccion 8).
  "El articulo N no existe o esta inactivo" Crear primero el articulo (5.2).
  "Tu sesion expiro"                        El token dura 60 min: cerrar sesion
                                            y entrar de nuevo.
  Se guarda pero no se descarga el Excel,   maestrosService.js / DashboardLayout
  o "Cannot read properties of null"        .jsx desactualizados: copiar las
                                            versiones nuevas (7.2).
  El Excel no se descarga pero no hay error Revisar que el navegador no bloquee
                                            descargas del sitio.
  "podman build" de la API falla            Buscar lineas "error CS..." en la
                                            salida: indican el archivo y linea.
  DMOTK no esta en la red                   podman network connect dmotk-network DMOTK
  (el API no conecta a SQL)                 Si DMOTK usa red "pasta" y no deja:
                                            usar la alternativa del paso 6 de
                                            comandos_podman_fedora.txt.


===============================================================================
 11. PENDIENTES Y LIMITACIONES DE LA DEMO
===============================================================================
  Seguridad (antes de usarlo fuera de una demostracion):
  - La API se conecta con el usuario "sa". Crear un inicio de sesion propio con
    permiso solo para ejecutar los procedimientos necesarios.
  - La comunicacion es HTTP: las credenciales viajan sin cifrar en la red
    local. Falta activar HTTPS.
  - El hash de contrasenas es SHA2-512 + salt, que el propio script SQL indica
    como NO suficiente para produccion; migrar a PBKDF2 o Argon2id.
  - El token se guarda en localStorage (cualquier script de la pagina podria
    leerlo).
  - Swagger esta habilitado (Swagger__Enabled=true): desactivarlo.

  Funcionalidad:
  - No hay botones para dar de baja (eliminar) registros, ni para administrar
    usuarios y roles desde la web, aunque los procedimientos ya existen.
  - MASTERS es solo consulta.
  - La plantilla de Oracle tiene las columnas recibidas + operacion + Id;
    el formato exacto que exige el equipo tecnico de Oracle esta por confirmar.
  - Vigencias de descuentos que se traslapan no se detectan.
  - En el modo Plantilla, el Excel no se previsualiza antes de insertar.
  - Las pruebas fueron manuales; no hay pruebas automatizadas.

===============================================================================
