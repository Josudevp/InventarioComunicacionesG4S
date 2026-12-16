// API de Inventario Comunicaciones G4S.
// Hojas del archivo principal:
//   Inventario accesorios: A=ID, B=Categoria, C=Descripcion, D=Stock inicial,
//   E=Entradas, F=Salidas, G=Stock_Actual, H=Stock_Minimo_Alerta, I=Foto_URL.
//   Registro de Movimientos: A=ID_Transaccion, B=Fecha_Hora, C=ID_Articulo,
//   D=Tipo_Movimiento, E=Cantidad, F=Registrado_Por, G=Entregado_A_Usuario,
//   H=Cliente_Proveedor, I=Regional, J=Estado, K=ID_Transaccion_Relacionada,
//   L=Motivo, M=Regional_Origen, N=Regional_Destino, O=Clave_Idempotencia,
//   P=Huella_Solicitud, Q=Justificacion_Anulacion.
//
// Propiedades recomendadas:
//   SPREADSHEET_ID: ID del archivo principal (opcional si el script esta vinculado al Sheet).
//   PHOTOS_FOLDER_ID: carpeta de Drive para fotografias.
//   ADMIN_USERS: usuarios separados por coma autorizados a crear accesorios.
//   CATALOG_EDITOR_USERS: usuarios separados por coma autorizados a crear y editar accesorios.

var ID_BOVEDA_USUARIOS = "1CSj9D793DGZkxtGadmeTYIOu05ClPhhcOYnxZLzpnWw";
var CONFIG = {
  mainSheetIdProperty: "SPREADSHEET_ID",
  photosFolderProperty: "PHOTOS_FOLDER_ID",
  adminsProperty: "ADMIN_USERS",
  catalogEditorsProperty: "CATALOG_EDITOR_USERS",
  usersSheetIndex: 0,
  inventorySheet: "Inventario accesorios",
  legacyInventorySheet: "Maestro de inventario",
  movementsSheet: "Registro de Movimientos",
  requestsSheet: "Solicitudes accesorios",
  legacyRequestsSheet: "Solicitudes",
  equipmentMasterSheet: "Equipos",
  equipmentSheet: "Inventario de celulares",
  equipmentHistorySheet: "Historial de celulares",
  equipmentArchiveSheet: "Celulares archivados",
  samOtsSheet: "Pegar_GestionOts",
  samOtsDetailsSheet: "Pegar_DetalleOTT",
  samOtsHistorySheet: "Historial Gestion OTs",
  samOtsHistoryHeaders: ["OTT", "SOL", "Cliente", "Regional", "Ciudad", "Tipo_Servicio", "Puesto", "Motivo_Servicio", "Fecha_Registro", "Fecha_Cierre", "Estado_OT", "Estado_SOL", "Dias_Gestion"],
  samOtsDetailsHistorySheet: "Historial Detalle OTT",
  samOtsDetailsHistoryHeaders: ["OTT", "Puesto", "Motivo_Servicio"],
  equipmentDispatchesSheet: "Despachos equipos",
  equipmentDispatchHeaders: ["ID_Despacho", "Fecha_Despacho", "Mes_Despacho", "Fecha_Registro_App", "OTT", "SOL", "Cliente", "Region", "Ciudad", "Tipo_Servicio", "Fecha_Registro_OT", "Fecha_Cierre_OT", "Estado_OT", "Estado_SOL", "Dias_Gestion", "IMEI", "ID_Equipo", "Modelo", "Registrado_Por", "ID_Lote", "Fecha_Lote", "Linea_Asignada", "Puesto"],
  dispatchHistoryExportSheet: "Tabla de historial de despachos",
  dispatchHistoryExportHeaders: ["SOL", "Regional", "Cliente", "Estado_SOL", "Fecha_Registro", "IMEI", "Modelo", "Fecha_Despacho", "Registrado_Por"],
  radiosSheet: "Inventario radios",
  radioArchiveSheet: "Radios archivados",
  radioAccessoriesSheet: "Inventario accesorios radios",
  radioDispatchesSheet: "Historial despachos radios",
  radioHistorySheet: "Historial estados radios",
  radioAccessoryMovementsSheet: "Movimientos accesorios radios",
  repairCostsSheet: "Costos reparacion por dano",
  repairCostHeaders: ["Dano_Reparacion", "Costo_Unitario_COP", "Actualizado_Por", "Fecha_Actualizacion"],
  capDispositionSheet: "Lotes CAP disposición",
  capRepairSheet: "Lotes CAP reparación",
  equipmentHeaders: ["ID_Equipo", "Fecha_Recepcion", "Modelo", "Dato legado", "Dano_Reparacion", "Estado", "Registrado_Por", "Fecha_Actualizacion", "Actualizado_Por", "IMEI", "Ubicacion_SAM"],
  equipmentArchiveHeaders: ["ID_Equipo", "Fecha_Recepcion", "Modelo", "Dato legado", "Dano_Reparacion", "Estado", "Registrado_Por", "Fecha_Actualizacion", "Actualizado_Por", "IMEI", "Ubicacion_SAM", "Fecha_Archivado", "Motivo_Archivo", "Archivado_Por"],
  capDispositionHeaders: ["ID_Lote", "Fecha_Creacion", "Fecha_Entrega", "Motivo", "Responsable_Entrega", "Responsable_Recibe", "Evidencia_URL", "Estado_Lote", "ID_Equipo", "IMEI", "Modelo", "Dano_Reparacion", "Ubicacion_SAM", "Registrado_Por"],
  capRepairHeaders: ["ID_Lote", "Fecha_Creacion", "Fecha_Entrega", "Motivo", "Responsable_Entrega", "Responsable_Recibe", "Evidencia_URL", "Estado_Lote", "ID_Equipo", "IMEI", "Modelo", "Dano_Reparacion", "Ubicacion_SAM", "Registrado_Por"],
  equipmentHistoryHeaders: ["ID_Cambio", "Fecha_Hora", "ID_Equipo", "Dato legado", "Modelo", "Estado_Anterior", "Estado_Nuevo", "Registrado_Por", "Motivo"],
  radiosHeaders: ["Serial_Radio", "Modelo", "Estado_Inventario", "Fecha_Despacho", "Cliente_Asignado", "Regional_Destino", "Guia_TCC", "Estado_Despacho", "Fuente", "Registrado_Por", "Fecha_Actualizacion"],
  radioArchiveHeaders: ["Serial_Radio", "Modelo", "Estado_Inventario", "Fecha_Despacho", "Cliente_Asignado", "Regional_Destino", "Guia_TCC", "Estado_Despacho", "Fuente", "Registrado_Por", "Fecha_Actualizacion", "Fecha_Archivado", "Motivo_Archivo", "Archivado_Por"],
  radioAccessoriesHeaders: ["ID_Accesorio", "Accesorio", "Modelo_Radio", "Stock_Inicial", "Total_Despachado", "Stock_Disponible", "Stock_Minimo", "Estado_Alerta", "Fuente", "Registrado_Por", "Fecha_Actualizacion"],
  radioDispatchHeaders: ["ID_Despacho", "Clave_Deduplicacion", "Fecha", "Serial_Cantidad", "Modelo", "Accesorios", "Cliente", "Regional", "Guia_TCC", "Solicitud_APP", "ID_Traslado_SAM", "Evidencia", "Estado", "Validacion", "Fuente", "Registrado_Por", "Fecha_Importacion", "Tipo_Registro", "Cantidad", "Serial_Radio"],
  radioHistoryHeaders: ["ID_Evento", "Clave_Evento", "Fecha_Hora", "Serial_Radio", "Estado_Anterior", "Estado_Nuevo", "Cliente", "Regional", "Guia_TCC", "Tipo_Evento", "Registrado_Por"],
  radioAccessoryMovementHeaders: ["ID_Movimiento", "Fecha_Hora", "ID_Accesorio", "Accesorio", "Modelo_Radio", "Tipo_Movimiento", "Cantidad", "Stock_Despues", "Referencia", "Registrado_Por", "Clave_Idempotencia"],
  radioStatuses: ["Disponible", "En tránsito", "Despachado", "En reparación", "Garantía", "Dañado", "Disposición final"],
  equipmentStatuses: ["Disponible", "Dañado", "Disposición final", "Garantía", "Enviados CAP", "Despachado a puesto"],
  equipmentRegistrationStatuses: ["Disponible", "Dañado", "Disposición final"],
  requestHeaders: ["ID_Solicitud", "Fecha_Registro", "Registrado_Por", "Cliente", "Regional", "Entregado_A", "ID_Articulo", "Descripcion", "Cantidad", "Estado", "Proveedor", "Fecha_Solicitud_Proveedor", "Fecha_Recepcion", "Fecha_Entrega", "ID_Transaccion_Recepcion", "ID_Transaccion_Entrega", "Observaciones", "Actualizado_Por", "Fecha_Actualizacion", "Costo_Unitario_COP", "Correo_Solicitante", "Gmail_Thread_ID", "Gmail_Thread_URL", "Fecha_Revision_Disponibilidad", "Justificacion_Anulacion", "Tipo_Solicitud", "Cantidad_Entregada", "Cantidad_Solicitada_Proveedor", "Cantidad_Recibida_Proveedor", "Cantidad_Faltante_Cerrada"],
  requestStatuses: ["Registrada", "Revisión de disponibilidad", "Recepción parcial", "Parcialmente entregada", "Solicitada", "Recibida", "Entregada", "Cerrada", "Anulada"],
  movementHeaders: ["ID_Transaccion", "Fecha_Hora", "ID_Articulo", "Tipo_Movimiento", "Cantidad", "Registrado_Por", "Entregado_A_Usuario", "Cliente_Proveedor", "Regional", "Estado", "ID_Transaccion_Relacionada", "Motivo", "Regional_Origen", "Regional_Destino", "Clave_Idempotencia", "Huella_Solicitud", "Justificacion_Anulacion"],
  movementTypes: ["Entrada", "Salida", "Devolucion", "Ajuste positivo", "Ajuste negativo", "Baja por daño"],
  inventoryActiveColumn: 10,
  inventoryCostColumn: 11,
  sessionTtlSeconds: 21600,
  passwordIterations: 10000,
  maxLoginAttempts: 5,
  lockoutSeconds: 900,
  userFailedAttemptsColumn: 5,
  userLockedUntilColumn: 6,
  userLastLoginColumn: 7
};

// Ejecuta esta funcion una vez desde el editor de Apps Script con la cuenta
// configurada en "Ejecutar como" para conceder y comprobar acceso a Drive.
function autorizarDrive() {
  var folderId = PropertiesService.getScriptProperties().getProperty(CONFIG.photosFolderProperty);
  if (!folderId) throw new Error("Falta configurar PHOTOS_FOLDER_ID");
  var folder = DriveApp.getFolderById(folderId.trim());
  Logger.log("Carpeta autorizada: " + folder.getName() + " (" + folder.getId() + ")");
}

function getEquipmentHistory_(data, session) {
  var rows = equipmentHistorySheet_().getDataRange().getValues();
  var equipmentRows = equipmentSheet_().getDataRange().getValues();
  var archivedRows = equipmentArchiveSheet_().getDataRange().getValues();
  var imeiById = Object.create(null);
  equipmentRows.slice(1).concat(archivedRows.slice(1)).forEach(function(equipment) {
    var equipmentId = clean_(equipment[0], 100);
    if (equipmentId) imeiById[equipmentId] = clean_(equipment[9], 20);
  });
  var from = clean_(data.desde, 30);
  var to = clean_(data.hasta, 30);
  var filter = clean_(data.filtro, 200).toLowerCase();
  var result = [];
  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    if (!row[0]) continue;
    var date = row[1] instanceof Date ? row[1] : new Date(row[1]);
    var dateKey = isNaN(date.getTime()) ? "" : Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
    var historyImei = clean_(row[3], 20);
    var imei = imeiById[clean_(row[2], 100)] || (/^\d{15}$/.test(historyImei) ? historyImei : "");
    var text = (row.join(" ") + " " + imei).toLowerCase();
    if (from && dateKey < from) continue;
    if (to && dateKey > to) continue;
    if (filter && text.indexOf(filter) < 0) continue;
    result.push({
      idCambio: clean_(row[0], 100),
      fechaHora: date,
      imei: imei || "No disponible",
      idEquipo: clean_(row[2], 100),
      modelo: clean_(row[4], 100),
      estadoAnterior: canonicalEquipmentStatus_(row[5]),
      estadoNuevo: canonicalEquipmentStatus_(row[6]),
      registradoPor: clean_(row[7], 100)
    });
  }
  result.sort(function(a, b) { return b.fechaHora.getTime() - a.fechaHora.getTime(); });
  var page = pagination_(data, 500);
  return json_({
    status: "success",
    usuario: session.usuario,
    data: result.slice(page.offset, page.offset + page.limit),
    pagination: { offset: page.offset, limit: page.limit, total: result.length, hasMore: page.offset + page.limit < result.length }
  });
}

function chronologicalEquipmentHistory_(rows) {
  return rows.slice(1).map(function(row, index) {
    var date = row[1] instanceof Date ? row[1] : new Date(row[1]);
    return { row: row, date: date, index: index };
  }).filter(function(event) {
    return !isNaN(event.date.getTime());
  }).sort(function(first, second) {
    return first.date.getTime() - second.date.getTime() || first.index - second.index;
  });
}

function doGet() {
  return json_({ status: "success", message: "API Enterprise activa" });
}

// Elimina activadores de procesamiento de correo creados por versiones anteriores.
function desactivarProcesamientoAutomaticoCorreos() {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  triggers.forEach(function(trigger) {
    if (trigger.getHandlerFunction() === "procesarCorreosInventario") {
      ScriptApp.deleteTrigger(trigger);
      removed++;
    }
  });
  return "Procesamiento automatico desactivado; activadores eliminados: " + removed;
}

function doPost(e) {
  try {
    var data = parse_(e);
    var action = String(data.action || "registrar_movimiento");
    if (action === "login") return login_(data);

    var session = requireSession_(data);
    if (action === "cerrar_sesion") return logout_(data);
    if (action === "cambiar_clave") return changePassword_(data, session);
    if (action === "obtener_catalogo") return getCatalog_(session);
    if (action === "obtener_movimientos") return getMovements_(data, session);
    if (action === "auditar_inventario") return auditInventory_(session);
    if (action === "reparar_formulas_inventario") return rebuildInventoryFormulas_(session);
    if (action === "obtener_dashboard") return getDashboard_(session, data);
    if (action === "obtener_capmovil") return getCapMovil_(session);
    if (action === "importar_historial_cap") return importCapHistory_(data, session);
    if (action === "limpiar_ciclos_cap_sin_imei") return cleanCapCyclesWithoutImei_(session);
    if (action === "obtener_analitica_inventario") return getInventoryInsights_(data, session);
    if (action === "obtener_gastos_mensuales") return getMonthlyExpenses_(session);
    if (action === "guardar_costo_reparacion") return saveRepairCost_(data, session);
    if (action === "obtener_solicitudes") return getRequests_(data, session);
    if (action === "obtener_equipos") return getEquipment_(session);
    if (action === "obtener_despachos_samm") return getSamEquipmentDispatchData_(session);
    if (action === "registrar_despacho_samm") return registerSamEquipmentDispatch_(data, session);
    if (action === "registrar_despachos_samm") return registerSamEquipmentDispatchBatch_(data, session);
    if (action === "obtener_radios") return getRadios_(session);
    if (action === "importar_radios_excel") return importRadiosWorkbook_(data, session);
    if (action === "registrar_radio") return registerRadio_(data, session);
    if (action === "actualizar_estado_radio") return updateRadioStatuses_(data, session);
    if (action === "despachar_radios") return dispatchRadios_(data, session);
    if (action === "registrar_entrada_accesorio_radio") return receiveRadioAccessory_(data, session);
    if (action === "obtener_historial_equipos") return getEquipmentHistory_(data, session);
    if (action === "buscar_equipo_maestro") return searchEquipmentMaster_(data);
    if (action === "registrar_equipo") return registerEquipment_(data, session);
    if (action === "registrar_equipos_lote") return registerEquipmentBatch_(data, session);
    if (action === "actualizar_estado_equipo") return updateEquipmentStatus_(data, session);
    if (action === "actualizar_estados_equipos") return updateEquipmentStatuses_(data, session);
    if (action === "registrar_lote_salida_cap") return registerCapDispositionLot_(data, session);
    if (action === "registrar_lote_salida_reparacion") return registerCapRepairLot_(data, session);
    if (action === "eliminar_equipo") return deleteEquipment_(data, session);
    if (action === "crear_solicitud") return createRequest_(data, session);
    if (action === "revisar_disponibilidad_solicitud") return checkRequestAvailability_(data, session);
    if (action === "despachar_solicitud_parcial") return dispatchRequestPartially_(data, session);
    if (action === "actualizar_estado_solicitud") return updateRequestStatus_(data, session);
    if (action === "registrar_recepcion_parcial_solicitud") return receiveSupplierPartially_(data, session);
    if (action === "cerrar_saldo_proveedor_solicitud") return closeSupplierBalance_(data, session);
    if (action === "registrar_movimiento") return registerMovement_(data, session);
    if (action === "anular_movimiento") return annulMovement_(data, session);
    if (action === "crear_accesorio") return createAccessory_(data, session);
    if (action === "actualizar_accesorio") return updateAccessory_(data, session);
    if (action === "subir_fotografia") return uploadPhoto_(data, session);
    return json_({ status: "error", message: "Accion no permitida" });
  } catch (error) {
    console.error(error);
    return json_({ status: "error", message: error.message || String(error) });
  }
}

function login_(data) {
  var userName = clean_(data.usuario, 100);
  var password = String(data.clave || "");
  if (!userName || !password) throw new Error("Credenciales incompletas");

  var users = SpreadsheetApp.openById(ID_BOVEDA_USUARIOS).getSheets()[CONFIG.usersSheetIndex];
  ensureUserSecurityColumns_(users);
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var rows = users.getDataRange().getValues();
    var matched = null;
    var matchedRow = 0;
    for (var i = 1; i < rows.length; i++) {
      var active = rows[i].length < 4 || String(rows[i][3]).toLowerCase() !== "false";
      if (active && String(rows[i][0]).trim().toLowerCase() === userName.toLowerCase()) {
        matched = rows[i];
        matchedRow = i + 1;
        break;
      }
    }
    if (!matched) throw new Error("Credenciales invalidas");

    var lockedUntil = matched[CONFIG.userLockedUntilColumn - 1];
    if (lockedUntil && new Date(lockedUntil).getTime() > Date.now()) {
      throw new Error("Cuenta bloqueada temporalmente. Intenta nuevamente mas tarde");
    }

    if (!verifyPassword_(password, String(matched[1] || ""))) {
      recordFailedLogin_(users, matchedRow, matched);
      throw new Error("Credenciales invalidas");
    }

    var storedPassword = String(matched[1] || "");
    var updates = [[0, "", new Date()]];
    users.getRange(matchedRow, CONFIG.userFailedAttemptsColumn, 1, 3).setValues(updates);
    if (!isPasswordHash_(storedPassword)) {
      users.getRange(matchedRow, 2).setValue(hashPassword_(password));
    }

    var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, "");
    var session = {
      usuario: String(matched[0]).trim(),
      rol: String(matched[2] || "usuario").trim(),
      sessionVersion: userSessionVersion_(matched[0])
    };
    CacheService.getScriptCache().put(sessionKey_(token), JSON.stringify(session), CONFIG.sessionTtlSeconds);
    return json_({ status: "success", usuario: session.usuario, token: token, permissions: permissions_(session) });
  } finally {
    lock.releaseLock();
  }
}

function requireSession_(data) {
  var token = clean_(data.token, 200);
  if (!token) throw new Error("Sesion requerida");
  var cache = CacheService.getScriptCache();
  var raw = cache.get(sessionKey_(token));
  if (!raw) throw new Error("Sesion expirada");
  var session = JSON.parse(raw);
  if (String(session.sessionVersion || "0") !== userSessionVersion_(session.usuario)) {
    cache.remove(sessionKey_(token));
    throw new Error("Sesion revocada");
  }
  CacheService.getScriptCache().put(sessionKey_(token), raw, CONFIG.sessionTtlSeconds);
  return session;
}

function logout_(data) {
  CacheService.getScriptCache().remove(sessionKey_(clean_(data.token, 200)));
  return json_({ status: "success" });
}

function migrarClavesLegadasAHash() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var users = SpreadsheetApp.openById(ID_BOVEDA_USUARIOS).getSheets()[CONFIG.usersSheetIndex];
    var rows = users.getDataRange().getValues();
    var migrated = 0;
    for (var i = 1; i < rows.length; i++) {
      var stored = String(rows[i][1] || "");
      if (!stored) continue;
      if (isPasswordHash_(stored)) continue;
      users.getRange(i + 1, 2).setValue(hashPassword_(stored));
      migrated++;
    }
    console.log("Contraseñas migradas a hash: " + migrated);
    return migrated;
  } finally {
    lock.releaseLock();
  }
}

function changePassword_(data, session) {
  if (clean_(data.usuario, 100).toLowerCase() !== session.usuario.toLowerCase()) {
    throw new Error("Usuario invalido");
  }
  var oldPassword = String(data.claveAntigua || "");
  var newPassword = String(data.claveNueva || "");
  if (newPassword.length < 8) throw new Error("La nueva clave debe tener al menos 8 caracteres");

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var users = SpreadsheetApp.openById(ID_BOVEDA_USUARIOS).getSheets()[CONFIG.usersSheetIndex];
    ensureUserSecurityColumns_(users);
    var rows = users.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim().toLowerCase() === session.usuario.toLowerCase() &&
          verifyPassword_(oldPassword, String(rows[i][1] || ""))) {
        revokeUserSessions_(session.usuario);
        users.getRange(i + 1, 2).setValue(hashPassword_(newPassword));
        users.getRange(i + 1, CONFIG.userFailedAttemptsColumn, 1, 2).setValues([[0, ""]]);
        CacheService.getScriptCache().remove(sessionKey_(clean_(data.token, 200)));
        return json_({ status: "success" });
      }
    }
    throw new Error("Usuario o contraseña actual incorrectos");
  } finally {
    lock.releaseLock();
  }
}

function getCatalog_(session) {
  var sheet = inventorySheet_();
  ensureInventoryCostColumn_(sheet);
  var rows = sheet.getDataRange().getValues();
  var ledger = calculateStockLedger_(rows, movementSheet_().getDataRange().getValues());
  var catalog = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    catalog.push({
      idArticulo: clean_(rows[i][0], 100),
      categoria: clean_(rows[i][1], 100),
      descripcion: clean_(rows[i][2], 200),
      stockActual: number_(ledger.balances[clean_(rows[i][0], 100)]),
      stockInicial: rows[i][3] === "" || rows[i][3] == null || !isFinite(Number(rows[i][3]))
        ? null
        : number_(rows[i][3]),
      stockMinimo: number_(rows[i][7]),
      costoUnitario: number_(rows[i][CONFIG.inventoryCostColumn - 1]),
      fotoUrl: clean_(rows[i][8], 500),
      activo: rows[i].length < CONFIG.inventoryActiveColumn || String(rows[i][CONFIG.inventoryActiveColumn - 1]).toLowerCase() !== "false"
    });
  }
  return json_({ status: "success", usuario: session.usuario, permissions: permissions_(session), data: catalog });
}

function auditInventory_(session) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return auditInventoryData_();
  } finally {
    lock.releaseLock();
  }
}

function auditInventoryData_() {
  var inventory = inventorySheet_();
  var inventoryRows = inventory.getDataRange().getValues();
  var movements = movementSheet_();
  ensureMovementHeaders_(movements);
  var movementRows = movements.getDataRange().getValues();
  var ledger = calculateStockLedger_(inventoryRows, movementRows);
  var issues = [];
  for (var i = 1; i < inventoryRows.length; i++) {
    var id = clean_(inventoryRows[i][0], 100);
    if (!id) continue;
    var ledgerStock = number_(ledger.balances[id]);
    var sheetStock = number_(inventoryRows[i][6]);
    var unknown = Boolean(ledger.unknownMovements[id]);
    var firstNegative = findFirstNegativeMovement_(id, number_(inventoryRows[i][3]), movementRows);
    if (Math.abs(ledgerStock - sheetStock) > 0.0001 || ledgerStock < 0 || unknown) {
      issues.push({
        idArticulo: id,
        descripcion: clean_(inventoryRows[i][2], 200),
        stockEnHoja: sheetStock,
        stockSegunMovimientos: ledgerStock,
        diferencia: sheetStock - ledgerStock,
        stockNegativo: ledgerStock < 0,
        movimientosInvalidos: unknown,
        primerMovimientoNegativo: firstNegative
      });
    }
  }
  return json_({ status: "success", data: { articulosRevisados: Math.max(inventoryRows.length - 1, 0), inconsistencias: issues } });
}

function rebuildInventoryFormulas_(session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede reparar formulas de inventario");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    neutralizeLegacyAnnulmentInverses_(movementSheet_());
    var inventory = inventorySheet_();
    refreshInventoryFormulas_(inventory, inventory.getLastRow());
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return auditInventory_(session);
}

function neutralizeLegacyAnnulmentInverses_(movements) {
  var rows = movements.getDataRange().getValues();
  var annulledIds = Object.create(null);
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][9] || "") === "Anulado") annulledIds[String(rows[i][0])] = true;
  }
  var updated = 0;
  for (var j = 1; j < rows.length; j++) {
    var relatedId = String(rows[j][10] || "");
    if (!relatedId || !annulledIds[relatedId] ||
        String(rows[j][9] || "Confirmado") !== "Confirmado" ||
        String(rows[j][11] || "").indexOf("Anulacion de ") !== 0) continue;
    movements.getRange(j + 1, 10).setValue("Anulado");
    updated++;
  }
  return updated;
}

function findFirstNegativeMovement_(id, openingStock, movementRows) {
  var balance = openingStock;
  for (var i = 1; i < movementRows.length; i++) {
    var row = movementRows[i];
    if (clean_(row[2], 100) !== id || !isCountedMovementStatus_(row[9])) continue;
    var type = clean_(row[3], 100);
    if (CONFIG.movementTypes.indexOf(type) < 0) continue;
    var quantity = Number(row[4]);
    if (!Number.isInteger(quantity) || quantity < 1) continue;
    var next = balance + movementEffect_(type) * quantity;
    if (next < 0 && balance >= 0) {
      return {
        idTransaccion: clean_(row[0], 100),
        tipoMovimiento: type,
        cantidad: quantity,
        fechaHora: row[1],
        saldoAntes: balance,
        saldoDespues: next
      };
    }
    balance = next;
  }
  return null;
}

function getMovements_(data, session) {
  var sheet = movementSheet_();
  ensureMovementHeaders_(sheet);
  var rows = sheet.getDataRange().getValues();
  var from = clean_(data.desde, 30);
  var to = clean_(data.hasta, 30);
  var filter = clean_(data.filtro, 200).toLowerCase();
  var page = pagination_(data, 500);
  var result = [];
  var total = 0;
  for (var i = rows.length - 1; i >= 1; i--) {
    var row = rows[i];
    if (!row[0]) continue;
    var date = row[1] instanceof Date ? row[1] : new Date(row[1]);
    var dateKey = isNaN(date.getTime()) ? "" : Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
    if (from && dateKey < from) continue;
    if (to && dateKey > to) continue;
    var text = row.slice(0, 17).join(" ").toLowerCase();
    if (filter && text.indexOf(filter) < 0) continue;
    if (total >= page.offset && result.length < page.limit) {
      result.push({
        idTransaccion: clean_(row[0], 100), fechaHora: date,
        mes: dateKey.slice(0, 7),
        idArticulo: clean_(row[2], 100), tipoMovimiento: clean_(row[3], 100),
        cantidad: number_(row[4]), registradoPor: clean_(row[5], 100),
        entregadoA: clean_(row[6], 150), clienteProveedor: clean_(row[7], 150),
        regional: clean_(row[8], 100), estado: clean_(row[9], 50) || "Confirmado",
        relacionada: clean_(row[10], 100), motivo: clean_(row[11], 200),
        regionalOrigen: clean_(row[12], 100), regionalDestino: clean_(row[13], 100),
        justificacionAnulacion: clean_(row[16], 500)
      });
    }
    total++;
  }
  return json_({
    status: "success",
    usuario: session.usuario,
    data: result,
    pagination: { offset: page.offset, limit: page.limit, total: total, hasMore: page.offset + page.limit < total }
  });
}

function pagination_(data, defaultLimit) {
  var limit = data.limite == null ? defaultLimit : Number(data.limite);
  var offset = data.offset == null ? 0 : Number(data.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000 || !Number.isInteger(offset) || offset < 0) {
    throw new Error("Paginacion invalida");
  }
  return { limit: limit, offset: offset };
}

function getCapMovil_(session) {
  var now = new Date();
  var equipmentSheet = equipmentSheet_();
  sincronizarUbicacionesEquipos_(equipmentSheet);
  var equipmentRows = equipmentSheet.getDataRange().getValues();
  var archivedRows = equipmentArchiveSheet_().getDataRange().getValues();
  var historyRows = equipmentHistorySheet_().getDataRange().getValues();
  var historyEvents = chronologicalEquipmentHistory_(historyRows);
  var equipmentMetrics = getEquipmentDashboardMetrics_(now, {
    equipmentRows: equipmentRows,
    archivedRows: archivedRows,
    historyRows: historyRows,
    historyEvents: historyEvents
  });
  var repairLotRows = capRepairSheet_().getDataRange().getValues();
  var imeiById = Object.create(null);
  equipmentRows.slice(1).concat(archivedRows.slice(1)).forEach(function(row) {
    var equipmentId = clean_(row[0], 100);
    if (equipmentId) imeiById[equipmentId] = clean_(row[9], 20);
  });
  var repairReasonByCycle = Object.create(null);
  var repairReasonByEquipment = Object.create(null);
  for (var repairIndex = 1; repairIndex < repairLotRows.length; repairIndex++) {
    var repairRow = repairLotRows[repairIndex];
    var repairDate = repairRow[2] instanceof Date
      ? Utilities.formatDate(repairRow[2], Session.getScriptTimeZone(), "yyyy-MM-dd")
      : clean_(repairRow[2], 10).slice(0, 10);
    var repairEquipmentId = clean_(repairRow[8], 100);
    var repairReason = clean_(repairRow[11], 500);
    var repairKey = repairEquipmentId + "|" + repairDate;
    if (repairEquipmentId && repairReason) {
      if (repairDate) repairReasonByCycle[repairKey] = repairReason;
      if (!repairReasonByEquipment[repairEquipmentId]) {
        repairReasonByEquipment[repairEquipmentId] = { count: 0, motivo: repairReason };
      }
      repairReasonByEquipment[repairEquipmentId].count++;
    }
  }
  var open = Object.create(null);
  var lastDamageReasonById = Object.create(null);
  var cycles = [];
  for (var h = 0; h < historyEvents.length; h++) {
    var history = historyEvents[h].row;
    var id = clean_(history[2], 100);
    var date = historyEvents[h].date;
    var next = canonicalEquipmentStatus_(history[6]);
    if (!id || isNaN(date.getTime())) continue;
    if (next === "Dañado" && clean_(history[8], 500)) {
      lastDamageReasonById[id] = clean_(history[8], 500);
    }
    if (next === "Enviados CAP") {
      var sentDateKey = Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
      var repairReason = repairReasonByCycle[id + "|" + sentDateKey];
      var uniqueRepair = repairReasonByEquipment[id];
      open[id] = {
        id: id,
        sentAt: date,
        model: clean_(history[4], 100),
        motivo: clean_(history[8], 500) ||
          repairReason ||
          (uniqueRepair && uniqueRepair.count === 1 ? uniqueRepair.motivo : "") ||
          lastDamageReasonById[id] ||
          ""
      };
      continue;
    }
    if (!open[id]) continue;
    if (["Disponible", "Dañado", "Despachado a puesto"].indexOf(next) >= 0) {
      var cycle = open[id];
      var elapsedDays = (date.getTime() - cycle.sentAt.getTime()) / 86400000;
      cycles.push({
        id: id,
        modelo: cycle.model,
        imei: imeiById[id] || (/^\d{15}$/.test(clean_(history[3], 20)) ? clean_(history[3], 20) : ""),
        fechaEnvio: cycle.sentAt,
        fechaRetorno: date,
        dias: Math.round(elapsedDays * 10) / 10,
        estadoRetorno: next,
        motivo: cycle.motivo || "No registrado"
      });
      delete open[id];
      if (next === "Disponible" || next === "Despachado a puesto") delete lastDamageReasonById[id];
    }
  }
  cycles.sort(function(a, b) { return b.fechaRetorno.getTime() - a.fechaRetorno.getTime(); });
  var pending = equipmentMetrics.pendientes.filter(function(item) { return item.estado === "Enviados CAP"; });
  var requestRows = requestSheet_().getDataRange().getValues();
  var requests = Object.create(null);
  for (var r = 1; r < requestRows.length; r++) {
    var row = requestRows[r];
    var requestId = clean_(row[0], 100);
    if (!requestId || dashboardSupplierName_(row[10]) !== "CAPMOVIL") continue;
    if (!requests[requestId]) {
      requests[requestId] = {
        idSolicitud: requestId,
        estado: clean_(row[9], 30) || "Registrada",
        fechaRegistro: row[1],
        fechaSolicitudProveedor: row[11],
        fechaRecepcion: row[12],
        items: [],
        unidades: 0
      };
    }
    var quantity = number_(row[8]);
    requests[requestId].items.push({
      descripcion: clean_(row[7], 200) || clean_(row[6], 100),
      cantidad: quantity
    });
    requests[requestId].unidades += quantity;
  }
  var accessoryRequests = Object.keys(requests).map(function(id) { return requests[id]; })
    .sort(function(a, b) { return new Date(b.fechaRegistro).getTime() - new Date(a.fechaRegistro).getTime(); });
  var requestStates = Object.create(null);
  accessoryRequests.forEach(function(request) {
    requestStates[request.estado] = (requestStates[request.estado] || 0) + 1;
  });
  var totalDays = cycles.reduce(function(sum, cycle) {
    return sum + (cycle.fechaRetorno.getTime() - cycle.fechaEnvio.getTime()) / 86400000;
  }, 0);
  var averageDays = cycles.length ? Math.round(totalDays / cycles.length * 10) / 10 : null;
  var maxDays = cycles.length ? Math.max.apply(null, cycles.map(function(cycle) { return cycle.dias; })) : null;
  var lotRows = capDispositionSheet_().getDataRange().getValues();
  var lotes = Object.create(null);
  for (var l = 1; l < lotRows.length; l++) {
    var lotRow = lotRows[l];
    var lotId = clean_(lotRow[0], 100);
    if (!lotId) continue;
    if (!lotes[lotId]) {
      lotes[lotId] = {
        idLote: lotId,
        fechaCreacion: lotRow[1],
        fechaEntrega: lotRow[2],
        motivo: clean_(lotRow[3], 100),
        responsableEntrega: clean_(lotRow[4], 150),
        responsableRecibe: clean_(lotRow[5], 150),
        evidencia: clean_(lotRow[6], 500),
        estado: clean_(lotRow[7], 50),
        equipos: []
      };
    }
    lotes[lotId].equipos.push({
      imei: clean_(lotRow[9], 20),
      modelo: clean_(lotRow[10], 100),
      danoReparacion: clean_(lotRow[11], 500)
    });
  }
  var lotesReparacion = Object.create(null);
  for (var lr = 1; lr < repairLotRows.length; lr++) {
    var repairRow = repairLotRows[lr];
    var repairLotId = clean_(repairRow[0], 100);
    if (!repairLotId) continue;
    if (!lotesReparacion[repairLotId]) {
      lotesReparacion[repairLotId] = {
        idLote: repairLotId,
        fechaCreacion: repairRow[1],
        fechaEntrega: repairRow[2],
        motivo: clean_(repairRow[3], 100),
        responsableEntrega: clean_(repairRow[4], 150),
        responsableRecibe: clean_(repairRow[5], 150),
        evidencia: clean_(repairRow[6], 500),
        estado: clean_(repairRow[7], 50),
        equipos: []
      };
    }
    lotesReparacion[repairLotId].equipos.push({
      imei: clean_(repairRow[9], 20),
      modelo: clean_(repairRow[10], 100),
      danoReparacion: clean_(repairRow[11], 500)
    });
  }
  return json_({
    status: "success",
    data: {
      equiposEnCAP: pending.length,
      equiposRetornados: cycles.length,
      retornoPromedioDias: averageDays,
      retornoMaximoDias: maxDays,
      pendientesFueraDePlazo: pending.filter(function(item) { return item.superaPlazoRetorno; }).length,
      pendientes: pending,
      ciclos: cycles,
      solicitudes: accessoryRequests.slice(0, 50),
      solicitudesPorEstado: requestStates,
      solicitudesTotal: accessoryRequests.length,
      unidadesSolicitadas: accessoryRequests.reduce(function(sum, request) { return sum + request.unidades; }, 0),
      lotesSalidaCAP: Object.keys(lotes).map(function(id) { return lotes[id]; }).reverse().slice(0, 30),
      lotesSalidaReparacion: Object.keys(lotesReparacion).map(function(id) { return lotesReparacion[id]; }).reverse().slice(0, 30),
      fechaActualizacion: now
    }
  });
}

function importCapHistory_(data, session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede importar el historial de CAPMOVIL");
  if (!Array.isArray(data.records) || !data.records.length || data.records.length > 1000) {
    throw new Error("El archivo debe contener entre 1 y 1000 filas de historial");
  }
  var replacePrevious = data.reemplazarImportacionAnterior === true;

  var now = new Date();
  var todayKey = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd");
  var equipmentSheet = equipmentSheet_();
  var equipmentRows = equipmentSheet.getDataRange().getValues();
  var archivedRows = equipmentArchiveSheet_().getDataRange().getValues();
  var idByImei = Object.create(null);
  var activeEquipmentByImei = Object.create(null);
  var archivedEquipmentByImei = Object.create(null);
  equipmentRows.slice(1).forEach(function(row, index) {
    var imei = clean_(row[9], 20).replace(/\D/g, "");
    var id = clean_(row[0], 100);
    if (imei && id) {
      idByImei[imei] = id;
      activeEquipmentByImei[imei] = { rowNumber: index + 2, row: row };
    }
  });
  archivedRows.slice(1).forEach(function(row) {
    var imei = clean_(row[9], 20).replace(/\D/g, "");
    var id = clean_(row[0], 100);
    if (imei && id) {
      archivedEquipmentByImei[imei] = row;
      if (!idByImei[imei]) idByImei[imei] = id;
    }
  });

  var history = equipmentHistorySheet_();
  var historyRows = history.getDataRange().getValues();
  var rowsToReplace = [];
  if (replacePrevious) {
    for (var oldIndex = 1; oldIndex < historyRows.length; oldIndex++) {
      if (isImportedCapHistoryEvent_(historyRows[oldIndex])) rowsToReplace.push(oldIndex + 1);
    }
  }
  var imeiById = Object.create(null);
  Object.keys(idByImei).forEach(function(imei) { imeiById[idByImei[imei]] = imei; });
  var knownEvents = Object.create(null);
  var knownEventIds = Object.create(null);
  chronologicalEquipmentHistory_(historyRows).forEach(function(event) {
    var row = event.row;
    if (replacePrevious && isImportedCapHistoryEvent_(row)) return;
    var historyImei = clean_(row[3], 20);
    var imei = imeiById[clean_(row[2], 100)] || (/^\d{15}$/.test(historyImei) ? historyImei : "");
    var state = canonicalEquipmentStatus_(row[6]);
    if (imei && state) {
      var dateKey = Utilities.formatDate(event.date, Session.getScriptTimeZone(), "yyyy-MM-dd");
      var eventKey = imei + "|" + dateKey + "|" + state;
      knownEvents[eventKey] = true;
      knownEventIds[eventKey] = clean_(row[2], 100);
    }
  });

  var additions = [];
  var addedEventIds = Object.create(null);
  var addedEventCycleIds = Object.create(null);
  var duplicateEvents = 0;
  var skipped = { invalid: 0, future: 0, chronology: 0 };
  var validCycles = 0;
  var validRecords = 0;
  var latestByImei = Object.create(null);
  data.records.forEach(function(record) {
    record = record || {};
    var imei = clean_(record && record.imei, 20).replace(/\D/g, "");
    if (!/^\d{15}$/.test(imei)) {
      skipped.invalid++;
      return;
    }
    var sentText = clean_(record.fechaEnvio, 10);
    var returnedText = clean_(record.fechaRetorno, 10);
    var sentAt = capHistoryDate_(sentText);
    var returnedAt = capHistoryDate_(returnedText);
    if ((!sentText && !returnedText) || (sentText && !sentAt) || (returnedText && !returnedAt)) {
      skipped.invalid++;
      return;
    }
    if ((sentText && sentText > todayKey) || (returnedText && returnedText > todayKey)) {
      skipped.future++;
      return;
    }
    if (sentAt && returnedAt && returnedAt < sentAt) {
      skipped.chronology++;
      return;
    }
    validRecords++;
    if (sentAt && returnedAt) validCycles++;

    var model = clean_(record.modelo, 100);
    var cycleKey = imei + "|" + sentText + "|" + returnedText;
    var sourceEvents = [];
    if (sentAt) sourceEvents.push({ date: sentAt, state: "Enviados CAP", previous: "Disponible" });
    if (returnedAt) sourceEvents.push({ date: returnedAt, state: "Disponible", previous: "Enviados CAP" });
    sourceEvents.forEach(function(event) {
      var previousLatest = latestByImei[imei];
      if (!previousLatest || event.date.getTime() > previousLatest.date.getTime() ||
          (event.date.getTime() === previousLatest.date.getTime() && event.state === "Disponible")) {
        latestByImei[imei] = { date: event.date, state: event.state, model: model, cycleKey: cycleKey };
      }
    });
    var equipmentId = "CAP-HIST-" + sha256_(cycleKey).slice(0, 40);
    sourceEvents.some(function(event) {
      var dateKey = Utilities.formatDate(event.date, Session.getScriptTimeZone(), "yyyy-MM-dd");
      var eventKey = imei + "|" + dateKey + "|" + event.state;
      var existingId = knownEventIds[eventKey] || addedEventIds[eventKey];
      if (!existingId) return false;
      equipmentId = existingId;
      return true;
    });
    sourceEvents.forEach(function(event) {
      var dateKey = Utilities.formatDate(event.date, Session.getScriptTimeZone(), "yyyy-MM-dd");
      var eventKey = imei + "|" + dateKey + "|" + event.state;
      if (knownEvents[eventKey] || addedEventIds[eventKey]) {
        duplicateEvents++;
        if (addedEventIds[eventKey]) equipmentId = addedEventIds[eventKey];
        return;
      }
      addedEventIds[eventKey] = equipmentId;
      addedEventCycleIds[eventKey] = cycleKey;
      additions.push([
        "CAP-" + sha256_(eventKey).slice(0, 40),
        event.date,
        equipmentId,
        imei,
        model,
        event.previous,
        event.state,
        clean_(session.usuario, 100),
        event.state === "Enviados CAP" ? clean_(record.motivo, 500) : ""
      ]);
    });
  });

  if (replacePrevious && !validRecords) {
    throw new Error("No hay movimientos válidos en el archivo; no se reemplazó el historial anterior");
  }
  var inventoryCreated = 0;
  var inventoryUpdated = 0;
  var inventoryRemoved = 0;
  var equipmentIdByImei = Object.create(null);
  var equipmentRowsToRemove = [];
  if (replacePrevious) {
    Object.keys(activeEquipmentByImei).forEach(function(imei) {
      var match = activeEquipmentByImei[imei];
      if (clean_(match.row[6], 100) === "CAPMOVIL (Importación histórica)" &&
          clean_(match.row[8], 100) === "CAPMOVIL (Importación histórica)" && !latestByImei[imei]) {
        equipmentRowsToRemove.push(match.rowNumber);
      }
    });
  }
  Object.keys(latestByImei).forEach(function(imei) {
    var latest = latestByImei[imei];
    var active = activeEquipmentByImei[imei];
    var archived = archivedEquipmentByImei[imei];
    var equipmentId = active ? clean_(active.row[0], 100) : archived ? clean_(archived[0], 100) : Utilities.getUuid();
    equipmentIdByImei[imei] = equipmentId;
    var eventDateKey = Utilities.formatDate(latest.date, Session.getScriptTimeZone(), "yyyy-MM-dd");
    var latestEventKey = imei + "|" + eventDateKey + "|" + latest.state;
    if (addedEventIds[latestEventKey]) addedEventIds[latestEventKey] = equipmentId;
    for (var additionIndex = 0; additionIndex < additions.length; additionIndex++) {
      var addition = additions[additionIndex];
      var additionDateKey = Utilities.formatDate(addition[1], Session.getScriptTimeZone(), "yyyy-MM-dd");
      var additionEventKey = addition[3] + "|" + additionDateKey + "|" + addition[6];
      if (addition[3] === imei && addedEventCycleIds[additionEventKey] === latest.cycleKey) {
        addition[2] = equipmentId;
      }
    }

    if (active) {
      var managed = clean_(active.row[6], 100) === "CAPMOVIL (Importación histórica)";
      var updated = active.row.slice(0, CONFIG.equipmentHeaders.length);
      updated[2] = latest.model || clean_(updated[2], 100);
      updated[4] = latest.state === "Disponible" ? "BUEN ESTADO" : "HISTORIAL CAPMOVIL IMPORTADO";
      updated[5] = latest.state;
      updated[7] = now;
      if (managed && (!replacePrevious || clean_(active.row[8], 100) === "CAPMOVIL (Importación histórica)")) {
        updated[8] = "CAPMOVIL (Importación histórica)";
        equipmentSheet.getRange(active.rowNumber, 1, 1, CONFIG.equipmentHeaders.length).setValues([updated]);
        inventoryUpdated++;
      }
    } else if (!archived) {
      var condition = latest.state === "Disponible" ? "BUEN ESTADO" : "HISTORIAL CAPMOVIL IMPORTADO";
      equipmentSheet.getRange(equipmentSheet.getLastRow() + 1, 1, 1, CONFIG.equipmentHeaders.length).setValues([[
        equipmentId,
        "",
        latest.model,
        "",
        condition,
        latest.state,
        "CAPMOVIL (Importación histórica)",
        now,
        "CAPMOVIL (Importación histórica)",
        imei,
        "CAPMOVIL"
      ]]);
      inventoryCreated++;
    }
  });
  equipmentRowsToRemove.sort(function(first, second) { return second - first; });
  equipmentRowsToRemove.forEach(function(rowNumber) {
    equipmentSheet.deleteRow(rowNumber);
    inventoryRemoved++;
  });
  rowsToReplace.sort(function(first, second) { return second - first; });
  rowsToReplace.forEach(function(rowNumber) { history.deleteRow(rowNumber); });
  additions.sort(function(first, second) {
    return first[1].getTime() - second[1].getTime();
  });
  if (additions.length) {
    history.getRange(history.getLastRow() + 1, 1, additions.length, CONFIG.equipmentHistoryHeaders.length)
      .setValues(additions);
  }
  return json_({
    status: "success",
    data: {
      filasAnalizadas: data.records.length,
      ciclosValidos: validCycles,
      movimientosImportados: additions.length,
      movimientosDuplicados: duplicateEvents,
      movimientosAnterioresReemplazados: rowsToReplace.length,
      equiposInventarioCreados: inventoryCreated,
      equiposInventarioActualizados: inventoryUpdated,
      equiposInventarioRetirados: inventoryRemoved,
      omitidos: skipped
    }
  });
}

function cleanCapCyclesWithoutImei_(session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede eliminar ciclos de CAPMOVIL");
  var imeiById = Object.create(null);
  [equipmentSheet_().getDataRange().getValues(), equipmentArchiveSheet_().getDataRange().getValues()]
    .forEach(function(rows) {
      rows.slice(1).forEach(function(row) {
        var id = clean_(row[0], 100);
        var imei = clean_(row[9], 20).replace(/\D/g, "");
        if (id && /^\d{15}$/.test(imei)) imeiById[id] = imei;
      });
    });

  var history = equipmentHistorySheet_();
  var historyRows = history.getDataRange().getValues();
  var openById = Object.create(null);
  var rowsToDelete = [];
  var cyclesDeleted = 0;
  chronologicalEquipmentHistory_(historyRows).forEach(function(event) {
    var row = event.row;
    var id = clean_(row[2], 100);
    if (!id) return;
    var state = canonicalEquipmentStatus_(row[6]);
    var imei = clean_(row[3], 20).replace(/\D/g, "");
    if (!/^\d{15}$/.test(imei)) imei = imeiById[id] || "";
    if (state === "Enviados CAP") {
      openById[id] = { rowNumber: event.index + 2, imei: imei };
      return;
    }
    if (!openById[id] || ["Disponible", "Dañado", "Despachado a puesto"].indexOf(state) < 0) return;
    var sent = openById[id];
    if (!/^\d{15}$/.test(sent.imei) && /^\d{15}$/.test(imei)) sent.imei = imei;
    if (!/^\d{15}$/.test(sent.imei)) {
      rowsToDelete.push(sent.rowNumber, event.index + 2);
      cyclesDeleted++;
    }
    delete openById[id];
  });

  rowsToDelete.sort(function(first, second) { return second - first; });
  rowsToDelete.forEach(function(rowNumber) { history.deleteRow(rowNumber); });
  return json_({
    status: "success",
    data: {
      ciclosEliminados: cyclesDeleted,
      movimientosEliminados: rowsToDelete.length,
      equiposInventarioEliminados: 0
    }
  });
}

function isImportedCapHistoryEvent_(row) {
  var id = clean_(row[0], 100);
  var imei = clean_(row[3], 20).replace(/\D/g, "");
  var state = canonicalEquipmentStatus_(row[6]);
  return /^CAP-[a-f0-9]{40}$/i.test(id) && /^\d{15}$/.test(imei) &&
    ["Enviados CAP", "Disponible"].indexOf(state) >= 0;
}

function capHistoryDate_(value) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  var date = new Date(value + "T12:00:00Z");
  if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

function getDashboard_(session, options) {
  var inventory = inventorySheet_();
  var inventoryRows = inventory.getDataRange().getValues();
  var movementRows = movementSheet_().getDataRange().getValues();
  var ledger = calculateStockLedger_(inventoryRows, movementRows);
  var metrics = { articulos: 0, unidades: 0, stockBajo: 0, agotados: 0 };
  for (var i = 1; i < inventoryRows.length; i++) {
    if (!inventoryRows[i][0]) continue;
    var stock = number_(ledger.balances[clean_(inventoryRows[i][0], 100)]);
    var minimum = number_(inventoryRows[i][7]);
    var active = String(inventoryRows[i][9]).toLowerCase() !== "false";
    metrics.unidades += Math.max(stock, 0);
    if (!active) continue;
    metrics.articulos++;
    if (stock <= 0) metrics.agotados++;
    else if (stock <= minimum) metrics.stockBajo++;
  }

  var requestRows = requestSheet_().getDataRange().getValues();
  var requests = Object.create(null);
  for (var j = 1; j < requestRows.length; j++) {
    var requestRow = requestRows[j];
    var requestId = clean_(requestRow[0], 100);
    if (!requestId) continue;
    if (!requests[requestId]) {
      requests[requestId] = {
        estado: String(requestRow[9] || "Registrada"),
        fechaRegistro: requestRow[1],
        fechaCompra: requestRow[11],
        fechaEntrega: requestRow[13],
        lineas: []
      };
    }
    var supplierQuantity = requestRow[27] === "" || requestRow[27] == null
      ? number_(requestRow[8])
      : number_(requestRow[27]);
    requests[requestId].lineas.push({ cantidad: supplierQuantity, costoUnitario: number_(requestRow[19]) });
  }
  var states = { Registrada: 0, "Revisión de disponibilidad": 0, "Recepción parcial": 0, "Parcialmente entregada": 0, Solicitada: 0, Recibida: 0, Entregada: 0, Cerrada: 0, Anulada: 0 };
  Object.keys(requests).forEach(function(id) { states[requests[id].estado] = (states[requests[id].estado] || 0) + 1; });

  var now = new Date();
  var monthKey = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM");
  var movementMonths = [];
  var movementMonthTotals = Object.create(null);
  var deliveriesByRegional = Object.create(null);
  var deliveriesByArticle = Object.create(null);
  var deliveryPeriodDays = [7, 30, 90];
  var deliveriesByArticlePeriod = Object.create(null);
  deliveryPeriodDays.forEach(function(days) {
    deliveriesByArticlePeriod[days] = Object.create(null);
  });
  var purchasesByMonthSupplier = Object.create(null);
  var purchasesBySupplier = Object.create(null);
  for (var monthOffset = 11; monthOffset >= 0; monthOffset--) {
    var monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
    var movementMonthKey = Utilities.formatDate(monthDate, Session.getScriptTimeZone(), "yyyy-MM");
    movementMonths.push(movementMonthKey);
    movementMonthTotals[movementMonthKey] = { entradas: 0, salidas: 0 };
    purchasesByMonthSupplier[movementMonthKey] = Object.create(null);
  }
  var purchaseMonthKeys = [];
  var purchaseCounts = Object.create(null);
  for (var monthOffset = 0; monthOffset < 6; monthOffset++) {
    var monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
    var purchaseMonthKey = Utilities.formatDate(monthDate, Session.getScriptTimeZone(), "yyyy-MM");
    purchaseMonthKeys.push(purchaseMonthKey);
    purchaseCounts[purchaseMonthKey] = 0;
  }
  var deliveredCount = 0;
  var completedDurationHours = 0;
  var completedDurationCount = 0;
  var purchaseValueThisMonth = 0;
  var purchaseLinesThisMonth = 0;
  var costedLinesThisMonth = 0;
  Object.keys(requests).forEach(function(id) {
    var request = requests[id];
    if (request.estado !== "Anulada") {
      var purchased = request.fechaCompra instanceof Date ? request.fechaCompra : new Date(request.fechaCompra);
      var purchaseDateIsValid = !isNaN(purchased.getTime());
      var purchasedMonth = purchaseDateIsValid ? Utilities.formatDate(purchased, Session.getScriptTimeZone(), "yyyy-MM") : "";
      if (purchaseMonthKeys.indexOf(purchasedMonth) >= 0) purchaseCounts[purchasedMonth]++;
      if (purchasedMonth === monthKey) {
        request.lineas.forEach(function(line) {
          if (line.cantidad <= 0) return;
          purchaseLinesThisMonth++;
          if (line.costoUnitario > 0) {
            purchaseValueThisMonth += line.cantidad * line.costoUnitario;
            costedLinesThisMonth++;
          }
        });
      }
    }
    if (request.estado === "Entregada") {
      var delivered = request.fechaEntrega instanceof Date ? request.fechaEntrega : new Date(request.fechaEntrega);
      var registered = request.fechaRegistro instanceof Date ? request.fechaRegistro : new Date(request.fechaRegistro);
      if (!isNaN(delivered.getTime()) && !isNaN(registered.getTime()) && delivered >= registered) {
        completedDurationHours += (delivered.getTime() - registered.getTime()) / 3600000;
        completedDurationCount++;
      }
      if (!isNaN(delivered.getTime()) && Utilities.formatDate(delivered, Session.getScriptTimeZone(), "yyyy-MM") === monthKey) deliveredCount++;
    }
  });
  var purchasesLastSixMonths = purchaseMonthKeys.reduce(function(total, key) { return total + purchaseCounts[key]; }, 0);
  var equipmentMetrics = options && options.incluirMetricasCelulares === false
    ? null
    : getEquipmentDashboardMetrics_(now);
  var movementsThisMonth = 0;
  for (var k = 1; k < movementRows.length; k++) {
    var movementRow = movementRows[k];
    var movementStatus = clean_(movementRow[9], 50);
    if (!movementRow[0] || (movementStatus && ["Confirmado", "Reversado"].indexOf(movementStatus) < 0)) continue;
    var movementType = clean_(movementRow[3], 100);
    var movementDate = movementRow[1] instanceof Date ? movementRow[1] : new Date(movementRow[1]);
    var quantity = number_(movementRow[4]);
    var isConfirmedSalida = movementType === "Salida" && (!movementStatus || movementStatus === "Confirmado");
    var isConfirmedEntrada = movementType === "Entrada" && (!movementStatus || movementStatus === "Confirmado");
    if (!isNaN(movementDate.getTime())) {
      var movementDateKey = Utilities.formatDate(movementDate, Session.getScriptTimeZone(), "yyyy-MM");
      if (movementDateKey === monthKey) movementsThisMonth++;
      if (Object.prototype.hasOwnProperty.call(movementMonthTotals, movementDateKey)) {
        var effect = movementEffect_(movementType);
        if (effect > 0) movementMonthTotals[movementDateKey].entradas += quantity;
        if (effect < 0) movementMonthTotals[movementDateKey].salidas += quantity;
        if (isConfirmedEntrada) {
          var supplier = dashboardSupplierName_(movementRow[7]);
          purchasesByMonthSupplier[movementDateKey][supplier] =
            (purchasesByMonthSupplier[movementDateKey][supplier] || 0) + quantity;
          purchasesBySupplier[supplier] = (purchasesBySupplier[supplier] || 0) + quantity;
        }
      }
    }
    if (isConfirmedSalida) {
      var regional = clean_(movementRow[8], 100) || "Sin regional";
      deliveriesByRegional[regional] = (deliveriesByRegional[regional] || 0) + quantity;
      var articleId = clean_(movementRow[2], 100);
      if (articleId) {
        deliveriesByArticle[articleId] = (deliveriesByArticle[articleId] || 0) + quantity;
        if (!isNaN(movementDate.getTime())) {
          var movementAge = now.getTime() - movementDate.getTime();
          deliveryPeriodDays.forEach(function(days) {
            if (movementAge >= 0 && movementAge <= days * 24 * 60 * 60 * 1000) {
              deliveriesByArticlePeriod[days][articleId] =
                (deliveriesByArticlePeriod[days][articleId] || 0) + quantity;
            }
          });
        }
      }
    }
  }

  function accessoryDeliveryList(deliveries) {
    return Object.keys(deliveries).map(function(articleId) {
      var article = inventoryRows.find(function(row) { return clean_(row[0], 100) === articleId; });
      return {
        idArticulo: articleId,
        accesorio: article ? clean_(article[2], 200) || articleId : articleId,
        unidades: deliveries[articleId]
      };
    }).sort(function(first, second) {
      return second.unidades - first.unidades || first.accesorio.localeCompare(second.accesorio);
    });
  }

  return json_({
    status: "success",
    data: {
      articulos: metrics.articulos,
      unidades: metrics.unidades,
      stockBajo: metrics.stockBajo,
      agotados: metrics.agotados,
      solicitudesPendientes: states.Registrada + states["Revisión de disponibilidad"] + states["Recepción parcial"] + states["Parcialmente entregada"] + states.Solicitada + states.Recibida,
      solicitudesPorEstado: states,
      celulares: equipmentMetrics,
      unidadesPorMes: movementMonths.map(function(key) {
        return {
          mes: key,
          entradas: movementMonthTotals[key].entradas,
          salidas: movementMonthTotals[key].salidas
        };
      }),
      entregasPorRegional: Object.keys(deliveriesByRegional).map(function(regional) {
        return { regional: regional, unidades: deliveriesByRegional[regional] };
      }).sort(function(first, second) {
        return second.unidades - first.unidades || first.regional.localeCompare(second.regional);
      }),
      accesoriosMasEntregados: accessoryDeliveryList(deliveriesByArticle),
      accesoriosMasEntregadosPorPeriodo: {
        dias7: accessoryDeliveryList(deliveriesByArticlePeriod[7]),
        dias30: accessoryDeliveryList(deliveriesByArticlePeriod[30]),
        dias90: accessoryDeliveryList(deliveriesByArticlePeriod[90])
      },
      comprasPorMesProveedor: movementMonths.map(function(key) {
        return {
          mes: key,
          proveedores: Object.keys(purchasesByMonthSupplier[key]).map(function(supplier) {
            return { proveedor: supplier, unidades: purchasesByMonthSupplier[key][supplier] };
          })
        };
      }),
      proveedoresCompras: Object.keys(purchasesBySupplier).map(function(supplier) {
        return { proveedor: supplier, unidades: purchasesBySupplier[supplier] };
      }).sort(function(first, second) {
        return second.unidades - first.unidades || first.proveedor.localeCompare(second.proveedor);
      }),
      movimientosMes: movementsThisMonth,
      tiempoPromedioEntregaHoras: completedDurationCount ? Math.round(completedDurationHours / completedDurationCount * 10) / 10 : null,
      solicitudesEntregadasMes: deliveredCount,
      comprasProveedorMes: purchaseCounts[monthKey] || 0,
      comprasPromedioMensual: Math.round(purchasesLastSixMonths / 6 * 10) / 10,
      valorComprasMes: costedLinesThisMonth ? purchaseValueThisMonth : null,
      lineasCompraMes: purchaseLinesThisMonth,
      lineasCompraConCostoMes: costedLinesThisMonth
    }
  });
}

function getEquipmentDashboardMetrics_(now, source) {
  var equipmentRows;
  var archivedRows;
  var historyRows;
  if (source) {
    equipmentRows = source.equipmentRows;
    archivedRows = source.archivedRows;
    historyRows = source.historyRows;
  } else {
    archivarEquiposDisposicionFinal();
    var sheet = equipmentSheet_();
    sincronizarUbicacionesEquipos_(sheet);
    equipmentRows = sheet.getDataRange().getValues();
    archivedRows = equipmentArchiveSheet_().getDataRange().getValues();
    historyRows = equipmentHistorySheet_().getDataRange().getValues();
  }
  var serviceStates = ["Enviados CAP", "Garantía"];
  var returnStates = ["Disponible", "Dañado", "Despachado a puesto"];
  var openCycles = Object.create(null);
  var conditionDispositionIds = Object.create(null);
  for (var activeIndex = 1; activeIndex < equipmentRows.length; activeIndex++) {
    if (isEquipmentFinalDisposition_(equipmentRows[activeIndex])) {
      conditionDispositionIds[clean_(equipmentRows[activeIndex][0], 100)] = true;
    }
  }
  var completedDurations = [];

  for (var archivedIndex = 1; archivedIndex < archivedRows.length; archivedIndex++) {
    if (isFinalDispositionText_(archivedRows[archivedIndex][4]) &&
        !isFinalDispositionText_(archivedRows[archivedIndex][5])) {
      conditionDispositionIds[clean_(archivedRows[archivedIndex][0], 100)] = true;
    }
  }

  var historyEvents = source && source.historyEvents
    ? source.historyEvents
    : chronologicalEquipmentHistory_(historyRows);
  for (var i = 0; i < historyEvents.length; i++) {
    var history = historyEvents[i].row;
    var equipmentId = clean_(history[2], 100);
    var previousStatus = clean_(history[5], 100);
    var nextStatus = clean_(history[6], 100);
    var eventDate = historyEvents[i].date;
    if (!equipmentId || isNaN(eventDate.getTime())) continue;
    if (serviceStates.indexOf(nextStatus) >= 0) {
      if (!openCycles[equipmentId]) openCycles[equipmentId] = { fechaEnvio: eventDate, estado: nextStatus };
      continue;
    }
    if (!openCycles[equipmentId]) continue;
    if (returnStates.indexOf(nextStatus) >= 0 && eventDate >= openCycles[equipmentId].fechaEnvio) {
      completedDurations.push({
        id: equipmentId,
        dias: (eventDate.getTime() - openCycles[equipmentId].fechaEnvio.getTime()) / 86400000
      });
      delete openCycles[equipmentId];
    } else if (isFinalDispositionText_(nextStatus)) {
      delete openCycles[equipmentId];
    }
  }

  var ignoredDispositionReturn = Object.create(null);
  completedDurations.forEach(function(cycle, index) {
    if (conditionDispositionIds[cycle.id]) ignoredDispositionReturn[cycle.id] = index;
  });
  var measuredDurations = completedDurations.filter(function(cycle, index) {
    return ignoredDispositionReturn[cycle.id] !== index;
  }).map(function(cycle) { return cycle.dias; });

  var metrics = {
    total: 0,
    bodega: 0,
    g8PowerTouchExcluidos: 0,
    g8Excluidos: 0,
    bodegaDisposicionFinalExcluidos: 0,
    enReparacion: 0,
    enGarantia: 0,
    disposicionFinal: 0,
    pendientesRetorno: 0,
    pendientesFueraDePlazo: 0,
    retornosMedidos: measuredDurations.length,
    promedioRetornoDias: measuredDurations.length
      ? Math.round(measuredDurations.reduce(function(total, value) { return total + value; }, 0) / measuredDurations.length * 10) / 10
      : null,
    pendientes: []
  };
  var pendingById = Object.create(null);
  for (var row = 1; row < equipmentRows.length; row++) {
    var equipment = equipmentRows[row];
    var id = clean_(equipment[0], 100);
    if (!id) continue;
    metrics.total++;
    var status = clean_(equipment[5], 100);
    var model = clean_(equipment[2], 100).toUpperCase().replace(/\s+/g, " ").trim();
    var condition = clean_(equipment[4], 500).toUpperCase();
    var location = clean_(equipment[10], 200).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    var isG8PowerTouch = model.indexOf("MOTO G8 POWER TOUCH") >= 0;
    var isMotoG8 = !isG8PowerTouch && /(?:^|[\s-])MOTO G8(?:$|[\s-])/.test(model);
    var isBodegaDisposition = condition === "BUEN ESTADO" && location.indexOf("BODEGA DISPOSICION FINAL") >= 0;
    if (status === "Disponible" && isG8PowerTouch) metrics.g8PowerTouchExcluidos++;
    if (status === "Disponible" && isMotoG8) metrics.g8Excluidos++;
    if (status === "Disponible" && isBodegaDisposition) metrics.bodegaDisposicionFinalExcluidos++;
    if (status === "Disponible" && !isG8PowerTouch && !isMotoG8 && !isBodegaDisposition) metrics.bodega++;
    if (status === "Disposición final") metrics.disposicionFinal++;
    if (serviceStates.indexOf(status) < 0) continue;
    if (status === "Garantía") metrics.enGarantia++;
    else metrics.enReparacion++;
    var cycle = openCycles[id];
    var sentAt = cycle ? cycle.fechaEnvio : (equipment[7] instanceof Date ? equipment[7] : new Date(equipment[7]));
    var waitingDays = isNaN(sentAt.getTime()) ? null : Math.max(0, Math.floor((now.getTime() - sentAt.getTime()) / 86400000));
    pendingById[id] = {
      id: id,
      modelo: clean_(equipment[2], 100),
      imei: clean_(equipment[9], 20),
      ubicacionSam: clean_(equipment[10], 200),
      estado: status,
      fechaEnvio: isNaN(sentAt.getTime()) ? "" : sentAt,
      diasEspera: waitingDays,
      superaPlazoRetorno: status === "Enviados CAP" && waitingDays !== null && waitingDays > 20
    };
  }
  var pendingRows = Object.keys(pendingById).map(function(id) { return pendingById[id]; })
    .sort(function(first, second) { return (second.diasEspera || 0) - (first.diasEspera || 0); });
  metrics.pendientesRetorno = pendingRows.length;
  metrics.pendientesFueraDePlazo = pendingRows.filter(function(item) { return item.superaPlazoRetorno; }).length;
  metrics.pendientes = pendingRows;
  return metrics;
}

function getInventoryInsights_(data, session) {
  function setting_(key, fallback, minimum, maximum) {
    var value = data[key] == null || data[key] === "" ? fallback : Number(data[key]);
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
      throw new Error("Parametro de analitica invalido: " + key);
    }
    return value;
  }
  function dateValue_(value) {
    if (!value) return null;
    var date = value instanceof Date ? value : new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }
  function rounded_(value, decimals) {
    var scale = Math.pow(10, decimals || 0);
    return Math.round(value * scale) / scale;
  }
  function percentile_(values, percentile) {
    if (!values.length) return null;
    var position = (values.length - 1) * percentile;
    var lowerIndex = Math.floor(position);
    var upperIndex = Math.ceil(position);
    var fraction = position - lowerIndex;
    return rounded_(values[lowerIndex] + (values[upperIndex] - values[lowerIndex]) * fraction, 1);
  }

  var canViewReplenishment = isAdmin_(session);
  var consumptionDays = setting_("consumoDias", 90, 30, 365);
  var stagnantDays = setting_("sinMovimientoDias", 180, 30, 730);
  var supplierLeadDays = canViewReplenishment ? setting_("plazoProveedorDias", 30, 1, 365) : 30;
  var safetyStockDays = canViewReplenishment ? setting_("stockSeguridadDias", 14, 0, 180) : 14;
  var deliveryTargetDays = setting_("metaEntregaDias", 7, 1, 365);
  var now = new Date();
  var consumptionCutoff = now.getTime() - consumptionDays * 86400000;
  var stagnantCutoff = now.getTime() - stagnantDays * 86400000;
  var deliveryCutoff = now.getTime() - 90 * 86400000;
  var inventoryRows = inventorySheet_().getDataRange().getValues();
  var movementRows = movementSheet_().getDataRange().getValues();
  var ledger = calculateStockLedger_(inventoryRows, movementRows);
  var inventory = Object.create(null);
  var items = [];
  for (var i = 1; i < inventoryRows.length; i++) {
    var id = clean_(inventoryRows[i][0], 100);
    if (!id) continue;
    var item = {
      idArticulo: id,
      categoria: clean_(inventoryRows[i][1], 100),
      descripcion: clean_(inventoryRows[i][2], 200) || id,
      stockActual: number_(ledger.balances[id]),
      stockMinimo: number_(inventoryRows[i][7]),
      costoUnitario: number_(inventoryRows[i][CONFIG.inventoryCostColumn - 1]),
      activo: String(inventoryRows[i][9]).toLowerCase() !== "false",
      consumoPeriodo: 0,
      ultimaSalida: null
    };
    inventory[id] = item;
    items.push(item);
  }

  for (var j = 1; j < movementRows.length; j++) {
    var movement = movementRows[j];
    var movementStatus = clean_(movement[9], 50);
    if (!movement[0] || (movementStatus && movementStatus !== "Confirmado")) continue;
    if (clean_(movement[3], 100) !== "Salida") continue;
    var articleId = clean_(movement[2], 100);
    var itemForMovement = inventory[articleId];
    if (!itemForMovement) continue;
    var movementDate = dateValue_(movement[1]);
    if (!movementDate || movementDate.getTime() > now.getTime()) continue;
    var quantity = number_(movement[4]);
    if (quantity <= 0) continue;
    if (!itemForMovement.ultimaSalida || movementDate.getTime() > itemForMovement.ultimaSalida.getTime()) {
      itemForMovement.ultimaSalida = movementDate;
    }
    if (movementDate.getTime() >= consumptionCutoff) itemForMovement.consumoPeriodo += quantity;
  }

  var activeItems = items.filter(function(item) { return item.activo; });
  var coverage = [];
  var replenishment = [];
  var stagnant = [];
  var abcCandidates = [];
  var itemsWithoutCost = 0;
  activeItems.forEach(function(item) {
    var dailyDemand = item.consumoPeriodo / consumptionDays;
    var coverageDays = dailyDemand > 0 ? Math.max(item.stockActual, 0) / dailyDemand : null;
    var targetStock = Math.max(item.stockMinimo, Math.ceil(dailyDemand * (supplierLeadDays + safetyStockDays)));
    var suggestedQuantity = Math.max(0, targetStock - item.stockActual);
    var row = {
      idArticulo: item.idArticulo,
      categoria: item.categoria,
      descripcion: item.descripcion,
      stockActual: item.stockActual,
      stockMinimo: item.stockMinimo,
      consumoPeriodo: item.consumoPeriodo,
      consumoDiario: rounded_(dailyDemand, 2),
      coberturaDias: coverageDays == null ? null : rounded_(coverageDays, 1),
      ultimaSalida: item.ultimaSalida,
      cantidadSugerida: suggestedQuantity,
      valorReposicionEstimado: item.costoUnitario > 0 ? rounded_(suggestedQuantity * item.costoUnitario) : null,
      costoUnitario: item.costoUnitario
    };
    if (item.consumoPeriodo > 0) coverage.push(row);
    if (suggestedQuantity > 0) replenishment.push(row);
    if (item.stockActual > 0 && (!item.ultimaSalida || item.ultimaSalida.getTime() < stagnantCutoff)) {
      stagnant.push({
        idArticulo: item.idArticulo,
        categoria: item.categoria,
        descripcion: item.descripcion,
        stockActual: item.stockActual,
        ultimaSalida: item.ultimaSalida,
        diasSinSalida: item.ultimaSalida ? Math.floor((now.getTime() - item.ultimaSalida.getTime()) / 86400000) : null,
        valorEstimado: item.costoUnitario > 0 ? rounded_(item.stockActual * item.costoUnitario) : null
      });
    }
    if (item.consumoPeriodo > 0) {
      if (item.costoUnitario > 0) {
        abcCandidates.push({
          idArticulo: item.idArticulo,
          descripcion: item.descripcion,
          unidades: item.consumoPeriodo,
          valorConsumo: item.consumoPeriodo * item.costoUnitario
        });
      } else {
        itemsWithoutCost++;
      }
    }
  });

  coverage.sort(function(first, second) {
    return first.coberturaDias - second.coberturaDias || second.consumoPeriodo - first.consumoPeriodo;
  });
  replenishment.sort(function(first, second) {
    return second.cantidadSugerida - first.cantidadSugerida ||
      (first.coberturaDias == null ? Infinity : first.coberturaDias) -
      (second.coberturaDias == null ? Infinity : second.coberturaDias);
  });
  stagnant.sort(function(first, second) {
    return (second.valorEstimado || 0) - (first.valorEstimado || 0) || second.stockActual - first.stockActual;
  });
  abcCandidates.sort(function(first, second) {
    return second.valorConsumo - first.valorConsumo || first.descripcion.localeCompare(second.descripcion);
  });
  var totalConsumptionValue = abcCandidates.reduce(function(total, item) { return total + item.valorConsumo; }, 0);
  var cumulativeValue = 0;
  var abc = abcCandidates.map(function(item) {
    var previousShare = totalConsumptionValue ? cumulativeValue / totalConsumptionValue : 0;
    cumulativeValue += item.valorConsumo;
    var cumulativeShare = totalConsumptionValue ? cumulativeValue / totalConsumptionValue : 0;
    var classification = previousShare < 0.8 ? "A" : previousShare < 0.95 ? "B" : "C";
    return {
      idArticulo: item.idArticulo,
      descripcion: item.descripcion,
      unidades: item.unidades,
      valorConsumo: rounded_(item.valorConsumo),
      participacion: rounded_(item.valorConsumo / totalConsumptionValue * 100, 1),
      acumulado: rounded_(cumulativeShare * 100, 1),
      clasificacion: classification
    };
  });

  var requestRows = requestSheet_().getDataRange().getValues();
  var requests = Object.create(null);
  var openStatuses = ["Registrada", "Revisión de disponibilidad", "Recepción parcial", "Parcialmente entregada", "Solicitada", "Recibida"];
  for (var k = 1; k < requestRows.length; k++) {
    var requestRow = requestRows[k];
    var requestId = clean_(requestRow[0], 100);
    if (!requestId || requests[requestId]) continue;
    var registrationDate = dateValue_(requestRow[1]);
    var status = clean_(requestRow[9], 50) || "Registrada";
    var requestAgeDays = registrationDate ? Math.max(0, Math.floor((now.getTime() - registrationDate.getTime()) / 86400000)) : null;
    var requestType = clean_(requestRow[25], 30) || "Cliente";
    requests[requestId] = {
      idSolicitud: requestId,
      estado: status,
      tipoSolicitud: requestType,
      regional: clean_(requestRow[4], 100),
      fechaRegistro: registrationDate,
      edadDias: requestAgeDays,
      fechaEntrega: dateValue_(requestRow[13]),
      proveedor: clean_(requestRow[10], 150) || "Sin proveedor",
      fechaSolicitudProveedor: dateValue_(requestRow[11]),
      fechaRecepcion: dateValue_(requestRow[12])
    };
  }
  var openRequests = [];
  var deliveredDurations = [];
  var aging = { hasta7Dias: 0, de8a14Dias: 0, masDe14Dias: 0, vencidas: 0 };
  var supplierLeadTimeCutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1).getTime();
  var supplierMonthTotals = Object.create(null);
  var supplierStats = Object.create(null);
  var supplierOpenRequests = [];
  var supplierReceipts = [];
  var supplierMissingNameCount = 0;
  for (var monthOffset = 11; monthOffset >= 0; monthOffset--) {
    var monthDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
    var supplierMonthKey = Utilities.formatDate(monthDate, Session.getScriptTimeZone(), "yyyy-MM");
    supplierMonthTotals[supplierMonthKey] = { sum: 0, count: 0, suppliers: Object.create(null) };
  }
  function getSupplierStats_(name) {
    if (!supplierStats[name]) {
      supplierStats[name] = { proveedor: name, diasEntrega: [], diasEspera: [] };
    }
    return supplierStats[name];
  }
  Object.keys(requests).forEach(function(id) {
    var request = requests[id];
    if (openStatuses.indexOf(request.estado) >= 0 && request.edadDias != null) {
      openRequests.push(request);
      if (request.edadDias <= 7) aging.hasta7Dias++;
      else if (request.edadDias <= 14) aging.de8a14Dias++;
      else aging.masDe14Dias++;
      if (request.tipoSolicitud === "Cliente" && request.edadDias > deliveryTargetDays) aging.vencidas++;
    }
    var requestDate = request.fechaSolicitudProveedor;
    var receivedDate = request.fechaRecepcion;
    if (request.estado !== "Anulada" && requestDate && requestDate.getTime() <= now.getTime()) {
      var hasSupplierName = request.proveedor !== "Sin proveedor";
      var isWithinSupplierPeriod = requestDate.getTime() >= supplierLeadTimeCutoff;
      if (isWithinSupplierPeriod && !hasSupplierName) supplierMissingNameCount++;
      if (isWithinSupplierPeriod && receivedDate && receivedDate.getTime() >= requestDate.getTime() &&
          receivedDate.getTime() <= now.getTime()) {
        var leadDays = (receivedDate.getTime() - requestDate.getTime()) / 86400000;
        var leadMonthKey = Utilities.formatDate(requestDate, Session.getScriptTimeZone(), "yyyy-MM");
        var monthMetrics = supplierMonthTotals[leadMonthKey];
        if (monthMetrics && hasSupplierName) {
          monthMetrics.sum += leadDays;
          monthMetrics.count++;
          if (!monthMetrics.suppliers[request.proveedor]) {
            monthMetrics.suppliers[request.proveedor] = { sumaDias: 0, recibidas: 0 };
          }
          monthMetrics.suppliers[request.proveedor].sumaDias += leadDays;
          monthMetrics.suppliers[request.proveedor].recibidas++;
        }
        if (hasSupplierName) {
          getSupplierStats_(request.proveedor).diasEntrega.push(leadDays);
          supplierReceipts.push({
            idSolicitud: request.idSolicitud,
            proveedor: request.proveedor,
            fechaSolicitud: requestDate,
            fechaRecepcion: receivedDate,
            diasEntrega: rounded_(leadDays, 1)
          });
        }
      }
      if (["Solicitada", "Recepción parcial"].indexOf(request.estado) >= 0 && !receivedDate) {
        var waitDays = Math.max(0, (now.getTime() - requestDate.getTime()) / 86400000);
        supplierOpenRequests.push({
          idSolicitud: request.idSolicitud,
          proveedor: request.proveedor,
          fechaSolicitud: requestDate,
          diasEspera: rounded_(waitDays, 1)
        });
        if (hasSupplierName) getSupplierStats_(request.proveedor).diasEspera.push(waitDays);
        else if (!isWithinSupplierPeriod) supplierMissingNameCount++;
      }
    }
    if (request.estado !== "Entregada" || request.tipoSolicitud !== "Cliente" ||
        !request.fechaEntrega || !request.fechaRegistro ||
        request.fechaEntrega.getTime() < deliveryCutoff ||
        request.fechaEntrega.getTime() > now.getTime() ||
        request.fechaEntrega.getTime() < request.fechaRegistro.getTime()) return;
    deliveredDurations.push((request.fechaEntrega.getTime() - request.fechaRegistro.getTime()) / 86400000);
  });
  openRequests.sort(function(first, second) { return second.edadDias - first.edadDias; });
  supplierOpenRequests.sort(function(first, second) { return second.diasEspera - first.diasEspera; });
  supplierReceipts.sort(function(first, second) {
    return second.fechaRecepcion.getTime() - first.fechaRecepcion.getTime();
  });
  deliveredDurations.sort(function(first, second) { return first - second; });
  var onTimeDeliveries = deliveredDurations.filter(function(days) { return days <= deliveryTargetDays; }).length;
  var supplierLeadMonths = Object.keys(supplierMonthTotals).map(function(month) {
    var monthMetrics = supplierMonthTotals[month];
    return {
      mes: month,
      recibidas: monthMetrics.count,
      promedioDias: monthMetrics.count ? rounded_(monthMetrics.sum / monthMetrics.count, 1) : null,
      proveedores: Object.keys(monthMetrics.suppliers).map(function(name) {
        var supplier = monthMetrics.suppliers[name];
        return {
          proveedor: name,
          recibidas: supplier.recibidas,
          promedioDias: rounded_(supplier.sumaDias / supplier.recibidas, 1)
        };
      }).sort(function(first, second) {
        return first.proveedor.localeCompare(second.proveedor);
      })
    };
  });
  var supplierLeadTimeByProvider = Object.keys(supplierStats).map(function(name) {
    var supplier = supplierStats[name];
    supplier.diasEntrega.sort(function(first, second) { return first - second; });
    supplier.diasEspera.sort(function(first, second) { return first - second; });
    var totalLeadDays = supplier.diasEntrega.reduce(function(total, days) { return total + days; }, 0);
    return {
      proveedor: supplier.proveedor,
      recibidas: supplier.diasEntrega.length,
      promedioDias: supplier.diasEntrega.length ? rounded_(totalLeadDays / supplier.diasEntrega.length, 1) : null,
      medianaDias: percentile_(supplier.diasEntrega, 0.5),
      percentil90Dias: percentile_(supplier.diasEntrega, 0.9),
      abiertas: supplier.diasEspera.length,
      esperaPromedioDias: supplier.diasEspera.length
        ? rounded_(supplier.diasEspera.reduce(function(total, days) { return total + days; }, 0) / supplier.diasEspera.length, 1)
        : null,
      esperaMaximaDias: supplier.diasEspera.length
        ? rounded_(supplier.diasEspera[supplier.diasEspera.length - 1], 1)
        : null
    };
  }).sort(function(first, second) {
    if (first.promedioDias == null) return 1;
    if (second.promedioDias == null) return -1;
    return second.promedioDias - first.promedioDias || first.proveedor.localeCompare(second.proveedor);
  });
  var allSupplierLeadDays = [];
  supplierLeadTimeByProvider.forEach(function(supplier) {
    supplierStats[supplier.proveedor].diasEntrega.forEach(function(days) { allSupplierLeadDays.push(days); });
  });
  allSupplierLeadDays.sort(function(first, second) { return first - second; });
  var allSupplierLeadAverage = allSupplierLeadDays.length
    ? rounded_(allSupplierLeadDays.reduce(function(total, days) { return total + days; }, 0) / allSupplierLeadDays.length, 1)
    : null;
  var allSupplierWaitDays = supplierOpenRequests.map(function(request) { return request.diasEspera; })
    .sort(function(first, second) { return first - second; });
  var coverageBelowTarget = coverage.filter(function(item) {
    return item.coberturaDias < supplierLeadDays + safetyStockDays;
  }).length;
  var stagnantWithoutCost = stagnant.filter(function(item) { return item.valorEstimado == null; }).length;
  var stagnantValue = stagnant.reduce(function(total, item) { return total + (item.valorEstimado || 0); }, 0);
  var suggestedReplenishmentValue = replenishment.reduce(function(total, item) {
    return total + (item.valorReposicionEstimado || 0);
  }, 0);
  var abcValueByClass = { A: 0, B: 0, C: 0 };
  abc.forEach(function(item) { abcValueByClass[item.clasificacion] += item.valorConsumo; });

  return json_({
    status: "success",
    data: {
      generado: now,
      parametros: {
        consumoDias: consumptionDays,
        sinMovimientoDias: stagnantDays,
        plazoProveedorDias: canViewReplenishment ? supplierLeadDays : null,
        stockSeguridadDias: canViewReplenishment ? safetyStockDays : null,
        metaEntregaDias: deliveryTargetDays,
        periodoCumplimientoDias: 90
      },
      cobertura: canViewReplenishment ? coverage.slice(0, 100) : [],
      reposicion: canViewReplenishment ? replenishment.slice(0, 100) : [],
      articulosPorDebajoCobertura: canViewReplenishment ? coverageBelowTarget : null,
      articulosQueRequierenReposicion: canViewReplenishment ? replenishment.length : null,
      cantidadTotalSugerida: canViewReplenishment
        ? replenishment.reduce(function(total, item) { return total + item.cantidadSugerida; }, 0)
        : null,
      valorReposicionEstimadoConCosto: canViewReplenishment ? rounded_(suggestedReplenishmentValue) : null,
      articulosSinMovimiento: stagnant.slice(0, 100),
      articulosSinMovimientoTotal: stagnant.length,
      articulosSinMovimientoSinCosto: stagnantWithoutCost,
      valorInventarioInmovilizadoConCosto: rounded_(stagnantValue),
      abc: abc.slice(0, 100),
      valorConsumoPeriodo: rounded_(totalConsumptionValue),
      valorConsumoPorClase: {
        A: rounded_(abcValueByClass.A),
        B: rounded_(abcValueByClass.B),
        C: rounded_(abcValueByClass.C)
      },
      valorConsumoSinCosto: itemsWithoutCost,
      solicitudesAbiertas: {
        total: openRequests.length,
        hasta7Dias: aging.hasta7Dias,
        de8a14Dias: aging.de8a14Dias,
        masDe14Dias: aging.masDe14Dias,
        vencidas: aging.vencidas,
        masAntiguas: openRequests.slice(0, 20).map(function(request) {
          return {
            idSolicitud: request.idSolicitud,
            estado: request.estado,
            tipoSolicitud: request.tipoSolicitud,
            regional: request.regional,
            fechaRegistro: request.fechaRegistro,
            edadDias: request.edadDias
          };
        })
      },
      cumplimientoEntrega: {
        entregadas: deliveredDurations.length,
        aTiempo: onTimeDeliveries,
        porcentaje: deliveredDurations.length ? rounded_(onTimeDeliveries / deliveredDurations.length * 100, 1) : null,
        medianaDias: percentile_(deliveredDurations, 0.5),
        percentil90Dias: percentile_(deliveredDurations, 0.9)
      },
      tiempoEntregaProveedor: {
        periodoMeses: 12,
        recibidas: allSupplierLeadDays.length,
        promedioDias: allSupplierLeadAverage,
        medianaDias: percentile_(allSupplierLeadDays, 0.5),
        percentil90Dias: percentile_(allSupplierLeadDays, 0.9),
        abiertas: supplierOpenRequests.length,
        esperaPromedioDias: allSupplierWaitDays.length
          ? rounded_(allSupplierWaitDays.reduce(function(total, days) { return total + days; }, 0) / allSupplierWaitDays.length, 1)
          : null,
        esperaMaximaDias: allSupplierWaitDays.length ? rounded_(allSupplierWaitDays[allSupplierWaitDays.length - 1], 1) : null,
        proveedoresSinNombre: supplierMissingNameCount,
        meses: supplierLeadMonths,
        proveedores: supplierLeadTimeByProvider,
        recepcionesRecientes: supplierReceipts.slice(0, 100),
        solicitudesEnEspera: supplierOpenRequests.slice(0, 20)
      },
      articulosActivos: activeItems.length,
      articulosConCostoFaltante: activeItems.filter(function(item) { return item.costoUnitario <= 0; }).length
    }
  });
}

function requestDeliveredQuantity_(row) {
  var requested = number_(row[8]);
  if (row[26] === "" || row[26] == null) return String(row[9]) === "Entregada" ? requested : 0;
  var delivered = Number(row[26]);
  if (!Number.isInteger(delivered) || delivered < 0 || delivered > requested) {
    throw new Error("La solicitud contiene una cantidad entregada invalida");
  }
  return delivered;
}

function monthlyExpenseMonth_(value) {
  var dateKey = monthlyExpenseDateKey_(value);
  return dateKey ? dateKey.slice(0, 7) : "";
}

function monthlyExpenseDateKey_(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  var text = clean_(value, 30);
  var match = text.match(/^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])/);
  if (match) return match[1] + "-" + match[2] + "-" + match[3];
  return "";
}

function normalizedRepairReason_(value) {
  return clean_(value, 500).toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function repairCostsSheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.repairCostsSheet);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.repairCostsSheet);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, CONFIG.repairCostHeaders.length).setValues([CONFIG.repairCostHeaders]);
    return sheet;
  }
  var headers = sheet.getRange(1, 1, 1, CONFIG.repairCostHeaders.length).getValues()[0];
  CONFIG.repairCostHeaders.forEach(function(header, index) {
    if (String(headers[index] || "").trim() !== header) {
      throw new Error("La hoja de costos de reparación tiene encabezados incompatibles");
    }
  });
  return sheet;
}

function getMonthlyExpenses_(session) {
  var repairCostRows = repairCostsSheet_().getDataRange().getValues();
  var repairCosts = Object.create(null);
  var repairCostByName = Object.create(null);
  for (var costIndex = 1; costIndex < repairCostRows.length; costIndex++) {
    var costName = clean_(repairCostRows[costIndex][0], 500);
    var costKey = normalizedRepairReason_(costName);
    if (!costKey) continue;
    var cost = number_(repairCostRows[costIndex][1]);
    repairCosts[costKey] = cost;
    repairCostByName[costKey] = {
      danoReparacion: costName,
      costoUnitario: cost,
      actualizadoPor: clean_(repairCostRows[costIndex][2], 100),
      fechaActualizacion: repairCostRows[costIndex][3]
    };
  }

  var months = Object.create(null);
  var detail = Object.create(null);
  var damageCounts = Object.create(null);
  var accessoriesWithoutCost = Object.create(null);
  function getMonth(monthKey) {
    if (!months[monthKey]) {
      months[monthKey] = {
        monthKey: monthKey,
        reparaciones: 0,
        accesorios: 0,
        total: 0,
        reparacionesUnidades: 0,
        accesoriosUnidades: 0,
        vidriosPorReparacionUnidades: 0,
        reparacionesSinCosto: 0,
        accesoriosSinCosto: 0
      };
    }
    return months[monthKey];
  }
  function addDetail(monthKey, category, reference, sku, quantity, unitCost, costSource, expenseOrigin) {
    var key = [
      monthKey, category, reference, sku, unitCost == null ? "" : unitCost, costSource, expenseOrigin || ""
    ].join("\u0000");
    if (!detail[key]) {
      detail[key] = {
        periodo: monthKey,
        categoria: category,
        referencia: reference,
        idArticulo: sku,
        origenGasto: expenseOrigin || "",
        movimientosContabilizados: [],
        cantidad: 0,
        valorTotal: 0,
        lineasSinCosto: 0,
        cantidadSinCosto: 0,
        costoUnitario: unitCost,
        fuentesCosto: Object.create(null)
      };
    }
    var item = detail[key];
    item.cantidad += quantity;
    if (unitCost > 0) item.valorTotal += quantity * unitCost;
    else {
      item.lineasSinCosto++;
      item.cantidadSinCosto += quantity;
    }
    if (costSource) item.fuentesCosto[costSource] = true;
    return item;
  }

  var equipmentRows = equipmentSheet_().getDataRange().getValues();
  var equipmentById = Object.create(null);
  for (var equipmentIndex = 1; equipmentIndex < equipmentRows.length; equipmentIndex++) {
    var equipmentId = clean_(equipmentRows[equipmentIndex][0], 100);
    if (!equipmentId) continue;
    equipmentById[equipmentId] = {
      modelo: clean_(equipmentRows[equipmentIndex][2], 100)
    };
  }

  var repairRows = capRepairSheet_().getDataRange().getValues();
  var repairRowsByEquipment = Object.create(null);
  for (var repairIndex = 1; repairIndex < repairRows.length; repairIndex++) {
    var repairRow = repairRows[repairIndex];
    var repairEquipmentId = clean_(repairRow[8], 100);
    if (!repairEquipmentId) continue;
    if (!repairRowsByEquipment[repairEquipmentId]) repairRowsByEquipment[repairEquipmentId] = [];
    repairRowsByEquipment[repairEquipmentId].push({
      fechaRegistro: monthlyExpenseDateKey_(repairRow[1]),
      fechaEnvio: monthlyExpenseDateKey_(repairRow[2]),
      danoReparacion: clean_(repairRow[11], 500)
    });
  }
  function fallbackRepairReason(equipmentId, sentDate) {
    var rows = repairRowsByEquipment[equipmentId] || [];
    var matchingRows = rows.filter(function(row) {
      return row.danoReparacion && (row.fechaRegistro === sentDate || row.fechaEnvio === sentDate);
    });
    if (!matchingRows.length) {
      matchingRows = rows.filter(function(row) {
        return row.danoReparacion && row.fechaRegistro && row.fechaRegistro <= sentDate;
      }).sort(function(first, second) {
        return second.fechaRegistro.localeCompare(first.fechaRegistro);
      }).slice(0, 1);
    }
    if (!matchingRows.length) {
      var uniqueReasons = Object.create(null);
      rows.forEach(function(row) {
        if (row.danoReparacion) uniqueReasons[normalizedRepairReason_(row.danoReparacion)] = row.danoReparacion;
      });
      var keys = Object.keys(uniqueReasons);
      if (keys.length === 1) return uniqueReasons[keys[0]];
    }
    return matchingRows.length ? matchingRows[0].danoReparacion : "Daño no especificado";
  }
  function recordRepairExpense(monthKey, reason) {
    if (!monthKey) return;
    var reasonKey = normalizedRepairReason_(reason);
    var unitRepairCost = number_(repairCosts[reasonKey]);
    var repairMonthData = getMonth(monthKey);
    repairMonthData.reparacionesUnidades++;
    if (unitRepairCost > 0) {
      repairMonthData.reparaciones += unitRepairCost;
      repairMonthData.total += unitRepairCost;
    } else {
      repairMonthData.reparacionesSinCosto++;
    }
    addDetail(
      monthKey,
      "reparacion",
      reason,
      "",
      1,
      unitRepairCost > 0 ? unitRepairCost : null,
      unitRepairCost > 0 ? "tarifa_dano" : ""
    );
    if (!damageCounts[reasonKey]) damageCounts[reasonKey] = { danoReparacion: reason, equiposDevueltos: 0 };
    damageCounts[reasonKey].equiposDevueltos++;
  }

  var equipmentHistoryRows = equipmentHistorySheet_().getDataRange().getValues();
  var openRepairCycles = Object.create(null);
  var repairedEquipmentReturns = [];
  var returnStates = ["Disponible", "Dañado", "Despachado a puesto"];
  chronologicalEquipmentHistory_(equipmentHistoryRows).forEach(function(event) {
    var historyRow = event.row;
    var equipmentId = clean_(historyRow[2], 100);
    var nextStatus = canonicalEquipmentStatus_(historyRow[6]);
    var eventDate = monthlyExpenseDateKey_(event.date);
    if (!equipmentId || !eventDate) return;
    if (nextStatus === "Enviados CAP") {
      if (!openRepairCycles[equipmentId]) {
        var equipment = equipmentById[equipmentId] || {};
        openRepairCycles[equipmentId] = {
          fechaEnvio: eventDate,
          danoReparacion: clean_(historyRow[8], 500) || fallbackRepairReason(equipmentId, eventDate),
          modelo: clean_(historyRow[4], 100) || equipment.modelo
        };
      }
      return;
    }
    var openCycle = openRepairCycles[equipmentId];
    if (!openCycle) return;
    if (returnStates.indexOf(nextStatus) >= 0 && eventDate >= openCycle.fechaEnvio) {
      recordRepairExpense(eventDate.slice(0, 7), openCycle.danoReparacion);
      if (["Disponible", "Despachado a puesto"].indexOf(nextStatus) >= 0) {
        repairedEquipmentReturns.push({
          equipo: equipmentId,
          modelo: openCycle.modelo,
          mes: eventDate.slice(0, 7),
          fecha: eventDate
        });
      }
      delete openRepairCycles[equipmentId];
    } else if (isFinalDispositionText_(nextStatus)) {
      delete openRepairCycles[equipmentId];
    }
  });

  var catalogRows = inventorySheet_().getDataRange().getValues();
  var catalogCosts = Object.create(null);
  var catalogDescriptions = Object.create(null);
  for (var catalogIndex = 1; catalogIndex < catalogRows.length; catalogIndex++) {
    var sku = clean_(catalogRows[catalogIndex][0], 100);
    if (sku) {
      catalogCosts[sku] = number_(catalogRows[catalogIndex][CONFIG.inventoryCostColumn - 1]);
      catalogDescriptions[sku] = clean_(catalogRows[catalogIndex][2], 200) || sku;
    }
  }

  function modelCodes_(value) {
    var text = String(value || "").toUpperCase();
    var pattern = /\b([GE])[\s-]?(\d{2})\b/g;
    var codes = [];
    var match;
    while ((match = pattern.exec(text)) !== null) codes.push(match[1] + match[2]);
    return codes;
  }
  function glassAccessoryForModel_(modelCode) {
    var candidates = [];
    for (var catalogIndex = 1; catalogIndex < catalogRows.length; catalogIndex++) {
      var row = catalogRows[catalogIndex];
      var itemSku = clean_(row[0], 100);
      var category = clean_(row[1], 100);
      var description = clean_(row[2], 200);
      if (!itemSku || !(/vidrio|templad/i.test(category + " " + description) ||
          itemSku.toUpperCase().indexOf("VID-") === 0)) continue;
      var codes = modelCodes_(itemSku + " " + category + " " + description);
      if (codes.indexOf(modelCode) >= 0) {
        candidates.push({ idArticulo: itemSku, descripcion: description || itemSku });
      }
    }
    var exactItem = candidates.filter(function(item) {
      return item.idArticulo.toUpperCase() === "VID-" + modelCode;
    })[0];
    if (exactItem) return exactItem;
    if (candidates.length === 1) return candidates[0];
    if (["G22", "G23", "G24"].indexOf(modelCode) >= 0) {
      var sharedGlass = catalogRows.slice(1).filter(function(row) {
        var itemSku = clean_(row[0], 100);
        var category = clean_(row[1], 100);
        var description = clean_(row[2], 200);
        return itemSku && (/vidrio|templad/i.test(category + " " + description) ||
          itemSku.toUpperCase().indexOf("VID-") === 0) &&
          modelCodes_(itemSku + " " + category + " " + description)
            .some(function(code) { return ["G22", "G23", "G24"].indexOf(code) >= 0; });
      });
      var canonicalSharedGlass = sharedGlass.filter(function(row) {
        return clean_(row[0], 100).toUpperCase() === "VID-G22";
      })[0];
      if (canonicalSharedGlass) {
        return {
          idArticulo: clean_(canonicalSharedGlass[0], 100),
          descripcion: clean_(canonicalSharedGlass[2], 200) || clean_(canonicalSharedGlass[0], 100)
        };
      }
      if (sharedGlass.length === 1) {
        return {
          idArticulo: clean_(sharedGlass[0][0], 100),
          descripcion: clean_(sharedGlass[0][2], 200) || clean_(sharedGlass[0][0], 100)
        };
      }
    }
    return {
      idArticulo: "",
      descripcion: modelCode ? "Vidrio " + modelCode : "Vidrio de modelo no identificado"
    };
  }

  var requestsById = Object.create(null);
  var receiptRequestIdsByReason = Object.create(null);
  var requestRows = requestSheet_().getDataRange().getValues();
  for (var requestIndex = 1; requestIndex < requestRows.length; requestIndex++) {
    var requestRow = requestRows[requestIndex];
    var requestId = clean_(requestRow[0], 100);
    if (!requestId) continue;
    if (!requestsById[requestId]) {
      requestsById[requestId] = {
        fechaRecepcion: requestRow[12],
        estado: clean_(requestRow[9], 40),
        itemsBySku: Object.create(null),
        rows: [],
        hasReceiptMovement: false
      };
      receiptRequestIdsByReason["Recepcion parcial de solicitud " + requestId] = requestId;
      receiptRequestIdsByReason["Recepcion de solicitud " + requestId] = requestId;
    }
    requestsById[requestId].rows.push(requestRow);
    var itemSku = clean_(requestRow[6], 100);
    if (itemSku && !requestsById[requestId].itemsBySku[itemSku]) {
      requestsById[requestId].itemsBySku[itemSku] =
        clean_(requestRow[7], 200) || itemSku || "Accesorio sin referencia";
    }
  }

  var missingAccessorySources = Object.create(null);
  var missingAccessoryMonthSources = Object.create(null);
  function recordAccessoryExpense(sourceId, monthKey, itemSku, accessoryName, quantity, expenseOrigin, movementEvidence) {
    if (!monthKey || (!itemSku && !accessoryName) || !Number.isInteger(quantity) || quantity <= 0) return;
    var unitAccessoryCost = number_(catalogCosts[itemSku]);
    var accessoryMonthData = getMonth(monthKey);
    accessoryMonthData.accesoriosUnidades += quantity;
    if (expenseOrigin === "Vidrio por reparación") {
      accessoryMonthData.vidriosPorReparacionUnidades += quantity;
    }
    if (unitAccessoryCost > 0) {
      var accessoryAmount = quantity * unitAccessoryCost;
      accessoryMonthData.accesorios += accessoryAmount;
      accessoryMonthData.total += accessoryAmount;
    } else {
      var missingKey = itemSku || accessoryName;
      var missingAccessoryKey = monthKey + "|" + missingKey;
      if (!accessoriesWithoutCost[missingAccessoryKey]) {
        accessoriesWithoutCost[missingAccessoryKey] = {
          periodo: monthKey,
          idArticulo: itemSku,
          referencia: accessoryName,
          unidades: 0,
          solicitudes: 0
        };
      }
      accessoriesWithoutCost[missingAccessoryKey].unidades += quantity;
      var sourceSkuKey = monthKey + "|" + sourceId + "|" + missingKey;
      if (!missingAccessorySources[sourceSkuKey]) {
        missingAccessorySources[sourceSkuKey] = true;
        accessoriesWithoutCost[missingAccessoryKey].solicitudes++;
      }
      var monthSourceKey = monthKey + "|" + sourceId;
      if (!missingAccessoryMonthSources[monthSourceKey]) {
        missingAccessoryMonthSources[monthSourceKey] = true;
        accessoryMonthData.accesoriosSinCosto++;
      }
    }
    var detailItem = addDetail(
      monthKey,
      "accesorio",
      accessoryName,
      itemSku,
      quantity,
      unitAccessoryCost > 0 ? unitAccessoryCost : null,
      unitAccessoryCost > 0 ? "catalogo_actual" : "",
      expenseOrigin
    );
    if (movementEvidence) detailItem.movimientosContabilizados.push(movementEvidence);
  }

  repairedEquipmentReturns.forEach(function(equipmentReturn) {
    var modelCode = modelCodes_(equipmentReturn.modelo)[0] || "";
    var glass = glassAccessoryForModel_(modelCode);
    recordAccessoryExpense(
      "reparacion:" + equipmentReturn.equipo + ":" + equipmentReturn.fecha,
      equipmentReturn.mes,
      glass.idArticulo,
      glass.descripcion,
      1,
      "Vidrio por reparación",
      {
        idTransaccion: "CAPMOVIL",
        fecha: equipmentReturn.fecha,
        tipoMovimiento: "Retorno CAPMOVIL",
        cantidad: 1,
        registradoPor: "",
        tercero: "CAPMOVIL",
        entregadoA: "",
        regional: "",
        estado: "Confirmado",
        motivo: "Vidrio estimado por equipo reparado y devuelto"
      }
    );
  });

  var movementRows = movementSheet_().getDataRange().getValues();
  for (var movementIndex = 1; movementIndex < movementRows.length; movementIndex++) {
    var movementRow = movementRows[movementIndex];
    var receiptRequestId = receiptRequestIdsByReason[clean_(movementRow[11], 500)];
    var receiptRequest = requestsById[receiptRequestId];
    if (receiptRequest) receiptRequest.hasReceiptMovement = true;
    if (clean_(movementRow[3], 30) !== "Entrada" || clean_(movementRow[9], 30) !== "Confirmado") continue;
    var receiptMonth = monthlyExpenseMonth_(movementRow[1]);
    var receiptSku = clean_(movementRow[2], 100);
    var receiptQuantity = Number(movementRow[4]);
    if (!receiptMonth || !receiptSku || !Number.isInteger(receiptQuantity) || receiptQuantity <= 0) continue;
    var receiptTransactionId = clean_(movementRow[0], 100);
    var expenseSourceId = receiptRequestId || receiptTransactionId || "entrada:" + movementIndex;
    var receiptProvider = clean_(movementRow[7], 150);
    recordAccessoryExpense(
      expenseSourceId,
      receiptMonth,
      receiptSku,
      receiptRequest
        ? receiptRequest.itemsBySku[receiptSku] || catalogDescriptions[receiptSku] || receiptSku
        : catalogDescriptions[receiptSku] || receiptSku,
      receiptQuantity,
      receiptProvider ? "Entrada · " + receiptProvider : "Entrada de inventario",
      {
        idTransaccion: receiptTransactionId,
        fecha: movementRow[1],
        tipoMovimiento: clean_(movementRow[3], 30),
        cantidad: receiptQuantity,
        registradoPor: clean_(movementRow[5], 100),
        tercero: receiptProvider,
        entregadoA: clean_(movementRow[6], 150),
        regional: clean_(movementRow[8], 100),
        estado: clean_(movementRow[9], 30) || "Confirmado",
        motivo: clean_(movementRow[11], 200)
      }
    );
  }

  Object.keys(requestsById).forEach(function(requestId) {
    var request = requestsById[requestId];
    if (request.hasReceiptMovement ||
        ["Recibida", "Entregada", "Cerrada"].indexOf(request.estado) < 0) return;
    var receiptMonth = monthlyExpenseMonth_(request.fechaRecepcion);
    if (!receiptMonth) return;
    request.rows.forEach(function(requestRow) {
      var itemSku = clean_(requestRow[6], 100);
      recordAccessoryExpense(
        requestId,
        receiptMonth,
        itemSku,
        request.itemsBySku[itemSku] || itemSku,
        requestSupplierReceivedQuantity_(requestRow),
        "Recepción histórica",
        {
          idTransaccion: requestId,
          fecha: request.fechaRecepcion,
          tipoMovimiento: "Recepción histórica",
          cantidad: requestSupplierReceivedQuantity_(requestRow),
          registradoPor: "",
          tercero: clean_(requestRow[10], 150),
          entregadoA: "",
          regional: clean_(requestRow[4], 100),
          estado: request.estado,
          motivo: "Solicitud recibida sin movimiento histórico vinculado"
        }
      );
    });
  });

  var outgoingMovementsByMonthAndSku = Object.create(null);
  for (var usageIndex = 1; usageIndex < movementRows.length; usageIndex++) {
    var usageRow = movementRows[usageIndex];
    if (clean_(usageRow[9], 30) !== "Confirmado") continue;
    var usageType = clean_(usageRow[3], 30);
    if (movementEffect_(usageType) >= 0) continue;
    var usageMonth = monthlyExpenseMonth_(usageRow[1]);
    var usageSku = clean_(usageRow[2], 100);
    if (!usageMonth || !usageSku) continue;
    var usageKey = usageMonth + "|" + usageSku;
    if (!outgoingMovementsByMonthAndSku[usageKey]) outgoingMovementsByMonthAndSku[usageKey] = [];
    var usageReason = clean_(usageRow[11], 200);
    var usageDestination = /backup|reserva/i.test(usageReason) ? "Backup / reserva"
      : usageType === "Salida"
        ? clean_(usageRow[7], 150) ? "Cliente" : "Salida sin cliente registrado"
      : usageType === "Devolucion" ? "Devolución a proveedor"
      : usageType === "Baja por daño" ? "Baja por daño"
      : usageType;
    outgoingMovementsByMonthAndSku[usageKey].push({
      idTransaccion: clean_(usageRow[0], 100),
      fecha: usageRow[1],
      tipoMovimiento: usageType,
      cantidad: number_(usageRow[4]),
      registradoPor: clean_(usageRow[5], 100),
      tercero: clean_(usageRow[7], 150),
      entregadoA: clean_(usageRow[6], 150),
      regional: clean_(usageRow[8], 100),
      estado: clean_(usageRow[9], 30),
      motivo: usageReason,
      destino: usageDestination,
      esContextual: true
    });
  }

  var monthData = Object.keys(months).sort().map(function(key) {
    var month = months[key];
    month.mes = month.monthKey;
    month.reparaciones = Math.round(month.reparaciones * 100) / 100;
    month.accesorios = Math.round(month.accesorios * 100) / 100;
    month.total = Math.round(month.total * 100) / 100;
    return month;
  });
  var detailData = Object.keys(detail).map(function(key) {
    var item = detail[key];
    var sources = Object.keys(item.fuentesCosto);
    return {
      periodo: item.periodo,
      categoria: item.categoria,
      referencia: item.referencia,
      idArticulo: item.idArticulo,
      origenGasto: item.origenGasto,
      movimientosContabilizados: item.movimientosContabilizados,
      movimientosRelacionados: outgoingMovementsByMonthAndSku[item.periodo + "|" + item.idArticulo] || [],
      cantidad: item.cantidad,
      valorTotal: Math.round(item.valorTotal * 100) / 100,
      costoUnitario: item.costoUnitario == null ? null : Math.round(item.costoUnitario * 100) / 100,
      costoUnitarioPromedio: item.costoUnitario == null ? null : Math.round(item.costoUnitario * 100) / 100,
      lineasSinCosto: item.lineasSinCosto,
      cantidadSinCosto: item.cantidadSinCosto,
      fuenteCosto: sources.length === 1 ? sources[0] : sources.length ? "mixta" : ""
    };
  }).sort(function(first, second) {
    return first.periodo.localeCompare(second.periodo) ||
      first.categoria.localeCompare(second.categoria) ||
      second.valorTotal - first.valorTotal;
  });
  var damageData = Object.keys(damageCounts).map(function(key) {
    var configured = repairCostByName[key];
    return {
      danoReparacion: damageCounts[key].danoReparacion,
      costoUnitario: configured ? configured.costoUnitario : 0,
      equiposDevueltos: damageCounts[key].equiposDevueltos
    };
  });
  Object.keys(repairCostByName).forEach(function(key) {
    if (damageCounts[key]) return;
    damageData.push({
      danoReparacion: repairCostByName[key].danoReparacion,
      costoUnitario: repairCostByName[key].costoUnitario,
      equiposDevueltos: 0
    });
  });
  damageData.sort(function(first, second) {
    return first.danoReparacion.localeCompare(second.danoReparacion);
  });

  return json_({
    status: "success",
    data: {
      meses: monthData,
      detalle: detailData,
      accesoriosSinCosto: Object.keys(accessoriesWithoutCost).map(function(key) {
        return accessoriesWithoutCost[key];
      }).sort(function(first, second) {
        return first.periodo.localeCompare(second.periodo) || first.idArticulo.localeCompare(second.idArticulo);
      }),
      costosReparacion: damageData,
      permisos: { puedeEditarCostosReparacion: isAdmin_(session) }
    }
  });
}

function saveRepairCost_(data, session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede configurar costos de reparación");
  var damage = clean_(data.danoReparacion, 500);
  var normalizedDamage = normalizedRepairReason_(damage);
  var cost = Number(data.costoUnitario);
  if (!normalizedDamage) throw new Error("Indica el tipo de daño o reparación");
  if (!isFinite(cost) || cost <= 0 || cost > 1000000000) throw new Error("El costo unitario debe ser mayor que cero");

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = repairCostsSheet_();
    var rows = sheet.getDataRange().getValues();
    var matchingRow = 0;
    for (var index = 1; index < rows.length; index++) {
      if (normalizedRepairReason_(rows[index][0]) === normalizedDamage) {
        matchingRow = index + 1;
        break;
      }
    }
    var output = [[damage, cost, clean_(session.usuario, 100), new Date()]];
    if (matchingRow) {
      sheet.getRange(matchingRow, 1, 1, CONFIG.repairCostHeaders.length).setValues(output);
    } else {
      sheet.getRange(sheet.getLastRow() + 1, 1, 1, CONFIG.repairCostHeaders.length).setValues(output);
    }
  } finally {
    lock.releaseLock();
  }
  return getMonthlyExpenses_(session);
}

function getRequests_(data, session) {
  var sheet = requestSheet_();
  var rows = sheet.getDataRange().getValues();
  var grouped = Object.create(null);
  var statusFilter = clean_(data.estado, 30);
  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    var id = clean_(row[0], 100);
    if (!id) continue;
    var status = clean_(row[9], 30) || "Registrada";
    if (statusFilter && status !== statusFilter) continue;
    if (!grouped[id]) {
      grouped[id] = {
        idSolicitud: id,
        fechaRegistro: row[1],
        registradoPor: clean_(row[2], 100),
        estado: status,
        proveedor: clean_(row[10], 150),
        fechaSolicitudProveedor: row[11],
        fechaRecepcion: row[12],
        fechaEntrega: row[13],
        fechaRevisionDisponibilidad: row[23],
        justificacionAnulacion: clean_(row[24], 500),
        tipoSolicitud: clean_(row[25], 30) || "Cliente",
        observaciones: clean_(row[16], 500),
        items: []
      };
    }
    grouped[id].items.push({
      cliente: clean_(row[3], 150),
      regional: clean_(row[4], 100),
      entregadoA: clean_(row[5], 150),
      idArticulo: clean_(row[6], 100),
      descripcion: clean_(row[7], 200),
      cantidad: number_(row[8]),
      cantidadEntregada: requestDeliveredQuantity_(row),
      cantidadPendiente: Math.max(0, number_(row[8]) - requestDeliveredQuantity_(row)),
      cantidadSolicitadaProveedor: requestSupplierQuantity_(row),
      cantidadRecibidaProveedor: requestSupplierReceivedQuantity_(row),
      cantidadPendienteProveedor: requestSupplierPendingQuantity_(row),
      cantidadFaltanteCerrada: number_(row[29]),
      costoUnitario: number_(row[19])
    });
  }
  var result = Object.keys(grouped).map(function(id) { return grouped[id]; });
  result.sort(function(first, second) { return new Date(second.fechaRegistro).getTime() - new Date(first.fechaRegistro).getTime(); });
  var page = pagination_(data, 300);
  var total = result.length;
  result = result.slice(page.offset, page.offset + page.limit);
  result.forEach(function(request) {
    var totals = Object.create(null);
    request.items.forEach(function(item) {
      var name = item.descripcion || item.idArticulo;
      var key = String(name).trim().toLocaleLowerCase();
      if (!totals[key]) totals[key] = { nombre: name, cantidad: 0 };
      totals[key].cantidad += item.cantidad;
    });
    request.resumenAccesorios = Object.keys(totals).map(function(key) {
      return totals[key];
    });
  });
  return json_({
    status: "success",
    usuario: session.usuario,
    data: result,
    pagination: { offset: page.offset, limit: page.limit, total: total, hasMore: page.offset + page.limit < total }
  });
}

function createRequest_(data, session) {
  var lines = Array.isArray(data.items) ? data.items : [];
  if (!lines.length || lines.length > 250) throw new Error("La solicitud debe tener entre 1 y 250 lineas");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var inventory = inventorySheet_();
    ensureInventoryCostColumn_(inventory);
    var inventoryRows = inventory.getDataRange().getValues();
    var catalog = Object.create(null);
    for (var i = 1; i < inventoryRows.length; i++) {
      var sku = clean_(inventoryRows[i][0], 100);
      if (sku) catalog[sku] = {
        description: clean_(inventoryRows[i][2], 200),
        active: String(inventoryRows[i][9]).toLowerCase() !== "false",
        cost: number_(inventoryRows[i][CONFIG.inventoryCostColumn - 1])
      };
    }
    var requestId = Utilities.getUuid();
    var now = new Date();
    var observations = sheetText_(data.observaciones, 500);
    var requestType = clean_(data.tipoSolicitud, 30) || "Cliente";
    if (["Cliente", "Comunicaciones"].indexOf(requestType) < 0) throw new Error("Tipo de solicitud invalido");
    var multipleDistribution = requestType === "Cliente" && Boolean(data.distribucionMultiple);
    var sharedRegional = requestType === "Comunicaciones"
      ? "Comunicaciones"
      : (multipleDistribution ? "" : sheetText_(data.regional, 100) || sheetText_(lines[0].regional, 100));
    var sharedRecipient = requestType === "Comunicaciones"
      ? "Comunicaciones"
      : (multipleDistribution ? "" : sheetText_(data.entregadoA, 150) || sheetText_(lines[0].entregadoA || lines[0].usuario, 150));
    if (!multipleDistribution && (!sharedRegional || !sharedRecipient)) {
      throw new Error("La solicitud requiere una regional y una persona destinataria comunes");
    }
    var rows = lines.map(function(line) {
      var id = clean_(line.idArticulo, 100);
      var item = catalog[id];
      var quantity = Number(line.cantidad);
      var client = requestType === "Comunicaciones" ? "Comunicaciones" : sheetText_(line.cliente, 150);
      var requestedRegional = sheetText_(line.regional, 100);
      var requestedRecipient = sheetText_(line.entregadoA || line.usuario, 150);
      var lineRegional = multipleDistribution ? requestedRegional : sharedRegional;
      var lineRecipient = multipleDistribution ? requestedRecipient : sharedRecipient;
      if (!item || !item.active) throw new Error("Articulo inexistente o inactivo: " + id);
      if ((!client && requestType !== "Comunicaciones") ||
          (!multipleDistribution && requestedRegional && requestedRegional !== sharedRegional) ||
          (!multipleDistribution && requestedRecipient && requestedRecipient !== sharedRecipient) ||
          (!lineRegional || !lineRecipient) ||
          !Number.isInteger(quantity) || quantity < 1 || quantity > 9999) {
        throw new Error("Cada linea requiere cliente, regional, destinatario y cantidad valida");
      }
      return [requestId, now, session.usuario, client, lineRegional, lineRecipient, id, item.description, quantity,
        "Registrada", "", "", "", "", "", "", observations, session.usuario, now, item.cost, "", "", "", "", "", requestType, 0, 0, 0, 0];
    });
    var sheet = requestSheet_();
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, CONFIG.requestHeaders.length).setValues(rows);
    return json_({ status: "success", idSolicitud: requestId, estado: "Registrada", lineas: rows.length });
  } finally {
    lock.releaseLock();
  }
}

function receiveSupplierPartially_(data, session) {
  var requestId = clean_(data.idSolicitud, 100);
  var requestedItems = Array.isArray(data.items) ? data.items : [];
  var expectedReceived = Array.isArray(data.cantidadesRecibidasEsperadas) ? data.cantidadesRecibidasEsperadas : [];
  if (!requestId || !requestedItems.length || requestedItems.length > 250) {
    throw new Error("Solicitud y cantidades recibidas son requeridas");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = requestSheet_();
    var values = sheet.getDataRange().getValues();
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === requestId) rows.push({ row: i + 1, values: values[i] });
    }
    if (!rows.length) throw new Error("Solicitud no encontrada");
    var currentStatus = String(rows[0].values[9] || "Registrada");
    if (["Solicitada", "Recepción parcial", "Parcialmente entregada"].indexOf(currentStatus) < 0 ||
        rows.some(function(row) { return String(row.values[9] || "Registrada") !== currentStatus; })) {
      throw new Error("La solicitud no está habilitada para recepción del proveedor");
    }
    if (expectedReceived.length !== rows.length || rows.some(function(row, index) {
      return Number(expectedReceived[index]) !== requestSupplierReceivedQuantity_(row.values);
    })) {
      throw new Error("La solicitud cambió desde que se consultó; actualiza el seguimiento antes de recepcionar");
    }
    if (rows.some(function(row, index) { return index && row.row !== rows[index - 1].row + 1; })) {
      throw new Error("Las lineas de la solicitud no son contiguas; requiere revision administrativa");
    }
    var quantitiesByLine = Object.create(null);
    requestedItems.forEach(function(item) {
      var index = Number(item.indice);
      var quantity = Number(item.cantidad);
      if (!Number.isInteger(index) || index < 0 || index >= rows.length ||
          Object.prototype.hasOwnProperty.call(quantitiesByLine, index) ||
          !Number.isInteger(quantity) || quantity < 0 || quantity > 9999) {
        throw new Error("Las cantidades recibidas no son validas");
      }
      quantitiesByLine[index] = quantity;
    });
    var receivedTotals = Object.create(null);
    var hasReceipt = false;
    rows.forEach(function(requestRow, index) {
      var row = requestRow.values;
      var requested = requestSupplierQuantity_(row);
      var received = requestSupplierReceivedQuantity_(row);
      var closed = number_(row[29]);
      var pending = requested - received - closed;
      var quantity = Number(quantitiesByLine[index] || 0);
      if (!Number.isInteger(requested) || requested < 0 || requested > Number(row[8]) ||
          !Number.isInteger(received) || received < 0 || received > requested ||
          !Number.isInteger(closed) || closed < 0 || received + closed > requested ||
          quantity > pending) {
        throw new Error("La solicitud contiene cantidades pendientes de proveedor invalidas");
      }
      if (quantity > 0) {
        hasReceipt = true;
        var id = clean_(row[6], 100);
        receivedTotals[id] = (receivedTotals[id] || 0) + quantity;
      }
    });
    if (!hasReceipt) throw new Error("Indica al menos una unidad recibida");
    var provider = clean_(rows[0].values[10], 150);
    if (!provider) throw new Error("La solicitud no tiene proveedor registrado");
    var now = new Date();
    var receiptFingerprint = rows.map(function(requestRow, index) {
      return [
        clean_(requestRow.values[6], 100),
        requestSupplierReceivedQuantity_(requestRow.values),
        Number(quantitiesByLine[index] || 0)
      ].join(":");
    }).join("|");
    var receiptHash = Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, requestId + "|" + receiptFingerprint)
    ).replace(/=+$/g, "").slice(0, 20);
    var transactionId = "REC-" + requestId + "-" + receiptHash;
    var movementRows = Object.keys(receivedTotals).map(function(id) {
      return [transactionId, now, id, "Entrada", receivedTotals[id], session.usuario, "", provider,
        clean_(rows[0].values[4], 100) || "Bogota", "Confirmado", "",
        "Recepcion parcial de solicitud " + requestId, "", "Comunicaciones"];
    });
    ensureRequestTransaction_(movementSheet_(), transactionId, movementRows);
    var allReceived = rows.every(function(requestRow, index) {
      var row = requestRow.values;
      return requestSupplierReceivedQuantity_(row) + Number(quantitiesByLine[index] || 0) +
        number_(row[29]) >= requestSupplierQuantity_(row);
    });
    var requestType = clean_(rows[0].values[25], 30) || "Cliente";
    var nextStatus = allReceived
      ? requestType === "Comunicaciones" ? "Cerrada" : "Recibida"
      : "Recepción parcial";
    sheet.getRange(rows[0].row, 29, rows.length, 1).setValues(rows.map(function(requestRow, index) {
      return [requestSupplierReceivedQuantity_(requestRow.values) + Number(quantitiesByLine[index] || 0)];
    }));
    sheet.getRange(rows[0].row, 10, rows.length, 1).setValues(rows.map(function() { return [nextStatus]; }));
    sheet.getRange(rows[0].row, 15, rows.length, 1).setValues(rows.map(function() { return [transactionId]; }));
    sheet.getRange(rows[0].row, 18, rows.length, 2).setValues(rows.map(function() {
      return [session.usuario, now];
    }));
    if (allReceived) sheet.getRange(rows[0].row, 13, rows.length, 1).setValues(rows.map(function() { return [now]; }));
    return json_({
      status: "success",
      idSolicitud: requestId,
      estado: nextStatus,
      idTransaccion: transactionId,
      unidadesRecibidas: Object.keys(receivedTotals).reduce(function(sum, id) { return sum + receivedTotals[id]; }, 0)
    });
  } finally {
    lock.releaseLock();
  }
}

function closeSupplierBalance_(data, session) {
  var requestId = clean_(data.idSolicitud, 100);
  var reason = clean_(data.justificacion, 500);
  if (!requestId || !reason) throw new Error("Solicitud y motivo de cierre son requeridos");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = requestSheet_();
    var values = sheet.getDataRange().getValues();
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === requestId) rows.push({ row: i + 1, values: values[i] });
    }
    if (!rows.length) throw new Error("Solicitud no encontrada");
    var currentStatus = String(rows[0].values[9] || "Registrada");
    if (["Solicitada", "Recepción parcial", "Parcialmente entregada"].indexOf(currentStatus) < 0 ||
        rows.some(function(row) { return String(row.values[9] || "Registrada") !== currentStatus; })) {
      throw new Error("La solicitud no tiene un saldo de proveedor que se pueda cerrar");
    }
    if (rows.some(function(row, index) { return index && row.row !== rows[index - 1].row + 1; })) {
      throw new Error("Las lineas de la solicitud no son contiguas; requiere revision administrativa");
    }
    if (rows.some(function(row) {
      var requested = requestSupplierQuantity_(row.values);
      var received = requestSupplierReceivedQuantity_(row.values);
      var closed = number_(row.values[29]);
      return !Number.isInteger(requested) || requested < 0 || requested > Number(row.values[8]) ||
        !Number.isInteger(received) || received < 0 || received > requested ||
        !Number.isInteger(closed) || closed < 0 || received + closed > requested;
    })) {
      throw new Error("La solicitud contiene cantidades de proveedor invalidas");
    }
    var pending = rows.map(function(row) { return requestSupplierPendingQuantity_(row.values); });
    if (!pending.some(function(quantity) { return quantity > 0; })) {
      throw new Error("La solicitud no tiene saldo pendiente para cerrar");
    }
    var now = new Date();
    sheet.getRange(rows[0].row, 30, rows.length, 1).setValues(rows.map(function(requestRow, index) {
      return [number_(requestRow.values[29]) + pending[index]];
    }));
    sheet.getRange(rows[0].row, 10, rows.length, 1).setValues(rows.map(function() { return ["Cerrada"]; }));
    sheet.getRange(rows[0].row, 17, rows.length, 1).setValues(rows.map(function(requestRow) {
      var previousNote = clean_(requestRow.values[16], 500);
      var closureNote = "Saldo no recibido cerrado por " + clean_(session.usuario, 100) + ": " + reason;
      return [[previousNote, closureNote].filter(Boolean).join(" | ").slice(-500)];
    }));
    sheet.getRange(rows[0].row, 18, rows.length, 2).setValues(rows.map(function() {
      return [session.usuario, now];
    }));
    return json_({ status: "success", idSolicitud: requestId, estado: "Cerrada" });
  } finally {
    lock.releaseLock();
  }
}

function updateRequestStatus_(data, session) {
  var requestId = clean_(data.idSolicitud, 100);
  var nextStatus = clean_(data.estado, 40);
  if (!requestId || ["Revisión de disponibilidad", "Solicitada", "Recibida", "Entregada", "Anulada"].indexOf(nextStatus) < 0) throw new Error("Solicitud o estado invalido");
  var cancellationReason = clean_(data.justificacion, 500);
  if (nextStatus === "Anulada") {
    if (!isAdmin_(session)) throw new Error("Solo un administrador puede anular solicitudes");
    if (!cancellationReason) throw new Error("La justificacion de anulacion es obligatoria");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = requestSheet_();
    var values = sheet.getDataRange().getValues();
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === requestId) rows.push({ row: i + 1, values: values[i] });
    }
    if (!rows.length) throw new Error("Solicitud no encontrada");
    var currentStatus = String(rows[0].values[9] || "Registrada");
    var requestType = clean_(rows[0].values[25], 30) || "Cliente";
    if (rows.some(function(row) { return String(row.values[9] || "Registrada") !== currentStatus; })) {
      throw new Error("La solicitud tiene estados inconsistentes; requiere revision administrativa");
    }
    var allowed = {
      Registrada: requestType === "Comunicaciones" ? "Solicitada" : "Revisión de disponibilidad",
      "Revisión de disponibilidad": requestType === "Comunicaciones" ? [] : ["Solicitada", "Entregada"],
      "Parcialmente entregada": requestType === "Comunicaciones" ? [] : ["Solicitada"],
      Solicitada: requestType === "Comunicaciones" ? "Cerrada" : "Recibida",
      Recibida: "Entregada"
    };
    var canCancel = nextStatus === "Anulada" && ["Registrada", "Revisión de disponibilidad", "Solicitada"].indexOf(currentStatus) >= 0;
    var allowedNext = allowed[currentStatus];
    if (!canCancel && (Array.isArray(allowedNext)
        ? allowedNext.indexOf(nextStatus) < 0
        : allowedNext !== nextStatus)) {
      throw new Error("Transicion invalida: " + currentStatus + " a " + nextStatus);
    }
    if (rows.some(function(row, index) { return index && row.row !== rows[index - 1].row + 1; })) {
      throw new Error("Las lineas de la solicitud no son contiguas; requiere revision administrativa");
    }
    if (rows.some(function(row) {
      var quantity = Number(row.values[8]);
      return !Number.isInteger(quantity) || quantity < 1 || quantity > 9999;
    })) {
      throw new Error("La solicitud contiene una cantidad invalida");
    }

    var now = new Date();
    var provider = clean_(data.proveedor, 150) || clean_(rows[0].values[10], 150);
    var unitCosts = [];
    var supplierQuantities = [];
    if (nextStatus === "Solicitada") {
      if (requestType === "Comunicaciones") {
        supplierQuantities = rows.map(function(row) {
          return Math.max(0, Number(row.values[8]) - requestDeliveredQuantity_(row.values));
        });
      } else {
        var availableByLine = requestAvailabilityByLine_(rows);
        supplierQuantities = rows.map(function(row, index) {
          var pending = Math.max(0, Number(row.values[8]) - requestDeliveredQuantity_(row.values));
          return pending - availableByLine[index];
        });
        if (!supplierQuantities.some(function(quantity) { return quantity > 0; })) {
          throw new Error("Hay disponibilidad suficiente para el despacho; no se puede solicitar al proveedor");
        }
      }
      var inventory = inventorySheet_();
      ensureInventoryCostColumn_(inventory);
      var inventoryRows = inventory.getDataRange().getValues();
      var costsBySku = Object.create(null);
      for (var inventoryIndex = 1; inventoryIndex < inventoryRows.length; inventoryIndex++) {
        costsBySku[clean_(inventoryRows[inventoryIndex][0], 100)] = number_(inventoryRows[inventoryIndex][CONFIG.inventoryCostColumn - 1]);
      }
      unitCosts = rows.map(function(row) {
        var sku = clean_(row.values[6], 100);
        if (!Object.prototype.hasOwnProperty.call(costsBySku, sku)) throw new Error("Articulo no existe en el catalogo: " + sku);
        return costsBySku[sku];
      });
    }
    var transactionId = "";
    var receiptTransactionId = String(rows[0].values[14] || "");
    var deliveryTransactionId = String(rows[0].values[15] || "");
    var movementRows = [];
    if ((nextStatus === "Solicitada" || nextStatus === "Recibida" || nextStatus === "Entregada") &&
        !requestPendingRows_(rows).length) {
      throw new Error("La solicitud no tiene unidades pendientes");
    }
    if (nextStatus === "Solicitada" && !provider) throw new Error("Indica el proveedor solicitado");
    if (nextStatus === "Recibida") {
      if (!provider) throw new Error("La solicitud no tiene proveedor registrado");
      if (!requestSupplierRows_(rows).length) throw new Error("La solicitud no tiene unidades pendientes de recepción del proveedor");
      receiptTransactionId = Utilities.getUuid();
      transactionId = receiptTransactionId;
      sheet.getRange(rows[0].row, 15, rows.length, 1).setValues(rows.map(function() { return [receiptTransactionId]; }));
      movementRows = buildReceiptMovements_(rows, session, provider, transactionId, now);
      ensureRequestTransaction_(movementSheet_(), transactionId, movementRows);
    }
    if (nextStatus === "Entregada") {
      validateRequestStock_(rows);
      deliveryTransactionId = deliveryTransactionId || Utilities.getUuid();
      transactionId = deliveryTransactionId;
      if (!rows[0].values[15]) sheet.getRange(rows[0].row, 16, rows.length, 1).setValues(rows.map(function() { return [deliveryTransactionId]; }));
      movementRows = buildDeliveryMovements_(rows, session, transactionId, now);
      ensureRequestTransaction_(movementSheet_(), transactionId, movementRows);
    }

    var updates = rows.map(function(row) {
      var original = row.values;
      return [nextStatus, provider,
        nextStatus === "Solicitada" ? now : original[11],
        nextStatus === "Recibida" ? now : original[12],
        nextStatus === "Entregada" ? now : original[13],
        receiptTransactionId, deliveryTransactionId, original[16] || "", session.usuario, now];
    });
    sheet.getRange(rows[0].row, 10, updates.length, 10).setValues(updates);
    if (nextStatus === "Entregada") {
      sheet.getRange(rows[0].row, 27, rows.length, 1).setValues(rows.map(function(row) { return [number_(row.values[8])]; }));
    }
    if (nextStatus === "Revisión de disponibilidad") {
      sheet.getRange(rows[0].row, 24, rows.length, 1).setValues(rows.map(function() { return [now]; }));
    }
    if (nextStatus === "Anulada") {
      sheet.getRange(rows[0].row, 25, rows.length, 1).setValues(rows.map(function() { return [cancellationReason]; }));
    }
    if (nextStatus === "Solicitada") {
      unitCosts.forEach(function(amount, index) { sheet.getRange(rows[index].row, 20).setValue(amount); });
      sheet.getRange(rows[0].row, 28, rows.length, 1).setValues(rows.map(function(row, index) {
        return [supplierQuantities[index]];
      }));
    }
    if (nextStatus === "Recibida") {
      sheet.getRange(rows[0].row, 29, rows.length, 1).setValues(rows.map(function(row) {
        return [requestSupplierReceivedQuantity_(row.values) + requestSupplierPendingQuantity_(row.values)];
      }));
    }
    return json_({ status: "success", idSolicitud: requestId, estado: nextStatus, idTransaccion: transactionId });
  } finally {
    lock.releaseLock();
  }
}

function checkRequestAvailability_(data, session) {
  var requestId = clean_(data.idSolicitud, 100);
  if (!requestId) throw new Error("Solicitud requerida");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var values = requestSheet_().getDataRange().getValues();
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === requestId) rows.push({ row: i + 1, values: values[i] });
    }
    if (!rows.length) throw new Error("Solicitud no encontrada");
    if (clean_(rows[0].values[25], 30) === "Comunicaciones") {
      throw new Error("Las solicitudes de Comunicaciones se gestionan con proveedor y recepción");
    }
    if (rows.some(function(row) {
      return ["Revisión de disponibilidad", "Recepción parcial", "Parcialmente entregada", "Recibida"].indexOf(String(row.values[9])) < 0;
    })) {
      throw new Error("La solicitud no está habilitada para revisar disponibilidad");
    }
    if (rows.some(function(row) {
      return !Number.isInteger(Number(row.values[8])) || Number(row.values[8]) < 1 || Number(row.values[8]) > 9999;
    })) {
      throw new Error("La solicitud contiene una cantidad invalida");
    }
    var availableByLine = requestAvailabilityByLine_(rows);
    var lineas = rows.map(function(requestRow, index) {
      var row = requestRow.values;
      var requested = number_(row[8]);
      var delivered = requestDeliveredQuantity_(row);
      var pending = Math.max(0, requested - delivered);
      var quantityAvailable = availableByLine[index];
      return {
        indice: index,
        cantidadSolicitada: requested,
        cantidadEntregada: delivered,
        cantidadPendiente: pending,
        disponible: quantityAvailable
      };
    });
    var available = lineas.every(function(line) { return line.disponible >= line.cantidadPendiente; });
    return json_({
      status: "success",
      idSolicitud: requestId,
      disponible: available,
      lineas: lineas
    });
  } finally {
    lock.releaseLock();
  }
}

function dispatchRequestPartially_(data, session) {
  var requestId = clean_(data.idSolicitud, 100);
  var requestedItems = Array.isArray(data.items) ? data.items : [];
  var expectedDelivered = Array.isArray(data.cantidadesEntregadasEsperadas) ? data.cantidadesEntregadasEsperadas : [];
  if (!requestId || !requestedItems.length || requestedItems.length > 250) {
    throw new Error("Solicitud y cantidades a despachar son requeridas");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = requestSheet_();
    var values = sheet.getDataRange().getValues();
    var rows = [];
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0]) === requestId) rows.push({ row: i + 1, values: values[i] });
    }
    if (!rows.length) throw new Error("Solicitud no encontrada");
    var currentStatus = String(rows[0].values[9] || "Registrada");
    var requestType = clean_(rows[0].values[25], 30) || "Cliente";
    if (requestType !== "Cliente") throw new Error("Solo las solicitudes de clientes admiten despacho parcial");
    if (["Revisión de disponibilidad", "Recepción parcial", "Parcialmente entregada", "Recibida"].indexOf(currentStatus) < 0 ||
        rows.some(function(row) { return String(row.values[9] || "Registrada") !== currentStatus; })) {
      throw new Error("La solicitud no está habilitada para despacho");
    }
    if (expectedDelivered.length !== rows.length || rows.some(function(row, index) {
      return Number(expectedDelivered[index]) !== requestDeliveredQuantity_(row.values);
    })) {
      throw new Error("La solicitud cambió desde que se consultó; actualiza el seguimiento antes de despachar");
    }
    if (rows.some(function(row, index) { return index && row.row !== rows[index - 1].row + 1; })) {
      throw new Error("Las lineas de la solicitud no son contiguas; requiere revision administrativa");
    }

    var quantitiesByLine = Object.create(null);
    requestedItems.forEach(function(item) {
      var index = Number(item.indice);
      var quantity = Number(item.cantidad);
      if (!Number.isInteger(index) || index < 0 || index >= rows.length ||
          Object.prototype.hasOwnProperty.call(quantitiesByLine, index) ||
          !Number.isInteger(quantity) || quantity < 0 || quantity > 9999) {
        throw new Error("Las cantidades de despacho no son validas");
      }
      quantitiesByLine[index] = quantity;
    });
    var dispatchRows = [];
    var stockChanges = Object.create(null);
    rows.forEach(function(requestRow, index) {
      var row = requestRow.values;
      var requested = Number(row[8]);
      var delivered = requestDeliveredQuantity_(row);
      var pending = requested - delivered;
      var quantity = Number(quantitiesByLine[index] || 0);
      if (!Number.isInteger(requested) || requested < 1 || requested > 9999 ||
          !Number.isInteger(delivered) || delivered < 0 || delivered > requested ||
          quantity > pending) {
        throw new Error("La solicitud contiene cantidades pendientes invalidas");
      }
      if (quantity > 0) {
        var id = clean_(row[6], 100);
        dispatchRows.push({ requestRow: requestRow, quantity: quantity });
        stockChanges[id] = (stockChanges[id] || 0) - quantity;
      }
    });
    if (!dispatchRows.length) throw new Error("Indica al menos una unidad para despachar");
    var now = new Date();
    var transactionId = Utilities.getUuid();
    var inventoryRows = inventorySheet_().getDataRange().getValues();
    var ledger = calculateStockLedger_(inventoryRows, movementSheet_().getDataRange().getValues());
    validateStockChanges_(stockChanges, ledger, "despachar solicitud");
    var movementRows = dispatchRows.map(function(dispatch) {
      var row = dispatch.requestRow.values;
      return [transactionId, now, clean_(row[6], 100), "Salida", dispatch.quantity, session.usuario,
        clean_(row[5], 150), clean_(row[3], 150), clean_(row[4], 100), "Confirmado", "",
        "Entrega parcial de solicitud " + requestId, "", ""];
    });
    ensureRequestTransaction_(movementSheet_(), transactionId, movementRows);

    var deliveredTotals = rows.map(function(requestRow, index) {
      return requestDeliveredQuantity_(requestRow.values) + Number(quantitiesByLine[index] || 0);
    });
    var completed = rows.every(function(requestRow, index) {
      return deliveredTotals[index] >= Number(requestRow.values[8]);
    });
    var nextStatus = completed ? "Entregada" : currentStatus === "Recibida" ? "Recibida" :
      currentStatus === "Recepción parcial" ? "Recepción parcial" : "Parcialmente entregada";
    var updates = rows.map(function(requestRow) {
      var original = requestRow.values;
      var valuesToUpdate = original.slice(9, 19);
      valuesToUpdate[0] = nextStatus;
      if (completed) {
        valuesToUpdate[4] = now;
        valuesToUpdate[6] = transactionId;
      }
      valuesToUpdate[8] = session.usuario;
      valuesToUpdate[9] = now;
      return valuesToUpdate;
    });
    sheet.getRange(rows[0].row, 10, updates.length, 10).setValues(updates);
    sheet.getRange(rows[0].row, 27, rows.length, 1)
      .setValues(deliveredTotals.map(function(quantity) { return [quantity]; }));
    return json_({
      status: "success",
      idSolicitud: requestId,
      estado: nextStatus,
      idTransaccion: transactionId,
      cantidadesEntregadas: deliveredTotals
    });
  } finally {
    lock.releaseLock();
  }
}

function registerMovement_(data, session) {
  var type = String(data.tipoMovimiento || "Salida");
  if (CONFIG.movementTypes.indexOf(type) < 0) throw new Error("Tipo de movimiento invalido");
  if (!isAdmin_(session) && ["Entrada", "Salida", "Baja por daño"].indexOf(type) < 0) {
    throw new Error("Este tipo de movimiento esta reservado a administradores; puedes registrar Entrada, Salida o Baja por daño");
  }
  var items = normalizeItems_(data.items);
  if (!items.length) throw new Error("El movimiento no tiene articulos");
  var distribution = Array.isArray(data.distribution) ? data.distribution : [];
  if (type === "Salida" && !distribution.length) {
    throw new Error("Las salidas deben registrarse por cliente");
  }
  if (type !== "Salida" && distribution.length) {
    throw new Error("Las entradas no usan distribucion por cliente");
  }
  var provider = clean_(data.proveedor, 150);
  var idempotencyKey = clean_(data.claveIdempotencia, 100);
  if (["Entrada", "Devolucion"].indexOf(type) >= 0 && !provider) throw new Error("El proveedor es obligatorio");
  if (["Ajuste positivo", "Ajuste negativo", "Baja por daño"].indexOf(type) >= 0 && !clean_(data.motivo, 200)) throw new Error("El motivo es obligatorio");
  var fingerprint = JSON.stringify({
    usuario: session.usuario,
    tipoMovimiento: type,
    items: items,
    distribution: distribution,
    proveedor: provider,
    motivo: clean_(data.motivo, 200),
    regional: clean_(data.regional || "Bogota", 100),
    regionalOrigen: clean_(data.regionalOrigen, 100),
    regionalDestino: clean_(data.regionalDestino, 100)
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var movements = movementSheet_();
    ensureMovementHeaders_(movements);
    var movementData = movements.getDataRange().getValues();
    if (idempotencyKey) {
      var previous = movementData.slice(1).filter(function(row) {
        return String(row[14] || "") === idempotencyKey;
      });
      if (previous.length) {
        if (previous.some(function(row) { return String(row[15] || "") !== fingerprint; })) {
          throw new Error("La clave de registro ya fue usada para otros datos");
        }
        if (previous.length !== (distribution.length || items.length) ||
            previous.some(function(row) { return String(row[0]) !== String(previous[0][0]); })) {
          throw new Error("El registro previo está incompleto; requiere revision administrativa");
        }
        return json_({
          status: "success",
          idTransaccion: String(previous[0][0]),
          count: previous.length,
          duplicado: true
        });
      }
    }
    var inventory = inventorySheet_();
    var rows = inventory.getDataRange().getValues();
    var ledger = calculateStockLedger_(rows, movementData);
    var index = {};
    for (var i = 1; i < rows.length; i++) index[clean_(rows[i][0], 100)] = i + 1;
    var requested = {};
    var stockChanges = {};
    items.forEach(function(item) {
      if (!index[item.idArticulo]) throw new Error("Articulo no existe: " + item.idArticulo);
      requested[item.idArticulo] = (requested[item.idArticulo] || 0) + item.cantidad;
      stockChanges[item.idArticulo] = (stockChanges[item.idArticulo] || 0) + movementEffect_(type) * item.cantidad;
    });
    validateStockChanges_(stockChanges, ledger);

    var transactionId = Utilities.getUuid();
    var now = new Date();
    var movementRows = [];
    if (distribution.length) {
      validateDistribution_(distribution, requested, type);
      distribution.forEach(function(row) {
        movementRows.push([transactionId, now, row.idArticulo, type, row.cantidad,
          session.usuario, clean_(row.usuario, 150), clean_(row.cliente, 150), clean_(row.regional || data.regional, 100), "Confirmado", "", clean_(data.motivo, 200), "", "", idempotencyKey, idempotencyKey ? fingerprint : ""]);
      });
    } else {
      items.forEach(function(item) {
        movementRows.push([transactionId, now, item.idArticulo, type, item.cantidad,
          session.usuario, "", provider, clean_(data.regional || "Bogota", 100), "Confirmado", "", clean_(data.motivo, 200), clean_(data.regionalOrigen, 100), clean_(data.regionalDestino, 100), idempotencyKey, idempotencyKey ? fingerprint : ""]);
      });
    }
    movements.getRange(movements.getLastRow() + 1, 1, movementRows.length, movementRows[0].length).setValues(movementRows);
    return json_({ status: "success", idTransaccion: transactionId, count: movementRows.length });
  } finally {
    lock.releaseLock();
  }
}

function annulMovement_(data, session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede anular movimientos");
  var originalId = clean_(data.idTransaccion, 100);
  var justification = clean_(data.justificacion, 500);
  if (!originalId) throw new Error("Falta la transaccion original");
  if (!justification) throw new Error("La justificacion de anulacion es obligatoria");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var movements = movementSheet_();
    neutralizeLegacyAnnulmentInverses_(movements);
    var rows = movements.getDataRange().getValues();
    var originals = [];
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === originalId) originals.push({ row: i + 1, values: rows[i] });
    }
    if (!originals.length) throw new Error("Transaccion original no encontrada");
    if (originals.every(function(item) { return String(item.values[9] || "Confirmado") === "Anulado"; })) {
      return json_({ status: "success", idTransaccionOriginal: originalId, anulada: true, duplicado: true });
    }
    if (originals.some(function(item) {
      return String(item.values[9] || "Confirmado") !== "Confirmado" ||
        clean_(item.values[10], 100) !== "";
    })) {
      throw new Error("Solo se pueden anular movimientos confirmados que no sean transacciones relacionadas");
    }
    var inventory = inventorySheet_();
    var inventoryRows = inventory.getDataRange().getValues();
    var ledger = calculateStockLedger_(inventoryRows, rows);
    var index = {};
    for (var j = 1; j < inventoryRows.length; j++) index[clean_(inventoryRows[j][0], 100)] = j + 1;
    var stockChanges = Object.create(null);
    originals.forEach(function(item) {
      var id = clean_(item.values[2], 100);
      var type = clean_(item.values[3], 100);
      var quantity = number_(item.values[4]);
      if (!index[id]) throw new Error("Articulo no existe: " + id);
      stockChanges[id] = (stockChanges[id] || 0) - movementEffect_(type) * quantity;
    });
    validateStockChanges_(stockChanges, ledger, "anular");
    originals.forEach(function(item) {
      movements.getRange(item.row, 10, 1, 2).setValues([["Anulado", ""]]);
      movements.getRange(item.row, 17).setValue(justification);
    });
    return json_({ status: "success", idTransaccionOriginal: originalId, anulada: true });
  } finally {
    lock.releaseLock();
  }
}

function createAccessory_(data, session) {
  requireCatalogEditor_(session);
  var id = clean_(data.idArticulo, 100);
  var description = clean_(data.descripcion, 200);
  var minimum = number_(data.stockMinimo);
  if (!id || !description || !Number.isInteger(minimum) || minimum < 1) throw new Error("Datos de accesorio invalidos");
  var sheet = inventorySheet_();
  ensureInventoryCostColumn_(sheet);
  var unitCost = Number(data.costoUnitario);
  if (!isFinite(unitCost) || unitCost < 0 || unitCost > 1000000000) throw new Error("Costo unitario invalido");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (clean_(rows[i][0], 100).toUpperCase() === id.toUpperCase()) throw new Error("El codigo ya existe");
  }
  var row = sheet.getLastRow() + 1;
  sheet.getRange(row, 1, 1, CONFIG.inventoryActiveColumn).setValues([[id, clean_(data.categoria, 100), description, 0, 0, 0, 0, minimum, "", true]]);
  sheet.getRange(row, CONFIG.inventoryCostColumn).setValue(unitCost);
  refreshInventoryFormulas_(sheet, row);
  sheet.getRange(row, 9).setValue("");
  return json_({ status: "success", message: "Accesorio añadido" });
}

function updateAccessory_(data, session) {
  requireCatalogEditor_(session);
  var id = clean_(data.idArticulo, 100);
  var sheet = inventorySheet_();
  ensureInventoryCostColumn_(sheet);
  var unitCost = data.costoUnitario == null ? null : Number(data.costoUnitario);
  if (unitCost != null && (!isFinite(unitCost) || unitCost < 0 || unitCost > 1000000000)) throw new Error("Costo unitario invalido");
  var minimum = data.stockMinimo == null ? null : Number(data.stockMinimo);
  if (minimum != null && (!Number.isInteger(minimum) || minimum < 0)) throw new Error("Stock minimo invalido");
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (clean_(rows[i][0], 100).toUpperCase() !== id.toUpperCase()) continue;
    if (data.descripcion != null) sheet.getRange(i + 1, 3).setValue(clean_(data.descripcion, 200));
    if (minimum != null) sheet.getRange(i + 1, 8).setValue(minimum);
    if (data.activo != null) sheet.getRange(i + 1, CONFIG.inventoryActiveColumn).setValue(Boolean(data.activo));
    if (unitCost != null) sheet.getRange(i + 1, CONFIG.inventoryCostColumn).setValue(unitCost);
    return json_({ status: "success", message: "Accesorio actualizado" });
  }
  throw new Error("Articulo no existe");
}

function movementEffect_(type) {
  if (["Entrada", "Ajuste positivo"].indexOf(type) >= 0) return 1;
  if (["Salida", "Devolucion", "Ajuste negativo", "Baja por daño"].indexOf(type) >= 0) return -1;
  return 0;
}

function isCountedMovementStatus_(status) {
  var value = clean_(status, 50) || "Confirmado";
  return ["Confirmado", "Reversado"].indexOf(value) >= 0;
}

function dashboardSupplierName_(supplier) {
  var name = clean_(supplier, 150);
  var key = name.toUpperCase().replace(/\s+/g, "");
  return key === "CAP" || key === "CAPMOVIL" ? "CAPMOVIL" : name || "Sin proveedor";
}

function calculateStockLedger_(inventoryRows, movementRows) {
  var balances = Object.create(null);
  var unknownMovements = Object.create(null);
  for (var i = 1; i < inventoryRows.length; i++) {
    var id = clean_(inventoryRows[i][0], 100);
    if (id) balances[id] = number_(inventoryRows[i][3]);
  }
  for (var j = 1; j < movementRows.length; j++) {
    var movement = movementRows[j];
    var id = clean_(movement[2], 100);
    if (!id || !Object.prototype.hasOwnProperty.call(balances, id)) continue;
    if (!isCountedMovementStatus_(movement[9])) continue;
    var type = clean_(movement[3], 100);
    if (CONFIG.movementTypes.indexOf(type) < 0) {
      unknownMovements[id] = true;
      continue;
    }
    var quantity = Number(movement[4]);
    if (!Number.isInteger(quantity) || quantity < 1) {
      unknownMovements[id] = true;
      continue;
    }
    balances[id] += movementEffect_(type) * quantity;
  }
  return { balances: balances, unknownMovements: unknownMovements };
}

function validateStockChanges_(changes, ledger, operation) {
  var verb = operation || "registrar";
  Object.keys(changes).forEach(function(id) {
    if (ledger.unknownMovements[id]) {
      throw new Error("No se puede " + verb + " el movimiento de '" + id + "': hay movimientos confirmados inválidos; audita el inventario primero");
    }
    var current = number_(ledger.balances[id]);
    var next = current + changes[id];
    if (next < 0) {
      throw new Error("Stock insuficiente para '" + id + "'. Disponible según movimientos: " + current);
    }
  });
}

function ensureMovementHeaders_(sheet) {
  var current = sheet.getRange(1, 1, 1, CONFIG.movementHeaders.length).getValues()[0];
  var changed = false;
  CONFIG.movementHeaders.forEach(function(header, index) {
    if (String(current[index] || "").trim() !== header) {
      current[index] = header;
      changed = true;
    }
  });
  if (changed) sheet.getRange(1, 1, 1, CONFIG.movementHeaders.length).setValues([current]);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.movementTypes, true).setAllowInvalid(false).build();
  sheet.getRange(2, 4, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(rule);
  setMinimumNumberValidation_(sheet, 5, 1);
}

function refreshInventoryFormulas_(sheet, lastRow) {
  var formulas = [];
  for (var row = 2; row <= lastRow; row++) {
    var confirmedMovement = function(type) {
      var criteria = "'Registro de Movimientos'!C:C;A" + row + ";'Registro de Movimientos'!D:D;\"" + type + "\";";
      return ["Confirmado", "", "Reversado"].map(function(status) {
        return "SUMIFS('Registro de Movimientos'!E:E;" + criteria + "'Registro de Movimientos'!J:J;\"" + status + "\")";
      }).join("+");
    };
    formulas.push([
      "=" + confirmedMovement("Entrada") + "+" + confirmedMovement("Ajuste positivo"),
      "=" + confirmedMovement("Salida") + "+" + confirmedMovement("Devolucion") + "+" + confirmedMovement("Ajuste negativo") + "+" + confirmedMovement("Baja por daño"),
      '=D' + row + '+E' + row + '-F' + row
    ]);
  }
  if (formulas.length) sheet.getRange(2, 5, formulas.length, 3).setFormulas(formulas);
}

function uploadPhoto_(data, session) {
  requireCatalogEditor_(session);
  var id = clean_(data.idArticulo, 100);
  var mime = String(data.mimeType || "");
  var content = String(data.content || "");
  if (!id || !/^image\/(jpeg|png|webp)$/.test(mime) || !content) throw new Error("Fotografia invalida");
  if (content.length > 7000000) throw new Error("La fotografia supera el limite permitido");
  var folderId = PropertiesService.getScriptProperties().getProperty(CONFIG.photosFolderProperty);
  if (!folderId) throw new Error("Falta configurar PHOTOS_FOLDER_ID en Propiedades del script");
  var folder;
  try {
    folder = DriveApp.getFolderById(folderId.trim());
  } catch (error) {
    throw new Error("PHOTOS_FOLDER_ID no existe o la cuenta que ejecuta Apps Script no tiene acceso a esa carpeta");
  }
  var extension = mime.split("/")[1].replace("jpeg", "jpg");
  var blob = Utilities.newBlob(Utilities.base64Decode(content), mime, id + "_" + new Date().getTime() + "." + extension);
  var file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (sharingError) {
    console.warn("No se pudo habilitar enlace público; se conserva el permiso privado del archivo");
  }
  var url = "https://drive.google.com/uc?export=view&id=" + file.getId();
  var sheet = inventorySheet_();
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (clean_(rows[i][0], 100) === id) {
      sheet.getRange(i + 1, 9).setValue(url);
      return json_({ status: "success", fotoUrl: url });
    }
  }
  throw new Error("Articulo no existe");
}

function validateDistribution_(distribution, requested, type) {
  var totals = {};
  distribution.forEach(function(row) {
    var id = clean_(row.idArticulo, 100);
    var client = clean_(row.cliente, 150);
    var user = clean_(row.usuario, 150);
    var regional = clean_(row.regional, 100);
    var quantity = Number(row.cantidad);
    if (!id || !client || (type === "Salida" && !user) || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Distribucion invalida");
    }
    if (type === "Salida" && !regional) throw new Error("Regional invalida");
    totals[id] = (totals[id] || 0) + quantity;
  });
  Object.keys(requested).forEach(function(id) {
    if (totals[id] !== requested[id]) throw new Error("La distribucion no coincide con el total de " + id);
  });
  Object.keys(totals).forEach(function(id) {
    if (!requested[id]) throw new Error("Articulo no incluido en el lote: " + id);
  });
}

function normalizeItems_(items) {
  if (!Array.isArray(items)) return [];
  return items.map(function(item) {
    var id = clean_(item.idArticulo, 100);
    var quantity = Number(item.cantidad);
    if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 9999) throw new Error("Articulo o cantidad invalida");
    return { idArticulo: id, cantidad: quantity };
  });
}

function isAdmin_(session) {
  if (!session || !session.usuario) return false;
  var configured = PropertiesService.getScriptProperties().getProperty(CONFIG.adminsProperty) || "";
  var admins = configured.split(",").map(function(value) { return value.trim().toLowerCase(); });
  return String(session.rol || "").toLowerCase() === "admin" || admins.indexOf(session.usuario.toLowerCase()) >= 0;
}

function isCatalogEditor_(session) {
  var configured = PropertiesService.getScriptProperties().getProperty(CONFIG.catalogEditorsProperty) || "";
  var editors = configured.split(",").map(function(value) { return value.trim().toLowerCase(); }).filter(Boolean);
  return isAdmin_(session) || editors.indexOf(String(session.usuario || "").toLowerCase()) >= 0;
}

function permissions_(session) {
  return {
    canManageCatalog: isCatalogEditor_(session),
    canReconcileInventory: isAdmin_(session)
  };
}

function requireCatalogEditor_(session) {
  if (!isCatalogEditor_(session)) throw new Error("No tienes permiso para crear o editar accesorios");
}

function ensureInventoryCostColumn_(sheet) {
  var header = clean_(sheet.getRange(1, CONFIG.inventoryCostColumn).getValue(), 100);
  if (!header) {
    sheet.getRange(1, CONFIG.inventoryCostColumn).setValue("Costo_Unitario_COP");
  } else if (header !== "Costo_Unitario_COP") {
    throw new Error("La columna K debe estar libre para Costo_Unitario_COP");
  }
  setMinimumNumberValidation_(sheet, 4, 0);
  setMinimumNumberValidation_(sheet, 8, 0);
}

function getEquipment_(session) {
  var sheet = equipmentSheet_();
  sincronizarUbicacionesEquipos_(sheet);
  var rows = sheet.getDataRange().getValues();
  var equipment = rows.slice(1).filter(function(row) { return clean_(row[0], 100); })
    .map(function(row) {
      return {
        id: clean_(row[0], 100),
        fechaRecepcion: equipmentDateDisplay_(row[1]),
        modelo: clean_(row[2], 100),
        serial: clean_(row[3], 100),
        imei: clean_(row[9], 20),
        ubicacionSam: clean_(row[10], 200),
        danoReparacion: clean_(row[4], 500),
        estado: canonicalEquipmentStatus_(row[5]),
        registradoPor: clean_(row[6], 100),
        actualizado: row[7] || "",
        actualizadoPor: clean_(row[8], 100)
      };
    }).reverse();
  return json_({ status: "success", data: equipment, estados: CONFIG.equipmentStatuses });
}

function getSamEquipmentDispatchData_(session) {
  var source = readSamOtsSource_();
  var ottDetails = readSamOtsDetails_();
  var dispatchSheet = equipmentDispatchSheet_();
  var dispatchRows = dispatchSheet.getDataRange().getValues();
  var managedSols = new Set(dispatchRows.slice(1).map(function(row) {
    return samOtsSolKey_(row[5]);
  }).filter(Boolean));
  source.records.forEach(function(record) {
    if (normalizeSamOtsStatus_(record.estadoSol) === "despachado") {
      managedSols.add(samOtsSolKey_(record.sol));
    }
  });
  var approved = [];
  var dispatched = [];
  source.records.forEach(function(record) {
    if (isCancelledSamOtsRecord_(record)) return;
    var status = normalizeSamOtsStatus_(record.estadoSol);
    if (status === "aprobado" &&
        normalizeSamOtsStatus_(record.estadoOt) === "aprobada" &&
        !managedSols.has(samOtsSolKey_(record.sol))) {
      approved.push(publicSamOtsRecord_(record, ottDetails.byOtt));
    }
    if (status === "despachado") dispatched.push(publicSamOtsRecord_(record, ottDetails.byOtt));
  });
  dispatched = uniqueSamOtsRecords_(dispatched);

  var dispatches = dispatchRows.slice(1).filter(function(row) {
    return clean_(row[0], 100);
  }).map(publicEquipmentDispatchRecord_);
  var sourceByRequest = Object.create(null);
  source.records.forEach(function(record) {
    sourceByRequest[samOtsIdentityKey_(record)] = record;
  });
  dispatches.forEach(function(dispatch) {
    if (dispatch.puesto) return;
    var sourceRecord = sourceByRequest[samOtsIdentityKey_(dispatch)];
    if (sourceRecord) {
      dispatch.puesto = publicSamOtsRecord_(sourceRecord, ottDetails.byOtt).puesto;
    }
  });
  var dispatchHistory = summarizeCellularDispatchHistory_(source.records, dispatches);
  syncCellularDispatchExportSheet_(dispatchHistory);
  var analytics = summarizeSamOtsDispatchAnalytics_(source.records, dispatches);

  var equipmentSheet = equipmentSheet_();
  var equipmentRows = equipmentSheet.getDataRange().getValues();
  var equipmentDisplayRows = equipmentSheet.getDataRange().getDisplayValues();
  var availableEquipment = [];
  for (var i = 1; i < equipmentRows.length; i++) {
    var row = equipmentRows[i];
    var displayRow = equipmentDisplayRows[i] || [];
    var id = clean_(row[0], 100);
    var imei = equipmentImei_(row[9], displayRow[9]);
    if (!id || canonicalEquipmentStatus_(row[5]) !== "Disponible" || !/^\d{15}$/.test(imei)) continue;
    availableEquipment.push({
      id: id,
      imei: imei,
      modelo: clean_(row[2], 100),
      ubicacionSam: clean_(row[10], 200)
    });
  }

  return json_({
    status: "success",
    data: {
      fuenteTieneFilas: source.records.length > 0,
      detallesOttCount: ottDetails.count,
      detallesOttCoincidencias: source.records.filter(function(record) {
        return ottDetails.byOtt[normalizeSamOtsOttKey_(record.ott)];
      }).length,
      aprobadas: uniqueSamOtsRecords_(approved),
      despachadas: uniqueSamOtsRecords_(dispatched),
      despachos: dispatches,
      historialDespachos: dispatchHistory,
      analytics: analytics,
      equiposDisponibles: availableEquipment
    }
  });
}

// Historical resolver attribution only; these SOLs are not equipment dispatch records.
var HISTORICAL_SAM_SOL_RESOLVERS_ = {
  "14094": "josue.perez",
  "14136": "josue.perez",
  "14137": "josue.perez",
  "14272": "josue.perez",
  "14274": "josue.perez",
  "14276": "josue.perez",
  "14279": "josue.perez",
  "14286": "josue.perez",
  "14300": "josue.perez",
  "14306": "josue.perez",
  "14389": "josue.perez",
  "14393": "josue.perez",
  "14409": "josue.perez",
  "14413": "josue.perez",
  "14414": "josue.perez",
  "14445": "josue.perez",
  "14468": "josue.perez",
  "14470": "josue.perez",
  "14474": "josue.perez",
  "14570": "josue.perez",
  "14662": "josue.perez",
  "14752": "josue.perez",
  "14758": "josue.perez",
  "14780": "josue.perez",
  "14783": "josue.perez",
  "14835": "josue.perez",
  "14846": "josue.perez",
  "14850": "josue.perez",
  "14857": "josue.perez",
  "14860": "josue.perez",
  "14862": "josue.perez",
  "14921": "josue.perez",
  "14924": "josue.perez",
  "14925": "josue.perez",
  "14931": "josue.perez",
  "14933": "josue.perez",
  "14934": "josue.perez",
  "14949": "josue.perez",
  "14989": "josue.perez",
  "14999": "josue.perez",
  "15008": "josue.perez",
  "15009": "josue.perez",
  "15011": "josue.perez",
  "15017": "josue.perez"
};

function summarizeSamOtsDispatchAnalytics_(records, appDispatches, asOfDate) {
  var managementReferenceDate = Object.prototype.toString.call(asOfDate) === "[object Date]" &&
    !isNaN(asOfDate.getTime()) ? asOfDate : new Date();
  var appDispatchByKey = Object.create(null);
  appDispatches.forEach(function(dispatch) {
    appDispatchByKey[dispatch.ott.toLowerCase() + "\u0000" + dispatch.sol.toLowerCase()] = dispatch;
  });

  var registeredSols = Object.create(null);
  var openSols = Object.create(null);
  var dispatchedSols = Object.create(null);
  var regionalSols = Object.create(null);
  var dispatchedSolDates = Object.create(null);
  var openManagementBySol = Object.create(null);

  records.forEach(function(record) {
    if (isCancelledSamOtsRecord_(record)) return;
    var pairKey = record.ott.toLowerCase() + "\u0000" + record.sol.toLowerCase();
    var solKey = record.sol.toLowerCase();
    registeredSols[solKey] = true;
    var solStatus = normalizeSamOtsStatus_(record.estadoSol);
    var otStatus = normalizeSamOtsStatus_(record.estadoOt);
    var isOpen = solStatus === "aprobado" && otStatus === "aprobada";
    var isDispatched = solStatus === "despachado";
    var managementPeriod = isOpen
      ? samOtsManagementPeriod_(record, managementReferenceDate)
      : null;
    if (managementPeriod) {
      var currentManagement = openManagementBySol[solKey];
      if (!currentManagement || managementPeriod.registrationDate < currentManagement.registrationDate) {
        openManagementBySol[solKey] = {
          registrationDate: managementPeriod.registrationDate,
          month: Utilities.formatDate(
            managementPeriod.registrationDate, Session.getScriptTimeZone(), "yyyy-MM"),
          days: managementPeriod.days
        };
      }
    }
    if (!isOpen && !isDispatched) return;

    var regional = clean_(record.regional, 100) || "Sin regional";
    var regionalKey = regional.toLowerCase() + "\u0000" + solKey;
    var regionalEntry = regionalSols[regionalKey] || {
      regional: regional,
      sol: solKey,
      estado: ""
    };
    if (isDispatched) {
      regionalEntry.estado = "despachadas";
      dispatchedSols[solKey] = true;
    } else {
      openSols[solKey] = true;
      if (regionalEntry.estado !== "despachadas") regionalEntry.estado = "abiertas";
    }
    regionalSols[regionalKey] = regionalEntry;

    if (!isDispatched) return;
    var appDispatch = appDispatchByKey[pairKey];
    var closeDate = parseSamAnalyticsDate_(record.fechaCierreRaw, record.fechaCierre);
    var dispatchDate = closeDate;
    if (!dispatchDate && appDispatch) {
      dispatchDate = parseSamAnalyticsDate_(appDispatch.fechaDespacho, appDispatch.fechaDespacho) ||
        parseSamAnalyticsDate_(appDispatch.fechaRegistroApp, appDispatch.fechaRegistroApp);
    }
    var monthKey = dispatchDate
      ? Utilities.formatDate(dispatchDate, Session.getScriptTimeZone(), "yyyy-MM")
      : "Sin fecha";
    var previousSolDate = dispatchedSolDates[solKey];
    if (!previousSolDate || (dispatchDate && (!previousSolDate.date || dispatchDate > previousSolDate.date))) {
      dispatchedSolDates[solKey] = { month: monthKey, date: dispatchDate };
    }
  });

  Object.keys(dispatchedSols).forEach(function(sol) { delete openManagementBySol[sol]; });
  var monthlySolCounts = Object.create(null);
  Object.keys(dispatchedSolDates).forEach(function(sol) {
    var month = dispatchedSolDates[sol].month;
    monthlySolCounts[month] = (monthlySolCounts[month] || 0) + 1;
  });
  var totalDispatchedSols = Object.keys(dispatchedSolDates).length;
  var monthlyPercentages = Object.keys(monthlySolCounts).sort(function(first, second) {
    if (first === "Sin fecha") return 1;
    if (second === "Sin fecha") return -1;
    return first.localeCompare(second);
  }).map(function(month) {
    var count = monthlySolCounts[month];
    return {
      mes: month,
      solicitudes: count,
      porcentaje: totalDispatchedSols ? count / totalDispatchedSols * 100 : 0
    };
  });

  var monthlyManagement = Object.create(null);
  var openManagementDays = [];
  Object.keys(openManagementBySol).forEach(function(sol) {
    var entry = openManagementBySol[sol];
    var month = monthlyManagement[entry.month] || { mes: entry.month, totalDias: 0, casos: 0 };
    month.totalDias += entry.days;
    month.casos++;
    monthlyManagement[entry.month] = month;
    openManagementDays.push(entry.days);
  });
  var averageByMonth = Object.keys(monthlyManagement).sort(function(first, second) {
    if (first === "Sin fecha") return 1;
    if (second === "Sin fecha") return -1;
    return first.localeCompare(second);
  }).map(function(month) {
    var entry = monthlyManagement[month];
    return {
      mes: month,
      promedioDias: entry.casos ? entry.totalDias / entry.casos : 0,
      casos: entry.casos
    };
  });

  var regionalCounts = Object.keys(regionalSols).reduce(function(groups, key) {
    var entry = regionalSols[key];
    var group = groups[entry.regional] || {
      regional: entry.regional,
      solAbiertas: 0,
      solDespachadas: 0,
      totalSols: 0
    };
    group.totalSols++;
    if (entry.estado === "despachadas") group.solDespachadas++;
    if (entry.estado === "abiertas") group.solAbiertas++;
    groups[entry.regional] = group;
    return groups;
  }, Object.create(null));
  var resolverBySol = Object.create(null);
  appDispatches.forEach(function(dispatch) {
    var user = clean_(dispatch.registradoPor, 100);
    var sol = clean_(dispatch.sol, 50).toLowerCase();
    if (!user || !sol) return;
    var registeredAt = parseSamAnalyticsDate_(dispatch.fechaRegistroApp, dispatch.fechaRegistroApp);
    var current = resolverBySol[sol];
    if (!current || (registeredAt && (!current.registeredAt || registeredAt < current.registeredAt))) {
      resolverBySol[sol] = { usuario: user, sol: clean_(dispatch.sol, 50), registeredAt: registeredAt };
    }
  });
  Object.keys(HISTORICAL_SAM_SOL_RESOLVERS_).forEach(function(sol) {
    var key = clean_(sol, 50).toLowerCase();
    if (resolverBySol[key]) return;
    var user = clean_(HISTORICAL_SAM_SOL_RESOLVERS_[sol], 100);
    if (key && user) resolverBySol[key] = { usuario: user, sol: clean_(sol, 50), registeredAt: null };
  });
  var resolverCounts = Object.keys(resolverBySol).reduce(function(groups, sol) {
    var resolver = resolverBySol[sol];
    var user = resolver.usuario;
    var key = user.toLowerCase();
    var group = groups[key] || { usuario: user, sols: 0, solicitudes: [] };
    group.sols++;
    group.solicitudes.push(resolver.sol);
    groups[key] = group;
    return groups;
  }, Object.create(null));
  var resolvers = Object.keys(resolverCounts).map(function(key) {
    var group = resolverCounts[key];
    group.solicitudes.sort(function(first, second) {
      return first.localeCompare(second, undefined, { numeric: true, sensitivity: "base" });
    });
    return group;
  }).sort(function(first, second) {
    return second.sols - first.sols || first.usuario.localeCompare(second.usuario);
  });

  return {
    solRegistradas: Object.keys(registeredSols).length,
    solGestionadas: totalDispatchedSols,
    solAbiertas: Object.keys(openSols).filter(function(sol) { return !dispatchedSols[sol]; }).length,
    promedioHistoricoDias: openManagementDays.length
      ? openManagementDays.reduce(function(total, value) { return total + value; }, 0) / openManagementDays.length
      : null,
    casosPromedioHistorico: openManagementDays.length,
    porcentajesMensuales: monthlyPercentages,
    promedioMensual: averageByMonth,
    solPorRegional: Object.keys(regionalCounts).map(function(key) { return regionalCounts[key]; })
      .sort(function(first, second) { return second.totalSols - first.totalSols || first.regional.localeCompare(second.regional); }),
    solPorUsuario: resolvers
  };
}

function parseSamAnalyticsDate_(value, displayValue) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return new Date(value.getTime());
  }
  var text = clean_(displayValue || value, 50);
  if (!text) return null;
  var match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,3}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(text);
  var year;
  var month;
  var day;
  var hour;
  var minute;
  var second;
  var meridiem;
  var hourText;
  if (match) {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
    hourText = match[4] || "0";
    hour = Number(hourText);
    minute = Number(match[5] || 0);
    second = Number(match[6] || 0);
    meridiem = String(match[7] || "").toUpperCase();
  } else {
    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,3}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(text);
    if (!match) return null;
    day = Number(match[1]);
    month = Number(match[2]);
    year = Number(match[3]);
    hourText = match[4] || "0";
    hour = Number(hourText);
    minute = Number(match[5] || 0);
    second = Number(match[6] || 0);
    meridiem = String(match[7] || "").toUpperCase();
  }
  if (hourText.length > 2 && hourText.charAt(0) !== "0") return null;
  if (meridiem && hour > 12) return null;
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  var date = new Date(year, month - 1, day, hour, minute, second);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day ||
      hour > 23 || minute > 59 || second > 59) return null;
  return date;
}

function samOtsManagementPeriod_(record, fallbackCloseDate) {
  var registrationDate = parseSamAnalyticsDate_(record.fechaRegistroRaw, record.fechaRegistro);
  var closeDate = parseSamAnalyticsDate_(record.fechaCierreRaw, record.fechaCierre);
  var managementEndDate = closeDate || fallbackCloseDate;
  if (!registrationDate || !managementEndDate) return null;
  var timezone = Session.getScriptTimeZone();
  var registrationDay = Utilities.formatDate(registrationDate, timezone, "yyyy-MM-dd");
  var closeDay = Utilities.formatDate(managementEndDate, timezone, "yyyy-MM-dd");
  if (closeDay < registrationDay) return null;
  var registrationParts = registrationDay.split("-").map(Number);
  var closeParts = closeDay.split("-").map(Number);
  return {
    registrationDate: registrationDate,
    closeDate: managementEndDate,
    days: (Date.UTC(closeParts[0], closeParts[1] - 1, closeParts[2]) -
      Date.UTC(registrationParts[0], registrationParts[1] - 1, registrationParts[2])) / 86400000
  };
}

function registerSamEquipmentDispatch_(data, session, batchContext) {
  var ott = clean_(data.ott, 100);
  var sol = clean_(data.sol, 50);
  var equipmentId = clean_(data.idEquipo, 100);
  var batchId = clean_(data.idLote, 100);
  if (!/^[A-Za-z0-9_-]+$/.test(batchId)) batchId = "";
  var batchDate = clean_(data.fechaLote, 10);
  var assignedLine = clean_(data.linea, 100);
  var assignedPosition = clean_(data.puesto, 200);
  if (!ott || !sol || !equipmentId) throw new Error("Selecciona una OT/SOL aprobada y un IMEI disponible");

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var source = batchContext && batchContext.source
      ? batchContext.source
      : readSamOtsSource_(true);
    if (batchContext) batchContext.source = source;
    var request = source.records.find(function(record) {
      return record.ott === ott && record.sol === sol &&
        normalizeSamOtsStatus_(record.estadoSol) === "aprobado" &&
        normalizeSamOtsStatus_(record.estadoOt) === "aprobada" &&
        !isCancelledSamOtsRecord_(record);
    });
    if (!request) throw new Error("La OT debe seguir en estado Aprobada y la SOL en Aprobado en Pegar_GestionOts. Actualiza la lista.");
    var solKey = samOtsSolKey_(sol);
    if (source.records.some(function(record) {
      return samOtsSolKey_(record.sol) === solKey &&
        normalizeSamOtsStatus_(record.estadoSol) === "despachado";
    })) {
      throw new Error("La SOL ya figura como despachada en Gestión OTs.");
    }

    var dispatchSheet = equipmentDispatchSheet_();
    var dispatchRows = dispatchSheet.getDataRange().getValues();
    var alreadyManaged = dispatchRows.slice(1).some(function(row) {
      return clean_(row[4], 100) === ott && clean_(row[5], 50) === sol;
    });
    if (alreadyManaged) throw new Error("Esta OT/SOL ya fue gestionada en la aplicación.");
    var alreadyManagedSol = dispatchRows.slice(1).some(function(row) {
      return samOtsSolKey_(row[5]) === solKey &&
        (!batchId || clean_(row[19], 100) !== batchId);
    });
    if (alreadyManagedSol) throw new Error("La SOL ya fue gestionada en la aplicación.");
    var equipmentSheet = equipmentSheet_();
    var equipmentRows = equipmentSheet.getDataRange().getValues();
    var equipmentDisplayRows = equipmentSheet.getDataRange().getDisplayValues();
    var equipmentMatch = null;
    for (var i = 1; i < equipmentRows.length; i++) {
      if (clean_(equipmentRows[i][0], 100) !== equipmentId) continue;
      if (equipmentMatch) throw new Error("El ID del equipo aparece más de una vez en el inventario");
      equipmentMatch = {
        rowNumber: i + 1,
        values: equipmentRows[i],
        display: equipmentDisplayRows[i] || []
      };
    }
    if (!equipmentMatch) throw new Error("El equipo seleccionado ya no está en el inventario activo");
    if (canonicalEquipmentStatus_(equipmentMatch.values[5]) !== "Disponible") {
      throw new Error("El equipo seleccionado ya no está Disponible");
    }

    var imei = equipmentImei_(equipmentMatch.values[9], equipmentMatch.display[9]);
    if (!/^\d{15}$/.test(imei)) throw new Error("El equipo seleccionado no tiene un IMEI completo de 15 dígitos");
    var registeredAt = new Date();
    var dispatchDate = parseSamOtsDate_(request.fechaCierreRaw, request.fechaCierre);
    if (!dispatchDate) dispatchDate = registeredAt;
    var monthKey = Utilities.formatDate(dispatchDate, Session.getScriptTimeZone(), "yyyy-MM");
    var dispatchId = Utilities.getUuid();
    if (!batchId) batchId = dispatchId;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(batchDate)) {
      batchDate = Utilities.formatDate(registeredAt, Session.getScriptTimeZone(), "yyyy-MM-dd");
    }
    var row = [
      dispatchId,
      dispatchDate,
      monthKey,
      registeredAt,
      request.ott,
      request.sol,
      request.cliente,
      request.regional,
      request.ciudad,
      request.tipoServicio,
      request.fechaRegistroRaw || request.fechaRegistro,
      request.fechaCierreRaw || request.fechaCierre,
      request.estadoOt,
      request.estadoSol,
      request.diasGestion,
      imei,
      equipmentId,
      clean_(equipmentMatch.values[2], 100),
      session.usuario,
      batchId,
      batchDate,
      sheetText_(assignedLine, 100),
      sheetText_(assignedPosition || request.puesto || request.motivoServicio || "", 200)
    ];

    equipmentHistorySheet_();
    equipmentArchiveSheet_();
    dispatchSheet.getRange(dispatchSheet.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    var registeredDispatches = dispatchSheet.getDataRange().getValues().slice(1)
      .filter(function(dispatchRow) { return clean_(dispatchRow[0], 100); })
      .map(publicEquipmentDispatchRecord_);
    if (!batchContext || !batchContext.deferExport) {
      syncCellularDispatchExportSheet_(
        summarizeCellularDispatchHistory_(source.records, registeredDispatches));
    }

    var previousStatus = canonicalEquipmentStatus_(equipmentMatch.values[5]);
    var updatedEquipmentRow = equipmentMatch.values.slice(0, CONFIG.equipmentHeaders.length);
    updatedEquipmentRow[5] = "Despachado a puesto";
    updatedEquipmentRow[7] = registeredAt;
    updatedEquipmentRow[8] = session.usuario;
    equipmentSheet.getRange(equipmentMatch.rowNumber, 6).setValue("Despachado a puesto");
    equipmentSheet.getRange(equipmentMatch.rowNumber, 8, 1, 2).setValues([[registeredAt, session.usuario]]);
    appendEquipmentHistory_(equipmentId, "", clean_(equipmentMatch.values[2], 100),
      previousStatus, "Despachado a puesto", session.usuario, registeredAt,
      "Despacho SAMM " + ott + " / SOL " + sol);
    archiveEquipmentRow_(equipmentSheet, equipmentMatch.rowNumber, updatedEquipmentRow,
      "Enviados a puesto", session.usuario);

    return json_({
      status: "success",
      data: {
        id: dispatchId,
        ott: ott,
        sol: sol,
        imei: imei,
        idLote: batchId,
        fechaLote: batchDate,
        linea: assignedLine,
        fechaDespacho: dispatchDate,
        fechaRegistroApp: registeredAt,
        modelo: clean_(equipmentMatch.values[2], 100)
      }
    });
  } finally {
    lock.releaseLock();
  }
}

function registerSamEquipmentDispatchBatch_(data, session) {
  if (!Array.isArray(data.asignaciones) || !data.asignaciones.length) {
    throw new Error("Selecciona al menos una asignación para registrar.");
  }
  var batchId = clean_(data.idLote, 100);
  if (!/^[A-Za-z0-9_-]+$/.test(batchId)) {
    throw new Error("El identificador del lote no es válido.");
  }

  var batchContext = { deferExport: true, source: null };
  var results = [];
  var succeeded = false;
  data.asignaciones.forEach(function(assignment) {
    try {
      var registration = registerSamEquipmentDispatch_({
        ott: assignment && assignment.ott,
        sol: assignment && assignment.sol,
        idEquipo: assignment && assignment.idEquipo,
        linea: assignment && assignment.linea,
        puesto: assignment && assignment.puesto,
        idLote: batchId,
        fechaLote: data.fechaLote
      }, session, batchContext);
      var result = JSON.parse(registration.getContent());
      if (result.status === "success") succeeded = true;
      results.push(result);
    } catch (error) {
      results.push({
        status: "error",
        message: error.message || String(error)
      });
    }
  });

  if (succeeded) {
    var dispatchSheet = equipmentDispatchSheet_();
    var registeredDispatches = dispatchSheet.getDataRange().getValues().slice(1)
      .filter(function(row) { return clean_(row[0], 100); })
      .map(publicEquipmentDispatchRecord_);
    syncCellularDispatchExportSheet_(
      summarizeCellularDispatchHistory_(batchContext.source.records, registeredDispatches));
  }

  return json_({
    status: "success",
    data: { resultados: results }
  });
}

function readSamOtsInput_() {
  var sheet = samOtsSourceSheet_();
  var rowCount = sheet.getLastRow();
  var columnCount = sheet.getLastColumn();
  if (!rowCount || !columnCount) {
    return { records: [] };
  }

  var sourceRange = sheet.getRange(1, 1, rowCount, columnCount);
  var values = sourceRange.getValues();
  var displayValues = sourceRange.getDisplayValues();
  var tables = [];
  var required = [
    "ott", "cliente", "regional", "ciudad", "tipoServicio", "fechaRegistro",
    "fechaCierre", "estadoOt", "sol", "estadoSol", "diasGestion"
  ];
  for (var rowIndex = 0; rowIndex < displayValues.length; rowIndex++) {
    var candidate = samOtsColumns_(displayValues[rowIndex]);
    if (required.every(function(key) { return candidate[key] >= 0; })) {
      tables.push({ headerIndex: rowIndex, columns: candidate });
    }
  }
  if (!tables.length) {
    throw new Error("No se reconocen los encabezados de Gestión OTs. Pega el reporte SAMM completo en " +
      CONFIG.samOtsSheet + " conservando los encabezados originales.");
  }

  var records = [];
  tables.forEach(function(table, tableIndex) {
    var endIndex = tableIndex + 1 < tables.length
      ? tables[tableIndex + 1].headerIndex
      : rowCount;
    for (var rowIndex = table.headerIndex + 1; rowIndex < endIndex; rowIndex++) {
      var raw = values[rowIndex];
      var display = displayValues[rowIndex] || [];
      var ott = clean_(display[table.columns.ott], 100);
      var sol = clean_(display[table.columns.sol], 50);
      if (!ott && !sol) continue;
      if (!ott || !sol) {
        throw new Error("La fila " + (rowIndex + 1) + " de " + CONFIG.samOtsSheet +
          " debe contener tanto OTT como SOL.");
      }
      records.push({
        ott: ott,
        sol: sol,
        cliente: clean_(display[table.columns.cliente], 200),
        regional: clean_(display[table.columns.regional], 100),
        ciudad: clean_(display[table.columns.ciudad], 150),
        tipoServicio: clean_(display[table.columns.tipoServicio], 200),
        puesto: table.columns.puesto >= 0 ? clean_(display[table.columns.puesto], 200) : "",
        motivoServicio: table.columns.motivoServicio >= 0 ? clean_(display[table.columns.motivoServicio], 500) : "",
        fechaRegistro: samOtsDisplayDate_(raw[table.columns.fechaRegistro], display[table.columns.fechaRegistro]),
        fechaCierre: samOtsDisplayDate_(raw[table.columns.fechaCierre], display[table.columns.fechaCierre]),
        fechaRegistroRaw: raw[table.columns.fechaRegistro],
        fechaCierreRaw: raw[table.columns.fechaCierre],
        estadoOt: clean_(display[table.columns.estadoOt], 100),
        estadoSol: clean_(display[table.columns.estadoSol], 100),
        diasGestion: clean_(display[table.columns.diasGestion], 50)
      });
    }
  });
  return { records: records };
}

function readSamOtsSource_(lockAlreadyHeld) {
  var lock = lockAlreadyHeld ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(30000);
  try {
    var incoming = readSamOtsInput_().records;
    var historySheet = samOtsHistorySheet_();
    if (incoming.length) mergeSamOtsHistory_(historySheet, incoming);
    return { records: readSamOtsHistoryRecords_(historySheet) };
  } finally {
    if (lock) lock.releaseLock();
  }
}

function samOtsHistorySheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.samOtsHistorySheet);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.samOtsHistorySheet);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CONFIG.samOtsHistoryHeaders.length)
      .setValues([CONFIG.samOtsHistoryHeaders]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  var headers = sheet.getRange(1, 1, 1, CONFIG.samOtsHistoryHeaders.length).getDisplayValues()[0];
  for (var i = 0; i < CONFIG.samOtsHistoryHeaders.length; i++) {
    if (String(headers[i] || "").trim() !== CONFIG.samOtsHistoryHeaders[i]) {
      throw new Error("La hoja " + CONFIG.samOtsHistorySheet + " existe con encabezados incompatibles.");
    }
  }
  return sheet;
}

function mergeSamOtsHistory_(sheet, incoming) {
  var headers = CONFIG.samOtsHistoryHeaders;
  var existingRows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues()
    : [];
  var byRequest = Object.create(null);
  existingRows.forEach(function(row) {
    var key = samOtsIdentityKey_({ ott: row[0], sol: row[1] });
    if (key) byRequest[key] = row;
  });
  incoming.forEach(function(record) {
    var key = samOtsIdentityKey_(record);
    if (key) byRequest[key] = samOtsHistoryRow_(record);
  });

  var rows = Object.keys(byRequest).map(function(key) { return byRequest[key]; });
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).clearContent();
  }
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function samOtsHistoryRow_(record) {
  return [
    record.ott, record.sol, record.cliente, record.regional, record.ciudad,
    record.tipoServicio, record.puesto, record.motivoServicio,
    record.fechaRegistroRaw || record.fechaRegistro,
    record.fechaCierreRaw || record.fechaCierre,
    record.estadoOt, record.estadoSol, record.diasGestion
  ];
}

function readSamOtsHistoryRecords_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var range = sheet.getRange(2, 1, lastRow - 1, CONFIG.samOtsHistoryHeaders.length);
  var values = range.getValues();
  var displayValues = range.getDisplayValues();
  return values.map(function(row, index) {
    var display = displayValues[index] || [];
    return {
      ott: clean_(display[0], 100),
      sol: clean_(display[1], 50),
      cliente: clean_(display[2], 200),
      regional: clean_(display[3], 100),
      ciudad: clean_(display[4], 150),
      tipoServicio: clean_(display[5], 200),
      puesto: clean_(display[6], 200),
      motivoServicio: clean_(display[7], 500),
      fechaRegistro: samOtsDisplayDate_(row[8], display[8]),
      fechaCierre: samOtsDisplayDate_(row[9], display[9]),
      fechaRegistroRaw: row[8],
      fechaCierreRaw: row[9],
      estadoOt: clean_(display[10], 100),
      estadoSol: clean_(display[11], 100),
      diasGestion: clean_(display[12], 50)
    };
  }).filter(function(record) { return record.ott && record.sol; });
}

function samOtsSourceSheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.samOtsSheet);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONFIG.samOtsSheet);
    sheet.getRange(1, 1, 1, 21).setValues([[
      "OTT", "", "Cliente", "", "", "", "Region", "", "Ciudad", "Tipo Serv.",
      "Fecha Registro", "", "Fecha cierre", "", "", "estado OT", "SOL", "",
      "estado SOL", "", "Dias"
    ]]);
  }
  return sheet;
}

function readSamOtsDetails_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return readSamOtsDetailsUnlocked_();
  } finally {
    lock.releaseLock();
  }
}

function readSamOtsDetailsUnlocked_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.samOtsDetailsSheet);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONFIG.samOtsDetailsSheet);
    sheet.getRange(1, 1).setValue("Pega aquí el reporte TEMP para completar puesto/sucursal y motivo por OTT.");
  }

  var range = sheet.getDataRange();
  var rows = range.getDisplayValues();
  var starts = [];
  rows.forEach(function(row, rowIndex) {
    for (var columnIndex = 0; columnIndex < row.length; columnIndex++) {
      var match = String(row[columnIndex] || "").match(/\bOTT\s*[-:#]?\s*([A-Z0-9][A-Z0-9-]*)/i);
      if (match) {
        starts.push({ row: rowIndex, ott: match[0] });
        break;
      }
    }
  });

  var byOtt = Object.create(null);
  starts.forEach(function(entry, index) {
    var ottKey = normalizeSamOtsOttKey_(entry.ott);
    if (!ottKey) return;
    var endRow = index + 1 < starts.length ? starts[index + 1].row : rows.length;
    var details = {
      puesto: samOtsReportField_(rows, entry.row, endRow, ["puesto", "sucursal", "sede"]),
      motivoServicio: samOtsReportField_(
        rows, entry.row, endRow, ["motivodelservicio", "motivoservicio", "motivo", "documento"])
    };
    var existing = byOtt[ottKey] || { ott: entry.ott, puesto: "", motivoServicio: "" };
    byOtt[ottKey] = {
      ott: existing.ott || entry.ott,
      puesto: details.puesto || existing.puesto,
      motivoServicio: details.motivoServicio || existing.motivoServicio
    };
  });
  var reportCount = Object.keys(byOtt).length;
  var cumulativeDetails = mergeSamOtsDetails_(byOtt);
  return {
    byOtt: cumulativeDetails,
    count: Object.keys(cumulativeDetails).length,
    reportCount: reportCount
  };
}

function samOtsDetailsHistorySheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.samOtsDetailsHistorySheet);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.samOtsDetailsHistorySheet);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CONFIG.samOtsDetailsHistoryHeaders.length)
      .setValues([CONFIG.samOtsDetailsHistoryHeaders]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  var headers = sheet.getRange(1, 1, 1, CONFIG.samOtsDetailsHistoryHeaders.length).getDisplayValues()[0];
  for (var i = 0; i < CONFIG.samOtsDetailsHistoryHeaders.length; i++) {
    if (String(headers[i] || "").trim() !== CONFIG.samOtsDetailsHistoryHeaders[i]) {
      throw new Error("La hoja " + CONFIG.samOtsDetailsHistorySheet + " existe con encabezados incompatibles.");
    }
  }
  return sheet;
}

function mergeSamOtsDetails_(incoming) {
  var sheet = samOtsDetailsHistorySheet_();
  var byOtt = Object.create(null);
  if (sheet.getLastRow() > 1) {
    var existingRows = sheet.getRange(
      2, 1, sheet.getLastRow() - 1, CONFIG.samOtsDetailsHistoryHeaders.length
    ).getDisplayValues();
    existingRows.forEach(function(row) {
      var key = normalizeSamOtsOttKey_(row[0]);
      if (!key) return;
      byOtt[key] = {
        ott: clean_(row[0], 100),
        puesto: clean_(row[1], 200),
        motivoServicio: clean_(row[2], 500)
      };
    });
  }
  Object.keys(incoming).forEach(function(key) {
    var current = byOtt[key] || { ott: incoming[key].ott, puesto: "", motivoServicio: "" };
    byOtt[key] = {
      ott: incoming[key].ott || current.ott,
      puesto: incoming[key].puesto || current.puesto,
      motivoServicio: incoming[key].motivoServicio || current.motivoServicio
    };
  });

  var rows = Object.keys(byOtt).map(function(key) {
    var details = byOtt[key];
    return [details.ott, details.puesto, details.motivoServicio];
  });
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, CONFIG.samOtsDetailsHistoryHeaders.length).clearContent();
  }
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, CONFIG.samOtsDetailsHistoryHeaders.length).setValues(rows);
  }
  return byOtt;
}

function samOtsReportField_(rows, startRow, endRow, labelKeys) {
  var labelRow = -1;
  var labelColumn = -1;
  for (var rowIndex = startRow; rowIndex < endRow && labelRow < 0; rowIndex++) {
    for (var columnIndex = 0; columnIndex < rows[rowIndex].length; columnIndex++) {
      if (labelKeys.indexOf(normalizeSamOtsHeader_(rows[rowIndex][columnIndex])) >= 0) {
        labelRow = rowIndex;
        labelColumn = columnIndex;
        break;
      }
    }
  }
  if (labelRow < 0) return "";

  var labelValues = [
    "numero", "equipo", "cliente", "ciudad", "tipodeservicio", "estado", "sucursal",
    "puesto", "sede", "direccion", "motivodelservicio", "motivoservicio", "motivo",
    "documento", "trabajosrealizados", "notas", "fechacompromiso", "diastranscurridos"
  ];
  for (var sameRowColumn = labelColumn + 1; sameRowColumn < rows[labelRow].length; sameRowColumn++) {
    var sameRowValue = clean_(rows[labelRow][sameRowColumn], 500);
    if (sameRowValue && labelValues.indexOf(normalizeSamOtsHeader_(sameRowValue)) < 0) {
      return sameRowValue;
    }
  }
  for (var valueRow = labelRow + 1; valueRow < endRow && valueRow <= labelRow + 4; valueRow++) {
    for (var valueColumn = labelColumn; valueColumn < rows[valueRow].length; valueColumn++) {
      var value = clean_(rows[valueRow][valueColumn], 500);
      if (value && labelValues.indexOf(normalizeSamOtsHeader_(value)) < 0) return value;
    }
  }
  return "";
}

function samOtsColumns_(headers) {
  var columns = {
    ott: -1,
    cliente: -1,
    regional: -1,
    ciudad: -1,
    tipoServicio: -1,
    puesto: -1,
    motivoServicio: -1,
    fechaRegistro: -1,
    fechaCierre: -1,
    estadoOt: -1,
    sol: -1,
    estadoSol: -1,
    diasGestion: -1
  };
  headers.forEach(function(header, index) {
    var key = normalizeSamOtsHeader_(header);
    if (key === "ott" || key === "ot") columns.ott = index;
    if (key === "cliente") columns.cliente = index;
    if (key === "region" || key === "regional") columns.regional = index;
    if (key === "ciudad") columns.ciudad = index;
    if (key === "tiposerv" || key === "tipodeservicio" || key === "tiporequerimiento") columns.tipoServicio = index;
    if (key === "puesto" || key === "sucursal" || key === "sede") columns.puesto = index;
    if (key === "motivo" || key === "motivoservicio" || key === "motivodelservicio" ||
        key === "documento") columns.motivoServicio = index;
    if (key === "fecharegistro" || key === "fechacreacion") columns.fechaRegistro = index;
    if (key === "fechacierre") columns.fechaCierre = index;
    if (key === "estadoot") columns.estadoOt = index;
    if (key === "sol") columns.sol = index;
    if (key === "estadosol" || key === "estadodespacho") columns.estadoSol = index;
    if (key === "dias" || key === "diasgestion") columns.diasGestion = index;
  });
  return columns;
}

function normalizeSamOtsHeader_(value) {
  return clean_(value, 100).toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

function normalizeSamOtsOttKey_(value) {
  return clean_(value, 100).toUpperCase()
    .replace(/^OTT\s*[-:#]?\s*/, "").replace(/[^A-Z0-9]/g, "");
}

function samOtsIdentityKey_(record) {
  var ott = normalizeSamOtsOttKey_(record.ott);
  var sol = clean_(record.sol, 50).toUpperCase().replace(/\s+/g, "");
  return ott && sol ? ott + "\u0000" + sol : "";
}

function samOtsSolKey_(value) {
  return clean_(value, 50).toUpperCase().replace(/\s+/g, "");
}

function normalizeSamOtsStatus_(value) {
  return clean_(value, 100).toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}

function isCancelledSamOtsRecord_(record) {
  var cancelled = ["anulado", "anulada", "cancelado", "cancelada"];
  return cancelled.indexOf(normalizeSamOtsStatus_(record.estadoOt)) >= 0 ||
    cancelled.indexOf(normalizeSamOtsStatus_(record.estadoSol)) >= 0;
}

function uniqueSamOtsRecords_(records) {
  var seen = Object.create(null);
  return records.filter(function(record) {
    var key = record.ott.toLowerCase() + "\u0000" + record.sol.toLowerCase();
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

function publicSamOtsRecord_(record, detailsByOtt) {
  var ottDetails = detailsByOtt && detailsByOtt[normalizeSamOtsOttKey_(record.ott)] || {};
  return {
    ott: record.ott,
    sol: record.sol,
    cliente: record.cliente,
    regional: record.regional,
    ciudad: record.ciudad,
    tipoServicio: record.tipoServicio,
    puesto: ottDetails.puesto || ottDetails.motivoServicio ||
      record.puesto || record.motivoServicio || "",
    motivoServicio: record.motivoServicio || ottDetails.motivoServicio || "",
    fechaRegistro: record.fechaRegistro,
    fechaCierre: record.fechaCierre,
    estadoOt: record.estadoOt,
    estadoSol: record.estadoSol,
    diasGestion: record.diasGestion
  };
}

function inicializarHojasDespachosCelulares() {
  var source = readSamOtsSource_();
  var dispatchSheet = equipmentDispatchSheet_();
  var dispatches = dispatchSheet.getDataRange().getValues().slice(1)
    .filter(function(row) { return clean_(row[0], 100); })
    .map(publicEquipmentDispatchRecord_);
  syncCellularDispatchExportSheet_(
    summarizeCellularDispatchHistory_(source.records, dispatches));
  return "Hoja de historial de despachos de celulares inicializada y resumida por SOL";
}

function summarizeCellularDispatchHistory_(sourceRecords, dispatches) {
  var entries = [];
  sourceRecords.forEach(function(record) {
    if (normalizeSamOtsStatus_(record.estadoSol) !== "despachado" ||
        isCancelledSamOtsRecord_(record)) return;
    entries.push({
      sol: record.sol,
      regional: record.regional,
      cliente: record.cliente,
      estadoSol: "Despachado",
      fechaRegistro: record.fechaRegistro,
      fechaDespacho: record.fechaCierre
    });
  });
  dispatches.forEach(function(dispatch) {
    entries.push({
      sol: dispatch.sol,
      regional: dispatch.regional,
      cliente: dispatch.cliente,
      estadoSol: "Despachado",
      fechaRegistro: dispatch.fechaRegistro,
      imei: dispatch.imei,
      modelo: dispatch.modelo,
      fechaDespacho: dispatch.fechaDespacho,
      registradoPor: dispatch.registradoPor
    });
  });

  var groups = Object.create(null);
  entries.forEach(function(entry) {
    var sol = clean_(entry.sol, 50);
    if (!sol) return;
    var key = sol.toLowerCase();
    var group = groups[key] || (groups[key] = {
      sol: sol,
      regional: [],
      cliente: [],
      imei: [],
      modelo: [],
      registradoPor: [],
      fechaRegistro: "",
      fechaRegistroDate: null,
      fechaDespacho: "",
      fechaDespachoDate: null
    });
    ["regional", "cliente", "imei", "modelo", "registradoPor"].forEach(function(field) {
      var value = clean_(entry[field], 500);
      if (value && group[field].indexOf(value) < 0) group[field].push(value);
    });
    var registrationDate = parseSamAnalyticsDate_(entry.fechaRegistro, entry.fechaRegistro);
    if (registrationDate &&
        (!group.fechaRegistroDate || registrationDate < group.fechaRegistroDate)) {
      group.fechaRegistro = entry.fechaRegistro;
      group.fechaRegistroDate = registrationDate;
    } else if (!group.fechaRegistro) {
      group.fechaRegistro = entry.fechaRegistro || "";
    }
    var dispatchDate = parseSamAnalyticsDate_(entry.fechaDespacho, entry.fechaDespacho);
    if (dispatchDate &&
        (!group.fechaDespachoDate || dispatchDate > group.fechaDespachoDate)) {
      group.fechaDespacho = entry.fechaDespacho;
      group.fechaDespachoDate = dispatchDate;
    } else if (!group.fechaDespacho) {
      group.fechaDespacho = entry.fechaDespacho || "";
    }
  });

  return Object.keys(groups).map(function(key) {
    var group = groups[key];
    return {
      sol: group.sol,
      regional: group.regional.join(" / "),
      cliente: group.cliente.join(" / "),
      estadoSol: "Despachado",
      fechaRegistro: group.fechaRegistro,
      imei: group.imei.join(", "),
      modelo: group.modelo.join(" / "),
      fechaDespacho: group.fechaDespacho,
      registradoPor: group.registradoPor.join(" / ")
    };
  }).sort(function(first, second) {
    return first.sol.localeCompare(second.sol, undefined, { numeric: true, sensitivity: "base" });
  });
}

function syncCellularDispatchExportSheet_(history) {
  var rows = history.map(function(record) {
    return [
      record.sol, record.regional, record.cliente, record.estadoSol, record.fechaRegistro,
      record.imei, record.modelo, record.fechaDespacho, record.registradoPor
    ];
  });
  writeCellularDispatchExportSheet_(
    CONFIG.dispatchHistoryExportSheet, CONFIG.dispatchHistoryExportHeaders, rows);
}

function writeCellularDispatchExportSheet_(name, headers, rows) {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    var currentHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    for (var i = 0; i < headers.length; i++) {
      if (String(currentHeaders[i] || "").trim() !== headers[i]) {
        throw new Error("La hoja " + name + " existe con encabezados incompatibles");
      }
    }
  }
  sheet.setFrozenRows(1);
  var existingRows = sheet.getLastRow() - 1;
  if (existingRows > 0) sheet.getRange(2, 1, existingRows, headers.length).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function equipmentDispatchSheet_() {
  var baseHeaders = CONFIG.equipmentDispatchHeaders.slice(0, 19);
  var sheet = ensureEquipmentSheet_(CONFIG.equipmentDispatchesSheet, baseHeaders, 0);
  for (var i = baseHeaders.length; i < CONFIG.equipmentDispatchHeaders.length; i++) {
    var currentHeader = clean_(sheet.getRange(1, i + 1).getValue(), 100);
    if (currentHeader && currentHeader !== CONFIG.equipmentDispatchHeaders[i]) {
      throw new Error("La hoja " + CONFIG.equipmentDispatchesSheet + " existe con encabezados incompatibles");
    }
    if (!currentHeader) sheet.getRange(1, i + 1).setValue(CONFIG.equipmentDispatchHeaders[i]);
  }
  return sheet;
}

function publicEquipmentDispatchRecord_(row) {
  return {
    id: clean_(row[0], 100),
    fechaDespacho: row[1] || "",
    mesDespacho: clean_(row[2], 7),
    fechaRegistroApp: row[3] || "",
    ott: clean_(row[4], 100),
    sol: clean_(row[5], 50),
    cliente: clean_(row[6], 200),
    regional: clean_(row[7], 100),
    ciudad: clean_(row[8], 150),
    tipoServicio: clean_(row[9], 200),
    fechaRegistro: samOtsDisplayDate_(row[10], row[10]),
    fechaCierre: samOtsDisplayDate_(row[11], row[11]),
    estadoOt: clean_(row[12], 100),
    estadoSol: clean_(row[13], 100),
    diasGestion: clean_(row[14], 50),
    imei: equipmentImei_(row[15], row[15]),
    idEquipo: clean_(row[16], 100),
    modelo: clean_(row[17], 100),
    registradoPor: clean_(row[18], 100),
    idLote: clean_(row[19], 100),
    fechaLote: clean_(row[20], 10),
    linea: clean_(row[21], 100),
    puesto: clean_(row[22], 200)
  };
}

function equipmentImei_(value, displayValue) {
  if (typeof value === "number" && isFinite(value) && Math.floor(value) === value) {
    return String(value).padStart(15, "0");
  }
  var text = clean_(displayValue || value, 30).replace(/\D/g, "");
  return /^\d{15}$/.test(text) ? text : "";
}

function samOtsDisplayDate_(value, displayValue) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
  }
  return clean_(displayValue || value, 50);
}

function parseSamOtsDate_(value, displayValue) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return new Date(value.getTime());
  }
  var text = clean_(displayValue || value, 50);
  if (!text) return null;
  var match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(text);
  if (!match) {
    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(text);
    if (!match) throw new Error("La Fecha cierre de la OT no tiene un formato reconocido: " + text);
    var day = Number(match[1]);
    var month = Number(match[2]);
    var year = Number(match[3]);
    var hour = Number(match[4] || 0);
    var minute = Number(match[5] || 0);
    var second = Number(match[6] || 0);
    var meridiem = String(match[7] || "").toUpperCase();
  } else {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
    hour = Number(match[4] || 0);
    minute = Number(match[5] || 0);
    second = Number(match[6] || 0);
    meridiem = String(match[7] || "").toUpperCase();
  }
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  var date = new Date(year, month - 1, day, hour, minute, second);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day ||
      hour > 23 || minute > 59 || second > 59) {
    throw new Error("La Fecha cierre de la OT no es válida: " + text);
  }
  return date;
}

function getRadios_(session) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var inventorySheet;
  var inventoryRows;
  var archivedRows;
  try {
    inventorySheet = radioInventorySheet_();
    archiveUnavailableRadios_(inventorySheet);
    inventoryRows = inventorySheet.getDataRange().getValues();
    archivedRows = radioArchiveSheet_().getDataRange().getValues();
  } finally {
    lock.releaseLock();
  }
  var accessoryRows = radioAccessorySheet_().getDataRange().getValues();
  var dispatchRows = radioDispatchSheet_().getDataRange().getValues();
  var historyRows = radioHistorySheet_().getDataRange().getValues();
  var movementRows = radioAccessoryMovementSheet_().getDataRange().getValues();
  var radios = inventoryRows.slice(1).filter(function(row) {
    return clean_(row[0], 100) && clean_(row[2], 100) === "Disponible";
  })
    .map(function(row) {
      return {
        serial: clean_(row[0], 100),
        modelo: clean_(row[1], 100),
        estadoInventario: clean_(row[2], 100),
        fechaDespacho: radioDateDisplay_(row[3]),
        cliente: clean_(row[4], 200),
        regional: clean_(row[5], 150),
        guia: clean_(row[6], 100),
        estadoDespacho: clean_(row[7], 100),
        fuente: clean_(row[8], 100)
      };
    });
  var openDispatchDates = radioOpenDispatchDates_(historyRows);
  var now = new Date();
  radios.forEach(function(radio) {
    var status = radio.estadoInventario;
    var dispatchDate = openDispatchDates[radio.serial.toUpperCase()];
    if (!dispatchDate && ["Despachado", "En tránsito", "En reparación", "Garantía"].indexOf(status) >= 0 && radio.fechaDespacho) {
      dispatchDate = new Date(radio.fechaDespacho + "T00:00:00");
    }
    radio.diasEnSeguimiento = dispatchDate && !isNaN(dispatchDate.getTime())
      ? Math.max(0, Math.floor((now.getTime() - dispatchDate.getTime()) / 86400000))
      : null;
  });
  var dispatches = dispatchRows.slice(1).filter(function(row) {
    return clean_(row[0], 100) && clean_(row[17], 50) !== "Control";
  })
    .map(function(row) {
      var serialOrQuantity = clean_(row[3], 100);
      var type = clean_(row[17], 50) ||
        (/^\d+(?:[.,]\d+)?$/.test(serialOrQuantity) ? "Accesorio" : "Radio");
      var quantity = row[18] !== "" && row[18] != null
        ? number_(row[18])
        : type === "Accesorio" ? Number(serialOrQuantity.replace(",", ".")) || 0 : 1;
      return {
        id: clean_(row[0], 100),
        fecha: radioDateDisplay_(row[2]),
        serialCantidad: serialOrQuantity,
        modelo: clean_(row[4], 100),
        accesorios: clean_(row[5], 300),
        cliente: clean_(row[6], 200),
        regional: clean_(row[7], 150),
        guia: clean_(row[8], 100),
        solicitud: clean_(row[9], 100),
        trasladoSam: clean_(row[10], 100),
        estado: clean_(row[12], 100),
        validacion: type === "Accesorio" ? "" : clean_(row[13], 300),
        tipoRegistro: type,
        cantidad: quantity,
        serialRadio: type === "Accesorio" ? "" : clean_(row[19], 100) || serialOrQuantity
      };
    }).reverse();
  var accessories = accessoryRows.slice(1).filter(function(row) { return clean_(row[0], 100); })
    .map(function(row) {
      return {
        id: clean_(row[0], 100),
        accesorio: clean_(row[1], 200),
        modelo: clean_(row[2], 100),
        stockInicial: number_(row[3]),
        totalDespachado: number_(row[4]),
        stockDisponible: number_(row[5]),
        stockMinimo: number_(row[6]),
        estadoAlerta: clean_(row[7], 100)
      };
    });
  var stateHistory = historyRows.slice(1).filter(function(row) { return clean_(row[0], 100); })
    .map(function(row) {
      return {
        id: clean_(row[0], 100),
        fecha: radioDateDisplay_(row[2]),
        serial: clean_(row[3], 100),
        estadoAnterior: clean_(row[4], 100),
        estadoNuevo: clean_(row[5], 100),
        cliente: clean_(row[6], 200),
        regional: clean_(row[7], 150),
        tipo: clean_(row[9], 100),
        usuario: clean_(row[10], 100)
      };
    }).reverse();
  var accessoryMovements = movementRows.slice(1).filter(function(row) { return clean_(row[0], 100); })
    .map(function(row) {
      return {
        id: clean_(row[0], 100),
        fecha: radioDateDisplay_(row[1]),
        accesorio: clean_(row[3], 200),
        modelo: clean_(row[4], 100),
        tipo: clean_(row[5], 50),
        cantidad: number_(row[6]),
        stockDespues: number_(row[7]),
        referencia: clean_(row[8], 200),
        usuario: clean_(row[9], 100)
      };
    }).reverse().slice(0, 500);
  return json_({
    status: "success",
    usuario: session.usuario,
    data: radios,
    despachos: dispatches,
    accesorios: accessories,
    movimientosAccesorios: accessoryMovements,
    historialEstados: stateHistory,
    resumen: radioMetrics_(radios, archivedRows, historyRows),
    estados: CONFIG.radioStatuses
  });
}

function radioOpenDispatchDates_(historyRows) {
  var eventsBySerial = Object.create(null);
  historyRows.slice(1).forEach(function(row, index) {
    var serial = clean_(row[3], 100).toUpperCase();
    var date = row[2] instanceof Date ? row[2] : new Date(row[2]);
    if (!serial || isNaN(date.getTime())) return;
    if (!eventsBySerial[serial]) eventsBySerial[serial] = [];
    eventsBySerial[serial].push({ date: date, status: clean_(row[5], 100), index: index });
  });
  var openDates = Object.create(null);
  Object.keys(eventsBySerial).forEach(function(serial) {
    var events = eventsBySerial[serial].sort(function(a, b) {
      return a.date.getTime() - b.date.getTime() || a.index - b.index;
    });
    events.forEach(function(event) {
      if (event.status === "Despachado" || event.status === "En tránsito") {
        openDates[serial] = event.date;
      } else if (event.status === "Disponible" || event.status === "Disposición final") {
        delete openDates[serial];
      }
    });
  });
  return openDates;
}

function radioMetrics_(availableRadios, archivedRows, historyRows) {
  var eventsBySerial = Object.create(null);
  historyRows.slice(1).forEach(function(row, index) {
    var serial = clean_(row[3], 100).toUpperCase();
    var date = row[2] instanceof Date ? row[2] : new Date(row[2]);
    if (!serial || isNaN(date.getTime())) return;
    if (!eventsBySerial[serial]) eventsBySerial[serial] = [];
    eventsBySerial[serial].push({ date: date, status: clean_(row[5], 100), index: index });
  });
  var measured = [];
  Object.keys(eventsBySerial).forEach(function(serial) {
    var events = eventsBySerial[serial].sort(function(a, b) {
      return a.date.getTime() - b.date.getTime() || a.index - b.index;
    });
    var dispatchDate = null;
    events.forEach(function(event) {
      if (event.status === "Despachado" || event.status === "En tránsito") {
        dispatchDate = event.date;
      } else if (event.status === "Disponible" && dispatchDate && event.date >= dispatchDate) {
        measured.push((event.date.getTime() - dispatchDate.getTime()) / 86400000);
        dispatchDate = null;
      } else if (event.status === "Disposición final") {
        dispatchDate = null;
      }
    });
  });
  var archivedRadios = archivedRows.slice(1).filter(function(row) { return clean_(row[0], 100); });
  var pendingStatuses = ["Despachado", "En tránsito", "En reparación", "Garantía"];
  return {
    total: availableRadios.length,
    bodega: availableRadios.length,
    despachados: archivedRadios.filter(function(row) { return row[2] === "Despachado"; }).length,
    transito: archivedRadios.filter(function(row) { return row[2] === "En tránsito"; }).length,
    pendientesRetorno: archivedRadios.filter(function(row) { return pendingStatuses.indexOf(row[2]) >= 0; }).length,
    retornosMedidos: measured.length,
    promedioRetornoDias: measured.length
      ? Math.round(measured.reduce(function(total, value) { return total + value; }, 0) / measured.length * 10) / 10
      : null
  };
}

function importRadiosWorkbook_(data, session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede importar el inventario de radios");
  var inventory = data.inventario;
  var dispatches = data.despachos;
  var accessories = data.accesorios;
  if (!Array.isArray(inventory) || !Array.isArray(dispatches) || !Array.isArray(accessories)) {
    throw new Error("El archivo debe incluir el inventario maestro, los accesorios y el historial de despachos");
  }
  if (inventory.length > 1000 || dispatches.length > 5000 || accessories.length > 1000) {
    throw new Error("El archivo supera el límite permitido para importar radios");
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var inventorySheet = radioInventorySheet_();
    var archiveSheet = radioArchiveSheet_();
    var accessorySheet = radioAccessorySheet_();
    var dispatchSheet = radioDispatchSheet_();
    var inventoryValues = inventorySheet.getDataRange().getValues();
    var inventoryRowBySerial = Object.create(null);
    inventoryValues.slice(1).forEach(function(row, index) {
      var serial = clean_(row[0], 100).toUpperCase();
      if (serial) inventoryRowBySerial[serial] = index + 2;
    });
    var archiveValues = archiveSheet.getDataRange().getValues();
    var archiveRowBySerial = Object.create(null);
    archiveValues.slice(1).forEach(function(row, index) {
      var serial = clean_(row[0], 100).toUpperCase();
      if (serial) archiveRowBySerial[serial] = index + 2;
    });
    var importSerials = Object.create(null);
    var inventoryImported = 0;
    var inventoryUpdated = 0;
    var now = new Date();
    var inventoryRowsToAppend = [];
    var inventoryRowsToUpdate = [];
    var archiveRowsToUpdate = [];
    var archiveRowsToRemove = [];
    inventory.forEach(function(item) {
      var serial = clean_(item && item.serial, 100);
      if (!serial) return;
      var serialKey = serial.toUpperCase();
      if (importSerials[serialKey]) throw new Error("El archivo contiene el serial repetido " + serial);
      importSerials[serialKey] = true;
      var row = [
        serial,
        clean_(item.modelo, 100),
        clean_(item.estadoInventario, 100),
        clean_(item.fechaDespacho, 30),
        clean_(item.cliente, 200),
        clean_(item.regional, 150),
        clean_(item.guia, 100),
        clean_(item.estadoDespacho, 100),
        "Inventario Maestro",
        session.usuario,
        now
      ];
      if (inventoryRowBySerial[serialKey]) {
        var existingInventory = inventoryValues[inventoryRowBySerial[serialKey] - 1];
        if (clean_(existingInventory[8], 100) === "Aplicación") {
          row = [
            serial, row[1], clean_(existingInventory[2], 100), existingInventory[3],
            existingInventory[4], existingInventory[5], existingInventory[6],
            existingInventory[7], "Aplicación", clean_(existingInventory[9], 100) || session.usuario, now
          ];
        }
        inventoryRowsToUpdate.push({ row: inventoryRowBySerial[serialKey], values: row });
        inventoryUpdated++;
      } else if (archiveRowBySerial[serialKey]) {
        var archived = archiveValues[archiveRowBySerial[serialKey] - 1];
        if (clean_(archived[8], 100) === "Aplicación") return;
        if (clean_(row[2], 100) === "Disponible") {
          inventoryRowsToAppend.push(row);
          archiveRowsToRemove.push(archiveRowBySerial[serialKey]);
        } else {
          var archivedRow = row.slice(0, CONFIG.radiosHeaders.length);
          archivedRow.push(archived[11], archived[12], archived[13]);
          archiveRowsToUpdate.push({ row: archiveRowBySerial[serialKey], values: archivedRow });
        }
        inventoryUpdated++;
      } else {
        inventoryRowsToAppend.push(row);
        inventoryImported++;
      }
    });
    archiveRowsToUpdate.forEach(function(item) {
      archiveSheet.getRange(item.row, 1, 1, CONFIG.radioArchiveHeaders.length).setValues([item.values]);
    });
    archiveRowsToRemove.sort(function(a, b) { return b - a; }).forEach(function(rowNumber) {
      archiveSheet.deleteRow(rowNumber);
    });
    inventoryRowsToUpdate.forEach(function(item) {
      inventorySheet.getRange(item.row, 1, 1, CONFIG.radiosHeaders.length).setValues([item.values]);
    });
    if (inventoryRowsToAppend.length) {
      inventorySheet.getRange(inventorySheet.getLastRow() + 1, 1, inventoryRowsToAppend.length, CONFIG.radiosHeaders.length)
        .setValues(inventoryRowsToAppend);
    }
    archiveUnavailableRadios_(inventorySheet);
    seedImportedRadioHistory_(inventory, session);

    var accessoryValues = accessorySheet.getDataRange().getValues();
    var accessoryRowByKey = Object.create(null);
    accessoryValues.slice(1).forEach(function(row, index) {
      var key = radioAccessoryKey_(row[1], row[2]);
      if (key) accessoryRowByKey[key] = index + 2;
    });
    var importedAccessoryKeys = Object.create(null);
    var accessoriesImported = 0;
    var accessoriesUpdated = 0;
    var accessoryRowsToAppend = [];
    var accessoryRowsToUpdate = [];
    accessories.forEach(function(item) {
      if (!item || typeof item !== "object") return;
      var accessoryName = clean_(item.accesorio, 200);
      var model = clean_(item.modelo, 100);
      if (!accessoryName || !model) return;
      var key = radioAccessoryKey_(accessoryName, model);
      if (importedAccessoryKeys[key]) throw new Error("El archivo repite el accesorio " + accessoryName + " para el modelo " + model);
      importedAccessoryKeys[key] = true;
      var current = accessoryRowByKey[key]
        ? accessoryValues[accessoryRowByKey[key] - 1]
        : null;
      var row = [
        current ? clean_(current[0], 100) : Utilities.getUuid(),
        accessoryName,
        model,
        number_(item.stockInicial),
        number_(item.totalDespachado),
        number_(item.stockDisponible),
        number_(item.stockMinimo),
        clean_(item.estadoAlerta, 100),
        "Inventario Maestro",
        session.usuario,
        now
      ];
      if (accessoryRowByKey[key]) {
        if (current && clean_(current[8], 100) === "Aplicación") {
          var appStock = number_(current[5]);
          var minimum = number_(item.stockMinimo);
          row = [
            clean_(current[0], 100), accessoryName, model, number_(current[3]), number_(current[4]),
            appStock, minimum, appStock <= 0 ? "AGOTADO" : appStock <= minimum ? "STOCK BAJO" : "OPTIMO",
            "Aplicación", clean_(current[9], 100) || session.usuario, now
          ];
        }
        accessoryRowsToUpdate.push({ row: accessoryRowByKey[key], values: row });
        accessoriesUpdated++;
      } else {
        accessoryRowsToAppend.push(row);
        accessoriesImported++;
      }
    });
    accessoryRowsToUpdate.forEach(function(item) {
      accessorySheet.getRange(item.row, 1, 1, CONFIG.radioAccessoriesHeaders.length).setValues([item.values]);
    });
    if (accessoryRowsToAppend.length) {
      accessorySheet.getRange(accessorySheet.getLastRow() + 1, 1, accessoryRowsToAppend.length, CONFIG.radioAccessoriesHeaders.length)
        .setValues(accessoryRowsToAppend);
    }

    var existingDispatches = dispatchSheet.getDataRange().getValues();
    var dispatchKeys = Object.create(null);
    existingDispatches.slice(1).forEach(function(row) {
      var key = clean_(row[1], 5000);
      if (key) dispatchKeys[key] = true;
    });
    var inventorySerials = Object.create(null);
    Object.keys(inventoryRowBySerial).forEach(function(serial) { inventorySerials[serial] = true; });
    Object.keys(importSerials).forEach(function(serial) { inventorySerials[serial] = true; });
    var newDispatchRows = [];
    var duplicateDispatches = 0;
    var discrepantDispatches = 0;
    dispatches.forEach(function(item) {
      if (!item || typeof item !== "object") return;
      var fields = [
        clean_(item.fecha, 30),
        clean_(item.serialCantidad, 100),
        clean_(item.modelo, 100),
        clean_(item.accesorios, 300),
        clean_(item.cliente, 200),
        clean_(item.regional, 150),
        clean_(item.guia, 100),
        clean_(item.solicitud, 100),
        clean_(item.trasladoSam, 100),
        clean_(item.evidencia, 300),
        clean_(item.estado, 100)
      ];
      if (!fields.some(Boolean)) return;
      var key = JSON.stringify(fields);
      var serial = fields[1];
      var serialKey = serial.toUpperCase();
      var validation = "";
      var isAccessoryDispatch = /^\d+(?:[.,]\d+)?$/.test(serial);
      var quantity = isAccessoryDispatch ? Number(serial.replace(",", ".")) : 1;
      var recordType = isAccessoryDispatch ? "Accesorio" : "Radio";
      if (!isAccessoryDispatch && (!serial || /^(NA|N\/A|NO APLICA)$/i.test(serial))) {
        validation = "Sin serial identificable; validar antes de asociar al inventario.";
      } else if (!isAccessoryDispatch && !inventorySerials[serialKey]) {
        validation = "Serial ausente del Inventario Maestro; verificar posible desfase.";
      }
      if (dispatchKeys[key]) {
        duplicateDispatches++;
        return;
      }
      dispatchKeys[key] = true;
      if (validation) discrepantDispatches++;
      newDispatchRows.push([
        Utilities.getUuid(),
        key,
        fields[0],
        fields[1],
        fields[2],
        fields[3],
        fields[4],
        fields[5],
        fields[6],
        fields[7],
        fields[8],
        fields[9],
        fields[10],
        validation,
        clean_(item.fuente, 100) || "Registro de Despachos",
        session.usuario,
        now,
        recordType,
        quantity,
        isAccessoryDispatch ? "" : serial
      ]);
    });
    if (newDispatchRows.length) {
      dispatchSheet.getRange(dispatchSheet.getLastRow() + 1, 1, newDispatchRows.length, CONFIG.radioDispatchHeaders.length)
        .setValues(newDispatchRows);
    }
    return json_({
      status: "success",
      data: {
        radiosCreados: inventoryImported,
        radiosActualizados: inventoryUpdated,
        accesoriosCreados: accessoriesImported,
        accesoriosActualizados: accessoriesUpdated,
        despachosImportados: newDispatchRows.length,
        despachosDuplicados: duplicateDispatches,
        despachosConDiscrepancias: discrepantDispatches
      }
    });
  } finally {
    lock.releaseLock();
  }
}

function radioDateDisplay_(value) {
  if (!value) return "";
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return clean_(value, 30);
}

function radioInventorySheet_() {
  return ensureRadioSheet_(CONFIG.radiosSheet, CONFIG.radiosHeaders);
}

function radioArchiveSheet_() {
  return ensureRadioSheet_(CONFIG.radioArchiveSheet, CONFIG.radioArchiveHeaders);
}

function archiveUnavailableRadios_(inventorySheet) {
  var rows = inventorySheet.getDataRange().getValues();
  var archive = radioArchiveSheet_();
  var archivedRows = archive.getDataRange().getValues();
  var archivedBySerial = Object.create(null);
  archivedRows.slice(1).forEach(function(row, index) {
    var serial = clean_(row[0], 100).toUpperCase();
    if (serial) archivedBySerial[serial] = index + 2;
  });
  var now = new Date();
  for (var i = rows.length - 1; i >= 1; i--) {
    var row = rows[i];
    var serial = clean_(row[0], 100);
    if (!serial || clean_(row[2], 100) === "Disponible") continue;
    var key = serial.toUpperCase();
    var existingRow = archivedBySerial[key];
    var archiveValues = row.slice(0, CONFIG.radiosHeaders.length);
    while (archiveValues.length < CONFIG.radiosHeaders.length) archiveValues.push("");
    archiveValues.push(now, "Estado distinto de Disponible", clean_(row[9], 100) || "Sistema");
    if (existingRow) {
      archive.getRange(existingRow, 1, 1, CONFIG.radioArchiveHeaders.length).setValues([archiveValues]);
    } else {
      archive.getRange(archive.getLastRow() + 1, 1, 1, CONFIG.radioArchiveHeaders.length).setValues([archiveValues]);
    }
    inventorySheet.deleteRow(i + 1);
  }
}

function reactivateArchivedRadio_(archiveSheet, rowNumber, row, session, date, oldStatus) {
  var inventorySheet = radioInventorySheet_();
  var now = new Date();
  var activeRow = [
    clean_(row[0], 100), clean_(row[1], 100), "Disponible", "", "", "", "", "",
    "Aplicación", session.usuario, now
  ];
  inventorySheet.getRange(inventorySheet.getLastRow() + 1, 1, 1, CONFIG.radiosHeaders.length).setValues([activeRow]);
  appendRadioHistory_(clean_(row[0], 100), oldStatus, "Disponible", date, {}, session, "Retorno a bodega");
  archiveSheet.deleteRow(rowNumber);
  return activeRow;
}

function radioAccessorySheet_() {
  return ensureRadioSheet_(CONFIG.radioAccessoriesSheet, CONFIG.radioAccessoriesHeaders);
}

function radioDispatchSheet_() {
  return ensureRadioSheet_(CONFIG.radioDispatchesSheet, CONFIG.radioDispatchHeaders);
}

function radioAccessoryKey_(accessory, model) {
  var accessoryName = clean_(accessory, 200).toUpperCase();
  var radioModel = clean_(model, 100).toUpperCase();
  return accessoryName && radioModel ? radioModel + "|" + accessoryName : "";
}

function radioHistorySheet_() {
  return ensureRadioSheet_(CONFIG.radioHistorySheet, CONFIG.radioHistoryHeaders);
}

function radioAccessoryMovementSheet_() {
  return ensureRadioSheet_(CONFIG.radioAccessoryMovementsSheet, CONFIG.radioAccessoryMovementHeaders);
}

function seedImportedRadioHistory_(inventory, session) {
  var history = radioHistorySheet_();
  var currentInventory = radioInventorySheet_().getDataRange().getValues();
  var archivedInventory = radioArchiveSheet_().getDataRange().getValues();
  var appManaged = Object.create(null);
  currentInventory.slice(1).concat(archivedInventory.slice(1)).forEach(function(row) {
    var serial = clean_(row[0], 100).toUpperCase();
    if (serial && clean_(row[8], 100) === "Aplicación") appManaged[serial] = true;
  });
  var existing = history.getDataRange().getValues();
  var eventKeys = Object.create(null);
  existing.slice(1).forEach(function(row) {
    var key = clean_(row[1], 500);
    if (key) eventKeys[key] = true;
  });
  var events = [];
  inventory.forEach(function(item) {
    var serial = clean_(item && item.serial, 100);
    var dateText = clean_(item && item.fechaDespacho, 30);
    var status = clean_(item && item.estadoInventario, 100);
    if (!serial || !dateText || !status || appManaged[serial.toUpperCase()]) return;
    var key = ["import", serial.toUpperCase(), dateText, status].join("|");
    if (eventKeys[key]) return;
    eventKeys[key] = true;
    var date = new Date(dateText + "T00:00:00");
    if (isNaN(date.getTime())) return;
    events.push([
      Utilities.getUuid(), key, date, serial, "", status,
      clean_(item.cliente, 200), clean_(item.regional, 150), clean_(item.guia, 100),
      "Importación del estado maestro", session.usuario
    ]);
  });
  if (events.length) {
    history.getRange(history.getLastRow() + 1, 1, events.length, CONFIG.radioHistoryHeaders.length).setValues(events);
  }
}

function radioDate_(value) {
  var text = clean_(value, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error("La fecha no es válida");
  var date = new Date(text + "T00:00:00");
  if (isNaN(date.getTime()) || radioDateDisplay_(date) !== text) throw new Error("La fecha no es válida");
  return date;
}

function radioHistoryEvent_(serial, oldStatus, newStatus, date, details, session, type) {
  return [
    Utilities.getUuid(),
    [clean_(type, 50), clean_(serial, 100).toUpperCase(), date.getTime(), clean_(newStatus, 100)].join("|"),
    date,
    clean_(serial, 100),
    clean_(oldStatus, 100),
    clean_(newStatus, 100),
    clean_(details.cliente, 200),
    clean_(details.regional, 150),
    clean_(details.guia, 100),
    clean_(type, 100),
    session.usuario
  ];
}

function appendRadioHistory_(serial, oldStatus, newStatus, date, details, session, type) {
  var sheet = radioHistorySheet_();
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, CONFIG.radioHistoryHeaders.length)
    .setValues([radioHistoryEvent_(serial, oldStatus, newStatus, date, details, session, type)]);
}

function registerRadio_(data, session) {
  var serial = clean_(data.serial, 100);
  var model = clean_(data.modelo, 100);
  var date = data.fechaRegistro ? radioDate_(data.fechaRegistro) : new Date();
  var status = "Disponible";
  if (!serial || !model) throw new Error("Completa serial y modelo");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = radioInventorySheet_();
    var rows = sheet.getDataRange().getValues();
    if (rows.slice(1).some(function(row) { return clean_(row[0], 100).toUpperCase() === serial.toUpperCase(); })) {
      throw new Error("Ya existe un radio con ese serial");
    }
    var archivedSheet = radioArchiveSheet_();
    var archivedRows = archivedSheet.getDataRange().getValues();
    for (var i = 1; i < archivedRows.length; i++) {
      if (clean_(archivedRows[i][0], 100).toUpperCase() !== serial.toUpperCase()) continue;
      var restored = reactivateArchivedRadio_(archivedSheet, i + 1, archivedRows[i], session, date, clean_(archivedRows[i][2], 100));
      return json_({ status: "success", reactivado: true, data: {
        serial: restored[0], modelo: restored[1], estadoInventario: restored[2]
      } });
    }
    var now = new Date();
    var newRow = [
      serial, model, status, "", "", "", "", "", "Aplicación", session.usuario, now
    ];
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, CONFIG.radiosHeaders.length).setValues([newRow]);
    radioHistorySheet_().getRange(radioHistorySheet_().getLastRow() + 1, 1, 1, CONFIG.radioHistoryHeaders.length)
      .setValues([radioHistoryEvent_(serial, "", status, date, {}, session, "Registro")]);
    archiveUnavailableRadios_(sheet);
    return json_({ status: "success", data: { serial: serial, modelo: model, estadoInventario: status } });
  } finally {
    lock.releaseLock();
  }
}

function updateRadioStatuses_(data, session) {
  var serials = Array.isArray(data.seriales)
    ? data.seriales.map(function(value) { return clean_(value, 100); }).filter(Boolean)
    : [clean_(data.serial, 100)].filter(Boolean);
  var status = clean_(data.estado, 100);
  if (!serials.length || serials.length > 500 || CONFIG.radioStatuses.indexOf(status) < 0) {
    throw new Error("Selecciona entre 1 y 500 radios y un estado válido");
  }
  var unique = Object.create(null);
  serials = serials.filter(function(serial) {
    var key = serial.toUpperCase();
    if (unique[key]) return false;
    unique[key] = true;
    return true;
  });
  var date = radioDate_(data.fecha || radioDateDisplay_(new Date()));
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = radioInventorySheet_();
    var archiveSheet = radioArchiveSheet_();
    var history = radioHistorySheet_();
    var rows = sheet.getDataRange().getValues();
    var archiveRows = archiveSheet.getDataRange().getValues();
    var rowBySerial = Object.create(null);
    rows.slice(1).forEach(function(row, index) {
      var serial = clean_(row[0], 100).toUpperCase();
      if (serial) rowBySerial[serial] = { rowNumber: index + 2, values: row };
    });
    archiveRows.slice(1).forEach(function(row, index) {
      var serial = clean_(row[0], 100).toUpperCase();
      if (serial && !rowBySerial[serial]) {
        rowBySerial[serial] = { rowNumber: index + 2, values: row, archived: true };
      }
    });
    serials.forEach(function(serial) {
      if (!rowBySerial[serial.toUpperCase()]) throw new Error("No se encontró el radio " + serial);
    });
    var now = new Date();
    var events = [];
    var updatedCount = 0;
    serials.forEach(function(serial) {
      var match = rowBySerial[serial.toUpperCase()];
      var previous = clean_(match.values[2], 100);
      if (previous === status) return;
      updatedCount++;
      if (match.archived && status === "Disponible") {
        reactivateArchivedRadio_(archiveSheet, match.rowNumber, match.values, session, date, previous);
        events.push(null);
        return;
      }
      if (match.archived) {
        archiveSheet.getRange(match.rowNumber, 3).setValue(status);
        archiveSheet.getRange(match.rowNumber, 11).setValue(now);
        archiveSheet.getRange(match.rowNumber, 14).setValue(session.usuario);
        events.push(radioHistoryEvent_(serial, previous, status, date, {
          cliente: match.values[4], regional: match.values[5], guia: match.values[6]
        }, session, "Cambio de estado"));
        return;
      }
      if (status === "Disponible") {
        sheet.getRange(match.rowNumber, 3, 1, 6).setValues([[status, "", "", "", "", ""]]);
      } else {
        sheet.getRange(match.rowNumber, 3).setValue(status);
      }
      sheet.getRange(match.rowNumber, 9, 1, 2).setValues([["Aplicación", session.usuario]]);
      sheet.getRange(match.rowNumber, 11).setValue(now);
      events.push(radioHistoryEvent_(serial, previous, status, date, {
        cliente: match.values[4], regional: match.values[5], guia: match.values[6]
      }, session, "Cambio de estado"));
    });
    var historyEvents = events.filter(Boolean);
    if (historyEvents.length) history.getRange(history.getLastRow() + 1, 1, historyEvents.length, CONFIG.radioHistoryHeaders.length).setValues(historyEvents);
    archiveUnavailableRadios_(sheet);
    return json_({ status: "success", actualizados: updatedCount });
  } finally {
    lock.releaseLock();
  }
}

function dispatchRadios_(data, session) {
  var serials = Array.isArray(data.seriales) ? data.seriales.map(function(value) {
    return clean_(value, 100);
  }).filter(Boolean) : [];
  var accessories = Array.isArray(data.accesorios) ? data.accesorios : [];
  var date = data.fecha ? radioDate_(data.fecha) : new Date();
  if (!serials.length || serials.length > 100) throw new Error("Selecciona entre 1 y 100 radios para registrar su salida");
  var idempotencyKey = clean_(data.claveIdempotencia, 100);
  if (!idempotencyKey) throw new Error("No se recibió la clave de seguridad del despacho; vuelve a intentarlo");
  var uniqueSerials = Object.create(null);
  serials = serials.filter(function(serial) {
    var key = serial.toUpperCase();
    if (uniqueSerials[key]) return false;
    uniqueSerials[key] = true;
    return true;
  });
  accessories = accessories.map(function(item) {
    return { id: clean_(item && item.id, 100), cantidad: number_(item && item.cantidad) };
  }).filter(function(item) { return item.id && item.cantidad > 0; });
  if (accessories.some(function(item) { return !Number.isInteger(item.cantidad); })) {
    throw new Error("Las cantidades de accesorios deben ser números enteros");
  }
  if (accessories.length > 100) throw new Error("El despacho supera el límite de accesorios");

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var inventory = radioInventorySheet_();
    var accessorySheet = radioAccessorySheet_();
    var dispatchSheet = radioDispatchSheet_();
    var historySheet = radioHistorySheet_();
    var movementSheet = radioAccessoryMovementSheet_();
    var inventoryRows = inventory.getDataRange().getValues();
    var accessoryRows = accessorySheet.getDataRange().getValues();
    var dispatchRows = dispatchSheet.getDataRange().getValues();
    var existingKeys = Object.create(null);
    dispatchRows.slice(1).forEach(function(row) {
      var key = clean_(row[1], 5000);
      if (key) existingKeys[key] = true;
    });
    if (existingKeys["APP|" + idempotencyKey + "|batch"]) {
      return json_({ status: "success", duplicado: true });
    }
    var radioBySerial = Object.create(null);
    inventoryRows.slice(1).forEach(function(row, index) {
      var serial = clean_(row[0], 100).toUpperCase();
      if (serial) radioBySerial[serial] = { rowNumber: index + 2, row: row };
    });
    serials.forEach(function(serial) {
      var radio = radioBySerial[serial.toUpperCase()];
      if (!radio) throw new Error("No se encontró el radio " + serial);
      if (clean_(radio.row[2], 100) !== "Disponible") {
        throw new Error("El radio " + serial + " no está disponible para despacho");
      }
    });
    var accessoryById = Object.create(null);
    accessoryRows.slice(1).forEach(function(row, index) {
      var id = clean_(row[0], 100);
      if (id) accessoryById[id] = { rowNumber: index + 2, row: row };
    });
    var requestedAccessoryTotals = Object.create(null);
    accessories.forEach(function(item) {
      var match = accessoryById[item.id];
      if (!match) throw new Error("No se encontró el accesorio " + item.id);
      requestedAccessoryTotals[item.id] = (requestedAccessoryTotals[item.id] || 0) + item.cantidad;
    });
    Object.keys(requestedAccessoryTotals).forEach(function(id) {
      var match = accessoryById[id];
      if (number_(match.row[5]) < requestedAccessoryTotals[id]) {
        throw new Error("Stock insuficiente de " + clean_(match.row[1], 200) + " (" + clean_(match.row[2], 100) + ")");
      }
    });

    var now = new Date();
    var newDispatchRows = [];
    var events = [];
    serials.forEach(function(serial) {
      var match = radioBySerial[serial.toUpperCase()];
      var old = clean_(match.row[2], 100);
      inventory.getRange(match.rowNumber, 3, 1, 6).setValues([[
        "Despachado",
        radioDateDisplay_(date),
        "",
        "",
        "",
        "Salida"
      ]]);
      inventory.getRange(match.rowNumber, 9, 1, 2).setValues([["Aplicación", session.usuario]]);
      inventory.getRange(match.rowNumber, 11).setValue(now);
      events.push(radioHistoryEvent_(serial, old, "Despachado", date, {}, session, "Salida"));
      newDispatchRows.push(radioDispatchRecord_({
        key: "APP|" + idempotencyKey + "|radio|" + serial.toUpperCase(),
        date: date,
        serial: serial,
        model: clean_(match.row[1], 100),
        accessories: accessories.map(function(item) {
          var accessory = accessoryById[item.id].row;
          return clean_(accessory[1], 200) + " x" + item.cantidad;
        }).join(", "),
        client: "", regional: "", guide: "", request: "",
        sam: "", evidence: "", state: "Salida", type: "Radio",
        quantity: 1, serialRadio: serial, session: session, now: now
      }));
    });

    var accessoryMovementRows = [];
    accessories.forEach(function(item) {
      var match = accessoryById[item.id];
      var totalForItem = requestedAccessoryTotals[item.id];
      if (accessories.findIndex(function(candidate) { return candidate.id === item.id; }) !== accessories.indexOf(item)) return;
      var balance = number_(match.row[5]) - totalForItem;
      var totalDispatched = number_(match.row[4]) + totalForItem;
      var status = balance <= 0 ? "AGOTADO" : balance <= number_(match.row[6]) ? "STOCK BAJO" : "OPTIMO";
      accessorySheet.getRange(match.rowNumber, 5, 1, 4).setValues([[totalDispatched, balance, number_(match.row[6]), status]]);
      accessorySheet.getRange(match.rowNumber, 9, 1, 2).setValues([["Aplicación", session.usuario]]);
      accessorySheet.getRange(match.rowNumber, 11).setValue(now);
      accessoryMovementRows.push([
        Utilities.getUuid(), now, item.id, clean_(match.row[1], 200), clean_(match.row[2], 100),
        "Salida", totalForItem, balance, "Despacho " + idempotencyKey, session.usuario,
        "APP|" + idempotencyKey + "|accessory|" + item.id
      ]);
      newDispatchRows.push(radioDispatchRecord_({
        key: "APP|" + idempotencyKey + "|accessory|" + item.id,
        date: date, serial: String(totalForItem), model: clean_(match.row[2], 100),
        accessories: clean_(match.row[1], 200), client: "", regional: "",
        guide: "", request: "", sam: "", evidence: "",
        state: "Salida", type: "Accesorio", quantity: totalForItem, serialRadio: "",
        session: session, now: now
      }));
    });
    dispatchSheet.getRange(dispatchSheet.getLastRow() + 1, 1, 1, CONFIG.radioDispatchHeaders.length)
      .setValues([[
        Utilities.getUuid(), "APP|" + idempotencyKey + "|batch", date, "", "", "", "", "",
        "", "", "", "", "Salida", "", "Aplicación",
        session.usuario, now, "Control", 0, ""
      ]]);
    dispatchSheet.getRange(dispatchSheet.getLastRow() + 1, 1, newDispatchRows.length, CONFIG.radioDispatchHeaders.length)
      .setValues(newDispatchRows);
    historySheet.getRange(historySheet.getLastRow() + 1, 1, events.length, CONFIG.radioHistoryHeaders.length).setValues(events);
    if (accessoryMovementRows.length) {
      movementSheet.getRange(movementSheet.getLastRow() + 1, 1, accessoryMovementRows.length, CONFIG.radioAccessoryMovementHeaders.length)
        .setValues(accessoryMovementRows);
    }
    archiveUnavailableRadios_(inventory);
    return json_({ status: "success", radiosDespachados: serials.length, accesoriosDespachados: accessoryMovementRows.length });
  } finally {
    lock.releaseLock();
  }
}

function radioDispatchRecord_(data) {
  var fields = [radioDateDisplay_(data.date), clean_(data.serial, 100), clean_(data.model, 100),
    clean_(data.accessories, 300), clean_(data.client, 200), clean_(data.regional, 150),
    clean_(data.guide, 100), clean_(data.request, 100), clean_(data.sam, 100),
    clean_(data.evidence, 300), clean_(data.state, 100)];
  return [
    Utilities.getUuid(), clean_(data.key, 5000), fields[0], fields[1], fields[2], fields[3],
    fields[4], fields[5], fields[6], fields[7], fields[8], fields[9], fields[10], "",
    "Aplicación", data.session.usuario, data.now, clean_(data.type, 50), number_(data.quantity),
    clean_(data.serialRadio, 100)
  ];
}

function receiveRadioAccessory_(data, session) {
  var id = clean_(data.id, 100);
  var quantity = number_(data.cantidad);
  var reference = clean_(data.referencia, 200);
  var idempotencyKey = clean_(data.claveIdempotencia, 100);
  if (!id || !Number.isInteger(quantity) || quantity <= 0 || quantity > 100000 || !idempotencyKey) {
    throw new Error("Indica un accesorio, una cantidad entera válida y la clave de la operación");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = radioAccessorySheet_();
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (clean_(rows[i][0], 100) !== id) continue;
      var movementSheet = radioAccessoryMovementSheet_();
      var movementRows = movementSheet.getDataRange().getValues();
      if (movementRows.slice(1).some(function(row) {
        return clean_(row[10], 150) === "APP|" + idempotencyKey;
      })) {
        return json_({ status: "success", duplicado: true, stockDisponible: number_(rows[i][5]) });
      }
      var balance = number_(rows[i][5]) + quantity;
      var status = balance <= 0 ? "AGOTADO" : balance <= number_(rows[i][6]) ? "STOCK BAJO" : "OPTIMO";
      var now = new Date();
      sheet.getRange(i + 1, 6).setValue(balance);
      sheet.getRange(i + 1, 8).setValue(status);
      sheet.getRange(i + 1, 9, 1, 2).setValues([["Aplicación", session.usuario]]);
      sheet.getRange(i + 1, 11).setValue(now);
      movementSheet.getRange(movementSheet.getLastRow() + 1, 1, 1, CONFIG.radioAccessoryMovementHeaders.length)
        .setValues([[
          Utilities.getUuid(), now, id, clean_(rows[i][1], 200), clean_(rows[i][2], 100),
          "Entrada", quantity, balance, reference, session.usuario, "APP|" + idempotencyKey
        ]]);
      return json_({ status: "success", stockDisponible: balance });
    }
    throw new Error("No se encontró el accesorio");
  } finally {
    lock.releaseLock();
  }
}

function ensureRadioSheet_(name, headers) {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return sheet;
  }
  var current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(current[i] || "").trim() !== headers[i]) {
      var noExistingTrailingHeaders = current.slice(i).every(function(value) {
        return !String(value || "").trim();
      });
      if (noExistingTrailingHeaders) {
        sheet.getRange(1, i + 1, 1, headers.length - i).setValues([headers.slice(i)]);
        break;
      }
      throw new Error("La hoja " + name + " existe con encabezados incompatibles");
    }
  }
  return sheet;
}

function deleteEquipment_(data, session) {
  if (!isAdmin_(session)) throw new Error("Solo un administrador puede eliminar celulares");
  var id = clean_(data.id, 100);
  if (!id) throw new Error("Equipo no válido");
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = equipmentSheet_();
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (clean_(rows[i][0], 100) !== id) continue;
      archiveEquipmentRow_(sheet, i + 1, rows[i], "Eliminación manual", session.usuario);
      return json_({ status: "success" });
    }
    throw new Error("No se encontró el celular");
  } finally {
    lock.releaseLock();
  }
}

function configurarArchivadoAutomaticoCelulares() {
  var handler = "archivarEquiposDisposicionFinal";
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === handler) {
      ScriptApp.deleteTrigger(trigger);
      removed++;
    }
  });
  return "Archivado automático de disposición final desactivado; activadores eliminados: " + removed;
}

function archivarEquiposDisposicionFinal() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return archivarEquiposDisposicionFinal_();
  } finally {
    lock.releaseLock();
  }
}

function archivarEquiposDisposicionFinal_() {
  return 0;
}

function archivarEquiposDespachadosAPuesto_() {
  var sheet = equipmentSheet_();
  var rows = sheet.getDataRange().getValues();
  var archived = 0;
  for (var i = rows.length - 1; i >= 1; i--) {
    if (canonicalEquipmentStatus_(rows[i][5]) !== "Despachado a puesto") continue;
    archiveEquipmentRow_(sheet, i + 1, rows[i], "Enviados a puesto", "Automático");
    archived++;
  }
  return archived;
}

function archivarEquiposNoActivos_() {
  return archivarEquiposDisposicionFinal_() + archivarEquiposDespachadosAPuesto_();
}

function archiveEquipmentRow_(sheet, rowNumber, row, reason, user) {
  var archive = equipmentArchiveSheet_();
  var values = row.slice(0, CONFIG.equipmentHeaders.length);
  while (values.length < CONFIG.equipmentHeaders.length) values.push("");
  values.push(new Date(), reason, clean_(user, 100));
  archive.getRange(archive.getLastRow() + 1, 1, 1, CONFIG.equipmentArchiveHeaders.length).setValues([values]);
  sheet.deleteRow(rowNumber);
}

function capDispositionSheet_() {
  return ensureEquipmentSheet_(CONFIG.capDispositionSheet, CONFIG.capDispositionHeaders, 0);
}

function registerCapDispositionLot_(data, session) {
  var ids = Array.isArray(data.ids) ? data.ids.map(function(id) { return clean_(id, 100); }).filter(Boolean) : [];
  var deliveryDate = clean_(data.fechaEntrega, 10);
  var deliveredBy = clean_(data.responsableEntrega, 150);
  var receivedBy = clean_(data.responsableRecibe, 150);
  var evidence = clean_(data.evidencia, 500);
  if (!ids.length) throw new Error("Selecciona al menos un equipo en disposición final");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) throw new Error("Indica la fecha de entrega a CAP");
  if (!deliveredBy || !receivedBy) throw new Error("Indica quién entrega y quién recibe");
  if (evidence && !/^https?:\/\//i.test(evidence)) throw new Error("La evidencia debe ser un enlace http o https");

  var sheet = equipmentSheet_();
  var rows = sheet.getDataRange().getValues();
  var selected = [];
  var requested = Object.create(null);
  ids.forEach(function(id) { requested[id] = true; });
  for (var i = 1; i < rows.length; i++) {
    var id = clean_(rows[i][0], 100);
    if (!requested[id]) continue;
    if (!isFinalDispositionText_(rows[i][5])) {
      throw new Error("El equipo " + clean_(rows[i][9], 30) + " debe estar en Disposición final");
    }
    selected.push({ rowNumber: i + 1, row: rows[i] });
  }
  if (selected.length !== ids.length) throw new Error("Uno o más equipos seleccionados ya no están activos");

  var lotId = "CAP-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  var now = new Date();
  var output = selected.map(function(item) {
    var row = item.row;
    return [lotId, now, deliveryDate, "Repuestos", deliveredBy, receivedBy, evidence,
      "Vendido a CAP", clean_(row[0], 100), clean_(row[9], 20), clean_(row[2], 100),
      clean_(row[4], 500), clean_(row[10], 200), session.usuario];
  });
  var lotSheet = capDispositionSheet_();
  lotSheet.getRange(lotSheet.getLastRow() + 1, 1, output.length, CONFIG.capDispositionHeaders.length).setValues(output);
  selected.sort(function(a, b) { return b.rowNumber - a.rowNumber; }).forEach(function(item) {
    appendEquipmentHistory_(clean_(item.row[0], 100), "", clean_(item.row[2], 100),
      clean_(item.row[5], 100), "Vendido a CAP", session.usuario, now);
    archiveEquipmentRow_(sheet, item.rowNumber, item.row, "Vendido a CAP; lote " + lotId, session.usuario);
  });
  return json_({ status: "success", idLote: lotId, equipos: selected.length });
}

function capRepairSheet_() {
  return ensureEquipmentSheet_(CONFIG.capRepairSheet, CONFIG.capRepairHeaders, 0);
}

function registerCapRepairLot_(data, session) {
  var ids = Array.isArray(data.ids) ? data.ids.map(function(id) { return clean_(id, 100); }).filter(Boolean) : [];
  var deliveryDate = clean_(data.fechaEntrega, 10);
  var deliveredBy = clean_(data.responsableEntrega, 150);
  var receivedBy = clean_(data.responsableRecibe, 150);
  var evidence = clean_(data.evidencia, 500);
  if (!ids.length) throw new Error("Selecciona al menos un equipo para enviar a reparación");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) throw new Error("Indica la fecha de salida a reparación");
  if (!deliveredBy || !receivedBy) throw new Error("Indica quién entrega y quién recibe");
  if (evidence && !/^https?:\/\//i.test(evidence)) throw new Error("La evidencia debe ser un enlace http o https");

  var sheet = equipmentSheet_();
  var rows = sheet.getDataRange().getValues();
  var selected = [];
  var requested = Object.create(null);
  ids.forEach(function(id) { requested[id] = true; });
  for (var i = 1; i < rows.length; i++) {
    var id = clean_(rows[i][0], 100);
    if (!requested[id]) continue;
    var status = canonicalEquipmentStatus_(rows[i][5]);
    if (status === "Disposición final") throw new Error("Los equipos en Disposición final deben salir por el lote definitivo");
    selected.push({ rowNumber: i + 1, row: rows[i] });
  }
  if (selected.length !== ids.length) throw new Error("Uno o más equipos seleccionados ya no están activos");

  var lotId = "CAP-REP-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  var now = new Date();
  var output = selected.map(function(item) {
    var row = item.row;
    return [lotId, now, deliveryDate, "Reparación", deliveredBy, receivedBy, evidence,
      "Salida a reparación", clean_(row[0], 100), clean_(row[9], 20), clean_(row[2], 100),
      clean_(row[4], 500), clean_(row[10], 200), session.usuario];
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var lotSheet = capRepairSheet_();
    lotSheet.getRange(lotSheet.getLastRow() + 1, 1, output.length, CONFIG.capRepairHeaders.length).setValues(output);
    selected.forEach(function(item) {
      sheet.getRange(item.rowNumber, 6).setValue("Enviados CAP");
      sheet.getRange(item.rowNumber, 8, 1, 2).setValues([[now, session.usuario]]);
      appendEquipmentHistory_(clean_(item.row[0], 100), "", clean_(item.row[2], 100),
        canonicalEquipmentStatus_(item.row[5]), "Enviados CAP", session.usuario, now, clean_(item.row[4], 500));
    });
  } finally {
    lock.releaseLock();
  }
  return json_({ status: "success", idLote: lotId, equipos: selected.length });
}

function equipmentArchiveSheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(CONFIG.equipmentArchiveSheet);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.equipmentArchiveSheet);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, CONFIG.equipmentArchiveHeaders.length).setValues([CONFIG.equipmentArchiveHeaders]);
    return sheet;
  }
  var current = sheet.getRange(1, 1, 1, CONFIG.equipmentArchiveHeaders.length).getValues()[0];
  CONFIG.equipmentArchiveHeaders.forEach(function(header, index) {
    if (index === 3 && String(current[index] || "").trim() === "Serial") {
      sheet.getRange(1, index + 1).setValue(header);
      sheet.hideColumns(index + 1);
      current[index] = header;
      return;
    }
    if (String(current[index] || "").trim() !== header) {
      throw new Error("La hoja " + CONFIG.equipmentArchiveSheet + " existe con encabezados incompatibles");
    }
  });
  sheet.hideColumns(4);
  return sheet;
}

function sincronizarUbicacionesEquipos_(equipmentSheet) {
  var masterSheets = equipmentMasterSheets_();
  if (!masterSheets.length) return;
  var locations = Object.create(null);
  masterSheets.forEach(function(master) {
    var header = equipmentMasterHeader_(master);
    if (!header || !header.locationColumn) return;
    var masterRowCount = master.getLastRow() - header.row;
    if (masterRowCount < 1) return;
    var columns = master.getLastColumn();
    var values = master.getRange(header.row + 1, 1, masterRowCount, columns).getDisplayValues();
    for (var masterRow = 0; masterRow < masterRowCount; masterRow++) {
      if ((header.modelColumn && isSimRecord_(values[masterRow][header.modelColumn - 1])) ||
          (header.typeColumn && isSimRecord_(values[masterRow][header.typeColumn - 1]))) continue;
      header.imeiColumns.forEach(function(column) {
        var imei = String(values[masterRow][column - 1] || "").replace(/\D/g, "");
        if (imei && !Object.prototype.hasOwnProperty.call(locations, imei)) {
          locations[imei] = clean_(values[masterRow][header.locationColumn - 1], 200);
        }
      });
    }
  });
  var rows = equipmentSheet.getDataRange().getValues();
  var updateStart = -1;
  var updateValues = [];
  var flushUpdates = function() {
    if (updateStart < 0) return;
    equipmentSheet.getRange(updateStart, 11, updateValues.length, 1)
      .setValues(updateValues.map(function(value) { return [value]; }));
    updateStart = -1;
    updateValues = [];
  };
  for (var equipmentRow = 1; equipmentRow < rows.length; equipmentRow++) {
    var equipmentImei = String(rows[equipmentRow][9] || "").replace(/\D/g, "");
    var location = equipmentImei && Object.prototype.hasOwnProperty.call(locations, equipmentImei)
      ? locations[equipmentImei]
      : null;
    if (location === null || clean_(rows[equipmentRow][10], 200) === location) {
      flushUpdates();
      continue;
    }
    if (updateStart < 0) updateStart = equipmentRow + 1;
    updateValues.push(location);
  }
  flushUpdates();
}

function searchEquipmentMaster_(data) {
  var suffix = String(data.imeiConsulta || "").replace(/\D/g, "");
  if (!/^\d{6,15}$/.test(suffix)) throw new Error("Escribe al menos 6 dígitos del IMEI; puedes ingresar hasta los 15");

  var matches = [];
  var seenImeis = Object.create(null);
  var localMaster = mainSpreadsheet_().getSheetByName(CONFIG.equipmentMasterSheet);
  searchEquipmentMasterSheets_(localMaster ? [localMaster] : [], suffix, matches, seenImeis);
  if (!matches.length) searchEquipmentMasterSheets_(equipmentMasterSheets_().filter(function(sheet) {
    return sheet !== localMaster;
  }), suffix, matches, seenImeis);
  return json_({ status: "success", data: matches.slice(0, 20), total: matches.length });
}

function searchEquipmentMasterSheets_(sheets, suffix, matches, seenImeis) {
  sheets.forEach(function(sheet) {
    var header = equipmentMasterHeader_(sheet);
    if (!header) return;
    var rowCount = sheet.getLastRow() - header.row;
    if (rowCount < 1) return;
    var imeiColumns = header.imeiColumns.map(function(column) {
      return sheet.getRange(header.row + 1, column, rowCount, 1).getDisplayValues();
    });
    var typeValues = header.typeColumn
      ? sheet.getRange(header.row + 1, header.typeColumn, rowCount, 1).getDisplayValues()
      : null;
    var modelValues = header.modelColumn
      ? sheet.getRange(header.row + 1, header.modelColumn, rowCount, 1).getDisplayValues()
      : null;
    var locationValues = header.locationColumn
      ? sheet.getRange(header.row + 1, header.locationColumn, rowCount, 1).getDisplayValues()
      : null;

    for (var row = 0; row < rowCount; row++) {
      if ((typeValues && isSimRecord_(typeValues[row][0])) ||
          (modelValues && isSimRecord_(modelValues[row][0]))) continue;
      var fullImei = "";
      for (var column = 0; column < imeiColumns.length; column++) {
        var candidate = String(imeiColumns[column][row][0] || "").replace(/\D/g, "");
        if (candidate.endsWith(suffix)) {
          fullImei = candidate;
          break;
        }
      }
      if (!fullImei || seenImeis[fullImei]) continue;
      seenImeis[fullImei] = true;
      matches.push({
        modelo: modelValues ? clean_(modelValues[row][0], 100) : "",
        imei: fullImei,
        ubicacionSam: locationValues ? clean_(locationValues[row][0], 200) : ""
      });
    }
  });
}

function equipmentMasterSheets_() {
  var excludedSheets = [
    CONFIG.equipmentSheet,
    CONFIG.equipmentHistorySheet,
    CONFIG.equipmentArchiveSheet
  ];
  var appSpreadsheet = mainSpreadsheet_();
  var sheets = [];
  var workbookSheets = appSpreadsheet.getSheets().filter(function(sheet) {
    return excludedSheets.indexOf(sheet.getName()) < 0 && Boolean(equipmentMasterHeader_(sheet));
  });
  workbookSheets.sort(function(first, second) {
    if (first.getName() === CONFIG.equipmentMasterSheet) return -1;
    if (second.getName() === CONFIG.equipmentMasterSheet) return 1;
    return 0;
  });
  sheets = sheets.concat(workbookSheets);
  return sheets;
}

function equipmentMasterHeader_(sheet) {
  var headerRowLimit = Math.min(sheet.getLastRow(), 20);
  var columnCount = sheet.getLastColumn();
  if (headerRowLimit < 1 || columnCount < 1) return null;
  var rows = sheet.getRange(1, 1, headerRowLimit, columnCount).getDisplayValues();
  for (var row = 0; row < rows.length; row++) {
    var imeiColumns = [];
    var typeColumn = 0;
    var modelColumn = 0;
    var locationColumn = 0;
    rows[row].forEach(function(value, index) {
      var name = normalizeEquipmentHeader_(value);
      var tokens = name.split(" ");
      if (tokens.indexOf("imei") >= 0 || /^imei\d+$/.test(name)) imeiColumns.push(index + 1);
      if (!typeColumn && /^(tipo|categoria|clase|elemento|producto|clasificacion|estado)( |$)/.test(name)) typeColumn = index + 1;
      if (!modelColumn && /^(modelo|model|marca|referencia|equipo)( |$)/.test(name)) modelColumn = index + 1;
      if (!locationColumn && /^(ubicacion|localizacion|location)( |$)/.test(name)) locationColumn = index + 1;
    });
    if (imeiColumns.length) {
      return {
        row: row + 1,
        imeiColumns: imeiColumns,
        typeColumn: typeColumn,
        modelColumn: modelColumn,
        locationColumn: locationColumn
      };
    }
  }
  return null;
}

function normalizeEquipmentHeader_(value) {
  return String(value || "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function isSimRecord_(value) {
  return normalizeEquipmentHeader_(value).split(" ").some(function(token) {
    return token === "sim" || token === "simcard" || token === "chip";
  });
}

function equipmentDateDisplay_(value) {
  var date = value;
  if (!(date instanceof Date)) {
    var dateText = clean_(value, 20);
    var dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
    date = dateParts
      ? new Date(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3]))
      : new Date(value);
  }
  if (isNaN(date.getTime())) return clean_(value, 20);
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "dd/MM/yyyy");
}

function registerEquipment_(data, session) {
  var date = clean_(data.fechaRecepcion, 10);
  var model = clean_(data.modelo, 100);
  var imei = String(data.imei || "").replace(/\D/g, "");
  var location = clean_(data.ubicacionSam, 200);
  var condition = clean_(data.danoReparacion, 500).toUpperCase();
  var status = canonicalEquipmentStatus_(data.estado) || "Disponible";
  if (status === "Disponible") condition = "BUEN ESTADO";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date + "T00:00:00").getTime())) {
    throw new Error("La fecha de recepción no es válida");
  }
  validateEquipmentRegistration_(model, imei, condition, status);

  var sheet = equipmentSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][9] || "").replace(/\D/g, "") === imei) {
        throw new Error("Ya existe un equipo registrado con ese IMEI");
      }
    }
    var id = Utilities.getUuid();
    var now = new Date();
    var row = [id, date, model, "", condition, status, session.usuario, now, session.usuario, imei, location];
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, CONFIG.equipmentHeaders.length).setValues([row]);
    appendEquipmentHistory_(id, "", model, "", status, session.usuario, now,
      status === "Dañado" ? condition : "");
    archivarEquiposNoActivos_();
    return json_({ status: "success", data: equipmentRecord_(row) });
  } finally {
    lock.releaseLock();
  }
}

function registerEquipmentBatch_(data, session) {
  var items = Array.isArray(data.items) ? data.items : [];
  if (!items.length || items.length > 500) throw new Error("El lote debe contener entre 1 y 500 celulares");
  var prepared = items.map(function(item) {
    var date = clean_(item.fechaRecepcion, 10);
    var model = clean_(item.modelo, 100);
    var imei = String(item.imei || "").replace(/\D/g, "");
    var location = clean_(item.ubicacionSam, 200);
    var condition = clean_(item.danoReparacion, 500).toUpperCase();
    var status = canonicalEquipmentStatus_(item.estado) || "Disponible";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date + "T00:00:00").getTime())) {
      throw new Error("Hay una fecha de recepción no válida en el lote");
    }
    validateEquipmentRegistration_(model, imei, condition, status);
    return {
      date: date,
      model: model,
      imei: imei,
      location: location,
      condition: status === "Disponible" ? "BUEN ESTADO" : condition,
      status: status
    };
  });

  var requestedImeis = Object.create(null);
  prepared.forEach(function(item) {
    if (requestedImeis[item.imei]) throw new Error("El lote contiene el IMEI repetido " + item.imei);
    requestedImeis[item.imei] = true;
  });

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = equipmentSheet_();
    var existingRows = sheet.getDataRange().getValues();
    var existingImeis = Object.create(null);
    for (var i = 1; i < existingRows.length; i++) {
      var existingImei = String(existingRows[i][9] || "").replace(/\D/g, "");
      if (existingImei) existingImeis[existingImei] = true;
    }

    prepared.forEach(function(item) {
      if (existingImeis[item.imei]) throw new Error("Ya existe un equipo registrado con el IMEI " + item.imei);
    });

    var now = new Date();
    var records = prepared.map(function(item) {
      return [Utilities.getUuid(), item.date, item.model, "", item.condition, item.status,
        session.usuario, now, session.usuario, item.imei, item.location];
    });
    var history = equipmentHistorySheet_();
    sheet.getRange(sheet.getLastRow() + 1, 1, records.length, CONFIG.equipmentHeaders.length).setValues(records);
    history.getRange(history.getLastRow() + 1, 1, records.length, CONFIG.equipmentHistoryHeaders.length)
      .setValues(records.map(function(record) {
        return [
          Utilities.getUuid(), now, record[0], "", record[2], "", record[5], session.usuario,
          record[5] === "Dañado" ? record[4] : ""
        ];
      }));
    archivarEquiposNoActivos_();
    return json_({ status: "success", count: records.length, ids: records.map(function(record) { return record[0]; }) });
  } finally {
    lock.releaseLock();
  }
}

function validateEquipmentRegistration_(model, imei, condition, status) {
  if (!model || !/^\d{15}$/.test(imei) || !condition) {
    throw new Error("Completa modelo, IMEI completo y daño o reparación");
  }
  if (CONFIG.equipmentRegistrationStatuses.indexOf(status) < 0) {
    throw new Error("Al registrar un equipo solo se permite Disponible, Dañado o Disposición final");
  }
  if (status !== "Disponible" && condition === "BUEN ESTADO") {
    throw new Error("Dañado o Disposición final no puede tener BUEN ESTADO");
  }
}

function updateEquipmentStatus_(data, session) {
  var id = clean_(data.id, 100);
  var status = clean_(data.estado, 100);
  if (!id || CONFIG.equipmentStatuses.indexOf(status) < 0) throw new Error("Equipo o estado no válido");
  var danoReparacion = clean_(data.danoReparacion, 500);
  if (status === "Dañado" && (!danoReparacion || danoReparacion.toUpperCase() === "BUEN ESTADO")) {
    throw new Error("Indica el daño o la reparación del equipo");
  }
  var sheet = equipmentSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (clean_(rows[i][0], 100) !== id) continue;
      var previousStatus = canonicalEquipmentStatus_(rows[i][5]);
      var conditionChanged = status === "Disponible" &&
        clean_(rows[i][4], 500).toUpperCase() !== "BUEN ESTADO" ||
        status === "Dañado" && clean_(rows[i][4], 500) !== danoReparacion;
      if (previousStatus !== status || conditionChanged) {
        var now = new Date();
        sheet.getRange(i + 1, 6).setValue(status);
        if (status === "Disponible") sheet.getRange(i + 1, 5).setValue("BUEN ESTADO");
        if (status === "Dañado") sheet.getRange(i + 1, 5).setValue(danoReparacion);
        sheet.getRange(i + 1, 8, 1, 2).setValues([[now, session.usuario]]);
        if (previousStatus !== status || status === "Dañado" && conditionChanged) {
          appendEquipmentHistory_(id, "", clean_(rows[i][2], 100),
            previousStatus, status, session.usuario, now,
            status === "Dañado" ? danoReparacion :
              status === "Enviados CAP" ? clean_(rows[i][4], 500) : "");
        }
      }
      archivarEquiposNoActivos_();
      return json_({ status: "success" });
    }
    throw new Error("No se encontró el equipo");
  } finally {
    lock.releaseLock();
  }
}

function updateEquipmentStatuses_(data, session) {
  var ids = Array.isArray(data.ids) ? data.ids.map(function(id) { return clean_(id, 100); }).filter(Boolean) : [];
  var status = canonicalEquipmentStatus_(data.estado);
  var danoReparacion = clean_(data.danoReparacion, 500);
  if (!ids.length || ids.length > 500 || CONFIG.equipmentStatuses.indexOf(status) < 0) {
    throw new Error("Selecciona entre 1 y 500 celulares y un estado válido");
  }
  if (status === "Dañado" && (!danoReparacion || danoReparacion.toUpperCase() === "BUEN ESTADO")) {
    throw new Error("Indica el daño o la reparación de los equipos");
  }
  var uniqueIds = Object.create(null);
  ids = ids.filter(function(id) {
    if (uniqueIds[id]) return false;
    uniqueIds[id] = true;
    return true;
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = equipmentSheet_();
    var rows = sheet.getDataRange().getValues();
    var rowById = Object.create(null);
    for (var i = 1; i < rows.length; i++) {
      var rowId = clean_(rows[i][0], 100);
      if (uniqueIds[rowId]) rowById[rowId] = { rowNumber: i + 1, values: rows[i] };
    }
    ids.forEach(function(id) {
      if (!rowById[id]) throw new Error("No se encontró el celular " + id);
    });
    var now = new Date();
    var updatedCount = 0;
    var changed = ids.map(function(id) {
      var match = rowById[id];
      var oldStatus = canonicalEquipmentStatus_(match.values[5]);
      var conditionChanged = status === "Disponible" &&
        clean_(match.values[4], 500).toUpperCase() !== "BUEN ESTADO" ||
        status === "Dañado" && clean_(match.values[4], 500) !== danoReparacion;
      if (oldStatus === status && !conditionChanged) return null;
      updatedCount++;
      sheet.getRange(match.rowNumber, 6).setValue(status);
      if (status === "Disponible") sheet.getRange(match.rowNumber, 5).setValue("BUEN ESTADO");
      if (status === "Dañado") sheet.getRange(match.rowNumber, 5).setValue(danoReparacion);
      sheet.getRange(match.rowNumber, 8, 1, 2).setValues([[now, session.usuario]]);
      if (oldStatus === status && !(status === "Dañado" && conditionChanged)) return null;
      return [
        Utilities.getUuid(), now, id, "", clean_(match.values[2], 100), oldStatus, status, session.usuario,
        status === "Dañado" ? danoReparacion :
          status === "Enviados CAP" ? clean_(match.values[4], 500) : ""
      ];
    }).filter(Boolean);
    if (changed.length) {
      var history = equipmentHistorySheet_();
      history.getRange(history.getLastRow() + 1, 1, changed.length, CONFIG.equipmentHistoryHeaders.length).setValues(changed);
    }
    archivarEquiposNoActivos_();
    return json_({ status: "success", requested: ids.length, updated: updatedCount, estado: status });
  } finally {
    lock.releaseLock();
  }
}

function equipmentRecord_(row) {
  return {
    id: clean_(row[0], 100), fechaRecepcion: clean_(row[1], 20), modelo: clean_(row[2], 100),
    serial: clean_(row[3], 100), danoReparacion: clean_(row[4], 500), estado: clean_(row[5], 100), imei: clean_(row[9], 20),
    ubicacionSam: clean_(row[10], 200),
    registradoPor: clean_(row[6], 100), actualizado: row[7] || "", actualizadoPor: clean_(row[8], 100)
  };
}

function equipmentSheet_() {
  var sheet = ensureEquipmentSheet_(CONFIG.equipmentSheet, CONFIG.equipmentHeaders, 6);
  sheet.hideColumns(4);
  normalizeEquipmentStatuses_(sheet);
  return sheet;
}

function inicializarHojasEquipos() {
  equipmentSheet_();
  equipmentHistorySheet_();
  equipmentArchiveSheet_();
  configurarArchivadoAutomaticoCelulares();
  return "Hojas de inventario e historial de celulares inicializadas; archivado diario configurado";
}

function equipmentHistorySheet_() {
  var sheet = ensureEquipmentSheet_(CONFIG.equipmentHistorySheet, CONFIG.equipmentHistoryHeaders, 0);
  sheet.hideColumns(4);
  normalizeEquipmentHistory_(sheet);
  return sheet;
}

function ensureEquipmentSheet_(name, headers, statusColumn) {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    var current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    for (var i = 0; i < headers.length; i++) {
      if (String(current[i] || "").trim() !== headers[i]) {
        if ((name === CONFIG.equipmentSheet || name === CONFIG.equipmentHistorySheet) &&
            i === 3 && String(current[i] || "").trim() === "Serial") {
          sheet.getRange(1, i + 1).setValue(headers[i]);
          sheet.hideColumns(i + 1);
          continue;
        }
        if ((name === CONFIG.equipmentSheet && i >= 9 ||
            name === CONFIG.equipmentHistorySheet && i === headers.length - 1) &&
            !String(current[i] || "").trim()) {
          sheet.getRange(1, i + 1).setValue(headers[i]);
          continue;
        }
        throw new Error("La hoja " + name + " existe con encabezados incompatibles");
      }
    }
  }
  if (statusColumn) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.equipmentStatuses, true)
      .setAllowInvalid(false).build();
    sheet.getRange(2, statusColumn, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(rule);
  }
  return sheet;
}

function canonicalEquipmentStatus_(status) {
  var value = clean_(status, 100);
  if (value === "Bodega Comunicaciones") return "Disponible";
  if (value === "Comunicaciones dañado") return "Dañado";
  if (value === "Enviado CAP" || value === "Enviado a CAPMOVIL (reparación)" || value === "Enviado a CAPMOVIL") return "Enviados CAP";
  return value;
}

function isFinalDispositionText_(value) {
  return String(value || "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").trim().indexOf("disposicion final") === 0;
}

function isEquipmentFinalDisposition_(row) {
  return isFinalDispositionText_(row[5]) || isFinalDispositionText_(row[4]);
}

function normalizeEquipmentStatuses_(sheet) {
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var status = canonicalEquipmentStatus_(rows[i][5]);
    if (status && status !== clean_(rows[i][5], 100)) sheet.getRange(i + 1, 6).setValue(status);
  }
}

function normalizeEquipmentHistory_(sheet) {
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var previous = canonicalEquipmentStatus_(rows[i][5]);
    var next = canonicalEquipmentStatus_(rows[i][6]);
    if (previous !== clean_(rows[i][5], 100)) sheet.getRange(i + 1, 6).setValue(previous);
    if (next !== clean_(rows[i][6], 100)) sheet.getRange(i + 1, 7).setValue(next);
  }
}

function appendEquipmentHistory_(id, serial, model, previousStatus, nextStatus, user, date, reason) {
  var sheet = equipmentHistorySheet_();
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, CONFIG.equipmentHistoryHeaders.length).setValues([[
    Utilities.getUuid(), date, id, serial, model, previousStatus, nextStatus, user, clean_(reason, 500)
  ]]);
}

function setMinimumNumberValidation_(sheet, column, minimum) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireNumberGreaterThanOrEqualTo(minimum)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, column, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(rule);
}

function requestSheet_() {
  var spreadsheet = mainSpreadsheet_();
  var sheet = sheetWithLegacyName_(CONFIG.requestsSheet, CONFIG.legacyRequestsSheet);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.requestsSheet);
  var currentColumns = sheet.getMaxColumns();
  if (currentColumns < CONFIG.requestHeaders.length) {
    sheet.insertColumnsAfter(currentColumns, CONFIG.requestHeaders.length - currentColumns);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CONFIG.requestHeaders.length).setValues([CONFIG.requestHeaders]);
    setMinimumNumberValidation_(sheet, 9, 1);
    return sheet;
  }
  var headers = sheet.getRange(1, 1, 1, CONFIG.requestHeaders.length).getValues()[0];
  for (var i = 0; i < CONFIG.requestHeaders.length; i++) {
    if (String(headers[i] || "").trim() !== CONFIG.requestHeaders[i]) {
      if (i >= 20 && !String(headers[i] || "").trim()) {
        sheet.getRange(1, i + 1).setValue(CONFIG.requestHeaders[i]);
        continue;
      }
      throw new Error("La hoja " + CONFIG.requestsSheet + " existe con encabezados incompatibles");
    }
  }
  setMinimumNumberValidation_(sheet, 9, 1);
  return sheet;
}

function requestPendingRows_(requestRows) {
  return requestRows.flatMap(function(requestRow) {
    var pending = Number(requestRow.values[8]) - requestDeliveredQuantity_(requestRow.values);
    if (!Number.isInteger(pending) || pending <= 0) return [];
    var values = requestRow.values.slice();
    values[8] = pending;
    values[26] = 0;
    return [{ row: requestRow.row, values: values }];
  });
}

function requestAvailabilityByLine_(requestRows) {
  var pendingRows = requestPendingRows_(requestRows);
  var inventoryRows = inventorySheet_().getDataRange().getValues();
  var ledger = calculateStockLedger_(inventoryRows, movementSheet_().getDataRange().getValues());
  var availableByArticle = Object.create(null);
  pendingRows.forEach(function(requestRow) {
    var id = clean_(requestRow.values[6], 100);
    if (!Object.prototype.hasOwnProperty.call(ledger.balances, id)) throw new Error("Articulo no existe: " + id);
    if (ledger.unknownMovements[id]) {
      throw new Error("No se puede revisar la disponibilidad de '" + id + "': audita el inventario primero");
    }
    if (!Object.prototype.hasOwnProperty.call(availableByArticle, id)) {
      availableByArticle[id] = Math.max(0, number_(ledger.balances[id]));
    }
  });
  return requestRows.map(function(requestRow) {
    var row = requestRow.values;
    var pending = Math.max(0, Number(row[8]) - requestDeliveredQuantity_(row));
    var id = clean_(row[6], 100);
    var available = Math.min(pending, availableByArticle[id] || 0);
    availableByArticle[id] = Math.max(0, (availableByArticle[id] || 0) - available);
    return available;
  });
}

function requestSupplierRows_(requestRows) {
  return requestRows.flatMap(function(requestRow) {
    var row = requestRow.values;
    var pending = requestSupplierPendingQuantity_(row);
    if (!Number.isInteger(pending) || pending < 0 || pending > Number(row[8])) {
      throw new Error("La solicitud contiene cantidades de proveedor invalidas");
    }
    if (pending === 0) return [];
    var values = row.slice();
    values[8] = pending;
    values[26] = 0;
    return [{ row: requestRow.row, values: values }];
  });
}

function requestSupplierQuantity_(row) {
  if (row[27] === "" || row[27] == null) {
    return row[11] ? Math.max(0, number_(row[8]) - requestDeliveredQuantity_(row)) : 0;
  }
  return number_(row[27]);
}

function requestSupplierReceivedQuantity_(row) {
  if (row[28] !== "" && row[28] != null) return number_(row[28]);
  var status = clean_(row[9], 40);
  return row[12] || row[14] || ["Recibida", "Entregada", "Cerrada"].indexOf(status) >= 0
    ? requestSupplierQuantity_(row)
    : 0;
}

function requestSupplierPendingQuantity_(row) {
  return Math.max(0,
    requestSupplierQuantity_(row) -
    requestSupplierReceivedQuantity_(row) -
    number_(row[29]));
}

function buildReceiptMovements_(requestRows, session, provider, transactionId, now) {
  var supplierRows = requestSupplierRows_(requestRows);
  var totals = requestTotals_(supplierRows);
  return Object.keys(totals).map(function(id) {
    return [transactionId, now, id, "Entrada", totals[id], session.usuario, "", provider,
      clean_(requestRows[0].values[4], 100) || "Bogota", "Confirmado", "",
      "Recepcion de solicitud " + clean_(requestRows[0].values[0], 100), "", "Comunicaciones"];
  });
}

function buildDeliveryMovements_(requestRows, session, transactionId, now) {
  return requestPendingRows_(requestRows).map(function(requestRow) {
    var row = requestRow.values;
    return [transactionId, now, clean_(row[6], 100), "Salida", number_(row[8]), session.usuario,
      clean_(row[5], 150), clean_(row[3], 150), clean_(row[4], 100), "Confirmado", "",
      "Entrega de solicitud " + clean_(row[0], 100), "", ""];
  });
}

function requestTotals_(requestRows) {
  var totals = Object.create(null);
  requestRows.forEach(function(requestRow) {
    var row = requestRow.values;
    var id = clean_(row[6], 100);
    totals[id] = (totals[id] || 0) + number_(row[8]);
  });
  return totals;
}

function validateRequestStock_(requestRows) {
  var pendingRows = requestPendingRows_(requestRows);
  if (!hasRequestStockAvailability_(pendingRows)) {
    var totals = requestTotals_(pendingRows);
    var inventory = inventorySheet_();
    var inventoryRows = inventory.getDataRange().getValues();
    var ledger = calculateStockLedger_(inventoryRows, movementSheet_().getDataRange().getValues());
    var stockChanges = Object.create(null);
    Object.keys(totals).forEach(function(id) { stockChanges[id] = -totals[id]; });
    validateStockChanges_(stockChanges, ledger, "entregar solicitud");
  }
}

function hasRequestStockAvailability_(requestRows) {
  var pendingRows = requestPendingRows_(requestRows);
  var inventory = inventorySheet_();
  var inventoryRows = inventory.getDataRange().getValues();
  var ledger = calculateStockLedger_(inventoryRows, movementSheet_().getDataRange().getValues());
  var totals = requestTotals_(pendingRows);
  var available = true;
  Object.keys(totals).forEach(function(id) {
    if (!Object.prototype.hasOwnProperty.call(ledger.balances, id)) throw new Error("Articulo no existe: " + id);
    if (ledger.unknownMovements[id]) {
      throw new Error("No se puede revisar la disponibilidad de '" + id + "': audita el inventario primero");
    }
    if (number_(ledger.balances[id]) < totals[id]) available = false;
  });
  return available;
}

function ensureRequestTransaction_(movements, transactionId, movementRows) {
  ensureMovementHeaders_(movements);
  var values = movements.getDataRange().getValues();
  var existing = 0;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === transactionId) existing++;
  }
  if (existing && existing !== movementRows.length) {
    throw new Error("La transaccion de solicitud esta incompleta; requiere revision administrativa");
  }
  if (!existing) {
    movements.getRange(movements.getLastRow() + 1, 1, movementRows.length, movementRows[0].length).setValues(movementRows);
  }
}

function inventorySheet_() {
  return sheetWithLegacyName_(CONFIG.inventorySheet, CONFIG.legacyInventorySheet);
}

function migrarNombresHojasAccesorios() {
  inventorySheet_();
  requestSheet_();
  return "Hojas renombradas a Inventario accesorios y Solicitudes accesorios";
}

function sheetWithLegacyName_(name, legacyName) {
  var spreadsheet = mainSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(name);
  var legacySheet = spreadsheet.getSheetByName(legacyName);
  if (sheet && legacySheet) {
    throw new Error("Existen ambas hojas '" + name + "' y '" + legacyName + "'; revisa cuál conservar antes de migrar");
  }
  if (sheet) return sheet;
  if (legacySheet) return legacySheet.setName(name);
  return null;
}

function movementSheet_() {
  return mainSpreadsheet_().getSheetByName(CONFIG.movementsSheet);
}

function mainSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty(CONFIG.mainSheetIdProperty);
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function parse_(event) {
  return JSON.parse(String(event && event.postData && event.postData.contents || "{}"));
}

function json_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function sheetText_(value, max) {
  var text = clean_(value, max);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function number_(value) {
  var number = Number(value);
  return isFinite(number) ? number : 0;
}

function sessionKey_(token) {
  return "g4s_session_" + sha256_(token);
}

function userSessionVersion_(userName) {
  var key = "g4s_session_version_" + sha256_(String(userName || "").trim().toLowerCase());
  return PropertiesService.getScriptProperties().getProperty(key) || "0";
}

function revokeUserSessions_(userName) {
  var key = "g4s_session_version_" + sha256_(String(userName || "").trim().toLowerCase());
  var properties = PropertiesService.getScriptProperties();
  var version = Number(properties.getProperty(key) || "0");
  if (!isFinite(version) || version < 0) throw new Error("Version de sesion invalida");
  properties.setProperty(key, String(version + 1));
}

function sha256_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(function(byte) { return ("0" + (byte < 0 ? byte + 256 : byte).toString(16)).slice(-2); })
    .join("");
}

function isPasswordHash_(value) {
  return /^v1\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(String(value || ""));
}

function hashPassword_(password) {
  var salt = Utilities.getUuid().replace(/-/g, "");
  return "v1$" + salt + "$" + passwordDigest_(password, salt);
}

function passwordDigest_(password, salt) {
  var digest = sha256_(salt + "|" + password);
  for (var i = 1; i < CONFIG.passwordIterations; i++) {
    digest = sha256_(salt + "|" + digest + "|" + password);
  }
  return digest;
}

function verifyPassword_(password, stored) {
  if (!isPasswordHash_(stored)) return false;
  var parts = stored.split("$");
  var actual = passwordDigest_(password, parts[1]);
  var expected = parts[2].toLowerCase();
  if (actual.length !== expected.length) return false;
  var difference = 0;
  for (var i = 0; i < actual.length; i++) {
    difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return difference === 0;
}

function recordFailedLogin_(users, rowNumber, row) {
  var attempts = Number(row[CONFIG.userFailedAttemptsColumn - 1]) || 0;
  attempts += 1;
  var lockUntil = "";
  if (attempts >= CONFIG.maxLoginAttempts) {
    lockUntil = new Date(Date.now() + CONFIG.lockoutSeconds * 1000);
    attempts = 0;
  }
  users.getRange(rowNumber, CONFIG.userFailedAttemptsColumn, 1, 2).setValues([[attempts, lockUntil]]);
}

function ensureUserSecurityColumns_(users) {
  var headers = users.getRange(1, CONFIG.userFailedAttemptsColumn, 1, 3).getValues()[0];
  var expected = ["Intentos_Fallidos", "Bloqueado_Hasta", "Ultimo_Acceso"];
  var changed = false;
  for (var i = 0; i < expected.length; i++) {
    if (String(headers[i] || "").trim() !== expected[i]) {
      headers[i] = expected[i];
      changed = true;
    }
  }
  if (changed) users.getRange(1, CONFIG.userFailedAttemptsColumn, 1, 3).setValues([headers]);
}
