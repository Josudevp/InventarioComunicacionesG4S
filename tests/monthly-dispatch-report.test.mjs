import assert from 'node:assert/strict';
import test from 'node:test';
import XLSX from 'xlsx-js-style';
import { createMonthlyDispatchReport } from '../src/services/monthly-dispatch-report.js';
import { createMonthlyDispatchWorkbook } from '../src/services/monthly-dispatch-workbook.js';

const inventory = [
  { idArticulo: 'CARG-01', descripcion: 'Cargador USB', stockInicial: 10, costoUnitario: 12000 },
  { idArticulo: 'FOR-01', descripcion: 'Forro', stockInicial: 5, costoUnitario: 0 }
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
  assert.deepEqual(report.byAccessory.filter(({ unidades }) => unidades > 0).map(({ idArticulo, unidades }) => ({ idArticulo, unidades })), [
    { idArticulo: 'CARG-01', unidades: 5 },
    { idArticulo: 'FOR-01', unidades: 4 }
  ]);
  assert.equal(report.details.length, 3);
  assert.equal(report.totalUnits, 9);
});

test('mantiene el stock base separado y lo reconstruye con movimientos anteriores válidos', () => {
  const report = createMonthlyDispatchReport([
    { idTransaccion: 'nov-sale', mes: '2025-11', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 2 },
    { idTransaccion: 'nov-entry', mes: '2025-11', tipoMovimiento: 'Entrada', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 4 },
    { idTransaccion: 'nov-adjust-up', mes: '2025-11', tipoMovimiento: 'Ajuste positivo', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 1 },
    { idTransaccion: 'nov-adjust-down', mes: '2025-11', tipoMovimiento: 'Ajuste negativo', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 1 },
    { idTransaccion: 'nov-damage', mes: '2025-11', tipoMovimiento: 'Baja por daño', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 1 },
    { idTransaccion: 'nov-return', mes: '2025-11', tipoMovimiento: 'Devolucion', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 2 },
    { idTransaccion: 'voided', mes: '2025-11', tipoMovimiento: 'Salida', estado: 'Anulado', idArticulo: 'CARG-01', cantidad: 8 },
    { idTransaccion: 'dec-sale', mes: '2025-12', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'CARG-01', cantidad: 3 },
    { idTransaccion: 'dec-reversed', mes: '2025-12', tipoMovimiento: 'Salida', estado: 'Reversado', idArticulo: 'FOR-01', cantidad: 6 },
    { idTransaccion: 'jan-sale', mes: '2026-01', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 1 }
  ], inventory, new Date(2026, 1, 1));

  const november = report.months.find(month => month.monthKey === '2025-11');
  const december = report.months.find(month => month.monthKey === '2025-12');
  const january = report.months.find(month => month.monthKey === '2026-01');
  assert.equal(november.stockBaseInicial, 15);
  assert.equal(december.stockBaseInicial, 14);
  assert.equal(january.stockBaseInicial, 5);
  assert.equal(december.unidades, 3);
  assert.equal(december.unidadesSinCosto, 0);
  assert.equal(january.unidades, 1);
  assert.equal(january.unidadesSinCosto, 1);
  assert.equal(report.byAccessory.find(item => item.monthKey === '2025-12' && item.idArticulo === 'FOR-01').stockBaseInicial, 6);
  assert.equal(report.byAccessory.find(item => item.monthKey === '2025-12' && item.idArticulo === 'FOR-01').valorEstimado, null);
});

test('marca stock base como no disponible cuando el saldo inicial no está documentado', () => {
  const report = createMonthlyDispatchReport([
    { mes: '2025-10', tipoMovimiento: 'Salida', estado: 'Confirmado', idArticulo: 'FOR-01', cantidad: 1 }
  ], [{ ...inventory[1], stockInicial: null }], new Date(2025, 11, 1));

  assert.equal(report.months[0].stockBaseInicial, null);
  assert.equal(report.months[0].articulosStockBaseNoDisponible, 1);
  assert.equal(report.byAccessory[0].stockBaseInicial, null);
  assert.equal(report.details[0].costoUnitarioCatalogo, null);
  assert.equal(report.details[0].valorEstimado, null);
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
    },
    {
      idTransaccion: '2',
      fechaHora: '2025-10-13T12:00:00Z',
      mes: '2025-10',
      tipoMovimiento: 'Salida',
      estado: 'Confirmado',
      idArticulo: 'CARG-01',
      cantidad: 1,
      clienteProveedor: 'Cliente',
      regional: 'Bogotá',
      entregadoA: 'Usuario',
      registradoPor: 'Operador'
    }
  ], inventory, new Date(2025, 11, 1));
  const workbook = createMonthlyDispatchWorkbook(report, XLSX);
  const monthlySheet = workbook.Sheets['Octubre de 2025'];
  const detailTitleRow = 8;

  assert.deepEqual(workbook.SheetNames, ['Resumen mensual', 'Octubre de 2025', 'Noviembre de 2025']);
  assert.equal(monthlySheet.A1.s.fill.fgColor.rgb, '17324D');
  assert.equal(monthlySheet.A4.v, 'SKU');
  assert.equal(monthlySheet.A4.s.fill.fgColor.rgb, 'D71920');
  assert.equal(monthlySheet['!autofilter'].ref, 'A4:G6');
  assert.equal(monthlySheet[`A${detailTitleRow}`].v, 'Detalle de salidas · octubre de 2025');
  assert.equal(monthlySheet[`B${detailTitleRow + 1}`].v, 'SKU');
  assert.equal(monthlySheet[`B${detailTitleRow + 2}`].v, 'FOR-01');
  assert.equal(monthlySheet.F4.v, 'Costo unitario actual catálogo (COP)');
  assert.equal(monthlySheet.F5.v, 'Sin costo');
  assert.equal(monthlySheet.G5.v, 'Pendiente de valoración');
  assert.equal(monthlySheet.F6.v, 12000);
  assert.equal(monthlySheet.G6.v, 12000);
  assert.equal(monthlySheet.E10.v, 'Sin costo');
  assert.equal(monthlySheet.F10.v, 'Pendiente de valoración');
  assert.equal(monthlySheet.E11.v, 12000);
  assert.equal(monthlySheet.F11.v, 12000);

  const saved = XLSX.read(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }), {
    type: 'buffer',
    cellStyles: true
  });
  assert.equal(saved.Sheets['Octubre de 2025'].A4.s.fgColor.rgb, 'D71920');
});
