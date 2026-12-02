# Reporte mensual de gastos de operación

## Fuente y cálculo de los importes

El reporte usa los datos operativos existentes en la aplicación, no una importación manual de liquidaciones:

- **Reparaciones CAPMOVIL:** cada equipo del historial de salidas a reparación se agrupa por fecha de envío y tipo de daño. El costo estimado es el número de equipos multiplicado por la tarifa por daño configurada en la aplicación.
- **Accesorios:** las líneas de solicitudes enviadas al proveedor se agrupan por la fecha de solicitud al proveedor. El costo estimado es la cantidad solicitada al proveedor multiplicada por el costo unitario guardado en la solicitud. Para solicitudes antiguas sin snapshot de precio, se usa como referencia el costo actual del catálogo.
- **Accesorios en el catálogo:** el costo unitario se registra y edita por artículo desde la sección de accesorios. Las solicitudes nuevas conservan el precio unitario como snapshot para no depender de cambios posteriores al catálogo.

## Uso y administración

En **Reportes → Gastos mensuales estimados**, usuarios autenticados pueden consultar el gráfico mensual, seleccionar un mes y revisar el detalle por tipo de daño o accesorio. Las líneas sin un costo conocido no se agregan al total; el reporte indica cuántas faltan por valorar.

Los administradores configuran en la misma sección una tarifa unitaria por cada descripción de daño o reparación. La comparación del daño se normaliza sin distinguir mayúsculas, tildes o puntuación. Las tarifas se guardan en la hoja `Costos reparacion por dano` del libro de la aplicación y se aplican también al historial de envíos.

## Interpretación

Los importes son estimaciones de gasto comprometido/solicitado, no pagos ni facturas aprobadas. Accesorios usa unidades solicitadas al proveedor, no unidades solicitadas por los usuarios a bodega. Reparaciones usa los equipos registrados en los lotes de salida a CAPMOVIL; los registros históricos previos a esta función no se valorizan hasta configurar la tarifa de cada daño.

Los libros Excel originales revisados permanecen locales; el reporte no depende de cargarlos ni los procesa.
