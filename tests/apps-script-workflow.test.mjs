import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const code = await readFile(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');

class Range {
  constructor(sheet, row, column, rowCount = 1, columnCount = 1) {
    Object.assign(this, { sheet, row, column, rowCount, columnCount });
  }

  getValues() {
    return Array.from({ length: this.rowCount }, (_, rowOffset) =>
      Array.from({ length: this.columnCount }, (_, columnOffset) =>
        this.sheet.getCell(this.row + rowOffset, this.column + columnOffset)));
  }

  getDisplayValues() {
    return this.getValues().map(row => row.map(value => String(value ?? '')));
  }

  getValue() {
    return this.sheet.getCell(this.row, this.column);
  }

  setValues(values) {
    values.forEach((row, rowOffset) => row.forEach((value, columnOffset) =>
      this.sheet.setCell(this.row + rowOffset, this.column + columnOffset, value)));
    return this;
  }

  setValue(value) {
    this.sheet.setCell(this.row, this.column, value);
    return this;
  }

  clearContent() {
    for (let rowOffset = 0; rowOffset < this.rowCount; rowOffset++) {
      for (let columnOffset = 0; columnOffset < this.columnCount; columnOffset++) {
        this.sheet.setCell(this.row + rowOffset, this.column + columnOffset, '');
      }
    }
    return this;
  }

  setFormulas(formulas) {
    this.sheet.lastFormulas = formulas;
    return this;
  }
  setDataValidation(rule) {
    this.sheet.validations.push({ row: this.row, column: this.column, rowCount: this.rowCount, columnCount: this.columnCount, rule });
    return this;
  }
}

class Sheet {
  constructor(name, rows = []) {
    this.name = name;
    this.rows = rows;
    this.validations = [];
    this.hiddenColumns = new Set();
    this.maxRows = 100;
    this.maxColumns = 26;
  }

  getLastRow() {
    for (let index = this.rows.length - 1; index >= 0; index--) {
      if (this.rows[index].some(value => value !== '' && value != null)) return index + 1;
    }
    return 0;
  }

  getLastColumn() {
    return Math.max(0, ...this.rows.map(row => row.length));
  }

  getMaxRows() { return this.maxRows; }
  getMaxColumns() { return this.maxColumns; }
  getName() { return this.name; }
  setFrozenRows(count) { this.frozenRows = count; return this; }

  insertRowsAfter(_row, count) { this.maxRows += count; return this; }
  insertColumnsAfter(_column, count) { this.maxColumns += count; return this; }

  clearContents() {
    this.rows = [];
    return this;
  }

  getDataRange() {
    const lastRow = Math.max(this.getLastRow(), 1);
    const lastColumn = Math.max(1, ...this.rows.map(row => row.length));
    return new Range(this, 1, 1, lastRow, lastColumn);
  }

  getRange(row, column, rowCount = 1, columnCount = 1) {
    return new Range(this, row, column, rowCount, columnCount);
  }

  deleteRow(row) {
    this.rows.splice(row - 1, 1);
    return this;
  }

  setName(name) {
    this.spreadsheet.sheets.delete(this.name);
    this.name = name;
    this.spreadsheet.sheets.set(name, this);
    return this;
  }

  copyTo(spreadsheet) {
    const copy = new Sheet(`Copy of ${this.name}`, this.rows.map(row => [...row]));
    return spreadsheet.addSheet(copy);
  }

  hideColumns(column, count = 1) {
    for (let index = column; index < column + count; index++) this.hiddenColumns.add(index);
    return this;
  }

  getCell(row, column) {
    const override = this.formulaOverrides && this.formulaOverrides[`${row}:${column}`];
    if (override != null) return override;
    const raw = this.rows[row - 1]?.[column - 1] ?? '';
    if (this.name !== 'Inventario accesorios' || row === 1 || column < 5 || column > 7) return raw;
    const sku = this.rows[row - 1][0];
    const movements = this.spreadsheet.getSheetByName('Registro de Movimientos').rows.slice(1);
    const incoming = movements.filter(item => item[2] === sku && ['Entrada', 'Ajuste positivo'].includes(item[3]) && ['Confirmado', 'Reversado'].includes(item[9] || 'Confirmado'))
      .reduce((sum, item) => sum + Number(item[4] || 0), 0);
    const outgoing = movements.filter(item => item[2] === sku && ['Salida', 'Devolucion', 'Ajuste negativo', 'Baja por daño'].includes(item[3]) && ['Confirmado', 'Reversado'].includes(item[9] || 'Confirmado'))
      .reduce((sum, item) => sum + Number(item[4] || 0), 0);
    return column === 5 ? incoming : column === 6 ? outgoing : Number(this.rows[row - 1][3] || 0) + incoming - outgoing;
  }

  setCell(row, column, value) {
    while (this.rows.length < row) this.rows.push([]);
    while (this.rows[row - 1].length < column) this.rows[row - 1].push('');
    this.rows[row - 1][column - 1] = value;
  }
}

class Spreadsheet {
  constructor(id = 'mock-spreadsheet') {
    this.id = id;
    this.sheets = new Map();
    const inventory = new Sheet('Inventario accesorios', [
      ['ID', 'Categoria', 'Descripcion', 'Stock inicial', 'Entradas', 'Salidas', 'Stock_Actual', 'Minimo', 'Foto', 'Activo', 'Costo_Unitario_COP'],
      ['CARG-USB', 'Cargador', 'Cargador USB', 0, 0, 0, 0, 5, '', true, 25000]
    ]);
    const movements = new Sheet('Registro de Movimientos', [[
      'ID_Transaccion', 'Fecha_Hora', 'ID_Articulo', 'Tipo_Movimiento', 'Cantidad', 'Registrado_Por',
      'Entregado_A_Usuario', 'Cliente_Proveedor', 'Regional', 'Estado', 'ID_Transaccion_Relacionada',
      'Motivo', 'Regional_Origen', 'Regional_Destino'
    ]]);
    this.addSheet(inventory);
    this.addSheet(movements);
  }

  addSheet(sheet) {
    sheet.spreadsheet = this;
    this.sheets.set(sheet.name, sheet);
    return sheet;
  }

  getSheetByName(name) { return this.sheets.get(name) || null; }
  getSheets() { return [...this.sheets.values()]; }
  getId() { return this.id; }
  insertSheet(name) { return this.addSheet(new Sheet(name)); }
  deleteSheet(sheet) { this.sheets.delete(sheet.name); }
}

function createRuntime() {
  const spreadsheet = new Spreadsheet('internal-spreadsheet');
  const sessionEntries = new Map();
  const cacheWrites = [];
  const scheduledTriggers = [];
  let uuid = 0;
  const properties = {
    MAIN_SHEET: '',
    ADMIN_USERS: 'legacy-admin',
    CATALOG_EDITOR_USERS: 'catalog-editor',
    GEMINI_API_KEY: 'test-key',
    GEMINI_MODEL: 'gemini-3.8-flash',
    INVENTORY_EMAIL_ACCOUNT: 'sol.comunicaciones.g4s@gmail.com'
  };
  const context = {
    console,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => spreadsheet,
      openById: () => spreadsheet,
      flush() {},
      newDataValidation: () => {
        const rule = {};
        return {
          requireValueInList(values) { rule.values = values; return this; },
          requireNumberGreaterThanOrEqualTo(value) { rule.minimum = value; return this; },
          setAllowInvalid(value) { rule.allowInvalid = value; return this; },
          build() { return rule; }
        };
      }
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => properties[key] || '',
        setProperty: (key, value) => { properties[key] = value; },
        deleteProperty: key => { delete properties[key]; }
      })
    },
    CacheService: {
      getScriptCache: () => ({
        get: key => sessionEntries.get(key) || null,
        put(key, value, ttl) {
          sessionEntries.set(key, value);
          cacheWrites.push({ key, value, ttl });
        },
        remove: key => sessionEntries.delete(key)
      })
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ScriptApp: {
      getProjectTriggers: () => scheduledTriggers,
      newTrigger(handler) {
        return {
          timeBased() { return this; },
          everyDays() { return this; },
          atHour() { return this; },
          create() {
            const trigger = { getHandlerFunction: () => handler };
            scheduledTriggers.push(trigger);
            return trigger;
          }
        };
      }
    },
    Utilities: {
      getUuid: () => `00000000-0000-4000-8000-${String(++uuid).padStart(12, '0')}`,
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest: (_algorithm, value) => {
        let hash = 2166136261;
        Array.from(value).forEach(character => { hash = Math.imul(hash ^ character.charCodeAt(0), 16777619); });
        return Array.from({ length: 32 }, (_, index) => {
          hash = Math.imul(hash ^ index, 16777619);
          return hash >>> 24 & 255;
        });
      },
      base64EncodeWebSafe: bytes => bytes.join(''),
      sleep() {},
      formatDate: (date, _timezone, pattern) => pattern === 'dd/MM/yyyy'
        ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
        : pattern === 'yyyy-MM-dd'
          ? date.toISOString().slice(0, 10)
          : date.toISOString().slice(0, 7)
    },
    Session: {
      getScriptTimeZone: () => 'UTC',
      getEffectiveUser: () => ({ getEmail: () => 'sol.comunicaciones.g4s@gmail.com' })
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(content) {
        return { content, getContent() { return content; }, setMimeType() { return this; } };
      }
    }
  };
  runInNewContext(code, context, { filename: 'Code.gs' });
  return { context, spreadsheet, sessionEntries, cacheWrites, scheduledTriggers };
}

function mockAi(context, content) {
  let request;
  context.UrlFetchApp = {
    fetch(url, options) {
      request = { url, options };
      return {
        getResponseCode: () => 200,
        getContentText: () => JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(content) }] } }]
        })
      };
    }
  };
  return () => request;
}

function response(output) {
  return JSON.parse(output.content);
}

function samOtsRow({
  ott = 'OTT - 100',
  sol = '15000',
  estadoOt = 'Aprobada',
  estadoSol = 'Aprobado',
  tipoServicio = '01 Requerimiento elementos comunicación',
  puesto = '',
  motivoServicio = '',
  fechaCierre = '2026-10-25 10:00'
} = {}) {
  const row = Array(23).fill('');
  row[0] = ott;
  row[2] = 'Cliente';
  row[6] = 'Regional';
  row[8] = 'Ciudad';
  row[9] = tipoServicio;
  row[10] = '2026-10-20 09:00';
  row[12] = fechaCierre;
  row[15] = estadoOt;
  row[16] = sol;
  row[18] = estadoSol;
  row[20] = '5';
  row[21] = puesto;
  row[22] = motivoServicio;
  return row;
}

function writeSamOtsSource(spreadsheet, sheetName, rows) {
  const headers = Array(23).fill('');
  headers[0] = 'OTT';
  headers[2] = 'Cliente';
  headers[6] = 'Region';
  headers[8] = 'Ciudad';
  headers[9] = 'Tipo de Servicio';
  headers[10] = 'Fecha Registro';
  headers[12] = 'Fecha cierre';
  headers[15] = 'estado OT';
  headers[16] = 'SOL';
  headers[18] = 'estado SOL';
  headers[20] = 'Dias';
  headers[21] = 'Sucursal';
  headers[22] = 'Motivo del Servicio';
  const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length + 1, headers.length).setValues([headers, ...rows]);
  return sheet;
}

function writeSamOtsDetailReport(spreadsheet, details) {
  const rows = Array.from({ length: Math.max(1, details.length) * 18 }, () => Array(37).fill(''));
  details.forEach((detail, index) => {
    const start = index * 18;
    rows[start][5] = detail.ott;
    if (detail.puesto) {
      rows[start + 2][21] = 'SUCURSAL:';
      rows[start + 2][24] = detail.puesto;
    }
    rows[start + 5][0] = 'MOTIVO DEL SERVICIO:';
    rows[start + 7][0] = detail.motivoServicio || '';
  });
  const sheet = spreadsheet.getSheetByName('Pegar_DetalleOTT') ||
    spreadsheet.insertSheet('Pegar_DetalleOTT');
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  return sheet;
}

function stockFor(spreadsheet, sku) {
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');
  const row = inventory.rows.findIndex(values => values[0] === sku) + 1;
  return inventory.getRange(row, 7).getValue();
}

test('password verification rejects plaintext and checks salted hashes', () => {
  const { context } = createRuntime();
  assert.equal(context.verifyPassword_('legacy-password', 'legacy-password'), false);

  const stored = context.hashPassword_('current-password');
  assert.equal(context.verifyPassword_('current-password', stored), true);
  assert.equal(context.verifyPassword_('incorrect-password', stored), false);
});

test('legacy user passwords can be migrated before plaintext authentication is removed', () => {
  const { context, spreadsheet } = createRuntime();
  const modernHash = context.hashPassword_('existing-hash-password');
  const users = new Sheet('Usuarios', [
    ['Usuario', 'Clave', 'Rol', 'Activo'],
    ['legacy-user', 'legacy-password', 'usuario', true],
    ['hashed-user', modernHash, 'usuario', true]
  ]);
  users.spreadsheet = spreadsheet;
  spreadsheet.sheets = new Map([['Usuarios', users], ...spreadsheet.sheets]);

  assert.equal(context.migrarClavesLegadasAHash(), 1);
  assert.notEqual(users.rows[1][1], 'legacy-password');
  assert.equal(context.verifyPassword_('legacy-password', users.rows[1][1]), true);
  assert.equal(users.rows[2][1], modernHash);
});

test('revoking a user session version rejects their previously issued token', () => {
  const { context, sessionEntries } = createRuntime();
  const token = 'session-token';
  const key = context.sessionKey_(token);
  sessionEntries.set(key, JSON.stringify({ usuario: 'operador', rol: 'usuario', sessionVersion: '0' }));

  context.revokeUserSessions_('OPERADOR');
  assert.throws(() => context.requireSession_({ token }), /Sesion revocada/);
  assert.equal(sessionEntries.has(key), false);
});

test('authenticated activity renews the server-side session lifetime', () => {
  const { context, sessionEntries, cacheWrites } = createRuntime();
  const token = 'active-session-token';
  const key = context.sessionKey_(token);
  const rawSession = JSON.stringify({ usuario: 'operador', rol: 'usuario' });
  sessionEntries.set(key, rawSession);

  assert.equal(context.requireSession_({ token }).usuario, 'operador');
  assert.deepEqual(cacheWrites, [{
    key,
    value: rawSession,
    ttl: context.CONFIG.sessionTtlSeconds
  }]);
});

test('movement retries with the same idempotency key do not duplicate inventory rows', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'administrador', rol: 'admin' };
  const movement = {
    tipoMovimiento: 'Entrada',
    proveedor: 'Proveedor A',
    claveIdempotencia: 'request-key-001',
    items: [{ idArticulo: 'CARG-USB', cantidad: 6 }]
  };

  const first = response(context.registerMovement_(movement, session));
  const retried = response(context.registerMovement_(movement, session));
  const rows = spreadsheet.getSheetByName('Registro de Movimientos').rows;

  assert.equal(first.idTransaccion, retried.idTransaccion);
  assert.equal(retried.duplicado, true);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][14], 'request-key-001');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 6);
  assert.throws(() => context.registerMovement_({
    ...movement,
    items: [{ idArticulo: 'CARG-USB', cantidad: 7 }]
  }, session), /clave de registro ya fue usada/);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 6);
});

test('negative movement quantities are rejected and spreadsheet quantity columns disallow negatives', () => {
  const { context, spreadsheet } = createRuntime();
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');

  context.ensureMovementHeaders_(movements);
  assert.throws(() => context.registerMovement_({
    tipoMovimiento: 'Entrada',
    proveedor: 'Proveedor A',
    items: [{ idArticulo: 'CARG-USB', cantidad: -1 }]
  }, { usuario: 'administrador', rol: 'admin' }), /cantidad invalida/i);
  assert.equal(movements.getLastRow(), 1);
  assert.ok(movements.validations.some(validation =>
    validation.column === 5 && validation.rule.minimum === 1 && validation.rule.allowInvalid === false));
});

test('operators can record entries, customer exits, and damage write-offs only', () => {
  const { context, spreadsheet } = createRuntime();
  const admin = { usuario: 'administrador', rol: 'admin' };
  const operator = { usuario: 'operador', rol: 'usuario' };
  const movement = response(context.registerMovement_({
    tipoMovimiento: 'Entrada',
    proveedor: 'Proveedor A',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2 }]
  }, admin));

  assert.throws(() => context.registerMovement_({
    tipoMovimiento: 'Ajuste positivo',
    motivo: 'Ajuste no autorizado',
    items: [{ idArticulo: 'CARG-USB', cantidad: 1 }]
  }, operator), /reservado a administradores/);
  assert.throws(() => context.registerMovement_({
    tipoMovimiento: 'Ajuste negativo',
    motivo: 'Ajuste no autorizado',
    items: [{ idArticulo: 'CARG-USB', cantidad: 1 }]
  }, operator), /reservado a administradores/);
  assert.throws(() => context.registerMovement_({
    tipoMovimiento: 'Devolucion',
    proveedor: 'Proveedor A',
    items: [{ idArticulo: 'CARG-USB', cantidad: 1 }]
  }, operator), /reservado a administradores/);
  assert.throws(() => context.annulMovement_({
    idTransaccion: movement.idTransaccion,
    justificacion: 'Motivo'
  }, operator), /Solo un administrador/);
  assert.throws(() => context.annulMovement_({
    idTransaccion: movement.idTransaccion
  }, admin), /justificacion.*obligatoria/i);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 2);
});

test('non-admin users can register Entrada, Salida, and Baja por daño', () => {
  const { context, spreadsheet } = createRuntime();
  const operator = { usuario: 'operador', rol: 'usuario' };
  const entry = response(context.registerMovement_({
    tipoMovimiento: 'Entrada',
    proveedor: 'CAPMOVIL',
    items: [{ idArticulo: 'CARG-USB', cantidad: 5 }]
  }, operator));
  assert.equal(entry.status, 'success');

  const exit = response(context.registerMovement_({
    tipoMovimiento: 'Salida',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2 }],
    distribution: [{
      cliente: 'Cliente A',
      idArticulo: 'CARG-USB',
      regional: 'Bogota',
      usuario: 'Ana',
      cantidad: 2
    }]
  }, operator));
  assert.equal(exit.status, 'success');

  const damage = response(context.registerMovement_({
    tipoMovimiento: 'Baja por daño',
    motivo: 'Equipo averiado',
    items: [{ idArticulo: 'CARG-USB', cantidad: 1 }]
  }, operator));
  assert.equal(damage.status, 'success');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 2);
  assert.deepEqual(spreadsheet.getSheetByName('Registro de Movimientos').rows.slice(1).map(row => row[3]), [
    'Entrada',
    'Salida',
    'Baja por daño'
  ]);
});

test('inventory formulas retain both sides of corrected movements', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');

  context.refreshInventoryFormulas_(inventory, 2);

  assert.match(inventory.lastFormulas[0][0], /"Confirmado"/);
  assert.match(inventory.lastFormulas[0][1], /"Confirmado"/);
  assert.match(inventory.lastFormulas[0][0], /"Reversado"/);
  assert.match(inventory.lastFormulas[0][1], /"Reversado"/);
  assert.doesNotMatch(inventory.lastFormulas[0][0], /"Anulado"/);
  assert.doesNotMatch(inventory.lastFormulas[0][1], /"Anulado"/);
});

test('legacy annulment inverse is neutralized without deleting its audit row', () => {
  const { context, spreadsheet } = createRuntime();
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 2, 14).setValues([
    ['old-annulled', new Date(), 'CARG-USB', 'Salida', 4, 'operador', '', 'Cliente A', 'Bogota', 'Anulado', 'old-inverse', '', '', ''],
    ['old-inverse', new Date(), 'CARG-USB', 'Entrada', 4, 'operador', '', 'Cliente A', 'Bogota', 'Confirmado', 'old-annulled', 'Anulacion de old-annulled', '', '']
  ]);

  assert.equal(context.neutralizeLegacyAnnulmentInverses_(movements), 1);
  assert.equal(movements.rows.length, 3);
  assert.equal(movements.rows[1][9], 'Anulado');
  assert.equal(movements.rows[2][9], 'Anulado');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  assert.equal(context.neutralizeLegacyAnnulmentInverses_(movements), 0);
});

test('dashboard includes the last twelve months of incoming and outgoing unit totals', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'administrador', rol: 'admin' };
  const now = new Date();
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 2, 14).setValues([
    ['incoming-test', now, 'CARG-USB', 'Entrada', 5, 'operador', '', 'Proveedor A', 'Bogota', 'Confirmado', '', '', '', ''],
    ['outgoing-test', now, 'CARG-USB', 'Salida', 2, 'operador', 'Ana', 'Cliente A', 'Bogota', 'Confirmado', '', '', '', '']
  ]);

  const dashboard = response(context.getDashboard_(session));
  const currentMonth = now.toISOString().slice(0, 7);
  const currentMonthTotals = dashboard.data.unidadesPorMes.find(item => item.mes === currentMonth);

  assert.equal(dashboard.data.unidadesPorMes.length, 12);
  assert.equal(currentMonthTotals.entradas, 5);
  assert.equal(currentMonthTotals.salidas, 2);
});

test('dashboard available units never subtract negative accessory balances', () => {
  const { context, spreadsheet } = createRuntime();
  spreadsheet.getSheetByName('Inventario accesorios').getRange(3, 1, 2, 11).setValues([
    ['POSITIVE', 'Otro', 'Stock positivo', 12, 0, 0, 12, 0, '', true, 0],
    ['NEGATIVE', 'Otro', 'Stock con inconsistencia', -107, 0, 0, -107, 0, '', true, 0]
  ]);

  const dashboard = response(context.getDashboard_({ usuario: 'admin', rol: 'admin' }));

  assert.equal(dashboard.data.unidades, 12);
  assert.equal(response(context.getCatalog_({ usuario: 'admin', rol: 'admin' })).data
    .find(item => item.idArticulo === 'NEGATIVE').stockActual, -107);
});

test('dashboard can skip cellphone metrics and reuse its movement sheet read', () => {
  const { context } = createRuntime();
  let movementSheetReads = 0;
  const getMovementSheet = context.movementSheet_;
  context.movementSheet_ = () => {
    movementSheetReads++;
    return getMovementSheet();
  };
  context.getEquipmentDashboardMetrics_ = () => {
    throw new Error('Cellphone metrics should not be loaded for the dashboard view');
  };

  const dashboard = response(context.getDashboard_(
    { usuario: 'administrador', rol: 'admin' },
    { incluirMetricasCelulares: false }
  ));

  assert.equal(dashboard.status, 'success');
  assert.equal(dashboard.data.celulares, null);
  assert.equal(movementSheetReads, 1);
});

test('inventory insights calculate coverage, replenishment, request aging, SLA, stagnant stock, and ABC', () => {
  const { context, spreadsheet } = createRuntime();
  const now = new Date();
  const daysAgo = days => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');
  inventory.getRange(2, 4).setValue(128);
  inventory.getRange(3, 1, 1, 11).setValues([
    ['CABLE-HDMI', 'Cable', 'Cable HDMI', 30, 0, 0, 0, 5, '', true, 10000]
  ]);
  inventory.getRange(4, 1, 1, 11).setValues([
    ['ROUTER-WIFI', 'Red', 'Router Wi-Fi', 8, 0, 0, 0, 2, '', true, 20000]
  ]);
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 5, 14).setValues([
    ['recent-usb-sale', daysAgo(10), 'CARG-USB', 'Salida', 90, 'operador', 'Ana', 'Cliente A', 'Bogota', 'Confirmado', '', '', '', ''],
    ['recent-cable-sale', daysAgo(20), 'CABLE-HDMI', 'Salida', 10, 'operador', 'Luis', 'Cliente B', 'Cali', 'Confirmado', '', '', '', ''],
    ['annulled-sale', daysAgo(2), 'CARG-USB', 'Salida', 50, 'operador', 'Eva', 'Cliente C', 'Cali', 'Anulado', '', '', '', ''],
    ['damage-writeoff', daysAgo(1), 'CARG-USB', 'Baja por daño', 8, 'operador', '', '', 'Cali', 'Confirmado', '', '', '', ''],
    ['old-sale', daysAgo(120), 'CARG-USB', 'Salida', 20, 'operador', 'Eva', 'Cliente D', 'Bogota', 'Confirmado', '', '', '', '']
  ]);

  const requests = context.requestSheet_();
  const addRequest = ({ id, age, status, type = 'Cliente', deliveryDays }) => {
    const row = Array(26).fill('');
    row[0] = id;
    row[1] = daysAgo(age);
    row[4] = 'Bogota';
    row[9] = status;
    row[13] = deliveryDays == null ? '' : daysAgo(deliveryDays);
    row[25] = type;
    requests.rows.push(row);
  };
  addRequest({ id: 'open-overdue', age: 10, status: 'Registrada' });
  addRequest({ id: 'open-communications', age: 20, status: 'Solicitada', type: 'Comunicaciones' });
  addRequest({ id: 'delivered-ontime', age: 5, status: 'Entregada', deliveryDays: 1 });
  addRequest({ id: 'delivered-late', age: 10, status: 'Entregada', deliveryDays: 1 });

  const insights = response(context.getInventoryInsights_({
    consumoDias: 90,
    sinMovimientoDias: 180,
    plazoProveedorDias: 10,
    stockSeguridadDias: 5,
    metaEntregaDias: 7
  }, { usuario: 'administrador', rol: 'admin' })).data;

  assert.equal(insights.parametros.consumoDias, 90);
  assert.equal(insights.cobertura.find(item => item.idArticulo === 'CARG-USB').consumoDiario, 1);
  assert.equal(insights.cobertura.find(item => item.idArticulo === 'CARG-USB').coberturaDias, 10);
  assert.equal(insights.reposicion.find(item => item.idArticulo === 'CARG-USB').cantidadSugerida, 5);
  assert.equal(insights.articulosPorDebajoCobertura, 1);
  assert.equal(insights.solicitudesAbiertas.total, 2);
  assert.equal(insights.solicitudesAbiertas.masDe14Dias, 1);
  assert.equal(insights.solicitudesAbiertas.vencidas, 1);
  assert.equal(insights.cumplimientoEntrega.entregadas, 2);
  assert.equal(insights.cumplimientoEntrega.porcentaje, 50);
  assert.equal(insights.cumplimientoEntrega.medianaDias, 6.5);
  assert.equal(insights.cumplimientoEntrega.percentil90Dias, 8.5);
  assert.equal(insights.articulosSinMovimientoTotal, 1);
  assert.equal(insights.articulosSinMovimiento[0].idArticulo, 'ROUTER-WIFI');
  assert.equal(insights.abc[0].idArticulo, 'CARG-USB');
  assert.equal(insights.abc[0].clasificacion, 'A');
  assert.throws(() => context.getInventoryInsights_({ consumoDias: 5 }, { usuario: 'operador' }), /Parametro de analitica invalido/);

  const operatorInsights = response(context.getInventoryInsights_({
    consumoDias: 90,
    plazoProveedorDias: 1,
    stockSeguridadDias: 0,
    metaEntregaDias: 7,
    sinMovimientoDias: 180
  }, { usuario: 'operador', rol: 'usuario' })).data;
  assert.deepEqual(operatorInsights.cobertura, []);
  assert.deepEqual(operatorInsights.reposicion, []);
  assert.equal(operatorInsights.articulosPorDebajoCobertura, null);
  assert.equal(operatorInsights.parametros.plazoProveedorDias, null);
});

test('supplier lead-time analysis measures request-to-receipt once per request and tracks waiting requests', () => {
  const { context } = createRuntime();
  const requests = context.requestSheet_();
  const now = new Date();
  const daysAgo = days => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const addRequestLine = ({ id, requestedDays, receivedDays, supplier, status = 'Recibida', type = 'Comunicaciones' }) => {
    const row = Array(26).fill('');
    row[0] = id;
    row[1] = daysAgo(requestedDays + 2);
    row[9] = status;
    row[10] = supplier || '';
    row[11] = daysAgo(requestedDays);
    row[12] = receivedDays == null ? '' : daysAgo(receivedDays);
    row[25] = type;
    requests.rows.push(row);
  };
  addRequestLine({ id: 'cap-request-1', requestedDays: 30, receivedDays: 25, supplier: 'CAPMOVIL' });
  addRequestLine({ id: 'cap-request-1', requestedDays: 30, receivedDays: 25, supplier: 'CAPMOVIL' });
  addRequestLine({ id: 'other-request', requestedDays: 20, receivedDays: 10, supplier: 'Proveedor B' });
  addRequestLine({ id: 'cap-pending', requestedDays: 6, receivedDays: null, supplier: 'CAPMOVIL', status: 'Solicitada' });
  addRequestLine({ id: 'unknown-pending', requestedDays: 5, receivedDays: null, supplier: '', status: 'Solicitada' });
  addRequestLine({ id: 'annulled-order', requestedDays: 3, receivedDays: 1, supplier: 'Proveedor anulado', status: 'Anulada' });
  addRequestLine({ id: 'invalid-date-order', requestedDays: 9, receivedDays: 10, supplier: 'Proveedor fecha invalida' });
  addRequestLine({ id: 'old-order', requestedDays: 500, receivedDays: 490, supplier: 'Proveedor antiguo' });

  const insight = response(context.getInventoryInsights_({}, {
    usuario: 'administrador',
    rol: 'admin'
  })).data.tiempoEntregaProveedor;

  assert.equal(insight.recibidas, 2);
  assert.equal(insight.promedioDias, 7.5);
  assert.equal(insight.medianaDias, 7.5);
  assert.equal(insight.percentil90Dias, 9.5);
  assert.equal(insight.abiertas, 2);
  assert.equal(insight.proveedoresSinNombre, 1);
  assert.equal(insight.proveedores.find(item => item.proveedor === 'CAPMOVIL').recibidas, 1);
  assert.equal(insight.proveedores.find(item => item.proveedor === 'CAPMOVIL').promedioDias, 5);
  assert.equal(insight.proveedores.find(item => item.proveedor === 'CAPMOVIL').abiertas, 1);
  assert.equal(insight.proveedores.find(item => item.proveedor === 'Proveedor B').promedioDias, 10);
  assert.equal(insight.meses.reduce((total, item) => total + item.recibidas, 0), 2);
  assert.equal(insight.solicitudesEnEspera[0].idSolicitud, 'cap-pending');
  assert.equal(insight.solicitudesEnEspera[0].diasEspera, 6);

  const operatorData = response(context.getInventoryInsights_({}, {
    usuario: 'operador',
    rol: 'usuario'
  })).data;
  assert.equal(operatorData.tiempoEntregaProveedor.recibidas, 2);
  assert.equal(operatorData.tiempoEntregaProveedor.proveedores.length, 2);
  assert.deepEqual(operatorData.reposicion, []);
});

test('dashboard ranks delivered accessories and excludes corrected movements', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'operador', rol: 'usuario' };
  const now = new Date();
  const daysAgo = days => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  spreadsheet.getSheetByName('Inventario accesorios').getRange(3, 1, 1, 11).setValues([
    ['ADAPT-HDMI', 'Adaptador', 'Adaptador HDMI', 0, 0, 0, 0, 1, '', true, 15000]
  ]);
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 5, 14).setValues([
    ['sale-bogota-1', now, 'CARG-USB', 'Salida', 5, 'operador', 'Ana', 'Cliente A', 'Bogota', 'Confirmado', '', '', '', ''],
    ['sale-bogota-2', daysAgo(10), 'CARG-USB', 'Salida', 3, 'operador', 'Luis', 'Cliente B', 'Bogota', 'Confirmado', '', '', '', ''],
    ['sale-cali', daysAgo(45), 'CARG-USB', 'Salida', 4, 'operador', 'Eva', 'Cliente C', 'Cali', 'Confirmado', '', '', '', ''],
    ['sale-reversed', now, 'CARG-USB', 'Salida', 9, 'operador', 'Mia', 'Cliente D', 'Cali', 'Reversado', '', '', '', ''],
    ['sale-adapter', daysAgo(95), 'ADAPT-HDMI', 'Salida', 6, 'operador', 'Eva', 'Cliente C', 'Cali', 'Confirmado', '', '', '', '']
  ]);

  const dashboard = response(context.getDashboard_(session));

  assert.deepEqual(JSON.parse(JSON.stringify(dashboard.data.entregasPorRegional)), [
    { regional: 'Cali', unidades: 10 },
    { regional: 'Bogota', unidades: 8 }
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(dashboard.data.accesoriosMasEntregados)), [
    { idArticulo: 'CARG-USB', accesorio: 'Cargador USB', unidades: 12 },
    { idArticulo: 'ADAPT-HDMI', accesorio: 'Adaptador HDMI', unidades: 6 }
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(dashboard.data.accesoriosMasEntregadosPorPeriodo)), {
    dias7: [{ idArticulo: 'CARG-USB', accesorio: 'Cargador USB', unidades: 5 }],
    dias30: [{ idArticulo: 'CARG-USB', accesorio: 'Cargador USB', unidades: 8 }],
    dias90: [{ idArticulo: 'CARG-USB', accesorio: 'Cargador USB', unidades: 12 }]
  });
});

test('monthly purchases count only confirmed Entrada movements and preserve supplier names', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'operador', rol: 'usuario' };
  const now = new Date();
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 5, 14).setValues([
    ['entry-alpha', now, 'CARG-USB', 'Entrada', 12, 'operador', '', 'CAPMOVIL', 'Bogota', 'Confirmado', '', '', '', ''],
    ['entry-beta', now, 'CARG-USB', 'Entrada', 7, 'operador', '', 'CAP', 'Bogota', 'Confirmado', '', '', '', ''],
    ['entry-legacy', now, 'CARG-USB', 'Entrada', 3, 'operador', '', '', 'Bogota', '', '', '', '', ''],
    ['entry-reversed', now, 'CARG-USB', 'Entrada', 40, 'operador', '', 'Proveedor Anulado', 'Bogota', 'Reversado', '', '', '', ''],
    ['positive-adjustment', now, 'CARG-USB', 'Ajuste positivo', 80, 'operador', '', 'Proveedor Ignorado', 'Bogota', 'Confirmado', '', '', '', '']
  ]);

  const dashboard = response(context.getDashboard_(session));
  const currentMonth = now.toISOString().slice(0, 7);
  const currentPurchases = dashboard.data.comprasPorMesProveedor.find(item => item.mes === currentMonth);

  assert.deepEqual(JSON.parse(JSON.stringify(currentPurchases.proveedores)), [
    { proveedor: 'CAPMOVIL', unidades: 19 },
    { proveedor: 'Sin proveedor', unidades: 3 }
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(dashboard.data.proveedoresCompras)), [
    { proveedor: 'CAPMOVIL', unidades: 19 },
    { proveedor: 'Sin proveedor', unidades: 3 }
  ]);
});

test('anular marks the original movement, creates no inverse, and is idempotent', () => {
    const { context, spreadsheet } = createRuntime();
    const session = { usuario: 'administrador', rol: 'admin' };
    const original = response(context.registerMovement_({
      tipoMovimiento: 'Entrada',
      proveedor: 'Proveedor A',
      claveIdempotencia: 'anular-source',
      items: [{ idArticulo: 'CARG-USB', cantidad: 6 }]
    }, session));
    const correction = response(context.annulMovement_({
      idTransaccion: original.idTransaccion,
      justificacion: 'Registro de prueba incorrecto'
    }, session));
    const retry = response(context.annulMovement_({
      idTransaccion: original.idTransaccion,
      justificacion: 'Registro de prueba incorrecto'
    }, session));
    const movementSheet = spreadsheet.getSheetByName('Registro de Movimientos');
    const history = response(context.getMovements_({}, session)).data;

    assert.equal(retry.duplicado, true);
    assert.equal(correction.anulada, true);
    assert.equal(correction.idTransaccionOriginal, original.idTransaccion);
    assert.equal(movementSheet.rows.length, 2);
    assert.equal(movementSheet.rows[1][9], 'Anulado');
    assert.equal(movementSheet.rows[1][10], '');
    assert.equal(movementSheet.rows[1][16], 'Registro de prueba incorrecto');
    assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
    assert.equal(history.length, 1);
    assert.equal(history[0].estado, 'Anulado');
    assert.equal(movementSheet.rows.length, 2);
    assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
});

test('movement and request reports can page through every record while keeping existing defaults', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'operador', rol: 'usuario' };
  const movementSheet = spreadsheet.getSheetByName('Registro de Movimientos');
  for (let index = 1; index <= 620; index++) {
    movementSheet.rows.push([
      `movement-${index}`, new Date(Date.UTC(2026, 0, index)), 'CARG-USB', 'Entrada', 1,
      'operador', '', 'Proveedor', 'Bogota', 'Confirmado', '', '', '', '', '', '', ''
    ]);
  }

  const movementFirstPage = response(context.getMovements_({}, session));
  const movementLastPage = response(context.getMovements_({ offset: 500, limite: 500 }, session));
  const defaultMovements = movementFirstPage.data;
  const olderMovements = movementLastPage.data;
  assert.equal(defaultMovements.length, 500);
  assert.equal(defaultMovements[0].idTransaccion, 'movement-620');
  assert.deepEqual(movementFirstPage.pagination, { offset: 0, limit: 500, total: 620, hasMore: true });
  assert.equal(olderMovements.length, 120);
  assert.equal(olderMovements[0].idTransaccion, 'movement-120');
  assert.equal(olderMovements.at(-1).idTransaccion, 'movement-1');
  assert.equal(movementLastPage.pagination.hasMore, false);
  assert.throws(() => context.getMovements_({ limite: 1001 }, session), /Paginacion invalida/);

  const requestSheet = context.requestSheet_();
  for (let index = 1; index <= 305; index++) {
    const row = Array(26).fill('');
    row[0] = `request-${index}`;
    row[1] = new Date(Date.UTC(2026, 0, index));
    row[2] = 'operador';
    row[3] = 'Cliente';
    row[4] = 'Bogota';
    row[5] = 'Ana';
    row[6] = 'CARG-USB';
    row[7] = 'Cargador USB';
    row[8] = 1;
    row[9] = 'Registrada';
    requestSheet.rows.push(row);
  }
  const requestFirstPage = response(context.getRequests_({}, session));
  const requestLastPage = response(context.getRequests_({ offset: 300, limite: 300 }, session));
  const defaultRequests = requestFirstPage.data;
  const olderRequests = requestLastPage.data;
  assert.equal(defaultRequests.length, 300);
  assert.equal(defaultRequests[0].idSolicitud, 'request-305');
  assert.deepEqual(requestFirstPage.pagination, { offset: 0, limit: 300, total: 305, hasMore: true });
  assert.equal(olderRequests.length, 5);
  assert.equal(olderRequests[0].idSolicitud, 'request-5');
  assert.equal(requestLastPage.pagination.hasMore, false);
});

test('request receipt adds stock and delivery removes it exactly once', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'solicitante', rol: 'usuario' };
  const requestItems = [{
    idArticulo: 'CARG-USB', cantidad: 32, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana'
  }];
  const created = response(context.createRequest_({ items: requestItems }, session));
  const request = { idSolicitud: created.idSolicitud };
  const requestSheet = spreadsheet.getSheetByName('Solicitudes accesorios');
  assert.equal(requestSheet.rows[1][19], 25000);
  assert.equal(requestSheet.rows[1][20], '');
  assert.equal(response(context.getRequests_({}, session)).data[0].correoSolicitante, undefined);

  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  context.updateRequestStatus_({ ...request, estado: 'Revisión de disponibilidad' }, session);
  assert.equal(response(context.checkRequestAvailability_({ idSolicitud: created.idSolicitud }, session)).disponible, false);
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Recibida' }, session));
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Solicitada' }, session));
  context.updateAccessory_({ idArticulo: 'CARG-USB', costoUnitario: 30000 }, {
    usuario: 'catalog-editor', rol: 'usuario'
  });

  test('new request text is stored literally when it has formula prefixes', () => {
    const { context, spreadsheet } = createRuntime();
    const session = { usuario: 'solicitante', rol: 'usuario' };
    context.createRequest_({
      regional: '=IMPORTXML("https://example.invalid","//x")',
      entregadoA: '=1+1',
      observaciones: '@SUM(1,1)',
      items: [{
        idArticulo: 'CARG-USB',
        cantidad: 1,
        cliente: '+1+1',
        regional: '=IMPORTXML("https://example.invalid","//x")',
        entregadoA: '=1+1'
      }]
    }, session);

    const stored = spreadsheet.getSheetByName('Solicitudes accesorios').rows[1];
    assert.equal(stored[3], "'+1+1");
    assert.equal(stored[4], "'=IMPORTXML(\"https://example.invalid\",\"//x\")");
    assert.equal(stored[5], "'=1+1");
    assert.equal(stored[16], "'@SUM(1,1)");
  });

  const catalog = response(context.getCatalog_(session));
  assert.equal(catalog.data[0].costoUnitario, 30000);
  context.updateRequestStatus_({
    ...request,
    estado: 'Solicitada',
    proveedor: 'Proveedor Uno'
  }, session);
  assert.equal(requestSheet.rows[1][19], 30000);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), 1);

  requestSheet.rows[1][8] = -1;
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Recibida' }, session), /cantidad invalida/i);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), 1);
  requestSheet.rows[1][8] = 32;
  context.updateRequestStatus_({ ...request, estado: 'Recibida' }, session);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 32);
  const receiptCount = spreadsheet.getSheetByName('Registro de Movimientos').getLastRow();
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Recibida' }, session));
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Anulada' }, session), /Solo un administrador/);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), receiptCount);

  const adminSession = { usuario: 'administrador', rol: 'admin' };
  context.registerMovement_({
    tipoMovimiento: 'Salida',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2 }],
    distribution: [{ idArticulo: 'CARG-USB', cantidad: 2, cliente: 'Cliente B', regional: 'Bogota', usuario: 'Luis' }]
  }, adminSession);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 30);
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Entregada' }, session), /Stock insuficiente/);

  context.registerMovement_({ tipoMovimiento: 'Entrada', proveedor: 'Proveedor alterno', items: [{ idArticulo: 'CARG-USB', cantidad: 2 }] }, adminSession);
  context.updateRequestStatus_({ ...request, estado: 'Entregada' }, session);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  const deliveryCount = spreadsheet.getSheetByName('Registro de Movimientos').getLastRow();
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Entregada' }, session));
  assert.throws(() => context.updateRequestStatus_({ ...request, estado: 'Anulada' }, session), /Solo un administrador/);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), deliveryCount);

  const dashboard = response(context.getDashboard_(session));
  assert.equal(dashboard.data.unidades, 0);
  assert.equal(dashboard.data.solicitudesPendientes, 0);
  assert.equal(dashboard.data.solicitudesPorEstado.Entregada, 1);
  assert.equal(dashboard.data.comprasProveedorMes, 1);
  assert.equal(dashboard.data.comprasPromedioMensual, 0.2);
  assert.equal(dashboard.data.valorComprasMes, 960000);
  assert.equal(dashboard.data.lineasCompraConCostoMes, 1);
  assert.equal(dashboard.data.solicitudesEntregadasMes, 1);
  assert.equal(dashboard.data.tiempoPromedioEntregaHoras, 0);
});

test('availability review validates client stock and dispatches directly when available', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');
  inventory.rows[1][3] = 5;
  const session = { usuario: 'solicitante', rol: 'usuario' };
  const created = response(context.createRequest_({
    regional: 'Bogota',
    entregadoA: 'Ana',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2, cliente: 'Cliente A' }]
  }, session));
  const requestSheet = spreadsheet.getSheetByName('Solicitudes accesorios');

  context.updateRequestStatus_({
    idSolicitud: created.idSolicitud,
    estado: 'Revisión de disponibilidad'
  }, session);
  assert.equal(typeof requestSheet.rows[1][23].getTime, 'function');
  const availability = response(context.checkRequestAvailability_({ idSolicitud: created.idSolicitud }, session));
  assert.equal(availability.disponible, true);
  assert.throws(() => context.updateRequestStatus_({
    idSolicitud: created.idSolicitud,
    estado: 'Solicitada',
    proveedor: 'Proveedor'
  }, session), /disponibilidad suficiente/i);
  const dispatched = response(context.updateRequestStatus_({
    idSolicitud: created.idSolicitud,
    estado: 'Entregada'
  }, session));
  assert.equal(dispatched.estado, 'Entregada');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 3);
  const movements = spreadsheet.getSheetByName('Registro de Movimientos').rows;
  assert.equal(movements[1][3], 'Salida');
  assert.equal(movements[1][4], 2);
  assert.equal(movements[1][7], 'Cliente A');
});

test('client requests can be dispatched partially and receive only the remaining quantities', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName(context.CONFIG.inventorySheet);
  inventory.rows[1][3] = 3;
  inventory.rows.push(['ADAPTADOR', 'Adaptador', 'Adaptador USB', 1, 0, 0, 0, 1, '', true, 10000]);
  const session = { usuario: 'operador', rol: 'usuario' };
  const created = response(context.createRequest_({
    regional: 'Bogota',
    entregadoA: 'Ana',
    items: [
      { idArticulo: 'CARG-USB', cantidad: 2, cliente: 'Cliente A' },
      { idArticulo: 'CARG-USB', cantidad: 3, cliente: 'Cliente A' },
      { idArticulo: 'ADAPTADOR', cantidad: 2, cliente: 'Cliente A' }
    ]
  }, session));
  const request = { idSolicitud: created.idSolicitud };
  const requestSheet = spreadsheet.getSheetByName(context.CONFIG.requestsSheet);
  context.updateRequestStatus_({ ...request, estado: 'Revisión de disponibilidad' }, session);

  const availability = response(context.checkRequestAvailability_(request, session));
  assert.equal(availability.disponible, false);
  assert.deepEqual(JSON.parse(JSON.stringify(availability.lineas.map(line => line.disponible))), [2, 1, 1]);
  assert.throws(() => context.dispatchRequestPartially_({
    ...request, cantidadesEntregadasEsperadas: [0, 0, 0], items: [{ indice: 0, cantidad: 3 }]
  }, session), /cantidades pendientes invalidas/i);

  const partial = response(context.dispatchRequestPartially_({
    ...request,
    cantidadesEntregadasEsperadas: [0, 0, 0],
    items: [
      { indice: 0, cantidad: 1 },
      { indice: 1, cantidad: 0 },
      { indice: 2, cantidad: 0 }
    ]
  }, session));
  assert.equal(partial.estado, 'Parcialmente entregada');
  assert.throws(() => context.dispatchRequestPartially_({
    ...request, cantidadesEntregadasEsperadas: [0, 0, 0], items: [{ indice: 0, cantidad: 1 }]
  }, session), /cambió desde que se consultó/i);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 2);
  assert.equal(stockFor(spreadsheet, 'ADAPTADOR'), 1);

  const storedPartial = response(context.getRequests_({}, session)).data[0];
  assert.equal(storedPartial.items[0].cantidadEntregada, 1);
  assert.equal(storedPartial.items[1].cantidadEntregada, 0);
  assert.equal(storedPartial.items[2].cantidadPendiente, 2);
  context.updateRequestStatus_({ ...request, estado: 'Solicitada', proveedor: 'Proveedor Uno' }, session);
  assert.deepEqual(requestSheet.rows.slice(1).map(row => row[27]), [0, 2, 1]);
  context.updateRequestStatus_({ ...request, estado: 'Recibida' }, session);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 4);
  assert.equal(stockFor(spreadsheet, 'ADAPTADOR'), 2);

  context.updateRequestStatus_({ ...request, estado: 'Entregada' }, session);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  assert.equal(stockFor(spreadsheet, 'ADAPTADOR'), 0);
  const completed = response(context.getRequests_({}, session)).data[0];
  assert.equal(completed.estado, 'Entregada');
  assert.deepEqual(JSON.parse(JSON.stringify(completed.items.map(item => item.cantidadEntregada))), [2, 3, 2]);

  const movements = spreadsheet.getSheetByName('Registro de Movimientos').rows.slice(1);
  const receipts = movements.filter(row => row[3] === 'Entrada');
  const partialDeliveries = movements.filter(row => row[3] === 'Salida' && row[11].includes('Entrega parcial'));
  const finalDeliveries = movements.filter(row => row[3] === 'Salida' && row[11].includes('Entrega de solicitud'));
  assert.deepEqual(receipts.map(row => [row[2], row[4]]), [['CARG-USB', 2], ['ADAPTADOR', 1]]);
  assert.equal(partialDeliveries.reduce((sum, row) => sum + row[4], 0), 1);
  assert.equal(finalDeliveries.reduce((sum, row) => sum + row[4], 0), 6);
  const dashboard = response(context.getDashboard_(session)).data;
  assert.equal(dashboard.valorComprasMes, 60000);
  assert.equal(dashboard.lineasCompraMes, 2);
  assert.equal(dashboard.lineasCompraConCostoMes, 2);
});

test('Communications requests accumulate supplier receipts and close only after the full order arrives', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'solicitante', rol: 'usuario' };
  const created = response(context.createRequest_({
    tipoSolicitud: 'Comunicaciones',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2 }]
  }, session));

  assert.equal(spreadsheet.getSheetByName('Solicitudes accesorios').rows[1][4], 'Comunicaciones');
  assert.throws(() => context.updateRequestStatus_({
    idSolicitud: created.idSolicitud,
    estado: 'Revisión de disponibilidad'
  }, session), /Transicion invalida/);
  assert.throws(() => context.checkRequestAvailability_({ idSolicitud: created.idSolicitud   }, session), /Comunicaciones.*proveedor y recepci[oó]n/i);
  context.updateRequestStatus_({
    idSolicitud: created.idSolicitud,
    estado: 'Solicitada',
    proveedor: 'Proveedor'
  }, session);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);

  const request = response(context.getRequests_({}, session)).data[0];
  assert.equal(request.tipoSolicitud, 'Comunicaciones');
  assert.equal(request.items[0].cliente, 'Comunicaciones');
  assert.equal(request.items[0].entregadoA, 'Comunicaciones');

  const firstReceipt = response(context.receiveSupplierPartially_({
    idSolicitud: created.idSolicitud,
    cantidadesRecibidasEsperadas: [0],
    items: [{ indice: 0, cantidad: 1 }]
  }, session));
  assert.equal(firstReceipt.estado, 'Recepción parcial');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 1);
  const afterFirstReceipt = response(context.getRequests_({}, session)).data[0].items[0];
  assert.equal(afterFirstReceipt.cantidadRecibidaProveedor, 1);
  assert.equal(afterFirstReceipt.cantidadPendienteProveedor, 1);
  assert.throws(() => context.receiveSupplierPartially_({
    idSolicitud: created.idSolicitud,
    cantidadesRecibidasEsperadas: [0],
    items: [{ indice: 0, cantidad: 1 }]
  }, session), /cambió desde que se consultó/i);

  const closed = response(context.receiveSupplierPartially_({
    idSolicitud: created.idSolicitud,
    cantidadesRecibidasEsperadas: [1],
    items: [{ indice: 0, cantidad: 1 }]
  }, session));
  assert.equal(closed.estado, 'Cerrada');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 2);
  const movements = spreadsheet.getSheetByName('Registro de Movimientos').rows;
  assert.equal(movements[1][3], 'Entrada');
  assert.equal(movements[1][4], 1);
  assert.equal(movements[1][7], 'Proveedor');
  assert.equal(movements[1][8], 'Comunicaciones');
  assert.equal(movements[2][4], 1);
  assert.equal(response(context.getDashboard_(session)).data.solicitudesPendientes, 0);
});

test('request schema adds receipt tracking columns without shifting existing data', () => {
  const { context, spreadsheet } = createRuntime();
  const oldHeaders = context.CONFIG.requestHeaders.slice(0, 20);
  const oldRow = ['legacy-request', new Date(), 'operador', 'Cliente A', 'Bogota', 'Ana', 'CARG-USB', 'Cargador USB', 1,
    'Entregada', '', '', '', new Date(), '', '', '', 'operador', new Date(), 25000];
  const sheet = spreadsheet.insertSheet('Solicitudes accesorios');
  sheet.getRange(1, 1, 1, oldHeaders.length).setValues([oldHeaders]);
  sheet.getRange(2, 1, 1, oldRow.length).setValues([oldRow]);

  context.requestSheet_();

  assert.equal(sheet.rows[0][20], 'Correo_Solicitante');
  assert.equal(sheet.rows[0][21], 'Gmail_Thread_ID');
  assert.equal(sheet.rows[0][22], 'Gmail_Thread_URL');
  assert.equal(sheet.rows[0][23], 'Fecha_Revision_Disponibilidad');
  assert.equal(sheet.rows[0][24], 'Justificacion_Anulacion');
  assert.equal(sheet.rows[0][25], 'Tipo_Solicitud');
  assert.equal(sheet.rows[0][26], 'Cantidad_Entregada');
  assert.equal(sheet.rows[0][27], 'Cantidad_Solicitada_Proveedor');
  assert.equal(sheet.rows[0][28], 'Cantidad_Recibida_Proveedor');
  assert.equal(sheet.rows[0][29], 'Cantidad_Faltante_Cerrada');
  assert.equal(sheet.getMaxColumns(), 30);
  assert.deepEqual(JSON.parse(JSON.stringify(sheet.rows[1].slice(0, 20))), JSON.parse(JSON.stringify(oldRow)));
});

test('partial client receipts add only delivered units and close an unrecovered balance with justification', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'operador', rol: 'usuario' };
  const created = response(context.createRequest_({ items: [{
    idArticulo: 'CARG-USB', cantidad: 3, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana'
  }] }, session));
  const request = { idSolicitud: created.idSolicitud };
  context.updateRequestStatus_({ ...request, estado: 'Revisión de disponibilidad' }, session);
  context.updateRequestStatus_({ ...request, estado: 'Solicitada', proveedor: 'Proveedor Uno' }, session);

  assert.throws(() => context.receiveSupplierPartially_({
    ...request, cantidadesRecibidasEsperadas: [0], items: [{ indice: 0, cantidad: 4 }]
  }, session), /cantidades pendientes de proveedor invalidas/i);
  const partial = response(context.receiveSupplierPartially_({
    ...request, cantidadesRecibidasEsperadas: [0], items: [{ indice: 0, cantidad: 1 }]
  }, session));
  assert.equal(partial.estado, 'Recepción parcial');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 1);
  assert.throws(() => context.closeSupplierBalance_({
    ...request, justificacion: ''
  }, session), /motivo de cierre/i);

  const closed = response(context.closeSupplierBalance_({
    ...request, justificacion: 'Proveedor confirmó que no tiene disponibilidad'
  }, session));
  assert.equal(closed.estado, 'Cerrada');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 1);
  const stored = response(context.getRequests_({}, session)).data[0];
  assert.equal(stored.estado, 'Cerrada');
  assert.equal(stored.items[0].cantidadRecibidaProveedor, 1);
  assert.equal(stored.items[0].cantidadPendienteProveedor, 0);
  assert.equal(stored.items[0].cantidadFaltanteCerrada, 2);
  assert.match(stored.observaciones, /no tiene disponibilidad/);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), 2);
  assert.throws(() => context.receiveSupplierPartially_({
    ...request, cantidadesRecibidasEsperadas: [1], items: [{ indice: 0, cantidad: 1 }]
  }, session), /no está habilitada/i);
});

test('a supplier balance can be explicitly closed even when no units arrived', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'operador', rol: 'usuario' };
  const created = response(context.createRequest_({ items: [{
    idArticulo: 'CARG-USB', cantidad: 2, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana'
  }] }, session));
  const request = { idSolicitud: created.idSolicitud };
  context.updateRequestStatus_({ ...request, estado: 'Revisión de disponibilidad' }, session);
  context.updateRequestStatus_({ ...request, estado: 'Solicitada', proveedor: 'Proveedor Uno' }, session);
  const beforeClose = spreadsheet.getSheetByName('Registro de Movimientos').getLastRow();

  const closed = response(context.closeSupplierBalance_({
    ...request, justificacion: 'Proveedor informó que no había unidades'
  }, session));
  assert.equal(closed.estado, 'Cerrada');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), beforeClose);
  const stored = response(context.getRequests_({}, session)).data[0];
  assert.equal(stored.items[0].cantidadRecibidaProveedor, 0);
  assert.equal(stored.items[0].cantidadFaltanteCerrada, 2);
  assert.match(stored.observaciones, /no había unidades/);
});

test('request response summarizes accessory quantities across separate lines', () => {
  const { context } = createRuntime();
  const session = { usuario: 'solicitante', rol: 'usuario' };
  assert.throws(() => context.createRequest_({ items: [
    { idArticulo: 'CARG-USB', cantidad: 1, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana' },
    { idArticulo: 'CARG-USB', cantidad: 1, cliente: 'Cliente B', regional: 'Cali', entregadoA: 'Ana' }
  ] }, session), /regional/i);
  const created = response(context.createRequest_({ items: [
    { idArticulo: 'CARG-USB', cantidad: 7, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana' },
    { idArticulo: 'CARG-USB', cantidad: 5, cliente: 'Cliente B', regional: 'Bogota', entregadoA: 'Ana' },
    { idArticulo: 'CARG-USB', cantidad: 3, cliente: 'Cliente C', regional: 'Bogota', entregadoA: 'Ana' }
  ] }, session));
  const requests = response(context.getRequests_({}, session));

  assert.equal(requests.data.length, 1);
  assert.equal(requests.data[0].items.length, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(requests.data[0].resumenAccesorios)), [
    { nombre: 'Cargador USB', cantidad: 15 }
  ]);
});

test('registered or ordered requests can be annulled before receipt without inventory movements', () => {
  const { context, spreadsheet } = createRuntime();
  const session = { usuario: 'administrador', rol: 'admin' };
  const registered = response(context.createRequest_({ items: [{
    idArticulo: 'CARG-USB', cantidad: 3, cliente: 'Cliente A', regional: 'Bogota', entregadoA: 'Ana'
  }] }, session));
  const requestSheet = spreadsheet.getSheetByName('Solicitudes accesorios');
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');

  assert.throws(() => context.updateRequestStatus_({
    idSolicitud: registered.idSolicitud, estado: 'Anulada', justificacion: 'Motivo'
  }, { usuario: 'operador', rol: 'usuario' }), /Solo un administrador/);
  const cancelled = response(context.updateRequestStatus_({
    idSolicitud: registered.idSolicitud, estado: 'Anulada', justificacion: 'Solicitud duplicada'
  }, session));
  assert.equal(cancelled.estado, 'Anulada');
  assert.equal(requestSheet.rows[1][9], 'Anulada');
  assert.equal(requestSheet.rows[1][17], 'administrador');
  assert.equal(requestSheet.rows[1][24], 'Solicitud duplicada');
  assert.equal(movements.getLastRow(), 1);
  assert.throws(() => context.updateRequestStatus_({
    idSolicitud: registered.idSolicitud, estado: 'Solicitada', proveedor: 'Proveedor'
  }, session), /Transicion invalida/);

  const ordered = response(context.createRequest_({ items: [{
    idArticulo: 'CARG-USB', cantidad: 1, cliente: 'Cliente B', regional: 'Bogota', entregadoA: 'Luis'
  }] }, session));
  context.updateRequestStatus_({
    idSolicitud: ordered.idSolicitud, estado: 'Revisión de disponibilidad'
  }, session);
  context.updateRequestStatus_({
    idSolicitud: ordered.idSolicitud, estado: 'Solicitada', proveedor: 'Proveedor'
  }, session);
  context.updateRequestStatus_({ idSolicitud: ordered.idSolicitud, estado: 'Anulada', justificacion: 'Compra ya no requerida' }, session);

  const dashboard = response(context.getDashboard_(session));
  assert.equal(dashboard.data.solicitudesPorEstado.Anulada, 2);
  assert.equal(dashboard.data.solicitudesPendientes, 0);
  assert.equal(dashboard.data.comprasProveedorMes, 0);
  assert.equal(dashboard.data.valorComprasMes, null);
  assert.equal(movements.getLastRow(), 1);
});

test('legacy email trigger cleanup removes old triggers without creating new ones', () => {
  const { context } = createRuntime();
  const removed = [];
  const oldTrigger = { getHandlerFunction: () => 'procesarCorreosInventario' };
  const unrelatedTrigger = { getHandlerFunction: () => 'otraTarea' };
  context.ScriptApp = {
    getProjectTriggers: () => [oldTrigger, unrelatedTrigger],
    deleteTrigger: trigger => removed.push(trigger),
    newTrigger() { assert.fail('Manual-only setup must not create a trigger'); }
  };

  const result = context.desactivarProcesamientoAutomaticoCorreos();
  assert.deepEqual(removed, [oldTrigger]);
  assert.match(result, /desactivado/);
  assert.match(result, /1$/);
});

test('catalog write permissions are enforced for selected users on the server', () => {
  const { context } = createRuntime();
  const selected = { usuario: 'catalog-editor', rol: 'usuario' };
  const unselected = { usuario: 'operador', rol: 'usuario' };

  assert.equal(context.permissions_(selected).canManageCatalog, true);
  assert.equal(context.permissions_(unselected).canManageCatalog, false);
  assert.throws(() => context.createAccessory_({ idArticulo: 'CBL-1', descripcion: 'Cable', stockMinimo: 2 }, unselected), /permiso/i);
  assert.equal(response(context.createAccessory_({ idArticulo: 'CBL-1', descripcion: 'Cable', stockMinimo: 2, costoUnitario: 4500 }, selected)).status, 'success');
  assert.equal(context.inventorySheet_().getRange(3, 11).getValue(), 4500);
  assert.throws(() => context.updateAccessory_({ idArticulo: 'CBL-1', descripcion: 'Nuevo nombre' }, unselected), /permiso/i);
  assert.throws(() => context.updateAccessory_({ idArticulo: 'CBL-1', stockMinimo: -1 }, selected), /stock minimo invalido/i);
  assert.ok(context.inventorySheet_().validations.some(validation =>
    validation.column === 4 && validation.rule.minimum === 0 && validation.rule.allowInvalid === false));
  assert.ok(context.inventorySheet_().validations.some(validation =>
    validation.column === 8 && validation.rule.minimum === 0 && validation.rule.allowInvalid === false));
});

test('request quantity column rejects negative values in the spreadsheet', () => {
  const { context, spreadsheet } = createRuntime();

  context.requestSheet_();

  const requests = spreadsheet.getSheetByName(context.CONFIG.requestsSheet);
  assert.ok(requests.validations.some(validation =>
    validation.column === 9 && validation.rule.minimum === 1 && validation.rule.allowInvalid === false));
});

test('catalog initializes the cost column without overwriting existing inventory fields', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');
  inventory.rows[0] = inventory.rows[0].slice(0, 10);
  inventory.rows[1] = inventory.rows[1].slice(0, 10);

  const catalog = response(context.getCatalog_({ usuario: 'consulta', rol: 'usuario' }));
  assert.equal(inventory.getRange(1, 11).getValue(), 'Costo_Unitario_COP');
  assert.equal(catalog.data[0].costoUnitario, 0);
  assert.equal(inventory.getRange(1, 10).getValue(), 'Activo');
});

test('outgoing movements use the ledger when the inventory formula is stale', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName('Inventario accesorios');
  inventory.rows[1][3] = 3;
  inventory.formulaOverrides = { '2:7': 3 };
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 1, 14).setValues([[
    'previous-sale', new Date(), 'CARG-USB', 'Salida', 2, 'operador', 'Ana', 'Cliente A',
    'Bogota', 'Confirmado', '', '', '', ''
  ]]);

  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 3);
  assert.throws(() => context.registerMovement_({
    tipoMovimiento: 'Salida',
    items: [{ idArticulo: 'CARG-USB', cantidad: 2 }],
    distribution: [{ idArticulo: 'CARG-USB', cantidad: 2, cliente: 'Cliente B', regional: 'Bogota', usuario: 'Luis' }]
  }, { usuario: 'administrador', rol: 'admin' }), /Disponible según movimientos: 1/);
  assert.equal(movements.getLastRow(), 2);
});

test('inventory audit identifies the transaction that first made a SKU negative', () => {
  const { context, spreadsheet } = createRuntime();
  const movements = spreadsheet.getSheetByName('Registro de Movimientos');
  movements.getRange(2, 1, 1, 14).setValues([[
    'bad-sale', new Date(), 'CARG-USB', 'Salida', 1, 'operador', 'Ana', 'Cliente A',
    'Bogota', 'Confirmado', '', '', '', ''
  ]]);

  const audit = response(context.auditInventory_({ usuario: 'auditor', rol: 'usuario' }));
  assert.equal(audit.data.inconsistencias.length, 1);
  assert.equal(audit.data.inconsistencias[0].stockSegunMovimientos, -1);
  assert.equal(audit.data.inconsistencias[0].primerMovimientoNegativo.idTransaccion, 'bad-sale');
  assert.equal(audit.data.inconsistencias[0].primerMovimientoNegativo.saldoDespues, -1);
});

test('monthly expense report values accessories exclusively from current catalog costs', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'monthly-expense-admin';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'admin', rol: 'admin' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  const repairSheet = context.capRepairSheet_();
  repairSheet.getRange(2, 1, 2, context.CONFIG.capRepairHeaders.length).setValues([
    ['repair-1', new Date('2026-10-10T12:00:00Z'), '2026-10-12', 'Reparación', 'Ana', 'CAP', '', 'Salida a reparación', 'phone-1', '123456789012345', 'Modelo A', 'DISPLAY', '', 'admin'],
    ['repair-2', new Date('2026-10-11T12:00:00Z'), '2026-11-20', 'Reparación', 'Ana', 'CAP', '', 'Salida a reparación', 'phone-2', '123456789012346', 'Modelo B', 'DISPLAY', '', 'admin']
  ]);
  const saveRepairCost = post({
    action: 'guardar_costo_reparacion',
    danoReparacion: 'display',
    costoUnitario: 50000
  });
  assert.equal(saveRepairCost.status, 'success');
  assert.equal(post({
    action: 'guardar_costo_reparacion',
    danoReparacion: 'BATERIA',
    costoUnitario: 30000
  }).status, 'success');

  const history = context.equipmentHistorySheet_();
  history.getRange(2, 1, 4, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['history-1', new Date('2026-10-10T12:00:00Z'), 'phone-1', '', 'MOTO G22', '', 'Enviados CAP', 'admin', 'DISPLAY'],
    ['history-2', new Date('2026-10-11T12:00:00Z'), 'phone-2', '', 'Modelo B', '', 'Enviados CAP', 'admin', 'DISPLAY'],
    ['history-3', new Date('2026-10-25T12:00:00Z'), 'phone-3', '', 'Modelo C', '', 'Enviados CAP', 'admin', 'BATERIA'],
    ['history-4', new Date('2026-10-26T12:00:00Z'), 'phone-4', '', 'MOTO G22', '', 'Enviados CAP', 'admin', 'AUDIO']
  ]);
  history.getRange(6, 1, 4, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['history-5', new Date('2026-11-05T12:00:00Z'), 'phone-1', '', 'MOTO G22', 'Enviados CAP', 'Disponible', 'admin', ''],
    ['history-6', new Date('2026-11-20T12:00:00Z'), 'phone-3', '', 'Modelo C', 'Enviados CAP', 'Dañado', 'admin', ''],
    ['history-7', new Date('2026-11-25T12:00:00Z'), 'phone-4', '', 'MOTO G22', 'Enviados CAP', 'Despachado a puesto', 'admin', ''],
    ['history-8', new Date('2026-11-26T12:00:00Z'), 'phone-1', '', 'Modelo A', 'Disponible', 'Disponible', 'admin', '']
  ]);
  history.getRange(10, 1, 4, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['history-9', new Date('2026-11-03T12:00:00Z'), 'phone-5', '', 'MOTO E22', '', 'Enviados CAP', 'admin', 'DISPLAY'],
    ['history-10', new Date('2026-11-07T12:00:00Z'), 'phone-5', '', 'MOTO E22', 'Enviados CAP', 'Disponible', 'admin', ''],
    ['history-11', new Date('2026-11-04T12:00:00Z'), 'phone-6', '', 'MOTO E22', '', 'Enviados CAP', 'admin', 'DISPLAY'],
    ['history-12', new Date('2026-11-08T12:00:00Z'), 'phone-6', '', 'MOTO E22', 'Enviados CAP', 'Disponible', 'admin', '']
  ]);
  context.equipmentSheet_().getRange(2, 1, 4, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-1', new Date('2026-09-01T12:00:00Z'), 'MOTO G22', '', 'BUEN ESTADO', 'Disponible', 'admin', new Date('2026-11-05T12:00:00Z'), 'admin', '123456789012345', ''],
    ['phone-4', new Date('2026-09-01T12:00:00Z'), 'MOTO G22', '', 'BUEN ESTADO', 'Despachado a puesto', 'admin', new Date('2026-11-25T12:00:00Z'), 'admin', '543210987654321', ''],
    ['phone-5', new Date('2026-09-01T12:00:00Z'), 'MOTO E22', '', 'BUEN ESTADO', 'Disponible', 'admin', new Date('2026-11-07T12:00:00Z'), 'admin', '643210987654321', ''],
    ['phone-6', new Date('2026-09-01T12:00:00Z'), 'MOTO E22', '', 'BUEN ESTADO', 'Disponible', 'admin', new Date('2026-11-08T12:00:00Z'), 'admin', '743210987654321', '']
  ]);

  const requests = context.requestSheet_();
  const request = Array(context.CONFIG.requestHeaders.length).fill('');
  Object.assign(request, {
    0: 'request-1', 1: new Date('2026-10-01T12:00:00Z'), 6: 'CARG-USB',
    7: 'Cargador USB', 8: 4, 9: 'Recibida', 11: new Date('2026-10-15T12:00:00Z'),
    12: new Date('2026-10-16T12:00:00Z'), 19: 12000, 25: 'Comunicaciones', 27: 3, 28: 3
  });
  requests.getRange(2, 1, 1, context.CONFIG.requestHeaders.length).setValues([request]);
  const legacyRequest = Array(context.CONFIG.requestHeaders.length).fill('');
  Object.assign(legacyRequest, {
    0: 'request-legacy', 1: new Date('2026-10-02T12:00:00Z'), 6: 'CARG-USB',
    7: 'Cargador USB', 8: 2, 9: 'Recibida', 11: new Date('2026-10-18T12:00:00Z'),
    12: new Date('2026-10-19T12:00:00Z'), 25: 'Comunicaciones', 27: 2, 28: 2
  });
  requests.getRange(3, 1, 1, context.CONFIG.requestHeaders.length).setValues([legacyRequest]);
  const cancelledRequest = [...request];
  cancelledRequest[0] = 'request-cancelled';
  cancelledRequest[9] = 'Anulada';
  requests.getRange(4, 1, 1, context.CONFIG.requestHeaders.length).setValues([cancelledRequest]);
  const missingCostRequest = Array(context.CONFIG.requestHeaders.length).fill('');
  Object.assign(missingCostRequest, {
    0: 'request-no-cost', 1: new Date('2026-11-02T12:00:00Z'), 6: 'UNKNOWN-SKU',
    7: 'Artículo sin costo', 8: 2, 9: 'Recibida', 11: new Date('2026-11-15T12:00:00Z'),
    12: new Date('2026-11-16T12:00:00Z'), 25: 'Comunicaciones', 27: 2, 28: 2
  });
  requests.getRange(5, 1, 1, context.CONFIG.requestHeaders.length).setValues([missingCostRequest]);
  const pendingDecember = Array(context.CONFIG.requestHeaders.length).fill('');
  Object.assign(pendingDecember, {
    0: 'request-pending-december', 1: new Date('2026-12-19T12:00:00Z'), 6: 'POWERBANK',
    7: 'Powerbank', 8: 1, 9: 'Solicitada', 11: new Date('2026-12-20T12:00:00Z'),
    25: 'Comunicaciones', 27: 1
  });
  requests.getRange(6, 1, 1, context.CONFIG.requestHeaders.length).setValues([pendingDecember]);
  const receivedJanuary = Array(context.CONFIG.requestHeaders.length).fill('');
  Object.assign(receivedJanuary, {
    0: 'request-received-january', 1: new Date('2026-12-19T12:00:00Z'), 6: 'POWERBANK',
    7: 'Powerbank', 8: 3, 9: 'Cerrada', 11: new Date('2026-12-20T12:00:00Z'),
    12: new Date('2027-01-03T12:00:00Z'), 19: 5000, 25: 'Comunicaciones', 27: 3, 28: 3
  });
  requests.getRange(7, 1, 1, context.CONFIG.requestHeaders.length).setValues([receivedJanuary]);
  context.movementSheet_().getRange(2, 1, 2, context.CONFIG.movementHeaders.length).setValues([
    ['REC-request-received-january-dec', new Date('2026-12-28T12:00:00Z'), 'POWERBANK', 'Entrada', 1, 'admin', '', 'CAPMOVIL', 'Bogota', 'Confirmado', '', 'Recepcion parcial de solicitud request-received-january', '', 'Comunicaciones'],
    ['REC-request-received-january-jan', new Date('2027-01-03T12:00:00Z'), 'POWERBANK', 'Entrada', 2, 'admin', '', 'CAPMOVIL', 'Bogota', 'Confirmado', '', 'Recepcion parcial de solicitud request-received-january', '', 'Comunicaciones']
  ]);
  context.movementSheet_().getRange(4, 1, 1, context.CONFIG.movementHeaders.length).setValues([
    ['entry-cap-chargers', new Date('2026-10-21T12:00:00Z'), 'CARG-USB', 'Entrada', 2, 'admin', '', 'CAPMOVIL', 'Bogota', 'Confirmado', '', '', '', '']
  ]);
  context.movementSheet_().getRange(5, 1, 2, context.CONFIG.movementHeaders.length).setValues([
    ['sale-chargers-client', new Date('2026-10-22T12:00:00Z'), 'CARG-USB', 'Salida', 1, 'operador', 'Ana', 'Cliente A', 'Bogota', 'Confirmado', '', 'Entrega cliente', '', ''],
    ['adjustment-chargers-backup', new Date('2026-10-23T12:00:00Z'), 'CARG-USB', 'Ajuste negativo', 1, 'admin', '', '', 'Bogota', 'Confirmado', '', 'Reserva backup bodega', '', '']
  ]);
  context.inventorySheet_().getRange(3, 1, 3, 11).setValues([
    ['POWERBANK', 'Powerbank', 'Powerbank', 0, 0, 0, 0, 0, '', true, 100000],
    ['VID-G22', 'Vidrio templado', 'Vidrio templado MOTO G22', 0, 0, 0, 0, 0, '', true, 8000],
    ['VID-E22', 'Vidrio templado', 'Vidrio E22', 0, 0, 0, 0, 0, '', true, 3800]
  ]);
  const savedRequest = requests.getDataRange().getValues()[1];
  assert.equal(savedRequest[11] instanceof Date, true);
  assert.equal(savedRequest[27], 3);
  assert.equal(context.requestSupplierQuantity_(savedRequest), 3);

  const report = post({ action: 'obtener_gastos_mensuales' });
  assert.equal(report.status, 'success');
  assert.equal(report.data.permisos.puedeEditarCostosReparacion, true);
  assert.equal(report.data.meses.length, 4);
  assert.equal(post({ action: 'obtener_catalogo' }).data[0].stockInicial, 0);
  const october = report.data.meses.find(month => month.monthKey === '2026-10');
  const november = report.data.meses.find(month => month.monthKey === '2026-11');
  const december = report.data.meses.find(month => month.monthKey === '2026-12');
  const january = report.data.meses.find(month => month.monthKey === '2027-01');
  assert.deepEqual({
    mes: october.monthKey,
    reparaciones: october.reparaciones,
    accesorios: october.accesorios,
    total: october.total,
    reparacionesUnidades: october.reparacionesUnidades,
    accesoriosUnidades: october.accesoriosUnidades,
    vidriosPorReparacionUnidades: october.vidriosPorReparacionUnidades
  }, {
    mes: '2026-10',
    reparaciones: 0,
    accesorios: 175000,
    total: 175000,
    reparacionesUnidades: 0,
    accesoriosUnidades: 7,
    vidriosPorReparacionUnidades: 0
  });
  assert.equal(november.reparaciones, 180000);
  assert.equal(november.accesorios, 23600);
  assert.equal(november.total, 203600);
  assert.equal(november.reparacionesUnidades, 5);
  assert.equal(november.vidriosPorReparacionUnidades, 4);
  assert.equal(october.reparacionesUnidades, 0);
  assert.equal(november.reparacionesSinCosto, 1);
  assert.equal(december.accesorios, 100000);
  assert.equal(december.accesoriosUnidades, 1);
  assert.equal(january.accesorios, 200000);
  assert.equal(january.accesoriosUnidades, 2);
  assert.equal(report.data.detalle.find(item => item.referencia === 'DISPLAY' && item.categoria === 'reparacion').periodo, '2026-11');
  assert.equal(report.data.detalle.find(item => item.referencia === 'AUDIO').costoUnitario, null);
  assert.equal(report.data.detalle.filter(item => item.categoria === 'accesorio').reduce((total, item) => total + item.valorTotal, 0), 498600);
  assert.deepEqual(report.data.detalle
    .filter(item => item.idArticulo === 'CARG-USB')
    .map(item => [item.costoUnitario, item.valorTotal, item.fuenteCosto, item.origenGasto])
    .sort((first, second) => first[3].localeCompare(second[3])), [
    [25000, 50000, 'catalogo_actual', 'Entrada · CAPMOVIL'],
    [25000, 125000, 'catalogo_actual', 'Recepción histórica']
  ]);
  const chargerEntry = report.data.detalle.find(item =>
    item.idArticulo === 'CARG-USB' && item.origenGasto === 'Entrada · CAPMOVIL'
  );
  assert.equal(chargerEntry.movimientosContabilizados.reduce((total, movement) => total + movement.cantidad, 0), chargerEntry.cantidad);
  assert.equal(chargerEntry.movimientosContabilizados[0].idTransaccion, 'entry-cap-chargers');
  assert.deepEqual(chargerEntry.movimientosRelacionados.map(movement => movement.destino).sort(), [
    'Backup / reserva',
    'Cliente'
  ]);
  assert.equal(chargerEntry.movimientosRelacionados.every(movement => movement.esContextual), true);
  assert.deepEqual(report.data.detalle
    .filter(item => item.idArticulo === 'VID-G22')
    .map(item => [item.periodo, item.cantidad, item.valorTotal, item.origenGasto]), [
    ['2026-11', 2, 16000, 'Vidrio por reparación']
  ]);
  assert.deepEqual(report.data.detalle
    .filter(item => item.idArticulo === 'VID-E22')
    .map(item => [item.periodo, item.cantidad, item.valorTotal, item.origenGasto]), [
    ['2026-11', 2, 7600, 'Vidrio por reparación']
  ]);
  assert.equal(report.data.detalle.some(item => Object.hasOwn(item, 'equiposReparados')), false);
  assert.equal(report.data.detalle.find(item => item.idArticulo === 'UNKNOWN-SKU').cantidadSinCosto, 2);
  assert.equal(report.data.detalle.find(item => item.idArticulo === 'POWERBANK' && item.periodo === '2026-12').cantidad, 1);
  assert.equal(report.data.detalle.find(item => item.idArticulo === 'POWERBANK' && item.periodo === '2027-01').cantidad, 2);
  assert.equal(report.data.detalle.find(item => item.idArticulo === 'POWERBANK').costoUnitario, 100000);
  assert.deepEqual(report.data.accesoriosSinCosto.map(item => [item.idArticulo, item.unidades]), [['UNKNOWN-SKU', 2]]);
  assert.equal(report.data.costosReparacion.find(item => item.danoReparacion === 'DISPLAY').equiposDevueltos, 3);
  assert.equal(report.data.costosReparacion.find(item => item.danoReparacion === 'BATERIA').equiposDevueltos, 1);
  assert.equal(report.data.costosReparacion.find(item => item.danoReparacion === 'AUDIO').equiposDevueltos, 1);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.repairCostsSheet).getLastRow(), 3);
});

test('monthly expense report allows authenticated reads but restricts repair price changes to admins', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'monthly-expense-user';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));

  const report = post({ action: 'obtener_gastos_mensuales' });
  assert.equal(report.status, 'success');
  assert.equal(report.data.permisos.puedeEditarCostosReparacion, false);
  const denied = post({
    action: 'guardar_costo_reparacion',
    danoReparacion: 'DISPLAY',
    costoUnitario: 50000
  });
  assert.equal(denied.status, 'error');
  assert.match(denied.message, /Solo un administrador/);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.repairCostsSheet).getLastRow(), 1);
});

test('returned phones register by IMEI and retain state transition history', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'equipment-session-token';
  const session = JSON.stringify({ usuario: 'operador', rol: 'usuario' });
  sessionEntries.set(context.sessionKey_(token), session);
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));

  const created = post({
    action: 'registrar_equipo',
    fechaRecepcion: '2026-10-23',
    modelo: 'MOTO G23',
    imei: '354696572315130',
    ubicacionSam: 'BODEGA COMUNICACIONES',
    danoReparacion: 'BUEN ESTADO',
    estado: 'Disponible'
  });
  assert.equal(created.status, 'success');
  assert.equal(created.data.modelo, 'MOTO G23');
  assert.equal(created.data.fechaRecepcion, '2026-10-23');
  assert.equal(created.data.imei, '354696572315130');
  assert.equal(created.data.ubicacionSam, 'BODEGA COMUNICACIONES');
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);
  assert.equal(spreadsheet.getSheetByName('Registro de Movimientos').getLastRow(), 1);

  const duplicate = post({
    action: 'registrar_equipo', fechaRecepcion: '2026-10-23', modelo: 'MOTO G23',
    imei: '354696572315130', danoReparacion: 'BUEN ESTADO'
  });
  assert.match(duplicate.message, /IMEI/i);

  assert.equal(post({
    action: 'actualizar_estado_equipo', id: created.data.id, estado: 'Enviados CAP'
  }).status, 'success');
  assert.equal(post({
    action: 'actualizar_estado_equipo', id: created.data.id, estado: 'Disponible'
  }).status, 'success');
  const savedEquipment = post({ action: 'obtener_equipos' }).data[0];
  assert.equal(savedEquipment.estado, 'Disponible');
  assert.equal(savedEquipment.danoReparacion, 'BUEN ESTADO');
  assert.equal(savedEquipment.fechaRecepcion, '23/10/2026');
  assert.equal(savedEquipment.ubicacionSam, 'BODEGA COMUNICACIONES');
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  assert.equal(history.getLastRow(), 4);
  assert.equal(history.getRange(3, 6).getValue(), 'Disponible');
  assert.equal(history.getRange(3, 7).getValue(), 'Enviados CAP');
  assert.equal(history.getRange(3, 9).getValue(), 'BUEN ESTADO');
  assert.equal(history.getRange(4, 6).getValue(), 'Enviados CAP');
  assert.equal(history.getRange(4, 7).getValue(), 'Disponible');
});

test('SAMM dispatch reader separates approved, dispatched, cancelled, and other SOL states', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-read-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ puesto: 'Sucursal Norte', motivoServicio: 'Cambio por daño' }),
    samOtsRow({ ott: 'OTT - 101', sol: '15001', estadoSol: 'Anulado' }),
    samOtsRow({ ott: 'OTT - 102', sol: '15002', estadoOt: 'Recibido a Satisfaccion', estadoSol: 'Despachado' }),
    samOtsRow({ ott: 'OTT - 108', sol: '15002', estadoOt: 'Recibido a Satisfaccion', estadoSol: 'Despachado' }),
    samOtsRow({ ott: 'OTT - 103', sol: '15003', estadoSol: 'Finalizado' }),
    samOtsRow({ ott: 'OTT - 104', sol: '15004', estadoOt: 'Cancelada' }),
    samOtsRow({ ott: 'OTT - 105', sol: '15005', estadoOt: 'Recibido a Satisfaccion' }),
    samOtsRow({ ott: 'OTT - 106', sol: '15006', estadoOt: 'Aprobado' }),
    samOtsRow({ ott: 'OTT - 107', sol: '15007' })
  ]);
  const priorDispatch = context.equipmentDispatchSheet_();
  const priorDispatchRow = Array(context.CONFIG.equipmentDispatchHeaders.length).fill('');
  priorDispatchRow[0] = 'dispatch-existing';
  priorDispatchRow[4] = 'OTT - 107';
  priorDispatchRow[5] = '15007';
  priorDispatch.getRange(2, 1, 1, priorDispatchRow.length).setValues([priorDispatchRow]);
  context.equipmentSheet_().getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-available', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315130', 'BODEGA'],
    ['phone-damaged', '2026-10-01', 'MOTO G24', '', 'PANTALLA ROTA', 'Dañado', 'op', new Date(), 'op', '354696572315131', 'BODEGA']
  ]);

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_despachos_samm', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.deepEqual(result.data.aprobadas.map(item => item.ott), ['OTT - 100']);
  assert.equal(result.data.aprobadas[0].puesto, 'Sucursal Norte');
  assert.equal(result.data.aprobadas[0].motivoServicio, 'Cambio por daño');
  assert.deepEqual(result.data.despachadas.map(item => item.ott), ['OTT - 102', 'OTT - 108']);
  assert.equal(result.data.despachadas[0].fechaRegistro, '2026-10-20 09:00');
  assert.equal(result.data.despachadas[0].regional, 'Regional');
  assert.deepEqual(result.data.despachos.map(item => item.ott), ['OTT - 107']);
  assert.deepEqual(result.data.equiposDisponibles.map(item => item.imei), ['354696572315130']);
  assert.equal(result.data.analytics.solGestionadas, 1);
  assert.equal(result.data.analytics.solAbiertas, 2);
  assert.equal(result.data.analytics.promedioHistoricoDias, 5);
  assert.equal(result.data.despachadas[0].estadoSol, 'Despachado');
  assert.equal(result.data.historialDespachos.length, 2);
  assert.deepEqual(result.data.historialDespachos.map(item => item.sol), ['15002', '15007']);
  const dispatchHistoryExport = spreadsheet.getSheetByName(context.CONFIG.dispatchHistoryExportSheet);
  assert.deepEqual(Array.from(dispatchHistoryExport.getRange(1, 1, 1, context.CONFIG.dispatchHistoryExportHeaders.length).getValues()[0]),
    Array.from(context.CONFIG.dispatchHistoryExportHeaders));
  assert.equal(dispatchHistoryExport.getRange(2, 1).getValue(), '15002');
  assert.equal(context.CONFIG.dispatchHistoryExportHeaders.includes('OTT'), false);
  assert.equal(dispatchHistoryExport.getRange(3, 1).getValue(), '15007');
  assert.equal(dispatchHistoryExport.getLastRow(), 3);
  assert.equal(dispatchHistoryExport.frozenRows, 1);
});

test('SAMM dispatch reader excludes SOLs already dispatched in SAMM or managed in the app', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-managed-sol-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 100', sol: '15000' }),
    samOtsRow({ ott: 'OTT - 101', sol: '15000', estadoSol: 'Despachado' }),
    samOtsRow({ ott: 'OTT - 102', sol: '15001' }),
    samOtsRow({ ott: 'OTT - 103', sol: '15002' })
  ]);
  const dispatches = context.equipmentDispatchSheet_();
  const savedDispatch = Array(context.CONFIG.equipmentDispatchHeaders.length).fill('');
  savedDispatch[0] = 'dispatch-existing';
  savedDispatch[4] = 'OTT - 104';
  savedDispatch[5] = '15001';
  dispatches.getRange(2, 1, 1, savedDispatch.length).setValues([savedDispatch]);
  context.equipmentSheet_().getRange(2, 1, 1, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-available', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315130', 'BODEGA']
  ]);

  const result = post({ action: 'obtener_despachos_samm' });

  assert.equal(result.status, 'success');
  assert.deepEqual(result.data.aprobadas.map(record => record.ott), ['OTT - 103']);
  const samDispatched = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 100',
    sol: '15000',
    idEquipo: 'phone-available'
  });
  assert.equal(samDispatched.status, 'error');
  assert.match(samDispatched.message, /SOL ya figura como despachada/i);
  const appManaged = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 102',
    sol: '15001',
    idEquipo: 'phone-available'
  });
  assert.equal(appManaged.status, 'error');
  assert.match(appManaged.message, /SOL ya fue gestionada en la aplicación/i);
});

test('SAMM dispatch reader joins TEMP report fields to approved requests by OTT', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-temp-detail-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 34918', sol: '15000' }),
    samOtsRow({ ott: 'OTT - 34919', sol: '15001' })
  ]);
  writeSamOtsDetailReport(spreadsheet, [
    {
      ott: 'OTT - 34918',
      puesto: '3800031874 COORDINADORA D1',
      motivoServicio: 'Asignación de equipo de comunicación'
    },
    { ott: 'OTT - 34919', puesto: '', motivoServicio: 'Puesto alterno desde el motivo' }
  ]);

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_despachos_samm', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.data.aprobadas.length, 2);
  assert.equal(result.data.aprobadas[0].sol, '15000');
  assert.equal(result.data.aprobadas[0].puesto, '3800031874 COORDINADORA D1');
  assert.equal(result.data.aprobadas[0].motivoServicio, 'Asignación de equipo de comunicación');
  assert.equal(result.data.aprobadas[1].puesto, 'Puesto alterno desde el motivo');
  assert.equal(result.data.detallesOttCount, 2);
  assert.equal(result.data.detallesOttCoincidencias, 2);
});

test('weekly SAMM imports preserve pending requests and their TEMP details', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-weekly-import-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = () => response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_despachos_samm', token }) }
  }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 34918', sol: '15000' })
  ]);
  writeSamOtsDetailReport(spreadsheet, [{
    ott: 'OTT - 34918',
    puesto: 'Sucursal anterior',
    motivoServicio: 'Solicitud anterior'
  }]);

  assert.deepEqual(post().data.aprobadas.map(record => record.ott), ['OTT - 34918']);

  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 34919', sol: '15001' })
  ]);
  writeSamOtsDetailReport(spreadsheet, [{
    ott: 'OTT - 34919',
    puesto: 'Sucursal nueva',
    motivoServicio: 'Solicitud nueva'
  }]);
  const weeklyResult = post();
  assert.deepEqual(weeklyResult.data.aprobadas.map(record => record.ott), [
    'OTT - 34918', 'OTT - 34919'
  ]);
  assert.equal(weeklyResult.data.aprobadas[0].puesto, 'Sucursal anterior');
  assert.equal(weeklyResult.data.aprobadas[1].puesto, 'Sucursal nueva');

  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 34918', sol: '15000', estadoSol: 'Finalizado' }),
    samOtsRow({ ott: 'OTT - 34920', sol: '15002' })
  ]);
  writeSamOtsDetailReport(spreadsheet, [{
    ott: 'OTT - 34920',
    puesto: 'Sucursal más reciente',
    motivoServicio: 'Solicitud reciente'
  }]);
  const updatedResult = post();
  assert.deepEqual(updatedResult.data.aprobadas.map(record => record.ott), [
    'OTT - 34919', 'OTT - 34920'
  ]);
  assert.equal(updatedResult.data.aprobadas[0].puesto, 'Sucursal nueva');
  assert.equal(updatedResult.data.aprobadas[1].puesto, 'Sucursal más reciente');

  const storedRows = spreadsheet.getSheetByName(context.CONFIG.samOtsHistorySheet)
    .getDataRange().getValues();
  assert.equal(storedRows.length, 4);
  assert.equal(storedRows.find(row => row[0] === 'OTT - 34918')[11], 'Finalizado');
});

test('SAMM dispatch reader imports repeated report tables and keeps the latest OTT/SOL values', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-repeated-table-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const source = writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 34918', sol: '15000' })
  ]);
  const updatedRow = samOtsRow({
    ott: 'OTT - 34918',
    sol: '15000',
    estadoOt: 'Recibido a Satisfaccion',
    estadoSol: 'Despachado'
  });
  updatedRow[2] = 'Cliente actualizado';
  updatedRow[6] = 'Regional nueva';
  source.getRange(25, 1, 2, 23).setValues([
    source.getRange(1, 1, 1, 23).getValues()[0],
    updatedRow
  ]);

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_despachos_samm', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.data.aprobadas.length, 0);
  assert.equal(result.data.despachadas[0].cliente, 'Cliente actualizado');
  assert.equal(result.data.despachadas[0].regional, 'Regional nueva');
  const history = spreadsheet.getSheetByName(context.CONFIG.samOtsHistorySheet);
  assert.equal(history.getLastRow(), 2);
  assert.equal(history.getRange(2, 3).getValue(), 'Cliente actualizado');
  assert.equal(history.getRange(2, 12).getValue(), 'Despachado');
  const exportSheet = spreadsheet.getSheetByName(context.CONFIG.dispatchHistoryExportSheet);
  assert.equal(exportSheet.getRange(2, 1).getValue(), '15000');
  assert.equal(exportSheet.getRange(2, 2).getValue(), 'Regional nueva');
});

test('SAMM dispatch analytics summarizes monthly percentages, regional SOLs, management time, and app users', () => {
  const { context } = createRuntime();
  const records = [
    {
      ott: 'OTT-1', sol: '100', regional: 'Centro', estadoOt: 'Aprobada', estadoSol: 'Aprobado',
      fechaRegistro: '2026-10-01 10:00', fechaRegistroRaw: '2026-10-01 10:00',
      fechaCierre: '', fechaCierreRaw: '', diasGestion: ''
    },
    {
      ott: 'OTT-2', sol: '200', regional: 'Centro', estadoOt: 'Recibido a Satisfacción', estadoSol: 'Despachado',
      fechaRegistro: '2026-10-09 10:00', fechaRegistroRaw: '2026-10-09 10:00',
      fechaCierre: '2026-10-10 10:00', fechaCierreRaw: '2026-10-10 10:00', diasGestion: '-46335'
    },
    {
      ott: 'OTT-2-extra', sol: '200', regional: 'Centro', estadoOt: 'Aprobada', estadoSol: 'Aprobado',
      fechaCierre: '', fechaCierreRaw: '', diasGestion: ''
    },
    {
      ott: 'OTT-3', sol: '300', regional: 'Oriente', estadoOt: 'Recibido a Satisfacción', estadoSol: 'Despachado',
      fechaCierre: 'sin fecha válida', fechaCierreRaw: 'sin fecha válida', diasGestion: '20'
    },
    {
      ott: 'OTT-4', sol: '400', regional: 'Oriente', estadoOt: 'Aprobada', estadoSol: 'Aprobado',
      fechaRegistro: '2026-11-09 12:00', fechaRegistroRaw: '2026-11-09 12:00',
      fechaCierre: '', fechaCierreRaw: '', diasGestion: ''
    },
    {
      ott: 'OTT-4-extra', sol: '400', regional: 'Oriente', estadoOt: 'Aprobada', estadoSol: 'Aprobado',
      fechaRegistro: '2026-11-10 12:00', fechaRegistroRaw: '2026-11-10 12:00',
      fechaCierre: '', fechaCierreRaw: '', diasGestion: ''
    },
    {
      ott: 'OTT-6', sol: '600', regional: 'Norte', estadoOt: 'Recibido a Satisfacción', estadoSol: 'Despachado',
      fechaCierre: 'fecha ilegible', fechaCierreRaw: 'fecha ilegible', diasGestion: '25'
    },
    {
      ott: 'OTT-7', sol: '700', regional: 'Norte', estadoOt: 'Recibido a Satisfacción', estadoSol: 'Despachado',
      fechaRegistro: '2026-11-10 08:00', fechaRegistroRaw: '2026-11-10 08:00',
      fechaCierre: '2026-11-12 08:00', fechaCierreRaw: '2026-11-12 08:00', diasGestion: '-46335'
    },
    {
      ott: 'OTT-8', sol: '800', regional: 'Norte', estadoOt: 'Recibido a Satisfacción',
      estadoSol: 'Recibido a Satisfaccion', fechaRegistro: '2026-11-09 08:00',
      fechaRegistroRaw: '2026-11-09 08:00', fechaCierre: '2026-11-12 08:00',
      fechaCierreRaw: '2026-11-12 08:00', diasGestion: '-46335'
    },
    {
      ott: 'OTT-9', sol: '900', regional: 'Norte', estadoOt: 'Recibido a Satisfacción',
      estadoSol: 'Recibido a Satisfaccion', fechaRegistro: '2026-11-15 08:00',
      fechaRegistroRaw: '2026-11-15 08:00', fechaCierre: '2026-11-12 08:00',
      fechaCierreRaw: '2026-11-12 08:00', diasGestion: '3'
    },
    {
      ott: 'OTT-5', sol: '500', regional: 'Centro', estadoOt: 'Anulada', estadoSol: 'Aprobado',
      fechaRegistro: '2026-10-01 10:00', fechaRegistroRaw: '2026-10-01 10:00',
      fechaCierre: '', fechaCierreRaw: '', diasGestion: ''
    }
  ];
  const appDispatches = [
    {
      ott: 'OTT-2', sol: '200', fechaRegistroApp: new Date('2026-10-10T09:00:00'), registradoPor: 'Ana'
    },
    {
      ott: 'OTT-2-extra', sol: '200', fechaRegistroApp: new Date('2026-10-10T10:00:00'), registradoPor: 'Beto'
    },
    {
      ott: 'OTT-3', sol: '300', fechaDespacho: new Date('2026-11-12T10:00:00'),
      fechaRegistroApp: new Date('2026-11-12T11:00:00'), registradoPor: 'Ana'
    },
    { ott: 'OTT-1', sol: '100', registradoPor: '' }
  ];

  const analytics = JSON.parse(JSON.stringify(
    context.summarizeSamOtsDispatchAnalytics_(records, appDispatches, new Date('2026-11-12T12:01:00.000Z'))
  ));

  assert.equal(analytics.solRegistradas, 8);
  assert.equal(analytics.solGestionadas, 4);
  assert.equal(analytics.solAbiertas, 2);
  assert.equal(analytics.promedioHistoricoDias, 22.5);
  assert.equal(analytics.casosPromedioHistorico, 2);
  assert.deepEqual(analytics.porcentajesMensuales.map(item => [item.mes, item.solicitudes]), [
    ['2026-10', 1],
    ['2026-11', 2],
    ['Sin fecha', 1]
  ]);
  assert.deepEqual(analytics.promedioMensual.map(item => [item.mes, item.promedioDias, item.casos]), [
    ['2026-10', 42, 1],
    ['2026-11', 3, 1]
  ]);
  assert.ok(Math.abs(analytics.porcentajesMensuales[0].porcentaje - 25) < 0.001);
  assert.ok(Math.abs(analytics.porcentajesMensuales[1].porcentaje - 50) < 0.001);
  assert.ok(Math.abs(analytics.porcentajesMensuales[2].porcentaje - 25) < 0.001);
  assert.deepEqual(analytics.solPorRegional.map(item => [item.regional, item.solAbiertas, item.solDespachadas]), [
    ['Centro', 1, 1],
    ['Norte', 0, 2],
    ['Oriente', 1, 1]
  ]);
  assert.deepEqual(analytics.solPorUsuario, [
    {
      usuario: 'josue.perez',
      sols: 44,
      solicitudes: [
        '14094', '14136', '14137', '14272', '14274', '14276', '14279', '14286',
        '14300', '14306', '14389', '14393', '14409', '14413', '14414', '14445',
        '14468', '14470', '14474', '14570', '14662', '14752', '14758', '14780',
        '14783', '14835', '14846', '14850', '14857', '14860', '14862', '14921',
        '14924', '14925', '14931', '14933', '14934', '14949', '14989', '14999',
        '15008', '15009', '15011', '15017'
      ]
    },
    { usuario: 'Ana', sols: 2, solicitudes: ['200', '300'] }
  ]);
});

test('SAMM analytics adds historical resolver SOLs once and preserves app session attribution', () => {
  const { context } = createRuntime();
  const analytics = context.summarizeSamOtsDispatchAnalytics_([], [{
    ott: 'OTT-14393',
    sol: '14393',
    registradoPor: 'Ana',
    fechaRegistroApp: new Date('2026-10-10T09:00:00')
  }]);
  const users = Object.fromEntries(analytics.solPorUsuario.map(entry => [entry.usuario, entry]));

  assert.equal(users['josue.perez'].sols, 43);
  assert.equal(users['josue.perez'].solicitudes.length, 43);
  assert.ok(!users['josue.perez'].solicitudes.includes('14393'));
  assert.deepEqual(Array.from(users.Ana.solicitudes), ['14393']);
});

test('SAMM analytics parses padded AM times and computes the full registration-to-close period', () => {
  const { context } = createRuntime();
  const period = context.samOtsManagementPeriod_({
    fechaRegistro: '13/11/2026 010:08:00 AM',
    fechaRegistroRaw: '13/11/2026 010:08:00 AM',
    fechaCierre: '07/12/2026 17:55',
    fechaCierreRaw: '07/12/2026 17:55'
  });

  assert.ok(period);
  assert.equal(period.days, 24);
});

test('SAMM open management age uses calendar days through the reference date', () => {
  const { context } = createRuntime();
  const period = context.samOtsManagementPeriod_({
    fechaRegistro: '2026-10-01 12:00',
    fechaRegistroRaw: '2026-10-01 12:00',
    fechaCierre: '',
    fechaCierreRaw: ''
  }, new Date('2026-12-12T12:01:00.000Z'));

  assert.ok(period);
  assert.equal(period.days, 72);
});

test('SAMM dispatch sheet adds report columns without changing existing dispatch rows', () => {
  const { context, spreadsheet } = createRuntime();
  const sheet = spreadsheet.insertSheet(context.CONFIG.equipmentDispatchesSheet);
  const legacyHeaders = context.CONFIG.equipmentDispatchHeaders.slice(0, 19);
  const legacyRow = Array(legacyHeaders.length).fill('');
  legacyRow[0] = 'dispatch-existing';
  legacyRow[4] = 'OTT - old';
  legacyRow[5] = '14999';
  sheet.getRange(1, 1, 1, legacyHeaders.length).setValues([legacyHeaders]);
  sheet.getRange(2, 1, 1, legacyRow.length).setValues([legacyRow]);

  const migrated = context.equipmentDispatchSheet_();

  assert.deepEqual(
    Array.from(migrated.getRange(1, 1, 1, context.CONFIG.equipmentDispatchHeaders.length).getValues()[0]),
    Array.from(context.CONFIG.equipmentDispatchHeaders)
  );
  assert.deepEqual(
    Array.from(migrated.getRange(2, 1, 1, legacyRow.length).getValues()[0]),
    legacyRow
  );
});

test('SAMM dispatch registration archives only an available phone and preserves its dispatch record', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-save-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ fechaCierre: '25/10/2026 10:00:00 AM', puesto: 'Sucursal Norte' })
  ]);
  const equipment = context.equipmentSheet_();
  equipment.getRange(2, 1, 3, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-available', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315130', 'BODEGA'],
    ['phone-damaged', '2026-10-01', 'MOTO G24', '', 'PANTALLA ROTA', 'Dañado', 'op', new Date(), 'op', '354696572315131', 'BODEGA'],
    ['phone-second', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315132', 'BODEGA']
  ]);

  const result = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 100',
    sol: '15000',
    idEquipo: 'phone-available',
    idLote: 'batch-2026-12-15',
    fechaLote: '2026-12-15',
    linea: 'Tiene'
  });

  assert.equal(result.status, 'success');
  assert.equal(result.data.imei, '354696572315130');
  const dispatches = spreadsheet.getSheetByName(context.CONFIG.equipmentDispatchesSheet);
  assert.equal(dispatches.getLastRow(), 2);
  assert.equal(dispatches.getRange(2, 3).getValue(), '2026-10');
  assert.equal(dispatches.getRange(2, 5).getValue(), 'OTT - 100');
  assert.equal(dispatches.getRange(2, 16).getValue(), '354696572315130');
  assert.equal(dispatches.getRange(2, 20).getValue(), 'batch-2026-12-15');
  assert.equal(dispatches.getRange(2, 21).getValue(), '2026-12-15');
  assert.equal(dispatches.getRange(2, 22).getValue(), 'Tiene');
  assert.equal(dispatches.getRange(2, 23).getValue(), 'Sucursal Norte');
  const dispatchHistoryExport = spreadsheet.getSheetByName(context.CONFIG.dispatchHistoryExportSheet);
  assert.equal(dispatchHistoryExport.getRange(2, 1).getValue(), '15000');
  assert.equal(equipment.rows.some(row => row[0] === 'phone-available'), false);
  assert.equal(equipment.rows.some(row => row[0] === 'phone-damaged'), true);
  assert.equal(equipment.rows.some(row => row[0] === 'phone-second'), true);

  const archive = spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet);
  assert.equal(archive.getRange(2, 6).getValue(), 'Despachado a puesto');
  assert.equal(archive.getRange(2, 13).getValue(), 'Enviados a puesto');
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  assert.equal(history.getRange(2, 7).getValue(), 'Despachado a puesto');
  assert.match(history.getRange(2, 9).getValue(), /OTT - 100/);
  const duplicate = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 100',
    sol: '15000',
    idEquipo: 'phone-second'
  });
  assert.equal(duplicate.status, 'error');
  assert.match(duplicate.message, /ya fue gestionada en la aplicación/i);
  assert.equal(dispatches.getLastRow(), 2);

  const refreshed = post({ action: 'obtener_despachos_samm' });
  assert.equal(refreshed.status, 'success');
  assert.equal(refreshed.data.despachos[0].idLote, 'batch-2026-12-15');
  assert.equal(refreshed.data.despachos[0].linea, 'Tiene');
  assert.equal(refreshed.data.despachos[0].puesto, 'Sucursal Norte');
});

test('SAMM dispatch batch registers equipment under one report and keeps each position', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-batch-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 100', sol: '15000', puesto: 'Sucursal Norte' }),
    samOtsRow({ ott: 'OTT - 101', sol: '15000', puesto: 'Sucursal Sur' })
  ]);
  context.equipmentSheet_().getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-first', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315130', 'BODEGA'],
    ['phone-second', '2026-10-01', 'MOTO G24', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315131', 'BODEGA']
  ]);

  const result = post({
    action: 'registrar_despachos_samm',
    idLote: 'batch-2026-12-15',
    fechaLote: '2026-12-15',
    asignaciones: [
      { ott: 'OTT - 100', sol: '15000', idEquipo: 'phone-first', puesto: 'Sucursal Norte' },
      { ott: 'OTT - 101', sol: '15000', idEquipo: 'phone-second', puesto: 'Sucursal Sur' }
    ]
  });

  assert.equal(result.status, 'success');
  assert.deepEqual(result.data.resultados.map(item => item.status), ['success', 'success']);
  const dispatches = spreadsheet.getSheetByName(context.CONFIG.equipmentDispatchesSheet);
  assert.equal(dispatches.getLastRow(), 3);
  assert.deepEqual(dispatches.getRange(2, 20, 2, 1).getValues(), [
    ['batch-2026-12-15'],
    ['batch-2026-12-15']
  ]);
  assert.deepEqual(dispatches.getRange(2, 23, 2, 1).getValues(), [
    ['Sucursal Norte'],
    ['Sucursal Sur']
  ]);
});

test('SAMM dispatch reader fills missing saved positions from the matching OT history', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-position-fallback-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 100', sol: '15000', puesto: 'Sucursal Norte' })
  ]);
  const dispatches = context.equipmentDispatchSheet_();
  const savedDispatch = Array(context.CONFIG.equipmentDispatchHeaders.length).fill('');
  savedDispatch[0] = 'dispatch-existing';
  savedDispatch[4] = 'OTT - 100';
  savedDispatch[5] = '15000';
  savedDispatch[19] = 'batch-existing';
  savedDispatch[20] = '2026-12-15';
  savedDispatch[22] = '';
  dispatches.getRange(2, 1, 1, savedDispatch.length).setValues([savedDispatch]);

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_despachos_samm', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.data.despachos[0].puesto, 'Sucursal Norte');
});

test('SAMM dispatch registration rejects cancelled or non-approved requests and unavailable phones', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'samm-dispatch-reject-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  writeSamOtsSource(spreadsheet, context.CONFIG.samOtsSheet, [
    samOtsRow({ ott: 'OTT - 100', sol: '15000', estadoSol: 'Anulado' }),
    samOtsRow({ ott: 'OTT - 101', sol: '15001', estadoSol: 'Finalizado' }),
    samOtsRow({ ott: 'OTT - 102', sol: '15002', estadoOt: 'Recibido a Satisfaccion' }),
    samOtsRow({ ott: 'OTT - 103', sol: '15003' })
  ]);
  context.equipmentSheet_().getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-available', '2026-10-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '354696572315130', 'BODEGA'],
    ['phone-damaged', '2026-10-01', 'MOTO G24', '', 'PANTALLA ROTA', 'Dañado', 'op', new Date(), 'op', '354696572315131', 'BODEGA']
  ]);

  const cancelled = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 100',
    sol: '15000',
    idEquipo: 'phone-available'
  });
  const nonApproved = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 101',
    sol: '15001',
    idEquipo: 'phone-available'
  });
  const unavailable = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 103',
    sol: '15003',
    idEquipo: 'phone-damaged'
  });
  const alreadyManaged = post({
    action: 'registrar_despacho_samm',
    ott: 'OTT - 102',
    sol: '15002',
    idEquipo: 'phone-available'
  });
  assert.equal(cancelled.status, 'error');
  assert.equal(nonApproved.status, 'error');
  assert.equal(unavailable.status, 'error');
  assert.equal(alreadyManaged.status, 'error');
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentSheet).getLastRow(), 3);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentDispatchesSheet).getLastRow(), 1);
});

test('changing a good phone to damaged requires and saves its damage or repair details', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'phone-damage-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  const created = post({
    action: 'registrar_equipo',
    fechaRecepcion: '2026-10-30',
    modelo: 'MOTO G23',
    imei: '111111111111111',
    danoReparacion: 'BUEN ESTADO',
    estado: 'Disponible'
  });

  const missingDamage = post({
    action: 'actualizar_estado_equipo',
    id: created.data.id,
    estado: 'Dañado'
  });
  assert.equal(missingDamage.status, 'error');
  assert.match(missingDamage.message, /daño o la reparación/i);

  const updated = post({
    action: 'actualizar_estado_equipo',
    id: created.data.id,
    estado: 'Dañado',
    danoReparacion: 'Pantalla rota'
  });
  assert.equal(updated.status, 'success');
  const savedEquipment = post({ action: 'obtener_equipos' }).data[0];
  assert.equal(savedEquipment.estado, 'Dañado');
  assert.equal(savedEquipment.danoReparacion, 'Pantalla rota');
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  assert.equal(history.getRange(3, 9).getValue(), 'Pantalla rota');
  assert.equal(post({
    action: 'actualizar_estado_equipo', id: created.data.id, estado: 'Enviados CAP'
  }).status, 'success');
  assert.equal(history.getRange(4, 9).getValue(), 'Pantalla rota');
});

test('existing cellphone history sheets gain the CAP reason column without changing past rows', () => {
  const { context, spreadsheet } = createRuntime();
  const oldHeaders = Array.from(context.CONFIG.equipmentHistoryHeaders).slice(0, 8);
  const history = spreadsheet.insertSheet(context.CONFIG.equipmentHistorySheet);
  history.getRange(1, 1, 1, oldHeaders.length).setValues([oldHeaders]);
  history.getRange(2, 1, 1, oldHeaders.length).setValues([
    ['existing-event', new Date('2026-10-30T12:00:00Z'), 'phone-1', '', 'MOTO G23', 'Disponible', 'Enviados CAP', 'op']
  ]);

  context.equipmentHistorySheet_();

  assert.equal(history.getRange(1, 9).getValue(), 'Motivo');
  assert.equal(history.getRange(2, 1).getValue(), 'existing-event');
  assert.equal(history.getRange(2, 7).getValue(), 'Enviados CAP');
});

test('cellphone batch registration writes multiple unique IMEIs in one request', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'phone-batch-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  const items = [
    { fechaRecepcion: '2026-10-30', modelo: 'MOTO G23', imei: '111111111111111', ubicacionSam: 'BODEGA', danoReparacion: 'BUEN ESTADO', estado: 'Disponible' },
    { fechaRecepcion: '2026-10-30', modelo: 'MOTO G24', imei: '222222222222222', ubicacionSam: 'PUESTO 4', danoReparacion: 'PANTALLA ROTA', estado: 'Dañado' }
  ];

  const result = post({ action: 'registrar_equipos_lote', items });
  assert.equal(result.status, 'success');
  assert.equal(result.count, 2);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentSheet).getLastRow(), 3);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet).getLastRow(), 3);
  assert.equal(post({ action: 'registrar_equipos_lote', items }).status, 'error');
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentSheet).getLastRow(), 3);
});

test('bulk cellphone status change records a separate KPI trace for each selected device', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'phone-bulk-state-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  const created = post({
    action: 'registrar_equipos_lote',
    items: [
      { fechaRecepcion: '2026-10-30', modelo: 'MOTO G23', imei: '111111111111111', danoReparacion: 'BUEN ESTADO', estado: 'Disponible' },
      { fechaRecepcion: '2026-10-30', modelo: 'MOTO G24', imei: '222222222222222', danoReparacion: 'PANTALLA ROTA', estado: 'Dañado' }
    ]
  });

  const changed = post({
    action: 'actualizar_estados_equipos',
    ids: created.ids,
    estado: 'Enviados CAP'
  });
  assert.equal(changed.status, 'success');
  assert.equal(changed.updated, 2);
  assert.deepEqual(post({ action: 'obtener_equipos' }).data.map(item => item.estado), ['Enviados CAP', 'Enviados CAP']);
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  assert.equal(history.getLastRow(), 5);
  assert.equal(history.getRange(4, 6).getValue(), 'Disponible');
  assert.equal(history.getRange(4, 7).getValue(), 'Enviados CAP');
  assert.equal(history.getRange(4, 9).getValue(), 'BUEN ESTADO');
  assert.equal(history.getRange(5, 6).getValue(), 'Dañado');
  assert.equal(history.getRange(5, 7).getValue(), 'Enviados CAP');
  assert.equal(history.getRange(5, 9).getValue(), 'PANTALLA ROTA');

  const available = post({ action: 'actualizar_estados_equipos', ids: created.ids, estado: 'Disponible' });
  assert.equal(available.status, 'success');
  assert.equal(available.updated, 2);
  assert.deepEqual(post({ action: 'obtener_equipos' }).data.map(item => item.danoReparacion), ['BUEN ESTADO', 'BUEN ESTADO']);

  const dispatched = post({ action: 'actualizar_estados_equipos', ids: created.ids, estado: 'Despachado a puesto' });
  assert.equal(dispatched.status, 'success');
  assert.equal(dispatched.updated, 2);
  assert.equal(post({ action: 'obtener_equipos' }).data.length, 0);
  const archive = spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet);
  assert.deepEqual(archive.getRange(archive.getLastRow() - 1, 13, 2, 1).getValues().flat(), [
    'Enviados a puesto', 'Enviados a puesto'
  ]);

  const reRegistered = post({
    action: 'registrar_equipo',
    fechaRecepcion: '2026-11-03',
    modelo: 'MOTO G23',
    imei: '111111111111111',
    danoReparacion: 'PANTALLA ROTA',
    estado: 'Dañado'
  });
  assert.equal(reRegistered.status, 'success');
  assert.equal(post({ action: 'obtener_equipos' }).data[0].imei, '111111111111111');

});

test('equipment sheet initializer creates sheets and preserves rows without a disposition archive trigger', () => {
  const { context, spreadsheet, scheduledTriggers } = createRuntime();

  assert.match(context.inicializarHojasEquipos(), /inicializadas/);
  const equipment = spreadsheet.getSheetByName(context.CONFIG.equipmentSheet);
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  assert.deepEqual(Array.from(equipment.getRange(1, 1, 1, context.CONFIG.equipmentHeaders.length).getValues()[0]), Array.from(context.CONFIG.equipmentHeaders));
  assert.deepEqual(Array.from(history.getRange(1, 1, 1, context.CONFIG.equipmentHistoryHeaders.length).getValues()[0]), Array.from(context.CONFIG.equipmentHistoryHeaders));

  equipment.getRange(2, 1).setValue('existing-equipment');
  context.inicializarHojasEquipos();
  assert.equal(equipment.getRange(2, 1).getValue(), 'existing-equipment');
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet).getRange(1, 1).getValue(), 'ID_Equipo');
  assert.equal(scheduledTriggers.length, 0);
});

test('existing equipment sheet gains SAM location column without changing stored rows', () => {
  const { context, spreadsheet } = createRuntime();
  const equipment = spreadsheet.insertSheet(context.CONFIG.equipmentSheet);
  const oldHeaders = Array.from(context.CONFIG.equipmentHeaders).slice(0, 10);
  oldHeaders[3] = 'Serial';
  equipment.getRange(1, 1, 1, oldHeaders.length).setValues([oldHeaders]);
  equipment.getRange(2, 1, 1, oldHeaders.length).setValues([[
    'existing-id', '2026-10-23', 'MOTO G23', '', 'BUEN ESTADO', 'Bodega Comunicaciones',
    'operador', new Date(), 'operador', '354696572315130'
  ]]);

  context.equipmentSheet_();

  assert.equal(equipment.getRange(1, 4).getValue(), 'Dato legado');
  assert.equal(equipment.hiddenColumns.has(4), true);
  assert.equal(equipment.getRange(1, 11).getValue(), 'Ubicacion_SAM');
  assert.equal(equipment.getRange(2, 1).getValue(), 'existing-id');
  assert.equal(equipment.getRange(2, 10).getValue(), '354696572315130');
});

test('manual cellphone deletion is admin-only and keeps an archive copy', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const equipment = context.equipmentSheet_();
  equipment.getRange(2, 1, 1, context.CONFIG.equipmentHeaders.length).setValues([[
    'phone-delete-1', '2026-10-23', 'MOTO G23', '', 'BUEN ESTADO', 'Bodega Comunicaciones',
    'operador', new Date(), 'operador', '354696572315130', 'BODEGA'
  ]]);
  const operatorToken = 'phone-delete-operator';
  const adminToken = 'phone-delete-admin';
  sessionEntries.set(context.sessionKey_(operatorToken), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  sessionEntries.set(context.sessionKey_(adminToken), JSON.stringify({ usuario: 'admin', rol: 'admin' }));
  const post = (token, payload) => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));

  assert.match(post(operatorToken, { action: 'eliminar_equipo', id: 'phone-delete-1' }).message, /administrador/i);
  assert.equal(post(adminToken, { action: 'eliminar_equipo', id: 'phone-delete-1' }).status, 'success');
  assert.equal(equipment.getLastRow(), 1);
  const archive = spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet);
  assert.equal(archive.getRange(2, 1).getValue(), 'phone-delete-1');
  assert.equal(archive.getRange(2, 13).getValue(), 'Eliminación manual');
});

test('existing cellphone archive migrates the Serial header and preserves its data', () => {
  const { context, spreadsheet } = createRuntime();
  const archive = spreadsheet.insertSheet(context.CONFIG.equipmentArchiveSheet);
  const oldHeaders = Array.from(context.CONFIG.equipmentArchiveHeaders);
  oldHeaders[3] = 'Serial';
  archive.getRange(1, 1, 1, oldHeaders.length).setValues([oldHeaders]);
  const oldRow = Array(oldHeaders.length).fill('');
  oldRow[0] = 'archived-phone';
  oldRow[3] = 'legacy-serial-value';
  archive.getRange(2, 1, 1, oldRow.length).setValues([oldRow]);

  context.inicializarHojasEquipos();

  assert.equal(archive.getRange(1, 4).getValue(), 'Dato legado');
  assert.equal(archive.getRange(2, 4).getValue(), 'legacy-serial-value');
  assert.equal(archive.hiddenColumns.has(4), true);
});

test('disposition rows remain active until a CAP sale lot is registered', () => {
  const { context, spreadsheet } = createRuntime();
  const equipment = context.equipmentSheet_();
  const now = new Date();
  const row = (id, ageDays) => [
    id, '2026-09-01', 'MOTO G23', '', 'Daño', 'Disposición final', 'operador',
    new Date(now.getTime() - ageDays * 86400000), 'operador', `1234567890123${id.endsWith('old') ? '01' : '02'}`, 'BODEGA'
  ];
  equipment.getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    row('phone-old', 31), row('phone-recent', 0)
  ]);

  assert.equal(context.archivarEquiposDisposicionFinal(), 0);
  assert.equal(equipment.getLastRow(), 3);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet), null);
});

test('CAP sale lot archives disposition equipment with traceability and no value field', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const equipment = context.equipmentSheet_();
  equipment.getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-lot-1', '2026-09-01', 'MOTO G08', '', 'Pantalla rota', 'Disposición final', 'op', new Date(), 'op', '123456789012345', 'BODEGA'],
    ['phone-lot-2', '2026-09-01', 'MOTO G08', '', 'No enciende', 'Disposición final', 'op', new Date(), 'op', '223456789012345', 'BODEGA']
  ]);
  const token = 'cap-lot-token';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'op', rol: 'usuario' }));
  const result = response(context.doPost({
    postData: { contents: JSON.stringify({
      token,
      action: 'registrar_lote_salida_cap',
      ids: ['phone-lot-1', 'phone-lot-2'],
      fechaEntrega: '2026-11-03',
      responsableEntrega: 'Entrega',
      responsableRecibe: 'CAP',
      evidencia: ''
    }) }
  }));
  assert.equal(result.status, 'success');
  assert.equal(result.equipos, 2);
  assert.equal(equipment.getLastRow(), 1);
  const lotSheet = spreadsheet.getSheetByName(context.CONFIG.capDispositionSheet);
  assert.equal(lotSheet.getLastRow(), 3);
  assert.equal(lotSheet.getRange(2, 4).getValue(), 'Repuestos');
  assert.equal(lotSheet.getRange(2, 8).getValue(), 'Vendido a CAP');
  assert.equal(context.CONFIG.capDispositionHeaders.some(header => header.toLowerCase().includes('valor')), false);
});

test('cellphone dashboard measures CAPMOVIL and warranty return durations separately from stock', () => {
  const { context, spreadsheet } = createRuntime();
  const equipment = context.equipmentSheet_();
  const history = context.equipmentHistorySheet_();
  const now = new Date('2026-10-30T12:00:00Z');
  equipment.getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-returned', '2026-10-10', 'MOTO G22', '', 'BUEN ESTADO', 'Bodega Comunicaciones', 'op', now, 'op', '123456789012345', 'BODEGA'],
    ['phone-warranty', '2026-10-25', 'MOTO G24', '', 'Revisión', 'Garantía', 'op', new Date('2026-10-25T12:00:00Z'), 'op', '543210987654321', 'TALLER']
  ]);
  history.getRange(2, 1, 3, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['event-1', new Date('2026-10-20T12:00:00Z'), 'phone-returned', '', 'MOTO G22', 'Bodega Comunicaciones', 'Enviado a CAPMOVIL (reparación)', 'op'],
    ['event-2', new Date('2026-10-24T12:00:00Z'), 'phone-returned', '', 'MOTO G22', 'Enviado a CAPMOVIL (reparación)', 'Bodega Comunicaciones', 'op'],
    ['event-3', new Date('2026-10-25T12:00:00Z'), 'phone-warranty', '', 'MOTO G24', 'Bodega Comunicaciones', 'Garantía', 'op']
  ]);

  const metrics = context.getEquipmentDashboardMetrics_(now);
  assert.equal(metrics.total, 2);
  assert.equal(metrics.bodega, 1);
  assert.equal(metrics.enGarantia, 1);
  assert.equal(metrics.retornosMedidos, 1);
  assert.equal(metrics.promedioRetornoDias, 4);
  assert.equal(metrics.pendientes[0].diasEspera, 5);
  assert.equal(metrics.pendientesFueraDePlazo, 0);
  assert.equal(stockFor(spreadsheet, 'CARG-USB'), 0);

  const dashboard = response(context.getDashboard_({ usuario: 'operador', rol: 'usuario' }));
  assert.equal(dashboard.data.celulares.total, 2);
  assert.equal(dashboard.data.celulares.promedioRetornoDias, 4);
  assert.equal(dashboard.data.unidades, 0);
});

test('CAPMOVIL average return KPI converts elapsed milliseconds to days correctly', () => {
  const { context } = createRuntime();
  const history = context.equipmentHistorySheet_();
  const sent14DaysAgo = new Date('2026-10-30T12:00:00Z');
  const returned14DaysLater = new Date('2026-11-13T12:00:00Z');
  const sent6DaysAgo = new Date('2026-11-07T12:00:00Z');
  const returned6DaysLater = new Date('2026-11-13T12:00:00Z');
  history.getRange(2, 1, 4, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['cap-send-1', sent14DaysAgo, 'phone-1', '123456789012345', 'MOTO G23', 'Disponible', 'Enviados CAP', 'op', 'Pantalla rota'],
    ['cap-return-1', returned14DaysLater, 'phone-1', '123456789012345', 'MOTO G23', 'Enviados CAP', 'Disponible', 'op', ''],
    ['cap-send-2', sent6DaysAgo, 'phone-2', '543210987654321', 'MOTO G24', 'Disponible', 'Enviados CAP', 'op', 'Batería defectuosa'],
    ['cap-return-2', returned6DaysLater, 'phone-2', '543210987654321', 'MOTO G24', 'Enviados CAP', 'Disponible', 'op', '']
  ]);
  context.getEquipmentDashboardMetrics_ = () => ({ pendientes: [] });

  const result = response(context.getCapMovil_({ usuario: 'operador' }));

  assert.equal(result.data.equiposRetornados, 2);
  assert.equal(result.data.retornoPromedioDias, 10);
  assert.deepEqual(result.data.ciclos.map(cycle => cycle.dias), [14, 6]);
  assert.deepEqual(result.data.ciclos.map(cycle => cycle.imei), ['123456789012345', '543210987654321']);
  assert.deepEqual(result.data.ciclos.map(cycle => cycle.motivo), ['Pantalla rota', 'Batería defectuosa']);
});

test('CAPMOVIL recovers a legacy cycle reason from the preceding damaged-state event', () => {
  const { context } = createRuntime();
  const history = context.equipmentHistorySheet_();
  history.getRange(2, 1, 3, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['damage-event', new Date('2026-10-01T12:00:00Z'), 'phone-legacy', '123456789012345', 'MOTO G23', 'Disponible', 'Dañado', 'op', 'Pantalla rota'],
    ['legacy-send', new Date('2026-10-02T12:00:00Z'), 'phone-legacy', '123456789012345', 'MOTO G23', 'Dañado', 'Enviados CAP', 'op', ''],
    ['legacy-return', new Date('2026-10-05T12:00:00Z'), 'phone-legacy', '123456789012345', 'MOTO G23', 'Enviados CAP', 'Disponible', 'op', '']
  ]);
  context.getEquipmentDashboardMetrics_ = () => ({ pendientes: [] });

  const result = response(context.getCapMovil_({ usuario: 'operador' }));

  assert.equal(result.data.ciclos.length, 1);
  assert.equal(result.data.ciclos[0].motivo, 'Pantalla rota');
});

test('CAP cleanup deletes only closed history cycles with no IMEI and preserves inventory', () => {
  const { context, spreadsheet } = createRuntime();
  const admin = { usuario: 'administrador', rol: 'admin' };
  const equipment = context.equipmentSheet_();
  equipment.getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-no-imei', '2026-01-01', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '', 'BODEGA'],
    ['phone-with-imei', '2026-01-01', 'MOTO G24', '', 'BUEN ESTADO', 'Disponible', 'op', new Date(), 'op', '543210987654321', 'BODEGA']
  ]);
  const history = context.equipmentHistorySheet_();
  history.getRange(2, 1, 4, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['send-no-imei', new Date('2026-01-02T12:00:00Z'), 'phone-no-imei', '', 'MOTO G23', 'Disponible', 'Enviados CAP', 'op', ''],
    ['return-no-imei', new Date('2026-01-04T12:00:00Z'), 'phone-no-imei', '', 'MOTO G23', 'Enviados CAP', 'Disponible', 'op', ''],
    ['send-known-imei', new Date('2026-02-02T12:00:00Z'), 'phone-with-imei', '', 'MOTO G24', 'Disponible', 'Enviados CAP', 'op', ''],
    ['return-known-imei', new Date('2026-02-04T12:00:00Z'), 'phone-with-imei', '', 'MOTO G24', 'Enviados CAP', 'Disponible', 'op', '']
  ]);

  const result = response(context.cleanCapCyclesWithoutImei_(admin));

  assert.equal(result.data.ciclosEliminados, 1);
  assert.equal(result.data.movimientosEliminados, 2);
  assert.equal(result.data.equiposInventarioEliminados, 0);
  assert.equal(history.getLastRow(), 3);
  assert.deepEqual(history.rows.slice(1).map(row => row[0]), ['send-known-imei', 'return-known-imei']);
  assert.equal(equipment.getLastRow(), 3);
  assert.equal(equipment.getRange(2, 10).getValue(), '');
  assert.equal(equipment.getRange(3, 10).getValue(), '543210987654321');
  assert.throws(() => context.cleanCapCyclesWithoutImei_({ usuario: 'operador', rol: 'usuario' }), /Solo un administrador/);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentSheet).getLastRow(), 3);
});

test('CAP history import records dated movements, skips invalid dates, and is idempotent', () => {
  const { context, spreadsheet } = createRuntime();
  const admin = { usuario: 'administrador', rol: 'admin' };
  const records = [
    { imei: '356348784234372', modelo: 'MOTO G20', fechaEnvio: '2026-01-01', fechaRetorno: '2026-01-04' },
    { imei: '357674247187942', modelo: 'MOTO G24', fechaEnvio: '2026-02-01', fechaRetorno: '' },
    { imei: '354696572346899', modelo: 'MOTO G23', fechaEnvio: '', fechaRetorno: '2026-03-01' },
    { imei: '359099107544479', modelo: 'MOTO G22', fechaEnvio: '2026-04-04', fechaRetorno: '2026-04-01' },
    { imei: '352000538025911', modelo: 'MOTO G14', fechaEnvio: '2099-12-01', fechaRetorno: '' },
    { imei: 'no-es-imei', modelo: 'MOTO G24', fechaEnvio: '2026-01-01', fechaRetorno: '' }
  ];

  const first = response(context.importCapHistory_({ records }, admin));
  const history = spreadsheet.getSheetByName(context.CONFIG.equipmentHistorySheet);
  const second = response(context.importCapHistory_({ records }, admin));
  const equipment = spreadsheet.getSheetByName(context.CONFIG.equipmentSheet);

  assert.equal(first.data.ciclosValidos, 1);
  assert.equal(first.data.movimientosImportados, 4);
  assert.equal(first.data.equiposInventarioCreados, 3);
  assert.equal(equipment.getLastRow(), 4);
  assert.equal(equipment.rows.find(row => row[9] === '357674247187942')[5], 'Enviados CAP');
  assert.equal(equipment.rows.find(row => row[9] === '354696572346899')[5], 'Disponible');
  const listedEquipment = response(context.getEquipment_({ usuario: 'administrador' })).data;
  assert.equal(listedEquipment.length, 3);
  assert.ok(listedEquipment.some(item => item.imei === '357674247187942' && item.estado === 'Enviados CAP'));
  assert.equal(first.data.omitidos.chronology, 1);
  assert.equal(first.data.omitidos.future, 1);
  assert.equal(first.data.omitidos.invalid, 1);
  assert.equal(history.getLastRow(), 5);
  assert.equal(second.data.movimientosImportados, 0);
  assert.equal(second.data.movimientosDuplicados, 4);
  assert.equal(history.getLastRow(), 5);

  const equipmentHistory = response(context.getEquipmentHistory_({
    filtro: '356348784234372',
    limite: 10,
    offset: 0
  }, admin));
  assert.equal(equipmentHistory.pagination.total, 2);
  assert.deepEqual(equipmentHistory.data.map(event => event.estadoNuevo), ['Disponible', 'Enviados CAP']);
  assert.ok(equipmentHistory.data.every(event => event.imei === '356348784234372'));
  assert.throws(() => context.importCapHistory_({ records }, { usuario: 'operador', rol: 'usuario' }), /Solo un administrador/);
});

test('CAP history replacement removes prior imports, preserves manual events, and validates before deleting', () => {
  const { context } = createRuntime();
  const admin = { usuario: 'administrador', rol: 'admin' };
  const history = context.equipmentHistorySheet_();
  const previousRecords = [
    { imei: '356348784234372', modelo: 'MOTO G20', fechaEnvio: '2026-01-01', fechaRetorno: '2026-01-04' }
  ];
  context.importCapHistory_({ records: previousRecords }, admin);
  context.appendEquipmentHistory_(
    'manual-phone',
    '359099107544479',
    'MOTO G22',
    'Disponible',
    'Enviados CAP',
    'administrador',
    new Date('2026-02-01T12:00:00Z')
  );
  const replacementRecords = [
    { imei: '357674247187942', modelo: 'MOTO G24', fechaEnvio: '2026-03-01', fechaRetorno: '2026-03-05' }
  ];

  const replacement = response(context.importCapHistory_({
    records: replacementRecords,
    reemplazarImportacionAnterior: true
  }, admin));

  assert.equal(replacement.data.movimientosAnterioresReemplazados, 2);
  assert.equal(replacement.data.movimientosImportados, 2);
  assert.equal(replacement.data.equiposInventarioCreados, 1);
  assert.equal(replacement.data.equiposInventarioRetirados, 1);
  assert.equal(history.getLastRow(), 4);
  assert.equal(history.rows.some(row => row[3] === '356348784234372'), false);
  assert.equal(history.rows.some(row => row[2] === 'manual-phone'), true);
  const equipment = context.equipmentSheet_();
  assert.equal(equipment.rows.some(row => row[9] === '356348784234372'), false);
  assert.equal(equipment.rows.some(row => row[9] === '357674247187942'), true);

  assert.throws(() => context.importCapHistory_({
    records: [{ imei: '352000538025911', modelo: 'MOTO G14', fechaEnvio: '2099-12-01', fechaRetorno: '' }],
    reemplazarImportacionAnterior: true
  }, admin), /No hay movimientos válidos/);
  assert.equal(history.getLastRow(), 4);
});

test('CAP history import keeps overlapping cycles for a repeated IMEI independent', () => {
  const { context } = createRuntime();
  const records = [
    { imei: '356348784234372', modelo: 'MOTO G20', fechaEnvio: '2026-04-01', fechaRetorno: '2026-04-10' },
    { imei: '356348784234372', modelo: 'MOTO G20', fechaEnvio: '2026-04-05', fechaRetorno: '2026-04-12' }
  ];
  const imported = response(context.importCapHistory_({ records }, { usuario: 'administrador', rol: 'admin' }));
  const history = context.equipmentHistorySheet_().getDataRange().getValues().slice(1);
  context.getEquipmentDashboardMetrics_ = () => ({ pendientes: [] });

  const capMovil = response(context.getCapMovil_({ usuario: 'administrador', rol: 'admin' }));

  assert.equal(imported.data.movimientosImportados, 4);
  assert.equal(imported.data.equiposInventarioCreados, 1);
  assert.equal(new Set(history.map(row => row[2])).size, 2);
  assert.equal(capMovil.data.equiposRetornados, 2);
  assert.equal(capMovil.data.retornoPromedioDias, 8);
  assert.deepEqual(capMovil.data.ciclos.map(cycle => cycle.dias), [7, 9]);
});

test('CAP equipment beyond 20 days is flagged while disposition remains outside provider KPIs', () => {
  const { context, spreadsheet } = createRuntime();
  const equipment = context.equipmentSheet_();
  const history = context.equipmentHistorySheet_();
  const now = new Date('2026-10-30T12:00:00Z');
  equipment.getRange(2, 1, 3, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-overdue', '2026-09-01', 'MOTO G22', '', 'Revisión', 'Enviados CAP', 'op', new Date('2026-10-01T12:00:00Z'), 'op', '123456789012345', 'CAPMOVIL'],
    ['phone-limit', '2026-09-01', 'MOTO G24', '', 'Revisión', 'Enviados CAP', 'op', new Date('2026-10-10T12:00:00Z'), 'op', '223456789012345', 'CAPMOVIL'],
    ['phone-disposed', '2026-09-01', 'MOTO G23', '', 'Disposicion final, no volvera a la empresa', 'Dañado', 'op', now, 'op', '543210987654321', 'CAPMOVIL']
  ]);
  history.getRange(2, 1, 6, context.CONFIG.equipmentHistoryHeaders.length).setValues([
    ['event-1', new Date('2026-10-01T12:00:00Z'), 'phone-overdue', '', 'MOTO G22', 'Disponible', 'Enviados CAP', 'op'],
    ['event-limit', new Date('2026-10-10T12:00:00Z'), 'phone-limit', '', 'MOTO G24', 'Disponible', 'Enviados CAP', 'op'],
    ['event-2', new Date('2026-10-01T12:00:00Z'), 'phone-disposed', '', 'MOTO G23', 'Disponible', 'Enviados CAP', 'op'],
    ['event-3', new Date('2026-10-05T12:00:00Z'), 'phone-disposed', '', 'MOTO G23', 'Enviados CAP', 'Disponible', 'op'],
    ['event-4', new Date('2026-10-10T12:00:00Z'), 'phone-disposed', '', 'MOTO G23', 'Disponible', 'Enviados CAP', 'op'],
    ['event-5', new Date('2026-10-20T12:00:00Z'), 'phone-disposed', '', 'MOTO G23', 'Enviados CAP', 'Dañado', 'op']
  ]);

  const metrics = context.getEquipmentDashboardMetrics_(now);

  assert.equal(metrics.total, 3);
  assert.equal(metrics.disposicionFinal, 0);
  assert.equal(metrics.pendientesRetorno, 2);
  assert.equal(metrics.pendientesFueraDePlazo, 1);
  assert.equal(metrics.pendientes.find(item => item.id === 'phone-overdue').superaPlazoRetorno, true);
  assert.equal(metrics.pendientes.find(item => item.id === 'phone-limit').diasEspera, 20);
  assert.equal(metrics.pendientes.find(item => item.id === 'phone-limit').superaPlazoRetorno, false);
  assert.equal(metrics.retornosMedidos, 1);
  assert.equal(metrics.promedioRetornoDias, 4);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentArchiveSheet).getLastRow(), 1);
});

test('equipment list batches refreshed SAM locations from the current master rows', () => {
  const { context, spreadsheet } = createRuntime();
  const equipment = context.equipmentSheet_();
  equipment.getRange(2, 1, 2, context.CONFIG.equipmentHeaders.length).setValues([
    ['phone-location-1', '2026-10-23', 'MOTO G23', '', 'BUEN ESTADO', 'Disponible',
      'operador', new Date(), 'operador', '354696572315130', 'UBICACIÓN ANTERIOR'],
    ['phone-location-2', '2026-10-23', 'MOTO G24', '', 'BUEN ESTADO', 'Disponible',
      'operador', new Date(), 'operador', '354696572315131', 'OTRA UBICACIÓN ANTERIOR']
  ]);
  const master = spreadsheet.insertSheet('Equipos respaldo 20261030_140357');
  master.getRange(1, 1, 3, 4).setValues([
    ['Modelo', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    ['MOTO G23', '354696572315130', 'NUEVA UBICACION', 'Activo'],
    ['MOTO G24', '354696572315131', 'OTRA NUEVA UBICACION', 'Activo']
  ]);
  let locationWriteCalls = 0;
  const getRange = equipment.getRange.bind(equipment);
  equipment.getRange = (...args) => {
    const range = getRange(...args);
    if (args[1] === 11) {
      const setValues = range.setValues.bind(range);
      range.setValues = values => {
        locationWriteCalls++;
        return setValues(values);
      };
    }
    return range;
  };

  const result = response(context.getEquipment_({ usuario: 'operador', rol: 'usuario' }));

  assert.deepEqual(result.data.map(item => item.ubicacionSam), ['OTRA NUEVA UBICACION', 'NUEVA UBICACION']);
  assert.equal(equipment.getRange(2, 11).getValue(), 'NUEVA UBICACION');
  assert.equal(equipment.getRange(3, 11).getValue(), 'OTRA NUEVA UBICACION');
  assert.equal(locationWriteCalls, 1);
});

test('local SAM master sheet is used without external spreadsheet synchronization', () => {
  const { context, spreadsheet, scheduledTriggers } = createRuntime();
  const master = spreadsheet.insertSheet(context.CONFIG.equipmentMasterSheet);
  master.getRange(1, 1, 3, 6).setValues([
    ['id', 'Modelo', 'linea', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    [25387, 'MOTO G23', '3222634305', '354696572315130', 'BODEGA', 'Activo'],
    [25388, 'SIM Card', 'sin linea', '000000000123456', 'BODEGA', 'Activo']
  ]);
  const result = response(context.getEquipment_({ usuario: 'operador', rol: 'usuario' }));
  assert.equal(result.status, 'success');
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentMasterSheet).getName(), 'Equipos');
});

test('accessory sheet migration renames legacy sheets without losing rows', () => {
  const { context, spreadsheet } = createRuntime();
  const inventory = spreadsheet.getSheetByName(context.CONFIG.inventorySheet);
  inventory.setName(context.CONFIG.legacyInventorySheet);
  const requests = spreadsheet.insertSheet(context.CONFIG.legacyRequestsSheet);
  requests.getRange(1, 1, 1, context.CONFIG.requestHeaders.length).setValues([context.CONFIG.requestHeaders]);
  requests.getRange(2, 1).setValue('existing-request');

  assert.match(context.migrarNombresHojasAccesorios(), /Inventario accesorios y Solicitudes accesorios/);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.legacyInventorySheet), null);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.legacyRequestsSheet), null);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.inventorySheet), inventory);
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.requestsSheet), requests);
  assert.equal(requests.getRange(2, 1).getValue(), 'existing-request');
});

test('IMEI suffix lookup returns equipment matches and excludes SIM rows', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const source = spreadsheet.insertSheet('Equipos');
  source.getRange(1, 1, 4, 6).setValues([
    ['id', 'Modelo', 'linea', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    [25387, 'MOTO G23', '3222634305', '354696572315130', 'BODEGA', 'Activo'],
    [25388, 'SIM Card', 'sin linea', '000000000123456', 'BODEGA', 'Activo'],
    [25389, 'MOTO G54', '1230000001', '123000000123456', 'BODEGA', 'Activo']
  ]);
  const token = 'imei-lookup-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '123456', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.total, 1);
  assert.deepEqual(result.data[0], { modelo: 'MOTO G54', imei: '123000000123456', ubicacionSam: 'BODEGA' });
  const longerSearch = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '000123456', token }) }
  }));
  assert.equal(longerSearch.total, 1);
  assert.deepEqual(longerSearch.data[0], { modelo: 'MOTO G54', imei: '123000000123456', ubicacionSam: 'BODEGA' });
  assert.equal(response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '123', token }) }
  })).status, 'error');
  assert.equal(spreadsheet.getSheetByName(context.CONFIG.equipmentSheet), null);
});

test('IMEI suffix lookup searches backup master tabs and returns a duplicate IMEI once', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const master = spreadsheet.insertSheet('Equipos');
  master.getRange(1, 1, 2, 4).setValues([
    ['Modelo', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    ['MOTO G54', '123000000123456', 'UBICACION ACTUAL', 'Activo']
  ]);
  const backup = spreadsheet.insertSheet('Equipos respaldo 20261030_140357');
  backup.getRange(1, 1, 3, 4).setValues([
    ['Modelo', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    ['MOTO G23', '359099107544479', 'BODEGA DISPOSICION FINAL', 'Activo'],
    ['MOTO G54', '123000000123456', 'UBICACION ANTERIOR', 'Activo']
  ]);
  const token = 'imei-backup-lookup-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '7544479', token }) }
  }));
  const duplicate = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '123456', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.total, 1);
  assert.deepEqual(result.data[0], {
    modelo: 'MOTO G23',
    imei: '359099107544479',
    ubicacionSam: 'BODEGA DISPOSICION FINAL'
  });
  assert.equal(duplicate.total, 1);
  assert.equal(duplicate.data[0].ubicacionSam, 'UBICACION ACTUAL');
});

test('IMEI lookup searches every compatible local master tab', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const sourceTab = spreadsheet.insertSheet('Otra hoja del maestro');
  sourceTab.getRange(1, 1, 2, 4).setValues([
    ['Modelo', 'IMEI_ICCID', 'ubicacion', 'Estado'],
    ['MOTO G23', '359099107544479', 'PUESTO NORTE', 'Activo']
  ]);
  const token = 'imei-source-tab-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'buscar_equipo_maestro', imeiConsulta: '7544479', token }) }
  }));

  assert.equal(result.status, 'success');
  assert.equal(result.total, 1);
  assert.deepEqual(result.data[0], {
    modelo: 'MOTO G23',
    imei: '359099107544479',
    ubicacionSam: 'PUESTO NORTE'
  });
});

test('radio imports keep the master inventory separate from dispatch history and are idempotent', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'radio-admin-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'admin', rol: 'admin' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));
  const inventory = [{
    serial: 'RADIO-001',
    modelo: 'DTR 720',
    estadoInventario: 'Despachado',
    fechaDespacho: '2026-10-27',
    cliente: 'Cliente A',
    regional: 'Bogota',
    guia: '12345',
    estadoDespacho: 'Entregado'
  }];
  const dispatch = (serialCantidad, extras = {}) => ({
    fecha: '2026-10-27',
    serialCantidad,
    modelo: 'DTR 720',
    accesorios: 'Dotación completa',
    cliente: 'Cliente A',
    regional: 'Bogota',
    guia: '12345',
    solicitud: 'RQ-1',
    trasladoSam: '103',
    evidencia: '',
    estado: 'Entregado',
    fuente: 'Registro de Despachos',
    ...extras
  });
  const dispatches = [dispatch('RADIO-001'), dispatch('20'), dispatch('N/A'), dispatch('RADIO-001')];
  const accessories = [{
    accesorio: 'Manos Libres',
    modelo: 'DTR 720',
    stockInicial: 116,
    totalDespachado: 33,
    stockDisponible: 83,
    stockMinimo: 12,
    estadoAlerta: 'OPTIMO'
  }];

  const firstImport = post({ action: 'importar_radios_excel', inventario: inventory, accesorios: accessories, despachos: dispatches });
  assert.equal(firstImport.status, 'success');
  assert.deepEqual(firstImport.data, {
    radiosCreados: 1,
    radiosActualizados: 0,
    accesoriosCreados: 1,
    accesoriosActualizados: 0,
    despachosImportados: 3,
    despachosDuplicados: 1,
    despachosConDiscrepancias: 1
  });
  const radioData = post({ action: 'obtener_radios' });
  assert.equal(radioData.data.length, 0);
  assert.equal(radioData.despachos.length, 3);
  assert.equal(radioData.accesorios.length, 1);
  assert.equal(radioData.accesorios[0].stockDisponible, 83);
  assert.equal(radioData.resumen.despachados, 1);
  assert.equal(spreadsheet.getSheetByName('Radios archivados').getLastRow(), 2);
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getLastRow(), 1);
  assert.equal(radioData.despachos.find(row => row.serialCantidad === '20').tipoRegistro, 'Accesorio');
  assert.equal(radioData.despachos.find(row => row.serialCantidad === '20').cantidad, 20);
  assert.equal(radioData.despachos.find(row => row.serialCantidad === '20').serialRadio, '');
  assert.equal(radioData.despachos.find(row => row.serialCantidad === '20').validacion, '');
  assert.equal(radioData.despachos.find(row => row.serialCantidad === 'RADIO-001').tipoRegistro, 'Radio');
  assert.match(radioData.despachos.find(row => row.serialCantidad === 'N/A').validacion, /Sin serial/);
  assert.equal(post({ action: 'obtener_equipos' }).data.length, 0);

  const repeatedImport = post({ action: 'importar_radios_excel', inventario: inventory, accesorios: accessories, despachos: dispatches });
  assert.equal(repeatedImport.data.radiosActualizados, 1);
  assert.equal(repeatedImport.data.radiosCreados, 0);
  assert.equal(repeatedImport.data.accesoriosActualizados, 1);
  assert.equal(repeatedImport.data.accesoriosCreados, 0);
  assert.equal(repeatedImport.data.despachosImportados, 0);
  assert.equal(repeatedImport.data.despachosConDiscrepancias, 0);
  assert.equal(post({ action: 'obtener_radios' }).data.length, 0);
  assert.equal(spreadsheet.getSheetByName('Radios archivados').getLastRow(), 2);
  assert.equal(post({ action: 'obtener_radios' }).despachos.length, 3);
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getLastRow(), 1);
  assert.equal(spreadsheet.getSheetByName('Inventario accesorios radios').getLastRow(), 2);
  assert.equal(spreadsheet.getSheetByName('Historial despachos radios').getLastRow(), 4);
});

test('only administrators can import radio workbooks', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'radio-operator-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));
  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'importar_radios_excel', inventario: [], accesorios: [], despachos: [], token }) }
  }));

  assert.equal(result.status, 'error');
  assert.match(result.message, /Solo un administrador/);
  assert.equal(spreadsheet.getSheetByName('Inventario radios'), null);
});

test('radio operations track dispatches, stock movements, returns, and idempotent retries', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const token = 'radio-operations-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'admin', rol: 'admin' }));
  const post = payload => response(context.doPost({
    postData: { contents: JSON.stringify({ ...payload, token }) }
  }));

  const created = post({
    action: 'registrar_radio',
    serial: 'R-100',
    modelo: 'DTR 720',
    estado: 'Disponible',
    fechaRegistro: '2026-01-01'
  });
  assert.equal(created.status, 'success');
  assert.equal(post({
    action: 'registrar_radio',
    serial: 'R-100',
    modelo: 'DTR 720',
    estado: 'Disponible',
    fechaRegistro: '2026-01-01'
  }).status, 'error');

  const imported = post({
    action: 'importar_radios_excel',
    inventario: [],
    accesorios: [{
      accesorio: 'Batería',
      modelo: 'DTR 720',
      stockInicial: 10,
      totalDespachado: 0,
      stockDisponible: 10,
      stockMinimo: 2,
      estadoAlerta: 'OPTIMO'
    }],
    despachos: []
  });
  assert.equal(imported.status, 'success');
  const accessoryId = spreadsheet.getSheetByName('Inventario accesorios radios').getRange(2, 1).getValue();
  const dispatchPayload = {
    action: 'despachar_radios',
    seriales: ['R-100'],
    accesorios: [{ id: accessoryId, cantidad: 3 }],
    fecha: '2026-01-02',
    cliente: 'Cliente A',
    regional: 'Bogota',
    guia: 'G-100',
    estadoDespacho: 'En tránsito',
    claveIdempotencia: 'radio-dispatch-1'
  };
  assert.equal(post(dispatchPayload).status, 'success');
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getLastRow(), 1);
  assert.equal(spreadsheet.getSheetByName('Radios archivados').getRange(2, 3).getValue(), 'Despachado');
  assert.equal(spreadsheet.getSheetByName('Inventario accesorios radios').getRange(2, 6).getValue(), 7);
  assert.equal(post(dispatchPayload).duplicado, true);
  assert.equal(spreadsheet.getSheetByName('Inventario accesorios radios').getRange(2, 6).getValue(), 7);
  assert.equal(post({ action: 'obtener_radios' }).data.length, 0);

  assert.equal(post({
    action: 'actualizar_estado_radio',
    seriales: ['R-100'],
    estado: 'Disponible',
    fecha: '2026-01-11'
  }).status, 'success');
  assert.equal(spreadsheet.getSheetByName('Radios archivados').getLastRow(), 1);
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getRange(2, 3).getValue(), 'Disponible');
  const insufficientStock = post({
    ...dispatchPayload,
    claveIdempotencia: 'radio-dispatch-insufficient',
    accesorios: [{ id: accessoryId, cantidad: 8 }]
  });
  assert.equal(insufficientStock.status, 'error');
  assert.match(insufficientStock.message, /Stock insuficiente/);
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getRange(2, 3).getValue(), 'Disponible');

  const returned = post({ action: 'obtener_radios' });
  assert.equal(returned.data[0].estadoInventario, 'Disponible');
  assert.equal(returned.resumen.retornosMedidos, 1);
  assert.equal(returned.resumen.promedioRetornoDias, 9);
  assert.equal(returned.resumen.pendientesRetorno, 0);
  assert.equal(returned.despachos.length, 2);

  assert.equal(post({
    action: 'despachar_radios',
    seriales: ['R-100'],
    accesorios: [],
    fecha: '2026-01-12',
    claveIdempotencia: 'radio-dispatch-2'
  }).status, 'success');
  assert.equal(post({ action: 'obtener_radios' }).data.length, 0);
  const reactivated = post({
    action: 'registrar_radio',
    serial: 'R-100',
    modelo: 'DTR 720'
  });
  assert.equal(reactivated.status, 'success');
  assert.equal(reactivated.reactivado, true);
  assert.equal(post({ action: 'obtener_radios' }).data.length, 1);
  assert.equal(spreadsheet.getSheetByName('Radios archivados').getLastRow(), 1);

  const receipt = post({
    action: 'registrar_entrada_accesorio_radio',
    id: accessoryId,
    cantidad: 2,
    referencia: 'Compra',
    claveIdempotencia: 'radio-receipt-1'
  });
  assert.equal(receipt.status, 'success');
  assert.equal(receipt.stockDisponible, 9);
  assert.equal(spreadsheet.getSheetByName('Movimientos accesorios radios').getLastRow(), 3);
  const repeatedReceipt = post({
    action: 'registrar_entrada_accesorio_radio',
    id: accessoryId,
    cantidad: 2,
    referencia: 'Compra',
    claveIdempotencia: 'radio-receipt-1'
  });
  assert.equal(repeatedReceipt.duplicado, true);
  assert.equal(repeatedReceipt.stockDisponible, 9);
  assert.equal(spreadsheet.getSheetByName('Movimientos accesorios radios').getLastRow(), 3);
  assert.equal(post({ action: 'obtener_radios' }).movimientosAccesorios.length, 2);

  const repeatedImport = post({
    action: 'importar_radios_excel',
    inventario: [{
      serial: 'R-100',
      modelo: 'DTR 720',
      estadoInventario: 'Despachado',
      fechaDespacho: '2026-01-02',
      cliente: 'Cliente anterior',
      regional: 'Regional anterior'
    }],
    accesorios: [{
      accesorio: 'Batería',
      modelo: 'DTR 720',
      stockInicial: 10,
      totalDespachado: 0,
      stockDisponible: 10,
      stockMinimo: 2,
      estadoAlerta: 'OPTIMO'
    }],
    despachos: []
  });
  assert.equal(repeatedImport.status, 'success');
  assert.equal(spreadsheet.getSheetByName('Inventario radios').getRange(2, 3).getValue(), 'Disponible');
  assert.equal(spreadsheet.getSheetByName('Inventario accesorios radios').getRange(2, 6).getValue(), 9);
});

test('radio dispatch history migrates old headers and treats numeric serial values as accessories', () => {
  const { context, spreadsheet, sessionEntries } = createRuntime();
  const oldHeaders = [
    'ID_Despacho', 'Clave_Deduplicacion', 'Fecha', 'Serial_Cantidad', 'Modelo', 'Accesorios',
    'Cliente', 'Regional', 'Guia_TCC', 'Solicitud_APP', 'ID_Traslado_SAM', 'Evidencia',
    'Estado', 'Validacion', 'Fuente', 'Registrado_Por', 'Fecha_Importacion'
  ];
  spreadsheet.addSheet(new Sheet('Historial despachos radios', [
    oldHeaders,
    ['old-1', 'legacy-key', '2026-10-27', '20', 'DTR 720', 'Manos libres',
      'Cliente A', 'Bogota', '', '', '', '', 'Entregado',
      'El campo serial contiene una cantidad; verificar el equipo asociado.', 'Registro de Despachos', 'admin', new Date()]
  ]));
  const token = 'radio-history-migration-session';
  sessionEntries.set(context.sessionKey_(token), JSON.stringify({ usuario: 'operador', rol: 'usuario' }));

  const result = response(context.doPost({
    postData: { contents: JSON.stringify({ action: 'obtener_radios', token }) }
  }));
  const accessoryDispatch = result.despachos[0];

  assert.equal(result.status, 'success');
  assert.equal(accessoryDispatch.tipoRegistro, 'Accesorio');
  assert.equal(accessoryDispatch.cantidad, 20);
  assert.equal(accessoryDispatch.serialRadio, '');
  assert.equal(accessoryDispatch.validacion, '');
  assert.equal(spreadsheet.getSheetByName('Historial despachos radios').getRange(1, 18).getValue(), 'Tipo_Registro');
});