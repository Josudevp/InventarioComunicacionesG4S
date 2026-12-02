# Continuación: ajustes pendientes de reportes

## Contexto

El reporte de gastos mensuales ya usa los registros de la aplicación: solicitudes de accesorios y envíos a reparación de CAPMOVIL. Las tarifas de reparación se configuran por tipo de daño; los costos de accesorios se editan por artículo en el catálogo y las solicitudes conservan su snapshot de costo. El detalle de la implementación está en [propuesta-reportes-liquidacion-y-gastos.md](./propuesta-reportes-liquidacion-y-gastos.md).

En la próxima sesión, leer este documento y realizar los tres ajustes siguientes. No importar, copiar ni subir los archivos privados que puedan existir en `temp/`.

## 1. Mostrar stock base y despachos mensuales por separado

En el reporte mensual de equipos/accesorios despachados:

- **Unidades despachadas del mes** debe sumar solamente las salidas confirmadas que ocurrieron dentro de ese mes. No sumar el stock que ya existía al comenzar el mes.
- Añadir **Stock base al inicio del mes** como una cifra separada por artículo. Debe representar el saldo inmediatamente anterior al primer día del mes, reconstruido con el inventario inicial y los movimientos válidos anteriores a ese mes, siguiendo las reglas del ledger actual.
- El stock base es contexto, no un despacho. Mantenerlo en una columna o indicador aparte en el resumen y en las hojas mensuales, sin alterar los totales despachados ni el detalle de movimientos.
- Si no hay datos históricos suficientes para reconstruir el saldo de apertura, indicarlo como no disponible; no usar el stock actual como sustituto histórico.
- Mantener el formato Excel actual, las pestañas mensuales, los meses completos anteriores y la exclusión de movimientos anulados/reversados.

## 2. Reconocer el gasto de reparación al retorno de CAPMOVIL

El reporte actual toma como periodo la fecha de envío a reparación. Cambiarlo: el gasto mensual debe registrarse en el mes en que el celular **regresa de CAPMOVIL**, no cuando se envía.

- Usar el evento de historial que cierra un ciclo iniciado en `Enviados CAP`, de acuerdo con los estados de retorno que ya reconoce el seguimiento de CAPMOVIL (por ejemplo, `Disponible`, `Dañado` o `Despachado a puesto`).
- Asignar el mes con la fecha del evento de retorno.
- Valorar cada celular devuelto con la tarifa configurada para el daño/reparación de su ciclo. Conservar la relación entre el daño enviado y el retorno aunque el estado o descripción del equipo haya cambiado después.
- No contar como gasto mensual los equipos que siguen en CAP; no duplicar un retorno por registros tanto del lote como del historial.
- Mostrar en el detalle unidades devueltas, daño, tarifa y subtotal, y mantener visibles los registros sin tarifa como pendientes de valoración, excluidos del total.

## 3. Corregir el orden y los costos de los reportes

El formato actual de los reportes está desordenado y los accesorios aparecen sin costo. Revisar y corregir la presentación para que sea clara y consistente:

- Ordenar títulos, columnas y detalles de forma lógica (periodo, accesorio/daño, cantidad, costo unitario, subtotal y total), con jerarquía visual, formatos de moneda/fechas y anchos legibles tanto en pantalla como en Excel.
- En los reportes de accesorios, mostrar el costo unitario por artículo y el subtotal correspondiente a las unidades despachadas/solicitadas que reporte esa vista. No dejar una columna de costo vacía si el catálogo ya tiene precio.
- Revisar por qué los artículos aparecen sin costo: verificar que el costo unitario esté guardado por SKU en el catálogo, que las solicitudes conserven o puedan resolver ese costo y que las exportaciones incluyan los campos correctos.
- No inventar precios ni presentar cero como un costo válido cuando el precio no está registrado; señalar claramente los artículos sin costo y permitir completar el dato desde el flujo autorizado del catálogo.
- Mantener separados los conceptos de costo actual del catálogo, costo snapshot de una solicitud y total calculado; explicar cuál se usa en cada vista para no revalorizar silenciosamente datos históricos.

## Verificación solicitada

- Agregar pruebas para el stock de apertura y despachos mensuales, incluyendo movimientos previos, movimientos del mes, retornos/ajustes y movimientos anulados, y verificar que el stock base no se sume a las unidades despachadas.
- Agregar pruebas para que el envío a CAP y el retorno en meses diferentes carguen el gasto al mes del retorno; excluir ciclos abiertos y evitar duplicar retornos.
- Agregar pruebas para asegurar que costo unitario y subtotal de accesorios aparezcan correctamente en cada reporte y exportación, incluyendo artículos sin precio y snapshots históricos.
- Ejecutar `npm test`, `npm run build` y `git diff --check`.
- Actualizar esta documentación y el despliegue de `apps-script/Code.gs` si cambia el backend; indicar explícitamente si falta desplegar Apps Script.

## Texto para iniciar la próxima sesión

> Lee `docs/indicaciones-proxima-sesion-reportes.md` y ejecuta los tres ajustes indicados: conservar el stock base separado del despacho mensual, contabilizar reparaciones en la fecha de retorno de CAPMOVIL y ordenar los reportes mostrando costos y subtotales de accesorios. No leas, copies ni subas archivos de `temp/`. Agrega pruebas, ejecuta las validaciones documentadas y avísame si falta desplegar Apps Script.
