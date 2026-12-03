# Estado y siguientes pasos de reportes

## Cambios realizados

- El reporte mensual separa **stock base al inicio del mes** y **unidades despachadas**. El saldo inicial se reconstruye con el stock inicial del inventario y los movimientos anteriores, usando los efectos y estados del ledger. Un saldo base desconocido se muestra como no disponible; nunca se reemplaza por el stock actual.
- Las hojas mensuales de Excel incluyen stock base por SKU, despachos confirmados y costo unitario/subtotal estimados con el **costo actual del catálogo**. Ese valor es referencial y no representa el precio histórico de la fecha del despacho. Las salidas anuladas o reversadas no cuentan como despachos.
- El gasto CAPMOVIL se asigna a la fecha del evento de retorno que cierra un ciclo iniciado en `Enviados CAP`. El daño se conserva desde el envío, los ciclos abiertos no se incluyen y un retorno solo se cuenta una vez. Los estados de retorno reconocidos son `Disponible`, `Dañado` y `Despachado a puesto`.
- El detalle de gastos visible muestra periodo, SKU, accesorio, cantidad, origen de unidades, costo actual del catálogo y subtotal. Las solicitudes no requieren ingresar costos ni se usan sus snapshots para este reporte; cada SKU se valora exclusivamente con el precio actual del catálogo. Los costos faltantes no se muestran como `$0`, se excluyen del total y se identifican por SKU o referencia.
- El reporte mensual suma todas las entradas de inventario confirmadas por fecha del movimiento, incluidas las recepciones parciales y los accesorios devueltos por CAPMOVIL. Las unidades pendientes o movimientos anulados no generan gasto. Para solicitudes históricas sin movimientos de recepción vinculados, se usa como respaldo la fecha y cantidad recibida guardadas en la solicitud completa.
- Por cada celular que regresa de CAPMOVIL en `Disponible` o `Despachado a puesto`, se agrega una unidad estimada de vidrio templado para su modelo en el mes del retorno. El cálculo distingue esas unidades como `Vidrio por reparación` y busca el costo en el SKU correspondiente del catálogo (por ejemplo, `VID-G22` o `VID-E22`). El modelo solo se usa internamente para elegir el vidrio; la respuesta y tabla del reporte no exponen IMEIs, identificadores ni una columna de modelos. Los retornos que siguen en `Dañado` no generan vidrio.
- La tarjeta de unidades disponibles del dashboard suma solo saldos positivos por SKU para que no muestre un total imposible negativo. Los saldos negativos individuales siguen intactos en catálogo/ledger para diagnóstico y auditoría.
- Los administradores pueden abrir la edición del costo del SKU desde el reporte; el catálogo también ofrece la acción **Registrar costo** cuando falta el precio.
- La interfaz visible de gastos muestra entradas y accesorios por reparación; su tabla usa anchos, alineación y desplazamiento horizontal para no comprimir el detalle. El KPI separa los vidrios estimados por reparaciones. El filtro por origen actualiza la tabla, gráfico de accesorios y una píldora verde con subtotal y unidades filtradas.
- La tabla mensual permite exportar las filas del mes y origen seleccionados a un libro Excel con hojas de resumen y justificaciones. Cada fila tiene **Ver justificación**, que abre una pestaña con las entradas que componen sus unidades y, por separado, las salidas/ajustes del mismo SKU en el mes.
- Los movimientos de salida se muestran como contexto del SKU/mes, no se asignan a una compra o lote concreto. “Backup” o “reserva” solo se etiqueta cuando el motivo del movimiento lo dice expresamente; no se infiere a partir del saldo disponible.
- La configuración y el cálculo de reparaciones CAPMOVIL se conservan en el código/backend, pero la interfaz de tarifas, KPI y conceptos de reparación queda oculta mientras el reporte se enfoca en costos de accesorios.
- Se conservan las sugerencias de daños `NO ENCIENDE`, `Sensor`, `Microfondo`, `Bocinas` y `Tapa trasera` en la sección oculta; no se preasignan tarifas.

## Pendiente operativo: datos reales y despliegue

- No se asignaron precios inventados. Completar los costos faltantes desde el catálogo con los precios autorizados por el negocio; hasta entonces, los reportes los seguirán señalando como pendientes y los excluirán del total.
- Para volver a mostrar la configuración de reparaciones, retirar el atributo `hidden` de `#repair-cost-settings` y del enlace de configuración en `index.html`; la sección y su lógica se conservan.
- Los cambios de backend en `apps-script/Code.gs` requieren desplegar la nueva versión de Apps Script para que la aplicación sume entradas y valore los vidrios por retorno de reparación. El despliegue no se realiza automáticamente al editar el repositorio.
- Desplegar también la respuesta nueva de `obtener_gastos_mensuales` para que las pestañas de justificación tengan los movimientos fuente y los movimientos contextuales. La exportación del resumen funciona con los datos del reporte cargado; la hoja de justificación depende de que el backend desplegado incluya esos campos.
- Después del despliegue, verificar que un ciclo enviado en un mes y devuelto en otro aparezca en el mes de retorno y que un ciclo todavía abierto no se sume.

## Consideraciones para futuras modificaciones

- Mantener separado el stock base informativo de las unidades despachadas.
- El reporte mensual de gastos de accesorios debe usar exclusivamente el costo actual del catálogo; los costos faltantes se señalan y excluyen del total, no se solicitan como dato al crear solicitudes.
- Mantener la asignación del gasto de cada recepción (incluidas las parciales) al mes de su movimiento confirmado, y excluir unidades todavía no recibidas.
- Sumar entradas confirmadas sin duplicar movimientos asociados a solicitudes. Asignar un vidrio por equipo CAPMOVIL devuelto como reparado, identificarlo por modelo y mantener sus unidades separadas de las entradas reales.
- No leer, copiar ni subir archivos privados ubicados en `temp/`.
- Antes de cambiar el reporte, agregar pruebas para datos históricos incompletos, movimientos inválidos/anulados, ciclos CAPMOVIL abiertos o duplicados y artículos sin costo.

## Texto para iniciar una próxima sesión

> Lee `docs/indicaciones-proxima-sesion-reportes.md`. Confirma primero el despliegue de Apps Script y completa los costos faltantes del catálogo solo con precios autorizados. No leas, copies ni subas archivos de `temp/`.
