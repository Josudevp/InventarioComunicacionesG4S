import Choices from "choices.js";
import "@fortawesome/fontawesome-free/css/fontawesome.css";
import "@fortawesome/fontawesome-free/css/solid.css";
import "choices.js/public/assets/styles/choices.min.css";
import "./tailwind.css";
import { apiRequest as apiRequestRaw, invalidateApiCache } from "./services/api.js";
import { calculateAccessoryRecommendations } from "./services/accessory-recommendations.js";
import { createAccessoryRequestEmail } from "./services/accessory-request-email.js";
import { createMonthlyDispatchReport } from "./services/monthly-dispatch-report.js";
import { createMonthlyDispatchWorkbook } from "./services/monthly-dispatch-workbook.js";
import {
    createSamDispatchWorkbookRows,
    createSamDispatchEmail,
    groupSamDispatchReports,
    restoreSamDispatchSelections,
    snapshotSamDispatchSelections
} from "./services/sam-dispatch.js";

        let activeApiRequests = 0;
        let processLoadingTimer = null;
        let activeApiPayload = null;
        const apiLoadingMessages = {
            registrar_movimiento: 'Guardando movimiento...',
            crear_solicitud: 'Registrando solicitud...',
            actualizar_estado_solicitud: 'Actualizando solicitud...',
            registrar_recepcion_parcial_solicitud: 'Registrando recepción...',
            cerrar_saldo_proveedor_solicitud: 'Cerrando saldo pendiente...',
            despachar_solicitud_parcial: 'Registrando despacho...',
            registrar_equipos_lote: 'Registrando celulares...',
            actualizar_estado_equipo: 'Actualizando estado...',
            actualizar_estados_equipos: 'Actualizando estados...',
            obtener_capmovil: 'Cargando seguimiento de CAPMOVIL...',
            obtener_dashboard: 'Actualizando indicadores...',
            obtener_solicitudes: 'Cargando solicitudes...',
            obtener_catalogo: 'Cargando inventario...',
            obtener_equipos: 'Cargando celulares...',
            obtener_despachos_samm: 'Cargando despachos SAMM...',
            registrar_despacho_samm: 'Registrando despacho de equipo...',
            obtener_historial_equipos: 'Cargando historial...'
        };
        function apiRequest(payload, options) {
            activeApiRequests++;
            const overlay = document.getElementById('process-loading');
            const message = document.getElementById('process-loading-message');
            if (overlay && message) {
                message.textContent = apiLoadingMessages[payload.action] || 'Procesando solicitud...';
                clearTimeout(processLoadingTimer);
                processLoadingTimer = setTimeout(() => {
                    if (!activeApiRequests) return;
                    overlay.hidden = false;
                    document.body.setAttribute('aria-busy', 'true');
                }, 180);
            }
            return Promise.resolve()
                .then(() => {
                    const previousPayload = activeApiPayload;
                    activeApiPayload = payload;
                    try {
                        return apiRequestRaw(payload, options);
                    } finally {
                        activeApiPayload = previousPayload;
                    }
                })
                .finally(() => {
                    activeApiRequests = Math.max(0, activeApiRequests - 1);
                    if (!activeApiRequests) {
                        clearTimeout(processLoadingTimer);
                        if (overlay) overlay.hidden = true;
                        document.body.removeAttribute('aria-busy');
                    }
                });
        }

        const LOGO_URL = "assets/LOGO.png";
        const THEME_STORAGE_KEY = 'g4sTheme';
        const themeToggleButtons = document.querySelectorAll('[data-theme-toggle]');

        function setColorTheme(theme) {
            const isDark = theme === 'dark';
            document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
            document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
            localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
            document.querySelectorAll('[data-login-logo]').forEach(image => {
                image.src = isDark ? 'assets/LOGO_G4S.png' : 'assets/g4s-logo-.svg';
            });
            themeToggleButtons.forEach(button => {
                const icon = button.querySelector('i');
                const label = button.querySelector('[data-theme-label]');
                button.setAttribute('aria-pressed', String(isDark));
                button.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
                button.title = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
                icon.classList.toggle('fa-moon', !isDark);
                icon.classList.toggle('fa-sun', isDark);
                label.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
            });
        }

        setColorTheme(localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light');
        themeToggleButtons.forEach(button => {
            button.addEventListener('click', () => {
                setColorTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
            });
        });

        const mobileMenuToggleButtons = document.querySelectorAll('[data-mobile-menu-toggle]');
        mobileMenuToggleButtons.forEach(toggle => {
            const menu = document.getElementById(toggle.getAttribute('aria-controls'));
            if (!menu) throw new Error('No se encontró el menú asociado al botón móvil.');
            const closeMenu = () => {
                menu.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Abrir menú de opciones');
            };
            toggle.addEventListener('click', () => {
                const isOpen = menu.classList.toggle('is-open');
                toggle.setAttribute('aria-expanded', String(isOpen));
                toggle.setAttribute('aria-label', isOpen ? 'Cerrar menú de opciones' : 'Abrir menú de opciones');
            });
            menu.addEventListener('click', event => {
                if (event.target.closest('button')) closeMenu();
            });
            document.addEventListener('click', event => {
                if (event.target instanceof Node && !toggle.closest('.navbar').contains(event.target)) closeMenu();
            });
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                    closeMenu();
                    toggle.focus();
                }
            });
        });

        const labelResponsiveTable = table => {
            const headers = Array.from(table.tHead?.rows[0]?.cells || [], cell =>
                cell.textContent.replace(/\s+/g, ' ').trim()
            );
            Array.from(table.tBodies).forEach(body => {
                Array.from(body.rows).forEach(row => {
                    Array.from(row.cells).forEach((cell, index) => {
                        if (cell.hasAttribute('data-label') || cell.colSpan > 1 || !headers[index]) return;
                        cell.dataset.label = headers[index];
                    });
                });
            });
        };
        const responsiveTableObserver = new MutationObserver(records => {
            const changedTables = new Set(records.map(record => record.target.closest('table')).filter(Boolean));
            changedTables.forEach(labelResponsiveTable);
        });
        document.querySelectorAll('table').forEach(table => {
            labelResponsiveTable(table);
            Array.from(table.tBodies).forEach(body => {
                responsiveTableObserver.observe(body, { childList: true, subtree: true });
            });
        });

        const backToTopButton = document.getElementById('back-to-top');
        const mobileViewport = window.matchMedia('(max-width: 640px)');
        const updateBackToTopVisibility = () => {
            backToTopButton.hidden = !mobileViewport.matches || window.scrollY < 300;
        };
        window.addEventListener('scroll', updateBackToTopVisibility, { passive: true });
        window.addEventListener('resize', updateBackToTopVisibility);
        backToTopButton.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
            });
        });
        updateBackToTopVisibility();

        if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').then(() => console.log("PWA SW Registrado v11")); }

        const loginScreen = document.getElementById('login-screen');
        loginScreen.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            loginScreen.style.setProperty('--pointer-x', `${event.clientX}px`);
            loginScreen.style.setProperty('--pointer-y', `${event.clientY}px`);
            loginScreen.classList.add('pointer-active');
        });
        loginScreen.addEventListener('pointerleave', () => {
            loginScreen.classList.remove('pointer-active');
        });

            let choicesInstance = null;
            let editChoicesInstance = null;
            let equipmentDamageChoiceInstance = null;
            let requestChoiceInstances = [];
            let distributionChoiceInstances = [];
        let carrito = [];
        let catalogoActual = [];
        let equipmentRows = [];
        let radioRows = [];
        let radioAccessoryRows = [];
        let radioAccessoryMovementRows = [];
        let radioDispatchRows = [];
        let radioHistoryRows = [];
        const selectedRadioSerials = new Set();
        let capPendingRows = [];
        let capPendingPage = 1;
        let capCycleRows = [];
        let capCyclePage = 1;
        let capRepairLotsForExport = [];
        let capDispositionLotsForExport = [];
        const CAP_PENDING_PAGE_SIZE = 15;
        const CAP_CYCLE_PAGE_SIZE = 15;
        const capCycleFilterDateKey = value => {
            if (!value) return '';
            const date = new Date(value);
            return Number.isNaN(date.getTime())
                ? ''
                : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        };
        const capCycleFilterColumns = [
            { key: 'modelo', label: 'modelo', value: row => String(row.modelo || '—') },
            { key: 'imei', label: 'IMEI', value: row => String(row.imei || '—') },
            { key: 'envio', label: 'fecha de envío', value: row => capCycleFilterDateKey(row.fechaEnvio) || '—' },
            { key: 'retorno', label: 'fecha de retorno', value: row => capCycleFilterDateKey(row.fechaRetorno) || '—' },
            { key: 'motivo', label: 'motivo de salida', value: row => String(row.motivo || 'No registrado') },
            { key: 'dias', label: 'días de retorno', value: row => String(Number(row.dias) || 0) }
        ];
        let capCycleFilters = Object.fromEntries(capCycleFilterColumns.map(column => [column.key, []]));
        let activeCapCycleFilter = '';
        let activeCapCycleFilterTrigger = null;
        let equipmentMasterMatches = [];
        let pendingEquipmentBatch = [];
        const PENDING_EQUIPMENT_BATCH_KEY = 'g4sPendingEquipmentBatch';
        const selectedEquipmentIds = new Set();
        const equipmentStatusOptions = [
            'Disponible', 'Dañado', 'Disposición final', 'Garantía', 'Enviados CAP', 'Despachado a puesto'
        ];
        const equipmentRegistrationStatuses = ['Disponible', 'Dañado', 'Disposición final'];
        const equipmentDamageOptions = [
            'DISPLAY', 'BATERIA', 'CAMARA', 'DAÑO FISICO',
            'BANDEJA SIM', 'BOTONES', 'AUDIO', 'CUENTA BLOQUEADA', 'PIN DE CARGA',
            'SENSOR', 'MICROFONO', 'BOCINAS', 'NO ENCIENDE', 'TAPA TRASERA'
        ];
        let distributionRows = [];
        let distributionConfirmed = false;
        let canManageCatalog = false;
        let canReconcileInventory = false;
        let requestDraft = [];
        let requestAvailabilityById = Object.create(null);
        let requestsForRendering = [];
        let alertTimer = null;
        let catalogRequest = null;
        let catalogLoadedAt = 0;
        let catalogRecommendationError = '';
        let dashboardRequest = null;
        let dashboardLoadedAt = 0;
        const loadedSections = new Map();
        let historyCache = null;
        let equipmentHistoryCache = null;
        let historyMovementRows = [];
        let historyPage = 1;
        let equipmentHistoryRows = [];
        let equipmentHistoryPage = 1;
        const HISTORY_PAGE_SIZE = 25;
        let historyDateSortDirection = -1;
        let historyFilters = {
            fecha: [], articulo: [], tipo: [], cantidad: [],
            cliente: [], regional: [], estado: [], usuario: []
        };
        let activeHistoryFilter = '';
        let activeHistoryFilterTrigger = null;
        const equipmentFilterColumns = [
            { key: 'fecha', label: 'fecha', value: row => String(row.fechaRecepcion || '—') },
            { key: 'modelo', label: 'modelo', value: row => String(row.modelo || '—') },
            { key: 'imei', label: 'IMEI', value: row => String(row.imei || '—') },
            { key: 'ubicacion', label: 'ubicación SAM', value: row => String(row.ubicacionSam || '—') },
            { key: 'dano', label: 'daño / reparación', value: row => String(row.danoReparacion || '—') },
            { key: 'estado', label: 'estado actual', value: row => String(row.estado || '—') }
        ];
        let equipmentFilters = Object.fromEntries(equipmentFilterColumns.map(column => [column.key, []]));
        let activeEquipmentFilter = '';
        let activeEquipmentFilterTrigger = null;
        const historyFilterColumns = [
            { key: 'fecha', label: 'Fecha', emptyLabel: 'Sin fechas disponibles', value: row => {
                const date = new Date(row.fechaHora);
                if (Number.isNaN(date.getTime())) return null;
                return {
                    value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
                    label: date.toLocaleDateString('es-CO')
                };
            } },
            { key: 'articulo', label: 'Artículo', emptyLabel: 'Sin artículos disponibles', value: row => ({ value: String(row.idArticulo || ''), label: `${window.nombreArticulo(row.idArticulo)} (${row.idArticulo || ''})` }) },
            { key: 'tipo', label: 'Tipo', emptyLabel: 'Sin tipos disponibles', value: row => ({ value: String(row.tipoMovimiento || ''), label: String(row.tipoMovimiento || '') }) },
            { key: 'cantidad', label: 'Cantidad', emptyLabel: 'Sin cantidades disponibles', value: row => ({ value: String(Number(row.cantidad) || 0), label: `${Number(row.cantidad) || 0} unidades` }) },
            { key: 'cliente', label: 'Cliente/Proveedor', emptyLabel: 'Sin clientes o proveedores disponibles', value: row => {
                const value = row.clienteProveedor || row.entregadoA || '—';
                return { value: String(value), label: String(value) };
            } },
            { key: 'regional', label: 'Regional', emptyLabel: 'Sin regionales disponibles', value: row => {
                const value = row.regional || row.regionalOrigen || row.regionalDestino || '—';
                return { value: String(value), label: String(value) };
            } },
            { key: 'estado', label: 'Estado', emptyLabel: 'Sin estados disponibles', value: row => ({ value: String(row.estado || 'Confirmado'), label: String(row.estado || 'Confirmado') }) },
            { key: 'usuario', label: 'Usuario', emptyLabel: 'Sin usuarios disponibles', value: row => ({ value: String(row.registradoPor || ''), label: String(row.registradoPor || '') }) }
        ];
        let dashboardChartData = null;
        let dashboardRequestStates = {};
        let dashboardRegionalData = [];
        let dashboardAccessoryData = [];
        let dashboardAccessoryPeriods = {};
        let dashboardAccessoryPeriod = 'historico';
        let dashboardChartMonths = 6;
        let dashboardVisibleSeries = { entradas: true, salidas: true };
        let dashboardSelectedRequestState = '';
        let dashboardSelectedRegional = '';
        let dashboardSelectedAccessory = '';
        let dashboardChartsModulePromise = null;
        let inactivityTimer = null;
        const storedUserActivity = sessionStorage.getItem("g4sLastActivity");
        let lastUserActivity = storedUserActivity ? Number(storedUserActivity) : Date.now();
        const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;

        function renderDashboardChart(renderer, element, props) {
            const loadChart = () => {
                dashboardChartsModulePromise ||= import('./DashboardCharts.jsx');
                void dashboardChartsModulePromise
                    .then(charts => {
                        const render = charts[renderer];
                        if (!render) throw new Error(`Renderizador de gráfica no reconocido: ${renderer}`);
                        render(element, props);
                    })
                    .catch(error => {
                        console.error('No se pudo cargar una gráfica del dashboard:', error);
                        const feedbackId = renderer === 'renderSupplierLeadChart'
                            ? 'supplier-lead-feedback'
                            : renderer === 'renderSamDispatchAnalytics'
                                ? 'samm-dispatch-feedback'
                                : 'dashboard-feedback';
                        const feedback = document.getElementById(feedbackId);
                        feedback.textContent = `No se pudieron cargar las gráficas: ${error.message}`;
                        feedback.hidden = false;
                        feedback.classList.add('is-error');
                    });
            };
            if (typeof window.requestIdleCallback === 'function') {
                window.requestIdleCallback(loadChart, { timeout: 1000 });
            } else {
                window.requestAnimationFrame(() => window.setTimeout(loadChart, 0));
            }
        }

        function resetInactivityTimer() {
            if (!sessionStorage.getItem("g4sSessionToken")) return;
            lastUserActivity = Date.now();
            sessionStorage.setItem("g4sLastActivity", String(lastUserActivity));
            clearTimeout(inactivityTimer);
            inactivityTimer = setTimeout(() => {
                const remaining = INACTIVITY_TIMEOUT_MS - (Date.now() - lastUserActivity);
                if (remaining > 0) {
                    inactivityTimer = setTimeout(window.verificarInactividad, remaining);
                    return;
                }
                window.cerrarSesion();
                window.mostrarAlerta("La sesión se cerró por una hora de inactividad. Inicia sesión para continuar.", "info");
            }, INACTIVITY_TIMEOUT_MS);
        }

        window.verificarInactividad = function() {
            const remaining = INACTIVITY_TIMEOUT_MS - (Date.now() - lastUserActivity);
            if (remaining <= 0) {
                window.cerrarSesion();
                window.mostrarAlerta("La sesión se cerró por una hora de inactividad. Inicia sesión para continuar.", "info");
            } else {
                clearTimeout(inactivityTimer);
                inactivityTimer = setTimeout(window.verificarInactividad, remaining);
            }
        };

        ["pointerdown", "keydown", "touchstart", "input"].forEach(eventName => {
            document.addEventListener(eventName, resetInactivityTimer, { passive: true });
        });
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) window.verificarInactividad();
        });

        document.querySelectorAll('[data-app-logo]').forEach(image => {
            image.src = LOGO_URL;
            image.addEventListener('error', () => {
                image.src = 'assets/g4s-logo-.svg';
            }, { once: true });
        });

        window.escapeHtml = function(value) {
            return String(value).replace(/[&<>"']/g, character => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
            }[character]));
        };

        window.mostrarAlerta = function(texto, tipo) {
            const alertBox = document.getElementById('alert-box');
            if (!alertBox) return;
            const variants = {
                success: { title: 'Listo', icon: 'fa-circle-check', role: 'status' },
                error: { title: 'No se pudo completar', icon: 'fa-circle-xmark', role: 'alert' },
                warning: { title: 'Atención', icon: 'fa-triangle-exclamation', role: 'alert' },
                info: { title: 'Información', icon: 'fa-circle-info', role: 'status' }
            };
            const variant = variants[tipo] || variants.info;
            document.getElementById('alert-title').textContent = variant.title;
            document.getElementById('alert-message').textContent = texto;
            document.getElementById('alert-icon').innerHTML = `<i class="fa-solid ${variant.icon}"></i>`;
            alertBox.className = `alert-box alert-${tipo in variants ? tipo : 'info'} is-visible`;
            alertBox.setAttribute('role', variant.role);
            alertBox.hidden = false;
            clearTimeout(alertTimer);
            alertTimer = setTimeout(window.ocultarAlerta, 5500);
        };

        window.ocultarAlerta = function() {
            clearTimeout(alertTimer);
            const alertBox = document.getElementById('alert-box');
            alertBox.classList.remove('is-visible');
            alertBox.hidden = true;
        };

        document.getElementById('alert-dismiss').addEventListener('click', window.ocultarAlerta);

        window.confirmarAccion = function(mensaje, opciones = {}) {
            const modal = document.getElementById('confirm-dialog');
            const panel = modal.querySelector('.confirm-panel');
            const cancel = document.getElementById('confirm-cancel');
            const accept = document.getElementById('confirm-accept');
            const reasonField = document.getElementById('confirm-reason-field');
            const reasonInput = document.getElementById('confirm-reason');
            const reasonError = document.getElementById('confirm-reason-error');
            const previousFocus = document.activeElement;
            const requiresReason = Boolean(opciones.requireReason);
            reasonField.hidden = !requiresReason;
            reasonInput.value = '';
            document.getElementById('confirm-reason-label').textContent =
                opciones.reasonLabel || 'Justificación de la anulación';
            reasonInput.placeholder = opciones.reasonPlaceholder || 'Describe por qué se anula este registro';
            reasonError.hidden = true;
            document.getElementById('confirm-title').textContent = opciones.titulo || 'Confirmar acción';
            document.getElementById('confirm-message').textContent = mensaje;
            panel.classList.toggle('is-danger', Boolean(opciones.danger));
            accept.textContent = opciones.confirmLabel || 'Confirmar';
            accept.classList.toggle('btn-danger', Boolean(opciones.danger));
            accept.classList.toggle('btn-primary', !opciones.danger);
            modal.hidden = false;

            return new Promise(resolve => {
                const finish = confirmed => {
                    if (confirmed && requiresReason && !reasonInput.value.trim()) {
                        reasonError.hidden = false;
                        reasonInput.focus();
                        return;
                    }
                    modal.hidden = true;
                    modal.onclick = null;
                    modal.onkeydown = null;
                    cancel.onclick = null;
                    accept.onclick = null;
                    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
                    resolve(confirmed ? (requiresReason ? reasonInput.value.trim() : true) : false);
                };
                cancel.onclick = () => finish(false);
                accept.onclick = () => finish(true);
                modal.onclick = event => { if (event.target === modal) finish(false); };
                modal.onkeydown = event => {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        finish(false);
                    }
                    if (event.key === 'Tab') {
                        const focusable = requiresReason
                            ? [reasonInput, cancel, accept]
                            : [cancel, accept];
                        const currentIndex = focusable.indexOf(document.activeElement);
                        const nextIndex = event.shiftKey
                            ? (currentIndex <= 0 ? focusable.length - 1 : currentIndex - 1)
                            : (currentIndex < 0 || currentIndex === focusable.length - 1 ? 0 : currentIndex + 1);
                        event.preventDefault();
                        focusable[nextIndex].focus();
                    }
                };
                if (requiresReason) reasonInput.focus();
                else panel.focus();
            });
        };

        window.onload = function() {
            // Do not persist an authenticated identity beyond the current tab.
            let loggedUser = sessionStorage.getItem("g4sLoggedUser");
            let sessionToken = sessionStorage.getItem("g4sSessionToken");
            if (loggedUser && sessionToken) {
                if (Date.now() - lastUserActivity >= INACTIVITY_TIMEOUT_MS) {
                    window.cerrarSesion();
                    window.mostrarAlerta("La sesión se cerró por una hora de inactividad. Inicia sesión para continuar.", "info");
                    return;
                }
                canReconcileInventory = sessionStorage.getItem('g4sCanReconcileInventory') === 'true';
                const activeModule = sessionStorage.getItem('g4sActiveModule');
                if (activeModule === 'celulares') window.mostrarApp(loggedUser);
                else if (activeModule === 'radios') window.mostrarRadios(loggedUser);
                else window.mostrarSelectorModulo(loggedUser);
            } else {
                sessionStorage.removeItem("g4sLoggedUser");
                sessionStorage.removeItem("g4sSessionToken");
                sessionStorage.removeItem("g4sLastActivity");
                document.getElementById('login-screen').style.display = 'flex';
            }
        };

        window.mostrarPantallaCambioClave = function() {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('change-pass-screen').style.display = 'flex';
        }

        window.volverLogin = function() {
            document.getElementById('change-pass-screen').style.display = 'none';
            document.getElementById('login-screen').style.display = 'flex';
        }

        // REDIRECCION AUTOMÁTICA EN ERROR CORS
        window.iniciarSesion = function() {
            invalidateApiCache();
            let user = document.getElementById('login-user').value.trim();
            let pass = document.getElementById('login-pass').value.trim();
            if(!user || !pass) { window.mostrarAlerta("Completa usuario y contraseña", "error"); return; }

            let btn = document.getElementById('btn-login');
            let originalTxt = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Validando...';
            btn.disabled = true;

            // En lugar de fetch CORS directo, usamos un jsonp trick si falla o fetch simple
            apiRequest({ action: "login", usuario: user, clave: pass }, { authenticated: false })
            .then(res => res.json()).then(data => {
                if(data.status === "success") {
                    sessionStorage.setItem("g4sLoggedUser", data.usuario);
                    if (data.token) sessionStorage.setItem("g4sSessionToken", data.token);
                    canManageCatalog = Boolean(data.permissions && data.permissions.canManageCatalog);
                    canReconcileInventory = Boolean(data.permissions && data.permissions.canReconcileInventory);
                    sessionStorage.setItem('g4sCanReconcileInventory', String(canReconcileInventory));
                    window.mostrarSelectorModulo(data.usuario);
                } else {
                    window.mostrarAlerta("❌ Usuario o contraseña incorrectos", "error");
                    btn.innerHTML = originalTxt; btn.disabled = false;
                }
            }).catch(e => {
                console.error("CORS Error detectado:", e);
                // Si hay error CORS, intentamos método alternativo JSONP o notificamos
                window.mostrarAlerta("❌ Error de comunicación con Excel. Revisa el Script.", "error");
                btn.innerHTML = originalTxt; btn.disabled = false;
            });
        };

        document.getElementById('login-form').addEventListener('submit', event => {
            event.preventDefault();
            window.iniciarSesion();
        });

        window.mostrarSelectorModulo = function(nombreUsuario = sessionStorage.getItem('g4sLoggedUser')) {
            if (!nombreUsuario || !sessionStorage.getItem('g4sSessionToken')) return;
            resetInactivityTimer();
            sessionStorage.removeItem('g4sActiveModule');
            ['login-screen', 'change-pass-screen', 'app-screen', 'radio-app-screen'].forEach(id => {
                document.getElementById(id).style.display = 'none';
            });
            document.getElementById('module-select-user').textContent = `Sesión de ${nombreUsuario}`;
            document.getElementById('module-select-screen').style.display = 'flex';
        };

        window.abrirModulo = function(module) {
            const loggedUser = sessionStorage.getItem('g4sLoggedUser');
            if (!loggedUser || !sessionStorage.getItem('g4sSessionToken')) return;
            if (module === 'radios') {
                window.mostrarRadios(loggedUser);
            } else if (module === 'celulares') {
                window.mostrarApp(loggedUser);
            }
        };

        window.cambiarModulo = function() {
            const activeModule = sessionStorage.getItem('g4sActiveModule');
            window.abrirModulo(activeModule === 'radios' ? 'celulares' : 'radios');
        };

        document.querySelectorAll('[data-module-choice]').forEach(button => {
            button.addEventListener('click', () => window.abrirModulo(button.dataset.moduleChoice));
        });

        window.cambiarClave = function() {
            let user = document.getElementById('cp-user').value.trim();
            let oldP = document.getElementById('cp-old').value.trim();
            let newP = document.getElementById('cp-new').value.trim();

            if(!user || !oldP || !newP) { window.mostrarAlerta("Completa todos los campos", "error"); return; }
            if(newP.length < 8) { window.mostrarAlerta("La nueva clave debe tener al menos 8 caracteres", "error"); return; }

            let btn = document.getElementById('btn-change-pass');
            let originalTxt = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Procesando...';
            btn.disabled = true;

            apiRequest({ action: "cambiar_clave", usuario: user, claveAntigua: oldP, claveNueva: newP })
            .then(res => res.json()).then(data => {
                if(data.status === "success") {
                    window.mostrarAlerta("✅ Contraseña actualizada correctamente", "success");
                    document.getElementById('cp-user').value = ""; document.getElementById('cp-old').value = ""; document.getElementById('cp-new').value = "";
                    sessionStorage.removeItem("g4sLoggedUser");
                    sessionStorage.removeItem("g4sSessionToken");
                    invalidateApiCache();
                    setTimeout(window.volverLogin, 1500);
                } else {
                    window.mostrarAlerta("❌ " + data.message, "error");
                }
                btn.innerHTML = originalTxt; btn.disabled = false;
            }).catch(e => {
                window.mostrarAlerta("❌ Error de red", "error");
                btn.innerHTML = originalTxt; btn.disabled = false;
            });
        }

        window.cerrarSesion = function() {
            clearTimeout(inactivityTimer);
            inactivityTimer = null;
            if (sessionStorage.getItem("g4sSessionToken")) {
                apiRequest({ action: "cerrar_sesion" }).catch(error => {
                    console.error("No se pudo revocar la sesión en el servidor:", error);
                    window.mostrarAlerta("La sesión se cerró localmente, pero no se pudo revocar en el servidor.", "error");
                });
            }
            invalidateApiCache();
            sessionStorage.removeItem("g4sLoggedUser");
            sessionStorage.removeItem("g4sSessionToken");
            sessionStorage.removeItem("g4sActiveModule");
            sessionStorage.removeItem("g4sCanReconcileInventory");
            canManageCatalog = false;
            canReconcileInventory = false;
            carrito = [];
            requestDraft = [];
            if (choicesInstance) {
                choicesInstance.destroy();
                choicesInstance = null;
            }
            [editChoicesInstance, ...requestChoiceInstances, ...distributionChoiceInstances].forEach(instance => {
                if (instance) instance.destroy();
            });
            editChoicesInstance = null;
            requestChoiceInstances = [];
            distributionChoiceInstances = [];
            document.getElementById('items-list').innerHTML = '<li class="empty-cart-state" aria-live="polite">No hay ítems seleccionados</li>';
            document.querySelectorAll('#app-screen input[type="text"], #app-screen input[type="number"]').forEach(input => { input.value = ''; });
            document.getElementById('app-screen').style.display = 'none';
            document.getElementById('radio-app-screen').style.display = 'none';
            document.getElementById('module-select-screen').style.display = 'none';
            document.getElementById('login-pass').value = '';
            document.getElementById('request-type').value = 'Cliente';
            document.getElementById('request-regional').value = 'Bogota';
            document.getElementById('request-recipient-field').hidden = false;
            document.getElementById('request-regional-field').hidden = false;
            document.getElementById('request-communications-flow').hidden = true;
            document.getElementById('request-form-guidance').textContent =
                'Todas las líneas comparten una regional y una persona destinataria.';
            window.actualizarPermisosCatalogo();

            let btn = document.getElementById('btn-login');
            btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> INGRESAR';
            btn.disabled = false;

            document.getElementById('login-screen').style.display = 'flex';
        };

        window.mostrarApp = function(nombreUsuario) {
            resetInactivityTimer();
            sessionStorage.setItem('g4sActiveModule', 'celulares');
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('change-pass-screen').style.display = 'none';
            document.getElementById('module-select-screen').style.display = 'none';
            document.getElementById('radio-app-screen').style.display = 'none';
            document.getElementById('app-screen').style.display = 'block';
            document.getElementById('user-email').innerText = "Usuario: " + nombreUsuario;
            window.actualizarPermisosCatalogo();
            const restoredBatch = restorePendingEquipmentBatch();
            window.renderizarLoteEquipos();
            if (restoredBatch) {
                document.getElementById('equipment-feedback').textContent =
                    `Se recuperaron ${pendingEquipmentBatch.length} celulares pendientes del lote anterior.`;
            }
            if (!requestDraft.length) window.agregarLineaSolicitud();
            window.cargarDashboard();
        }

        window.mostrarRadios = function(nombreUsuario) {
            resetInactivityTimer();
            sessionStorage.setItem('g4sActiveModule', 'radios');
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('change-pass-screen').style.display = 'none';
            document.getElementById('module-select-screen').style.display = 'none';
            document.getElementById('app-screen').style.display = 'none';
            document.getElementById('radio-app-screen').style.display = 'block';
            document.getElementById('radio-user-email').textContent = `Usuario: ${nombreUsuario}`;
            window.cargarRadios();
        }

        function renderRadioInventory() {
            const query = document.getElementById('radio-search').value.trim().toLowerCase();
            const rows = radioRows.filter(radio =>
                [radio.serial, radio.modelo]
                    .some(value => String(value || '').toLowerCase().includes(query)));
            document.getElementById('radio-inventory-body').innerHTML = rows.length
                ? rows.map(radio => `<tr>
                    <td><input type="checkbox" class="radio-row-select" value="${window.escapeHtml(radio.serial)}" aria-label="Seleccionar radio ${window.escapeHtml(radio.serial)}" ${selectedRadioSerials.has(radio.serial) ? 'checked' : ''}></td>
                    <td>${window.escapeHtml(radio.serial)}</td>
                    <td>${window.escapeHtml(radio.modelo || '—')}</td>
                </tr>`).join('')
                : `<tr><td colspan="3">${radioRows.length ? 'No hay radios que coincidan con la búsqueda.' : 'No hay radios disponibles en bodega. Registra un ingreso.'}</td></tr>`;
            const visibleSerials = rows.map(radio => radio.serial);
            const allVisibleSelected = visibleSerials.length > 0 && visibleSerials.every(serial => selectedRadioSerials.has(serial));
            const selectVisible = document.getElementById('radio-select-visible');
            selectVisible.checked = allVisibleSelected;
            selectVisible.indeterminate = !allVisibleSelected && visibleSerials.some(serial => selectedRadioSerials.has(serial));
            document.querySelectorAll('.radio-row-select').forEach(checkbox => {
                checkbox.addEventListener('change', () => {
                    if (checkbox.checked) selectedRadioSerials.add(checkbox.value);
                    else selectedRadioSerials.delete(checkbox.value);
                    renderRadioInventory();
                });
            });
            renderRadioDispatchAccessories();
        }

        function renderRadioDispatches() {
            document.getElementById('radio-dispatch-body').innerHTML = radioDispatchRows.length
                ? radioDispatchRows.map(dispatch => `<tr>
                    <td>${window.escapeHtml(dispatch.fecha || '—')}</td>
                    <td>${window.escapeHtml(dispatch.tipoRegistro || '—')}</td>
                    <td>${Number(dispatch.cantidad || 0).toLocaleString('es-CO')}</td>
                    <td>${window.escapeHtml(dispatch.serialRadio || '—')}</td>
                    <td>${window.escapeHtml(dispatch.modelo || '—')}</td>
                    <td>${window.escapeHtml(dispatch.accesorios || '—')}</td>
                </tr>`).join('')
                : '<tr><td colspan="6">Aún no hay salidas registradas.</td></tr>';
        }

        function renderRadioAccessories() {
            document.getElementById('radio-accessories-body').innerHTML = radioAccessoryRows.length
                ? radioAccessoryRows.map(accessory => {
                    const stock = Number(accessory.stockDisponible) || 0;
                    const minimum = Number(accessory.stockMinimo) || 0;
                    const status = accessory.estadoAlerta ||
                        (stock <= 0 ? 'Agotado' : stock <= minimum ? 'Stock bajo' : 'Disponible');
                    const statusClass = /agotado/i.test(status) || stock <= 0
                        ? 'radio-stock-empty'
                        : /bajo/i.test(status) || stock <= minimum
                            ? 'radio-stock-low'
                            : 'radio-stock-ok';
                    return `<tr>
                        <td>${window.escapeHtml(accessory.accesorio)}</td>
                        <td>${window.escapeHtml(accessory.modelo)}</td>
                        <td>${Number(accessory.stockInicial || 0).toLocaleString('es-CO')}</td>
                        <td>${Number(accessory.totalDespachado || 0).toLocaleString('es-CO')}</td>
                        <td>${stock.toLocaleString('es-CO')}</td>
                        <td>${minimum.toLocaleString('es-CO')}</td>
                        <td><span class="radio-stock-status ${statusClass}">${window.escapeHtml(status)}</span></td>
                    </tr>`;
                }).join('')
                : '<tr><td colspan="7">No hay existencias de accesorios importadas. Importa el archivo de gestión de radios.</td></tr>';
            const options = radioAccessoryRows.map(accessory =>
                `<option value="${window.escapeHtml(accessory.id)}">${window.escapeHtml(accessory.accesorio)} · ${window.escapeHtml(accessory.modelo)} (disponible: ${Number(accessory.stockDisponible || 0).toLocaleString('es-CO')})</option>`
            ).join('');
            document.getElementById('radio-receive-accessory').innerHTML = `<option value="">Selecciona un accesorio</option>${options}`;
            renderRadioDispatchAccessories();
            document.getElementById('radio-accessory-movement-body').innerHTML = radioAccessoryMovementRows.length
                ? radioAccessoryMovementRows.map(movement => `<tr>
                    <td>${window.escapeHtml(movement.fecha || '—')}</td>
                    <td>${window.escapeHtml(movement.accesorio || '—')}</td>
                    <td>${window.escapeHtml(movement.modelo || '—')}</td>
                    <td>${window.escapeHtml(movement.tipo || '—')}</td>
                    <td>${Number(movement.cantidad || 0).toLocaleString('es-CO')}</td>
                    <td>${Number(movement.stockDespues || 0).toLocaleString('es-CO')}</td>
                    <td>${window.escapeHtml(movement.referencia || '—')}</td>
                    <td>${window.escapeHtml(movement.usuario || '—')}</td>
                </tr>`).join('')
                : '<tr><td colspan="8">Aún no hay entradas o salidas registradas.</td></tr>';
        }

        function renderRadioDispatchAccessories() {
            const container = document.getElementById('radio-dispatch-accessories');
            const previousSelections = new Map(
                [...container.querySelectorAll('[data-radio-accessory-id]:checked')].map(checkbox => {
                    const quantity = container.querySelector(`[data-radio-accessory-quantity="${CSS.escape(checkbox.dataset.radioAccessoryId)}"]`);
                    return [checkbox.dataset.radioAccessoryId, quantity?.value || '1'];
                })
            );
            const selectedModels = new Set(radioRows
                .filter(radio => selectedRadioSerials.has(radio.serial))
                .map(radio => String(radio.modelo || '').trim().toLocaleLowerCase())
                .filter(Boolean));
            const selectAllButton = document.getElementById('radio-select-all-compatible-accessories');
            selectAllButton.disabled = selectedModels.size === 0;
            const matching = [];
            const other = [];
            radioAccessoryRows.forEach(accessory => {
                const model = String(accessory.modelo || '').trim().toLocaleLowerCase();
                (selectedModels.has(model) ? matching : other).push(accessory);
            });
            const renderItems = accessories => accessories.map(accessory => {
                const available = Math.max(0, Number(accessory.stockDisponible) || 0);
                const id = String(accessory.id);
                const isChecked = previousSelections.has(id);
                const quantity = previousSelections.get(id) || '1';
                return `<label class="radio-accessory-pick">
                    <input type="checkbox" data-radio-accessory-id="${window.escapeHtml(id)}" ${available ? '' : 'disabled'} ${isChecked && available ? 'checked' : ''}>
                    <span>${window.escapeHtml(accessory.accesorio)} · ${window.escapeHtml(accessory.modelo)} (${available.toLocaleString('es-CO')} disponibles)</span>
                    <input type="number" data-radio-accessory-quantity="${window.escapeHtml(id)}" min="1" max="${available}" step="1" value="${window.escapeHtml(quantity)}" aria-label="Cantidad de ${window.escapeHtml(accessory.accesorio)}" ${isChecked && available ? '' : 'disabled'}>
                </label>`;
            }).join('');
            if (!radioAccessoryRows.length) {
                container.innerHTML = '<p>No hay existencias de accesorios disponibles.</p>';
            } else {
                const matchingHeading = selectedModels.size
                    ? '<h3 class="radio-accessory-group-title">Accesorios para los modelos seleccionados</h3>'
                    : '<p class="radio-accessory-selection-hint">Selecciona radios para priorizar accesorios de sus modelos.</p>';
                const otherHeading = '<h3 class="radio-accessory-group-title radio-accessory-extra-title">Accesorios extra · otros modelos</h3>';
                container.innerHTML = `${matchingHeading}<div class="radio-accessory-match">${renderItems(matching)}</div>${otherHeading}<div class="radio-accessory-extra">${renderItems(other)}</div>`;
            }
            container.querySelectorAll('[data-radio-accessory-id]').forEach(checkbox => {
                checkbox.addEventListener('change', () => {
                    const quantity = container.querySelector(`[data-radio-accessory-quantity="${CSS.escape(checkbox.dataset.radioAccessoryId)}"]`);
                    quantity.disabled = !checkbox.checked;
                });
            });
        }

        function renderRadioHistory() {
            document.getElementById('radio-history-body').innerHTML = radioHistoryRows.length
                ? radioHistoryRows.map(event => `<tr>
                    <td>${window.escapeHtml(event.fecha || '—')}</td>
                    <td>${window.escapeHtml(event.serial || '—')}</td>
                    <td>${window.escapeHtml(event.estadoAnterior || '—')}</td>
                    <td>${window.escapeHtml(event.estadoNuevo || '—')}</td>
                    <td>${window.escapeHtml(event.cliente || '—')}</td>
                    <td>${window.escapeHtml(event.regional || '—')}</td>
                    <td>${window.escapeHtml(event.tipo || '—')}</td>
                    <td>${window.escapeHtml(event.usuario || '—')}</td>
                </tr>`).join('')
                : '<tr><td colspan="8">Aún no hay eventos registrados.</td></tr>';
        }

        function radioIdempotencyKey(form) {
            form.dataset.idempotencyKey ||= crypto.randomUUID();
            return form.dataset.idempotencyKey;
        }

        async function submitRadioAction(payload, successMessage) {
            const feedback = document.getElementById('radio-feedback');
            feedback.hidden = true;
            try {
                const response = await apiRequest(payload);
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo completar la operación.');
                selectedRadioSerials.clear();
                invalidateApiCache();
                await window.cargarRadios();
                feedback.textContent = successMessage;
                feedback.hidden = false;
                return true;
            } catch (error) {
                feedback.textContent = error.message || 'No fue posible completar la operación.';
                feedback.hidden = false;
                return false;
            }
        }

        window.cargarRadios = async function(force = false) {
            if (force) {
                loadedSections.delete('radios');
                invalidateApiCache();
            }
            if (loadedSections.has('radios')) return;
            const feedback = document.getElementById('radio-feedback');
            feedback.hidden = true;
            try {
                const response = await apiRequest({ action: 'obtener_radios' });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo cargar el inventario de radios.');
                radioRows = result.data || [];
                radioDispatchRows = result.despachos || [];
                radioAccessoryRows = result.accesorios || [];
                radioAccessoryMovementRows = result.movimientosAccesorios || [];
                radioHistoryRows = result.historialEstados || [];
                loadedSections.set('radios', Date.now());
                document.getElementById('radio-count-warehouse').textContent = result.resumen?.bodega ?? 0;
                renderRadioInventory();
                renderRadioAccessories();
                renderRadioDispatches();
                renderRadioHistory();
            } catch (error) {
                feedback.textContent = error.message || 'No fue posible consultar el inventario de radios.';
                feedback.hidden = false;
            }
        };

        document.getElementById('radio-search').addEventListener('input', renderRadioInventory);
        document.getElementById('radio-select-visible').addEventListener('change', event => {
            const query = document.getElementById('radio-search').value.trim().toLowerCase();
            radioRows.filter(radio =>
                [radio.serial, radio.modelo]
                    .some(value => String(value || '').toLowerCase().includes(query))
            ).forEach(radio => event.currentTarget.checked
                ? selectedRadioSerials.add(radio.serial)
                : selectedRadioSerials.delete(radio.serial));
            renderRadioInventory();
        });
        document.getElementById('btn-radio-refresh').addEventListener('click', () => window.cargarRadios(true));
        document.getElementById('radio-create-form').addEventListener('submit', async event => {
            event.preventDefault();
            const form = event.currentTarget;
            const succeeded = await submitRadioAction({
                action: 'registrar_radio',
                serial: document.getElementById('radio-new-serial').value.trim(),
                modelo: document.getElementById('radio-new-model').value.trim()
            }, 'Radio ingresado a bodega.');
            if (succeeded) form.reset();
        });
        document.getElementById('radio-select-all-compatible-accessories').addEventListener('click', () => {
            const container = document.getElementById('radio-dispatch-accessories');
            container.querySelectorAll('.radio-accessory-match [data-radio-accessory-id]:not(:disabled)').forEach(checkbox => {
                checkbox.checked = true;
                container.querySelector(`[data-radio-accessory-quantity="${CSS.escape(checkbox.dataset.radioAccessoryId)}"]`).disabled = false;
            });
        });
        document.getElementById('radio-dispatch-form').addEventListener('submit', async event => {
            event.preventDefault();
            const form = event.currentTarget;
            if (!selectedRadioSerials.size) {
                const feedback = document.getElementById('radio-feedback');
                feedback.textContent = 'Selecciona radios antes de registrar el despacho.';
                feedback.hidden = false;
                return;
            }
            const accesorios = [...document.querySelectorAll('[data-radio-accessory-id]:checked')].map(checkbox => ({
                id: checkbox.dataset.radioAccessoryId,
                cantidad: Number(document.querySelector(`[data-radio-accessory-quantity="${CSS.escape(checkbox.dataset.radioAccessoryId)}"]`).value)
            }));
            const result = await submitRadioAction({
                action: 'despachar_radios',
                seriales: [...selectedRadioSerials],
                accesorios,
                claveIdempotencia: radioIdempotencyKey(form)
            }, 'Salida registrada; radios archivados y stock de accesorios descontado.');
            if (result) {
                form.reset();
                document.getElementById('radio-dispatch-accessory-details').open = false;
                delete form.dataset.idempotencyKey;
                renderRadioDispatchAccessories();
            }
        });
        document.getElementById('radio-accessory-receive-form').addEventListener('submit', async event => {
            event.preventDefault();
            const form = event.currentTarget;
            const result = await submitRadioAction({
                action: 'registrar_entrada_accesorio_radio',
                id: document.getElementById('radio-receive-accessory').value,
                cantidad: Number(document.getElementById('radio-receive-quantity').value),
                referencia: document.getElementById('radio-receive-reference').value.trim(),
                claveIdempotencia: radioIdempotencyKey(form)
            }, 'Entrada de accesorios registrada y stock actualizado.');
            if (result) {
                form.reset();
                delete form.dataset.idempotencyKey;
            }
        });
        document.querySelectorAll('[data-radio-view]').forEach(button => {
            button.addEventListener('click', () => {
                document.querySelectorAll('[data-radio-view]').forEach(tab => {
                    const active = tab === button;
                    tab.classList.toggle('active', active);
                    tab.setAttribute('aria-selected', String(active));
                    tab.tabIndex = active ? 0 : -1;
                });
                document.querySelectorAll('.radio-view').forEach(view => {
                    const active = view.id === button.getAttribute('aria-controls');
                    view.classList.toggle('active', active);
                    view.hidden = !active;
                });
            });
        });
        document.querySelector('.radio-view-tabs').addEventListener('keydown', event => {
            const tabKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
            if (!tabKeys.includes(event.key)) return;
            const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
            const currentIndex = tabs.indexOf(event.target);
            if (currentIndex < 0) return;
            event.preventDefault();
            const nextIndex = event.key === 'Home'
                ? 0
                : event.key === 'End'
                    ? tabs.length - 1
                    : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            tabs[nextIndex].focus();
            tabs[nextIndex].click();
        });

        window.invalidateLoadingCaches = function() {
            const action = activeApiPayload?.action;
            let actionHandled = true;
            const clearSections = (...prefixes) => {
                for (const key of loadedSections.keys()) {
                    if (prefixes.some(prefix => key === prefix || key.startsWith(`${prefix}:`))) {
                        loadedSections.delete(key);
                    }
                }
            };
            const invalidateCatalog = () => { catalogLoadedAt = 0; };
            const invalidateDashboard = () => { dashboardLoadedAt = 0; };
            const invalidateRequests = () => clearSections('solicitudes');
            const invalidateEquipment = () => {
                clearSections('equipos', 'capmovil');
                equipmentHistoryCache = null;
            };
            switch (action) {
                case 'registrar_movimiento':
                case 'anular_movimiento':
                    invalidateCatalog();
                    invalidateDashboard();
                    historyCache = null;
                    break;
                case 'crear_accesorio':
                case 'actualizar_accesorio':
                case 'reparar_formulas_inventario':
                    invalidateCatalog();
                    invalidateDashboard();
                    break;
                case 'subir_fotografia':
                    invalidateCatalog();
                    break;
                case 'crear_solicitud':
                case 'actualizar_estado_solicitud':
                case 'registrar_recepcion_parcial_solicitud':
                case 'cerrar_saldo_proveedor_solicitud':
                case 'despachar_solicitud_parcial':
                    invalidateRequests();
                    invalidateDashboard();
                    if (action === 'registrar_recepcion_parcial_solicitud' ||
                        action === 'despachar_solicitud_parcial' ||
                        ['Recibida', 'Entregada', 'Cerrada'].includes(activeApiPayload?.estado)) {
                        invalidateCatalog();
                        historyCache = null;
                    }
                    break;
                case 'revisar_disponibilidad_solicitud':
                case 'auditar_inventario':
                case 'obtener_historial_equipos':
                    break;
                case 'registrar_radio':
                case 'despachar_radios':
                case 'registrar_entrada_accesorio_radio':
                    clearSections('radios');
                    break;
                case 'registrar_equipos_lote':
                case 'actualizar_estados_equipos':
                case 'actualizar_estado_equipo':
                case 'registrar_lote_salida_cap':
                case 'registrar_lote_salida_reparacion':
                case 'eliminar_equipo':
                case 'limpiar_ciclos_cap_sin_imei':
                    invalidateEquipment();
                    break;
                default:
                    actionHandled = false;
            }
            if (!actionHandled) {
                catalogLoadedAt = 0;
                dashboardLoadedAt = 0;
                loadedSections.clear();
                historyCache = null;
                equipmentHistoryCache = null;
            }
            invalidateApiCache();
        };

        window.cargarCatalogo = function(force = false) {
            if (catalogRequest) return catalogRequest;
            if (force) {
                catalogLoadedAt = 0;
                invalidateApiCache();
            }
            const equipmentIsFresh = loadedSections.has('equipos') && !catalogRecommendationError;
            if (catalogLoadedAt && equipmentIsFresh && !force) return Promise.resolve();
            if (!sessionStorage.getItem("g4sSessionToken")) {
                window.mostrarAlerta("La sesión anterior caducó. Inicia sesión nuevamente.", "error");
                window.cerrarSesion();
                return;
            }
                const syncButton = document.getElementById('btn-sync-catalog');
                if (syncButton) syncButton.disabled = true;
                const equipmentRequest = equipmentIsFresh && !force
                    ? Promise.resolve()
                    : apiRequest({ action: 'obtener_equipos' }).then(async response => {
                        const result = await response.json();
                        if (result.status !== 'success') {
                            throw new Error(result.message || 'No se pudo consultar la disponibilidad de celulares');
                        }
                        equipmentRows = Array.isArray(result.data) ? result.data : [];
                        loadedSections.set('equipos', Date.now());
                        catalogRecommendationError = '';
                    }).catch(error => {
                        console.error('Error al consultar celulares para recomendar accesorios:', error);
                        catalogRecommendationError = error.message || 'No se pudo consultar la disponibilidad de celulares';
                    });
                catalogRequest = apiRequest({ action: "obtener_catalogo" })
            .then(res => res.json()).then(async data => {
                if(data.status === "success") {
                    if (data.permissions) canManageCatalog = Boolean(data.permissions.canManageCatalog);
                    if (data.permissions) canReconcileInventory = Boolean(data.permissions.canReconcileInventory);
                    await equipmentRequest;
                    window.actualizarPermisosCatalogo();
                    catalogoActual = Array.isArray(data.data) ? data.data : [];
                    catalogLoadedAt = Date.now();
                    window.inicializarBuscador(catalogoActual);
                    window.renderizarCatalogo();
                    window.renderizarSolicitudBorrador();
                } else {
                    window.mostrarEstadoBuscador(data.message || 'No se pudo cargar el catálogo');
                    window.mostrarAlerta("❌ " + (data.message || "No se pudo cargar el catálogo"), "error");
                }

            }).catch(e => {
                console.error("Error catálogo:", e);
                window.mostrarEstadoBuscador('No se pudo conectar con el catálogo. Intenta sincronizar de nuevo.');
                window.mostrarAlerta("❌ No se pudo consultar Apps Script. Verifica el despliegue y vuelve a iniciar sesión.", "error");
            }).finally(() => {
                catalogRequest = null;
                if (syncButton) syncButton.disabled = false;
            });
            return catalogRequest;
        }

        window.mostrarEstadoBuscador = function(message) {
            if (choicesInstance) {
                choicesInstance.destroy();
                choicesInstance = null;
            }
            const select = document.getElementById('smart-search');
            select.replaceChildren(new Option(message, ''));
        };

        window.inicializarBuscador = function(datosCatalogo) {
            const select = document.getElementById('smart-search');
            if (choicesInstance) choicesInstance.destroy();
            if (!Array.isArray(datosCatalogo)) {
                window.mostrarAlerta("El catálogo recibido no tiene un formato válido", "error");
                return;
            }
            const opciones = datosCatalogo
                .filter(item => item && item.idArticulo && item.activo !== false)
                .map(item => {
                    const status = window.stockStatus(item);
                    return {
                        value: String(item.idArticulo),
                        label: String(item.descripcion || 'Sin descripción'),
                        customProperties: { stock: Number(item.stockActual) || 0, stockStatus: status.key }
                    };
                });
            select.replaceChildren();
            choicesInstance = new Choices(select, {
                searchEnabled: true,
                searchPlaceholderValue: 'Buscar coincidencias...',
                itemSelectText: '',
                shouldSort: false,
                fuseOptions: { threshold: 0, distance: 0, ignoreLocation: true },
                callbackOnCreateTemplates: template => ({
                    choice: (config, data, selectText) => {
                        const classNames = config.classNames;
                        const classes = [...classNames.item, ...classNames.itemChoice];
                        if (data.value === '') {
                            return template(`<div class="${[...classes, ...classNames.itemDisabled].join(' ')} choices__placeholder" role="option" aria-disabled="true" data-choice data-choice-disabled data-id="${data.id}" data-value="">${window.escapeHtml(data.label)}</div>`);
                        }
                        const stock = data.customProperties || {};
                        const stockClass = stock.stockStatus === 'low' ? ' low' : stock.stockStatus === 'empty' ? ' empty' : '';
                        const unavailable = stock.stockStatus === 'empty';
                        const stateClasses = unavailable ? classNames.itemDisabled : classNames.itemSelectable;
                        const unavailableClass = unavailable ? ' is-unavailable' : '';
                        const selectAttribute = unavailable ? 'data-choice-disabled aria-disabled="true"' : 'data-choice-selectable';
                        return template(`<div class="${[...classes, ...stateClasses].join(' ')}${unavailableClass}" role="option" data-select-text="${window.escapeHtml(selectText || '')}" data-choice data-id="${data.id}" data-value="${window.escapeHtml(data.value)}" ${selectAttribute}><div class="choice-with-stock"><span class="choice-description">${window.escapeHtml(data.label)}</span><span class="choice-stock${stockClass}">${Number(stock.stock) || 0} u.</span></div></div>`);
                    },
                    item: (config, data) => {
                        const stock = data.customProperties || {};
                        return template(`<div class="${config.classNames.item.join(' ')}" data-item data-id="${data.id}" data-value="${window.escapeHtml(data.value)}"><div class="choice-with-stock"><span class="choice-description">${window.escapeHtml(data.label)}</span><span class="choice-stock">${Number(stock.stock) || 0} u.</span></div></div>`);
                    }
                })
            });
            choicesInstance.setChoices([
                { value: '', label: 'Selecciona o busca un accesorio...', disabled: true },
                ...opciones
            ], 'value', 'label', true);
            window.renderizarDistribucion();
        }

        window.stockStatus = function(item) {
            const stock = Number(item.stockActual) || 0;
            const minimum = Number(item.stockMinimo) || 0;
            if (stock <= 0) return { key: 'empty', label: 'Agotado', className: 'stock-empty' };
            if (stock <= minimum) return { key: 'low', label: 'Stock bajo', className: 'stock-low' };
            return { key: 'ok', label: 'Disponible', className: 'stock-ok' };
        };

        window.nombreArticulo = function(idArticulo) {
            const item = catalogoActual.find(entry => String(entry.idArticulo) === String(idArticulo));
            return item && item.descripcion ? String(item.descripcion) : 'Artículo no identificado';
        };

        window.safeImageUrl = function(value) {
            const url = String(value || '').trim();
            if (!url) return '';
            if (url.startsWith('assets/') || url.startsWith('https://')) return url;
            return '';
        };

        window.accessoryImageCandidates = function(idArticulo) {
            const id = String(idArticulo || '').trim();
            const names = [...new Set([id, id.replace(/-/g, '_'), id.replace(/_/g, '-')])];
            return names.flatMap(name => ['png', 'jpg', 'jpeg', 'webp'].map(extension => `assets/accesorios/${encodeURIComponent(name)}.${extension}`));
        };

        window.fallbackAccessoryImage = function(image) {
            const candidates = window.accessoryImageCandidates(image.dataset.articleId);
            const current = Number(image.dataset.candidateIndex || 0) + 1;
            if (current < candidates.length) {
                image.dataset.candidateIndex = String(current);
                image.src = candidates[current];
                return;
            }
            image.hidden = true;
            image.nextElementSibling.hidden = false;
        };

        window.cargarImagenArticulo = function(image, idArticulo) {
            const candidates = window.accessoryImageCandidates(idArticulo);
            image.dataset.articleId = String(idArticulo);
            image.dataset.candidateIndex = '0';
            image.src = candidates[0];
            image.onerror = () => window.fallbackAccessoryImage(image);
        };

        window.verImagenArticulo = function(idArticulo) {
            const modal = document.getElementById('image-modal');
            const preview = document.getElementById('image-modal-preview');
            const catalogItem = catalogoActual.find(item => String(item.idArticulo) === String(idArticulo));
            const descripcion = catalogItem ? catalogItem.descripcion : idArticulo;
            preview.alt = `Imagen ampliada de ${descripcion || idArticulo}`;
            preview.hidden = false;
            preview.dataset.articleId = String(idArticulo);
            preview.dataset.candidateIndex = '0';
            preview.onerror = () => {
                const candidates = window.accessoryImageCandidates(idArticulo);
                const current = Number(preview.dataset.candidateIndex || 0) + 1;
                if (current < candidates.length) {
                    preview.dataset.candidateIndex = String(current);
                    preview.src = candidates[current];
                } else {
                    window.cerrarImagenArticulo();
                }
            };
            preview.src = window.accessoryImageCandidates(idArticulo)[0];
            modal.hidden = false;
            modal.classList.add('visible');
        };

        window.cerrarImagenArticulo = function() {
            const modal = document.getElementById('image-modal');
            modal.classList.remove('visible');
            modal.hidden = true;
        };

        window.actualizarPermisosCatalogo = function() {
            document.querySelectorAll('[data-catalog-editor]').forEach(panel => {
                panel.hidden = !canManageCatalog;
            });
            document.querySelectorAll('[data-admin-only]').forEach(control => {
                control.hidden = !canReconcileInventory;
                control.disabled = !canReconcileInventory;
            });
            const movementType = document.getElementById('tipoMov');
            if (movementType && movementType.selectedOptions[0]?.disabled) {
                movementType.value = 'Salida';
                window.cambiarMovimientoUI('Salida');
            }
        };

        window.renderizarCatalogo = function() {
            const body = document.getElementById('catalog-table-body');
            const filter = document.getElementById('catalog-filter').value.trim().toLowerCase();
            const statusFilter = document.getElementById('catalog-stock-filter').value;
            const recommendations = catalogRecommendationError
                ? new Map()
                : calculateAccessoryRecommendations(catalogoActual, equipmentRows);
            const recommendationNote = document.getElementById('catalog-recommendation-note');
            recommendationNote.textContent = catalogRecommendationError
                ? `No se pudo calcular la compra recomendada: ${catalogRecommendationError}. Sincroniza el inventario e inténtalo de nuevo.`
                : '';
            const items = catalogoActual.filter(item => {
                const status = window.stockStatus(item);
                const text = `${item.idArticulo || ''} ${item.descripcion || ''}`.toLowerCase();
                return text.includes(filter) && (statusFilter === 'all' || status.key === statusFilter);
            }).sort((first, second) => {
                const stockDifference = (Number(first.stockActual) || 0) - (Number(second.stockActual) || 0);
                return stockDifference || String(first.descripcion || '').localeCompare(String(second.descripcion || ''), 'es');
            });
            if (!items.length) {
                body.innerHTML = '<tr><td colspan="10">No hay artículos que coincidan con el filtro.</td></tr>';
                return;
            }
            body.innerHTML = items.map(item => {
                const status = window.stockStatus(item);
                const recommendation = recommendations.get(String(item.idArticulo || ''));
                const recommendationCell = recommendation
                    ? `<strong>${recommendation.unitsToAdd} unidades</strong>`
                    : '—';
                return `<tr>
                    <td><div class="catalog-image-wrap"><button type="button" class="catalog-image-button" onclick="window.verImagenArticulo('${window.escapeHtml(item.idArticulo)}')" aria-label="Ver imagen ampliada"><img class="catalog-photo" src="${window.accessoryImageCandidates(item.idArticulo)[0]}" data-article-id="${window.escapeHtml(item.idArticulo)}" data-candidate-index="0" alt="Imagen de ${window.escapeHtml(item.descripcion || item.idArticulo)}" onerror="window.fallbackAccessoryImage(this)"><span class="catalog-image-placeholder" hidden aria-label="Sin imagen">📷</span></button></div></td>
                    <td><strong>${window.escapeHtml(item.idArticulo)}</strong></td>
                    <td>${window.escapeHtml(item.descripcion || 'Sin descripción')}</td>
                    <td>${Number(item.stockActual) || 0}</td>
                    <td>${recommendationCell}</td>
                    <td>${Number(item.costoUnitario) > 0 ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(item.costoUnitario)) : 'Sin costo'}</td>
                    <td>${Number(item.stockMinimo) || 0}</td>
                    <td><span class="${status.className}">${status.label}</span></td>
                    <td>${item.activo === false ? 'Inactivo' : 'Activo'}</td>
                    <td>${canManageCatalog ? `<button type="button" class="btn-secondary photo-button" onclick="window.seleccionarEdicion('${window.escapeHtml(item.idArticulo)}')"><i class="fa-solid fa-pen"></i> ${Number(item.costoUnitario) > 0 ? 'Editar' : 'Registrar costo'}</button>` : '<span class="read-only-label">Consulta</span>'}</td>
                </tr>`;
            }).join('');
            window.renderizarSelectorEdicion();
        };

        window.renderizarSelectorEdicion = function() {
            const select = document.getElementById('edit-sku');
            const current = select.value;
            if (editChoicesInstance) {
                editChoicesInstance.destroy();
                editChoicesInstance = null;
            }
            select.replaceChildren();
            select.innerHTML = '<option value="">Selecciona un artículo</option>' + catalogoActual.map(item => `<option value="${window.escapeHtml(item.idArticulo)}">${window.escapeHtml(item.descripcion || item.idArticulo)}</option>`).join('');
            if (current) select.value = current;
            editChoicesInstance = new Choices(select, {
                searchEnabled: true,
                searchPlaceholderValue: 'Buscar artículo...',
                itemSelectText: '',
                shouldSort: false
            });
        };

        window.seleccionarEdicion = function(idArticulo) {
            const item = catalogoActual.find(entry => String(entry.idArticulo) === String(idArticulo));
            if (!item) return;
            document.getElementById('edit-sku').value = item.idArticulo;
            document.getElementById('edit-desc').value = item.descripcion || '';
            document.getElementById('edit-min').value = Number(item.stockMinimo) || 0;
            document.getElementById('edit-cost').value = Number(item.costoUnitario) || 0;
            document.getElementById('edit-active').checked = item.activo !== false;
            document.getElementById('edit-sku').closest('.card').scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (!(Number(item.costoUnitario) > 0)) {
                window.setTimeout(() => document.getElementById('edit-cost').focus(), 250);
            }
        };

        document.getElementById('edit-sku').addEventListener('change', () => window.seleccionarEdicion(document.getElementById('edit-sku').value));
        document.getElementById('btn-editar-acc').addEventListener('click', () => {
            const idArticulo = document.getElementById('edit-sku').value;
            if (!idArticulo) {
                window.mostrarAlerta('Selecciona un artículo para editar', 'error');
                return;
            }
            const minimum = Number(document.getElementById('edit-min').value);
            if (!Number.isInteger(minimum) || minimum < 0) {
                window.mostrarAlerta('El stock mínimo debe ser un número entero igual o mayor que cero', 'error');
                return;
            }
            const button = document.getElementById('btn-editar-acc');
            button.disabled = true;
            apiRequest({
                action: 'actualizar_accesorio', idArticulo,
                descripcion: document.getElementById('edit-desc').value,
                stockMinimo: minimum,
                costoUnitario: document.getElementById('edit-cost').value,
                activo: document.getElementById('edit-active').checked
            }).then(response => response.json()).then(result => {
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo actualizar el artículo');
                window.mostrarAlerta('Artículo actualizado', 'success');
                window.cargarCatalogo();
            }).catch(error => window.mostrarAlerta(error.message, 'error')).finally(() => { button.disabled = false; });
        });

        ['catalog-filter', 'catalog-stock-filter'].forEach(id => document.getElementById(id).addEventListener('input', window.renderizarCatalogo));

        window.actualizarSkuGenerado = function() {
            const category = document.getElementById('new-cat');
            const selected = category.options[category.selectedIndex];
            const prefix = selected ? selected.dataset.prefix || '' : '';
            const model = document.getElementById('new-model').value.trim().toUpperCase().replace(/\s+/g, '-');
            document.getElementById('new-sku').value = model ? prefix + model : '';
        };

        document.getElementById('new-cat').addEventListener('change', window.actualizarSkuGenerado);
        document.getElementById('new-model').addEventListener('input', window.actualizarSkuGenerado);
        window.actualizarSkuGenerado();

        window.subirFotografia = function(idArticulo, input) {
            const file = input.files && input.files[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                window.mostrarAlerta("La fotografía no puede superar 5 MB", "error");
                input.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = String(reader.result).split(',')[1];
                apiRequest({ action: 'subir_fotografia', idArticulo, fileName: file.name, mimeType: file.type, content: base64 }).then(res => res.json()).then(data => {
                    if (data.status !== 'success') throw new Error(data.message || 'No se pudo subir la fotografía');
                    const item = catalogoActual.find(row => String(row.idArticulo) === String(idArticulo));
                    if (item) item.fotoUrl = data.fotoUrl;
                    window.renderizarCatalogo();
                    window.mostrarAlerta("✅ Fotografía guardada en Drive", "success");
                }).catch(error => window.mostrarAlerta("❌ " + error.message, "error"));
            };
            reader.readAsDataURL(file);
        };

        window.renderizarDistribucion = function() {
            const container = document.getElementById('distribution-rows');
            distributionChoiceInstances.forEach(instance => instance.destroy());
            distributionChoiceInstances = [];
            const multipleDistribution = document.getElementById('movement-multiple-distribution').checked;
            const sharedFields = document.querySelector('.movement-distribution-shared');
            sharedFields.hidden = multipleDistribution;
            const header = document.querySelector('#salida-fields .distribution-header');
            header.classList.toggle('is-shared', !multipleDistribution);
            header.innerHTML = multipleDistribution
                ? '<span>Cliente</span><span>Artículo</span><span>Regional</span><span>Entregado a</span><span>Cantidad</span><span></span>'
                : '<span>Cliente</span><span>Artículo</span><span>Cantidad</span><span></span>';
            const options = carrito.map(item => `<option value="${window.escapeHtml(item.idArticulo)}">${window.escapeHtml(window.nombreArticulo(item.idArticulo))}</option>`).join('');
            container.innerHTML = distributionRows.map((row, index) => `<div class="distribution-row${multipleDistribution ? '' : ' is-shared'}">
                <input type="text" value="${window.escapeHtml(row.cliente)}" placeholder="Cliente" onchange="window.actualizarDistribucion(${index}, 'cliente', this.value)">
                <select class="distribution-product-label" onchange="window.actualizarDistribucion(${index}, 'idArticulo', this.value)">${options}</select>
                ${multipleDistribution ? `<select class="distribution-regional" onchange="window.actualizarDistribucion(${index}, 'regional', this.value)">
                    <option value="Bogota">Bogotá</option><option value="Eje Cafetero">Eje Cafetero</option><option value="Noroccidente">Noroccidente</option><option value="Sabana">Sabana</option><option value="Cordoba">Córdoba</option><option value="Costa">Costa</option><option value="Suroccidente">Suroccidente</option><option value="Santanderes">Santanderes</option>
                </select><div><input type="text" value="${window.escapeHtml(row.usuario)}" placeholder="Persona destinataria" onchange="window.actualizarDistribucion(${index}, 'usuario', this.value)"></div>` : ''}
                <input type="number" min="${window.maxDistribucion(index) > 0 ? 1 : 0}" max="${window.maxDistribucion(index)}" value="${Math.min(row.cantidad || 1, window.maxDistribucion(index))}" aria-label="Cantidad" ${window.maxDistribucion(index) === 0 ? 'disabled' : ''} onchange="window.actualizarDistribucion(${index}, 'cantidad', this.value)">
                <button type="button" class="btn-danger" aria-label="Eliminar cliente" onclick="window.eliminarDistribucion(${index})"><i class="fa-solid fa-trash"></i></button>
            </div>`).join('');
            distributionRows.forEach((row, index) => {
                const rowElement = container.querySelectorAll('.distribution-row')[index];
                const select = rowElement && rowElement.querySelector('.distribution-product-label');
                if (select) select.value = row.idArticulo || (carrito[0] && carrito[0].idArticulo) || '';
                const regional = rowElement && rowElement.querySelector('.distribution-regional');
                if (regional) regional.value = row.regional || 'Bogota';
                rowElement.querySelectorAll('select').forEach(selectElement => {
                    const instance = new Choices(selectElement, {
                        searchEnabled: true,
                        searchPlaceholderValue: 'Buscar coincidencias...',
                        itemSelectText: '',
                        shouldSort: false,
                        searchResultLimit: 12
                    });
                    distributionChoiceInstances.push(instance);
                });
            });
            const totals = {};
            distributionRows.forEach(row => { totals[row.idArticulo] = (totals[row.idArticulo] || 0) + (Number(row.cantidad) || 0); });
            const summary = carrito.map(item => `${window.nombreArticulo(item.idArticulo)}: ${totals[item.idArticulo] || 0}/${item.cantidad}`).join(' · ');
            document.getElementById('distribution-summary').textContent = summary || 'Sin distribución agregada.';
        };

        window.maxDistribucion = function(index) {
            const row = distributionRows[index];
            if (!row || !row.idArticulo) return 1;
            const item = carrito.find(entry => entry.idArticulo === row.idArticulo);
            const assignedElsewhere = distributionRows.reduce((total, entry, entryIndex) => {
                return total + (entryIndex !== index && entry.idArticulo === row.idArticulo ? Number(entry.cantidad) || 0 : 0);
            }, 0);
            return Math.max(0, (item ? Number(item.cantidad) : 0) - assignedElsewhere);
        };

        window.actualizarDistribucion = function(index, field, value) {
            if (field === 'cantidad') {
                const maximum = window.maxDistribucion(index);
                distributionRows[index][field] = maximum > 0 ? Math.min(maximum, Math.max(1, Number(value) || 1)) : 0;
            } else {
                distributionRows[index][field] = value;
                if (field === 'idArticulo') {
                    const maximum = window.maxDistribucion(index);
                    distributionRows[index].cantidad = maximum > 0 ? Math.min(Number(distributionRows[index].cantidad) || 1, maximum) : 0;
                }
            }
            distributionConfirmed = false;
            document.getElementById('distribution-review').style.display = 'none';
            window.renderizarDistribucion();
        };
        window.eliminarDistribucion = function(index) {
            distributionRows.splice(index, 1);
            distributionConfirmed = false;
            window.renderizarDistribucion();
        };
        document.getElementById('btn-add-distribution').addEventListener('click', () => {
            const available = carrito.some(item => {
                const assigned = distributionRows.filter(row => row.idArticulo === item.idArticulo).reduce((sum, row) => sum + (Number(row.cantidad) || 0), 0);
                return assigned < Number(item.cantidad);
            });
            if (!available) {
                window.mostrarAlerta('Ya distribuiste toda la cantidad de los accesorios agregados', 'error');
                return;
            }
            distributionRows.push({ cliente: '', idArticulo: carrito[0]?.idArticulo || '', regional: 'Bogota', usuario: '', cantidad: 1 });
            distributionConfirmed = false;
            window.renderizarDistribucion();
        });
        document.getElementById('movement-multiple-distribution').addEventListener('change', () => {
            distributionConfirmed = false;
            document.getElementById('distribution-review').style.display = 'none';
            window.renderizarDistribucion();
        });
        ['movement-shared-regional', 'movement-shared-recipient'].forEach(id => {
            document.getElementById(id).addEventListener(id.endsWith('recipient') ? 'input' : 'change', () => {
                distributionConfirmed = false;
                document.getElementById('distribution-review').style.display = 'none';
                window.renderizarCarrito();
            });
        });
        document.getElementById('btn-add-search').addEventListener('click', () => {
            const selected = document.getElementById('smart-search').value;
            if (!selected) {
                window.mostrarAlerta('Selecciona un accesorio para agregarlo', 'error');
                return;
            }
            const selectedItem = catalogoActual.find(item => String(item.idArticulo) === String(selected));
            const isSalida = window.tipoMovimientoActual() === 'Salida';
            if (!selectedItem || (isSalida && Number(selectedItem.stockActual) <= 0)) {
                window.mostrarAlerta('Este accesorio no tiene stock disponible', 'error');
                return;
            }
            window.agregarAlCarrito(selected);
            if (choicesInstance) choicesInstance.removeActiveItems();
        });
        document.getElementById('btn-save-distribution').addEventListener('click', () => {
            const totals = {};
            const multipleDistribution = document.getElementById('movement-multiple-distribution').checked;
            const sharedRegional = document.getElementById('movement-shared-regional').value;
            const sharedRecipient = document.getElementById('movement-shared-recipient').value.trim();
            const validRows = distributionRows.filter(row =>
                row.cliente.trim() && row.idArticulo &&
                (multipleDistribution ? row.usuario.trim() && row.regional : sharedRecipient && sharedRegional) &&
                Number.isInteger(Number(row.cantidad)) && Number(row.cantidad) > 0
            );
            validRows.forEach(row => { totals[row.idArticulo] = (totals[row.idArticulo] || 0) + Number(row.cantidad); });
            const matches = carrito.length > 0 && carrito.every(item => totals[item.idArticulo] === Number(item.cantidad)) && validRows.length === distributionRows.length;
            if (!matches) {
                window.mostrarAlerta('Completa cada fila y verifica que la suma coincida con los accesorios agregados', 'error');
                return;
            }
            distributionConfirmed = true;
            const review = document.getElementById('distribution-review');
            review.innerHTML = '<strong>Distribución lista para registrar</strong>' + validRows.map(row => {
                const regional = multipleDistribution ? row.regional : sharedRegional;
                const recipient = multipleDistribution ? row.usuario : sharedRecipient;
                return `<p class="helper-text">${window.escapeHtml(row.cliente)} · ${window.escapeHtml(window.nombreArticulo(row.idArticulo))} · ${row.cantidad} · ${window.escapeHtml(regional)} · ${window.escapeHtml(recipient)}</p>`;
            }).join('');
            review.style.display = 'block';
            document.getElementById('items-card').style.display = 'block';
            window.renderizarCarrito();
        });

        window.agregarAlCarrito = function(codigo) {
            const catalogItem = catalogoActual.find(item => String(item.idArticulo) === String(codigo));
            const isSalida = window.tipoMovimientoActual() === 'Salida';
            if (!catalogItem || (isSalida && Number(catalogItem.stockActual) <= 0)) {
                window.mostrarAlerta('No se puede agregar un accesorio sin stock disponible', 'error');
                return;
            }
            let existe = carrito.find(item => item.idArticulo === codigo);
            const stockDisponible = Number(catalogItem.stockActual) || 0;
            if (isSalida && existe && existe.cantidad >= stockDisponible) {
                window.mostrarAlerta(`No puedes agregar más de ${stockDisponible} unidades disponibles`, 'error');
                return;
            }
            if(existe) existe.cantidad += 1; else carrito.push({ idArticulo: codigo, cantidad: 1 });
            const row = distributionRows.find(item => item.idArticulo === codigo);
            if (row) row.cantidad += 1;
            else distributionRows.push({ cliente: '', idArticulo: codigo, regional: 'Bogota', usuario: '', cantidad: 1 });
            distributionConfirmed = false;
            document.getElementById('distribution-review').style.display = 'none';
            window.renderizarCarrito();
            window.mostrarAlerta("➕ " + codigo + " añadido", "success");
        }

        window.actualizarCant = function(index, valor) {
            let nuevaCant = parseInt(valor);
            const catalogItem = catalogoActual.find(item => String(item.idArticulo) === String(carrito[index].idArticulo));
            const isSalida = window.tipoMovimientoActual() === 'Salida';
            const maximum = isSalida && catalogItem ? Number(catalogItem.stockActual) || 0 : 9999;
            carrito[index].cantidad = Math.min(maximum, (isNaN(nuevaCant) || nuevaCant <= 0) ? 1 : nuevaCant);
            if (isSalida && maximum === 0) {
                carrito.splice(index, 1);
                window.mostrarAlerta('No se puede agregar un accesorio sin stock disponible', 'error');
                window.renderizarCarrito();
                return;
            }
            const distributionTotal = distributionRows.filter(row => row.idArticulo === carrito[index].idArticulo).reduce((sum, row) => sum + Number(row.cantidad || 0), 0);
            if (distributionRows.length === carrito.length && distributionRows[index] && distributionTotal === Number(carrito[index].cantidad)) distributionRows[index].cantidad = carrito[index].cantidad;
            distributionConfirmed = false;
            window.renderizarCarrito();
        }

        window.eliminarItem = function(index) { carrito.splice(index, 1); distributionRows = distributionRows.filter(row => carrito.some(item => item.idArticulo === row.idArticulo)); distributionConfirmed = false; window.renderizarCarrito(); }

        window.renderizarCarrito = function() {
            const list = document.getElementById('items-list');
            const btnSubmit = document.getElementById('btn-submit');
            if(carrito.length === 0) {
                list.innerHTML = '<li class="empty-cart-state" aria-live="polite">No hay ítems seleccionados</li>';
                btnSubmit.disabled = true; btnSubmit.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> REGISTRAR MOVIMIENTO';
            } else {
                document.getElementById('items-card').style.display = 'block';
                let html = '';
                carrito.forEach((item, idx) => {
                    const catalogItem = catalogoActual.find(entry => String(entry.idArticulo) === String(item.idArticulo));
                    const status = catalogItem ? window.stockStatus(catalogItem) : null;
                    const warningText = status && status.key === 'empty' ? 'Agotado: no hay unidades disponibles.' : 'Stock bajo: las existencias están en el mínimo configurado.';
                    const stockWarning = status && status.key !== 'ok' ? `<span class="stock-warning ${status.key === 'empty' ? 'empty' : ''}" title="${window.escapeHtml(warningText)}" aria-label="${window.escapeHtml(warningText)}">&#9888;</span>` : '';
                    const maxQuantity = window.tipoMovimientoActual() === 'Salida' && catalogItem ? Number(catalogItem.stockActual) || 0 : 9999;
                    html += `<li class="item-row">
                            <div class="item-info">🏷️ ${window.escapeHtml(window.nombreArticulo(item.idArticulo))}</div>
                        ${stockWarning}
                            <input type="number" min="1" max="${maxQuantity}" class="qty-input" value="${Math.min(item.cantidad, maxQuantity)}" onchange="window.actualizarCant(${idx}, this.value)" aria-label="Cantidad de ${window.escapeHtml(item.idArticulo)}">
                            <button type="button" class="btn-del" onclick="window.eliminarItem(${idx})" aria-label="Eliminar ${window.escapeHtml(item.idArticulo)}"><i class="fa-solid fa-trash-can"></i></button>
                    </li>`;
                });
                list.innerHTML = html; btnSubmit.disabled = window.tipoMovimientoActual() === 'Salida' && !distributionConfirmed; btnSubmit.innerHTML = `<i class="fa-solid fa-paper-plane"></i> REGISTRAR MOVIMIENTO`;
            }
            window.renderizarDistribucion();
        }

        document.getElementById('btn-submit').addEventListener('click', () => {
            let tipoMov = window.tipoMovimientoActual();
            let cliente = tipoMov === 'Salida' ? distributionRows[0]?.cliente.trim() || '' : 'Comunicaciones';
            const providerRequired = ['Entrada', 'Devolucion'].includes(tipoMov);
            const provider = providerRequired ? document.getElementById('proveedor').value.trim() : '';
            const reasonRequired = ['Ajuste positivo', 'Ajuste negativo', 'Baja por daño'].includes(tipoMov);
            const reason = reasonRequired ? document.getElementById('motivo').value.trim() : '';
            if ((tipoMov === 'Salida' && !cliente) || (providerRequired && !provider) || (reasonRequired && !reason) || carrito.length === 0) {
                window.mostrarAlerta(providerRequired ? "Indica el proveedor y agrega artículos" : reasonRequired ? "Indica el motivo y agrega artículos" : "Completa la distribución y agrega artículos", "error");
                return;
            }
            let distribution = [];
            if (tipoMov === 'Salida') {
                if (!distributionConfirmed) {
                    window.mostrarAlerta("Guarda la distribución y revisa el resumen antes de registrar", "error");
                    return;
                }
                const multipleDistribution = document.getElementById('movement-multiple-distribution').checked;
                const sharedRegional = document.getElementById('movement-shared-regional').value;
                const sharedRecipient = document.getElementById('movement-shared-recipient').value.trim();
                distribution = distributionRows.map(row => ({
                    cliente: row.cliente.trim(),
                    idArticulo: row.idArticulo,
                    regional: multipleDistribution ? row.regional : sharedRegional,
                    usuario: multipleDistribution ? row.usuario.trim() : sharedRecipient,
                    cantidad: Number(row.cantidad)
                }));
            }
            let btn = document.getElementById('btn-submit');
            if (btn.disabled) return;
            let payload = { action: "registrar_movimiento", tipoMovimiento: tipoMov, cliente, proveedor: provider, motivo: reason, items: carrito, distribution: tipoMov === 'Salida' ? distribution : null };
            const fingerprint = JSON.stringify({
                usuario: sessionStorage.getItem("g4sLoggedUser"),
                payload
            });
            const savedFingerprint = sessionStorage.getItem("g4sPendingMovementFingerprint");
            let idempotencyKey = sessionStorage.getItem("g4sPendingMovementKey");
            if (!idempotencyKey || savedFingerprint !== fingerprint) {
                idempotencyKey = window.crypto && typeof window.crypto.randomUUID === 'function'
                    ? window.crypto.randomUUID()
                    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
                sessionStorage.setItem("g4sPendingMovementFingerprint", fingerprint);
                sessionStorage.setItem("g4sPendingMovementKey", idempotencyKey);
            }
            payload.claveIdempotencia = idempotencyKey;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';
            btn.disabled = true;

            apiRequest(payload)
            .then(res => res.json()).then(res => {
                if(res.status === "success") {
                    window.mostrarAlerta("🎉 Movimiento guardado con éxito", "success");
                    sessionStorage.removeItem("g4sPendingMovementFingerprint");
                    sessionStorage.removeItem("g4sPendingMovementKey");
                    carrito = [];
                    distributionRows = [];
                    distributionConfirmed = false;
                    document.getElementById('distribution-review').style.display = 'none';
                    document.getElementById('items-card').style.display = 'none';
                    document.getElementById('proveedor').value = '';
                    document.getElementById('motivo').value = '';
                    window.renderizarCarrito();
                    window.cargarCatalogo();
                    window.cargarDashboard();
                }
                else {
                    window.mostrarAlerta("❌ " + res.message, "error");
                    btn.innerHTML = 'Reintentar';
                    btn.disabled = false;
                }
            }).catch(e => {
                window.mostrarAlerta("❌ Error de conexión al servidor", "error");
                btn.innerHTML = 'Reintentar';
                btn.disabled = false;
            });
        });

        document.getElementById('btn-crear-acc').addEventListener('click', () => {
            let payload = { action: "crear_accesorio", idArticulo: document.getElementById('new-sku').value, categoria: document.getElementById('new-cat').value, descripcion: document.getElementById('new-desc').value, stockMinimo: document.getElementById('new-min').value, costoUnitario: document.getElementById('new-cost').value };
            if(!payload.idArticulo || !document.getElementById('new-model').value.trim() || !payload.descripcion) { window.mostrarAlerta("Selecciona la categoría, escribe el modelo y completa la descripción", "error"); return; }
            const minimum = Number(payload.stockMinimo);
            if (!Number.isInteger(minimum) || minimum < 1) { window.mostrarAlerta("El stock mínimo debe ser un número entero mayor que cero", "error"); return; }
            let btn = document.getElementById('btn-crear-acc');
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creando...';
            btn.disabled = true;

            apiRequest(payload)
            .then(res => res.json()).then(res => {
                if(res.status === "success") {
                    window.mostrarAlerta("✅ Accesorio creado en Excel", "success");
                    document.getElementById('new-sku').value = "";
                    document.getElementById('new-model').value = "";
                    document.getElementById('new-desc').value = "";
                    document.getElementById('new-cost').value = "0";
                    window.cargarCatalogo();
                }
                else { window.mostrarAlerta("❌ " + res.message, "error"); }
                btn.innerHTML = '<i class="fa-solid fa-save"></i> CREAR ACCESORIO EN EXCEL';
                btn.disabled = false;
            }).catch(e => {
                window.mostrarAlerta("❌ Error de red", "error");
                btn.innerHTML = '<i class="fa-solid fa-save"></i> CREAR ACCESORIO EN EXCEL';
                btn.disabled = false;
            });
        });

        window.agregarLineaSolicitud = function() {
            const firstItem = catalogoActual.find(item => item && item.activo !== false);
            requestDraft.push({ idArticulo: firstItem ? firstItem.idArticulo : '', cliente: '', cantidad: 1 });
            window.renderizarSolicitudBorrador();
        };

        window.renderizarSolicitudBorrador = function() {
            const container = document.getElementById('request-draft-rows');
            requestChoiceInstances.forEach(instance => instance.destroy());
            requestChoiceInstances = [];
            const items = catalogoActual.filter(item => item && item.activo !== false);
            if (!requestDraft.length) {
                container.innerHTML = '<p class="empty-state">Agrega una línea para iniciar.</p>';
                document.getElementById('btn-save-request').disabled = true;
                return;
            }
            const itemOptions = items.map(item => `<option value="${window.escapeHtml(item.idArticulo)}">${window.escapeHtml(item.descripcion || item.idArticulo)}</option>`).join('');
            requestDraft.forEach(line => {
                if (!line.idArticulo && items.length) line.idArticulo = items[0].idArticulo;
            });
            const requestType = document.getElementById('request-type').value;
            const multipleDistribution = requestType === 'Cliente' &&
                document.getElementById('request-multiple-distribution')?.checked;
            if (multipleDistribution) {
                const defaultRegional = document.getElementById('request-regional').value;
                const defaultRecipient = document.getElementById('request-recipient').value.trim();
                requestDraft.forEach(line => {
                    if (!line.regional) line.regional = defaultRegional;
                    if (!line.entregadoA) line.entregadoA = defaultRecipient;
                });
            }
            container.innerHTML = requestDraft.map((line, index) => `<div class="request-draft-row${multipleDistribution ? ' is-multiple' : ''}${requestType === 'Comunicaciones' ? ' is-communications' : ''}">
                <div class="request-field"><label for="request-article-${index}">Artículo</label><select id="request-article-${index}" aria-label="Artículo de la línea ${index + 1}" onchange="window.actualizarLineaSolicitud(${index}, 'idArticulo', this.value)"><option value="">Selecciona artículo</option>${itemOptions}</select></div>
                ${requestType === 'Cliente' ? `<label>Cliente<input type="text" value="${window.escapeHtml(line.cliente)}" placeholder="Cliente" maxlength="150" onchange="window.actualizarLineaSolicitud(${index}, 'cliente', this.value)"></label>` : '<span class="request-communications-label"><span class="request-communications-icon"><i class="fa-solid fa-tower-broadcast" aria-hidden="true"></i></span><strong>Comunicaciones</strong><small>Solicitud interna</small></span>'}
                ${multipleDistribution ? `<label>Regional<select onchange="window.actualizarLineaSolicitud(${index}, 'regional', this.value)">
                    <option value="Bogota">Bogotá</option><option value="Eje Cafetero">Eje Cafetero</option><option value="Noroccidente">Noroccidente</option><option value="Sabana">Sabana</option><option value="Cordoba">Córdoba</option><option value="Costa">Costa</option><option value="Suroccidente">Suroccidente</option><option value="Santanderes">Santanderes</option>
                </select></label><label>Entregado a<input type="text" value="${window.escapeHtml(line.entregadoA || '')}" placeholder="Persona destinataria" maxlength="150" onchange="window.actualizarLineaSolicitud(${index}, 'entregadoA', this.value)"></label>` : ''}
                <label class="request-quantity">Cantidad<input type="number" min="1" max="9999" value="${line.cantidad}" aria-label="Cantidad de la línea ${index + 1}" onchange="window.actualizarLineaSolicitud(${index}, 'cantidad', this.value)"></label>
                <button type="button" class="btn-danger request-remove" aria-label="Eliminar línea ${index + 1}" onclick="window.eliminarLineaSolicitud(${index})"><i class="fa-solid fa-trash"></i></button>
            </div>`).join('');
            requestDraft.forEach((line, index) => {
                const select = container.querySelector(`#request-article-${index}`);
                if (select) select.value = line.idArticulo;
                const row = container.querySelectorAll('.request-draft-row')[index];
                const regionalSelect = row.querySelector('select:not([id^="request-article-"])');
                if (regionalSelect && line.regional) regionalSelect.value = line.regional;
                row.querySelectorAll(`#request-article-${index}`).forEach(selectElement => {
                    const instance = new Choices(selectElement, {
                        searchEnabled: true,
                        searchPlaceholderValue: 'Buscar coincidencias...',
                        itemSelectText: '',
                        shouldSort: false,
                        searchResultLimit: 12
                    });
                    requestChoiceInstances.push(instance);
                });
            });
            document.getElementById('btn-save-request').disabled = !items.length;
        };

        window.actualizarLineaSolicitud = function(index, field, value) {
            if (!requestDraft[index]) return;
            if (field === 'cantidad') {
                const quantity = Math.max(1, Math.min(9999, Number(value) || 1));
                requestDraft[index][field] = quantity;
                const input = document.querySelectorAll('.request-draft-row')[index]?.querySelector('input[type="number"]');
                if (input) input.value = String(quantity);
                return;
            }
            requestDraft[index][field] = value;
        };

        window.eliminarLineaSolicitud = function(index) {
            requestDraft.splice(index, 1);
            window.renderizarSolicitudBorrador();
        };

        window.guardarSolicitud = function() {
            const tipoSolicitud = document.getElementById('request-type').value;
            const distribucionMultiple = tipoSolicitud === 'Cliente' &&
                document.getElementById('request-multiple-distribution').checked;
            const regional = tipoSolicitud === 'Comunicaciones'
                ? 'Comunicaciones'
                : document.getElementById('request-regional').value;
            const entregadoA = tipoSolicitud === 'Comunicaciones'
                ? 'Comunicaciones'
                : document.getElementById('request-recipient').value.trim();
            const items = requestDraft.map(line => ({
                idArticulo: line.idArticulo,
                cliente: tipoSolicitud === 'Comunicaciones' ? 'Comunicaciones' : line.cliente.trim(),
                regional: distribucionMultiple ? String(line.regional || '').trim() : undefined,
                entregadoA: distribucionMultiple ? String(line.entregadoA || '').trim() : undefined,
                cantidad: Number(line.cantidad)
            }));
            const hasMissingDistribution = distribucionMultiple &&
                items.some(line => !line.regional || !line.entregadoA);
            if (!items.length || (!distribucionMultiple && (!regional || !entregadoA)) ||
                hasMissingDistribution ||
                items.some(line => !line.idArticulo || (tipoSolicitud === 'Cliente' && !line.cliente) || !Number.isInteger(line.cantidad) || line.cantidad < 1)) {
                window.mostrarAlerta(distribucionMultiple
                    ? 'Completa artículo, cliente, regional, persona y cantidad en cada línea'
                    : 'Completa artículo, regional, destinatario común, cantidad y cliente en cada línea', 'error');
                return;
            }
            const button = document.getElementById('btn-save-request');
            button.disabled = true;
            apiRequest({ action: 'crear_solicitud', tipoSolicitud, regional, entregadoA, distribucionMultiple, items })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo registrar la solicitud');
                    window.mostrarAlerta(`Solicitud ${result.idSolicitud.slice(0, 8)} registrada`, 'success');
                    requestDraft = [];
                    document.getElementById('request-recipient').value = '';
                    document.getElementById('request-multiple-distribution').checked = false;
                    document.getElementById('request-type').value = 'Cliente';
                    document.getElementById('request-recipient-field').hidden = false;
                    document.getElementById('request-regional-field').hidden = false;
                    document.getElementById('request-communications-flow').hidden = true;
                    document.getElementById('request-form-guidance').textContent =
                        'Todas las líneas comparten una regional y una persona destinataria.';
                    window.renderizarSolicitudBorrador();
                    window.agregarLineaSolicitud();
                    window.cargarSolicitudes();
                    window.cargarDashboard();
                }).catch(error => window.mostrarAlerta(error.message, 'error'))
                .finally(() => { button.disabled = false; });
        };

        async function copiarPlantillaCorreoSolicitud(email) {
            const template = `Asunto: ${email.subject}\n\n${email.body}`;
            try {
                if (!navigator.clipboard?.writeText) throw new Error('Portapapeles no disponible');
                await navigator.clipboard.writeText(template);
                window.mostrarAlerta('Plantilla de correo copiada', 'success');
            } catch {
                if (window.prompt('Copia esta plantilla y pégala en el correo:', template) !== null) {
                    window.mostrarAlerta('Plantilla de correo lista para copiar', 'success');
                }
            }
        }

        window.copiarPlantillaSolicitudRegistrada = async function(safeId) {
            const request = requestsForRendering.find(item => item.idSolicitud.replace(/[^A-Za-z0-9_-]/g, '') === safeId);
            if (!request) return;
            const email = createAccessoryRequestEmail({
                type: 'Cliente',
                shortId: request.idSolicitud.slice(0, 8).toUpperCase(),
                items: request.items
            });
            await copiarPlantillaCorreoSolicitud(email);
        };

        document.getElementById('request-type').addEventListener('change', event => {
            const isClientRequest = event.target.value === 'Cliente';
            document.getElementById('request-recipient-field').hidden = !isClientRequest;
            document.getElementById('request-regional-field').hidden = !isClientRequest;
            document.getElementById('request-distribution-toggle').hidden = !isClientRequest;
            const communicationsFlow = document.getElementById('request-communications-flow');
            communicationsFlow.hidden = isClientRequest;
            document.getElementById('request-form-guidance').textContent = isClientRequest
                ? 'Todas las líneas comparten una regional y una persona destinataria.'
                : 'La solicitud se tramita con proveedor y se cierra al recepcionar el stock.';
            window.renderizarSolicitudBorrador();
        });
        document.getElementById('request-multiple-distribution').addEventListener('change', event => {
            const enabled = event.target.checked;
            document.getElementById('request-regional-field').hidden = enabled;
            document.getElementById('request-recipient-field').hidden = enabled;
            document.getElementById('request-form-guidance').textContent = enabled
                ? 'Cada línea puede tener una regional y una persona destinataria diferente.'
                : 'Todas las líneas comparten una regional y una persona destinataria.';
            window.renderizarSolicitudBorrador();
        });

        window.cargarSolicitudes = function(force = false) {
            const estado = document.getElementById('request-status-filter').value;
            const cacheKey = `solicitudes:${estado}`;
            if (force) {
                loadedSections.delete(cacheKey);
                invalidateApiCache();
            }
            if (loadedSections.has(cacheKey)) return Promise.resolve();
            const list = document.getElementById('requests-list');
            list.innerHTML = '<p class="empty-state">Cargando solicitudes...</p>';
            return apiRequest({ action: 'obtener_solicitudes', estado })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudieron cargar las solicitudes');
                    requestsForRendering = Array.isArray(result.data) ? result.data : [];
                    requestAvailabilityById = Object.create(null);
                    window.renderizarSolicitudes(requestsForRendering);
                    loadedSections.set(cacheKey, Date.now());
                }).catch(error => { list.innerHTML = `<p class="empty-state">${window.escapeHtml(error.message)}</p>`; });
        };

        window.renderizarSolicitudes = function(requests) {
            const list = document.getElementById('requests-list');
            if (!requests.length) {
                list.innerHTML = '<p class="empty-state">No hay solicitudes para este filtro.</p>';
                return;
            }
            list.onclick = event => {
                const toggle = event.target.closest('[data-request-toggle]');
                if (!toggle || !list.contains(toggle)) return;
                const details = document.getElementById(toggle.getAttribute('aria-controls'));
                if (!details) return;
                const expanded = toggle.getAttribute('aria-expanded') === 'true';
                toggle.setAttribute('aria-expanded', String(!expanded));
                details.hidden = expanded;
            };
            list.innerHTML = requests.map(request => {
                const safeId = request.idSolicitud.replace(/[^A-Za-z0-9_-]/g, '');
                const detailsId = `request-details-${safeId}`;
                const shortId = window.escapeHtml(request.idSolicitud.slice(0, 8).toUpperCase());
                const requestStatusClass = request.estado.normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const date = request.fechaRegistro ? new Date(request.fechaRegistro).toLocaleDateString('es-CO') : '';
                const total = request.items.reduce((sum, item) => sum + Number(item.cantidad || 0), 0);
                const deliveredTotal = request.items.reduce((sum, item) => sum + Number(item.cantidadEntregada || 0), 0);
                const pendingTotal = request.items.reduce((sum, item) => sum + Number(item.cantidadPendiente ?? item.cantidad ?? 0), 0);
                const supplierReceivedTotal = request.items.reduce((sum, item) => sum + Number(item.cantidadRecibidaProveedor || 0), 0);
                const supplierPendingTotal = request.items.reduce((sum, item) => sum + Number(item.cantidadPendienteProveedor || 0), 0);
                const supplierClosedTotal = request.items.reduce((sum, item) => sum + Number(item.cantidadFaltanteCerrada || 0), 0);
                const availability = requestAvailabilityById[request.idSolicitud];
                const isClientRequest = request.tipoSolicitud !== 'Comunicaciones';
                const canDispatch = isClientRequest && ['Revisión de disponibilidad', 'Recepción parcial', 'Parcialmente entregada', 'Recibida'].includes(request.estado);
                const canReceiveSupplier = ['Solicitada', 'Recepción parcial', 'Parcialmente entregada'].includes(request.estado) &&
                    supplierPendingTotal > 0;
                const accessoryTotals = Array.isArray(request.resumenAccesorios) ? request.resumenAccesorios : [];
                const clients = [...new Set(request.items.map(item => String(item.cliente || '').trim()).filter(Boolean))];
                const regions = [...new Set(request.items.map(item => String(item.regional || '').trim()).filter(Boolean))];
                const communicationEmail = createAccessoryRequestEmail({
                    type: 'Comunicaciones',
                    shortId,
                    items: request.items
                });
                const communicationCc = [
                    'juan.quiroga@co.g4s.com',
                    'josue.perez@co.g4s.com',
                    'piedrahita.nataly@co.g4s.com',
                    'maria.reyes@co.g4s.com',
                    'luis.espinoza@co.g4s.com'
                ].join(',');
                const communicationMailto = request.tipoSolicitud === 'Comunicaciones'
                    ? `mailto:capmovil@gmail.com?cc=${encodeURIComponent(communicationCc)}&subject=${encodeURIComponent(communicationEmail.subject)}&body=${encodeURIComponent(communicationEmail.body)}`
                    : '';
                const accessorySummary = accessoryTotals.length
                    ? `<section class="request-accessory-summary" aria-label="Totales por accesorio"><strong>Totales por accesorio</strong><div>${accessoryTotals.map(item => `<span><b>${window.escapeHtml(item.nombre)}</b><small>${Number(item.cantidad).toLocaleString('es-CO')} u.</small></span>`).join('')}</div></section>`
                    : '';
                const requestNotes = request.observaciones
                    ? `<p class="request-closure-note"><strong>Observaciones:</strong> ${window.escapeHtml(request.observaciones)}</p>`
                    : '';
                const lines = request.items.map((item, index) => {
                    const delivered = Number(item.cantidadEntregada) || 0;
                    const pending = Number(item.cantidadPendiente ?? Math.max(0, Number(item.cantidad) - delivered));
                    const lineAvailability = availability?.lineas[index];
                    const dispatchLine = canDispatch && availability
                        ? `<label class="request-dispatch-quantity">Despachar (máx. ${Number(lineAvailability?.disponible) || 0})<input type="number" min="0" max="${Number(lineAvailability?.disponible) || 0}" step="1" value="${Number(lineAvailability?.cantidadDespachable) || 0}" data-dispatch-for="${safeId}" data-dispatch-index="${index}" aria-label="Unidades a despachar de ${window.escapeHtml(item.descripcion || item.idArticulo)}"></label>`
                        : '';
                    const progress = isClientRequest
                        ? `<small>Solicitado: ${Number(item.cantidad)} · Entregado: ${delivered} · Pendiente: ${pending}</small>`
                        : '';
                    const supplierProgress = Number(item.cantidadSolicitadaProveedor) > 0
                        ? `<small>Proveedor: ${Number(item.cantidadRecibidaProveedor) || 0}/${Number(item.cantidadSolicitadaProveedor)} recibidas · ${Number(item.cantidadPendienteProveedor) || 0} pendientes${Number(item.cantidadFaltanteCerrada) ? ` · ${Number(item.cantidadFaltanteCerrada)} cerradas sin recibir` : ''}</small>`
                        : '';
                    const supplierReceiptLine = canReceiveSupplier && Number(item.cantidadPendienteProveedor) > 0
                        ? `<label class="request-dispatch-quantity">Recibir (máx. ${Number(item.cantidadPendienteProveedor)})<input type="number" min="0" max="${Number(item.cantidadPendienteProveedor)}" step="1" value="${Number(item.cantidadPendienteProveedor)}" data-receipt-for="${safeId}" data-receipt-index="${index}" aria-label="Unidades recibidas de ${window.escapeHtml(item.descripcion || item.idArticulo)}"></label>`
                        : '';
                    return `<div class="request-item-line"><span><strong>${window.escapeHtml(item.descripcion || item.idArticulo)}</strong><small>${window.escapeHtml(item.idArticulo)} · ${window.escapeHtml(item.cliente)} · ${window.escapeHtml(item.regional)} · ${window.escapeHtml(item.entregadoA)}</small>${progress}${supplierProgress}</span><b>${Number(item.cantidad)} u.</b>${dispatchLine}${supplierReceiptLine}</div>`;
                }).join('');
                let action = '';
                if (request.estado === 'Registrada') {
                    action = request.tipoSolicitud === 'Comunicaciones'
                        ? `<label class="request-provider-field">Proveedor<select data-provider-for="${safeId}" onchange="window.alternarProveedorSolicitud('${safeId}', this.value)"><option value="CAPMOVIL" selected>CAPMOVIL</option><option value="Otro">Otro…</option></select><input type="text" data-provider-other-for="${safeId}" placeholder="Nombre del proveedor" maxlength="150" hidden></label><button type="button" class="btn-primary request-transition" onclick="window.actualizarEstadoSolicitud('${safeId}', 'Solicitada', this)">Solicitar al proveedor</button>`
                        : `<button type="button" class="btn-primary request-transition" onclick="window.actualizarEstadoSolicitud('${safeId}', 'Revisión de disponibilidad', this)">Iniciar revisión de disponibilidad</button>`;
                } else if (request.estado === 'Revisión de disponibilidad') {
                    action = '';
                } else if (request.estado === 'Parcialmente entregada') {
                    action = '';
                } else if (request.estado === 'Solicitada') {
                    action = '';
                } else if (request.estado === 'Recibida') {
                    action = '';
                } else if (request.estado === 'Anulada') {
                    action = '<span class="request-cancelled"><i class="fa-solid fa-ban"></i> Solicitud anulada</span>';
                } else if (request.estado === 'Entregada') {
                    action = `<span class="request-complete"><i class="fa-solid fa-circle-check"></i> Entregada</span>`;
                } else if (request.estado === 'Cerrada') {
                    action = '<span class="request-complete"><i class="fa-solid fa-circle-check"></i> Recepción registrada · solicitud cerrada</span>';
                } else {
                    action = '<span class="request-complete"><i class="fa-solid fa-circle-check"></i> Entregada</span>';
                }
                if (canDispatch) {
                    action = availability
                        ? `<button type="button" class="btn-primary request-transition" onclick="window.despacharSolicitudParcial('${safeId}', this)">Despachar cantidades seleccionadas</button>`
                        : `<button type="button" class="btn-primary request-transition" onclick="window.verificarYDespacharSolicitud('${safeId}', this)">Consultar disponibilidad por artículo</button>`;
                    if (['Revisión de disponibilidad', 'Parcialmente entregada'].includes(request.estado)) {
                        action += `<label class="request-provider-field">Proveedor (faltantes)<select data-provider-for="${safeId}" onchange="window.alternarProveedorSolicitud('${safeId}', this.value)"><option value="CAPMOVIL" selected>CAPMOVIL</option><option value="Otro">Otro…</option></select><input type="text" data-provider-other-for="${safeId}" placeholder="Nombre del proveedor" maxlength="150" hidden></label><button type="button" class="btn-secondary request-transition" onclick="window.actualizarEstadoSolicitud('${safeId}', 'Solicitada', this)">Solicitar unidades pendientes</button>`;
                    }
                }
                if (canReceiveSupplier) {
                    action += `<button type="button" class="btn-primary request-transition" onclick="window.registrarRecepcionParcialSolicitud('${safeId}', this)">Registrar recepción</button>`;
                    action += `<button type="button" class="btn-secondary request-transition" onclick="window.cerrarSaldoProveedorSolicitud('${safeId}', this)">Cerrar saldo no recibido</button>`;
                }
                if (request.estado !== 'Anulada' && canReconcileInventory &&
                    ['Registrada', 'Revisión de disponibilidad', 'Solicitada'].includes(request.estado)) {
                    action += `<button type="button" class="btn-secondary request-transition" onclick="window.actualizarEstadoSolicitud('${safeId}', 'Anulada', this)">Anular solicitud</button>`;
                }
                if (communicationMailto && request.estado !== 'Anulada') {
                    action += `<a class="btn-secondary request-transition" href="${window.escapeHtml(communicationMailto)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-envelope"></i> Redactar correo a Comunicaciones</a>`;
                } else if (isClientRequest && request.estado !== 'Anulada') {
                    action += `<button type="button" class="btn-secondary request-transition" onclick="window.copiarPlantillaSolicitudRegistrada('${safeId}')"><i class="fa-solid fa-copy" aria-hidden="true"></i> Copiar plantilla de correo</button>`;
                }
                return `<article class="request-card">
                    <button type="button" class="request-card-toggle" data-request-toggle aria-expanded="false" aria-controls="${detailsId}">
                        <span class="request-card-toggle-main">
                            <span class="request-card-identity"><strong class="request-reference">SOL-${shortId}</strong><small>${window.escapeHtml(date)} · ${window.escapeHtml(request.registradoPor)}</small></span>
                            <span class="request-status status-${requestStatusClass}">${window.escapeHtml(request.estado)}</span>
                        </span>
                        <span class="request-card-parties">
                            <span><small>${request.tipoSolicitud === 'Comunicaciones' ? 'Solicitud' : 'Cliente'}</small><strong>${window.escapeHtml(request.tipoSolicitud === 'Comunicaciones' ? 'Comunicaciones' : clients.join(', ') || 'Sin cliente')}</strong></span>
                            <span><small>Regional</small><strong>${window.escapeHtml(regions.join(', ') || 'Sin regional')}</strong></span>
                            <i class="fa-solid fa-chevron-down request-card-chevron" aria-hidden="true"></i>
                        </span>
                    </button>
                    <div class="request-card-details" id="${detailsId}" hidden>
                        <div class="request-card-summary"><span>${request.items.length} líneas</span><strong>${total} solicitadas</strong>${isClientRequest ? `<span>${deliveredTotal} entregadas · ${pendingTotal} pendientes</span>` : ''}${supplierReceivedTotal + supplierPendingTotal + supplierClosedTotal ? `<span>Proveedor: ${supplierReceivedTotal} recibidas · ${supplierPendingTotal} por recibir${supplierClosedTotal ? ` · ${supplierClosedTotal} cerradas sin recibir` : ''}</span>` : ''}${request.proveedor ? `<span>Proveedor: ${window.escapeHtml(request.proveedor)}</span>` : ''}</div>
                        ${requestNotes}
                        ${accessorySummary}
                        <div class="request-item-list">${lines}</div>
                        <footer class="request-card-actions">${action}</footer>
                    </div>
                </article>`;
            }).join('');
        };

        window.alternarProveedorSolicitud = function(idSolicitud, provider) {
            const otherField = document.querySelector(`[data-provider-other-for="${idSolicitud}"]`);
            if (otherField) {
                otherField.hidden = provider !== 'Otro';
                if (provider !== 'Otro') otherField.value = '';
                else otherField.focus();
            }
        };

        window.actualizarEstadoSolicitud = async function(idSolicitud, estado, button, availabilityConfirmed = false) {
            let justificacion = '';
            if (estado === 'Anulada') {
                if (!canReconcileInventory) {
                    window.mostrarAlerta('Solo un administrador puede anular solicitudes', 'error');
                    return;
                }
            }
            const confirmation = estado === 'Recibida' || estado === 'Cerrada'
                ? 'La recepción sumará las unidades al inventario. ¿Confirmar?'
                : estado === 'Entregada'
                    ? 'La entrega descontará las unidades del inventario. ¿Confirmar?'
                    : '';
            if (estado === 'Anulada') {
                justificacion = await window.confirmarAccion(
                        'La solicitud se anulará y no podrá avanzar a recepción o entrega.',
                        { titulo: 'Anular solicitud', danger: true, confirmLabel: 'Anular solicitud', requireReason: true }
                );
                if (!justificacion) return;
            } else if (confirmation && !availabilityConfirmed && !(await window.confirmarAccion(
                estado === 'Cerrada'
                    ? 'Al recepcionar, se sumarán las unidades al inventario y la solicitud de Comunicaciones quedará cerrada.'
                    : confirmation,
                {
                titulo: estado === 'Cerrada' || estado === 'Recibida' ? 'Confirmar recepción' : 'Confirmar entrega'
            }))) return;
            let proveedor = '';
            if (estado === 'Solicitada' && document.querySelector(`[data-provider-for="${idSolicitud}"]`)) {
                const field = document.querySelector(`[data-provider-for="${idSolicitud}"]`);
                if (field && field.tagName === 'SELECT') {
                    proveedor = field.value === 'Otro'
                        ? document.querySelector(`[data-provider-other-for="${idSolicitud}"]`)?.value.trim() || ''
                        : field.value.trim();
                } else {
                    proveedor = field ? field.value.trim() : '';
                }
                if (!proveedor) {
                    window.mostrarAlerta('Indica el proveedor para avanzar la solicitud', 'error');
                    return;
                }
            }
            button.disabled = true;
            try {
                const response = await apiRequest({ action: 'actualizar_estado_solicitud', idSolicitud, estado, proveedor, justificacion });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo actualizar la solicitud');
                window.mostrarAlerta(`Solicitud actualizada: ${result.estado}`, 'success');
                window.cargarSolicitudes();
                window.cargarDashboard();
                if (estado === 'Recibida' || estado === 'Entregada' || estado === 'Cerrada') window.cargarCatalogo();
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
            } finally {
                button.disabled = false;
            }
        };

        window.registrarRecepcionParcialSolicitud = async function(idSolicitud, button) {
            const request = requestsForRendering.find(item => item.idSolicitud === idSolicitud);
            if (!request) {
                window.mostrarAlerta('No se encontró la solicitud en pantalla. Actualiza el seguimiento e inténtalo de nuevo.', 'error');
                return;
            }
            const inputs = [...document.querySelectorAll(`[data-receipt-for="${idSolicitud}"]`)];
            const items = inputs.map(input => ({
                indice: Number(input.dataset.receiptIndex),
                cantidad: Number(input.value)
            }));
            if (!items.some(item => Number.isInteger(item.cantidad) && item.cantidad > 0)) {
                window.mostrarAlerta('Indica al menos una unidad recibida', 'error');
                return;
            }
            const receivedSummary = items.filter(item => item.cantidad > 0).map(item => {
                const accessory = request.items[item.indice];
                return `${accessory?.descripcion || accessory?.idArticulo || 'Artículo'}: ${item.cantidad} u.`;
            });
            if (!(await window.confirmarAccion(
                `Solo se sumarán al inventario las unidades recibidas:\n${receivedSummary.join('\n')}`,
                { titulo: 'Confirmar recepción parcial', confirmLabel: 'Registrar recepción' }
            ))) return;
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'registrar_recepcion_parcial_solicitud',
                    idSolicitud,
                    items,
                    cantidadesRecibidasEsperadas: request.items.map(item => Number(item.cantidadRecibidaProveedor) || 0)
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo registrar la recepción');
                window.mostrarAlerta(`${Number(result.unidadesRecibidas) || 0} unidades recibidas. Estado: ${result.estado}.`, 'success');
                window.cargarSolicitudes();
                window.cargarCatalogo();
                window.cargarDashboard();
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
                window.cargarSolicitudes();
            } finally {
                button.disabled = false;
            }
        };

        window.cerrarSaldoProveedorSolicitud = async function(idSolicitud, button) {
            const justification = await window.confirmarAccion(
                'El saldo pendiente de proveedor se marcará como no recibido y ya no podrá recepcionarse.',
                { titulo: 'Cerrar saldo no recibido', confirmLabel: 'Cerrar saldo', danger: true, requireReason: true }
            );
            if (!justification) return;
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'cerrar_saldo_proveedor_solicitud',
                    idSolicitud,
                    justificacion: justification
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo cerrar el saldo');
                window.mostrarAlerta('El saldo no recibido quedó cerrado con su justificación.', 'success');
                window.cargarSolicitudes();
                window.cargarDashboard();
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
            } finally {
                button.disabled = false;
            }
        };

        window.despacharSolicitudParcial = async function(idSolicitud, button) {
            const inputs = [...document.querySelectorAll(`[data-dispatch-for="${idSolicitud}"]`)];
            const items = inputs.map(input => ({
                indice: Number(input.dataset.dispatchIndex),
                cantidad: Number(input.value)
            }));
            if (!items.some(item => Number.isInteger(item.cantidad) && item.cantidad > 0)) {
                window.mostrarAlerta('Selecciona al menos una unidad disponible para despachar', 'error');
                return;
            }
            const request = requestsForRendering.find(item => item.idSolicitud === idSolicitud);
            if (!request) {
                window.mostrarAlerta('No se encontró la solicitud en pantalla. Actualiza el seguimiento e inténtalo de nuevo.', 'error');
                return;
            }
            const dispatchSummary = items.filter(item => item.cantidad > 0).map(item => {
                const accessory = request.items[item.indice];
                return `${accessory?.descripcion || accessory?.idArticulo || 'Artículo'}: ${item.cantidad} u.`;
            });
            if (!(await window.confirmarAccion(
                `Se descontarán del inventario estas cantidades:\n${dispatchSummary.join('\n')}`,
                { titulo: 'Confirmar despacho', confirmLabel: 'Despachar y descontar stock' }
            ))) return;
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'despachar_solicitud_parcial',
                    idSolicitud,
                    items,
                    cantidadesEntregadasEsperadas: request.items.map(item => Number(item.cantidadEntregada) || 0)
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo despachar la solicitud');
                window.mostrarAlerta(result.estado === 'Entregada'
                    ? 'Solicitud completada y stock descontado'
                    : 'Despacho parcial registrado; las unidades pendientes siguen abiertas', 'success');
                window.cargarSolicitudes();
                window.cargarCatalogo();
                window.cargarDashboard();
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
                window.cargarSolicitudes();
            } finally {
                button.disabled = false;
            }
        };

        window.verificarYDespacharSolicitud = async function(idSolicitud, button) {
            button.disabled = true;
            try {
                const response = await apiRequest({ action: 'revisar_disponibilidad_solicitud', idSolicitud });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo verificar la disponibilidad');
                const lineas = Array.isArray(result.lineas) ? result.lineas : [];
                requestAvailabilityById[idSolicitud] = {
                    lineas: lineas.map(line => ({
                        ...line,
                        cantidadDespachable: Number(line.disponible) || 0
                    }))
                };
                window.renderizarSolicitudes(requestsForRendering);
                if (!result.disponible) {
                    window.mostrarAlerta('Se muestra el stock disponible por artículo. Puedes despachar una parte o solicitar al proveedor las cantidades pendientes.', 'info');
                }
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
            } finally {
                button.disabled = false;
            }
        };

        window.renderizarGraficoUnidades = function() {
            const container = document.getElementById('dashboard-movement-chart');
            if (!container || !dashboardChartData) return;
            renderDashboardChart('renderMovementChart', container, {
                rows: dashboardChartData,
                months: dashboardChartMonths,
                visibleSeries: dashboardVisibleSeries
            });
        };

        window.seleccionarEstadoDashboard = function(state) {
            const states = dashboardRequestStates;
            if (!states || !Object.prototype.hasOwnProperty.call(states, state)) return;
            dashboardSelectedRequestState = state;
            const label = {
                Registrada: 'Registradas',
                'Revisión de disponibilidad': 'En revisión de disponibilidad',
                'Recepción parcial': 'En recepción parcial',
                Solicitada: 'Solicitadas',
                Recibida: 'Recibidas',
                Entregada: 'Entregadas',
                Cerrada: 'Cerradas',
                Anulada: 'Anuladas'
            }[state];
            document.getElementById('dashboard-request-detail').textContent =
                `${label}: ${Number(states[state] || 0).toLocaleString('es-CO')} solicitudes`;
            document.querySelectorAll('[data-request-state]').forEach(button => {
                button.setAttribute('aria-pressed', String(button.dataset.requestState === state));
                button.classList.toggle('is-selected', button.dataset.requestState === state);
            });
            document.querySelectorAll('[data-request-state-segment]').forEach(segment => {
                segment.classList.toggle('is-selected', segment.dataset.requestStateSegment === state);
            });
            window.renderizarGraficoSolicitudes(states);
        };

        window.renderizarGraficoSolicitudes = function(states) {
            const chart = document.getElementById('dashboard-request-chart');
            const legend = document.getElementById('dashboard-request-states');
            if (!chart || !legend) return;
            renderDashboardChart('renderRequestDonut', chart, {
                states,
                selectedState: dashboardSelectedRequestState,
                onSelect: window.seleccionarEstadoDashboard
            });
            renderDashboardChart('renderRequestLegend', legend, {
                states,
                selectedState: dashboardSelectedRequestState,
                onSelect: window.seleccionarEstadoDashboard
            });
        };

        window.seleccionarRegionalDashboard = function(index) {
            const item = dashboardRegionalData[index];
            if (!item) return;
            dashboardSelectedRegional = item.regional;
            document.getElementById('dashboard-regional-detail').textContent =
                `${item.regional}: ${Number(item.unidades || 0).toLocaleString('es-CO')} unidades entregadas`;
            window.renderizarGraficoRegional(dashboardRegionalData);
        };

        window.renderizarGraficoRegional = function(regionalData) {
            const container = document.getElementById('dashboard-regional-chart');
            if (!container) return;
            dashboardRegionalData = Array.isArray(regionalData)
                ? regionalData.filter(item => item && item.regional)
                : [];
            if (!dashboardRegionalData.length) {
                renderDashboardChart('renderRegionalChart', container, {
                    rows: dashboardRegionalData,
                    selectedRegional: dashboardSelectedRegional,
                    onSelect: window.seleccionarRegionalDashboard
                });
                document.getElementById('dashboard-regional-detail').textContent =
                    'No hay unidades entregadas por regional para mostrar.';
                return;
            }
            if (dashboardSelectedRegional && !dashboardRegionalData.some(item => item.regional === dashboardSelectedRegional)) {
                dashboardSelectedRegional = '';
            }
            renderDashboardChart('renderRegionalChart', container, {
                rows: dashboardRegionalData,
                selectedRegional: dashboardSelectedRegional,
                onSelect: window.seleccionarRegionalDashboard
            });
            const selectedIndex = dashboardRegionalData.findIndex(item => item.regional === dashboardSelectedRegional);
            if (selectedIndex >= 0) {
                const item = dashboardRegionalData[selectedIndex];
                document.getElementById('dashboard-regional-detail').textContent =
                    `${item.regional}: ${Number(item.unidades || 0).toLocaleString('es-CO')} unidades entregadas`;
            } else document.getElementById('dashboard-regional-detail').textContent =
                'Selecciona una regional para ver el detalle.';
        };

        window.seleccionarAccesorioDashboard = function(index) {
            const item = dashboardAccessoryData[index];
            if (!item) return;
            dashboardSelectedAccessory = item.idArticulo;
            const periodLabels = {
                dias7: 'Últimos 7 días',
                dias30: 'Últimos 30 días',
                dias90: 'Últimos 90 días',
                historico: 'Histórico'
            };
            document.getElementById('dashboard-accessories-detail').textContent =
                `${item.accesorio} · ${periodLabels[dashboardAccessoryPeriod]}: ${Number(item.unidades || 0).toLocaleString('es-CO')} unidades entregadas`;
            window.renderizarGraficoAccesorios();
        };

                window.seleccionarPeriodoAccesorios = function(period) {
                    if (!['dias7', 'dias30', 'dias90', 'historico'].includes(period)) return;
                    dashboardAccessoryPeriod = period;
                    document.querySelectorAll('[data-accessory-period]').forEach(button => {
                        const active = button.dataset.accessoryPeriod === period;
                        button.classList.toggle('is-active', active);
                        button.setAttribute('aria-pressed', String(active));
                    });
                    window.renderizarGraficoAccesorios();
                };

                window.renderizarGraficoAccesorios = function(periodData, historicalData) {
                    if (periodData) {
                        dashboardAccessoryPeriods = Object.assign({}, periodData);
                        if (Array.isArray(historicalData)) dashboardAccessoryPeriods.historico = historicalData;
                    }
            const container = document.getElementById('dashboard-accessories-chart');
            if (!container) return;
                    const selectedPeriodData = dashboardAccessoryPeriods[dashboardAccessoryPeriod];
                    dashboardAccessoryData = Array.isArray(selectedPeriodData)
                        ? selectedPeriodData.filter(item => item && item.idArticulo && item.accesorio)
                    .slice()
                    .sort((first, second) => Number(second.unidades) - Number(first.unidades) || first.accesorio.localeCompare(second.accesorio))
                    .slice(0, 8)
                : [];
            if (!dashboardAccessoryData.length) {
                renderDashboardChart('renderAccessoriesChart', container, {
                    rows: dashboardAccessoryData,
                    selectedAccessory: dashboardSelectedAccessory,
                    onSelect: window.seleccionarAccesorioDashboard
                });
                document.getElementById('dashboard-accessories-detail').textContent =
                            'No hay accesorios entregados para mostrar en este periodo.';
                return;
            }
            if (!dashboardAccessoryData.some(item => item.idArticulo === dashboardSelectedAccessory)) {
                dashboardSelectedAccessory = '';
            }
            renderDashboardChart('renderAccessoriesChart', container, {
                rows: dashboardAccessoryData,
                selectedAccessory: dashboardSelectedAccessory,
                onSelect: window.seleccionarAccesorioDashboard
            });
            const selectedIndex = dashboardAccessoryData.findIndex(item => item.idArticulo === dashboardSelectedAccessory);
            if (selectedIndex >= 0) {
                const item = dashboardAccessoryData[selectedIndex];
                const periodLabels = {
                    dias7: 'Últimos 7 días',
                    dias30: 'Últimos 30 días',
                    dias90: 'Últimos 90 días',
                    historico: 'Histórico'
                };
                document.getElementById('dashboard-accessories-detail').textContent =
                    `${item.accesorio} · ${periodLabels[dashboardAccessoryPeriod]}: ${Number(item.unidades || 0).toLocaleString('es-CO')} unidades entregadas`;
            } else document.getElementById('dashboard-accessories-detail').textContent =
                'Selecciona un accesorio para ver las unidades entregadas.';
        };

        window.cargarDashboard = function(force = false) {
            if (dashboardRequest) return dashboardRequest;
            if (force) invalidateApiCache();
            if (!force && dashboardLoadedAt) return Promise.resolve();
            const feedback = document.getElementById('dashboard-feedback');
            feedback.hidden = true;
            feedback.textContent = '';
            dashboardRequest = apiRequest({
                action: 'obtener_dashboard',
                incluirMetricasCelulares: false
            })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudieron cargar los indicadores');
                    const data = result.data || {};
                    document.getElementById('kpi-unidades').textContent = Number(data.unidades || 0).toLocaleString('es-CO');
                    document.getElementById('kpi-articulos').textContent = Number(data.articulos || 0).toLocaleString('es-CO');
                    document.getElementById('kpi-stock-bajo').textContent = Number(data.stockBajo || 0).toLocaleString('es-CO');
                    document.getElementById('kpi-agotados').textContent = Number(data.agotados || 0).toLocaleString('es-CO');
                    document.getElementById('kpi-solicitudes').textContent = Number(data.solicitudesPendientes || 0).toLocaleString('es-CO');
                    document.getElementById('kpi-movimientos').textContent = Number(data.movimientosMes || 0).toLocaleString('es-CO');
                    const averageHours = data.tiempoPromedioEntregaHoras;
                    const averageDelivery = averageHours == null
                        ? 'Sin datos'
                        : averageHours >= 24 ? `${(averageHours / 24).toFixed(1)} días` : `${averageHours.toLocaleString('es-CO', { maximumFractionDigits: 1 })} h`;
                    document.getElementById('kpi-entrega-promedio').textContent = averageDelivery;
                    document.getElementById('kpi-entregadas-mes').textContent = Number(data.solicitudesEntregadasMes || 0).toLocaleString('es-CO');
                    const states = data.solicitudesPorEstado || {};
                    dashboardChartData = Array.isArray(data.unidadesPorMes) ? data.unidadesPorMes : [];
                    dashboardRequestStates = states;
                    window.renderizarGraficoUnidades();
                    window.renderizarGraficoSolicitudes(states);
                    window.renderizarGraficoRegional(data.entregasPorRegional);
                    window.renderizarGraficoAccesorios(data.accesoriosMasEntregadosPorPeriodo, data.accesoriosMasEntregados);
                    dashboardLoadedAt = Date.now();
                    feedback.hidden = true;
                }).catch(error => {
                    console.error('Dashboard no disponible:', error);
                    feedback.textContent = `No se pudieron cargar los indicadores: ${error.message}. Verifica que Apps Script tenga desplegada la acción obtener_dashboard.`;
                    feedback.hidden = false;
                    feedback.classList.add('is-error');
                }).finally(() => {
                    dashboardRequest = null;
                });
            return dashboardRequest;
        };

        const formatCapDate = value => value ? new Date(value).toLocaleDateString('es-CO') : '—';

        const getCapCycleBaseFilterRows = () => {
            const query = document.getElementById('cap-cycle-search').value.trim().toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return capCycleRows.filter(cycle => {
                const searchable = [
                    cycle.modelo, cycle.imei, formatCapDate(cycle.fechaEnvio),
                    formatCapDate(cycle.fechaRetorno), cycle.motivo, cycle.dias
                ].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                return !query || searchable.includes(query);
            });
        };

        const capCycleMatchesColumn = (row, column) => {
            const selected = capCycleFilters[column.key];
            return !selected.length || selected.includes(column.value(row));
        };

        const getCapCycleFilterOptions = columnKey => {
            const column = capCycleFilterColumns.find(item => item.key === columnKey);
            const otherColumns = capCycleFilterColumns.filter(item => item.key !== columnKey);
            const options = new Set();
            getCapCycleBaseFilterRows().forEach(row => {
                if (otherColumns.every(item => capCycleMatchesColumn(row, item))) options.add(column.value(row));
            });
            return [...options].sort((first, second) =>
                first.localeCompare(second, 'es', { numeric: true, sensitivity: 'base' })
            );
        };

        const pruneCapCycleFilters = startAtIndex => {
            capCycleFilterColumns.slice(startAtIndex).forEach(column => {
                const allowedValues = new Set(getCapCycleFilterOptions(column.key));
                capCycleFilters[column.key] = capCycleFilters[column.key].filter(value => allowedValues.has(value));
            });
        };

        const renderCapCycleFilterPopover = () => {
            if (!activeCapCycleFilter) return;
            const column = capCycleFilterColumns.find(item => item.key === activeCapCycleFilter);
            const options = getCapCycleFilterOptions(column.key);
            const selectedValues = capCycleFilters[column.key];
            const container = document.getElementById('cap-cycle-filter-options');
            document.getElementById('cap-cycle-filter-title').textContent = `Filtrar por ${column.label}`;
            document.getElementById('cap-cycle-filter-count').textContent =
                selectedValues.length ? `${selectedValues.length} seleccionada${selectedValues.length === 1 ? '' : 's'}` : `${options.length} opciones`;
            document.getElementById('cap-cycle-filter-select-all').disabled =
                !options.length || options.every(value => selectedValues.includes(value));
            container.innerHTML = options.length
                ? options.map((value, index) => {
                    const id = `cap-cycle-filter-${column.key}-${index}`;
                    const checked = selectedValues.includes(value);
                    return `<label class="history-filter-option" for="${id}">
                        <input id="${id}" type="checkbox" value="${window.escapeHtml(value)}" ${checked ? 'checked' : ''}>
                        <span>${window.escapeHtml(value)}</span>
                    </label>`;
                }).join('')
                : '<p class="history-filter-empty">No hay opciones disponibles para esta columna.</p>';
        };

        const positionCapCycleFilterPopover = () => {
            const popover = document.getElementById('cap-cycle-filter-popover');
            if (!activeCapCycleFilterTrigger || popover.hidden) return;
            const anchor = activeCapCycleFilterTrigger.getBoundingClientRect();
            const margin = 12;
            const width = Math.min(340, window.innerWidth - margin * 2);
            popover.style.width = `${width}px`;
            popover.style.left = `${Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin))}px`;
            popover.style.top = `${Math.min(anchor.bottom + 8, window.innerHeight - popover.offsetHeight - margin)}px`;
            if (popover.getBoundingClientRect().top < margin) popover.style.top = `${margin}px`;
        };

        const updateCapCycleFilterIndicators = () => {
            let activeColumns = 0;
            let activeSelections = 0;
            capCycleFilterColumns.forEach(column => {
                const count = capCycleFilters[column.key].length;
                if (count) activeColumns++;
                activeSelections += count;
                const trigger = document.querySelector(`[data-cap-cycle-filter-trigger="${column.key}"]`);
                trigger.classList.toggle('is-active', count > 0);
                trigger.setAttribute('aria-label', count
                    ? `Filtrar por ${column.label}; ${count} seleccionada${count === 1 ? '' : 's'}`
                    : `Filtrar por ${column.label}`);
                trigger.dataset.selectedCount = count ? String(count) : '';
            });
            document.getElementById('cap-cycle-clear-filters').hidden = activeSelections === 0;
            document.getElementById('cap-cycle-filter-summary').textContent = activeSelections
                ? `${activeColumns} columna${activeColumns === 1 ? '' : 's'} · ${activeSelections} opción${activeSelections === 1 ? '' : 'es'} seleccionada${activeSelections === 1 ? '' : 's'}`
                : 'Filtra seleccionando una o varias opciones por columna';
        };

        window.renderizarPaginaCapMovil = function() {
            const body = document.getElementById('cap-pending-body');
            if (!body) return;
            const totalPages = Math.max(1, Math.ceil(capPendingRows.length / CAP_PENDING_PAGE_SIZE));
            capPendingPage = Math.min(Math.max(1, capPendingPage), totalPages);
            const start = (capPendingPage - 1) * CAP_PENDING_PAGE_SIZE;
            const pageRows = capPendingRows.slice(start, start + CAP_PENDING_PAGE_SIZE);
            body.innerHTML = pageRows.length
                ? pageRows.map(item => {
                    const overdue = item.superaPlazoRetorno || Number(item.diasEspera) > 20;
                    return `<tr${overdue ? ' class="is-overdue"' : ''}>
                        <td data-label="Modelo"><strong>${window.escapeHtml(item.modelo || '')}</strong></td>
                        <td data-label="IMEI">${window.escapeHtml(item.imei || '')}</td>
                        <td data-label="Ubicación SAM">${window.escapeHtml(item.ubicacionSam || '')}</td>
                        <td data-label="Enviado">${formatCapDate(item.fechaEnvio)}</td>
                        <td data-label="Esperando"><span class="cap-days${overdue ? ' is-overdue' : ''}">${item.diasEspera == null ? '—' : `${Number(item.diasEspera).toLocaleString('es-CO')} días`}</span></td>
                    </tr>`;
                }).join('')
                : '<tr><td colspan="5">No hay equipos pendientes de retorno.</td></tr>';
            document.getElementById('cap-pagination-summary').textContent = capPendingRows.length
                ? `Mostrando ${start + 1}–${Math.min(start + pageRows.length, capPendingRows.length)} de ${capPendingRows.length} equipos`
                : 'No hay equipos pendientes';
            document.getElementById('cap-pagination-pages').textContent = `Página ${capPendingPage} de ${totalPages}`;
            document.getElementById('cap-pagination-prev').disabled = capPendingPage === 1;
            document.getElementById('cap-pagination-next').disabled = capPendingPage === totalPages;
        };

        window.renderizarCiclosCapMovil = function() {
            const body = document.getElementById('cap-cycle-history-body');
            if (!body) return;
            const rows = getCapCycleBaseFilterRows().filter(row =>
                capCycleFilterColumns.every(column => capCycleMatchesColumn(row, column))
            );
            updateCapCycleFilterIndicators();
            const totalPages = Math.max(1, Math.ceil(rows.length / CAP_CYCLE_PAGE_SIZE));
            capCyclePage = Math.min(Math.max(1, capCyclePage), totalPages);
            const start = (capCyclePage - 1) * CAP_CYCLE_PAGE_SIZE;
            const pageRows = rows.slice(start, start + CAP_CYCLE_PAGE_SIZE);
            body.innerHTML = pageRows.length
                ? pageRows.map(cycle => `<tr>
                    <td data-label="Modelo">${window.escapeHtml(cycle.modelo || '')}</td>
                    <td data-label="IMEI">${window.escapeHtml(cycle.imei || '')}</td>
                    <td data-label="Enviado">${formatCapDate(cycle.fechaEnvio)}</td>
                    <td data-label="Retorno">${formatCapDate(cycle.fechaRetorno)}</td>
                    <td data-label="Motivo de salida">${window.escapeHtml(cycle.motivo || 'No registrado')}</td>
                    <td data-label="Días">${Number(cycle.dias).toLocaleString('es-CO', { maximumFractionDigits: 1 })}</td>
                </tr>`).join('')
                : `<tr><td colspan="6">${document.getElementById('cap-cycle-search').value.trim() || capCycleFilterColumns.some(column => capCycleFilters[column.key].length) ? 'No hay retornos que coincidan con los filtros.' : 'Aún no hay retornos medidos.'}</td></tr>`;
            document.getElementById('cap-cycle-pagination-summary').textContent = rows.length
                ? `Mostrando ${start + 1}–${Math.min(start + pageRows.length, rows.length)} de ${rows.length} retornos`
                : 'No hay retornos que coincidan';
            document.getElementById('cap-cycle-pagination-pages').textContent = `Página ${capCyclePage} de ${totalPages}`;
            document.getElementById('cap-cycle-pagination-prev').disabled = capCyclePage === 1;
            document.getElementById('cap-cycle-pagination-next').disabled = capCyclePage === totalPages;
        };

        window.cargarCapMovil = function(force = false) {
            const pendingBody = document.getElementById('cap-pending-body');
            if (!pendingBody) return;
            if (force) {
                loadedSections.delete('capmovil');
                invalidateApiCache();
            }
            if (loadedSections.has('capmovil')) return;
            pendingBody.innerHTML = '<tr><td colspan="5">Cargando...</td></tr>';
            apiRequest({ action: 'obtener_capmovil' })
                .then(response => response.json())
                .then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo cargar CAPMOVIL');
                    const data = result.data || {};
                    loadedSections.set('capmovil', Date.now());
                    document.getElementById('cap-kpi-pending').textContent = Number(data.equiposEnCAP || 0).toLocaleString('es-CO');
                    document.getElementById('cap-kpi-returned').textContent = Number(data.equiposRetornados || 0).toLocaleString('es-CO');
                    document.getElementById('cap-kpi-average').textContent = data.retornoPromedioDias == null ? 'Sin datos' : `${Number(data.retornoPromedioDias).toLocaleString('es-CO', { maximumFractionDigits: 1 })} días`;
                    document.getElementById('cap-kpi-overdue').textContent = Number(data.pendientesFueraDePlazo || 0).toLocaleString('es-CO');
                    capPendingRows = Array.isArray(data.pendientes) ? data.pendientes : [];
                    capPendingPage = 1;
                    window.renderizarPaginaCapMovil();
                    const cycles = Array.isArray(data.ciclos) ? data.ciclos : [];
                    capCycleRows = cycles;
                    capCyclePage = 1;
                    window.renderizarCiclosCapMovil();
                    const requests = Array.isArray(data.solicitudes) ? data.solicitudes : [];
                    const lots = Array.isArray(data.lotesSalidaCAP) ? data.lotesSalidaCAP : [];
                    const repairLots = Array.isArray(data.lotesSalidaReparacion) ? data.lotesSalidaReparacion : [];
                    capDispositionLotsForExport = lots;
                    capRepairLotsForExport = repairLots;
                    document.getElementById('cap-repair-lots-body').innerHTML = repairLots.length
                        ? repairLots.map(lot => `<tr>
                            <td data-label="Lote"><strong>${window.escapeHtml(lot.idLote)}</strong></td>
                            <td data-label="Entrega">${formatCapDate(lot.fechaEntrega)}</td>
                            <td data-label="Equipos">${Number(lot.equipos.length).toLocaleString('es-CO')}</td>
                            <td data-label="Responsables">${window.escapeHtml(lot.responsableEntrega)} → ${window.escapeHtml(lot.responsableRecibe)}</td>
                            <td data-label="Evidencia"><button type="button" class="btn-secondary" data-download-cap-lot="reparacion" data-lot-id="${window.escapeHtml(lot.idLote)}"><i class="fa-solid fa-file-excel"></i> Excel enviado</button>${lot.evidencia ? ` <a href="${window.escapeHtml(lot.evidencia)}" target="_blank" rel="noopener">Abrir evidencia</a>` : ''}</td>
                        </tr>`).join('')
                        : '<tr><td colspan="5">Aún no hay lotes de salida a reparación.</td></tr>';
                    document.getElementById('cap-lots-body').innerHTML = lots.length
                        ? lots.map(lot => `<tr>
                            <td data-label="Lote"><strong>${window.escapeHtml(lot.idLote)}</strong></td>
                            <td data-label="Entrega">${formatCapDate(lot.fechaEntrega)}</td>
                            <td data-label="Equipos">${Number(lot.equipos.length).toLocaleString('es-CO')}</td>
                            <td data-label="Responsables">${window.escapeHtml(lot.responsableEntrega)} → ${window.escapeHtml(lot.responsableRecibe)}</td>
                            <td data-label="Evidencia"><button type="button" class="btn-secondary" data-download-cap-lot="disposicion_final" data-lot-id="${window.escapeHtml(lot.idLote)}"><i class="fa-solid fa-file-excel"></i> Excel enviado</button>${lot.evidencia ? ` <a href="${window.escapeHtml(lot.evidencia)}" target="_blank" rel="noopener">Abrir evidencia</a>` : ''}</td>
                        </tr>`).join('')
                        : '<tr><td colspan="5">Aún no hay lotes vendidos a CAP.</td></tr>';
                    document.getElementById('cap-request-summary').textContent =
                        `${Number(data.solicitudesTotal || 0).toLocaleString('es-CO')} solicitudes · ${Number(data.unidadesSolicitadas || 0).toLocaleString('es-CO')} unidades`;
                    document.getElementById('cap-requests-body').innerHTML = requests.length
                        ? requests.map(request => `<tr>
                            <td data-label="Referencia"><strong class="request-reference">SOL-${window.escapeHtml(String(request.idSolicitud || '').slice(0, 8).toUpperCase())}</strong></td>
                            <td data-label="Estado"><span class="cap-status">${window.escapeHtml(request.estado)}</span></td>
                            <td data-label="Registrada">${formatCapDate(request.fechaRegistro)}</td>
                            <td data-label="Unidades">${Number(request.unidades || 0).toLocaleString('es-CO')}</td>
                            <td data-label="Artículos">${request.items.map(item => `${window.escapeHtml(item.descripcion)} (${Number(item.cantidad || 0)})`).join(', ')}</td>
                        </tr>`).join('')
                        : '<tr><td colspan="5">No hay solicitudes asociadas a CAPMOVIL.</td></tr>';
                    const chart = document.getElementById('cap-cycle-chart');
                    const chartRows = cycles.slice(0, 10).reverse();
                    const maxDays = Math.max(1, ...chartRows.map(item => Number(item.dias) || 0));
                    chart.innerHTML = chartRows.length
                        ? chartRows.map(item => `<div class="regional-chart-row"><span>${window.escapeHtml(item.modelo || item.id)}</span><div class="regional-chart-track"><i style="width:${Math.max(4, (Number(item.dias) || 0) / maxDays * 100)}%"></i></div><b>${Number(item.dias).toLocaleString('es-CO', { maximumFractionDigits: 1 })} d</b></div>`).join('')
                        : '<p class="empty-state">No hay ciclos cerrados para graficar.</p>';
                })
                .catch(error => {
                    pendingBody.innerHTML = `<tr><td colspan="5">${window.escapeHtml(error.message)}</td></tr>`;
                });
        };

        function normalizeCapHistoryHeader(value) {
            return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        }

        function capHistoryDateValue(value) {
            if (value == null || value === '') return '';
            if (value instanceof Date && Number.isFinite(value.getTime())) {
                return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
            }
            if (typeof value === 'number') {
                const parts = XLSX.SSF.parse_date_code(value);
                if (!parts) return '';
                return `${parts.y}-${String(parts.m).padStart(2, '0')}-${String(parts.d).padStart(2, '0')}`;
            }
            const text = String(value).trim();
            const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (isoDate) return `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`;
            const parsed = new Date(text);
            if (!Number.isFinite(parsed.getTime())) return '';
            return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
        }

        async function prepareCapHistoryImport(file) {
            XLSX ||= (await import('xlsx')).default;
            const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
            const sheet = workbook.Sheets['Matriz CAP'];
            if (!sheet) throw new Error('El archivo no contiene la hoja «Matriz CAP».');
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
            const headerIndex = rows.findIndex((row, index) => index < 20 &&
                row.some(value => normalizeCapHistoryHeader(value) === 'imei con novedad'));
            if (headerIndex < 0) throw new Error('No encontré la columna «IMEI con novedad».');
            const headers = rows[headerIndex].map(normalizeCapHistoryHeader);
            const columns = {
                imei: headers.findIndex(value => value === 'imei con novedad'),
                modelo: headers.findIndex(value => value === 'modelo equipo'),
                fechaEnvio: headers.findIndex(value => value === 'fecha envio al cap'),
                fechaRetorno: headers.findIndex(value => value === 'fecha retorno a g4s')
            };
            if (Object.values(columns).some(index => index < 0)) {
                throw new Error('Faltan columnas requeridas: IMEI, modelo, fecha de envío o fecha de retorno.');
            }
            const dataRows = rows.slice(headerIndex + 1).filter(row => row.some(value => value !== '' && value != null));
            const parsedRecords = dataRows.map(row => ({
                imei: String(row[columns.imei] ?? '').replace(/\D/g, ''),
                modelo: String(row[columns.modelo] ?? '').trim().slice(0, 100),
                fechaEnvio: capHistoryDateValue(row[columns.fechaEnvio]),
                fechaRetorno: capHistoryDateValue(row[columns.fechaRetorno])
            })).filter(record => record.imei);
            const missingImeiRows = dataRows.length - parsedRecords.length;
            const invalidImeiRows = parsedRecords.filter(record => !/^\d{15}$/.test(record.imei)).length;
            const records = parsedRecords.filter(record => /^\d{15}$/.test(record.imei));
            if (!records.length) throw new Error('No encontré filas con un IMEI para importar.');
            if (records.length > 1000) throw new Error('El archivo supera el límite de 1000 filas por importación.');

            const today = new Date();
            const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const completeCycles = records.filter(record => record.fechaEnvio && record.fechaRetorno &&
                record.fechaRetorno >= record.fechaEnvio && record.fechaEnvio <= todayKey && record.fechaRetorno <= todayKey).length;
            const chronologyIssues = records.filter(record => record.fechaEnvio && record.fechaRetorno &&
                record.fechaRetorno < record.fechaEnvio).length;
            const futureRows = records.filter(record => record.fechaEnvio > todayKey || record.fechaRetorno > todayKey).length;
            const partialRows = records.filter(record => Boolean(record.fechaEnvio) !== Boolean(record.fechaRetorno)).length;
            const noDateRows = records.filter(record => !record.fechaEnvio && !record.fechaRetorno).length;
            return { records, completeCycles, chronologyIssues, futureRows, partialRows, invalidImeiRows, noDateRows, missingImeiRows };
        }

        async function prepareRadioWorkbookImport(file) {
            XLSX ||= (await import('xlsx')).default;
            const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
            const inventorySheet = workbook.Sheets['Inventario Maestro'];
            const dispatchSheet = workbook.Sheets['Registro de Despachos'];
            if (!inventorySheet || !dispatchSheet) {
                throw new Error('El archivo debe contener las hojas «Inventario Maestro» y «Registro de Despachos».');
            }
            const inventoryRows = XLSX.utils.sheet_to_json(inventorySheet, { header: 1, defval: '', raw: true });
            const inventoryHeaderIndex = inventoryRows.findIndex((row, index) => index < 30 &&
                row.some(value => normalizeCapHistoryHeader(value) === 'serial radio'));
            if (inventoryHeaderIndex < 0) throw new Error('No encontré la columna «Serial Radio» en «Inventario Maestro».');
            const inventoryHeaders = inventoryRows[inventoryHeaderIndex].map(normalizeCapHistoryHeader);
            const inventoryColumns = {
                serial: inventoryHeaders.indexOf('serial radio'),
                modelo: inventoryHeaders.indexOf('modelo'),
                estadoInventario: inventoryHeaders.indexOf('estado inventario'),
                fechaDespacho: inventoryHeaders.indexOf('fecha despacho'),
                cliente: inventoryHeaders.indexOf('cliente asignado'),
                regional: inventoryHeaders.indexOf('regional destino'),
                guia: inventoryHeaders.indexOf('guia tcc'),
                estadoDespacho: inventoryHeaders.indexOf('estado despacho')
            };
            const inventoryRecords = inventoryRows.slice(inventoryHeaderIndex + 1).map(row => ({
                serial: String(row[inventoryColumns.serial] ?? '').trim().slice(0, 100),
                modelo: String(row[inventoryColumns.modelo] ?? '').trim().slice(0, 100),
                estadoInventario: String(row[inventoryColumns.estadoInventario] ?? '').trim().slice(0, 100),
                fechaDespacho: capHistoryDateValue(row[inventoryColumns.fechaDespacho]),
                cliente: String(row[inventoryColumns.cliente] ?? '').trim().slice(0, 200),
                regional: String(row[inventoryColumns.regional] ?? '').trim().slice(0, 150),
                guia: String(row[inventoryColumns.guia] ?? '').trim().slice(0, 100),
                estadoDespacho: String(row[inventoryColumns.estadoDespacho] ?? '').trim().slice(0, 100)
            })).filter(record => record.serial);
            if (Object.values(inventoryColumns).some(index => index < 0)) {
                throw new Error('Faltan columnas de estado, modelo o despacho en «Inventario Maestro».');
            }
            const accessoryHeaderIndex = inventoryRows.findIndex((row, index) => index < 30 &&
                row.some(value => normalizeCapHistoryHeader(value) === 'accesorio estandarizado'));
            if (accessoryHeaderIndex < 0) throw new Error('No encontré la tabla de accesorios en «Inventario Maestro».');
            const accessoryHeaders = inventoryRows[accessoryHeaderIndex].map(normalizeCapHistoryHeader);
            const accessoryColumns = {
                accesorio: accessoryHeaders.indexOf('accesorio estandarizado'),
                stockInicial: accessoryHeaders.indexOf('stock inicial'),
                totalDespachado: accessoryHeaders.indexOf('total despachado'),
                stockDisponible: accessoryHeaders.indexOf('stock disponible'),
                stockMinimo: accessoryHeaders.indexOf('stock minimo'),
                estadoAlerta: accessoryHeaders.indexOf('estado alerta')
            };
            accessoryColumns.modelo = accessoryHeaders.findIndex((value, index) =>
                index > accessoryColumns.accesorio && value === 'modelo');
            if (Object.values(accessoryColumns).some(index => index < 0)) {
                throw new Error('Faltan columnas de existencias en la tabla de accesorios del «Inventario Maestro».');
            }
            const accessoryRecords = [];
            for (const row of inventoryRows.slice(accessoryHeaderIndex + 1)) {
                const accesorio = String(row[accessoryColumns.accesorio] ?? '').trim().slice(0, 200);
                const modelo = String(row[accessoryColumns.modelo] ?? '').trim().slice(0, 100);
                if (!accesorio || !modelo) break;
                accessoryRecords.push({
                    accesorio,
                    modelo,
                    stockInicial: Number(row[accessoryColumns.stockInicial]) || 0,
                    totalDespachado: Number(row[accessoryColumns.totalDespachado]) || 0,
                    stockDisponible: Number(row[accessoryColumns.stockDisponible]) || 0,
                    stockMinimo: Number(row[accessoryColumns.stockMinimo]) || 0,
                    estadoAlerta: String(row[accessoryColumns.estadoAlerta] ?? '').trim().slice(0, 100)
                });
            }
            const dispatchRows = XLSX.utils.sheet_to_json(dispatchSheet, { header: 1, defval: '', raw: true });
            const dispatchHeaderIndex = dispatchRows.findIndex((row, index) => index < 20 &&
                row.some(value => normalizeCapHistoryHeader(value) === 'serial') &&
                row.some(value => normalizeCapHistoryHeader(value) === 'fecha'));
            if (dispatchHeaderIndex < 0) throw new Error('No encontré las columnas de fecha y serial en «Registro de Despachos».');
            const dispatchHeaders = dispatchRows[dispatchHeaderIndex].map(normalizeCapHistoryHeader);
            const dispatchColumns = {
                fecha: dispatchHeaders.indexOf('fecha'),
                serialCantidad: dispatchHeaders.indexOf('serial'),
                modelo: dispatchHeaders.indexOf('modelo'),
                accesorios: dispatchHeaders.indexOf('accesorios'),
                cliente: dispatchHeaders.indexOf('cliente'),
                regional: dispatchHeaders.indexOf('regional'),
                guia: dispatchHeaders.indexOf('guia tcc'),
                solicitud: dispatchHeaders.indexOf('solicitud app'),
                trasladoSam: dispatchHeaders.indexOf('id traslado sam'),
                evidencia: dispatchHeaders.indexOf('evidencia'),
                estado: dispatchHeaders.indexOf('estado')
            };
            if (Object.values(dispatchColumns).some(index => index < 0)) {
                throw new Error('Faltan columnas requeridas en «Registro de Despachos».');
            }
            const dispatchRecords = dispatchRows.slice(dispatchHeaderIndex + 1).map(row => {
                const serialCantidad = String(row[dispatchColumns.serialCantidad] ?? '').trim().slice(0, 100);
                const isAccessory = /^\d+(?:[.,]\d+)?$/.test(serialCantidad);
                return ({
                fecha: capHistoryDateValue(row[dispatchColumns.fecha]),
                serialCantidad,
                tipoRegistro: isAccessory ? 'Accesorio' : 'Radio',
                cantidad: isAccessory ? Number(serialCantidad.replace(',', '.')) : 1,
                serialRadio: isAccessory ? '' : serialCantidad,
                modelo: String(row[dispatchColumns.modelo] ?? '').trim().slice(0, 100),
                accesorios: String(row[dispatchColumns.accesorios] ?? '').trim().slice(0, 300),
                cliente: String(row[dispatchColumns.cliente] ?? '').trim().slice(0, 200),
                regional: String(row[dispatchColumns.regional] ?? '').trim().slice(0, 150),
                guia: String(row[dispatchColumns.guia] ?? '').trim().slice(0, 100),
                solicitud: String(row[dispatchColumns.solicitud] ?? '').trim().slice(0, 100),
                trasladoSam: String(row[dispatchColumns.trasladoSam] ?? '').trim().slice(0, 100),
                evidencia: String(row[dispatchColumns.evidencia] ?? '').trim().slice(0, 300),
                estado: String(row[dispatchColumns.estado] ?? '').trim().slice(0, 100),
                fuente: 'Registro de Despachos'
            }); }).filter(record => Object.entries(record).some(([key, value]) => key !== 'fuente' && value));
            if (!inventoryRecords.length) throw new Error('No encontré radios con serial en «Inventario Maestro».');
            if (!accessoryRecords.length) throw new Error('No encontré accesorios con existencias en «Inventario Maestro».');
            if (inventoryRecords.length > 1000 || dispatchRecords.length > 5000 || accessoryRecords.length > 1000) {
                throw new Error('El archivo supera el límite permitido para importar radios.');
            }
            const inventorySerials = new Set(inventoryRecords.map(record => record.serial.toUpperCase()));
            const flaggedDispatches = dispatchRecords.filter(record =>
                record.tipoRegistro === 'Radio' && (
                    !record.serialRadio ||
                    /^(NA|N\/A|NO APLICA)$/i.test(record.serialRadio) ||
                    !inventorySerials.has(record.serialRadio.toUpperCase())
                )).length;
            const accessoryDispatches = dispatchRecords.filter(record => record.tipoRegistro === 'Accesorio').length;
            return { inventoryRecords, accessoryRecords, dispatchRecords, flaggedDispatches, accessoryDispatches };
        }

        window.auditarInventario = function() {
            const resultPanel = document.getElementById('inventory-audit-result');
            resultPanel.hidden = false;
            resultPanel.innerHTML = '<p class="empty-state">Comparando saldos con el libro de movimientos...</p>';
            apiRequest({ action: 'auditar_inventario' })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo auditar el inventario');
                    window.renderizarAuditoriaInventario(result.data);
                }).catch(error => {
                    resultPanel.innerHTML = `<p class="audit-error">${window.escapeHtml(error.message)}</p>`;
                });
        };

        window.renderizarAuditoriaInventario = function(audit) {
            const panel = document.getElementById('inventory-audit-result');
            const issues = Array.isArray(audit.inconsistencias) ? audit.inconsistencias : [];
            if (!issues.length) {
                panel.innerHTML = `<p class="audit-ok"><i class="fa-solid fa-circle-check"></i> ${Number(audit.articulosRevisados) || 0} artículos revisados. Saldos y movimientos coinciden.</p>`;
                return;
            }
            const rows = issues.map(item => {
                const first = item.primerMovimientoNegativo;
                const firstMovement = first
                    ? `<div class="audit-detail">Primer saldo negativo: ${window.escapeHtml(first.idTransaccion)} · ${window.escapeHtml(first.tipoMovimiento)} de ${Number(first.cantidad)} u. (${Number(first.saldoAntes)} → ${Number(first.saldoDespues)})</div>`
                    : '';
                const flags = [item.stockNegativo ? 'Saldo contable negativo' : '', item.movimientosInvalidos ? 'Movimiento inválido' : '', Math.abs(Number(item.diferencia)) > 0.0001 ? 'Fórmula/hoja desactualizada' : ''].filter(Boolean).join(' · ');
                return `<article class="audit-item"><div><strong>${window.escapeHtml(item.idArticulo)}</strong><span>${window.escapeHtml(item.descripcion)}</span></div><div class="audit-balances"><span>Hoja: <b>${Number(item.stockEnHoja)}</b></span><span>Movimientos: <b>${Number(item.stockSegunMovimientos)}</b></span><span class="audit-flags">${window.escapeHtml(flags)}</span></div>${firstMovement}</article>`;
            }).join('');
            panel.innerHTML = `<p class="audit-warning">${issues.length} inconsistencias detectadas de ${Number(audit.articulosRevisados) || 0} artículos. Los saldos de movimientos confirmados son la fuente contable.</p>${rows}`;
        };

        window.repararFormulasInventario = async function() {
            const accepted = await window.confirmarAccion('Esto solo vuelve a generar las fórmulas de entradas, salidas y stock. No modifica ni elimina movimientos. ¿Continuar?', { titulo: 'Reparar fórmulas', confirmLabel: 'Reparar' });
            if (!accepted) return;
            const button = document.getElementById('btn-repair-inventory-formulas');
            button.disabled = true;
            apiRequest({ action: 'reparar_formulas_inventario' })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudieron reparar las fórmulas');
                    window.renderizarAuditoriaInventario(result.data);
                    window.mostrarAlerta('Fórmulas reconstruidas; revisa los saldos contables detectados', 'success');
                    window.cargarCatalogo();
                }).catch(error => window.mostrarAlerta(error.message, 'error'))
                .finally(() => { button.disabled = false; });
        };

        document.getElementById('btn-add-request-line').addEventListener('click', window.agregarLineaSolicitud);
        document.getElementById('btn-save-request').addEventListener('click', window.guardarSolicitud);
        document.getElementById('request-status-filter').addEventListener('change', window.cargarSolicitudes);
        document.getElementById('btn-requests-refresh').addEventListener('click', () => window.cargarSolicitudes(true));
        document.getElementById('btn-dashboard-refresh').addEventListener('click', () => window.cargarDashboard(true));
        document.getElementById('btn-capmovil-refresh').addEventListener('click', () => window.cargarCapMovil(true));
        document.getElementById('btn-cap-cycle-cleanup').addEventListener('click', async event => {
            const button = event.currentTarget;
            if (!canReconcileInventory) {
                window.mostrarAlerta('Solo un administrador puede eliminar retornos de CAPMOVIL.', 'error');
                return;
            }
            const confirmed = await window.confirmarAccion(
                'Se eliminarán del historial únicamente los ciclos cerrados sin IMEI. No se eliminarán equipos del inventario ni sus otros movimientos. ¿Continuar?',
                { titulo: 'Eliminar retornos sin IMEI', confirmLabel: 'Eliminar retornos', danger: true }
            );
            if (!confirmed) return;
            button.disabled = true;
            try {
                const response = await apiRequest({ action: 'limpiar_ciclos_cap_sin_imei' });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudieron limpiar los retornos.');
                const deleted = Number(result.data?.ciclosEliminados || 0);
                window.mostrarAlerta(
                    deleted
                        ? `Se eliminaron ${deleted} ciclos sin IMEI del historial CAPMOVIL.`
                        : 'No se encontraron ciclos cerrados sin IMEI.',
                    deleted ? 'success' : 'info'
                );
                loadedSections.delete('capmovil');
                invalidateApiCache();
                window.cargarCapMovil();
            } catch (error) {
                window.mostrarAlerta(`No se pudieron eliminar los retornos: ${error.message}`, 'error');
            } finally {
                button.disabled = !canReconcileInventory;
            }
        });
        document.getElementById('cap-cycle-search').addEventListener('input', () => {
            capCyclePage = 1;
            window.renderizarCiclosCapMovil();
        });
        document.getElementById('cap-cycle-pagination-prev').addEventListener('click', () => {
            capCyclePage--;
            window.renderizarCiclosCapMovil();
        });
        document.getElementById('cap-cycle-pagination-next').addEventListener('click', () => {
            capCyclePage++;
            window.renderizarCiclosCapMovil();
        });
        document.getElementById('cap-pagination-prev').addEventListener('click', () => {
            capPendingPage--;
            window.renderizarPaginaCapMovil();
        });
        document.getElementById('cap-pagination-next').addEventListener('click', () => {
            capPendingPage++;
            window.renderizarPaginaCapMovil();
        });
        ['cap-repair-lots-body', 'cap-lots-body'].forEach(id => {
            document.getElementById(id).addEventListener('click', event => {
                const button = event.target.closest('[data-download-cap-lot]');
                if (!button) return;
                window.descargarExcelLoteCap(button.dataset.lotId, button.dataset.downloadCapLot);
            });
        });
        document.querySelectorAll('[data-dashboard-months]').forEach(button => {
            button.addEventListener('click', () => {
                dashboardChartMonths = Number(button.dataset.dashboardMonths) === 12 ? 12 : 6;
                document.querySelectorAll('[data-dashboard-months]').forEach(option => {
                    const active = option === button;
                    option.classList.toggle('is-active', active);
                    option.setAttribute('aria-pressed', String(active));
                });
                window.renderizarGraficoUnidades();
            });
        });
        document.querySelectorAll('[data-accessory-period]').forEach(button => {
            button.addEventListener('click', () => {
                window.seleccionarPeriodoAccesorios(button.dataset.accessoryPeriod);
            });
        });
        document.querySelectorAll('[data-dashboard-series]').forEach(button => {
            button.addEventListener('click', () => {
                const series = button.dataset.dashboardSeries;
                if (!Object.prototype.hasOwnProperty.call(dashboardVisibleSeries, series)) return;
                dashboardVisibleSeries[series] = !dashboardVisibleSeries[series];
                button.setAttribute('aria-pressed', String(dashboardVisibleSeries[series]));
                button.classList.toggle('is-muted', !dashboardVisibleSeries[series]);
                window.renderizarGraficoUnidades();
            });
        });
    document.getElementById('btn-audit-inventory').addEventListener('click', window.auditarInventario);
    document.getElementById('btn-repair-inventory-formulas').addEventListener('click', window.repararFormulasInventario);

        let XLSX;
        const reportColumns = {
            inventario: [
                { header: 'SKU', value: item => item.idArticulo },
                { header: 'Categoría', value: item => item.categoria },
                { header: 'Descripción', value: item => item.descripcion },
                { header: 'Stock actual', value: item => Number(item.stockActual) || 0 },
                { header: 'Stock mínimo', value: item => Number(item.stockMinimo) || 0 },
                { header: 'Estado', value: item => reportStockStatus(item) },
                { header: 'Costo unitario (COP)', value: item => Number(item.costoUnitario) > 0 ? Number(item.costoUnitario) : '' },
                { header: 'Valor del stock (COP)', value: item => Number(item.costoUnitario) > 0 ? (Number(item.stockActual) || 0) * Number(item.costoUnitario) : '' },
                { header: 'Activo', value: item => item.activo === false ? 'No' : 'Sí' }
            ],
            movimientos: [
                { header: 'ID transacción', value: item => item.idTransaccion },
                { header: 'Fecha y hora', value: item => reportDate(item.fechaHora) },
                { header: 'SKU', value: item => item.idArticulo },
                { header: 'Descripción', value: item => reportCatalog.get(item.idArticulo)?.descripcion || '' },
                { header: 'Tipo', value: item => item.tipoMovimiento },
                { header: 'Cantidad', value: item => Number(item.cantidad) || 0 },
                { header: 'Registrado por', value: item => item.registradoPor },
                { header: 'Entregado a', value: item => item.entregadoA },
                { header: 'Cliente / proveedor', value: item => item.clienteProveedor },
                { header: 'Regional', value: item => item.regional },
                { header: 'Estado', value: item => item.estado },
                { header: 'ID relacionado', value: item => item.relacionada },
                { header: 'Motivo', value: item => item.motivo },
                { header: 'Regional origen', value: item => item.regionalOrigen },
                { header: 'Regional destino', value: item => item.regionalDestino },
                { header: 'Justificación de anulación', value: item => item.justificacionAnulacion }
            ],
            solicitudes: [
                { header: 'ID solicitud', value: ({ solicitud }) => solicitud.idSolicitud },
                { header: 'Fecha de registro', value: ({ solicitud }) => reportDate(solicitud.fechaRegistro) },
                { header: 'Tipo', value: ({ solicitud }) => solicitud.tipoSolicitud },
                { header: 'Estado', value: ({ solicitud }) => solicitud.estado },
                { header: 'Registrado por', value: ({ solicitud }) => solicitud.registradoPor },
                { header: 'Proveedor', value: ({ solicitud }) => solicitud.proveedor },
                { header: 'SKU', value: ({ item }) => item.idArticulo },
                { header: 'Descripción', value: ({ item }) => item.descripcion },
                { header: 'Cantidad solicitada', value: ({ item }) => Number(item.cantidad) || 0 },
                { header: 'Cantidad entregada', value: ({ item }) => Number(item.cantidadEntregada) || 0 },
                { header: 'Cantidad pendiente', value: ({ item }) => Number(item.cantidadPendiente) || 0 },
                { header: 'Solicitado al proveedor', value: ({ item }) => Number(item.cantidadSolicitadaProveedor) || 0 },
                { header: 'Costo unitario (COP)', value: ({ item }) => Number(item.costoUnitario) > 0 ? Number(item.costoUnitario) : '' },
                { header: 'Total solicitado (COP)', value: ({ item }) => Number(item.costoUnitario) > 0 ? (Number(item.cantidad) || 0) * Number(item.costoUnitario) : '' },
                { header: 'Total proveedor (COP)', value: ({ item }) => Number(item.costoUnitario) > 0 ? (Number(item.cantidadSolicitadaProveedor) || 0) * Number(item.costoUnitario) : '' },
                { header: 'Cliente', value: ({ item }) => item.cliente },
                { header: 'Regional', value: ({ item }) => item.regional },
                { header: 'Entregado a', value: ({ item }) => item.entregadoA },
                { header: 'Fecha solicitud proveedor', value: ({ solicitud }) => reportDate(solicitud.fechaSolicitudProveedor) },
                { header: 'Fecha recepción', value: ({ solicitud }) => reportDate(solicitud.fechaRecepcion) },
                { header: 'Fecha entrega', value: ({ solicitud }) => reportDate(solicitud.fechaEntrega) },
                { header: 'Observaciones', value: ({ solicitud }) => solicitud.observaciones },
                { header: 'Justificación de anulación', value: ({ solicitud }) => solicitud.justificacionAnulacion }
            ],
            celulares: [
                { header: 'Fecha de recepción', value: item => item.fechaRecepcion || '' },
                { header: 'Modelo', value: item => item.modelo || '' },
                { header: 'IMEI', value: item => item.imei || '' },
                { header: 'Ubicación SAM', value: item => item.ubicacionSam || '' },
                { header: 'Daño / reparación', value: item => item.danoReparacion || '' },
                { header: 'Estado', value: item => item.estado || '' },
                { header: 'Registrado por', value: item => item.registradoPor || '' }
            ]
        };
        let reportCatalog = new Map();
        const reportStockStatus = item => {
            const stock = Number(item.stockActual) || 0;
            if (stock < 0) return 'Saldo negativo';
            if (stock === 0) return 'Agotado';
            if (stock <= (Number(item.stockMinimo) || 0)) return 'Stock bajo';
            return 'Disponible';
        };
        const reportDate = value => {
            if (!value) return '';
            const date = value instanceof Date ? value : new Date(value);
            return Number.isNaN(date.getTime()) ? String(value) : `${date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '')} UTC`;
        };
        const fetchReportPage = async (action, offset, limit) => {
            const response = await apiRequest({ action, offset, limite: limit });
            const result = await response.json();
            if (result.status !== 'success') throw new Error(result.message || 'No se pudieron consultar los datos del reporte');
            return {
                rows: Array.isArray(result.data) ? result.data : [],
                pagination: result.pagination
            };
        };
        const fetchAllReportPages = async action => {
            const pageSize = action === 'obtener_solicitudes' ? 300 : 500;
            const rows = [];
            const seenIds = new Set();
            for (let offset = 0; ; offset += pageSize) {
                const result = await fetchReportPage(action, offset, pageSize);
                const page = result.rows;
                for (const row of page) {
                    const id = row.idTransaccion || row.idSolicitud;
                    if (offset > 0 && id && seenIds.has(id)) {
                        throw new Error('El backend de reportes no admite paginación. Actualiza y despliega apps-script/Code.gs.');
                    }
                    if (id) seenIds.add(id);
                }
                rows.push(...page);
                if (page.length < pageSize || result.pagination?.hasMore === false) return rows;
            }
        };
        const fetchReportData = async kinds => {
            const tasks = [];
            if (kinds.includes('inventario') || kinds.includes('movimientos')) tasks.push(
                apiRequest({ action: 'obtener_catalogo' }).then(async response => {
                    const result = await response.json();
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo consultar el inventario');
                    return ['inventario', Array.isArray(result.data) ? result.data : []];
                })
            );
            if (kinds.includes('movimientos')) tasks.push(fetchAllReportPages('obtener_movimientos').then(data => ['movimientos', data]));
            if (kinds.includes('solicitudes')) tasks.push(fetchAllReportPages('obtener_solicitudes').then(data => ['solicitudes', data]));
            if (kinds.includes('celulares')) {
                tasks.push(apiRequest({ action: 'obtener_equipos' }).then(async response => {
                    const result = await response.json();
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo consultar celulares');
                    return ['celulares', Array.isArray(result.data) ? result.data : []];
                }));
                tasks.push(apiRequest({ action: 'obtener_dashboard' }).then(async response => {
                    const result = await response.json();
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudieron consultar KPI celulares');
                    return ['dashboardCelulares', result.data?.celulares || {}];
                }));
            }
            return Object.fromEntries(await Promise.all(tasks));
        };
        const reportSheets = {
            inventario: { name: 'Inventario', columns: reportColumns.inventario },
            movimientos: { name: 'Movimientos', columns: reportColumns.movimientos },
            solicitudes: { name: 'Solicitudes', columns: reportColumns.solicitudes },
            celulares: { name: 'Celulares', columns: reportColumns.celulares }
        };
        const appendReportSheet = (workbook, { name, columns }, rows) => {
            const sheetRows = rows.map(row => columns.map(column => column.value(row)));
            const worksheet = XLSX.utils.aoa_to_sheet([columns.map(column => column.header), ...sheetRows]);
            worksheet['!cols'] = columns.map(column => ({ wch: Math.min(34, Math.max(14, column.header.length + 2)) }));
            if (worksheet['!ref']) worksheet['!autofilter'] = { ref: worksheet['!ref'] };
            XLSX.utils.book_append_sheet(workbook, worksheet, name);
        };
        const appendInsightReportSheets = (workbook, data) => {
            const columnsFor = headers => headers.map(header => ({ header, value: row => row[header] ?? '' }));
            const appendRows = (name, headers, rows) =>
                appendReportSheet(workbook, { name, columns: columnsFor(headers) }, rows);
            const parameters = data.parametros || {};
            const requests = data.solicitudesAbiertas || {};
            const delivery = data.cumplimientoEntrega || {};
            const supplier = data.tiempoEntregaProveedor || {};

            appendRows('Resumen analítico', ['Indicador', 'Valor'], [
                { Indicador: 'Generado', Valor: new Date().toLocaleString('es-CO') },
                { Indicador: 'Consumo reciente (días)', Valor: parameters.consumoDias ?? '' },
                { Indicador: 'Plazo proveedor (días)', Valor: parameters.plazoProveedorDias ?? '' },
                { Indicador: 'Stock de seguridad (días)', Valor: parameters.stockSeguridadDias ?? '' },
                { Indicador: 'Meta de entrega (días)', Valor: parameters.metaEntregaDias ?? '' },
                { Indicador: 'Sin salidas (días)', Valor: parameters.sinMovimientoDias ?? '' },
                { Indicador: 'Artículos bajo cobertura objetivo', Valor: data.articulosPorDebajoCobertura ?? 0 },
                { Indicador: 'Unidades sugeridas para reposición', Valor: data.cantidadTotalSugerida ?? 0 },
                { Indicador: 'Solicitudes abiertas', Valor: requests.total ?? 0 },
                { Indicador: 'Solicitudes vencidas', Valor: requests.vencidas ?? 0 },
                { Indicador: 'Entregas dentro de meta (%)', Valor: delivery.porcentaje ?? '' },
                { Indicador: 'Valor inmovilizado conocido (COP)', Valor: data.valorInventarioInmovilizadoConCosto ?? '' },
                { Indicador: 'Solicitudes proveedor recibidas (12 meses)', Valor: supplier.recibidas ?? 0 },
                { Indicador: 'Proveedores sin identificar', Valor: supplier.proveedoresSinNombre ?? 0 }
            ]);

            const coverage = new Map((data.cobertura || []).map(item => [item.idArticulo, item]));
            (data.reposicion || []).forEach(item => {
                coverage.set(item.idArticulo, { ...coverage.get(item.idArticulo), ...item });
            });
            appendRows('Cobertura y reposición',
                ['SKU', 'Descripción', 'Stock actual', 'Consumo diario', 'Cobertura (días)', 'Cantidad sugerida', 'Reposición estimada (COP)'],
                [...coverage.values()].map(item => ({
                    SKU: item.idArticulo || '',
                    Descripción: item.descripcion || '',
                    'Stock actual': Number(item.stockActual) || 0,
                    'Consumo diario': Number(item.consumoDiario) || 0,
                    'Cobertura (días)': item.coberturaDias ?? '',
                    'Cantidad sugerida': Number(item.cantidadSugerida) || 0,
                    'Reposición estimada (COP)': item.valorReposicionEstimado ?? ''
                }))
            );
            appendRows('Solicitudes abiertas',
                ['ID solicitud', 'Estado', 'Tipo', 'Regional', 'Antigüedad (días)'],
                (requests.masAntiguas || []).map(item => ({
                    'ID solicitud': item.idSolicitud || '',
                    Estado: item.estado || '',
                    Tipo: item.tipoSolicitud || '',
                    Regional: item.regional || '',
                    'Antigüedad (días)': Number(item.edadDias) || 0
                }))
            );
            appendRows('Inventario inmovilizado',
                ['SKU', 'Descripción', 'Stock actual', 'Última salida', 'Días sin salida', 'Valor estimado (COP)'],
                (data.articulosSinMovimiento || []).map(item => ({
                    SKU: item.idArticulo || '',
                    Descripción: item.descripcion || '',
                    'Stock actual': Number(item.stockActual) || 0,
                    'Última salida': reportDate(item.ultimaSalida),
                    'Días sin salida': item.diasSinSalida ?? '',
                    'Valor estimado (COP)': item.valorEstimado ?? ''
                }))
            );
            appendRows('Clasificación ABC',
                ['Clase', 'SKU', 'Descripción', 'Consumo valorizado (COP)', 'Acumulado (%)'],
                (data.abc || []).map(item => ({
                    Clase: item.clasificacion || '',
                    SKU: item.idArticulo || '',
                    Descripción: item.descripcion || '',
                    'Consumo valorizado (COP)': item.valorConsumo ?? '',
                    'Acumulado (%)': item.acumulado ?? ''
                }))
            );
            appendRows('Proveedores',
                ['Proveedor', 'Recibidas', 'Promedio (días)', 'Mediana (días)', 'P90 (días)', 'Abiertas'],
                (supplier.proveedores || []).map(item => ({
                    Proveedor: item.proveedor || '',
                    Recibidas: Number(item.recibidas) || 0,
                    'Promedio (días)': item.promedioDias ?? '',
                    'Mediana (días)': item.medianaDias ?? '',
                    'P90 (días)': item.percentil90Dias ?? '',
                    Abiertas: Number(item.abiertas) || 0
                }))
            );
            appendRows('Tiempos mensuales',
                ['Mes', 'Proveedor', 'Recibidas', 'Promedio (días)'],
                (supplier.meses || []).flatMap(month => month.proveedores?.length
                    ? month.proveedores.map(item => ({
                        Mes: month.mes || '',
                        Proveedor: item.proveedor || '',
                        Recibidas: Number(item.recibidas) || 0,
                        'Promedio (días)': item.promedioDias ?? ''
                    }))
                    : [{
                        Mes: month.mes || '',
                        Proveedor: 'Todos',
                        Recibidas: Number(month.recibidas) || 0,
                        'Promedio (días)': month.promedioDias ?? ''
                    }]
                )
            );
            appendRows('Recepciones recientes',
                ['ID solicitud', 'Proveedor', 'Fecha solicitud', 'Fecha recepción', 'Demora (días)'],
                (supplier.recepcionesRecientes || []).map(item => ({
                    'ID solicitud': item.idSolicitud || '',
                    Proveedor: item.proveedor || '',
                    'Fecha solicitud': reportDate(item.fechaSolicitud),
                    'Fecha recepción': reportDate(item.fechaRecepcion),
                    'Demora (días)': item.diasEntrega ?? ''
                }))
            );
            appendRows('En espera proveedor',
                ['ID solicitud', 'Proveedor', 'Fecha solicitud', 'Espera (días)'],
                (supplier.solicitudesEnEspera || []).map(item => ({
                    'ID solicitud': item.idSolicitud || '',
                    Proveedor: item.proveedor || '',
                    'Fecha solicitud': reportDate(item.fechaSolicitud),
                    'Espera (días)': item.diasEspera ?? ''
                }))
            );
        };
        const reportFileDate = () => {
            const date = new Date();
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        };
        const createReportWorkbook = (kind, data) => {
            const workbook = XLSX.utils.book_new();
            reportCatalog = new Map((data.inventario || []).map(item => [item.idArticulo, item]));
            if (kind === 'completo') {
                const inventory = data.inventario || [];
                const movements = data.movimientos || [];
                const requests = data.solicitudes || [];
                const alertInventory = inventory.filter(item => reportStockStatus(item) !== 'Disponible');
                const knownValue = inventory.reduce((total, item) => {
                    const stock = Number(item.stockActual) || 0;
                    const cost = Number(item.costoUnitario) || 0;
                    return total + (stock >= 0 && cost > 0 ? stock * cost : 0);
                }, 0);
                const summary = [
                    ['Generado', new Date().toLocaleString('es-CO')],
                    ['Referencias en catálogo', inventory.length],
                    ['Referencias activas', inventory.filter(item => item.activo !== false).length],
                    ['Unidades disponibles', inventory.reduce((total, item) => total + Math.max(Number(item.stockActual) || 0, 0), 0)],
                    ['Valor estimado (costos registrados, COP)', knownValue],
                    ['Referencias con alerta de stock', alertInventory.length],
                    ['Movimientos incluidos', movements.length],
                    ['Solicitudes incluidas', requests.length],
                    ['Celulares activos incluidos', (data.celulares || []).length],
                    ['Líneas de solicitud', requests.reduce((total, request) => total + (Array.isArray(request.items) ? request.items.length : 0), 0)]
                ];
                const worksheet = XLSX.utils.aoa_to_sheet([['Indicador', 'Valor'], ...summary]);
                worksheet['!cols'] = [{ wch: 44 }, { wch: 30 }];
                XLSX.utils.book_append_sheet(workbook, worksheet, 'Resumen');
                appendReportSheet(workbook, reportSheets.inventario, inventory);
                appendReportSheet(workbook, {
                    name: 'Alertas de stock',
                    columns: reportColumns.inventario.filter(column => column.header !== 'Activo')
                }, alertInventory);
                appendReportSheet(workbook, reportSheets.movimientos, movements);
                appendReportSheet(workbook, reportSheets.solicitudes, requests.flatMap(solicitud =>
                    (solicitud.items || []).map(item => ({ solicitud, item }))
                ));
                appendReportSheet(workbook, reportSheets.celulares, data.celulares || []);
                appendEquipmentKpiSheets(workbook, data.dashboardCelulares || {});
            } else if (kind === 'solicitudes') {
                appendReportSheet(workbook, reportSheets.solicitudes, (data.solicitudes || []).flatMap(solicitud =>
                    (solicitud.items || []).map(item => ({ solicitud, item }))
                ));
            } else if (kind === 'celulares') {
                appendReportSheet(workbook, reportSheets.celulares, data.celulares || []);
                appendEquipmentKpiSheets(workbook, data.dashboardCelulares || {});
            } else if (kind === 'analitica') {
                appendInsightReportSheets(workbook, data.analitica || {});
            } else {
                appendReportSheet(workbook, reportSheets[kind], data[kind] || []);
            }
            return workbook;
        };

        const appendEquipmentKpiSheets = (workbook, metrics) => {
            appendReportSheet(workbook, {
                name: 'KPI CAPMOVIL',
                columns: [
                    { header: 'Indicador', value: item => item.indicador },
                    { header: 'Valor', value: item => item.valor }
                ]
            }, [
                { indicador: 'Equipos activos', valor: Number(metrics.total) || 0 },
                { indicador: 'En Bodega', valor: Number(metrics.bodega) || 0 },
                { indicador: 'MOTO G8 POWER TOUCH excluidos', valor: Number(metrics.g8PowerTouchExcluidos) || 0 },
                { indicador: 'MOTO G8 excluidos', valor: Number(metrics.g8Excluidos) || 0 },
                { indicador: 'Bodega disposición final excluidos', valor: Number(metrics.bodegaDisposicionFinalExcluidos) || 0 },
                { indicador: 'En reparación', valor: Number(metrics.enReparacion) || 0 },
                { indicador: 'En garantía', valor: Number(metrics.enGarantia) || 0 },
                { indicador: 'Retornos medidos', valor: Number(metrics.retornosMedidos) || 0 },
                { indicador: 'Promedio de retorno (días)', valor: metrics.promedioRetornoDias ?? '' }
            ]);
            appendReportSheet(workbook, {
                name: 'CAPMOVIL pendientes',
                columns: [
                    { header: 'Modelo', value: item => item.modelo || '' },
                    { header: 'IMEI', value: item => item.imei || '' },
                    { header: 'Ubicación SAM', value: item => item.ubicacionSam || '' },
                    { header: 'Estado', value: item => item.estado || '' },
                    { header: 'Enviado', value: item => reportDate(item.fechaEnvio) },
                    { header: 'Días esperando', value: item => item.diasEspera ?? '' }
                ]
            }, Array.isArray(metrics.pendientes) ? metrics.pendientes : []);
        };
        document.querySelectorAll('[data-report-download]').forEach(button => {
            button.addEventListener('click', async () => {
                if (button.disabled) return;
                const kind = button.dataset.reportDownload;
                const feedback = document.getElementById('reports-feedback');
                const buttons = [...document.querySelectorAll('[data-report-download]')];
                buttons.forEach(item => { item.disabled = true; });
                feedback.textContent = 'Consultando datos y preparando el archivo Excel...';
                try {
                    const kinds = kind === 'completo'
                        ? ['inventario', 'movimientos', 'solicitudes', 'celulares']
                        : kind === 'despachos-mensuales' ? ['inventario', 'movimientos']
                        : kind === 'analitica' ? [] : [kind];
                    const data = await fetchReportData(kinds);
                    if (kind === 'analitica') {
                        data.analitica = await window.cargarAnaliticaInventario();
                        if (!data.analitica) throw new Error('No se pudo consultar la analítica para generar el reporte.');
                    }
                    let workbook;
                    let workbookWriter;
                    let monthlyReport;
                    if (kind === 'despachos-mensuales') {
                        const styledXlsxModule = await import('xlsx-js-style');
                        workbookWriter = styledXlsxModule.default || styledXlsxModule;
                        monthlyReport = createMonthlyDispatchReport(data.movimientos || [], data.inventario || []);
                        workbook = createMonthlyDispatchWorkbook(monthlyReport, workbookWriter);
                    } else {
                        XLSX ||= (await import('xlsx')).default;
                        workbookWriter = XLSX;
                        workbook = createReportWorkbook(kind, data);
                    }
                    const reportName = kind === 'completo' ? 'Reporte_completo' : `Reporte_${kind}`;
                    workbookWriter.writeFile(workbook, `${reportName}_${reportFileDate()}.xlsx`, { compression: true });
                    if (monthlyReport) {
                        feedback.textContent = monthlyReport.totalUnits
                            ? `Reporte descargado: ${monthlyReport.months.length} meses anteriores, ${monthlyReport.totalUnits.toLocaleString('es-CO')} unidades despachadas.`
                            : 'No hay despachos confirmados de meses anteriores; se descargó el reporte vacío.';
                    } else feedback.textContent = 'El archivo Excel se descargó correctamente.';
                } catch (error) {
                    console.error('Error al generar el reporte:', error);
                    feedback.textContent = `No se pudo generar el reporte: ${error.message}`;
                    window.mostrarAlerta(error.message, 'error');
                } finally {
                    buttons.forEach(item => { item.disabled = false; });
                }
            });
        });

        let samDispatchData = null;
        const selectedSamOts = new Map();
        let samDispatchReportBatches = [];
        let samDispatchSelectionRestored = false;
        let samDispatchStorageWarningShown = false;
        const samOtsPageSize = 15;
        const samDispatchHistoryPageSize = 15;
        let samOtsPage = 0;
        let samDispatchHistoryPage = 0;
        let samDispatchHistoryPageCount = 1;
        let samDispatchHistoryRows = [];
        let samDispatchSubmitting = false;
        const samDispatchTableState = {
            approved: { query: '', sortKey: 'ott', sortMode: 'text', sortDirection: 1 },
            assignment: { sortKey: 'sol', sortMode: 'number', sortDirection: 1 },
            history: { query: '', sortKey: 'sol', sortMode: 'number', sortDirection: 1 }
        };
        const samOtsCollator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
        const samOtsKey = record => `${record.ott}\u0000${record.sol}`;
        const samSolKey = value => String(value || '').trim().toUpperCase().replace(/\s+/g, '');
        const normalizeSamOtsStatus = value => String(value || '').trim().toLowerCase().normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
        const getManagedSamSolKeys = () => new Set([
            ...(samDispatchData?.despachadas || []),
            ...(samDispatchData?.despachos || [])
        ].map(record => samSolKey(record.sol)).filter(Boolean));
        const getApprovedSamOts = () => {
            const managedSols = getManagedSamSolKeys();
            return (samDispatchData?.aprobadas || []).filter(record =>
                normalizeSamOtsStatus(record.estadoOt) === 'aprobada' &&
                normalizeSamOtsStatus(record.estadoSol) === 'aprobado' &&
                !managedSols.has(samSolKey(record.sol))
            );
        };
        const samOtsStatusLabel = value => value || '—';
        const samDispatchDateParts = value => {
            const text = String(value || '').trim();
            const match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,3}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i) ||
                text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,3}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i);
            if (!match) return null;
            const isIso = /^\d{4}/.test(text);
            const year = Number(isIso ? match[1] : match[3]);
            const month = Number(match[2]);
            const day = Number(isIso ? match[3] : match[1]);
            const hourText = match[4] || '0';
            let hour = Number(hourText);
            const minute = Number(match[5] || 0);
            const second = Number(match[6] || 0);
            const meridiem = String(match[7] || '').toUpperCase();
            if (hourText.length > 2 && hourText[0] !== '0') return null;
            if (meridiem && hour > 12) return null;
            if (meridiem === 'PM' && hour < 12) hour += 12;
            if (meridiem === 'AM' && hour === 12) hour = 0;
            const date = new Date(year, month - 1, day, hour, minute, second);
            if (date.getFullYear() !== year || date.getMonth() !== month - 1 ||
                date.getDate() !== day || hour > 23 || minute > 59 || second > 59) return null;
            return { year, month, day, hour, minute, second, date };
        };
        const formatSamDispatchDate = value => {
            if (!value) return '—';
            if (value instanceof Date) return reportDate(value);
            const parts = samDispatchDateParts(value);
            if (!parts) return reportDate(value);
            const time = /[ T]\d{1,3}:\d{2}/.test(String(value))
                ? ` ${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`
                : '';
            return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}${time}`;
        };
        const samDispatchSortDate = value => {
            if (value instanceof Date) return value.getTime();
            const parts = samDispatchDateParts(value);
            if (parts) return parts.date.getTime();
            const timestamp = Date.parse(String(value || '').trim());
            return Number.isNaN(timestamp) ? null : timestamp;
        };
        const compareSamDispatchValues = (first, second, mode) => {
            if (mode === 'date') {
                const firstDate = samDispatchSortDate(first);
                const secondDate = samDispatchSortDate(second);
                if (firstDate !== null && secondDate !== null) return firstDate - secondDate;
            }
            if (mode === 'number') {
                const firstNumber = Number(String(first || '').replace(/[^\d.-]/g, ''));
                const secondNumber = Number(String(second || '').replace(/[^\d.-]/g, ''));
                if (Number.isFinite(firstNumber) && Number.isFinite(secondNumber)) {
                    return firstNumber - secondNumber;
                }
            }
            return samOtsCollator.compare(String(first || ''), String(second || ''));
        };
        const filterAndSortSamDispatchRows = (rows, tableName, searchFields, sortValue) => {
            const state = samDispatchTableState[tableName];
            const query = String(state.query || '').trim().toLocaleLowerCase('es');
            const filtered = rows.filter(row => !query || searchFields(row)
                .some(value => String(value || '').toLocaleLowerCase('es').includes(query)));
            if (!state.sortKey) return filtered;
            return filtered.sort((first, second) => {
                const firstValue = sortValue(first, state.sortKey);
                const secondValue = sortValue(second, state.sortKey);
                if (!String(firstValue || '').trim()) return 1;
                if (!String(secondValue || '').trim()) return -1;
                return compareSamDispatchValues(firstValue, secondValue, state.sortMode) * state.sortDirection;
            });
        };
        const updateSamDispatchSortButtons = tableName => {
            const state = samDispatchTableState[tableName];
            const sortField = document.querySelector(`[data-samm-table-sort-field="${tableName}"]`);
            if (sortField) sortField.value = `${state.sortKey}|${state.sortMode}`;
            const ascLabel = state.sortMode === 'number'
                ? 'Menor–Mayor'
                : state.sortMode === 'date'
                    ? 'Antiguo–Reciente'
                    : 'A–Z';
            const descLabel = state.sortMode === 'number'
                ? 'Mayor–Menor'
                : state.sortMode === 'date'
                    ? 'Reciente–Antiguo'
                    : 'Z–A';
            document.querySelectorAll(`[data-samm-sort-table="${tableName}"]`).forEach(button => {
                const isAscending = button.dataset.sammTableSortDirection === 'asc';
                button.textContent = isAscending ? ascLabel : descLabel;
                button.setAttribute('aria-pressed', String(
                    (isAscending && state.sortDirection > 0) || (!isAscending && state.sortDirection < 0)
                ));
            });
        };
        const updateSamDispatchSubmitState = () => {
            const assignments = [...selectedSamOts.values()];
            document.getElementById('samm-dispatch-submit').disabled =
                samDispatchSubmitting || !assignments.length ||
                assignments.some(assignment => !assignment.idEquipo);
        };
        const setSamDispatchFeedback = (message, isError = false) => {
            const feedback = document.getElementById('samm-dispatch-feedback');
            feedback.textContent = message;
            feedback.classList.toggle('is-error', isError);
        };
        const samDispatchSelectionStorageKey = () => {
            const user = sessionStorage.getItem('g4sLoggedUser');
            return user ? `g4sSamDispatchSelections:${user}` : null;
        };
        const persistSamDispatchSelection = () => {
            try {
                const storageKey = samDispatchSelectionStorageKey();
                if (!storageKey) return;
                const selections = snapshotSamDispatchSelections(selectedSamOts);
                if (selections.length) {
                    sessionStorage.setItem(storageKey, JSON.stringify(selections));
                } else {
                    sessionStorage.removeItem(storageKey);
                }
            } catch (error) {
                console.error('Error al guardar la selección de despachos:', error);
                setSamDispatchFeedback(
                    `No se pudo guardar la selección para restaurarla al recargar: ${error.message}`,
                    true
                );
                if (!samDispatchStorageWarningShown) {
                    samDispatchStorageWarningShown = true;
                    window.mostrarAlerta(
                        `No se pudo guardar la selección para restaurarla al recargar: ${error.message}`,
                        'error'
                    );
                }
            }
        };
        const restoreSamDispatchSelection = () => {
            samDispatchSelectionRestored = true;
            let storageKey = null;
            try {
                storageKey = samDispatchSelectionStorageKey();
                if (!storageKey) return;
                const savedSelections = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
                const restored = restoreSamDispatchSelections(
                    savedSelections,
                    getApprovedSamOts(),
                    samDispatchData?.equiposDisponibles || []
                );
                selectedSamOts.clear();
                restored.forEach((assignment, key) => selectedSamOts.set(key, assignment));
                persistSamDispatchSelection();
            } catch (error) {
                console.error('Error al restaurar la selección de despachos:', error);
                try {
                    if (storageKey) sessionStorage.removeItem(storageKey);
                } catch (storageError) {
                    console.error('No se pudo limpiar el respaldo inválido de despachos:', storageError);
                }
                window.mostrarAlerta(
                    `No se pudo restaurar la selección guardada de despachos: ${error.message}`,
                    'error'
                );
            }
        };
        const exportSamDispatchDocument = async (assignments, dispatchDate, registeredBy, fileName) => {
            const XLSXModule = await import('xlsx');
            XLSX = XLSXModule.default || XLSXModule;
            const worksheet = XLSX.utils.aoa_to_sheet(
                createSamDispatchWorkbookRows(assignments, dispatchDate, registeredBy)
            );
            worksheet['!cols'] = [18, 20, 16, 16, 32, 22, 22, 32, 24, 24, 22, 24, 24]
                .map(width => ({ wch: width }));
            if (worksheet['!ref']) worksheet['!autofilter'] = { ref: worksheet['!ref'] };
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Despacho');
            XLSX.writeFile(workbook, fileName, { compression: true });
        };
        const copySamDispatchReportEmail = async report => {
            const content = createSamDispatchEmail(report);
            if (navigator.clipboard?.write && window.ClipboardItem) {
                await navigator.clipboard.write([new window.ClipboardItem({
                    'text/html': new Blob([content.html], { type: 'text/html' }),
                    'text/plain': new Blob([content.text], { type: 'text/plain' })
                })]);
                return;
            }
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(content.text);
                return;
            }
            throw new Error('El navegador no permite copiar al portapapeles desde esta página.');
        };
        const renderSamDispatchReports = () => {
            samDispatchReportBatches = groupSamDispatchReports(samDispatchData?.despachos || []);
            document.getElementById('sam-dispatch-reports-body').innerHTML = samDispatchReportBatches.length
                ? samDispatchReportBatches.map(report => `<tr>
                    <td>${window.escapeHtml(report.fechaLote || '—')}</td>
                    <td>${window.escapeHtml(report.regionales.join(', ') || 'Sin regional')}</td>
                    <td>${report.records.length.toLocaleString('es-CO')}</td>
                    <td>${window.escapeHtml(report.usuarios.join(', ') || '—')}</td>
                    <td>
                        <button type="button" class="btn-secondary" data-sam-dispatch-report-download
                            data-report-id="${window.escapeHtml(report.reportKey)}">Descargar Excel</button>
                        <button type="button" class="btn-secondary" data-sam-dispatch-report-email
                            data-report-id="${window.escapeHtml(report.reportKey)}">Copiar correo</button>
                    </td>
                </tr>`).join('')
                : '<tr><td colspan="5">Todavía no hay reportes de despachos guardados.</td></tr>';
        };
        const renderSamDispatchHistory = () => {
            const history = samDispatchData.historialDespachos || [];
            samDispatchHistoryRows = history;
            const visibleHistory = filterAndSortSamDispatchRows(
                history,
                'history',
                record => [
                    record.sol, record.regional, record.cliente, record.estadoSol, record.imei,
                    record.modelo, formatSamDispatchDate(record.fechaRegistro),
                    formatSamDispatchDate(record.fechaDespacho), record.registradoPor
                ],
                (record, key) => key === 'fechaDespacho'
                    ? record.fechaDespacho
                    : key === 'fechaRegistro'
                        ? record.fechaRegistro
                    : record[key]
            );
            updateSamDispatchSortButtons('history');
            samDispatchHistoryPageCount = Math.max(
                1,
                Math.ceil(visibleHistory.length / samDispatchHistoryPageSize)
            );
            samDispatchHistoryPage = Math.min(samDispatchHistoryPage, samDispatchHistoryPageCount - 1);
            const pageStart = samDispatchHistoryPage * samDispatchHistoryPageSize;
            const pageHistory = visibleHistory.slice(pageStart, pageStart + samDispatchHistoryPageSize);
            document.getElementById('samm-dispatch-history-body').innerHTML = visibleHistory.length
                ? pageHistory.map(record => `<tr>
                    <td>${window.escapeHtml(record.sol)}</td>
                    <td>${window.escapeHtml(record.regional || '')}</td>
                    <td>${window.escapeHtml(record.cliente || '')}</td>
                    <td>${window.escapeHtml(samOtsStatusLabel(record.estadoSol))}</td>
                    <td>${window.escapeHtml(formatSamDispatchDate(record.fechaRegistro))}</td>
                    <td>${window.escapeHtml(record.imei || 'Sin IMEI asociado')}</td>
                    <td>${window.escapeHtml(record.modelo || '')}</td>
                    <td>${window.escapeHtml(formatSamDispatchDate(record.fechaDespacho))}</td>
                    <td>${window.escapeHtml(record.registradoPor || '')}</td>
                </tr>`).join('')
                : `<tr><td colspan="9">${history.length
                    ? 'No hay coincidencias en el historial.'
                    : 'No hay SOL despachadas ni equipos registrados.'}</td></tr>`;
            document.getElementById('samm-dispatch-history-page-info').textContent =
                `Mostrando ${visibleHistory.length ? pageStart + 1 : 0}–${Math.min(
                    pageStart + samDispatchHistoryPageSize,
                    visibleHistory.length
                )} de ${visibleHistory.length} SOL únicas · Página ${samDispatchHistoryPage + 1} de ${samDispatchHistoryPageCount}`;
            document.getElementById('samm-dispatch-history-previous').disabled =
                samDispatchHistoryPage === 0 || samDispatchSubmitting;
            document.getElementById('samm-dispatch-history-next').disabled =
                samDispatchHistoryPage >= samDispatchHistoryPageCount - 1 || samDispatchSubmitting;
        };
        const getSamEquipmentOptions = (key, selectedId = '') => {
            const claimedByOthers = new Set([...selectedSamOts.entries()]
                .filter(([otherKey]) => otherKey !== key)
                .map(([, assignment]) => assignment.idEquipo)
                .filter(Boolean));
            return (samDispatchData?.equiposDisponibles || []).filter(item =>
                item.id === selectedId || !claimedByOthers.has(item.id)
            );
        };
        const getSamEquipmentSuggestions = (assignment, key) => {
            const query = String(assignment.query || '').trim();
            if (!query) return '';
            const digits = query.replace(/\D/g, '');
            const normalizedQuery = query.toLocaleLowerCase('es');
            if (digits.length < 3 && normalizedQuery.length < 2) {
                return '<p class="samm-imei-hint">Escribe al menos 3 dígitos; los últimos 6 del IMEI funcionan mejor.</p>';
            }
            const matches = getSamEquipmentOptions(key, assignment.idEquipo).filter(item => {
                const imei = String(item.imei || '');
                const model = String(item.modelo || '').toLocaleLowerCase('es');
                return digits
                    ? (digits.length >= 6 ? imei.endsWith(digits) : imei.includes(digits))
                    : model.includes(normalizedQuery);
            });
            if (!matches.length) return '<p class="samm-imei-hint">No hay equipos disponibles que coincidan.</p>';
            const visibleMatches = matches.slice(0, 8);
            return `<div class="samm-imei-suggestion-list" role="listbox" aria-label="Equipos coincidentes">
                ${visibleMatches.map(item => `<button type="button" role="option" class="samm-imei-suggestion"
                    data-samm-imei-pick data-ott="${window.escapeHtml(assignment.record.ott)}"
                    data-sol="${window.escapeHtml(assignment.record.sol)}" data-equipment-id="${window.escapeHtml(item.id)}">
                    <strong>${window.escapeHtml(item.imei)}</strong>
                    <span>${window.escapeHtml(item.modelo || 'Modelo sin dato')}${item.ubicacionSam ? ` · ${window.escapeHtml(item.ubicacionSam)}` : ''}</span>
                </button>`).join('')}
            </div>${matches.length > visibleMatches.length
                ? `<p class="samm-imei-hint">Hay ${matches.length} coincidencias; afina los últimos dígitos.</p>`
                : ''}`;
        };
        const renderSamDispatchSelection = () => {
            const approved = getApprovedSamOts();
            const approvedKeys = new Set(approved.map(samOtsKey));
            let removedSelections = false;
            for (const key of selectedSamOts.keys()) {
                if (!approvedKeys.has(key)) {
                    selectedSamOts.delete(key);
                    removedSelections = true;
                }
            }
            if (removedSelections) persistSamDispatchSelection();
            const visibleApproved = filterAndSortSamDispatchRows(
                approved,
                'approved',
                record => [
                    record.ott, record.sol, record.cliente, record.fechaRegistro, record.regional, record.ciudad,
                    record.tipoServicio, record.estadoOt, record.estadoSol
                ],
                (record, key) => key === 'regional'
                    ? [record.regional, record.ciudad].filter(Boolean).join(' / ')
                    : record[key]
            );
            updateSamDispatchSortButtons('approved');
            document.getElementById('samm-dispatch-status-summary').textContent =
                `Pendientes: ${approved.length} · SOL despachadas/gestionadas: ${getManagedSamSolKeys().size}`;
            const pageCount = Math.max(1, Math.ceil(visibleApproved.length / samOtsPageSize));
            samOtsPage = Math.min(samOtsPage, pageCount - 1);
            const pageStart = samOtsPage * samOtsPageSize;
            const pageRecords = visibleApproved.slice(pageStart, pageStart + samOtsPageSize);
            document.getElementById('samm-approved-body').innerHTML = visibleApproved.length
                ? pageRecords.map(record => {
                    const selected = selectedSamOts.has(samOtsKey(record));
                    return `<tr>
                        <td>${window.escapeHtml(record.ott)}</td>
                        <td>${window.escapeHtml(record.sol)}</td>
                        <td>${window.escapeHtml(record.cliente || '')}</td>
                        <td>${window.escapeHtml(formatSamDispatchDate(record.fechaRegistro))}</td>
                        <td>${window.escapeHtml([record.regional, record.ciudad].filter(Boolean).join(' / '))}</td>
                        <td>${window.escapeHtml(record.tipoServicio || '')}</td>
                        <td>Aprobada</td>
                        <td><input type="checkbox" class="samm-dispatch-checkbox" data-samm-dispatch-select
                            data-ott="${window.escapeHtml(record.ott)}" data-sol="${window.escapeHtml(record.sol)}"
                            aria-label="Seleccionar OTT ${window.escapeHtml(record.ott)}, SOL ${window.escapeHtml(record.sol)}"
                            ${selected ? 'checked' : ''} ${samDispatchSubmitting ? 'disabled' : ''}></td>
                    </tr>`;
                }).join('')
                : `<tr><td colspan="8">${samDispatchTableState.approved.query
                    ? 'No hay coincidencias en las OT/SOL pendientes.'
                    : approved.length
                        ? 'No hay OT/SOL pendientes.'
                        : samDispatchData?.fuenteTieneFilas
                            ? 'No hay OTs con Estado OT Aprobada y Estado SOL Aprobado pendientes de gestionar.'
                            : 'Pega el reporte SAMM en Pegar_GestionOts y actualiza.'}</td></tr>`;

            document.getElementById('samm-approved-previous').disabled =
                samOtsPage === 0 || samDispatchSubmitting;
            document.getElementById('samm-approved-next').disabled =
                samOtsPage >= pageCount - 1 || samDispatchSubmitting;
            document.getElementById('samm-approved-page-info').textContent =
                `Mostrando ${visibleApproved.length ? pageStart + 1 : 0}–${Math.min(pageStart + samOtsPageSize, visibleApproved.length)} de ${visibleApproved.length} · Página ${samOtsPage + 1} de ${pageCount}`;

            const assignments = [...selectedSamOts.entries()].map(([key, assignment]) => ({
                key,
                ...assignment,
                equipment: (samDispatchData?.equiposDisponibles || [])
                    .find(item => item.id === assignment.idEquipo)
            }));
            const visibleAssignments = filterAndSortSamDispatchRows(
                assignments,
                'assignment',
                assignment => [
                    assignment.record.sol, assignment.record.cliente, assignment.record.puesto,
                    assignment.record.regional, assignment.linea, assignment.equipment?.imei,
                    assignment.equipment?.modelo, assignment.query
                ],
                (assignment, key) => key === 'imei'
                    ? assignment.equipment?.imei || ''
                    : key === 'sol'
                        ? assignment.record[key]
                    : key === 'cliente'
                        ? assignment.record.cliente
                        : key === 'regional'
                            ? assignment.record.regional
                        : key === 'linea'
                            ? assignment.linea
                        : assignment.record[key]
            );
            updateSamDispatchSortButtons('assignment');
            document.getElementById('samm-assignment-body').innerHTML = visibleAssignments.length
                ? visibleAssignments.map(assignment => {
                    const { key, record, equipment } = assignment;
                    return `<tr>
                        <td>${window.escapeHtml(record.sol)}</td>
                        <td>${window.escapeHtml(record.cliente || '')}</td>
                        <td>${window.escapeHtml(record.puesto || record.motivoServicio || '—')}</td>
                        <td>${window.escapeHtml(record.regional || '—')}</td>
                        <td><input type="text" class="samm-dispatch-line" data-samm-dispatch-line
                            data-ott="${window.escapeHtml(record.ott)}" data-sol="${window.escapeHtml(record.sol)}"
                            value="${window.escapeHtml(assignment.linea || '')}"
                            placeholder="Número o Tiene" maxlength="100"
                            aria-label="Línea asignada para SOL ${window.escapeHtml(record.sol)}"
                            ${samDispatchSubmitting ? 'disabled' : ''}></td>
                        <td>
                            <input type="search" class="samm-imei-search" data-samm-imei-search
                                data-ott="${window.escapeHtml(record.ott)}" data-sol="${window.escapeHtml(record.sol)}"
                                value="${window.escapeHtml(assignment.query || (equipment
                                    ? `${equipment.imei} · ${equipment.modelo || 'Modelo sin dato'}`
                                    : ''))}"
                                placeholder="Últimos 6 dígitos del IMEI" inputmode="numeric" autocomplete="off"
                                aria-label="Buscar IMEI para SOL ${window.escapeHtml(record.sol)}"
                                ${samDispatchSubmitting ? 'disabled' : ''}>
                            <div data-samm-imei-suggestions aria-live="polite">${getSamEquipmentSuggestions(assignment, key)}</div>
                            ${assignment.error ? `<p class="samm-assignment-error">${window.escapeHtml(assignment.error)}</p>` : ''}
                        </td>
                        <td><button type="button" class="btn-secondary samm-assignment-remove"
                            data-samm-assignment-remove data-ott="${window.escapeHtml(record.ott)}"
                            data-sol="${window.escapeHtml(record.sol)}"
                            ${samDispatchSubmitting ? 'disabled' : ''}>Quitar</button></td>
                    </tr>`;
                }).join('')
                : '<tr><td colspan="7">Selecciona una o varias OT/SOL para crear la lista de asignación.</td></tr>';
            updateSamDispatchSubmitState();
        };
        const renderSamDispatchAnalytics = () => {
            const analytics = samDispatchData?.analytics || {};
            const formatNumber = value => value == null
                ? '—'
                : Number(value).toLocaleString('es-CO', { maximumFractionDigits: 1 });
            document.getElementById('samm-analytics-registered').textContent =
                formatNumber(analytics.solRegistradas);
            document.getElementById('samm-analytics-dispatched').textContent =
                formatNumber(analytics.solGestionadas);
            document.getElementById('samm-analytics-open').textContent =
                formatNumber(analytics.solAbiertas);
            document.getElementById('samm-analytics-average').textContent =
                formatNumber(analytics.promedioHistoricoDias);
            document.getElementById('samm-analytics-average-count').textContent =
                `${formatNumber(analytics.casosPromedioHistorico)} SOL abiertas con fecha válida`;
            renderDashboardChart('renderSamDispatchAnalytics',
                document.getElementById('samm-dispatch-analytics-charts'), { analytics });
        };
        window.cargarSamOtsDespachos = async function() {
            const refreshButton = document.getElementById('samm-dispatch-refresh');
            refreshButton.disabled = true;
            samDispatchHistoryPage = 0;
            setSamDispatchFeedback('Actualizando OTT/SOL, detalles del reporte y equipos disponibles...');
            try {
                const response = await apiRequest({ action: 'obtener_despachos_samm' }, { cache: false });
                const result = await response.json();
                if (result.status !== 'success') {
                    throw new Error(result.message || 'No se pudieron consultar los despachos SAMM');
                }
                samDispatchData = result.data;
                document.getElementById('samm-dispatch-history-export').disabled = false;
                renderSamDispatchReports();
                if (!samDispatchSelectionRestored) restoreSamDispatchSelection();
                const availableIds = new Set((samDispatchData.equiposDisponibles || []).map(item => item.id));
                let selectionChanged = false;
                for (const assignment of selectedSamOts.values()) {
                    if (assignment.idEquipo && !availableIds.has(assignment.idEquipo)) {
                        assignment.idEquipo = '';
                        assignment.error = 'El equipo dejó de estar disponible; selecciona otro.';
                        selectionChanged = true;
                    }
                }
                if (selectionChanged) persistSamDispatchSelection();
                renderSamDispatchSelection();
                renderSamDispatchHistory();
                renderSamDispatchAnalytics();
                setSamDispatchFeedback(samDispatchData.fuenteTieneFilas
                    ? samDispatchData.detallesOttCount
                        ? `OT/SOL actualizadas. Puesto disponible para ${samDispatchData.detallesOttCoincidencias || 0} solicitudes; se conservan ${samDispatchData.detallesOttCount} detalles OTT.`
                        : 'OT/SOL actualizadas. Pega el reporte TEMP en Pegar_DetalleOTT para completar puesto/sucursal y motivo.'
                    : 'La hoja Pegar_GestionOts está lista. Pega el reporte SAMM y actualiza.');
                return true;
            } catch (error) {
                console.error('Error al cargar despachos SAMM:', error);
                const message = error.message === 'Accion no permitida'
                    ? 'La versión publicada de Apps Script aún no reconoce Despachos. Publica una nueva versión con apps-script/Code.gs; al consultarla se crearán Pegar_GestionOts, Pegar_DetalleOTT, Despachos equipos y la tabla de historial resumida por SOL dentro de Inventario Comunicaciones.'
                    : error.message;
                setSamDispatchFeedback(`No se pudieron cargar los despachos: ${message}`, true);
                window.mostrarAlerta(message, 'error');
                return false;
            } finally {
                refreshButton.disabled = false;
            }
        };
        document.getElementById('samm-dispatch-refresh').addEventListener('click', window.cargarSamOtsDespachos);
        document.getElementById('sam-dispatch-reports-body').addEventListener('click', async event => {
            const button = event.target.closest(
                '[data-sam-dispatch-report-download], [data-sam-dispatch-report-email]'
            );
            if (!button) return;
            const report = samDispatchReportBatches.find(item => item.reportKey === button.dataset.reportId);
            if (!report) {
                window.mostrarAlerta('No se encontró el reporte de despacho seleccionado. Actualiza Reportes.', 'error');
                return;
            }
            button.disabled = true;
            const feedback = document.getElementById('sam-dispatch-reports-feedback');
            try {
                if (button.hasAttribute('data-sam-dispatch-report-download')) {
                    await exportSamDispatchDocument(
                        report.records,
                        report.fechaLote,
                        report.usuarios.join(', '),
                        `Despacho_Equipos_${report.fechaLote || reportFileDate()}_${report.idLote.slice(0, 8)}.xlsx`
                    );
                    feedback.textContent = `Se descargó el reporte del ${report.fechaLote}.`;
                } else {
                    await copySamDispatchReportEmail(report);
                    feedback.textContent = 'El correo del despacho se copió al portapapeles.';
                }
            } catch (error) {
                console.error('Error al procesar el reporte de despacho:', error);
                feedback.textContent = `No se pudo completar la acción: ${error.message}`;
                window.mostrarAlerta(feedback.textContent, 'error');
            } finally {
                button.disabled = false;
            }
        });
        document.getElementById('samm-dispatch-history-export').addEventListener('click', async event => {
            const button = event.currentTarget;
            if (!samDispatchData) {
                setSamDispatchFeedback('Actualiza Despachos antes de exportar el historial.', true);
                return;
            }
            const records = [...samDispatchHistoryRows].sort((first, second) => {
                const firstRegional = String(first.regional || '').trim();
                const secondRegional = String(second.regional || '').trim();
                if (!firstRegional) return 1;
                if (!secondRegional) return -1;
                return samOtsCollator.compare(firstRegional, secondRegional) ||
                    samOtsCollator.compare(first.sol || '', second.sol || '');
            });
            const headers = [
                'SOL', 'Regional', 'Cliente', 'Estado SOL', 'Fecha registro',
                'IMEI', 'Modelo', 'Fecha despacho', 'Registrado por'
            ];
            button.disabled = true;
            try {
                const XLSXModule = await import('xlsx');
                XLSX = XLSXModule.default || XLSXModule;
                const worksheet = XLSX.utils.aoa_to_sheet([
                    headers,
                    ...records.map(record => [
                        record.sol || '',
                        record.regional || '',
                        record.cliente || '',
                        samOtsStatusLabel(record.estadoSol),
                        formatSamDispatchDate(record.fechaRegistro),
                        record.imei || '',
                        record.modelo || '',
                        formatSamDispatchDate(record.fechaDespacho),
                        record.registradoPor || ''
                    ])
                ]);
                worksheet['!cols'] = [14, 24, 34, 20, 22, 28, 22, 24, 24]
                    .map(width => ({ wch: width }));
                if (worksheet['!ref']) worksheet['!autofilter'] = { ref: worksheet['!ref'] };
                const workbook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(workbook, worksheet, 'Historial despachos');
                XLSX.writeFile(workbook, `Historial_Despachos_${reportFileDate()}.xlsx`, { compression: true });
                setSamDispatchFeedback(`Excel exportado con ${records.length.toLocaleString('es-CO')} SOL únicas del historial completo.`);
            } catch (error) {
                console.error('Error al exportar historial de despachos:', error);
                setSamDispatchFeedback(`No se pudo exportar el historial: ${error.message}`, true);
                window.mostrarAlerta(`No se pudo exportar el historial: ${error.message}`, 'error');
            } finally {
                button.disabled = !samDispatchData;
            }
        });
        document.getElementById('samm-approved-body').addEventListener('change', event => {
            const checkbox = event.target.closest('[data-samm-dispatch-select]');
            if (!checkbox || !samDispatchData || samDispatchSubmitting) return;
            const record = getApprovedSamOts().find(item =>
                item.ott === checkbox.dataset.ott && item.sol === checkbox.dataset.sol
            );
            if (!record) return;
            const key = samOtsKey(record);
            if (checkbox.checked) {
                selectedSamOts.set(key, { record, idEquipo: '', linea: '', error: '' });
            } else {
                selectedSamOts.delete(key);
            }
            persistSamDispatchSelection();
            renderSamDispatchSelection();
        });
        document.getElementById('samm-approved-previous').addEventListener('click', () => {
            if (samOtsPage > 0) {
                samOtsPage--;
                renderSamDispatchSelection();
            }
        });
        document.getElementById('samm-approved-next').addEventListener('click', () => {
            const pageCount = Math.ceil(getApprovedSamOts().length / samOtsPageSize);
            if (samOtsPage < pageCount - 1) {
                samOtsPage++;
                renderSamDispatchSelection();
            }
        });
        document.getElementById('samm-dispatch-history-previous').addEventListener('click', () => {
            if (samDispatchHistoryPage > 0) {
                samDispatchHistoryPage--;
                renderSamDispatchHistory();
            }
        });
        document.getElementById('samm-dispatch-history-next').addEventListener('click', () => {
            if (samDispatchHistoryPage < samDispatchHistoryPageCount - 1) {
                samDispatchHistoryPage++;
                renderSamDispatchHistory();
            }
        });
        document.getElementById('samm-equipment-dispatches').addEventListener('input', event => {
            const filter = event.target.closest('[data-samm-table-filter]');
            if (filter) {
                const tableName = filter.dataset.sammTableFilter;
                samDispatchTableState[tableName].query = filter.value;
                if (tableName === 'approved') {
                    samOtsPage = 0;
                    renderSamDispatchSelection();
                } else if (tableName === 'assignment') {
                    renderSamDispatchSelection();
                } else if (tableName === 'history') {
                    samDispatchHistoryPage = 0;
                    renderSamDispatchHistory();
                }
                return;
            }

            const search = event.target.closest('[data-samm-imei-search]');
            const lineInput = event.target.closest('[data-samm-dispatch-line]');
            if (lineInput && !samDispatchSubmitting) {
                const assignment = selectedSamOts.get(`${lineInput.dataset.ott}\u0000${lineInput.dataset.sol}`);
                if (!assignment) return;
                assignment.linea = lineInput.value;
                persistSamDispatchSelection();
                return;
            }
            if (!search || samDispatchSubmitting) return;
            const key = `${search.dataset.ott}\u0000${search.dataset.sol}`;
            const assignment = selectedSamOts.get(key);
            if (!assignment) return;
            assignment.query = search.value;
            assignment.idEquipo = '';
            assignment.error = '';
            persistSamDispatchSelection();
            const row = search.closest('tr');
            row.querySelector('[data-samm-imei-suggestions]').innerHTML =
                getSamEquipmentSuggestions(assignment, key);
            updateSamDispatchSubmitState();
        });
        document.getElementById('samm-equipment-dispatches').addEventListener('focusin', event => {
            const search = event.target.closest('[data-samm-imei-search]');
            if (!search) return;
            const assignment = selectedSamOts.get(`${search.dataset.ott}\u0000${search.dataset.sol}`);
            if (assignment?.idEquipo && !assignment.query) search.select();
        });
        document.getElementById('samm-equipment-dispatches').addEventListener('change', event => {
            const sortField = event.target.closest('[data-samm-table-sort-field]');
            if (!sortField) return;
            const tableName = sortField.dataset.sammTableSortField;
            const [sortKey, sortMode] = sortField.value.split('|');
            samDispatchTableState[tableName].sortKey = sortKey;
            samDispatchTableState[tableName].sortMode = sortMode;
            samDispatchTableState[tableName].sortDirection = 1;
            if (tableName === 'approved') {
                samOtsPage = 0;
                renderSamDispatchSelection();
            } else if (tableName === 'assignment') {
                renderSamDispatchSelection();
            } else if (tableName === 'history') {
                samDispatchHistoryPage = 0;
                renderSamDispatchHistory();
            }
        });
        document.getElementById('samm-equipment-dispatches').addEventListener('keydown', event => {
            if (event.key === 'Enter' && event.target.matches('[data-samm-imei-search], [data-samm-table-filter]')) {
                event.preventDefault();
            }
        });
        document.getElementById('samm-assignment-body').addEventListener('click', event => {
            const suggestion = event.target.closest('[data-samm-imei-pick]');
            if (suggestion && !samDispatchSubmitting) {
                const key = `${suggestion.dataset.ott}\u0000${suggestion.dataset.sol}`;
                const assignment = selectedSamOts.get(key);
                const equipment = getSamEquipmentOptions(key).find(item =>
                    item.id === suggestion.dataset.equipmentId
                );
                if (assignment && equipment) {
                    assignment.idEquipo = equipment.id;
                    assignment.query = '';
                    assignment.error = '';
                    persistSamDispatchSelection();
                    renderSamDispatchSelection();
                }
                return;
            }
            const button = event.target.closest('[data-samm-assignment-remove]');
            if (!button || samDispatchSubmitting) return;
            selectedSamOts.delete(`${button.dataset.ott}\u0000${button.dataset.sol}`);
            persistSamDispatchSelection();
            renderSamDispatchSelection();
        });
        document.getElementById('samm-equipment-dispatches').addEventListener('click', event => {
            const sortButton = event.target.closest('[data-samm-sort-table]');
            if (!sortButton) return;
            const tableName = sortButton.dataset.sammSortTable;
            samDispatchTableState[tableName].sortDirection =
                sortButton.dataset.sammTableSortDirection === 'asc' ? 1 : -1;
            if (tableName === 'approved') {
                samOtsPage = 0;
                renderSamDispatchSelection();
            } else if (tableName === 'assignment') {
                renderSamDispatchSelection();
            } else if (tableName === 'history') {
                samDispatchHistoryPage = 0;
                renderSamDispatchHistory();
            }
        });
        document.getElementById('samm-dispatch-form').addEventListener('submit', async event => {
            event.preventDefault();
            const assignments = [...selectedSamOts.entries()];
            if (samDispatchSubmitting || !assignments.length ||
                assignments.some(([, assignment]) => !assignment.idEquipo)) return;

            samDispatchSubmitting = true;
            document.getElementById('samm-dispatch-refresh').disabled = true;
            renderSamDispatchSelection();
            setSamDispatchFeedback(`Registrando ${assignments.length} asignación${assignments.length === 1 ? '' : 'es'}...`);
            let succeeded = 0;
            const successfulAssignments = [];
            const failedAssignments = [];
            const batchId = window.crypto?.randomUUID
                ? window.crypto.randomUUID()
                : `sam-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
            const batchDate = reportFileDate();
            const registeredBy = sessionStorage.getItem('g4sLoggedUser') || '';
            try {
                const response = await apiRequest({
                    action: 'registrar_despachos_samm',
                    idLote: batchId,
                    fechaLote: batchDate,
                    asignaciones: assignments.map(([, assignment]) => ({
                        ott: assignment.record.ott,
                        sol: assignment.record.sol,
                        idEquipo: assignment.idEquipo,
                        linea: assignment.linea || '',
                        puesto: assignment.record.puesto || ''
                    }))
                });
                const result = await response.json();
                if (result.status !== 'success') {
                    throw new Error(result.message || 'No se pudieron registrar las asignaciones');
                }
                if (!Array.isArray(result.data?.resultados) ||
                    result.data.resultados.length !== assignments.length) {
                    throw new Error('La respuesta del servidor no coincide con las asignaciones enviadas.');
                }
                assignments.forEach(([key, assignment], index) => {
                    const outcome = result.data.resultados[index];
                    if (outcome.status === 'success') {
                        selectedSamOts.delete(key);
                        successfulAssignments.push({
                            record: assignment.record,
                            equipment: (samDispatchData?.equiposDisponibles || [])
                                .find(item => item.id === assignment.idEquipo),
                            dispatch: outcome.data || {},
                            linea: assignment.linea || ''
                        });
                        succeeded++;
                    } else {
                        const message = outcome.message || 'No se pudo registrar el despacho';
                        assignment.error = message;
                        failedAssignments.push({ assignment, message });
                    }
                });
                persistSamDispatchSelection();
            } catch (error) {
                console.error('Error al registrar el lote de despachos SAMM:', error);
                assignments.forEach(([, assignment]) => {
                    assignment.error = error.message;
                    failedAssignments.push({ assignment, message: error.message });
                });
            }
            renderSamDispatchSelection();

            let dispatchDocumentError = '';
            if (successfulAssignments.length) {
                try {
                    await exportSamDispatchDocument(
                        successfulAssignments,
                        batchDate,
                        registeredBy,
                        `Despacho_Equipos_${batchDate}_${batchId.slice(0, 8)}.xlsx`
                    );
                } catch (error) {
                    console.error('Error al exportar el documento de despacho:', error);
                    dispatchDocumentError = error.message;
                    window.mostrarAlerta(
                        `Los despachos se registraron, pero no se pudo generar el Excel: ${error.message}`,
                        'error'
                    );
                }
            }
            samDispatchSubmitting = false;
            document.getElementById('samm-dispatch-refresh').disabled = false;
            renderSamDispatchSelection();
            const refreshed = succeeded ? await window.cargarSamOtsDespachos() : true;
            const documentStatus = successfulAssignments.length
                ? dispatchDocumentError
                    ? ` No se pudo generar el Excel: ${dispatchDocumentError}`
                    : ' Se descargó el Excel del despacho.'
                : '';
            if (failedAssignments.length) {
                const details = failedAssignments.map(({ assignment, message }) =>
                    `${assignment.record.ott} / SOL ${assignment.record.sol}: ${message}`
                ).join(' · ');
                setSamDispatchFeedback(
                    `Se registraron ${succeeded}; ${failedAssignments.length} requieren atención.${documentStatus} ${details}`,
                    true
                );
            } else if (succeeded && refreshed) {
                setSamDispatchFeedback(
                    `Se registraron ${succeeded} asignación${succeeded === 1 ? '' : 'es'} y se actualizaron los equipos disponibles.${documentStatus}`,
                    Boolean(dispatchDocumentError)
                );
            }
        });

        const insightSettingFields = {
            consumoDias: { id: 'insight-consumption-days', minimum: 30, maximum: 365 },
            plazoProveedorDias: { id: 'insight-lead-days', minimum: 1, maximum: 365 },
            stockSeguridadDias: { id: 'insight-safety-days', minimum: 0, maximum: 180 },
            metaEntregaDias: { id: 'insight-sla-days', minimum: 1, maximum: 365 },
            sinMovimientoDias: { id: 'insight-stagnant-days', minimum: 30, maximum: 730 }
        };
        let supplierLeadTimeData = null;
        try {
            const savedSettings = JSON.parse(localStorage.getItem('g4sInventoryInsightSettings') || '{}');
            Object.entries(insightSettingFields).forEach(([key, field]) => {
                const value = Number(savedSettings[key]);
                if (Number.isInteger(value) && value >= field.minimum && value <= field.maximum) {
                    document.getElementById(field.id).value = String(value);
                }
            });
        } catch (error) {
            console.warn('No se pudieron leer los parámetros guardados del análisis:', error);
        }

        const insightNumber = value => Number(value || 0).toLocaleString('es-CO', { maximumFractionDigits: 1 });
        const insightCurrency = value => value == null
            ? 'Sin costo'
            : new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(value) || 0);
        const insightDate = value => {
            if (!value) return 'Sin salidas registradas';
            const date = value instanceof Date ? value : new Date(value);
            return Number.isNaN(date.getTime()) ? 'Fecha no disponible' : date.toLocaleDateString('es-CO');
        };
        const insightArticle = item =>
            `<strong>${window.escapeHtml(item.idArticulo || '')}</strong><small>${window.escapeHtml(item.descripcion || '')}</small>`;
        const insightEmptyRow = (columns, message) =>
            `<tr><td colspan="${columns}" class="insight-empty">${window.escapeHtml(message)}</td></tr>`;

        function renderSupplierLeadChart(series, provider) {
            const chartElement = document.getElementById('supplier-lead-chart');
            const chartStatus = document.getElementById('supplier-lead-chart-status');
            const validValues = series.filter(item => item.average != null);
            const chartTitle = provider
                ? `Promedio mensual de días de entrega para ${provider}`
                : 'Promedio mensual de días de entrega para todos los proveedores';
            chartElement.setAttribute('aria-label', chartTitle);
            chartStatus.classList.remove('is-error');
            if (!validValues.length) {
                chartElement.classList.add('is-empty');
                chartStatus.textContent = '';
            } else {
                chartElement.classList.remove('is-empty');
                chartStatus.textContent = 'Pasa el cursor sobre el área para ver el promedio y las recepciones del mes.';
            }
            renderDashboardChart('renderSupplierLeadChart', chartElement, {
                series,
                onFormatNumber: insightNumber
            });
        }

        window.renderizarTiempoEntregaProveedor = function(data) {
            supplierLeadTimeData = data || null;
            const select = document.getElementById('supplier-lead-filter');
            const selectedProvider = select.value;
            const providers = Array.isArray(data?.proveedores) ? data.proveedores : [];
            select.replaceChildren(
                new Option('Todos los proveedores', ''),
                ...providers.map(item => new Option(item.proveedor, item.proveedor))
            );
            if (providers.some(item => item.proveedor === selectedProvider)) select.value = selectedProvider;
            const provider = select.value;
            const selectedStats = providers.find(item => item.proveedor === provider);
            const summary = provider ? selectedStats : data;
            const formatDays = value => value == null ? 'Sin datos' : `${insightNumber(value)} días`;
            document.getElementById('supplier-lead-chart-title').textContent =
                provider ? `Tiempo promedio · ${provider}` : 'Promedio mensual · todos los proveedores';
            document.getElementById('supplier-lead-average').textContent = formatDays(summary?.promedioDias);
            document.getElementById('supplier-lead-median').textContent = formatDays(summary?.medianaDias);
            document.getElementById('supplier-lead-p90').textContent = formatDays(summary?.percentil90Dias);
            const waiting = Array.isArray(data?.solicitudesEnEspera) ? data.solicitudesEnEspera : [];
            const filteredWaiting = provider ? waiting.filter(item => item.proveedor === provider) : waiting;
            const receipts = Array.isArray(data?.recepcionesRecientes) ? data.recepcionesRecientes : [];
            const filteredReceipts = provider ? receipts.filter(item => item.proveedor === provider) : receipts;
            document.getElementById('supplier-lead-open').textContent =
                insightNumber(provider ? selectedStats?.abiertas : data?.abiertas);
            document.getElementById('supplier-lead-wait').textContent = provider
                ? `Espera promedio ${formatDays(selectedStats?.esperaPromedioDias)} · máxima ${formatDays(selectedStats?.esperaMaximaDias)}`
                : `Espera promedio ${formatDays(data?.esperaPromedioDias)} · máxima ${formatDays(data?.esperaMaximaDias)}`;

            const monthlyRows = Array.isArray(data?.meses) ? data.meses : [];
            const series = monthlyRows.map(month => {
                const supplierMonth = provider
                    ? month.proveedores?.find(item => item.proveedor === provider)
                    : null;
                return {
                    month: month.mes,
                    average: provider ? supplierMonth?.promedioDias ?? null : month.promedioDias,
                    count: provider ? supplierMonth?.recibidas ?? 0 : month.recibidas
                };
            });
            renderSupplierLeadChart(series, provider);

            const providerBody = document.getElementById('supplier-lead-providers');
            providerBody.innerHTML = providers.length
                ? providers.slice(0, 20).map(item => `<tr>
                    <td>${window.escapeHtml(item.proveedor)}</td>
                    <td>${insightNumber(item.recibidas)}</td>
                    <td>${formatDays(item.promedioDias)}</td>
                    <td>${formatDays(item.percentil90Dias)}</td>
                    <td>${insightNumber(item.abiertas)}</td>
                </tr>`).join('')
                : insightEmptyRow(5, 'No hay recepciones de proveedor registradas en los últimos 12 meses.');

            const waitingBody = document.getElementById('supplier-lead-waiting-list');
            waitingBody.innerHTML = filteredWaiting.length
                ? filteredWaiting.slice(0, 10).map(item => `<tr>
                    <td>${window.escapeHtml(String(item.idSolicitud || '').slice(0, 8).toUpperCase())}</td>
                    <td>${window.escapeHtml(item.proveedor || 'Sin proveedor')}</td>
                    <td>${insightDate(item.fechaSolicitud)}</td>
                    <td><strong>${insightNumber(item.diasEspera)} días</strong></td>
                </tr>`).join('')
                : insightEmptyRow(4, provider
                    ? 'Este proveedor no tiene solicitudes pendientes de recepción.'
                    : 'No hay solicitudes pendientes de recepción.');
            const receiptsBody = document.getElementById('supplier-lead-receipts-list');
            receiptsBody.innerHTML = filteredReceipts.length
                ? filteredReceipts.slice(0, 10).map(item => `<tr>
                    <td>${window.escapeHtml(String(item.idSolicitud || '').slice(0, 8).toUpperCase())}</td>
                    <td>${window.escapeHtml(item.proveedor || 'Sin proveedor')}</td>
                    <td>${insightDate(item.fechaSolicitud)}</td>
                    <td>${insightDate(item.fechaRecepcion)}</td>
                    <td><strong>${insightNumber(item.diasEntrega)} días</strong></td>
                </tr>`).join('')
                : insightEmptyRow(5, provider
                    ? 'No hay recepciones recientes de este proveedor.'
                    : 'No hay recepciones registradas en los últimos 12 meses.');
            const feedback = document.getElementById('supplier-lead-feedback');
            feedback.classList.remove('is-error');
            feedback.textContent =
                `${insightNumber(data?.recibidas)} solicitudes recibidas medidas en los últimos 12 meses · ${insightNumber(data?.proveedoresSinNombre)} solicitudes sin proveedor identificado.`;
        };
        document.getElementById('supplier-lead-filter').addEventListener('change', () => {
            if (supplierLeadTimeData) window.renderizarTiempoEntregaProveedor(supplierLeadTimeData);
        });

        window.renderizarAnaliticaInventario = function(data) {
            const parameters = data.parametros || {};
            const targetCoverageDays = Number(parameters.plazoProveedorDias) + Number(parameters.stockSeguridadDias);
            document.getElementById('insight-low-coverage').textContent =
                insightNumber(data.articulosPorDebajoCobertura);
            document.getElementById('insight-overdue-requests').textContent =
                insightNumber(data.solicitudesAbiertas?.vencidas);
            const delivery = data.cumplimientoEntrega || {};
            document.getElementById('insight-on-time-rate').textContent =
                delivery.porcentaje == null ? 'Sin datos' : `${insightNumber(delivery.porcentaje)}%`;
            const deliveryDetail = delivery.entregadas
                ? `${insightNumber(delivery.aTiempo)}/${insightNumber(delivery.entregadas)} a tiempo · mediana ${insightNumber(delivery.medianaDias)} días · P90 ${insightNumber(delivery.percentil90Dias)} días`
                : 'Sin solicitudes de cliente entregadas en los últimos 90 días';
            document.getElementById('insight-on-time-detail').textContent =
                `${deliveryDetail} · meta ${parameters.metaEntregaDias} días`;
            document.getElementById('insight-stagnant-value').textContent =
                insightCurrency(data.valorInventarioInmovilizadoConCosto);
            document.getElementById('insight-stagnant-detail').textContent =
                `${insightNumber(data.articulosSinMovimientoTotal)} referencias sin salidas en ${parameters.sinMovimientoDias} días · ${insightNumber(data.articulosSinMovimientoSinCosto)} de ellas sin costo`;

            const replenishmentRows = Array.isArray(data.reposicion) ? data.reposicion : [];
            const coverageRows = Array.isArray(data.cobertura) ? data.cobertura : [];
            const allCoverageRows = new Map(coverageRows.map(item => [item.idArticulo, item]));
            replenishmentRows.forEach(item => allCoverageRows.set(item.idArticulo, item));
            const coverageSorted = [...allCoverageRows.values()].sort((first, second) => {
                if (first.cantidadSugerida > 0 && second.cantidadSugerida <= 0) return -1;
                if (second.cantidadSugerida > 0 && first.cantidadSugerida <= 0) return 1;
                return (first.coberturaDias ?? Infinity) - (second.coberturaDias ?? Infinity);
            }).slice(0, 25);
            document.getElementById('insight-replenishment-body').innerHTML = coverageSorted.length
                ? coverageSorted.map(item => `<tr>
                    <td>${insightArticle(item)}</td>
                    <td>${insightNumber(item.stockActual)}</td>
                    <td>${insightNumber(item.consumoDiario)} u.</td>
                    <td>${item.coberturaDias == null ? 'Sin consumo' : `${insightNumber(item.coberturaDias)} días`}</td>
                    <td>${Number(item.cantidadSugerida) > 0
                        ? `<strong>${insightNumber(item.cantidadSugerida)} u.</strong>${item.valorReposicionEstimado == null ? '' : `<small>${insightCurrency(item.valorReposicionEstimado)}</small>`}`
                        : '—'}</td>
                </tr>`).join('')
                : insightEmptyRow(5, 'No hay artículos con consumo o reposición pendiente.');
            const coveragePanelHelp = document.querySelector('#insight-replenishment-body')
                ?.closest('.dashboard-panel')?.querySelector('.insight-panel-help');
            if (coveragePanelHelp) {
                coveragePanelHelp.textContent =
                    `${insightNumber(data.articulosQueRequierenReposicion)} artículos requieren reposición · ${insightNumber(data.cantidadTotalSugerida)} unidades sugeridas · objetivo ${insightNumber(targetCoverageDays)} días.`;
            }

            const openRequests = data.solicitudesAbiertas || {};
            document.getElementById('insight-request-aging-summary').textContent =
                `${insightNumber(openRequests.total)} abiertas · 0–7 días: ${insightNumber(openRequests.hasta7Dias)} · 8–14: ${insightNumber(openRequests.de8a14Dias)} · 15+: ${insightNumber(openRequests.masDe14Dias)} · vencidas: ${insightNumber(openRequests.vencidas)}.`;
            const oldestRequests = Array.isArray(openRequests.masAntiguas) ? openRequests.masAntiguas : [];
            document.getElementById('insight-old-requests-body').innerHTML = oldestRequests.length
                ? oldestRequests.map(request => `<tr>
                    <td>${window.escapeHtml(String(request.idSolicitud || '').slice(0, 8).toUpperCase())}</td>
                    <td>${window.escapeHtml(request.estado || '')}</td>
                    <td><strong>${window.escapeHtml(request.tipoSolicitud || '')}</strong><small>${window.escapeHtml(request.regional || 'Sin regional')}</small></td>
                    <td>${insightNumber(request.edadDias)} días</td>
                </tr>`).join('')
                : insightEmptyRow(4, 'No hay solicitudes abiertas.');

            const stagnantItems = Array.isArray(data.articulosSinMovimiento) ? data.articulosSinMovimiento : [];
            document.getElementById('insight-stagnant-summary').textContent =
                `${insightNumber(data.articulosSinMovimientoTotal)} referencias con stock sin salidas por ${parameters.sinMovimientoDias} días o más. Mostrando hasta 25; el valor suma solo referencias con costo registrado.`;
            document.getElementById('insight-stagnant-body').innerHTML = stagnantItems.length
                ? stagnantItems.slice(0, 25).map(item => `<tr>
                    <td>${insightArticle(item)}</td>
                    <td>${insightNumber(item.stockActual)}</td>
                    <td>${item.diasSinSalida == null ? 'Nunca' : `${insightDate(item.ultimaSalida)} · ${insightNumber(item.diasSinSalida)} días`}</td>
                    <td>${insightCurrency(item.valorEstimado)}</td>
                </tr>`).join('')
                : insightEmptyRow(4, 'No hay artículos inmovilizados con stock positivo.');

            const abcRows = Array.isArray(data.abc) ? data.abc : [];
            document.getElementById('insight-abc-summary').textContent =
                `Valor consumido: ${insightCurrency(data.valorConsumoPeriodo)} · A: ${insightCurrency(data.valorConsumoPorClase?.A)} · B: ${insightCurrency(data.valorConsumoPorClase?.B)} · C: ${insightCurrency(data.valorConsumoPorClase?.C)} · ${insightNumber(data.valorConsumoSinCosto)} artículos con consumo sin costo. Mostrando hasta 25.`;
            document.getElementById('insight-abc-body').innerHTML = abcRows.length
                ? abcRows.slice(0, 25).map(item => `<tr>
                    <td><span class="insight-class insight-class-${String(item.clasificacion || 'c').toLowerCase()}">${window.escapeHtml(item.clasificacion || '')}</span></td>
                    <td>${insightArticle(item)}</td>
                    <td>${insightCurrency(item.valorConsumo)}</td>
                    <td>${insightNumber(item.acumulado)}%</td>
                </tr>`).join('')
                : insightEmptyRow(4, 'No hay consumo valorizado en el periodo.');
            window.renderizarTiempoEntregaProveedor(data.tiempoEntregaProveedor || {});
        };

        window.cargarAnaliticaInventario = async function() {
            const button = document.getElementById('btn-inventory-insights-refresh');
            const feedback = document.getElementById('inventory-insights-feedback');
            const settings = {};
            Object.entries(insightSettingFields).forEach(([key, field]) => {
                settings[key] = Number(document.getElementById(field.id).value);
            });
            const invalidSetting = Object.entries(insightSettingFields).find(([key, field]) =>
                !Number.isInteger(settings[key]) || settings[key] < field.minimum || settings[key] > field.maximum
            );
            if (invalidSetting) {
                const field = insightSettingFields[invalidSetting[0]];
                feedback.textContent = `Revisa el parámetro: debe ser un número entero entre ${field.minimum} y ${field.maximum}.`;
                feedback.classList.add('is-error');
                return;
            }
            button.disabled = true;
            feedback.classList.remove('is-error');
            feedback.textContent = 'Calculando cobertura, solicitudes y consumo...';
            try {
                try {
                    localStorage.setItem('g4sInventoryInsightSettings', JSON.stringify(settings));
                } catch (storageError) {
                    console.warn('No se pudieron guardar los parámetros del análisis:', storageError);
                }
                const response = await apiRequest({ action: 'obtener_analitica_inventario', ...settings });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo calcular la analítica');
                const data = result.data || {};
                window.renderizarAnaliticaInventario(data);
                feedback.textContent =
                    `Análisis actualizado · consumo ${settings.consumoDias} días · solicitudes entregadas evaluadas en los últimos 90 días.`;
                return data;
            } catch (error) {
                console.error('No se pudo cargar el análisis de inventario:', error);
                feedback.textContent = `No se pudo actualizar el análisis: ${error.message}. Si el servicio indica que la acción no está permitida, actualiza y despliega apps-script/Code.gs.`;
                feedback.classList.add('is-error');
                return null;
            } finally {
                button.disabled = false;
            }
        };

        const monthlyExpenseCurrency = new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            maximumFractionDigits: 0
        });
        let monthlyExpenseData = { meses: [], detalle: [], accesoriosSinCosto: [], costosReparacion: [], permisos: {} };
        let canEditRepairCosts = false;

        const monthlyExpenseMonthLabel = monthKey => {
            const date = new Date(`${monthKey}-01T12:00:00`);
            return Number.isNaN(date.getTime())
                ? monthKey
                : new Intl.DateTimeFormat('es-CO', { month: 'short', year: 'numeric' }).format(date);
        };

        const monthlyExpenseMovementDate = value => {
            if (!value) return '—';
            const date = value instanceof Date ? value : new Date(value);
            return Number.isNaN(date.getTime())
                ? String(value)
                : new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
        };

        const monthlyExpenseMovementTable = (movements, contextual = false) => {
            if (!movements.length) return '<p>No hay movimientos registrados para esta sección.</p>';
            const rows = movements.map(movement => {
                const values = [
                    monthlyExpenseMovementDate(movement.fecha),
                    movement.idTransaccion || '—',
                    movement.tipoMovimiento || '—',
                    Number(movement.cantidad || 0).toLocaleString('es-CO'),
                    contextual ? movement.destino || 'Sin clasificación' : movement.tercero || '—',
                    movement.entregadoA || '—',
                    movement.regional || '—',
                    movement.registradoPor || '—',
                    movement.estado || '—',
                    movement.motivo || '—'
                ];
                return `<tr>${values.map((value, index) =>
                    `<td${index === 1 || index === 9 ? ` title="${window.escapeHtml(value)}"` : ''}>${window.escapeHtml(value)}</td>`
                ).join('')}</tr>`;
            }).join('');
            return `<div class="table-wrap"><table>
                <thead><tr><th>Fecha</th><th>ID movimiento</th><th>Tipo</th><th>Unidades</th><th>${contextual ? 'Destino registrado' : 'Proveedor / tercero'}</th><th>Entregado a</th><th>Regional</th><th>Registrado por</th><th>Estado</th><th>Motivo</th></tr></thead>
                <tbody>${rows}</tbody>
            </table></div>`;
        };

        function openMonthlyExpenseJustification(item) {
            const detailWindow = window.open('', '_blank');
            if (!detailWindow) {
                window.mostrarAlerta('El navegador bloqueó la pestaña de justificación. Permite ventanas emergentes para consultar el detalle.', 'error');
                return;
            }
            const sources = Array.isArray(item.movimientosContabilizados) ? item.movimientosContabilizados : [];
            const related = Array.isArray(item.movimientosRelacionados) ? item.movimientosRelacionados : [];
            const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Justificación ${window.escapeHtml(item.idArticulo || '')}</title>
                <style>
                    *{box-sizing:border-box}body{margin:0;padding:28px;background:#f1f5f9;color:#172033;font:15px/1.5 system-ui,sans-serif}
                    main{max-width:1500px;margin:auto}.card{margin:18px 0;padding:22px;border:1px solid #dbe3ee;border-radius:14px;background:white;box-shadow:0 5px 18px #0f172a0c}
                    h1{margin:0 0 6px;color:#0f172a;font-size:1.65rem;letter-spacing:-.02em}h2{margin:0 0 14px;color:#1e293b;font-size:1.1rem}
                    p{color:#475569}.table-wrap{overflow:auto;border:1px solid #dbe3ee;border-radius:10px}
                    table{width:100%;min-width:1450px;table-layout:fixed;border-collapse:separate;border-spacing:0;font-size:.84rem}
                    th,td{padding:11px 12px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:middle}
                    th{position:sticky;top:0;z-index:1;background:#172033;color:#fff;font-size:.75rem;font-weight:700;letter-spacing:.02em;white-space:nowrap}
                    th:first-child{border-top-left-radius:9px}th:last-child{border-top-right-radius:9px}
                    tbody tr:nth-child(even){background:#f8fafc}tbody tr:hover{background:#eff6ff}
                    tbody tr:last-child td{border-bottom:0}
                    th:nth-child(1),td:nth-child(1){width:145px;white-space:nowrap}
                    th:nth-child(2),td:nth-child(2){width:190px}
                    td:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,monospace;font-size:.78rem}
                    th:nth-child(3),td:nth-child(3){width:135px;white-space:nowrap}
                    th:nth-child(4),td:nth-child(4){width:90px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
                    th:nth-child(5),td:nth-child(5){width:155px}
                    th:nth-child(6),td:nth-child(6){width:145px}
                    th:nth-child(7),td:nth-child(7){width:140px}
                    th:nth-child(8),td:nth-child(8){width:155px}
                    th:nth-child(9),td:nth-child(9){width:110px;white-space:nowrap}
                    td:nth-child(5),td:nth-child(6),td:nth-child(7),td:nth-child(8),td:nth-child(10){overflow-wrap:anywhere}
                    .notice{padding:14px 16px;border:1px solid #fcd34d;border-left:4px solid #d97706;border-radius:8px;background:#fffbeb;color:#78350f}
                    @media(max-width:600px){body{padding:14px}.card{padding:14px}h1{font-size:1.4rem}}
                    @media print{body{padding:0;background:white}.card{box-shadow:none;break-inside:avoid}.table-wrap{overflow:visible}table{min-width:0;font-size:8pt}th,td{padding:5px}}
                </style></head><body><main>
                    <h1>Justificación de unidades</h1>
                    <p>${window.escapeHtml(item.referencia || 'Accesorio')} · SKU <strong>${window.escapeHtml(item.idArticulo || '—')}</strong> · ${window.escapeHtml(monthlyExpenseMonthLabel(item.periodo))}</p>
                    <section class="card"><h2>Movimientos que componen las unidades reportadas (${Number(item.cantidad || 0).toLocaleString('es-CO')})</h2>
                        ${monthlyExpenseMovementTable(sources)}
                        ${!sources.length ? '<p>No hay evidencia de movimientos disponible. Actualiza y despliega la versión actual de apps-script/Code.gs para incluirla.</p>' : ''}
                    </section>
                    <section class="card"><h2>Otros movimientos del mismo SKU en el mes</h2>
                        <p>Estos movimientos muestran salidas o usos registrados en el mes; son contexto de inventario y no se asignan a las entradas de esta fila ni a un lote específico.</p>
                        ${monthlyExpenseMovementTable(related, true)}
                    </section>
                    <p class="notice">El inventario es compartido: el sistema no relaciona cada salida con una entrada específica. “Backup” o “reserva” solo se identifica cuando el motivo del movimiento lo indica expresamente; no se infiere del saldo.</p>
                </main></body></html>`;
            detailWindow.document.open();
            detailWindow.document.write(html);
            detailWindow.document.close();
            detailWindow.focus();
        }

        function renderMonthlyExpenseReport() {
            const monthSelect = document.getElementById('monthly-expense-month-filter');
            const months = monthlyExpenseData.meses || [];
            const previous = monthSelect.value;
            const selected = months.some(month => month.monthKey === previous)
                ? previous
                : months.at(-1)?.monthKey || '';
            monthSelect.innerHTML = months.length
                ? months.map(month => `<option value="${window.escapeHtml(month.monthKey)}">${window.escapeHtml(monthlyExpenseMonthLabel(month.monthKey))}</option>`).join('')
                : '<option value="">Sin gastos registrados</option>';
            monthSelect.disabled = !months.length;
            monthSelect.value = selected;

            const month = months.find(item => item.monthKey === selected);
            const originFilter = document.getElementById('monthly-expense-origin-filter');
            const selectedOrigin = originFilter.value;
            canEditRepairCosts = Boolean(
                monthlyExpenseData.permisos?.puedeEditarCostosReparacion || canReconcileInventory
            );
            document.getElementById('monthly-expense-table-title').textContent =
                month ? `Detalle · ${monthlyExpenseMonthLabel(month.monthKey)}` : 'Detalle del mes seleccionado';
            const details = (monthlyExpenseData.detalle || []).filter(item => item.periodo === selected);
            const accessoryDetails = details.filter(item => item.categoria === 'accesorio');
            const origins = [...new Set(accessoryDetails.map(item => item.origenGasto || 'Entrada registrada'))].sort((a, b) => a.localeCompare(b, 'es'));
            originFilter.innerHTML = `<option value="">Todos los orígenes</option>${origins.map(origin =>
                `<option value="${window.escapeHtml(origin)}">${window.escapeHtml(origin)}</option>`
            ).join('')}`;
            originFilter.disabled = !origins.length;
            originFilter.value = origins.includes(selectedOrigin) ? selectedOrigin : '';
            const filteredAccessoryDetails = accessoryDetails.filter(item =>
                !originFilter.value || (item.origenGasto || 'Entrada registrada') === originFilter.value
            );
            const missingAccessories = (monthlyExpenseData.accesoriosSinCosto || [])
                .filter(item => item.periodo === selected);
            const filteredAmount = filteredAccessoryDetails.reduce((total, item) => total + (Number(item.valorTotal) || 0), 0);
            const filteredUnits = filteredAccessoryDetails.reduce((total, item) => total + (Number(item.cantidad) || 0), 0);
            document.getElementById('monthly-expense-export').disabled = !filteredAccessoryDetails.length;
            document.getElementById('monthly-expense-filter-total').textContent =
                `Total: ${monthlyExpenseCurrency.format(filteredAmount)} · ${filteredUnits.toLocaleString('es-CO')} unidades`;
            document.getElementById('monthly-expense-total').textContent =
                monthlyExpenseCurrency.format(Number(month?.accesorios) || 0);
            document.getElementById('monthly-expense-accessory-units').textContent =
                Number(month?.accesoriosUnidades || 0).toLocaleString('es-CO');
            document.getElementById('monthly-expense-repair-glass-units').textContent =
                Number(month?.vidriosPorReparacionUnidades || 0).toLocaleString('es-CO');
            document.getElementById('monthly-expense-missing-units').textContent =
                Number(month?.accesoriosSinCosto || 0).toLocaleString('es-CO');

            renderDashboardChart('renderMonthlyExpenseChart', document.getElementById('monthly-expense-chart'), {
                rows: months.map(item => ({
                    mes: monthlyExpenseMonthLabel(item.monthKey),
                    accesorios: Number(item.accesorios) || 0,
                    total: Number(item.accesorios) || 0
                })),
                showRepairs: false
            });
            renderDashboardChart('renderExpenseDetailsChart', document.getElementById('monthly-expense-details-chart'), {
                rows: [...filteredAccessoryDetails.reduce((items, item) => {
                    const key = item.idArticulo || item.referencia;
                    const current = items.get(key) || {
                        categoria: 'accesorio',
                        concepto: item.idArticulo ? `${item.referencia} · ${item.idArticulo}` : item.referencia,
                        valor: 0
                    };
                    current.valor += Number(item.valorTotal) || 0;
                    items.set(key, current);
                    return items;
                }, new Map()).values()]
            });

            const tbody = document.getElementById('monthly-expense-table-body');
            tbody.innerHTML = filteredAccessoryDetails.length
                ? filteredAccessoryDetails.map(item => `<tr>
                    <td data-label="SKU"><strong>${window.escapeHtml(item.idArticulo || '—')}</strong></td>
                    <td data-label="Accesorio">${window.escapeHtml(item.referencia)}</td>
                    <td data-label="Unidades">${Number(item.cantidad).toLocaleString('es-CO')}</td>
                    <td data-label="Origen de unidades">${window.escapeHtml(item.origenGasto || 'Entrada registrada')}</td>
                    <td data-label="Costo actual catálogo">${Number(item.costoUnitario) > 0 ? monthlyExpenseCurrency.format(item.costoUnitario) : 'Sin costo'}</td>
                    <td data-label="Subtotal estimado">${Number(item.costoUnitario) > 0 ? monthlyExpenseCurrency.format(item.valorTotal) : 'Pendiente de valoración'}</td>
                    <td data-label="Origen del costo">${item.fuenteCosto === 'catalogo_actual' ? 'Costo actual del catálogo' : 'Sin costo registrado'}</td>
                    <td data-label="Justificación"><button type="button" class="btn-secondary monthly-expense-justification" data-expense-justification="${monthlyExpenseData.detalle.indexOf(item)}">Ver justificación</button></td>
                </tr>`).join('')
                : `<tr><td colspan="8" class="insight-empty">${accessoryDetails.length
                    ? 'No hay registros para el origen seleccionado.'
                    : 'No hay entradas ni vidrios por reparación durante este mes.'}</td></tr>`;

            const missingCount = Number(month?.accesoriosSinCosto || 0);
            const missing = document.getElementById('monthly-expense-missing-costs');
            missing.classList.toggle('is-error', missingCount > 0);
            const missingMessage = missingCount
                ? `${missingCount} registro(s) de accesorios sin costo se excluyen del total estimado.`
                : 'Las entradas y vidrios por reparación se valoran con el costo actual del catálogo.';
            const missingCostRows = [
                ...missingAccessories.map(item => `<li><span><strong>${window.escapeHtml(item.idArticulo || item.referencia)}</strong> · ${Number(item.unidades).toLocaleString('es-CO')} accesorios</span>${canManageCatalog && item.idArticulo ? ` <button type="button" class="btn-secondary" data-configure-accessory-cost="${window.escapeHtml(item.idArticulo)}">Completar costo</button>` : ''}</li>`),
            ];
            missing.innerHTML = `${window.escapeHtml(missingMessage)}${missingCostRows.length ? `<ul class="monthly-expense-missing-list">${missingCostRows.join('')}</ul>` : ''}`;

            const repairCostForm = document.getElementById('repair-cost-form');
            repairCostForm.hidden = !canEditRepairCosts;
            document.getElementById('repair-cost-permission-note').textContent = canEditRepairCosts
                ? 'Puedes crear tarifas o seleccionar una existente para actualizarla.'
                : 'Solo administradores pueden crear o modificar tarifas. Si necesitas cambiar una, solicita apoyo a un administrador.';
            const repairCostBody = document.getElementById('repair-cost-table-body');
            repairCostBody.innerHTML = monthlyExpenseData.costosReparacion.length
                ? monthlyExpenseData.costosReparacion.map(item => `<tr>
                    <td>${window.escapeHtml(item.danoReparacion)}</td>
                    <td>${Number(item.costoUnitario) > 0 ? monthlyExpenseCurrency.format(item.costoUnitario) : 'Sin tarifa'}</td>
                    <td>${Number(item.equiposDevueltos).toLocaleString('es-CO')}</td>
                    <td>${canEditRepairCosts ? `<button type="button" class="btn-secondary" data-repair-cost-edit="${window.escapeHtml(item.danoReparacion)}" data-repair-cost-amount="${Number(item.costoUnitario) || ''}">${Number(item.costoUnitario) > 0 ? 'Editar tarifa' : 'Agregar tarifa'}</button>` : '<span class="read-only-label">Solo administración</span>'}</td>
                </tr>`).join('')
                : '<tr><td colspan="4" class="insight-empty">Aún no hay daños registrados ni tarifas configuradas.</td></tr>';
        }

        window.filtrarGastosPorOrigen = renderMonthlyExpenseReport;

        document.getElementById('monthly-expense-table-body').addEventListener('click', event => {
            const button = event.target.closest('[data-expense-justification]');
            if (!button) return;
            const item = monthlyExpenseData.detalle[Number(button.dataset.expenseJustification)];
            if (item) openMonthlyExpenseJustification(item);
        });

        document.getElementById('monthly-expense-export').addEventListener('click', async event => {
            const button = event.currentTarget;
            const month = document.getElementById('monthly-expense-month-filter').value;
            const selectedOrigin = document.getElementById('monthly-expense-origin-filter').value;
            const rows = (monthlyExpenseData.detalle || []).filter(item =>
                item.periodo === month && item.categoria === 'accesorio' &&
                (!selectedOrigin || (item.origenGasto || 'Entrada registrada') === selectedOrigin)
            );
            if (!rows.length) return;
            button.disabled = true;
            try {
                XLSX ||= (await import('xlsx')).default;
                const workbook = XLSX.utils.book_new();
                const summary = [
                    ['SKU', 'Accesorio', 'Unidades', 'Origen de unidades', 'Costo actual catálogo (COP)', 'Subtotal estimado (COP)', 'Origen del costo'],
                    ...rows.map(item => [
                        item.idArticulo || '',
                        item.referencia || '',
                        Number(item.cantidad) || 0,
                        item.origenGasto || 'Entrada registrada',
                        Number(item.costoUnitario) > 0 ? Number(item.costoUnitario) : '',
                        Number(item.valorTotal) || 0,
                        item.fuenteCosto === 'catalogo_actual' ? 'Costo actual del catálogo' : 'Sin costo registrado'
                    ])
                ];
                const summarySheet = XLSX.utils.aoa_to_sheet(summary);
                summarySheet['!cols'] = [{ wch: 18 }, { wch: 30 }, { wch: 12 }, { wch: 32 }, { wch: 25 }, { wch: 25 }, { wch: 28 }];
                XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen');

                const justification = [[
                    'SKU', 'Accesorio', 'Periodo', 'Tipo de evidencia', 'Fecha', 'ID movimiento', 'Tipo movimiento',
                    'Unidades', 'Destino / tercero', 'Entregado a', 'Regional', 'Registrado por', 'Estado', 'Motivo'
                ]];
                rows.forEach(item => {
                    (Array.isArray(item.movimientosContabilizados) ? item.movimientosContabilizados : []).forEach(movement => {
                        justification.push([
                            item.idArticulo || '', item.referencia || '', item.periodo, 'Contabilizado en la fila',
                            monthlyExpenseMovementDate(movement.fecha), movement.idTransaccion || '',
                            movement.tipoMovimiento || '', Number(movement.cantidad) || 0, movement.tercero || '',
                            movement.entregadoA || '', movement.regional || '', movement.registradoPor || '',
                            movement.estado || '', movement.motivo || ''
                        ]);
                    });
                    (Array.isArray(item.movimientosRelacionados) ? item.movimientosRelacionados : []).forEach(movement => {
                        justification.push([
                            item.idArticulo || '', item.referencia || '', item.periodo, `Contexto: ${movement.destino || 'uso del SKU'}`,
                            monthlyExpenseMovementDate(movement.fecha), movement.idTransaccion || '',
                            movement.tipoMovimiento || '', Number(movement.cantidad) || 0, movement.tercero || '',
                            movement.entregadoA || '', movement.regional || '', movement.registradoPor || '',
                            movement.estado || '', movement.motivo || ''
                        ]);
                    });
                });
                const justificationSheet = XLSX.utils.aoa_to_sheet(justification);
                justificationSheet['!cols'] = [{ wch: 18 }, { wch: 28 }, { wch: 12 }, { wch: 30 }, { wch: 22 }, { wch: 24 }, { wch: 22 }, { wch: 12 }, { wch: 24 }, { wch: 24 }, { wch: 18 }, { wch: 20 }, { wch: 16 }, { wch: 55 }];
                XLSX.utils.book_append_sheet(workbook, justificationSheet, 'Justificacion');
                XLSX.writeFile(workbook, `Gastos_accesorios_${month}${selectedOrigin ? '_filtrado' : ''}.xlsx`, { compression: true });
                document.getElementById('monthly-expense-feedback').textContent =
                    `Tabla y justificaciones exportadas: ${rows.length} fila(s) de ${monthlyExpenseMonthLabel(month)}.`;
            } catch (error) {
                console.error('Error al exportar la tabla mensual:', error);
                window.mostrarAlerta(`No se pudo exportar la tabla: ${error.message}`, 'error');
            } finally {
                button.disabled = false;
            }
        });

        window.cargarGastosMensuales = async function() {
            const feedback = document.getElementById('monthly-expense-feedback');
            const refreshButton = document.getElementById('monthly-expense-refresh');
            refreshButton.disabled = true;
            feedback.classList.remove('is-error');
            feedback.textContent = 'Calculando entradas de accesorios y vidrios por reparación...';
            try {
                const response = await apiRequest({ action: 'obtener_gastos_mensuales' });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudieron consultar los gastos');
                monthlyExpenseData = {
                    meses: Array.isArray(result.data?.meses) ? result.data.meses : [],
                    detalle: Array.isArray(result.data?.detalle) ? result.data.detalle : [],
                    accesoriosSinCosto: Array.isArray(result.data?.accesoriosSinCosto) ? result.data.accesoriosSinCosto : [],
                    costosReparacion: Array.isArray(result.data?.costosReparacion) ? result.data.costosReparacion : [],
                    permisos: result.data?.permisos || {}
                };
                const missingMonths = (monthlyExpenseData.meses || []).filter(month =>
                    Number(month.accesoriosSinCosto) > 0
                ).length;
                feedback.textContent = missingMonths
                    ? `Reporte actualizado. ${missingMonths} mes(es) tienen solicitudes de accesorios sin costo, excluidas del total.`
                    : 'Reporte actualizado con las entradas confirmadas y reparaciones devueltas.';
                renderMonthlyExpenseReport();
            } catch (error) {
                feedback.textContent = `No se pudieron cargar los gastos: ${error.message}. Si el servicio indica que la acción no está permitida, actualiza y despliega apps-script/Code.gs.`;
                feedback.classList.add('is-error');
            } finally {
                refreshButton.disabled = false;
            }
        };

        document.getElementById('monthly-expense-month-filter').addEventListener('change', renderMonthlyExpenseReport);
        document.getElementById('monthly-expense-refresh').addEventListener('click', window.cargarGastosMensuales);
        document.getElementById('monthly-expense-missing-costs').addEventListener('click', async event => {
            const button = event.target.closest('[data-configure-accessory-cost]');
            if (!button) return;
            const tab = document.getElementById('tab-catalogo-trigger');
            window.switchTab('catalogo', tab);
            await window.cargarCatalogo(true);
            if (!catalogoActual.some(item => item.idArticulo === button.dataset.configureAccessoryCost)) {
                window.mostrarAlerta(`El artículo ${button.dataset.configureAccessoryCost} ya no existe en el catálogo; no se puede actualizar su costo desde esta vista.`, 'error');
                return;
            }
            window.seleccionarEdicion(button.dataset.configureAccessoryCost);
            document.getElementById('edit-cost').focus();
        });
        document.getElementById('repair-cost-table-body').addEventListener('click', event => {
            const button = event.target.closest('[data-repair-cost-edit]');
            if (!button) return;
            document.getElementById('repair-cost-damage').value = button.dataset.repairCostEdit;
            document.getElementById('repair-cost-amount').value = button.dataset.repairCostAmount;
            document.getElementById('repair-cost-cancel').hidden = false;
            document.getElementById('repair-cost-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
            document.getElementById('repair-cost-damage').focus();
        });
        document.getElementById('monthly-expense-missing-costs').addEventListener('click', event => {
            const button = event.target.closest('[data-configure-repair-cost]');
            if (!button) return;
            document.getElementById('repair-cost-damage').value = button.dataset.configureRepairCost;
            document.getElementById('repair-cost-amount').value = '';
            document.getElementById('repair-cost-cancel').hidden = false;
            document.getElementById('repair-cost-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
            document.getElementById('repair-cost-amount').focus();
        });
        document.getElementById('repair-cost-cancel').addEventListener('click', () => {
            document.getElementById('repair-cost-form').reset();
            document.getElementById('repair-cost-cancel').hidden = true;
        });
        document.getElementById('repair-cost-form').addEventListener('submit', async event => {
            event.preventDefault();
            const button = event.currentTarget.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'guardar_costo_reparacion',
                    danoReparacion: document.getElementById('repair-cost-damage').value,
                    costoUnitario: document.getElementById('repair-cost-amount').value
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo guardar la tarifa');
                monthlyExpenseData = {
                    meses: Array.isArray(result.data?.meses) ? result.data.meses : [],
                    detalle: Array.isArray(result.data?.detalle) ? result.data.detalle : [],
                    accesoriosSinCosto: Array.isArray(result.data?.accesoriosSinCosto) ? result.data.accesoriosSinCosto : [],
                    costosReparacion: Array.isArray(result.data?.costosReparacion) ? result.data.costosReparacion : [],
                    permisos: result.data?.permisos || {}
                };
                document.getElementById('repair-cost-form').reset();
                document.getElementById('repair-cost-cancel').hidden = true;
                document.getElementById('monthly-expense-feedback').classList.remove('is-error');
                document.getElementById('monthly-expense-feedback').textContent = 'Tarifa guardada. Los gastos mensuales fueron recalculados.';
                renderMonthlyExpenseReport();
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
            } finally {
                button.disabled = false;
            }
        });

        document.getElementById('btn-inventory-insights-refresh').addEventListener('click', window.cargarAnaliticaInventario);

        const localDateValue = () => {
            const date = new Date();
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        };

        window.exportarSalidaCelularesCap = async function(items, tipo = 'reparacion', fechaSalida = null) {
            if (!items.length) return;
            const XLSXModule = await import('xlsx');
            const XLSX = XLSXModule.default || XLSXModule;
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.aoa_to_sheet([
                ['Fecha', 'Modelo', 'IMEI', 'Daño / reparación'],
                ...items.map(item => [
                    fechaSalida || localDateValue(),
                    item.modelo || '',
                    item.imei || '',
                    item.danoReparacion || ''
                ])
            ]);
            worksheet['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 34 }];
            worksheet['!autofilter'] = { ref: worksheet['!ref'] };
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Salida CAPMOVIL');
            XLSX.writeFile(workbook, `Salida_CAPMOVIL_${tipo}_${reportFileDate()}.xlsx`, { compression: true });
        };

        window.copiarPlantillaCorreoSalidaCap = async function(items, tipo, fechaSalida, lotId) {
            const motivo = tipo === 'reparacion' ? 'reparación' : 'venta definitiva de repuestos';
            const rows = items.map(item => `${item.modelo || ''}\t${item.imei || ''}\t${item.danoReparacion || ''}`);
            const emailBody = [
                'Buen día,',
                '',
                'Cordial saludo,',
                '',
                `Se informa la salida a CAPMOVIL de ${items.length} ${items.length === 1 ? 'equipo' : 'equipos'} para ${motivo}.`,
                `Fecha de salida: ${fechaSalida}`,
                `Lote: ${lotId}`,
                '',
                'Modelo\tIMEI\tDaño / reparación',
                ...rows,
                '',
                'Quedo atento a sus comentarios,',
                '',
                'Muchas gracias.'
            ].join('\n');
            const escapeHtml = value => window.escapeHtml(String(value || ''));
            const htmlRows = items.map(item => `
                <tr>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.modelo)}</td>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.imei)}</td>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.danoReparacion)}</td>
                </tr>`).join('');
            const emailHtml = `
                <p>Buen día,</p>
                <p>Cordial saludo,</p>
                <p>Se informa la salida a CAPMOVIL de <strong>${items.length} ${items.length === 1 ? 'equipo' : 'equipos'}</strong> para ${escapeHtml(motivo)}.</p>
                <p>Fecha de salida: ${escapeHtml(fechaSalida)}<br>Lote: ${escapeHtml(lotId)}</p>
                <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px;">
                    <thead><tr>
                        <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">Modelo</th>
                        <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">IMEI</th>
                        <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">Daño / reparación</th>
                    </tr></thead>
                    <tbody>${htmlRows}</tbody>
                </table>
                <p>Quedo atento a sus comentarios,</p>
                <p>Muchas gracias.</p>`;
            try {
                if (navigator.clipboard.write && typeof ClipboardItem === 'function') {
                    await navigator.clipboard.write([
                        new ClipboardItem({
                            'text/html': new Blob([emailHtml], { type: 'text/html' }),
                            'text/plain': new Blob([emailBody], { type: 'text/plain' })
                        })
                    ]);
                } else {
                    await navigator.clipboard.writeText(emailBody);
                }
                return true;
            } catch (error) {
                console.error('No se pudo copiar la plantilla de salida a CAPMOVIL:', error);
                return window.prompt('Copia esta plantilla y pégala en el correo:', emailBody) !== null;
            }
        };

        window.descargarExcelLoteCap = async function(lotId, lotType) {
            const lot = lotType === 'reparacion'
                ? capRepairLotsForExport.find(item => item.idLote === lotId)
                : capDispositionLotsForExport.find(item => item.idLote === lotId);
            if (!lot) return;
            await window.exportarSalidaCelularesCap(lot.equipos.map(equipment => ({
                modelo: equipment.modelo,
                imei: equipment.imei,
                danoReparacion: equipment.danoReparacion || ''
            })), lotType, lot.fechaEntrega);
        };

        window.exportarEquiposSeleccionados = async function() {
            const selected = equipmentRows.filter(item => selectedEquipmentIds.has(item.id));
            if (!selected.length) return;
            const XLSXModule = await import('xlsx');
            const XLSX = XLSXModule.default || XLSXModule;
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.aoa_to_sheet([
                ['Modelo', 'IMEI', 'Daño / reparación'],
                ...selected.map(item => [item.modelo || '', item.imei || '', item.danoReparacion || ''])
            ]);
            worksheet['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 34 }];
            worksheet['!autofilter'] = { ref: worksheet['!ref'] };
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipos seleccionados');
            XLSX.writeFile(workbook, `Equipos_seleccionados_${reportFileDate()}.xlsx`, { compression: true });
        };

        const updateEquipmentSelectionUi = () => {
            const visible = [...document.querySelectorAll('#equipment-table-body [data-equipment-select]')];
            const selectedVisible = visible.filter(input => selectedEquipmentIds.has(input.value)).length;
            const selectedCount = selectedEquipmentIds.size;
            document.getElementById('equipment-selection-count').textContent = `${selectedCount.toLocaleString('es-CO')} seleccionados`;
            document.getElementById('btn-apply-equipment-status').disabled = selectedCount === 0;
            document.getElementById('btn-export-selected-equipment').disabled = selectedCount === 0;
            const selectedEquipment = equipmentRows.filter(item => selectedEquipmentIds.has(item.id));
            const capLotButton = document.getElementById('btn-create-cap-lot');
            capLotButton.disabled = selectedCount === 0 || selectedEquipment.some(item => item.estado !== 'Disposición final');
            const repairLotButton = document.getElementById('btn-create-repair-lot');
            repairLotButton.disabled = selectedCount === 0 || selectedEquipment.some(item => item.estado === 'Disposición final');
            ['equipment-select-visible'].forEach(id => {
                const checkbox = document.getElementById(id);
                checkbox.checked = visible.length > 0 && selectedVisible === visible.length;
                checkbox.indeterminate = selectedVisible > 0 && selectedVisible < visible.length;
            });
        };

        const selectVisibleEquipmentRows = selected => {
            document.querySelectorAll('#equipment-table-body [data-equipment-select]').forEach(input => {
                if (selected) selectedEquipmentIds.add(input.value);
                else selectedEquipmentIds.delete(input.value);
                input.checked = selected;
            });
            updateEquipmentSelectionUi();
        };

        const pendingEquipmentStorageKey = () => {
            const user = sessionStorage.getItem('g4sLoggedUser');
            return user ? `${PENDING_EQUIPMENT_BATCH_KEY}:${user}` : null;
        };

        const savePendingEquipmentBatch = () => {
            const key = pendingEquipmentStorageKey();
            if (!key) return;
            try {
                if (pendingEquipmentBatch.length) {
                    localStorage.setItem(key, JSON.stringify(pendingEquipmentBatch));
                } else {
                    localStorage.removeItem(key);
                }
            } catch (error) {
                console.error('No se pudo guardar el lote pendiente en el navegador:', error);
            }
        };

        const restorePendingEquipmentBatch = () => {
            const key = pendingEquipmentStorageKey();
            if (!key) return false;
            try {
                const saved = JSON.parse(localStorage.getItem(key) || 'null');
                if (!Array.isArray(saved)) return false;
                const validItems = saved.filter(item =>
                    item && typeof item === 'object' &&
                    typeof item.imei === 'string' &&
                    /^\d{15}$/.test(item.imei) &&
                    typeof item.modelo === 'string' &&
                    typeof item.fechaRecepcion === 'string' &&
                    typeof item.danoReparacion === 'string' &&
                    typeof item.estado === 'string'
                ).slice(0, 500);
                pendingEquipmentBatch = validItems.map(item => ({
                    fechaRecepcion: item.fechaRecepcion,
                    modelo: item.modelo,
                    imei: item.imei,
                    ubicacionSam: typeof item.ubicacionSam === 'string' ? item.ubicacionSam : '',
                    danoReparacion: item.danoReparacion.toLocaleUpperCase('es-CO'),
                    estado: item.estado
                }));
                if (pendingEquipmentBatch.length !== saved.length) savePendingEquipmentBatch();
                return pendingEquipmentBatch.length > 0;
            } catch (error) {
                console.error('No se pudo restaurar el lote pendiente del navegador:', error);
                localStorage.removeItem(key);
                return false;
            }
        };

        window.renderizarLoteEquipos = function() {
            const body = document.getElementById('equipment-batch-body');
            const count = pendingEquipmentBatch.length;
            savePendingEquipmentBatch();
            document.getElementById('equipment-batch-count').textContent = `${count.toLocaleString('es-CO')} en el lote`;
            document.getElementById('btn-clear-equipment-batch').disabled = count === 0;
            document.getElementById('btn-export-equipment-batch').disabled = count === 0;
            document.getElementById('btn-copy-equipment-email').disabled = count === 0;
            document.getElementById('btn-save-equipment-batch').disabled = count === 0;
            if (!count) {
                body.innerHTML = '<tr><td colspan="6">Añade celulares al lote.</td></tr>';
                return;
            }
            body.innerHTML = pendingEquipmentBatch.map((item, index) => `<tr>
                <td data-label="Modelo"><strong>${window.escapeHtml(item.modelo)}</strong></td>
                <td data-label="IMEI">${window.escapeHtml(item.imei)}</td>
                <td data-label="Ubicación SAM">${window.escapeHtml(item.ubicacionSam)}</td>
                <td data-label="Daño / reparación">${window.escapeHtml(item.danoReparacion)}</td>
                <td data-label="Estado">${window.escapeHtml(item.estado)}</td>
                <td><button type="button" class="btn-secondary equipment-batch-remove" data-remove-batch-item="${index}" aria-label="Quitar IMEI ${window.escapeHtml(item.imei)} del lote" title="Quitar del lote"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></td>
            </tr>`).join('');
        };

        const plantillaCorreoRecepcion = () => {
            const count = pendingEquipmentBatch.length;
            const details = pendingEquipmentBatch.map(item =>
                `${item.modelo}\t${item.imei}\t${item.danoReparacion}`
            );
            return [
                'Buen día,',
                '',
                'Cordial saludo,',
                '',
                `Se confirma la recepción de ${count} ${count === 1 ? 'equipo' : 'equipos'} con los siguientes detalles:`,
                '',
                'Modelo\tIMEI\tDaño / reparación',
                ...details,
                '',
                'Quedo atento a sus comentarios,',
                '',
                'Muchas gracias.'
            ].join('\n');
        };

        const plantillaCorreoRecepcionHtml = () => {
            const count = pendingEquipmentBatch.length;
            const escapeHtml = value => window.escapeHtml(String(value || ''));
            const rows = pendingEquipmentBatch.map(item => `
                <tr>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.modelo)}</td>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.imei)}</td>
                    <td style="border:1px solid #999;padding:6px 8px;">${escapeHtml(item.danoReparacion)}</td>
                </tr>`).join('');
            return `
                <p>Buen día,</p>
                <p>Cordial saludo,</p>
                <p>Se confirma la recepción de <strong>${count} ${count === 1 ? 'equipo' : 'equipos'}</strong> con los siguientes detalles:</p>
                <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px;">
                    <thead>
                        <tr>
                            <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">Modelo</th>
                            <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">IMEI</th>
                            <th style="border:1px solid #999;background:#d9eaf7;padding:6px 8px;text-align:left;">Daño / reparación</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
                <p>Quedo atento a sus comentarios,</p>
                <p>Muchas gracias.</p>`;
        };

        window.copiarPlantillaCorreoRecepcion = async function() {
            if (!pendingEquipmentBatch.length) return;
            const feedback = document.getElementById('equipment-feedback');
            const emailBody = plantillaCorreoRecepcion();
            const emailHtml = plantillaCorreoRecepcionHtml();
            try {
                if (navigator.clipboard.write && typeof ClipboardItem === 'function') {
                    await navigator.clipboard.write([
                        new ClipboardItem({
                            'text/html': new Blob([emailHtml], { type: 'text/html' }),
                            'text/plain': new Blob([emailBody], { type: 'text/plain' })
                        })
                    ]);
                } else {
                    await navigator.clipboard.writeText(emailBody);
                }
                feedback.classList.remove('is-error');
                feedback.textContent = 'Plantilla de correo copiada. Pégala en el mensaje de Gmail.';
                window.mostrarAlerta('Plantilla de correo copiada correctamente.', 'success');
            } catch (error) {
                console.error('No se pudo copiar la plantilla de correo:', error);
                window.prompt('Copia este texto y pégalo en el correo:', emailBody);
            }
        };

        window.exportarLoteEquipos = async function() {
            if (!pendingEquipmentBatch.length) return;
            const button = document.getElementById('btn-export-equipment-batch');
            const feedback = document.getElementById('equipment-feedback');
            button.disabled = true;
            try {
                const headers = ['Fecha de recepción', 'Modelo', 'IMEI', 'Ubicación SAM', 'Daño / reparación', 'Estado'];
                const cell = value => `<td>${window.escapeHtml(String(value || ''))}</td>`;
                const rows = pendingEquipmentBatch.map(item => {
                    const values = [
                        item.fechaRecepcion,
                        item.modelo,
                        item.imei,
                        item.ubicacionSam,
                        item.danoReparacion,
                        item.estado
                    ];
                    const rowStyle = String(item.danoReparacion || '').trim().toUpperCase() === 'BUEN ESTADO'
                        ? ' style="background-color:#00ff00"'
                        : '';
                    return `<tr${rowStyle}>${values.map(cell).join('')}</tr>`;
                }).join('');
                const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
                    table { border-collapse: collapse; font-family: Arial, sans-serif; }
                    th, td { border: 1px solid #000; padding: 5px 8px; }
                    th { background-color: #d9eaf7; font-weight: bold; }
                </style></head><body><table><thead><tr>${headers.map(header => `<th>${window.escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
                const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
                const downloadUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = `Lote_celulares_${reportFileDate()}.xls`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(downloadUrl);
                feedback.classList.remove('is-error');
                feedback.textContent = 'El lote se exportó correctamente.';
            } catch (error) {
                console.error('Error al exportar el lote de celulares:', error);
                feedback.textContent = `No se pudo exportar el lote: ${error.message}`;
                feedback.classList.add('is-error');
                window.mostrarAlerta(error.message, 'error');
            } finally {
                button.disabled = pendingEquipmentBatch.length === 0;
            }
        };

        window.renderizarEquipos = function() {
            const body = document.getElementById('equipment-table-body');
            const availableIds = new Set(equipmentRows.map(item => item.id));
            selectedEquipmentIds.forEach(id => { if (!availableIds.has(id)) selectedEquipmentIds.delete(id); });
            const serviceStatuses = new Set([
                'Garantía', 'Enviados CAP'
            ]);
            document.getElementById('equipment-count-total').textContent = equipmentRows.length.toLocaleString('es-CO');
            const excludedAvailable = equipmentRows.filter(item => {
                if (item.estado !== 'Disponible') return false;
                const model = String(item.modelo || '').toUpperCase().replace(/\s+/g, ' ').trim();
                const condition = String(item.danoReparacion || '').trim().toUpperCase();
                const location = String(item.ubicacionSam || '').toUpperCase()
                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                const isG8PowerTouch = model.includes('MOTO G8 POWER TOUCH');
                const isMotoG8 = !isG8PowerTouch && /(?:^|[\s-])MOTO G8(?:$|[\s-])/.test(model);
                const isBodegaDisposition = condition === 'BUEN ESTADO' &&
                    location.includes('BODEGA DISPOSICION FINAL');
                return isG8PowerTouch || isMotoG8 || isBodegaDisposition;
            });
            const counts = {
                g8PowerTouch: excludedAvailable.filter(item => String(item.modelo || '').toUpperCase().includes('MOTO G8 POWER TOUCH')).length,
                g8: excludedAvailable.filter(item => {
                    const model = String(item.modelo || '').toUpperCase().replace(/\s+/g, ' ').trim();
                    return !model.includes('MOTO G8 POWER TOUCH') && /(?:^|[\s-])MOTO G8(?:$|[\s-])/.test(model);
                }).length,
                disposition: excludedAvailable.filter(item =>
                    String(item.danoReparacion || '').trim().toUpperCase() === 'BUEN ESTADO' &&
                    String(item.ubicacionSam || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('BODEGA DISPOSICION FINAL')
                ).length
            };
            const availableEquipment = equipmentRows.filter(item => item.estado === 'Disponible').length - excludedAvailable.length;
            document.getElementById('equipment-count-warehouse').textContent = availableEquipment.toLocaleString('es-CO');
            const warehouseNote = document.getElementById('equipment-count-warehouse-note');
            const exclusions = [
                counts.g8PowerTouch && `${counts.g8PowerTouch} MOTO G8 POWER TOUCH`,
                counts.g8 && `${counts.g8} MOTO G8`,
                counts.disposition && `${counts.disposition} en BODEGA DISPOSICION FINAL`
            ].filter(Boolean);
            warehouseNote.hidden = exclusions.length === 0;
            warehouseNote.textContent = exclusions.length ? `Excluidos: ${exclusions.join(' · ')}` : '';
            document.getElementById('equipment-count-service').textContent = equipmentRows
                .filter(item => serviceStatuses.has(item.estado)).length.toLocaleString('es-CO');
            document.getElementById('equipment-count-damaged').textContent = equipmentRows
                .filter(item => item.estado === 'Dañado').length.toLocaleString('es-CO');
            const rows = getEquipmentBaseFilterRows().filter(item =>
                equipmentFilterColumns.every(column => equipmentMatchesColumn(item, column))
            );
            rows.sort((first, second) =>
                Number(selectedEquipmentIds.has(second.id)) - Number(selectedEquipmentIds.has(first.id))
            );
            updateEquipmentFilterIndicators();
            if (activeEquipmentFilter) {
                renderEquipmentFilterPopover();
                positionEquipmentFilterPopover();
            }
            document.getElementById('equipment-result-count').textContent =
                `${rows.length.toLocaleString('es-CO')} de ${equipmentRows.length.toLocaleString('es-CO')} equipos`;
            if (!rows.length) {
                body.innerHTML = '<tr><td colspan="7">No hay equipos que coincidan con la búsqueda.</td></tr>';
                updateEquipmentSelectionUi();
                return;
            }
            body.innerHTML = rows.map(item => {
                const date = item.fechaRecepcion || '';
                const id = window.escapeHtml(item.id);
                const imei = window.escapeHtml(item.imei || '');
                const deleteButton = canReconcileInventory
                    ? `<button type="button" class="btn-secondary equipment-delete-btn" data-equipment-delete="${id}" aria-label="Eliminar celular IMEI ${imei}" title="Eliminar celular"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>`
                    : '';
                const options = equipmentStatusOptions.map(option =>
                    `<option value="${window.escapeHtml(option)}" ${item.estado === option ? 'selected' : ''}>${window.escapeHtml(option)}</option>`
                ).join('');
                return `<tr>
                    <td data-label="Seleccionar"><input type="checkbox" data-equipment-select value="${id}" ${selectedEquipmentIds.has(item.id) ? 'checked' : ''} aria-label="Seleccionar IMEI ${imei}"></td>
                    <td data-label="Fecha">${window.escapeHtml(date)}</td>
                    <td data-label="Modelo"><strong>${window.escapeHtml(item.modelo)}</strong></td>
                    <td data-label="IMEI">${imei}</td>
                    <td data-label="Ubicación SAM">${window.escapeHtml(item.ubicacionSam || '')}</td>
                    <td data-label="Daño / reparación">${window.escapeHtml(item.danoReparacion)}</td>
                    <td data-label="Estado actual"><div class="equipment-state-actions">
                        <select data-equipment-state="${id}" aria-label="Nuevo estado para IMEI ${imei}">${options}</select>
                        <button type="button" class="btn-secondary" data-equipment-save="${id}" aria-label="Guardar estado del IMEI ${imei}" title="Guardar estado"><i class="fa-solid fa-check" aria-hidden="true"></i></button>
                        ${deleteButton}
                    </div></td>
                </tr>`;
            }).join('');
            updateEquipmentSelectionUi();
        };

        window.cargarEquipos = async function(force = false) {
            const body = document.getElementById('equipment-table-body');
            if (!body) return;
            if (force) loadedSections.delete('equipos');
            if (loadedSections.has('equipos')) return;
            body.innerHTML = '<tr><td colspan="7">Cargando equipos...</td></tr>';
            const dateField = document.getElementById('equipment-date');
            if (!dateField.value) dateField.value = localDateValue();
            try {
                const response = await apiRequest({ action: 'obtener_equipos' });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo consultar el inventario de celulares');
                equipmentRows = Array.isArray(result.data) ? result.data : [];
                loadedSections.set('equipos', Date.now());
                catalogLoadedAt = 0;
                catalogRecommendationError = '';
                if (Array.isArray(result.estados)) equipmentStatusOptions.splice(0, equipmentStatusOptions.length, ...result.estados);
                pruneEquipmentFilters(0);
                window.renderizarEquipos();
                const feedback = document.getElementById('equipment-feedback');
                feedback.textContent = '';
                feedback.classList.remove('is-error');
            } catch (error) {
                catalogLoadedAt = 0;
                catalogRecommendationError = error.message || 'No se pudo consultar la disponibilidad de celulares';
                body.innerHTML = `<tr><td colspan="7">${window.escapeHtml(error.message)}</td></tr>`;
                document.getElementById('equipment-result-count').textContent = 'No se pudo cargar el inventario';
            }
        };

        window.agregarEquipoLote = function(event) {
            event.preventDefault();
            const form = event.currentTarget;
            const feedback = document.getElementById('equipment-feedback');
            if (!form.reportValidity()) return;
            const item = {
                fechaRecepcion: document.getElementById('equipment-date').value,
                modelo: document.getElementById('equipment-model').value.trim(),
                imei: document.getElementById('equipment-imei').value.trim(),
                ubicacionSam: document.getElementById('equipment-location').value.trim(),
                danoReparacion: document.getElementById('equipment-condition').value,
                estado: document.getElementById('equipment-state').value
            };
            if (item.estado === 'Disponible') item.danoReparacion = 'BUEN ESTADO';
            if (!equipmentRegistrationStatuses.includes(item.estado) ||
                (item.estado !== 'Disponible' && item.danoReparacion === 'BUEN ESTADO') ||
                (item.estado !== 'Disponible' && !equipmentDamageOptions.includes(item.danoReparacion))) {
                feedback.textContent = 'Selecciona un estado y un daño o reparación válidos.';
                feedback.classList.add('is-error');
                return;
            }
            if (!/^\d{15}$/.test(item.imei)) {
                feedback.textContent = `El IMEI debe tener exactamente 15 dígitos. El ingresado tiene ${item.imei.length}.`;
                feedback.classList.add('is-error');
                document.getElementById('equipment-imei-suffix').focus();
                return;
            }
            if (pendingEquipmentBatch.some(row => row.imei === item.imei) || equipmentRows.some(row => row.imei === item.imei)) {
                feedback.textContent = `El IMEI ${item.imei} ya está en el lote o en el inventario.`;
                feedback.classList.add('is-error');
                return;
            }
            if (pendingEquipmentBatch.length >= 500) {
                feedback.textContent = 'El lote admite máximo 500 celulares.';
                feedback.classList.add('is-error');
                return;
            }
            pendingEquipmentBatch.push(item);
            const date = item.fechaRecepcion;
            const state = item.estado;
            const condition = item.estado === 'Disponible' ? 'BUEN ESTADO' : item.danoReparacion;
            form.reset();
            document.getElementById('equipment-date').value = date;
            document.getElementById('equipment-state').value = state;
            document.getElementById('equipment-condition').value = condition;
            syncEquipmentCondition();
            document.getElementById('equipment-imei-suffix').value = '';
            document.getElementById('equipment-imei-results').textContent = '';
            feedback.classList.remove('is-error');
            feedback.textContent = `IMEI ${item.imei} añadido al lote.`;
            window.renderizarLoteEquipos();
            document.getElementById('equipment-imei-suffix').focus();
        };

        window.vaciarLoteEquipos = function() {
            pendingEquipmentBatch = [];
            window.renderizarLoteEquipos();
            document.getElementById('equipment-feedback').textContent = 'Lote vacío.';
        };

        window.registrarLoteEquipos = async function() {
            if (!pendingEquipmentBatch.length) return;
            const button = document.getElementById('btn-save-equipment-batch');
            const feedback = document.getElementById('equipment-feedback');
            const batchBeingRegistered = pendingEquipmentBatch.map(item => ({ ...item }));
            const invalidItem = batchBeingRegistered.find(item => !/^\d{15}$/.test(item.imei));
            if (invalidItem) {
                feedback.textContent = `No se puede registrar el lote: el IMEI ${invalidItem.imei || '(vacío)'} debe tener exactamente 15 dígitos.`;
                feedback.classList.add('is-error');
                return;
            }
            button.disabled = true;
            feedback.classList.remove('is-error');
            feedback.textContent = `Registrando ${batchBeingRegistered.length} celulares...`;
            try {
                const response = await apiRequest(
                    { action: 'registrar_equipos_lote', items: batchBeingRegistered },
                    { timeoutMs: 60000 }
                );
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo registrar el lote');
                const count = result.count || batchBeingRegistered.length;
                pendingEquipmentBatch = [];
                window.renderizarLoteEquipos();
                feedback.textContent = `${count} celulares registrados.`;
                await window.cargarEquipos();
                window.mostrarAlerta(`${count} celulares registrados correctamente.`, 'success');
            } catch (error) {
                const message = error.name === 'AbortError'
                    ? 'La operación tardó demasiado y se verificará si el lote alcanzó a registrarse.'
                    : error.message || 'No se pudo completar el registro del lote.';
                feedback.textContent = message;
                feedback.classList.add('is-error');
                const shouldVerifyRegistration = error.name === 'AbortError' || error.name === 'TypeError';
                if (!shouldVerifyRegistration) return;
                try {
                    await window.cargarEquipos(true);
                    const registeredImeis = new Set(equipmentRows.map(item => String(item.imei || '').replace(/\D/g, '')));
                    const remaining = batchBeingRegistered.filter(item => !registeredImeis.has(item.imei));
                    if (remaining.length < batchBeingRegistered.length) {
                        pendingEquipmentBatch = remaining;
                        window.renderizarLoteEquipos();
                        const registeredCount = batchBeingRegistered.length - remaining.length;
                        if (!remaining.length) {
                            feedback.classList.remove('is-error');
                            feedback.textContent = `${registeredCount} celulares registrados correctamente.`;
                            window.mostrarAlerta(`${registeredCount} celulares registrados correctamente.`, 'success');
                        } else {
                            feedback.textContent = `${registeredCount} celulares registrados. ${remaining.length} quedaron pendientes para reintentar.`;
                        }
                    }
                    if (remaining.length === batchBeingRegistered.length) {
                        feedback.textContent = message;
                        feedback.classList.add('is-error');
                    }
                } catch (verificationError) {
                    console.error('No se pudo verificar el resultado del registro:', verificationError);
                    feedback.textContent = `${message} No fue posible verificar el inventario automáticamente.`;
                    feedback.classList.add('is-error');
                }
            } finally {
                button.disabled = pendingEquipmentBatch.length === 0;
            }
        };

        window.aplicarEstadoMasivoEquipos = async function() {
            const ids = [...selectedEquipmentIds];
            const status = document.getElementById('equipment-bulk-status').value;
            if (!ids.length) return;
            const serviceStates = ['Enviados CAP', 'Garantía'];
            const returnStates = ['Disponible', 'Dañado', 'Despachado a puesto'];
            const selected = equipmentRows.filter(item => ids.includes(item.id));
            const startsCycle = status === 'Enviados CAP'
                ? selected.some(item => item.estado !== status)
                : serviceStates.includes(status) && selected.some(item => !serviceStates.includes(item.estado));
            const closesCycle = returnStates.includes(status) && selected.some(item => serviceStates.includes(item.estado));
            let danoReparacion = '';
            if (status === 'Dañado') {
                danoReparacion = await window.confirmarAccion(
                    'Describe el daño o la reparación que debe quedar registrada para los equipos seleccionados.',
                    {
                        titulo: 'Registrar daño / reparación',
                        confirmLabel: 'Guardar daño',
                        requireReason: true,
                        reasonLabel: 'Daño / reparación',
                        reasonPlaceholder: 'Describe el daño o reparación'
                    }
                );
                if (!danoReparacion) return;
            } else if (startsCycle || closesCycle) {
                const message = startsCycle
                    ? 'Se iniciará la traza de retorno para los celulares seleccionados en CAPMOVIL/garantía.'
                    : 'El cambio cerrará la medición de retorno para los celulares que están en servicio.';
                const confirmed = await window.confirmarAccion(message, {
                    titulo: startsCycle ? 'Iniciar seguimiento CAPMOVIL' : 'Registrar retornos',
                    confirmLabel: startsCycle ? 'Iniciar medición' : 'Cerrar mediciones'
                });
                if (!confirmed) return;
            }
            const button = document.getElementById('btn-apply-equipment-status');
            const feedback = document.getElementById('equipment-bulk-feedback');
            button.disabled = true;
            try {
                if (status === 'Enviados CAP') {
                    await window.exportarSalidaCelularesCap(selected, 'reparacion');
                }
                const response = await apiRequest({
                    action: 'actualizar_estados_equipos', ids, estado: status, danoReparacion
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudieron cambiar los estados');
                selectedEquipmentIds.clear();
                document.getElementById('equipment-select-visible').checked = false;
                feedback.textContent = `${result.updated} estados actualizados${startsCycle ? '; inició el KPI de retorno' : closesCycle ? '; se cerraron los KPI de retorno' : ''}.`;
                await window.cargarEquipos();
            } catch (error) {
                feedback.textContent = error.message;
            } finally {
                button.disabled = selectedEquipmentIds.size === 0;
            }
        };

        window.registrarLoteSalidaCap = async function() {
            const ids = [...selectedEquipmentIds];
            const selected = equipmentRows.filter(item => ids.includes(item.id));
            const date = document.getElementById('cap-lot-delivery-date').value;
            const deliveredBy = document.getElementById('cap-lot-delivered-by').value.trim();
            const receivedBy = document.getElementById('cap-lot-received-by').value.trim();
            const feedback = document.getElementById('equipment-bulk-feedback');
            if (!ids.length || !date || !deliveredBy || !receivedBy) {
                feedback.textContent = 'Completa la fecha y los responsables del lote.';
                feedback.classList.add('is-error');
                return;
            }
            const button = document.getElementById('btn-save-cap-lot');
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'registrar_lote_salida_cap',
                    ids,
                    fechaEntrega: date,
                    responsableEntrega: deliveredBy,
                    responsableRecibe: receivedBy,
                    evidencia: document.getElementById('cap-lot-evidence').value.trim()
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo registrar el lote');
                const emailCopied = await window.copiarPlantillaCorreoSalidaCap(selected, 'disposicion_final', date, result.idLote);
                selectedEquipmentIds.clear();
                document.getElementById('cap-lot-form').hidden = true;
                feedback.classList.remove('is-error');
                feedback.textContent = `Lote ${result.idLote} registrado: ${result.equipos} equipos vendidos a CAP.${emailCopied ? ' Plantilla de correo copiada.' : ' No se pudo copiar la plantilla de correo.'}`;
                try {
                    await window.exportarSalidaCelularesCap(selected, 'disposicion_final', date);
                } catch (error) {
                    console.error('No se pudo descargar el Excel del lote CAP:', error);
                    feedback.textContent += ` No se pudo descargar el Excel: ${error.message}`;
                }
                window.cargarEquipos(true);
            } catch (error) {
                feedback.textContent = error.message;
                feedback.classList.add('is-error');
            } finally {
                button.disabled = false;
                updateEquipmentSelectionUi();
            }
        };

        window.registrarLoteSalidaReparacion = async function() {
            const ids = [...selectedEquipmentIds];
            const selected = equipmentRows.filter(item => ids.includes(item.id));
            const date = document.getElementById('repair-lot-delivery-date').value;
            const deliveredBy = document.getElementById('repair-lot-delivered-by').value.trim();
            const receivedBy = document.getElementById('repair-lot-received-by').value.trim();
            const feedback = document.getElementById('equipment-bulk-feedback');
            if (!ids.length || !date || !deliveredBy || !receivedBy) {
                feedback.textContent = 'Completa la fecha y los responsables del lote de reparación.';
                feedback.classList.add('is-error');
                return;
            }
            const button = document.getElementById('btn-save-repair-lot');
            button.disabled = true;
            try {
                const response = await apiRequest({
                    action: 'registrar_lote_salida_reparacion',
                    ids,
                    fechaEntrega: date,
                    responsableEntrega: deliveredBy,
                    responsableRecibe: receivedBy
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo registrar el lote');
                const emailCopied = await window.copiarPlantillaCorreoSalidaCap(selected, 'reparacion', date, result.idLote);
                selectedEquipmentIds.clear();
                document.getElementById('repair-lot-form').hidden = true;
                feedback.classList.remove('is-error');
                feedback.textContent = `Lote ${result.idLote} registrado: ${result.equipos} equipos enviados a reparación.${emailCopied ? ' Plantilla de correo copiada.' : ' No se pudo copiar la plantilla de correo.'}`;
                try {
                    await window.exportarSalidaCelularesCap(selected, 'reparacion', date);
                } catch (error) {
                    console.error('No se pudo descargar el Excel del lote de reparación:', error);
                    feedback.textContent += ` No se pudo descargar el Excel: ${error.message}`;
                }
                await Promise.all([window.cargarEquipos(true), window.cargarCapMovil()]);
            } catch (error) {
                feedback.textContent = error.message;
                feedback.classList.add('is-error');
            } finally {
                button.disabled = false;
                updateEquipmentSelectionUi();
            }
        };

        document.getElementById('equipment-form').addEventListener('submit', window.agregarEquipoLote);
        const syncEquipmentCondition = () => {
            const state = document.getElementById('equipment-state').value;
            const condition = document.getElementById('equipment-condition');
            const options = state === 'Disponible' ? ['BUEN ESTADO'] : equipmentDamageOptions;
            const selectedValue = state === 'Disponible' ? 'BUEN ESTADO' :
                (equipmentDamageOptions.includes(condition.value) ? condition.value : '');
            equipmentDamageChoiceInstance.clearChoices();
            equipmentDamageChoiceInstance.setChoices(
                options.map(value => ({ value, label: value })),
                'value',
                'label',
                true
            );
            equipmentDamageChoiceInstance.setChoiceByValue(selectedValue || options[0]);
            if (state === 'Disponible') equipmentDamageChoiceInstance.disable();
            else equipmentDamageChoiceInstance.enable();
        };
        const equipmentCondition = document.getElementById('equipment-condition');
        equipmentDamageChoiceInstance = new Choices(equipmentCondition, {
            searchEnabled: true,
            searchPlaceholderValue: 'Buscar daño o reparación...',
            itemSelectText: '',
            shouldSort: false,
            allowHTML: false,
            fuseOptions: { threshold: 0.3, ignoreLocation: true }
        });
        equipmentCondition.setAttribute('aria-labelledby', 'equipment-condition-label');
        document.getElementById('equipment-state').addEventListener('change', syncEquipmentCondition);
        syncEquipmentCondition();
        document.getElementById('btn-clear-equipment-batch').addEventListener('click', window.vaciarLoteEquipos);
        document.getElementById('btn-export-equipment-batch').addEventListener('click', window.exportarLoteEquipos);
        document.getElementById('btn-copy-equipment-email').addEventListener('click', window.copiarPlantillaCorreoRecepcion);
        document.getElementById('btn-save-equipment-batch').addEventListener('click', window.registrarLoteEquipos);
        document.getElementById('equipment-batch-body').addEventListener('click', event => {
            const button = event.target.closest('[data-remove-batch-item]');
            if (!button) return;
            pendingEquipmentBatch.splice(Number(button.dataset.removeBatchItem), 1);
            window.renderizarLoteEquipos();
        });
        document.getElementById('equipment-search').addEventListener('input', window.renderizarEquipos);
        document.getElementById('equipment-status-filter').addEventListener('change', window.renderizarEquipos);
        document.getElementById('btn-equipment-refresh').addEventListener('click', () => {
            invalidateApiCache();
            window.cargarEquipos(true);
        });
        document.getElementById('equipment-table-body').addEventListener('change', event => {
            const checkbox = event.target.closest('[data-equipment-select]');
            if (!checkbox) return;
            if (checkbox.checked) selectedEquipmentIds.add(checkbox.value);
            else selectedEquipmentIds.delete(checkbox.value);
            updateEquipmentSelectionUi();
        });
        document.getElementById('equipment-select-visible').addEventListener('change', event => selectVisibleEquipmentRows(event.currentTarget.checked));
        document.getElementById('btn-apply-equipment-status').addEventListener('click', window.aplicarEstadoMasivoEquipos);
        document.getElementById('btn-create-cap-lot').addEventListener('click', () => {
            document.getElementById('cap-lot-form').hidden = false;
            document.getElementById('cap-lot-delivery-date').value = localDateValue();
            document.getElementById('cap-lot-delivery-date').focus();
        });
        document.getElementById('btn-create-repair-lot').addEventListener('click', () => {
            document.getElementById('repair-lot-form').hidden = false;
            document.getElementById('repair-lot-delivery-date').value = localDateValue();
            document.getElementById('repair-lot-delivery-date').focus();
        });
        document.getElementById('btn-cancel-cap-lot').addEventListener('click', () => {
            document.getElementById('cap-lot-form').hidden = true;
        });
        document.getElementById('btn-cancel-repair-lot').addEventListener('click', () => {
            document.getElementById('repair-lot-form').hidden = true;
        });
        document.getElementById('btn-save-cap-lot').addEventListener('click', window.registrarLoteSalidaCap);
        document.getElementById('btn-save-repair-lot').addEventListener('click', window.registrarLoteSalidaReparacion);
        document.getElementById('btn-export-selected-equipment').addEventListener('click', window.exportarEquiposSeleccionados);

        window.actualizarEstadoEquipo = async function(id, status, button) {
            const currentEquipment = equipmentRows.find(item => item.id === id);
            const serviceStates = ['Enviados CAP', 'Garantía'];
            const returnStates = ['Disponible', 'Dañado', 'Despachado a puesto'];
            const startsServiceCycle = status === 'Enviados CAP'
                ? currentEquipment?.estado !== status
                : serviceStates.includes(status) && !serviceStates.includes(currentEquipment?.estado);
            const closesServiceCycle = serviceStates.includes(currentEquipment?.estado) && returnStates.includes(status);
            let danoReparacion = '';
            if (status === 'Dañado') {
                danoReparacion = await window.confirmarAccion(
                    `Describe el daño o la reparación que debe quedar registrada para el IMEI ${currentEquipment?.imei || ''}.`,
                    {
                        titulo: 'Registrar daño / reparación',
                        confirmLabel: 'Guardar daño',
                        requireReason: true,
                        reasonLabel: 'Daño / reparación',
                        reasonPlaceholder: 'Describe el daño o reparación'
                    }
                );
                if (!danoReparacion) return;
            } else if (startsServiceCycle) {
                const confirmed = await window.confirmarAccion(
                    'Se guardará la fecha de envío y comenzará el KPI de tiempo de retorno CAPMOVIL. El ciclo se cerrará cuando el estado cambie al regresar el equipo.',
                    { titulo: status === 'Garantía' ? 'Iniciar seguimiento de garantía' : 'Registrar envío a CAPMOVIL', confirmLabel: 'Iniciar seguimiento' }
                );
                if (!confirmed) return;
            }
            button.disabled = true;
            try {
                if (status === 'Enviados CAP') {
                    await window.exportarSalidaCelularesCap([currentEquipment], 'reparacion');
                }
                const response = await apiRequest({
                    action: 'actualizar_estado_equipo', id, estado: status, danoReparacion
                });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo actualizar el estado');
                await window.cargarEquipos();
                const message = startsServiceCycle
                    ? 'Trazabilidad iniciada; se medirá el tiempo hasta el retorno del celular.'
                    : closesServiceCycle
                        ? 'Retorno registrado; el ciclo de tiempo de CAPMOVIL quedó cerrado.'
                        : 'Estado del celular actualizado.';
                window.mostrarAlerta(message, 'success');
            } catch (error) {
                button.disabled = false;
                window.mostrarAlerta(error.message, 'error');
            }
        };

        window.eliminarEquipo = async function(id) {
            if (!canReconcileInventory) {
                window.mostrarAlerta('Solo un administrador puede eliminar celulares.', 'error');
                return;
            }
            const confirmed = await window.confirmarAccion(
                'El celular dejará de aparecer en el inventario activo. Se conservará archivado para auditoría.',
                { titulo: 'Eliminar celular', danger: true, confirmLabel: 'Eliminar celular' }
            );
            if (!confirmed) return;
            try {
                const response = await apiRequest({ action: 'eliminar_equipo', id });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo archivar el celular');
                selectedEquipmentIds.delete(id);
                await window.cargarEquipos();
                window.mostrarAlerta('Celular eliminado del inventario activo y archivado.', 'success');
            } catch (error) {
                window.mostrarAlerta(error.message, 'error');
            }
        };

        window.buscarEquipoMaestro = async function() {
            const input = document.getElementById('equipment-imei-suffix');
            const button = document.getElementById('btn-equipment-imei-search');
            const results = document.getElementById('equipment-imei-results');
            const suffix = input.value.trim();
            if (!/^\d{6,15}$/.test(suffix)) {
                results.textContent = 'Escribe al menos 6 dígitos del IMEI; puedes ingresar más para precisar la búsqueda.';
                input.focus();
                return;
            }
            button.disabled = true;
            results.textContent = 'Buscando en el maestro de celulares...';
            try {
                const response = await apiRequest({ action: 'buscar_equipo_maestro', imeiConsulta: suffix });
                const result = await response.json();
                if (result.status !== 'success') throw new Error(result.message || 'No se pudo consultar el maestro');
                equipmentMasterMatches = Array.isArray(result.data) ? result.data : [];
                if (!equipmentMasterMatches.length) {
                    results.textContent = 'No se encontraron equipos con ese IMEI.';
                    return;
                }
                results.innerHTML = equipmentMasterMatches.map((item, index) => {
                    const description = [item.modelo, item.imei ? `IMEI ${item.imei}` : '', item.ubicacionSam]
                        .filter(Boolean).map(window.escapeHtml).join(' · ') || 'Equipo sin modelo ni serial en el maestro';
                    return `<div class="equipment-imei-match">
                        <p>${description}</p>
                        <button type="button" class="btn-secondary" data-master-match="${index}"><i class="fa-solid fa-arrow-down-to-bracket" aria-hidden="true"></i> Usar datos</button>
                    </div>`;
                }).join('');
            } catch (error) {
                equipmentMasterMatches = [];
                results.textContent = error.message;
            } finally {
                button.disabled = false;
            }
        };

        document.getElementById('equipment-imei-suffix').addEventListener('input', event => {
            event.currentTarget.value = event.currentTarget.value.replace(/\D/g, '').slice(0, 15);
        });
        document.getElementById('btn-equipment-imei-search').addEventListener('click', window.buscarEquipoMaestro);
        document.getElementById('equipment-imei-suffix').addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                window.buscarEquipoMaestro();
            }
        });
        document.getElementById('equipment-imei-results').addEventListener('click', event => {
            const button = event.target.closest('[data-master-match]');
            if (!button) return;
            const match = equipmentMasterMatches[Number(button.dataset.masterMatch)];
            if (!match) return;
            if (match.modelo) document.getElementById('equipment-model').value = match.modelo;
            if (match.imei) document.getElementById('equipment-imei').value = match.imei;
            document.getElementById('equipment-location').value = match.ubicacionSam || '';
            document.getElementById('equipment-condition').focus();
            document.getElementById('equipment-feedback').textContent = 'Modelo, IMEI y ubicación cargados; verifica la condición y el estado del celular.';
        });
        document.getElementById('equipment-table-body').addEventListener('click', event => {
            const deleteButton = event.target.closest('[data-equipment-delete]');
            if (deleteButton) {
                window.eliminarEquipo(deleteButton.dataset.equipmentDelete);
                return;
            }
            const saveButton = event.target.closest('[data-equipment-save]');
            if (!saveButton) return;
            const select = saveButton.closest('tr').querySelector('[data-equipment-state]');
            window.actualizarEstadoEquipo(saveButton.dataset.equipmentSave, select.value, saveButton);
        });

        window.switchTab = function(tabName, tabElement) {
            document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.getElementById('tab-' + tabName).classList.add('active');
            document.querySelectorAll('.tab').forEach(tab => {
                const isActive = tab === tabElement;
                tab.setAttribute('aria-selected', String(isActive));
                tab.tabIndex = isActive ? 0 : -1;
            });
            tabElement.classList.add('active');
            if (tabName === 'dashboard') window.cargarDashboard();
            if (['registro', 'solicitudes', 'catalogo'].includes(tabName)) window.cargarCatalogo();
            if (tabName === 'equipos') window.cargarEquipos();
            if (tabName === 'despachos') window.cargarSamOtsDespachos();
            if (tabName === 'capmovil') window.cargarCapMovil();
            if (tabName === 'solicitudes') window.cargarSolicitudes();
            if (tabName === 'reportes') {
                window.cargarSamOtsDespachos();
                window.cargarAnaliticaInventario();
                window.cargarGastosMensuales();
            }
            if (tabName === 'historial') {
                document.querySelector('[data-history-view="accessories"]')?.click();
            }
        }

        document.querySelector('[role="tablist"]').addEventListener('keydown', event => {
            const tabKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
            if (!tabKeys.includes(event.key)) return;
            const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
            const currentIndex = tabs.indexOf(event.target);
            if (currentIndex < 0) return;
            event.preventDefault();
            const nextIndex = event.key === 'Home'
                ? 0
                : event.key === 'End'
                    ? tabs.length - 1
                    : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            tabs[nextIndex].focus();
            tabs[nextIndex].click();
        });

        const historyMatchesColumn = (row, column) => {
            const selected = historyFilters[column.key];
            if (!selected.length) return true;
            const option = column.value(row);
            return Boolean(option && selected.includes(option.value));
        };

        const getEquipmentBaseFilterRows = () => {
            const search = document.getElementById('equipment-search').value.trim().toLocaleLowerCase('es');
            const status = document.getElementById('equipment-status-filter').value;
            return equipmentRows.filter(item => {
                const matchesSearch = `${item.modelo} ${item.imei} ${item.ubicacionSam}`.toLocaleLowerCase('es').includes(search);
                return matchesSearch && (status === 'all' || item.estado === status);
            });
        };

        const equipmentMatchesColumn = (row, column) => {
            const selected = equipmentFilters[column.key];
            return !selected.length || selected.includes(column.value(row));
        };

        const getEquipmentFilterOptions = columnKey => {
            const column = equipmentFilterColumns.find(item => item.key === columnKey);
            const otherColumns = equipmentFilterColumns.filter(item => item.key !== columnKey);
            const options = new Set();
            getEquipmentBaseFilterRows().forEach(row => {
                if (otherColumns.every(item => equipmentMatchesColumn(row, item))) options.add(column.value(row));
            });
            return [...options].sort((first, second) =>
                first.localeCompare(second, 'es', { numeric: true, sensitivity: 'base' })
            );
        };

        const pruneEquipmentFilters = startAtIndex => {
            equipmentFilterColumns.slice(startAtIndex).forEach(column => {
                const allowedValues = new Set(getEquipmentFilterOptions(column.key));
                equipmentFilters[column.key] = equipmentFilters[column.key].filter(value => allowedValues.has(value));
            });
        };

        const renderEquipmentFilterPopover = () => {
            if (!activeEquipmentFilter) return;
            const column = equipmentFilterColumns.find(item => item.key === activeEquipmentFilter);
            const options = getEquipmentFilterOptions(column.key);
            const selectedValues = equipmentFilters[column.key];
            const container = document.getElementById('equipment-filter-options');
            document.getElementById('equipment-filter-title').textContent = `Filtrar por ${column.label}`;
            document.getElementById('equipment-filter-count').textContent =
                selectedValues.length ? `${selectedValues.length} seleccionada${selectedValues.length === 1 ? '' : 's'}` : `${options.length} opciones`;
            document.getElementById('equipment-filter-select-all').disabled =
                !options.length || options.every(value => selectedValues.includes(value));
            container.innerHTML = options.length
                ? options.map((value, index) => {
                    const id = `equipment-filter-${column.key}-${index}`;
                    const checked = selectedValues.includes(value);
                    return `<label class="history-filter-option" for="${id}">
                        <input id="${id}" type="checkbox" value="${window.escapeHtml(value)}" ${checked ? 'checked' : ''}>
                        <span>${window.escapeHtml(value)}</span>
                    </label>`;
                }).join('')
                : '<p class="history-filter-empty">No hay opciones disponibles para esta columna.</p>';
        };

        const positionEquipmentFilterPopover = () => {
            const popover = document.getElementById('equipment-filter-popover');
            if (!activeEquipmentFilterTrigger || popover.hidden) return;
            const anchor = activeEquipmentFilterTrigger.getBoundingClientRect();
            const margin = 12;
            const width = Math.min(340, window.innerWidth - margin * 2);
            popover.style.width = `${width}px`;
            popover.style.left = `${Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin))}px`;
            popover.style.top = `${Math.min(anchor.bottom + 8, window.innerHeight - popover.offsetHeight - margin)}px`;
            if (popover.getBoundingClientRect().top < margin) popover.style.top = `${margin}px`;
        };

        const updateEquipmentFilterIndicators = () => {
            let activeColumns = 0;
            let activeSelections = 0;
            equipmentFilterColumns.forEach(column => {
                const count = equipmentFilters[column.key].length;
                if (count) activeColumns++;
                activeSelections += count;
                const trigger = document.querySelector(`[data-equipment-filter-trigger="${column.key}"]`);
                trigger.classList.toggle('is-active', count > 0);
                trigger.setAttribute('aria-label', count
                    ? `Filtrar por ${column.label}; ${count} seleccionada${count === 1 ? '' : 's'}`
                    : `Filtrar por ${column.label}`);
                trigger.dataset.selectedCount = count ? String(count) : '';
            });
            document.getElementById('equipment-clear-column-filters').hidden = activeSelections === 0;
            document.getElementById('equipment-filter-summary').textContent = activeSelections
                ? `${activeColumns} columna${activeColumns === 1 ? '' : 's'} · ${activeSelections} opción${activeSelections === 1 ? '' : 'es'} seleccionada${activeSelections === 1 ? '' : 's'}`
                : 'Filtra seleccionando una o varias opciones por columna';
        };

        const getHistoryFilterOptions = columnKey => {
            const otherColumns = historyFilterColumns.filter(column => column.key !== columnKey);
            const options = new Map();
            historyMovementRows.forEach(row => {
                if (!otherColumns.every(column => historyMatchesColumn(row, column))) return;
                const option = historyFilterColumns.find(column => column.key === columnKey).value(row);
                if (option && option.value && !options.has(option.value)) options.set(option.value, option.label);
            });
            return [...options.entries()].sort((first, second) =>
                first[1].localeCompare(second[1], 'es', { numeric: true, sensitivity: 'base' })
            );
        };

        const pruneHistoryFilters = startAtIndex => {
            historyFilterColumns.slice(startAtIndex).forEach(column => {
                const allowedValues = new Set(getHistoryFilterOptions(column.key).map(([value]) => value));
                historyFilters[column.key] = historyFilters[column.key].filter(value => allowedValues.has(value));
            });
        };

        const renderHistoryFilterPopover = () => {
            if (!activeHistoryFilter) return;
            const column = historyFilterColumns.find(item => item.key === activeHistoryFilter);
            const options = getHistoryFilterOptions(column.key);
            const selectedValues = historyFilters[column.key];
            const container = document.getElementById('history-filter-options');
            document.getElementById('history-filter-title').textContent = `Filtrar por ${column.label.toLocaleLowerCase('es')}`;
            document.getElementById('history-filter-count').textContent =
                selectedValues.length ? `${selectedValues.length} seleccionada${selectedValues.length === 1 ? '' : 's'}` : `${options.length} opciones`;
            document.getElementById('history-filter-select-all').disabled =
                !options.length || options.every(([value]) => selectedValues.includes(value));
            container.innerHTML = options.length
                ? options.map(([value, label], index) => {
                    const id = `history-filter-${column.key}-${index}`;
                    const checked = selectedValues.includes(value);
                    return `<label class="history-filter-option" for="${id}">
                        <input id="${id}" type="checkbox" value="${window.escapeHtml(value)}" ${checked ? 'checked' : ''}>
                        <span>${window.escapeHtml(label)}</span>
                    </label>`;
                }).join('')
                : `<p class="history-filter-empty">${window.escapeHtml(column.emptyLabel)}</p>`;
        };

        const positionHistoryFilterPopover = () => {
            const popover = document.getElementById('history-filter-popover');
            if (!activeHistoryFilterTrigger || popover.hidden) return;
            const anchor = activeHistoryFilterTrigger.getBoundingClientRect();
            const margin = 12;
            const width = Math.min(340, window.innerWidth - margin * 2);
            popover.style.width = `${width}px`;
            popover.style.left = `${Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin))}px`;
            popover.style.top = `${Math.min(anchor.bottom + 8, window.innerHeight - popover.offsetHeight - margin)}px`;
            if (popover.getBoundingClientRect().top < margin) popover.style.top = `${margin}px`;
        };

        const updateHistoryFilterIndicators = () => {
            let activeColumns = 0;
            let activeSelections = 0;
            historyFilterColumns.forEach(column => {
                const count = historyFilters[column.key].length;
                if (count) activeColumns++;
                activeSelections += count;
                const trigger = document.querySelector(`[data-history-filter-trigger="${column.key}"]`);
                trigger.classList.toggle('is-active', count > 0);
                trigger.setAttribute('aria-label', count ? `Filtrar por ${column.label}; ${count} seleccionada${count === 1 ? '' : 's'}` : `Filtrar por ${column.label}`);
                trigger.dataset.selectedCount = count ? String(count) : '';
            });
            const clearButton = document.getElementById('history-clear-column-filters');
            clearButton.hidden = activeSelections === 0;
            document.getElementById('history-filter-summary').textContent =
                activeSelections
                    ? `${activeColumns} columna${activeColumns === 1 ? '' : 's'} · ${activeSelections} opción${activeSelections === 1 ? '' : 'es'} seleccionada${activeSelections === 1 ? '' : 's'}`
                    : 'Filtra seleccionando una o varias opciones por columna';
        };

        window.renderizarHistorial = function() {
            const body = document.getElementById('history-table-body');
            const rows = historyMovementRows.filter(row =>
                historyFilterColumns.every(column => historyMatchesColumn(row, column))
            ).sort((first, second) => {
                const firstTime = new Date(first.fechaHora).getTime() || 0;
                const secondTime = new Date(second.fechaHora).getTime() || 0;
                return (firstTime - secondTime) * historyDateSortDirection;
            });
            const sortButton = document.getElementById('history-date-sort');
            if (!sortButton || !body) throw new Error('No se encontró la tabla de historial o su control de orden');
            sortButton.closest('th').setAttribute('aria-sort', historyDateSortDirection === 1 ? 'ascending' : 'descending');
            sortButton.innerHTML = `Fecha <i class="fa-solid ${historyDateSortDirection === 1 ? 'fa-arrow-up-short-wide' : 'fa-arrow-down-wide-short'}" aria-hidden="true"></i>`;
            updateHistoryFilterIndicators();
            if (activeHistoryFilter) {
                renderHistoryFilterPopover();
                positionHistoryFilterPopover();
            }
            const resultCount = document.getElementById('history-result-count');
            const totalPages = Math.max(1, Math.ceil(rows.length / HISTORY_PAGE_SIZE));
            historyPage = Math.min(historyPage, totalPages);
            const pageRows = rows.slice((historyPage - 1) * HISTORY_PAGE_SIZE, historyPage * HISTORY_PAGE_SIZE);
            if (resultCount) resultCount.textContent = `${rows.length.toLocaleString('es-CO')} movimientos · página ${historyPage} de ${totalPages}`;
            updateHistoryPagination(historyPage, totalPages, 'history');
            if (!rows.length) {
                body.innerHTML = '<tr><td colspan="9">No hay movimientos para los filtros seleccionados.</td></tr>';
                return;
            }
            body.innerHTML = pageRows.map(row => {
                const date = row.fechaHora ? new Date(row.fechaHora).toLocaleString('es-CO') : '';
                const canAnnul = canReconcileInventory && row.estado === 'Confirmado' && !row.relacionada;
                const statusClass = String(row.estado || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const actions = canAnnul
                    ? `<button type="button" class="btn-secondary photo-button" onclick="window.anularMovimiento('${window.escapeHtml(row.idTransaccion)}')">Anular</button>`
                    : `${window.escapeHtml(row.relacionada || (row.justificacionAnulacion ? `Anulada: ${row.justificacionAnulacion}` : 'Sin acciones'))}`;
                return `<tr class="history-row">
                    <td data-label="Fecha">${window.escapeHtml(date)}</td>
                    <td data-label="Artículo"><strong>${window.escapeHtml(window.nombreArticulo(row.idArticulo))}</strong></td>
                    <td data-label="Tipo"><span class="movement-type">${window.escapeHtml(row.tipoMovimiento)}</span></td>
                    <td data-label="Cantidad"><span class="movement-quantity">${Number(row.cantidad) || 0}</span></td>
                    <td data-label="Cliente/Proveedor">${window.escapeHtml(row.clienteProveedor || row.entregadoA || '—')}</td>
                    <td data-label="Regional">${window.escapeHtml(row.regional || row.regionalOrigen || row.regionalDestino || '—')}</td>
                    <td data-label="Estado"><span class="movement-status status-${statusClass}">${window.escapeHtml(row.estado)}</span></td>
                    <td data-label="Usuario">${window.escapeHtml(row.registradoPor)}</td>
                    <td data-label="Acción"><div class="history-actions">${actions}</div></td>
                </tr>`;
            }).join('');
        };

        const updateHistoryPagination = (page, totalPages, type) => {
            const prefix = type === 'equipment' ? 'equipment-history' : 'history';
            const previous = document.getElementById(`${prefix}-previous`);
            const next = document.getElementById(`${prefix}-next`);
            const label = document.getElementById(`${prefix}-page`);
            if (!previous || !next || !label) return;
            previous.disabled = page <= 1;
            next.disabled = page >= totalPages;
            label.textContent = `Página ${page} de ${totalPages}`;
        };

        window.cargarHistorial = function(force = false) {
            const body = document.getElementById('history-table-body');
            if (!body) {
                window.mostrarAlerta('No se encontró la tabla del historial. Recarga la aplicación para actualizar su interfaz.', 'error');
                return;
            }
            const payload = {
                action: 'obtener_movimientos',
                desde: document.getElementById('history-from')?.value || '',
                hasta: document.getElementById('history-to')?.value || '',
                filtro: document.getElementById('history-filter')?.value.trim() || ''
            };
            const cacheKey = JSON.stringify(payload);
            if (force) {
                historyCache = null;
                invalidateApiCache();
            }
            if (historyCache?.key === cacheKey) {
                historyMovementRows = historyCache.rows;
                pruneHistoryFilters(0);
                window.renderizarHistorial();
                return Promise.resolve();
            }
            body.innerHTML = '<tr><td colspan="9">Cargando movimientos...</td></tr>';

            window.renderizarHistorialEquipos = function() {
                const body = document.getElementById('equipment-history-table-body');
                const rows = equipmentHistoryRows;
                const totalPages = Math.max(1, Math.ceil(rows.length / HISTORY_PAGE_SIZE));
                equipmentHistoryPage = Math.min(equipmentHistoryPage, totalPages);
                updateHistoryPagination(equipmentHistoryPage, totalPages, 'equipment');
                if (!rows.length) {
                    body.innerHTML = '<tr><td colspan="6">No hay movimientos de celulares para los filtros seleccionados.</td></tr>';
                    return;
                }
                const pageRows = rows.slice((equipmentHistoryPage - 1) * HISTORY_PAGE_SIZE, equipmentHistoryPage * HISTORY_PAGE_SIZE);
                body.innerHTML = pageRows.map(row => {
                    const date = row.fechaHora ? new Date(row.fechaHora).toLocaleString('es-CO') : '';
                    return `<tr>
                        <td data-label="Fecha">${window.escapeHtml(date)}</td>
                        <td data-label="IMEI"><strong>${window.escapeHtml(row.imei || 'No disponible')}</strong></td>
                        <td data-label="Modelo">${window.escapeHtml(row.modelo)}</td>
                        <td data-label="Movimiento">${window.escapeHtml(`${row.estadoAnterior || 'Nuevo'} → ${row.estadoNuevo || 'Sin estado'}`)}</td>
                        <td data-label="Estado nuevo">${window.escapeHtml(row.estadoNuevo)}</td>
                        <td data-label="Usuario">${window.escapeHtml(row.registradoPor)}</td>
                    </tr>`;
                }).join('');
            };

            window.cargarHistorialEquipos = function(force = false) {
                const body = document.getElementById('equipment-history-table-body');
                if (!body) return;
                const payload = {
                    action: 'obtener_historial_equipos',
                    desde: document.getElementById('equipment-history-from')?.value || '',
                    hasta: document.getElementById('equipment-history-to')?.value || '',
                    filtro: document.getElementById('equipment-history-filter')?.value.trim() || ''
                };
                const cacheKey = JSON.stringify(payload);
                if (force) {
                    equipmentHistoryCache = null;
                    invalidateApiCache();
                }
                if (equipmentHistoryCache?.key === cacheKey) {
                    equipmentHistoryRows = equipmentHistoryCache.rows;
                    equipmentHistoryPage = 1;
                    window.renderizarHistorialEquipos();
                    return Promise.resolve();
                }
                body.innerHTML = '<tr><td colspan="6">Cargando movimientos de celulares...</td></tr>';
                return apiRequest(payload).then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo cargar el historial de celulares');
                    equipmentHistoryRows = Array.isArray(result.data) ? result.data : [];
                    equipmentHistoryCache = { key: cacheKey, rows: equipmentHistoryRows };
                    equipmentHistoryPage = 1;
                    window.renderizarHistorialEquipos();
                }).catch(error => {
                    body.innerHTML = `<tr><td colspan="6">${window.escapeHtml(error.message)}</td></tr>`;
                });
            };
            return apiRequest(payload)
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo cargar el historial');
                    historyMovementRows = Array.isArray(result.data) ? result.data : [];
                    historyCache = { key: cacheKey, rows: historyMovementRows };
                    pruneHistoryFilters(0);
                    window.renderizarHistorial();
                }).catch(error => { body.innerHTML = `<tr><td colspan="9">${window.escapeHtml(error.message)}</td></tr>`; });
        };

        window.anularMovimiento = function(idTransaccion) {
            window.procesarAnulacionMovimiento(idTransaccion);
        };

        window.procesarAnulacionMovimiento = async function(idTransaccion) {
            if (!canReconcileInventory) {
                window.mostrarAlerta('Solo un administrador puede anular movimientos', 'error');
                return;
            }
            const justificacion = await window.confirmarAccion(
                'El movimiento quedará marcado como anulado y se conservará en el historial.',
                { titulo: 'Anular movimiento', danger: true, confirmLabel: 'Anular movimiento', requireReason: true }
            );
            if (!justificacion) return;
            apiRequest({ action: 'anular_movimiento', idTransaccion, justificacion })
                .then(response => response.json()).then(result => {
                    if (result.status !== 'success') throw new Error(result.message || 'No se pudo anular el movimiento');
                    window.mostrarAlerta('Movimiento anulado correctamente; no se creó una transacción inversa.', 'success');
                    window.cargarHistorial();
                    window.cargarCatalogo();
                    window.cargarDashboard();
                }).catch(error => window.mostrarAlerta(error.message, 'error'));
        };

        document.getElementById('btn-history-search').addEventListener('click', () => {
            historyPage = 1;
            window.cargarHistorial(true);
        });
        document.getElementById('btn-equipment-history-search').addEventListener('click', () => {
            equipmentHistoryPage = 1;
            window.cargarHistorialEquipos(true);
        });
        document.getElementById('history-previous').addEventListener('click', () => {
            if (historyPage > 1) { historyPage--; window.renderizarHistorial(); }
        });
        document.getElementById('history-next').addEventListener('click', () => {
            historyPage++;
            window.renderizarHistorial();
        });
        document.getElementById('equipment-history-previous').addEventListener('click', () => {
            if (equipmentHistoryPage > 1) {
                equipmentHistoryPage--;
                window.renderizarHistorialEquipos();
            }
        });
        document.getElementById('equipment-history-next').addEventListener('click', () => {
            equipmentHistoryPage++;
            window.renderizarHistorialEquipos();
        });
        document.querySelectorAll('[data-history-view]').forEach(button => {
            button.addEventListener('click', () => {
                const view = button.dataset.historyView;
                document.querySelectorAll('[data-history-view]').forEach(tab => {
                    const selected = tab === button;
                    tab.classList.toggle('active', selected);
                    tab.setAttribute('aria-selected', String(selected));
                });
                document.querySelectorAll('[data-history-panel]').forEach(panel => {
                    panel.hidden = panel.dataset.historyPanel !== view;
                });
                if (view === 'equipment') window.cargarHistorialEquipos();
                else window.cargarHistorial();
            });
        });
        const equipmentPopover = document.getElementById('equipment-filter-popover');
        const closeEquipmentFilterPopover = () => {
            equipmentPopover.hidden = true;
            activeEquipmentFilter = '';
            activeEquipmentFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeEquipmentFilterTrigger = null;
        };
        const openEquipmentFilterPopover = trigger => {
            const column = trigger.dataset.equipmentFilterTrigger;
            if (activeEquipmentFilter === column && !equipmentPopover.hidden) {
                closeEquipmentFilterPopover();
                return;
            }
            activeEquipmentFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeEquipmentFilter = column;
            activeEquipmentFilterTrigger = trigger;
            trigger.setAttribute('aria-expanded', 'true');
            renderEquipmentFilterPopover();
            equipmentPopover.hidden = false;
            positionEquipmentFilterPopover();
        };
        document.querySelectorAll('[data-equipment-filter-trigger]').forEach(trigger => {
            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('click', () => openEquipmentFilterPopover(trigger));
        });
        equipmentPopover.addEventListener('change', event => {
            if (!event.target.matches('input[type="checkbox"]') || !activeEquipmentFilter) return;
            const selectedValues = equipmentFilters[activeEquipmentFilter];
            if (event.target.checked) {
                if (!selectedValues.includes(event.target.value)) selectedValues.push(event.target.value);
            } else {
                equipmentFilters[activeEquipmentFilter] = selectedValues.filter(value => value !== event.target.value);
            }
            pruneEquipmentFilters(0);
            window.renderizarEquipos();
        });
        document.getElementById('equipment-filter-select-all').addEventListener('click', () => {
            if (!activeEquipmentFilter) return;
            equipmentFilters[activeEquipmentFilter] = getEquipmentFilterOptions(activeEquipmentFilter);
            pruneEquipmentFilters(0);
            window.renderizarEquipos();
        });
        document.getElementById('equipment-clear-column-filters').addEventListener('click', () => {
            equipmentFilterColumns.forEach(column => { equipmentFilters[column.key] = []; });
            closeEquipmentFilterPopover();
            window.renderizarEquipos();
        });
        document.getElementById('equipment-filter-clear').addEventListener('click', () => {
            if (!activeEquipmentFilter) return;
            const columnIndex = equipmentFilterColumns.findIndex(column => column.key === activeEquipmentFilter);
            equipmentFilters[activeEquipmentFilter] = [];
            pruneEquipmentFilters(columnIndex + 1);
            window.renderizarEquipos();
        });
        document.getElementById('equipment-filter-done').addEventListener('click', closeEquipmentFilterPopover);
        document.getElementById('equipment-filter-close').addEventListener('click', closeEquipmentFilterPopover);
        const capCyclePopover = document.getElementById('cap-cycle-filter-popover');
        const closeCapCycleFilterPopover = () => {
            capCyclePopover.hidden = true;
            activeCapCycleFilter = '';
            activeCapCycleFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeCapCycleFilterTrigger = null;
        };
        const openCapCycleFilterPopover = trigger => {
            const column = trigger.dataset.capCycleFilterTrigger;
            if (activeCapCycleFilter === column && !capCyclePopover.hidden) {
                closeCapCycleFilterPopover();
                return;
            }
            activeCapCycleFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeCapCycleFilter = column;
            activeCapCycleFilterTrigger = trigger;
            trigger.setAttribute('aria-expanded', 'true');
            renderCapCycleFilterPopover();
            capCyclePopover.hidden = false;
            positionCapCycleFilterPopover();
        };
        document.querySelectorAll('[data-cap-cycle-filter-trigger]').forEach(trigger => {
            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('click', () => openCapCycleFilterPopover(trigger));
        });
        capCyclePopover.addEventListener('change', event => {
            if (!event.target.matches('input[type="checkbox"]') || !activeCapCycleFilter) return;
            const selectedValues = capCycleFilters[activeCapCycleFilter];
            if (event.target.checked) {
                if (!selectedValues.includes(event.target.value)) selectedValues.push(event.target.value);
            } else {
                capCycleFilters[activeCapCycleFilter] = selectedValues.filter(value => value !== event.target.value);
            }
            pruneCapCycleFilters(0);
            window.renderizarCiclosCapMovil();
            renderCapCycleFilterPopover();
            positionCapCycleFilterPopover();
        });
        document.getElementById('cap-cycle-filter-select-all').addEventListener('click', () => {
            if (!activeCapCycleFilter) return;
            capCycleFilters[activeCapCycleFilter] = getCapCycleFilterOptions(activeCapCycleFilter);
            pruneCapCycleFilters(0);
            window.renderizarCiclosCapMovil();
            renderCapCycleFilterPopover();
            positionCapCycleFilterPopover();
        });
        document.getElementById('cap-cycle-clear-filters').addEventListener('click', () => {
            capCycleFilterColumns.forEach(column => { capCycleFilters[column.key] = []; });
            closeCapCycleFilterPopover();
            window.renderizarCiclosCapMovil();
        });
        document.getElementById('cap-cycle-filter-clear').addEventListener('click', () => {
            if (!activeCapCycleFilter) return;
            const columnIndex = capCycleFilterColumns.findIndex(column => column.key === activeCapCycleFilter);
            capCycleFilters[activeCapCycleFilter] = [];
            pruneCapCycleFilters(columnIndex + 1);
            window.renderizarCiclosCapMovil();
            renderCapCycleFilterPopover();
            positionCapCycleFilterPopover();
        });
        document.getElementById('cap-cycle-filter-done').addEventListener('click', closeCapCycleFilterPopover);
        document.getElementById('cap-cycle-filter-close').addEventListener('click', closeCapCycleFilterPopover);
        document.getElementById('history-date-sort').addEventListener('click', () => {
            historyDateSortDirection *= -1;
            window.renderizarHistorial();
        });
        const historyPopover = document.getElementById('history-filter-popover');
        const closeHistoryFilterPopover = () => {
            historyPopover.hidden = true;
            activeHistoryFilter = '';
            activeHistoryFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeHistoryFilterTrigger = null;
        };
        const openHistoryFilterPopover = trigger => {
            const column = trigger.dataset.historyFilterTrigger;
            if (activeHistoryFilter === column && !historyPopover.hidden) {
                closeHistoryFilterPopover();
                return;
            }
            activeHistoryFilterTrigger?.setAttribute('aria-expanded', 'false');
            activeHistoryFilter = column;
            activeHistoryFilterTrigger = trigger;
            trigger.setAttribute('aria-expanded', 'true');
            renderHistoryFilterPopover();
            historyPopover.hidden = false;
            positionHistoryFilterPopover();
        };
        document.querySelectorAll('[data-history-filter-trigger]').forEach(trigger => {
            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('click', () => openHistoryFilterPopover(trigger));
        });
        historyPopover.addEventListener('change', event => {
            if (!event.target.matches('input[type="checkbox"]') || !activeHistoryFilter) return;
            const selectedValues = historyFilters[activeHistoryFilter];
            if (event.target.checked) {
                if (!selectedValues.includes(event.target.value)) selectedValues.push(event.target.value);
            } else {
                historyFilters[activeHistoryFilter] = selectedValues.filter(value => value !== event.target.value);
            }
            pruneHistoryFilters(0);
            window.renderizarHistorial();
        });
        document.getElementById('history-filter-select-all').addEventListener('click', () => {
            if (!activeHistoryFilter) return;
            historyFilters[activeHistoryFilter] = getHistoryFilterOptions(activeHistoryFilter).map(([value]) => value);
            pruneHistoryFilters(0);
            window.renderizarHistorial();
        });
        document.getElementById('history-clear-column-filters').addEventListener('click', () => {
            historyFilterColumns.forEach(column => { historyFilters[column.key] = []; });
            closeHistoryFilterPopover();
            window.renderizarHistorial();
        });
        document.getElementById('history-filter-clear').addEventListener('click', () => {
            if (!activeHistoryFilter) return;
            const columnIndex = historyFilterColumns.findIndex(column => column.key === activeHistoryFilter);
            historyFilters[activeHistoryFilter] = [];
            pruneHistoryFilters(columnIndex + 1);
            window.renderizarHistorial();
        });
        document.getElementById('history-filter-done').addEventListener('click', closeHistoryFilterPopover);
        document.getElementById('history-filter-close').addEventListener('click', closeHistoryFilterPopover);
        document.addEventListener('click', event => {
            if (historyPopover.hidden || historyPopover.contains(event.target) || event.target.closest('[data-history-filter-trigger]')) return;
            closeHistoryFilterPopover();
        });
        document.addEventListener('click', event => {
            if (equipmentPopover.hidden || equipmentPopover.contains(event.target) || event.target.closest('[data-equipment-filter-trigger]')) return;
            closeEquipmentFilterPopover();
        });
        document.addEventListener('click', event => {
            if (capCyclePopover.hidden || capCyclePopover.contains(event.target) || event.target.closest('[data-cap-cycle-filter-trigger]')) return;
            closeCapCycleFilterPopover();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !historyPopover.hidden) closeHistoryFilterPopover();
            if (event.key === 'Escape' && !equipmentPopover.hidden) closeEquipmentFilterPopover();
            if (event.key === 'Escape' && !capCyclePopover.hidden) closeCapCycleFilterPopover();
        });
        window.addEventListener('resize', () => {
            positionHistoryFilterPopover();
            positionEquipmentFilterPopover();
            positionCapCycleFilterPopover();
        });
        window.addEventListener('scroll', () => {
            positionHistoryFilterPopover();
            positionEquipmentFilterPopover();
            positionCapCycleFilterPopover();
        }, true);

        document.querySelectorAll('[role="tab"]').forEach(tab => {
            tab.addEventListener('keydown', event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                tab.click();
            });
        });

        window.tipoMovimientoActual = function() {
            return document.getElementById('tipoMov').value;
        };

        window.cambiarMovimientoUI = function(tipo) {
            const providerRequired = ['Entrada', 'Devolucion'].includes(tipo);
            const reasonRequired = ['Ajuste positivo', 'Ajuste negativo', 'Baja por daño'].includes(tipo);
            document.getElementById('salida-fields').style.display = tipo === 'Salida' ? 'block' : 'none';
            document.getElementById('provider-field').style.display = providerRequired ? 'block' : 'none';
            document.getElementById('reason-field').style.display = reasonRequired ? 'block' : 'none';
            document.getElementById('movement-helper').textContent = tipo === 'Entrada' ? 'Destino fijo: Comunicaciones, Bogotá.' : tipo === 'Devolucion' ? 'Devuelve al proveedor un artículo dañado, incorrecto o cubierto por garantía.' : reasonRequired ? 'El motivo queda registrado para auditoría.' : '';
            distributionConfirmed = tipo === 'Salida' ? distributionConfirmed : false;
            distributionConfirmed = false;
            document.getElementById('distribution-review').style.display = 'none';
            window.renderizarCarrito();
        }

        window.cambiarMovimientoUI('Salida');
