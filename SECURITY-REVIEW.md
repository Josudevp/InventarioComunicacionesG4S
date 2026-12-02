# Revisión de seguridad

**Fecha:** 2026-12-02
**Alcance:** `src/services/api.js` y componentes relacionados de frontend y Google Apps Script. Revisión estática; no se ejecutaron pruebas de explotación.

## Resumen

Se identificaron dos hallazgos de severidad media. No se confirmó que sean explotables fuera de las condiciones descritas; la configuración efectiva del despliegue y de la hoja de cálculo no está disponible en el repositorio.

| # | Severidad | Archivo | Líneas | Hallazgo | Confianza |
|---|---|---|---|---|---|
| 1 | 🟡 MEDIA | `src/services/api.js` | 33-35, 45-53, 70-78 | La caché y las solicitudes pendientes no están aisladas por identidad de usuario y sobreviven al cierre de sesión; una cuenta posterior en el mismo navegador puede recibir una respuesta autenticada de otra cuenta. | 9/10 |
| 2 | 🟡 MEDIA | `apps-script/Code.gs` | 1808-1810, 1831-1835 | Datos de destinatario controlados por el usuario se escriben en Google Sheets sin neutralizar prefijos de fórmula. | 8/10 |

## Detalles

### 1. Respuestas autenticadas compartidas entre sesiones

**Evidencia:** La clave de caché se construye a partir del indicador `authenticated` y del payload, no de la identidad autenticada. Las entradas y solicitudes en curso pueden reutilizarse durante la ventana de caché. El cierre de sesión en `src/main.js` elimina los datos de sesión, pero no invalida esta caché.

**Impacto:** Si un administrador solicita analítica y cierra sesión, otra cuenta que solicite el mismo recurso en el mismo navegador durante la vigencia de la caché podría recibir esa respuesta. El backend limita a administradores campos de cobertura, reposición y costo estimado, por lo que la reutilización podría eludir esa separación entre cuentas.

**Recomendación:** Aislar caché y solicitudes pendientes por sesión/identidad sin guardar tokens en claves persistentes, e invalidarlas al cerrar sesión y al cambiar de cuenta. Evitar compartir respuestas autenticadas entre identidades.

### 2. Inyección de fórmulas en valores guardados en Sheets

**Evidencia:** El backend limpia la longitud y el formato de los valores de destinatario, pero los valores resultantes se incorporan a filas escritas con `setValues`. No se fuerza que los campos de texto no confiables se almacenen como texto literal.

**Impacto:** Un usuario autenticado que pueda enviar esos campos puede hacer que una celda destinada a texto se interprete como fórmula. El efecto concreto depende de los permisos de ejecución y de la configuración de la hoja; no se comprobó una extracción externa ni se ejecutaron fórmulas.

**Recomendación:** Neutralizar prefijos de fórmula o escribir los campos no confiables explícitamente como texto literal antes de guardarlos en Sheets. Aplicar la protección centralmente a todos los valores controlados por usuarios que se escriben en celdas.

## Evaluación de arquitectura y límites

- El servicio realiza solicitudes POST a una API y mantiene caché/resolución de solicitudes pendientes en el cliente. La separación por identidad debe mantenerse tanto en la caché como en las solicitudes en curso.
- La autorización de ciertos campos de analítica se realiza en Google Apps Script; la respuesta se considera sensible y no debe reutilizarse entre cuentas en el navegador.
- El repositorio no permite verificar la configuración efectiva de despliegue de Apps Script, sus permisos de acceso/ejecución, propiedades del script, CORS publicado, encabezados HTTP, permisos o fórmulas de la hoja, ni cifrado en reposo del proveedor.
- No se identificaron otros hallazgos confirmables en el alcance revisado. Esta revisión estática no sustituye pruebas de configuración del despliegue ni una evaluación dinámica autorizada.
