import assert from 'node:assert/strict';
import test from 'node:test';
import XLSX from 'xlsx-js-style';
import { createMonthlyDispatchReport } from '../src/services/monthly-dispatch-report.js';
import { createMonthlyDispatchWorkbook } from '../src/services/monthly-dispatch-workbook.js';

const inventory = [
  { idArticulo: 'CARG-01', descripcion: 'Cargador USB' },
  { idArticulo: 'FOR-01', descripcion: 'Forro' }
];

test('resume solo salidas confirmadas de meses anteriores por mes y accesorio', () => {
  const report = createMonthlyDispatchReport([
    { idTransaccion: '1', mes: '2025-11', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 2 },
    { idTransaccion: '2', mes: '2025-11', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 3 },
    { idTransaccion: '3', mes: '2025-12', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 4 },
    { idTransaccion: '4', mes: '2026-01', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 10 },
    { idTransaccion: '5', mes: '2025-11', tipoMovimiento: 'Entrada', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 20 },
    { idTransaccion: '6', mes: '2025-11', tipoMovimiento: 'Salida', estado: 'Anulado', idArticulo: 'CARG-01', cantidad: 30 }
  ], inventory, new Date(2026, 0, 20));

  assert.deepEqual(report.months.map(({ unidades, referencias, salidas }) => ({ unidades, referencias, salidas })), [
    { unidades: 5, referencias: 1, salidas: 2 },
    { unidades: 4, referencias: 1, salidas: 1 }
  ]);
  assert.deepEqual(report.byAccessory.map(({ idArticulo, unidades }) => ({ idArticulo, unidades })), [
    { idArticulo: 'CARG-01', unidades: 5 },
    { idArticulo: 'FOR-01', unidades: 4 }
  ]);
  assert.equal(report.details.length, 3);
  assert.equal(report.totalUnits, 9);
});

test('incluye meses sin despachos en cero y no reporta el mes en curso', () => {
  const report = createMonthlyDispatchReport([
    { idTransaccion: '1', mes: '2025-10', tipoMovimiento: 'Salida', estado: '', idArticulo: 'FOR-01', cantidad: 1 }
  ], inventory, new Date(2025, 11, 1));

  assert.deepEqual(report.months.map(({ unidades, referencias, salidas }) => ({ unidades, referencias, salidas })), [
    { unidades: 1, referencias: 1, salidas: 1 },
    { unidades: 0, referencias: 0, salidas: 0 }
  ]);
});

test('ignora fechas inválidas, cantidades no positivas y estados reversados', () => {
  const report = createMonthlyDispatchReport([
    { tipoMovimiento: 'Salida', estado: 'Reversado', mes: '2025-10', idArticulo: 'FOR-01', cantidad: 5 },
    { tipoMovimiento: 'Salida', estado: 'Confirmado', mes: '2025-10', idArticulo: 'FOR-01', cantidad: 0 },
    { tipoMovimiento: 'Salida', estado: 'Confirmado', fechaHora: 'fecha inválida', idArticulo: 'FOR-01', cantidad: 2 }
  ], inventory, new Date(2025, 11, 1));

  assert.deepEqual(report, { months: [], byAccessory: [], details: [], totalUnits: 0 });
});

test('crea hojas mensuales con tablas estilizadas y un detalle separado por mes', () => {
  const report = createMonthlyDispatchReport([
    {
      idTransaccion: '1',
      fechaHora: '2025-10-12T12:00:00Z',
      mes: '2025-10',
      tipoMovimiento: 'Salida',
      estado: 'Confirmado',
      idArticulo: 'FOR-01',
      cantidad: 2,
      clienteProveedor: 'Cliente',
      regional: 'Bogotá',
      entregadoA: 'Usuario',
      registradoPor: 'Operador'
    }
  ], inventory, new Date(2025, 11, 1));
  const workbook = createMonthlyDispatchWorkbook(report, XLSX);
  const monthlySheet = workbook.Sheets['Octubre de 2025'];
  const detailTitleRow = 7;

  assert.deepEqual(workbook.SheetNames, ['Resumen mensual', 'Octubre de 2025', 'Noviembre de 2025']);
  assert.equal(monthlySheet.A1.s.fill.fgColor.rgb, '17324D');
  assert.equal(monthlySheet.A4.v, 'SKU');
  assert.equal(monthlySheet.A4.s.fill.fgColor.rgb, 'D71920');
  assert.equal(monthlySheet['!autofilter'].ref, 'A4:D5');
  assert.equal(monthlySheet[`A${detailTitleRow}`].v, 'Detalle de salidas · octubre de 2025');
  assert.equal(monthlySheet[`B${detailTitleRow + 1}`].v, 'SKU');
  assert.equal(monthlySheet[`B${detailTitleRow + 2}`].v, 'FOR-01');

  const saved = XLSX.read(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }), {
    type: 'buffer',
    cellStyles: true
  });
  assert.equal(saved.Sheets['Octubre de 2025'].A4.s.fgColor.rgb, 'D71920');
});
