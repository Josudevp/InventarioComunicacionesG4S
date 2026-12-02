# Revisión de seguridad

**Fecha:** 2026-12-02
**Alcance:** Cliente `src/services/api.js` y `src/main.js`, almacenamiento en Google Sheets y autenticación en `apps-script/Code.gs`. Revisión estática; no se accedió a las cuentas o despliegues reales ni se realizaron pruebas de explotación.

## Hallazgos y estado

| # | Severidad | Hallazgo | Estado |
|---|---|---|---|
| 1 | 🟡 MEDIA | La caché del navegador podía reutilizar analítica de una cuenta autenticada por otra cuenta en la misma pestaña. | Corregido: la identidad de sesión forma parte de la clave en memoria y la caché se invalida al cerrar sesión y antes de iniciar sesión. |
| 2 | 🟡 MEDIA | Campos de texto de solicitudes podían interpretarse como fórmulas al escribirse en Sheets. | Corregido: valores nuevos de cliente, regional, destinatario y observaciones neutralizan prefijos de fórmula. |
| 3 | 🟡 MEDIA | Contraseñas heredadas podían seguir guardadas en texto claro y el login las aceptaba. | Código corregido: se añadió `migrarClavesLegadasAHash` y la verificación rechaza contraseñas que no estén hasheadas. **La migración de la hoja real debe ejecutarse manualmente antes de desplegar esta versión.** |
| 4 | 🟡 MEDIA | Logout y cambio de contraseña no revocaban tokens del lado servidor. | Corregido: el logout elimina el token de caché y el cambio de contraseña incrementa una versión por usuario que invalida todas sus sesiones existentes. |
| 5 | 🟡 MEDIA | Las claves usan un algoritmo casero de 10.000 rondas de SHA-256, menos adecuado que un KDF estándar resistente a ataques offline. | Pendiente: conviene migrar autenticación a un proveedor de identidad o a un KDF estándar mantenido, con un plan de transición compatible con los hashes existentes. |

## Base de datos y autenticación

- Los usuarios y otros datos se guardan en Google Sheets. La autorización del archivo, sus permisos compartidos, el modo efectivo del despliegue de Apps Script y el cifrado configurado por Google no son verificables desde este repositorio. Limita el acceso a la hoja de usuarios y a las hojas operativas a las cuentas estrictamente necesarias.
- Las contraseñas heredadas se migran con el hash `v1` actualmente soportado. Antes de actualizar el despliegue de Apps Script, abre el proyecto en el editor, ejecuta `migrarClavesLegadasAHash` con la cuenta autorizada y verifica el registro de ejecución. La función es idempotente; revisa que termine correctamente antes de publicar el código nuevo, que ya no permite autenticación en texto claro.
- Las sesiones siguen almacenándose en `CacheService` con expiración deslizante. El cierre de sesión elimina el token; el cambio de contraseña invalida sesiones por versión. Si el cliente no logra comunicarse al cerrar sesión, se informa que la revocación del servidor no pudo confirmarse.
- El token permanece en `sessionStorage`, por lo que un XSS en el mismo origen podría leerlo. No se identificó un XSS confirmado durante esta revisión; usar cookies `HttpOnly` requeriría rediseñar el flujo de autenticación y el despliegue.
- No se pudieron confirmar filas heredadas en texto claro ni permisos reales de la base de datos. No se inspeccionó información de cuentas.

## Verificación

Las pruebas (`npm test`) y el build (`npm run build`) pasaron. El build presenta una advertencia existente sobre el tamaño de algunos chunks. Los cambios del backend Apps Script requieren publicarse en el entorno de despliegue para surtir efecto; no se desplegaron desde esta sesión.
