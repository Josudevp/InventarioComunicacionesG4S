import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccessoryRequestEmail } from '../src/services/accessory-request-email.js';

test('formats a communications request using the supplier email template', () => {
  const email = createAccessoryRequestEmail({
    type: 'Comunicaciones',
    shortId: 'ABC123',
    items: [{ descripcion: 'Vidrio G22-23-24', cantidad: 40 }]
  });

  assert.equal(email.subject, 'Solicitud de accesorios para Comunicaciones SOL-ABC123');
  assert.equal(email.body, [
    'Buen día,',
    '',
    'Solicito su colaboración con la gestión de los siguientes accesorios para Comunicaciones:',
    '',
    '- Vidrio G22-23-24: 40 unidades',
    '',
    'Esto con el fin de atender solicitudes pendientes de los aplicativos.',
    '',
    'Quedo atento a la confirmación.',
    '',
    'Muchas gracias.'
  ].join('\n'));
});

test('formats and groups a client request for copying into an email', () => {
  const email = createAccessoryRequestEmail({
    type: 'Cliente',
    shortId: 'ABC123',
    items: [
      { cliente: 'Cliente A', descripcion: 'Vidrio G22', cantidad: 1 },
      { cliente: 'Cliente B', descripcion: 'Rollo de espuma', cantidad: 2 }
    ]
  });

  assert.equal(email.subject, 'Solicitud de accesorios para Cliente A, Cliente B SOL-ABC123');
  assert.match(email.body, /Para el cliente Cliente A:\n- Vidrio G22: 1 unidad/);
  assert.match(email.body, /Para el cliente Cliente B:\n- Rollo de espuma: 2 unidades/);
  assert.match(email.body, /solicitudes pendientes de los aplicativos/);
});