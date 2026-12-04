function formatAccessoryLines(items) {
  return items.map(item => {
    const quantity = Number(item.cantidad);
    return `- ${item.descripcion || item.idArticulo}: ${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
  });
}

export function createAccessoryRequestEmail({ type, items, shortId = '' }) {
  const isCommunications = type === 'Comunicaciones';
  const clients = [...new Set(items.map(item => String(item.cliente || '').trim()).filter(Boolean))];
  const recipient = isCommunications ? 'Comunicaciones' : clients.join(', ');
  const subject = `Solicitud de accesorios para ${recipient}${shortId ? ` SOL-${shortId}` : ''}`;
  let accessoryLines;

  if (isCommunications) {
    accessoryLines = formatAccessoryLines(items);
  } else {
    const itemsByClient = new Map();
    items.forEach(item => {
      const client = String(item.cliente || '').trim();
      if (!itemsByClient.has(client)) itemsByClient.set(client, []);
      itemsByClient.get(client).push(item);
    });
    accessoryLines = [...itemsByClient].flatMap(([client, clientItems]) => [
      `Para el cliente ${client}:`,
      ...formatAccessoryLines(clientItems)
    ]);
  }

  const body = [
    'Buen día,',
    '',
    `Solicito su colaboración con la gestión de los siguientes accesorios para ${recipient}:`,
    '',
    ...accessoryLines,
    '',
    'Esto con el fin de atender solicitudes pendientes de los aplicativos.',
    '',
    'Quedo atento a la confirmación.',
    '',
    'Muchas gracias.'
  ].join('\n');

  return { subject, body };
}