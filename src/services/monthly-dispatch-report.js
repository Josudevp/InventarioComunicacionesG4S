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
  const catalog = new Map(inventory.map(item => [item.idArticulo, item]));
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
    monthTotals.set(monthKey, {
      unidades: 0,
      referencias: new Set(),
      salidas: 0,
      valorEstimadoDespachos: 0,
      unidadesSinCosto: 0
    });
  }

  const accessoryTotals = new Map();
  const initialBalances = new Map(inventory.map(item => {
    const openingStock = item.stockInicial;
    return [item.idArticulo, openingStock == null || openingStock === '' || !Number.isFinite(Number(openingStock))
      ? null
      : Number(openingStock)];
  }));
  const movementEffects = {
    Entrada: 1,
    'Ajuste positivo': 1,
    Salida: -1,
    Devolucion: -1,
    'Ajuste negativo': -1,
    'Baja por daño': -1
  };
  const openingByMonth = new Map();
  for (const monthKey of monthTotals.keys()) {
    const balances = new Map([...initialBalances].map(([sku, balance]) => [sku, {
      balance,
      unknown: false
    }]));
    for (const movement of movements) {
      const status = String(movement.estado || 'Confirmado').trim().toLowerCase();
      if (!movement.idArticulo || !balances.has(movement.idArticulo) ||
        !['confirmado', 'reversado'].includes(status)) continue;
      const movementMonth = getMonthKey(movement);
      const balance = balances.get(movement.idArticulo);
      const effect = movementEffects[movement.tipoMovimiento];
      const quantity = Number(movement.cantidad);
      if (movementMonth && movementMonth >= monthKey) continue;
      if (!effect || !Number.isInteger(quantity) || quantity < 1 || balance.balance === null) {
        balance.unknown = true;
      } else if (!movementMonth) {
        balance.unknown = true;
      } else if (!balance.unknown) {
        balance.balance += effect * quantity;
      }
    }
    openingByMonth.set(monthKey, balances);
  }

  let totalUnits = 0;
  for (const [monthKey, balances] of openingByMonth) {
    let stockBaseInicial = 0;
    let articulosStockBaseNoDisponible = 0;
    for (const balance of balances.values()) {
      if (balance.balance === null || balance.unknown) articulosStockBaseNoDisponible++;
      else stockBaseInicial += balance.balance;
    }
    const totals = monthTotals.get(monthKey);
    totals.stockBaseInicial = articulosStockBaseNoDisponible ? null : stockBaseInicial;
    totals.articulosStockBaseNoDisponible = articulosStockBaseNoDisponible;
  }

  for (const [monthKey, month] of monthTotals) {
    for (const item of inventory) {
      const key = `${monthKey}\u0000${item.idArticulo}`;
      const opening = openingByMonth.get(monthKey).get(item.idArticulo);
      accessoryTotals.set(key, {
        mes: formatMonth(monthKey),
        monthKey,
        idArticulo: item.idArticulo,
        descripcion: item.descripcion || item.idArticulo,
        stockBaseInicial: opening.balance === null || opening.unknown ? null : opening.balance,
        costoUnitarioCatalogo: Number(item.costoUnitario) > 0 ? Number(item.costoUnitario) : null,
        unidades: 0,
        salidas: 0,
        valorEstimado: Number(item.costoUnitario) > 0 ? 0 : null
      });
    }
  }

  for (const movement of dispatches) {
    const month = monthTotals.get(movement.monthKey);
    if (!month) continue;
    month.unidades += movement.quantity;
    month.referencias.add(movement.idArticulo);
    month.salidas++;
    totalUnits += movement.quantity;

    const key = `${movement.monthKey}\u0000${movement.idArticulo}`;
    const item = catalog.get(movement.idArticulo);
    const accessory = accessoryTotals.get(key) || {
      mes: formatMonth(movement.monthKey),
      monthKey: movement.monthKey,
      idArticulo: movement.idArticulo,
      descripcion: item?.descripcion || movement.idArticulo,
      stockBaseInicial: null,
      costoUnitarioCatalogo: Number(item?.costoUnitario) > 0 ? Number(item.costoUnitario) : null,
      unidades: 0,
      salidas: 0,
      valorEstimado: Number(item?.costoUnitario) > 0 ? 0 : null
    };
    accessory.unidades += movement.quantity;
    accessory.salidas++;
    if (accessory.valorEstimado === null) month.unidadesSinCosto += movement.quantity;
    else {
      const subtotal = movement.quantity * accessory.costoUnitarioCatalogo;
      accessory.valorEstimado += subtotal;
      month.valorEstimadoDespachos += subtotal;
    }
    accessoryTotals.set(key, accessory);
  }

  return {
    months: [...monthTotals].map(([monthKey, totals]) => ({
      monthKey,
      mes: formatMonth(monthKey),
      unidades: totals.unidades,
      referencias: totals.referencias.size,
      salidas: totals.salidas,
      stockBaseInicial: totals.stockBaseInicial,
      articulosStockBaseNoDisponible: totals.articulosStockBaseNoDisponible,
      valorEstimadoDespachos: totals.valorEstimadoDespachos,
      unidadesSinCosto: totals.unidadesSinCosto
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
        descripcion: catalog.get(movement.idArticulo)?.descripcion || movement.idArticulo,
        costoUnitarioCatalogo: Number(catalog.get(movement.idArticulo)?.costoUnitario) > 0
          ? Number(catalog.get(movement.idArticulo).costoUnitario)
          : null,
        valorEstimado: Number(catalog.get(movement.idArticulo)?.costoUnitario) > 0
          ? movement.quantity * Number(catalog.get(movement.idArticulo).costoUnitario)
          : null
      })),
    totalUnits
  };
}
