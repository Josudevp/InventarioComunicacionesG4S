import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateAccessoryRecommendations } from '../src/services/accessory-recommendations.js';

test('recommends available phones plus five backup units for a model-specific accessory', () => {
  const recommendations = calculateAccessoryRecommendations(
    [{ idArticulo: 'FOR-G23', descripcion: 'Forro Moto G23', stockActual: 2 }],
    [
      { modelo: 'MOTO G23', estado: 'Disponible' },
      { modelo: 'MOTO G23', estado: 'Disponible' },
      { modelo: 'MOTO G23', estado: 'Dañado' },
      { modelo: 'MOTO G24', estado: 'Disponible' }
    ]
  );

  assert.deepEqual(recommendations.get('FOR-G23'), {
    availablePhones: [{ model: 'G23', count: 2 }],
    recommendedStock: 7,
    currentStock: 2,
    unitsToAdd: 5
  });
});

test('combines G22, G23 and G24 availability for shared tempered glass', () => {
  const recommendations = calculateAccessoryRecommendations(
    [{ idArticulo: 'VID-G22', categoria: 'Vidrio Templado', stockActual: 4 }],
    [
      { modelo: 'MOTO G22', estado: 'Disponible' },
      { modelo: 'MOTO G22', estado: 'Disponible' },
      { modelo: 'MOTO G23', estado: 'Disponible' },
      { modelo: 'MOTO G24', estado: 'Disponible' },
      { modelo: 'MOTO G24', estado: 'Disponible', danoReparacion: 'BUEN ESTADO', ubicacionSam: 'BODEGA DISPOSICION FINAL' }
    ]
  );

  assert.deepEqual(recommendations.get('VID-G22'), {
    availablePhones: [
      { model: 'G22', count: 2 },
      { model: 'G23', count: 1 },
      { model: 'G24', count: 1 }
    ],
    recommendedStock: 9,
    currentStock: 4,
    unitsToAdd: 5
  });
});

test('does not recommend an accessory without an identifiable phone model', () => {
  const recommendations = calculateAccessoryRecommendations(
    [{ idArticulo: 'CARG-USB', descripcion: 'Cargador USB', stockActual: 3 }],
    [{ modelo: 'MOTO G23', estado: 'Disponible' }]
  );

  assert.deepEqual(recommendations.get('CARG-USB'), {
    availablePhones: [],
    recommendedStock: 1,
    currentStock: 3,
    unitsToAdd: 0
  });
});

test('recommends enough chargers for all available equipment after current stock', () => {
  const recommendations = calculateAccessoryRecommendations(
    [{ idArticulo: 'CARG-TIPOC', descripcion: 'Cargador Tipo C', stockActual: 1 }],
    [
      { modelo: 'MOTO G23', estado: 'Disponible' },
      { modelo: 'MOTO G24', estado: 'Disponible' },
      { modelo: 'MOTO G8', estado: 'Disponible' },
      { modelo: 'MOTO G22', estado: 'En reparación' }
    ]
  );

  assert.deepEqual(recommendations.get('CARG-TIPOC'), {
    availablePhones: [],
    recommendedStock: 2,
    currentStock: 1,
    unitsToAdd: 1
  });
});
