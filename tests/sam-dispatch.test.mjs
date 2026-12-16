import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSamDispatchEmail,
  createSamDispatchWorkbookRows,
  groupSamDispatchReports,
  restoreSamDispatchSelections,
  snapshotSamDispatchSelections
} from '../src/services/sam-dispatch.js';

test('dispatch selection cache stores request, equipment and line values', () => {
  const record = { ott: 'OTT-1', sol: '100' };
  const selection = new Map([['OTT-1\u0000100', { record, idEquipo: 'equipment-1', linea: 'Tiene' }]]);

  assert.deepEqual(snapshotSamDispatchSelections(selection), [
    { ott: 'OTT-1', sol: '100', idEquipo: 'equipment-1', linea: 'Tiene' }
  ]);
});

test('dispatch selection restore keeps approved requests and validates saved equipment', () => {
  const approved = [
    { ott: 'OTT-1', sol: '100' },
    { ott: 'OTT-2', sol: '200' }
  ];
  const saved = [
    { ott: 'OTT-1', sol: '100', idEquipo: 'equipment-1', linea: '3001234567' },
    { ott: 'OTT-2', sol: '200', idEquipo: 'equipment-missing', linea: 'Tiene' },
    { ott: 'OTT-3', sol: '300', idEquipo: 'equipment-3' }
  ];
  const restored = restoreSamDispatchSelections(
    saved,
    approved,
    [{ id: 'equipment-1' }]
  );

  assert.equal(restored.size, 2);
  assert.equal(restored.get('OTT-1\u0000100').idEquipo, 'equipment-1');
  assert.equal(restored.get('OTT-1\u0000100').linea, '3001234567');
  assert.equal(restored.get('OTT-2\u0000200').idEquipo, '');
  assert.equal(restored.get('OTT-2\u0000200').linea, 'Tiene');
  assert.match(restored.get('OTT-2\u0000200').error, /ya no está disponible/i);
});

test('dispatch reports group persisted rows by batch and omit ungrouped legacy rows', () => {
  const reports = groupSamDispatchReports([
    { id: 'dispatch-1', idLote: 'batch-1', fechaLote: '2026-12-15', regional: 'Centro' },
    { id: 'dispatch-2', idLote: 'batch-1', fechaLote: '2026-12-15', regional: 'Norte' },
    { id: 'legacy-dispatch', regional: 'Centro' }
  ]);

  assert.equal(reports.length, 1);
  assert.equal(reports[0].records.length, 2);
  assert.deepEqual(reports[0].regionales, ['Centro', 'Norte']);
});

test('dispatch reports combine same-day batches by operator but keep other days separate', () => {
  const reports = groupSamDispatchReports([
    { id: 'dispatch-1', idLote: 'batch-1', fechaLote: '2026-12-15', registradoPor: 'Ana' },
    { id: 'dispatch-2', idLote: 'batch-2', fechaLote: '2026-12-15', registradoPor: 'ana' },
    { id: 'dispatch-3', idLote: 'batch-3', fechaLote: '2026-12-16', registradoPor: 'Ana' }
  ]);

  assert.equal(reports.length, 2);
  assert.equal(reports[0].records.length, 1);
  assert.equal(reports[1].records.length, 2);
});

test('dispatch workbook includes today and successful dispatch details', () => {
  const rows = createSamDispatchWorkbookRows([{
    record: {
      ott: 'OTT-34918',
      sol: '15000',
      cliente: 'Cliente',
      regional: 'Centro',
      ciudad: 'Yumbo',
      puesto: 'Sucursal Norte',
      linea: 'Tiene',
      tipoServicio: 'Requerimiento'
    },
    equipment: { imei: '354696572315130', modelo: 'MOTO G23' },
    dispatch: { id: 'dispatch-1', imei: '354696572315130', modelo: 'MOTO G23' }
  }], '2026-12-15', 'operador');

  assert.deepEqual(rows[0], [
    'ID de despacho', 'Fecha de despacho', 'OTT', 'SOL', 'Cliente', 'Regional',
    'Ciudad', 'Puesto', 'Línea asignada', 'Tipo de servicio', 'Modelo', 'IMEI', 'Registrado por'
  ]);
  assert.deepEqual(rows[1], [
    'dispatch-1', '2026-12-15', 'OTT-34918', '15000', 'Cliente', 'Centro',
    'Yumbo', 'Sucursal Norte', 'Tiene', 'Requerimiento', 'MOTO G23',
    '354696572315130', 'operador'
  ]);
});

test('dispatch email copies the requested template with a formatted table', () => {
  const email = createSamDispatchEmail({
    fechaLote: '2026-12-15',
    regionales: ['Centro'],
    records: [{
      sol: '15000',
      cliente: '<Cliente>',
      puesto: 'Sucursal Norte',
      regional: 'Centro',
      linea: 'Tiene',
      modelo: 'MOTO G23',
      imei: '354696572315130'
    }, {
      sol: '15001',
      cliente: 'Otro cliente',
      puesto: 'Sucursal Sur',
      regional: 'Centro',
      linea: 'No tiene',
      modelo: 'MOTO G24',
      imei: '354696572315131'
    }]
  });

  assert.match(email.text, /2 dispositivos con destino a la regional Centro, el día 15\/12\/2026/);
  assert.match(email.text, /SOL\tCliente\tPuesto\tRegional\tLínea\tModelo\tIMEI/);
  assert.match(email.text, /Por favor su colaboración con el VoBo/);
  assert.match(email.html, /<table/);
  assert.match(email.html, /background-color:#dbeafe;color:#1e3a8a/);
  assert.match(email.html, /background-color:#f3f6fa/);
  assert.match(email.html, /&lt;Cliente&gt;/);
});
