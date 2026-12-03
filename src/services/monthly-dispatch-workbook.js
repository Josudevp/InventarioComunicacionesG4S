const colors = {
  navy: '17324D',
  red: 'D71920',
  teal: '176B70',
  white: 'FFFFFF',
  ink: '253247',
  stripe: 'F1F5F9',
  border: 'D9E2EC',
  subtitle: 'E8EEF4'
};
const bodyBorder = { bottom: { style: 'thin', color: { rgb: colors.border } } };

function formatMonthName(monthKey) {
  const date = new Date(`${monthKey}-01T12:00:00`);
  const label = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(date);
  return label.charAt(0).toLocaleUpperCase('es-CO') + label.slice(1);
}

function createStyledTable(XLSX, { title, subtitle, headers, rows, widths, numericColumns = [] }) {
  const columnCount = headers.length;
  const worksheet = XLSX.utils.aoa_to_sheet([
    [title],
    [subtitle],
    [],
    headers,
    ...rows
  ]);
  const titleRange = { s: { r: 0, c: 0 }, e: { r: 0, c: columnCount - 1 } };
  const subtitleRange = { s: { r: 1, c: 0 }, e: { r: 1, c: columnCount - 1 } };
  worksheet['!merges'] = [titleRange, subtitleRange];
  worksheet['!cols'] = widths.map(wch => ({ wch }));
  worksheet['!rows'] = [{ hpt: 30 }, { hpt: 22 }, { hpt: 8 }, { hpt: 28 }];

  const titleStyle = {
    fill: { patternType: 'solid', fgColor: { rgb: colors.navy } },
    font: { bold: true, color: { rgb: colors.white }, sz: 16 },
    alignment: { vertical: 'center', horizontal: 'left' }
  };
  const subtitleStyle = {
    fill: { patternType: 'solid', fgColor: { rgb: colors.subtitle } },
    font: { bold: true, color: { rgb: colors.ink }, sz: 10 },
    alignment: { vertical: 'center', horizontal: 'left' }
  };
  const headerStyle = {
    fill: { patternType: 'solid', fgColor: { rgb: colors.red } },
    font: { bold: true, color: { rgb: colors.white }, sz: 10 },
    alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
    border: { bottom: { style: 'medium', color: { rgb: colors.navy } } }
  };
  for (let column = 0; column < columnCount; column++) {
    for (const [row, style] of [[0, titleStyle], [1, subtitleStyle]]) {
      const address = XLSX.utils.encode_cell({ r: row, c: column });
      worksheet[address] ||= { t: 's', v: '' };
      worksheet[address].s = style;
    }
    const headerAddress = XLSX.utils.encode_cell({ r: 3, c: column });
    worksheet[headerAddress].s = headerStyle;
  }

  rows.forEach((_row, rowIndex) => {
    const sheetRow = rowIndex + 4;
    worksheet['!rows'][sheetRow] = { hpt: 22 };
    for (let column = 0; column < columnCount; column++) {
      const address = XLSX.utils.encode_cell({ r: sheetRow, c: column });
      const cell = worksheet[address];
      cell.s = {
        fill: {
          patternType: 'solid',
          fgColor: { rgb: rowIndex % 2 ? colors.stripe : colors.white }
        },
        font: { color: { rgb: colors.ink }, sz: 10 },
        alignment: { vertical: 'center', horizontal: numericColumns.includes(column) ? 'right' : 'left' },
        border: bodyBorder
      };
      if (numericColumns.includes(column)) cell.z = '#,##0';
    }
  });

  const lastRow = Math.max(4, rows.length + 4);
  worksheet['!autofilter'] = {
    ref: `A4:${XLSX.utils.encode_col(columnCount - 1)}${lastRow}`
  };
  return worksheet;
}

export function createMonthlyDispatchWorkbook(report, XLSX) {
  const workbook = XLSX.utils.book_new();
  const monthRows = report.months.map(month => [
    month.mes,
    month.unidades,
    month.referencias,
    month.salidas,
    month.stockBaseInicial ?? 'No disponible',
    month.valorEstimadoDespachos,
    month.unidadesSinCosto
  ]);
  XLSX.utils.book_append_sheet(workbook, createStyledTable(XLSX, {
    title: 'Unidades despachadas por mes',
    subtitle: `${report.totalUnits.toLocaleString('es-CO')} unidades despachadas · el stock base es informativo y no se suma · costo estimado usa el catálogo actual`,
    headers: ['Mes', 'Unidades despachadas', 'Referencias', 'Registros de salida', 'Stock base al inicio', 'Costo estimado conocido (COP)', 'Unidades sin costo'],
    rows: monthRows,
    widths: [24, 22, 14, 21, 22, 30, 20],
    numericColumns: [1, 2, 3, 4, 5, 6]
  }), 'Resumen mensual');

  for (const month of report.months) {
    const accessories = report.byAccessory
      .filter(item => item.monthKey === month.monthKey)
      .map(item => [
        item.idArticulo,
        item.descripcion,
        item.stockBaseInicial ?? 'No disponible',
        item.unidades,
        item.salidas,
        item.costoUnitarioCatalogo ?? 'Sin costo',
        item.valorEstimado ?? 'Pendiente de valoración'
      ]);
    const details = report.details
      .filter(item => item.monthKey === month.monthKey)
      .map(item => [
        item.fechaHora ? new Date(item.fechaHora) : '',
        item.idArticulo,
        item.descripcion,
        item.quantity,
        item.costoUnitarioCatalogo ?? 'Sin costo',
        item.valorEstimado ?? 'Pendiente de valoración',
        item.clienteProveedor,
        item.regional,
        item.entregadoA,
        item.registradoPor,
        item.idTransaccion
      ]);
    const worksheet = createStyledTable(XLSX, {
      title: `Despachos de accesorios · ${month.mes}`,
      subtitle: `${month.unidades.toLocaleString('es-CO')} unidades · ${month.referencias} referencias · ${month.salidas} registros`,
      headers: ['SKU', 'Descripción', 'Stock base al inicio', 'Unidades despachadas', 'Registros de salida', 'Costo unitario actual catálogo (COP)', 'Subtotal estimado (COP)'],
      rows: accessories,
      widths: [18, 30, 22, 22, 20, 34, 28],
      numericColumns: [2, 3, 4, 5, 6]
    });
    const detailsTitleRow = accessories.length + 6;
    const detailsHeaderRow = detailsTitleRow + 1;
    const detailColumns = [
      'Fecha y hora',
      'SKU',
      'Descripción',
      'Unidades',
      'Costo unitario actual catálogo (COP)',
      'Subtotal estimado (COP)',
      'Cliente',
      'Regional',
      'Entregado a',
      'Registrado por',
      'ID transacción'
    ];
    const detailRows = details.map(row => {
      const converted = row.map(value => value instanceof Date ? value : value ?? '');
      return converted;
    });
    XLSX.utils.sheet_add_aoa(worksheet, [
      [`Detalle de salidas · ${month.mes}`],
      detailColumns,
      ...detailRows
    ], { origin: { r: detailsTitleRow - 1, c: 0 } });
    worksheet['!merges'].push({
      s: { r: detailsTitleRow - 1, c: 0 },
      e: { r: detailsTitleRow - 1, c: detailColumns.length - 1 }
    });
    worksheet['!rows'][detailsTitleRow - 1] = { hpt: 26 };
    const detailTitleStyle = {
      fill: { patternType: 'solid', fgColor: { rgb: colors.teal } },
      font: { bold: true, color: { rgb: colors.white }, sz: 12 },
      alignment: { vertical: 'center', horizontal: 'left' }
    };
    const detailHeaderStyle = {
      fill: { patternType: 'solid', fgColor: { rgb: colors.red } },
      font: { bold: true, color: { rgb: colors.white }, sz: 10 },
      alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
      border: { bottom: { style: 'medium', color: { rgb: colors.navy } } }
    };
    for (let column = 0; column < detailColumns.length; column++) {
      const titleAddress = XLSX.utils.encode_cell({ r: detailsTitleRow - 1, c: column });
      worksheet[titleAddress] ||= { t: 's', v: '' };
      worksheet[titleAddress].s = detailTitleStyle;
      worksheet[XLSX.utils.encode_cell({ r: detailsHeaderRow - 1, c: column })].s = detailHeaderStyle;
    }
    detailRows.forEach((row, rowIndex) => {
      const sheetRow = detailsHeaderRow + rowIndex + 1;
      worksheet['!rows'][sheetRow - 1] = { hpt: 22 };
      row.forEach((value, column) => {
        const cell = worksheet[XLSX.utils.encode_cell({ r: sheetRow - 1, c: column })];
        cell.s = {
          fill: {
            patternType: 'solid',
            fgColor: { rgb: rowIndex % 2 ? colors.stripe : colors.white }
          },
          font: { color: { rgb: colors.ink }, sz: 10 },
          alignment: { vertical: 'center', horizontal: [3, 4, 5].includes(column) ? 'right' : 'left', wrapText: true },
          border: bodyBorder
        };
        if (column === 0 && value) cell.z = 'dd/mm/yyyy hh:mm';
        if ([3, 4, 5].includes(column) && typeof value === 'number') cell.z = '#,##0';
      });
    });
    worksheet['!cols'] = [22, 18, 30, 16, 30, 26, 24, 20, 25, 24, 30].map(wch => ({ wch }));

    const sheetName = formatMonthName(month.monthKey);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  return workbook;
}
