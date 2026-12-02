const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

function getMonthKey(movement) {
  if (monthPattern.test(movement.mes || '')) return movement.mes;
  const date = movement.fechaHora instanceof Date ? movement.fechaHora : new Date(movement.fechaHora);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function nextMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const next = new Date(year, month, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(monthKey) {
  const date = new Date(`${monthKey}-01T12:00:00`);
  return new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(date);
}

export function createMonthlyDispatchReport(movements, inventory, now = new Date()) {
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const descriptions = new Map(inventory.map(item => [item.idArticulo, item.descripcion || item.idArticulo]));
  const dispatches = movements.flatMap(movement => {
    const monthKey = getMonthKey(movement);
    const quantity = Number(movement.cantidad);
    const status = String(movement.estado || 'Confirmado').trim().toLowerCase();
    if (
      movement.tipoMovimiento !== 'Salida' ||
      status !== 'confirmado' ||
      !monthKey ||
      monthKey >= currentMonth ||
      !movement.idArticulo ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) return [];
    return [{ ...movement, monthKey, quantity }];
  });

  if (!dispatches.length) return { months: [], byAccessory: [], details: [], totalUnits: 0 };

  const firstMonth = dispatches.reduce(
    (first, movement) => movement.monthKey < first ? movement.monthKey : first,
    currentMonth
  );
  const monthTotals = new Map();
  for (let monthKey = firstMonth; monthKey < currentMonth; monthKey = nextMonth(monthKey)) {
    monthTotals.set(monthKey, { unidades: 0, referencias: new Set(), salidas: 0 });
  }

  const accessoryTotals = new Map();
  let totalUnits = 0;
  for (const movement of dispatches) {
    const month = monthTotals.get(movement.monthKey);
    if (!month) continue;
    month.unidades += movement.quantity;
    month.referencias.add(movement.idArticulo);
    month.salidas++;
    totalUnits += movement.quantity;

    const key = `${movement.monthKey}\u0000${movement.idArticulo}`;
    const accessory = accessoryTotals.get(key) || {
      mes: formatMonth(movement.monthKey),
      monthKey: movement.monthKey,
      idArticulo: movement.idArticulo,
      descripcion: descriptions.get(movement.idArticulo) || movement.idArticulo,
      unidades: 0,
      salidas: 0
    };
    accessory.unidades += movement.quantity;
    accessory.salidas++;
    accessoryTotals.set(key, accessory);
  }

  return {
    months: [...monthTotals].map(([monthKey, totals]) => ({
      monthKey,
      mes: formatMonth(monthKey),
      unidades: totals.unidades,
      referencias: totals.referencias.size,
      salidas: totals.salidas
    })),
    byAccessory: [...accessoryTotals.values()]
      .sort((first, second) =>
        first.monthKey.localeCompare(second.monthKey) ||
        second.unidades - first.unidades ||
        first.descripcion.localeCompare(second.descripcion)
      ),
    details: dispatches
      .sort((first, second) =>
        first.monthKey.localeCompare(second.monthKey) ||
        String(first.fechaHora).localeCompare(String(second.fechaHora))
      )
      .map(movement => ({
        ...movement,
        mes: formatMonth(movement.monthKey),
        descripcion: descriptions.get(movement.idArticulo) || movement.idArticulo
      })),
    totalUnits
  };
}
