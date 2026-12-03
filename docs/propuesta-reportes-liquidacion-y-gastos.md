# Reporte mensual de gastos de operación

## Fuente y cálculo de los importes

El reporte usa los datos operativos existentes en la aplicación, no una importación manual de liquidaciones:

- **Reparaciones CAPMOVIL:** el gasto se asigna al evento de retorno que cierra el ciclo, según el daño registrado al envío y la tarifa configurada. Por cada celular que retorna como `Disponible` o `Despachado a puesto`, se agrega también un vidrio templado estimado para su modelo en ese mes.
- **Accesorios:** se suman todas las entradas de inventario confirmadas, por su fecha y cantidad real. Esto incluye accesorios recibidos parcialmente y accesorios que CAPMOVIL devuelve, como cargadores. Las solicitudes históricas sin movimientos de entrada asociados se valoran con su cantidad y fecha de recepción guardadas.
- **Vidrios por reparación:** se identifica el accesorio de vidrio del modelo en el catálogo (por ejemplo, `VID-G22`) y se registra una unidad por cada equipo reparado y devuelto. El detalle identifica estas unidades como `Vidrio por reparación`, separadas de las entradas registradas.
- **Costos de accesorios:** cada unidad se valora exclusivamente con el costo actual del catálogo; el snapshot de costo guardado en la solicitud no determina este reporte. Las unidades sin costo se muestran, pero no se agregan al total estimado.

## Uso y administración

En **Reportes → Gastos mensuales estimados**, usuarios autenticados pueden consultar el gráfico mensual, seleccionar un mes y revisar el detalle por tipo de daño o accesorio. Las líneas sin un costo conocido no se agregan al total; el reporte indica cuántas faltan por valorar.

Los administradores configuran en la misma sección una tarifa unitaria por cada descripción de daño o reparación. La comparación del daño se normaliza sin distinguir mayúsculas, tildes o puntuación. Las tarifas se guardan en la hoja `Costos reparacion por dano` del libro de la aplicación y se aplican también al historial de envíos.

## Interpretación

Los importes son estimaciones, no pagos ni facturas aprobadas. El reporte cuenta entradas confirmadas y vidrios estimados por reparación; las unidades pendientes y movimientos anulados no se incluyen. Si un artículo no tiene costo en el catálogo, sus unidades aparecen en el detalle, pero no suman al importe.

Los libros Excel originales revisados permanecen locales; el reporte no depende de cargarlos ni los procesa.
