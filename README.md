# Sistema de Inventario de Comunicaciones G4S

Aplicación Web Progresiva (PWA) para administrar inventario, movimientos, solicitudes y reportes de Comunicaciones G4S. La interfaz se sirve como aplicación estática y se conecta a Google Sheets mediante un web app de Google Apps Script.

## Contenido

- [Requisitos y desarrollo local](#requisitos-y-desarrollo-local)
- [Arquitectura](#arquitectura)
- [Funciones de la aplicación](#funciones-de-la-aplicación)
- [Indicadores y reportes](#indicadores-y-reportes)
- [Accesibilidad y diseño adaptable](#accesibilidad-y-diseño-adaptable)
- [Seguridad y operación](#seguridad-y-operación)
- [Configuración de Apps Script](#apps-script)
- [Despliegue](#despliegue)

## Requisitos y desarrollo local

Requiere Node.js 20 o posterior y npm. Instala las dependencias fijadas por `package-lock.json` e inicia Vite:

```bash
npm ci
npm run dev
```

Antes de publicar, ejecuta las pruebas y genera la versión de producción:

```bash
npm test
npm run build
npm run preview
```

`npm run build` genera `dist/`, copia los recursos públicos y prepara el precache del service worker. Vite muestra una advertencia si algún paquete supera el umbral configurado de tamaño; comprueba el resultado del build antes de publicar.

## Arquitectura

* `index.html` define la estructura, navegación y pantallas de la aplicación.
* `src/main.js` gestiona sesión, eventos, estados de interfaz, solicitudes, reportes y exportaciones.
* `src/DashboardCharts.jsx` monta los gráficos del dashboard y de analítica con React y Recharts; la carga se mantiene separada del resto de la interfaz.
* `src/tailwind.css` contiene los estilos de Tailwind, los temas claro/oscuro, los estados de controles y los ajustes de Choices.js.
* `src/services/api.js` centraliza las solicitudes al web app de Apps Script.
* `apps-script/Code.gs` implementa las acciones, validaciones, permisos y reglas transaccionales del backend.
* `tests/apps-script-workflow.test.mjs` prueba los flujos del backend con hojas de cálculo simuladas.
* `package-lock.json` fija las versiones de las dependencias frontend.

## Funciones de la aplicación

* Inicio de sesión en bóveda separada, cambio de contraseña y cierre de sesión por inactividad.
* Búsqueda del catálogo con Choices.js, alta y edición de accesorios.
* El inventario de accesorios indica las unidades recomendadas para comprar por modelo, calculadas según los celulares disponibles más 5 unidades de respaldo. El vidrio templado de G22, G23 y G24 se calcula en conjunto.
* Inventario independiente de celulares devueltos, identificado por serial, con fecha de recepción, modelo, daño/reparación, estado operativo y bitácora de cambios de estado.
* La pestaña **Despachos** lee OTT, SOL y sus estados desde `Pegar_GestionOts`, una hoja del archivo de Google Sheets **Inventario Comunicaciones**. Para trabajar solo con requerimientos, descarga y pega allí el reporte ya filtrado; la app conserva sus validaciones de `Estado OT = Aprobada` y `Estado SOL = Aprobado`. Si el reporte contiene varias tablas con encabezados completos, la lectura procesa cada bloque en orden y la última aparición de cada OTT/SOL actualiza su historial. La SOL completa se excluye de pendientes si alguna OTT figura como `Despachado` o ya tiene un despacho registrado en la app; varias OTT de una SOL todavía se pueden registrar juntas en un mismo lote. El reporte TEMP se pega por separado en `Pegar_DetalleOTT`, que la primera consulta crea si aún no existe; la app extrae puesto/sucursal y motivo de servicio/documento y los relaciona con `Pegar_GestionOts` por OTT, conservando de la fuente principal el estado SOL. La asignación muestra SOL, cliente, puesto y equipo; el puesto toma el dato de sucursal o, si falta, el motivo/documento. Antes de reemplazar los reportes por primera vez, publica la actualización y consulta Despachos una vez para guardar los datos actuales. Desde entonces, `Historial Gestion OTs` y `Historial Detalle OTT` acumulan por OTT/SOL: reemplazar los reportes semanales no elimina solicitudes anteriores y las filas que no vuelven a llegar conservan su último estado conocido; para actualizar ese estado, incluye la solicitud en un reporte posterior. Pendientes e historial se paginan en bloques de 15 resultados; sus tablas tienen filtros y ordenamiento. El historial de la APP resume una fila por SOL, aunque tenga varias OTT, y reúne sus IMEI, modelos y usuarios asociados. Para asignar un equipo, busca por los últimos 6 dígitos del IMEI y elige una sugerencia. Se pueden seleccionar varias OTs y asignar un equipo `Disponible` con IMEI completo a cada una antes de registrar la tanda; cada registro cambia el estado a `Despachado a puesto` y archiva el equipo del inventario activo. El historial conserva los datos de SAMM, la Fecha de registro, IMEI, fecha de despacho y usuario; las OTT/SOL ya gestionadas no pueden despacharse otra vez aunque SAMM siga desactualizado.
* Al registrar asignaciones en **Despachos**, se descarga un Excel con la fecha local del día y los detalles de los registros exitosos de esa tanda. La selección pendiente (OTT/SOL y equipo elegido) se conserva en el almacenamiento de la pestaña del navegador y se restaura al recargar; solicitudes que ya no estén aprobadas o equipos que ya no estén disponibles no se restauran como válidos.
* Los reportes de despacho de equipos quedan agrupados por tanda en **Reportes** y se guardan en la hoja `Despachos equipos` de la base compartida. Desde allí se puede volver a descargar el Excel o copiar al portapapeles el correo de salida, incluida la tabla con puesto, regional y línea asignada.
* La tabla **Asignación de equipos** muestra la regional y permite capturar la línea asignada (por ejemplo, el número o `Tiene`); este dato se conserva en el reporte compartido.
* Para compartir el historial resumido con `IMPORTRANGE`, ejecuta `inicializarHojasDespachosCelulares` desde Apps Script. Crea la hoja `Tabla de historial de despachos`, con una sola fila por SOL y sin columnas de OTT; si una SOL tiene varias OTT, reúne los datos asociados en esa fila. La hoja se actualiza al consultar o registrar despachos desde la aplicación. En el otro documento puedes usar `=IMPORTRANGE("ID_DEL_DOCUMENTO_PRINCIPAL"; "'Tabla de historial de despachos'!A:I")`; la primera vez debes conceder acceso entre documentos.
* El apartado **Analítica de despachos** muestra SOL registradas, abiertas y gestionadas, participación porcentual mensual de SOL únicas, SOL únicas por regional y la antigüedad promedio de solicitudes abiertas. El conteo y el promedio de gestión evitan contar varias veces una SOL con distintas OTT. Esta antigüedad y sus barras mensuales usan días calendario desde Fecha de registro hasta hoy; se agrupan por mes de registro y se excluyen solicitudes anuladas, fechas inválidas y futuras. Para las gráficas de despachos mensuales usa la fecha de cierre de SAMM y, si no hay una fecha válida, la fecha del despacho guardada en la app; sin ninguna de las dos, agrupa como «Sin fecha». La gráfica circular atribuye cada SOL una sola vez al primer usuario de sesión que registró su despacho en la app y omite registros históricos sin usuario. Al seleccionar una porción o el enlace de una persona se abre en una pestaña nueva la lista de SOL atribuidas a ella. Se agregaron 44 SOL históricas informadas por `josue.perez` como atribución de la gráfica; no crean despachos ni reemplazan usuarios registrados en sesión. Tras actualizar `apps-script/Code.gs`, publica una nueva versión del web app para habilitar estas acciones y métricas.
* Selector de sección después del inicio de sesión para ingresar al inventario de celulares o al módulo independiente de radios.
* Inventario de radios separado por serial, con sección propia de accesorios por modelo. La importación administrativa toma «Inventario Maestro» como estado actual y guarda por separado «Registro de Despachos»; las cantidades del campo Serial se clasifican como despachos de accesorios, sin serial de radio ni asociación ficticia. El historial no modifica existencias automáticamente.
* Filtros combinables por columna en el inventario de celulares, con selección múltiple como en el historial; la búsqueda y el filtro de estado siguen disponibles.
* Registro de movimientos con controles de stock y distribución de salidas por cliente, artículo, regional, cantidad y persona destinataria.
* Solicitudes con varias líneas y clientes para una regional y persona destinataria compartidas, con despacho parcial y seguimiento de cantidades solicitadas, entregadas y pendientes por artículo. También se admiten solicitudes de Comunicaciones y la preparación de correos dirigidos a `capmovil@gmail.com`.
* Dashboard resumido con existencias, alertas, solicitudes abiertas, tiempos de entrega y cuatro gráficas operativas. Los celulares enviados a CAPMOVIL por más de 20 días generan una alerta; los equipos en disposición final se archivan automáticamente y no cuentan como retorno del proveedor.
* Seguimiento CAPMOVIL con importación administrativa del historial Excel anterior. Los celulares se agregan al inventario de equipos con el último estado válido y sus movimientos se registran en la bitácora; se evitan duplicados al repetir la importación y solo los ciclos con envío y retorno coherentes alimentan el promedio. Al sustituir un archivo, la opción de reemplazo elimina solo registros de inventario y filas de historial identificadas como importaciones CAPMOVIL, conservando los equipos y movimientos registrados manualmente.
* Gráficas interactivas del dashboard: flujo mensual de entradas y salidas (6 o 12 meses y series conmutables), solicitudes por estado, entregas por regional y accesorios más entregados por periodo.
* Historial de movimientos con filtros multiselección por fecha, artículo, tipo, cantidad, cliente/proveedor, regional, estado y usuario. Los filtros se combinan y la fecha permite alternar el orden.
* Preferencia de tema claro/oscuro persistida en el navegador. El encabezado principal conserva una superficie oscura en ambos temas.
* PWA instalable en dispositivos compatibles con iOS y Android.

### Inicio del módulo de Radios

Después de publicar frontend y Apps Script, un administrador puede entrar a **Radios**, seleccionar `Gestion de radios.xlsx` e importar el archivo. Se toma **Inventario Maestro** como estado actual por serial y por accesorio/modelo; **Registro de Despachos** se conserva aparte. Las pestañas **Inventario radios**, **Inventario accesorios radios**, **Historial despachos radios**, **Historial estados radios** y **Movimientos accesorios radios** se crean en la hoja principal al consultar/importar. Las importaciones repetidas omiten despachos duplicados y conservan estados/stock que ya fueron modificados desde la aplicación. Las líneas con cantidades se reconocen como accesorios; las filas de radios con serial ausente o que no coincide con el maestro quedan señaladas para revisión, sin modificar existencias.

En Radios, el inventario visible contiene únicamente unidades **Disponibles** en la bodega de Comunicaciones. Cualquier radio con otro estado se mueve a **Radios archivados**; al volver a bodega se puede ingresar de nuevo con el mismo serial para reactivarlo y conservar su bitácora. Para registrar una salida, selecciona los radios y los accesorios: el sistema marca los equipos como despachados, los archiva y descuenta las cantidades de accesorios. La lista de accesorios prioriza los modelos seleccionados y permite seleccionar todos los compatibles en un clic; los demás quedan en el grupo de extras. Las salidas y los movimientos se conservan en sus historiales separados.

## Indicadores y reportes

La pestaña **Reportes** contiene el análisis de **Cobertura, reposición y eficiencia**, separado del dashboard para mantener el resumen operativo enfocado. Los parámetros configurables se guardan en el navegador. Al abrir la pestaña se actualiza el análisis; el botón de descarga solicita datos nuevos para que el archivo refleje los parámetros actuales.

Desde Reportes se descargan libros Excel del inventario, movimientos, solicitudes, análisis de inventario o un libro completo. Las consultas de movimientos y solicitudes recorren la paginación del backend.

El botón **Unidades despachadas por mes** genera un libro con un resumen mensual y una pestaña independiente por mes. Cada pestaña incluye totales por accesorio y el detalle de sus salidas confirmadas, con encabezados destacados, filtros y formato numérico. Incluye meses completos hasta el mes anterior, con ceros donde no hubo despachos; excluye movimientos anulados o reversados. El historial de `Registro de Movimientos` es la fuente de estos datos: los periodos anteriores al primer movimiento guardado no se pueden reconstruir a partir del stock actual. Para agrupar las fechas según la zona horaria del inventario, despliega también la actualización de `apps-script/Code.gs`.

El reporte **Análisis de inventario** incluye hojas de resumen, cobertura y reposición, solicitudes abiertas, inventario inmovilizado, clasificación ABC, proveedores, tiempos mensuales, recepciones recientes y solicitudes de proveedor pendientes. Los reportes de datos operativos reflejan el catálogo y el historial consultados al momento de descargar.

### Cómo interpretar los indicadores

* Ajusta el consumo reciente, plazo del proveedor, stock de seguridad, meta de entrega y periodo sin salidas; pulsa **Actualizar análisis** para consultar los indicadores.
* La cobertura compara el stock disponible con las salidas confirmadas promedio del periodo. La reposición sugerida cubre `consumo diario × (plazo del proveedor + stock de seguridad)` y respeta el stock mínimo. Tómala como recomendación para revisión, no como una orden automática.
* La antigüedad y las metas se miden en días calendario desde el registro de la solicitud. El vencimiento aplica a solicitudes de cliente que superan la meta configurada. El cumplimiento se calcula con solicitudes de cliente entregadas en los últimos 90 días; mediana y P90 muestran el tiempo típico y la cola de entregas más demoradas.
* Un artículo inmovilizado conserva stock positivo y no tiene salidas en el periodo elegido. El ABC ordena el valor consumido con el costo actual del catálogo: A hasta aproximadamente 80% acumulado, B hasta 95% y C el resto. Artículos sin costo quedan fuera de la valorización y se contabilizan aparte.
* La gráfica de proveedor mide días calendario entre **Fecha solicitud proveedor** y **Fecha recepción**, muestra la tendencia mensual de los últimos 12 meses, el comparativo por proveedor, las fechas de las recepciones recientes y las solicitudes pendientes. Registra el proveedor al cambiar la solicitud a **Solicitada** y la recepción al marcarla **Recibida** o **Cerrada**; solicitudes anuladas, sin proveedor identificado o con fechas incoherentes no se mezclan en la medición.
* Los valores de consumo y reposición son estimados: los costos usan el valor actual del catálogo, no necesariamente el costo histórico de cada compra. Los parámetros configurados se guardan solo en ese navegador.

## Accesibilidad y diseño adaptable

La interfaz incluye navegación por pestañas compatible con teclado (flechas izquierda/derecha, Inicio y Fin), un enlace para saltar al contenido principal, nombres accesibles para controles de icono, estados anunciados con regiones `aria-live`, anillos de foco visibles y colores adaptados a los temas claro y oscuro. Las tablas y formularios conservan su estructura en pantallas pequeñas; las tablas anchas se consultan mediante desplazamiento horizontal y los controles se reorganizan con breakpoints.

Para validar cambios de interfaz, comprueba los dos temas y tamaños de escritorio, tableta y móvil, además de navegar sin ratón. El build y las pruebas automáticas no sustituyen una auditoría manual con lector de pantalla ni una medición WCAG en cada vista.

## Seguridad y operación
* La identidad guardada en el navegador solo mantiene la sesión de la pestaña; no reemplaza la autenticación del servidor.
* La aplicación cierra la sesión después de una hora sin interacción. Apps Script extiende el vencimiento del token con cada solicitud autenticada (hasta seis horas desde la última actividad), para evitar que una jornada activa pierda la sesión por el tiempo transcurrido desde el login.
* Tras un login correcto, Apps Script debe devolver un token corto en `token`. La aplicación lo envía dentro del JSON en las acciones autenticadas posteriores, compatible con las limitaciones de encabezados de Apps Script.
* Apps Script debe validar autenticación y permisos en cada acción. Nunca debe confiar en un usuario o rol enviado por el cliente.
* Las operaciones deben validar SKU, cantidades y existencias de forma atómica en el servidor.
* Los registros de movimientos incluyen una clave de idempotencia y la huella de la solicitud en las columnas O y P. Si el navegador reintenta tras un error de comunicación, la misma operación devuelve el resultado anterior en lugar de crear otro movimiento.
* Antes de registrar salidas, reversos o entregas de solicitudes, el backend calcula el saldo desde el stock inicial y los movimientos confirmados bajo `LockService`; las fórmulas visibles de la hoja no autorizan cambios de stock.
* Las dependencias frontend se fijan mediante `package-lock.json` y se empaquetan localmente durante el build.

## Logo personalizado
La ruta configurable está en [src/main.js](./src/main.js), en la constante `LOGO_URL`:

```js
const LOGO_URL = "assets/mi-logo-g4s.png";
```

También puede ser una URL HTTPS pública:

```js
const LOGO_URL = "https://tu-dominio.example/logo-g4s.png";
```

Para una PWA instalada conviene usar una imagen local PNG de 180x180 o mayor.

## Apps Script
El código actualizado está en [apps-script/Code.gs](./apps-script/Code.gs) y conserva los datos de las hojas existentes:

* `Inventario accesorios`: usa A=ID, B=Categoría, C=Descripción, D=Stock inicial, E=Entradas, F=Salidas, G=Stock_Actual, H=Stock_Minimo_Alerta e I=Foto_URL. Al ejecutar `migrarNombresHojasAccesorios` desde Apps Script, la hoja anterior `Maestro de inventario` cambia de nombre conservando sus filas.
* La pestaña **Accesorios** conserva el catálogo, movimientos, solicitudes y reportes existentes. La pestaña **Equipos** registra celulares en `Inventario de celulares` (ID, fecha de recepción, modelo, IMEI, ubicación SAM, daño/reparación, estado y auditoría); `Historial de celulares` conserva los cambios de estado y permite medir días entre envío a reparación/garantía y retorno. Reparación y garantía se atribuyen a CAPMOVIL sin alterar KPI de accesorios.
* La pestaña `Equipos` del archivo principal es la fuente local del reporte SAM. Pega allí la actualización diaria conservando encabezados como `Modelo`, `IMEI_ICCID` y `ubicacion`; no requiere acceso ni sincronización con otro spreadsheet.
* La captura de celulares usa una bandeja por lote: Enter añade el equipo preparado y conserva fecha, estado y condición; una sola acción registra hasta 500 IMEI. En la tabla se pueden seleccionar equipos visibles y aplicar un estado en bloque; cada equipo conserva su propia transición en la bitácora.
* Ejecuta `inicializarHojasEquipos` desde Apps Script después del despliegue. Crea/actualiza las hojas de equipos, conserva los registros y configura el trigger de archivado diario a las 3 a. m.: celulares en `Disposición final` por más de 30 días pasan a `Celulares archivados` con su motivo y auditoría. El borrado manual está reservado a administradores y también archiva el registro.
* La búsqueda por los últimos 6 a 15 dígitos del IMEI consulta en modo lectura la hoja local `Equipos` y cualquier pestaña maestra respaldada dentro del archivo principal que tenga encabezados de IMEI. Detecta `IMEI_ICCID`, `Modelo` y `ubicacion`; excluye filas cuyo modelo o estado indique SIM y evita duplicar el mismo IMEI entre pestañas. Al actualizar la lista de celulares, la ubicación SAM se vuelve a sincronizar desde el maestro y se guarda en `Ubicacion_SAM`; también se puede buscar en la tabla.
* El catálogo usa J=Activo y K=Costo_Unitario_COP. El costo se captura una vez por accesorio desde alta/edición y se puede actualizar cuando cambia el precio base.
* Al crear una solicitud se copia el costo actual como referencia; al marcarla `Solicitada` se toma una nueva copia del precio vigente para congelar el valor de esa compra. Cambios futuros al catálogo no alteran el gasto histórico del KPI.
* Los accesorios existentes empiezan sin costo conocido; carga su valor una sola vez en Catálogo → Editar catálogo. El KPI de gasto los considera cuando tengan costo y se soliciten al proveedor.
* Los artículos inactivos se conservan para historial, pero no se ofrecen en nuevos movimientos.
* Las imágenes del catálogo se cargan localmente desde `assets/accesorios/` usando el SKU como nombre (`FOR-G06.png`, `VID-G22.jpg`, etc.). La aplicación busca `.png`, `.jpg`, `.jpeg` y `.webp` automáticamente.
* `Registro de Movimientos`: usa A=ID_Transacción, B=Fecha_Hora, C=ID_Articulo, D=Tipo_Movimiento, E=Cantidad, F=Registrado_Por, G=Entregado_A_Usuario, H=Cliente_Proveedor, I=Regional, J=Estado, K=ID_Transacción_Relacionada, L=Motivo, M=Regional_Origen, N=Regional_Destino, O=Clave_Idempotencia, P=Huella_Solicitud y Q=Justificacion_Anulacion. La aplicación completa O, P y Q.
* `Solicitudes accesorios` se crea automáticamente al usar la función. Cada solicitud puede tener varios artículos y clientes, pero una sola regional y persona destinataria compartida. También admite el tipo `Comunicaciones`, que oculta el correo del solicitante y el enlace a hilos anteriores; el proveedor inicia en `CAPMOVIL` con la opción alternativa `Otro`. La plantilla abre un correo nuevo dirigido a `capmovil@gmail.com`, con copia a los contactos configurados en la aplicación. La hoja anterior `Solicitudes` se renombra conservando sus datos al ejecutar `migrarNombresHojasAccesorios`.
* Al registrar un lote de salida a CAPMOVIL (reparación o disposición final), se copia al portapapeles una plantilla de correo con el detalle de los equipos; también se descarga el Excel del lote. La salida a reparación no solicita un enlace de evidencia.
* La hoja `Solicitudes accesorios` agrega X=`Fecha_Revision_Disponibilidad`, Y=`Justificacion_Anulacion`, Z=`Tipo_Solicitud`, AA=`Cantidad_Entregada` y AB=`Cantidad_Solicitada_Proveedor`, sin desplazar las columnas existentes. Los registros anteriores se interpretan como totalmente entregados si su estado ya era `Entregada`.
* El flujo para clientes es `Registrada` → `Revisión de disponibilidad`: se muestra el stock por artículo y se pueden despachar cantidades disponibles, registrando una `Salida` y dejando el remanente en `Parcialmente entregada`. También se puede esperar y pedir al proveedor solo las unidades que no cubre el stock disponible; la recepción suma únicamente lo solicitado al proveedor y la entrega final vuelve a validar el saldo antes de descontarlo. Comunicaciones sigue `Registrada` → `Solicitada` al proveedor → `Cerrada`; la recepción registra una `Entrada`, suma el stock y cierra la solicitud sin despacho. Cada operación valida cantidades y estado bajo `LockService`.
* Los usuarios operativos pueden registrar `Entrada`, `Salida` y `Baja por daño`; `Devolucion` y los ajustes positivo/negativo quedan reservados a administradores. Solo administradores pueden anular movimientos o solicitudes, y la anulación requiere una justificación que queda en la hoja. Las anulaciones no crean movimientos inversos ni afectan el saldo.
* En Catálogo, `Auditar saldos y movimientos` compara las fórmulas con el saldo reconstruido e identifica la transacción que primero dejó un artículo negativo. Administradores pueden regenerar fórmulas; esto no modifica el historial. Los negativos contables deben corregirse anulando el movimiento incorrecto con justificación o registrando el ajuste aprobado, nunca cambiando el stock directamente.
* Después de desplegar el cambio de anulaciones, un administrador debe regenerar una vez las fórmulas desde Catálogo. Además de actualizar las fórmulas, esto marca como anulados los contramovimientos de anulaciones antiguas, evitando su efecto duplicado; las filas se conservan para auditoría.
* El gráfico de flujo mensual agrega cantidades por mes desde movimientos contabilizados; el gráfico circular distribuye las solicitudes por estado actual; el gráfico regional suma unidades de movimientos `Salida` confirmados; y el gráfico de accesorios compara entregas para el periodo elegido. Las anulaciones nuevas se excluyen del saldo y no crean movimientos adicionales. Los movimientos históricos con estado `Reversado` se conservan para que sus asientos existentes sigan equilibrando el saldo.
* `Tiempo promedio de entrega` mide desde el registro hasta la entrega de solicitudes completadas.
* Las salidas siempre se registran por distribución: cada fila contiene cliente, artículo, regional, cantidad y usuario destinatario. El registrador se toma de la sesión autenticada.
* Las entradas no usan distribución: requieren proveedor, el destino se registra automáticamente como `Comunicaciones` en `Bogota` y el registrador también se toma de la sesión.
* Los tipos disponibles son `Entrada`, `Salida`, `Devolucion`, `Ajuste positivo`, `Ajuste negativo` y `Baja por daño`. Una `Devolucion` representa un artículo que se devuelve al proveedor por garantía, daño o entrega incorrecta, y descuenta stock de Comunicaciones. Un ajuste positivo corrige faltantes a favor del inventario; uno negativo corrige sobrantes registrados y resta stock. La única acción de corrección disponible en el historial es `Anular`: marca el movimiento original como `Anulado`, lo excluye de saldos y reportes y no crea una transacción inversa. El registro original se conserva para auditoría.
* El catálogo permite editar descripción, stock mínimo y estado activo/inactivo. Los artículos inactivos no aparecen para nuevos movimientos.
* La bóveda de usuarios conserva el ID configurado en `ID_BOVEDA_USUARIOS`.
* La bóveda de usuarios usa A=Usuario, B=Clave protegida, C=Rol, D=Activo, E=Intentos_Fallidos, F=Bloqueado_Hasta y G=Ultimo_Acceso. Las claves antiguas se migran a hash con salt al iniciar sesión correctamente.
* Después de cinco intentos fallidos, la cuenta se bloquea durante 15 minutos. Las nuevas claves y los cambios de contraseña se guardan siempre como hash, nunca en texto plano.

Configura en Propiedades del proyecto:

```text
PHOTOS_FOLDER_ID=ID_DE_LA_CARPETA_DE_DRIVE
ADMIN_USERS=usuario1,usuario2
CATALOG_EDITOR_USERS=usuario3,usuario4
```

Los administradores definidos por el rol `admin` o `ADMIN_USERS` conservan acceso al catálogo. `CATALOG_EDITOR_USERS` agrega usuarios específicos con permiso de creación y edición; las acciones se validan en Apps Script y no solo en la interfaz.

Para elegir usuarios:

1. Abre el proyecto de Apps Script asociado a la URL configurada.
2. En **Configuración del proyecto** → **Propiedades del script**, agrega `CATALOG_EDITOR_USERS`.
3. Como valor, escribe los usuarios exactamente como aparecen en la columna A de la bóveda, separados por comas. Ejemplo: `jperez,mlopez`.
4. Guarda y vuelve a desplegar el web app con una versión nueva de `Code.gs`.

Los usuarios que no estén en esa lista pueden consultar el catálogo, pero no crear, editar ni subir fotografías. `ADMIN_USERS` sigue habilitando estas acciones a los administradores actuales.

`SPREADSHEET_ID` es opcional cuando el Apps Script está vinculado al Sheet principal. Si es un proyecto independiente, también debes configurarlo.

Para **Equipos**, pega diariamente el reporte descargado de SAM en la pestaña local `Equipos` del archivo principal. La consulta reconoce `Modelo`, `IMEI_ICCID` y `ubicacion`, descarta filas cuyo modelo o tipo sea SIM y no toma el estado de SAM: el estado operativo lo administra la aplicación.

Al cambiar un equipo a `Disponible`, individualmente o mediante cambio masivo, la aplicación actualiza automáticamente `Daño / reparación` a `BUEN ESTADO`.

Los equipos que pasan a `Despachado a puesto` se archivan automáticamente con la justificación `Enviados a puesto`. Un IMEI archivado deja de ocupar el inventario activo y puede registrarse nuevamente como un equipo nuevo.

El backend registra un mismo lote para varios clientes mediante varias filas con el mismo `ID_Transacción`, validando que la suma por artículo coincida con el carrito. Además usa `LockService` para evitar que dos salidas descuenten el mismo stock simultáneamente.

El frontend envía el token en el JSON porque los web apps de Apps Script no exponen siempre los encabezados HTTP al evento `doPost`.

### Recepciones parciales de solicitudes

La hoja de solicitudes agrega las columnas `Cantidad_Recibida_Proveedor` y `Cantidad_Faltante_Cerrada` al final, sin desplazar los datos existentes. En **Seguimiento**, registra por artículo lo que efectivamente llegó: cada recepción suma al inventario solo esas unidades y la solicitud queda abierta mientras exista saldo. Si el proveedor confirma que no enviará el saldo, se puede cerrar con una justificación, que queda en las observaciones de la solicitud. Las solicitudes para Comunicaciones se cierran al recibir todo lo solicitado.

El lector de Gmail y la extracción de solicitudes con Gemini fueron retirados. Tras publicar una nueva versión de `apps-script/Code.gs`, ejecuta una vez `desactivarProcesamientoAutomaticoCorreos` desde el editor de Apps Script para eliminar activadores de versiones anteriores. Esta función solo borra esos activadores; no consulta ni procesa mensajes.

## Despliegue
El despliegue principal es GitHub Pages mediante el workflow que publica `dist/` al hacer push a `main`. Netlify continúa disponible como alternativa y también publica `dist/`.

La URL activa de la API está definida en `src/services/api.js` (`API_URL`) y puede sobrescribirse mediante `VITE_API_URL` en `.env`. Al actualizar el backend, publica una nueva versión del web app de Apps Script usando `apps-script/Code.gs` y configura `CATALOG_EDITOR_USERS` en las propiedades del script. Ejecuta `migrarNombresHojasAccesorios` desde Apps Script para renombrar las hojas actuales; las hojas de equipos se crean al inicializarlas o consultar la sección Equipos.
