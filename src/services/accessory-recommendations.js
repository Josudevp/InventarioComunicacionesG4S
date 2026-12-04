const SHARED_TEMPERED_GLASS_MODELS = new Set(['G22', 'G23', 'G24']);
const BACKUP_UNITS = 5;

function extractModelCodes(value) {
  const normalized = String(value || '').toUpperCase();
  return [...normalized.matchAll(/\bG[\s-]?(\d{2})\b/g)]
    .map(match => `G${match[1]}`);
}

function isAvailablePhone(equipment) {
  if (equipment.estado !== 'Disponible') return false;

  const model = String(equipment.modelo || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const condition = String(equipment.danoReparacion || '').trim().toUpperCase();
  const location = String(equipment.ubicacionSam || '').toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const isG8PowerTouch = model.includes('MOTO G8 POWER TOUCH');
  const isMotoG8 = !isG8PowerTouch && /(?:^|[\s-])MOTO G8(?:$|[\s-])/.test(model);
  const isDispositionWarehouse = condition === 'BUEN ESTADO' &&
    location.includes('BODEGA DISPOSICION FINAL');

  return !isG8PowerTouch && !isMotoG8 && !isDispositionWarehouse;
}

function isTemperedGlass(item) {
  const category = String(item.categoria || '').toLowerCase();
  const id = String(item.idArticulo || '').toUpperCase();
  const description = String(item.descripcion || '').toLowerCase();
  return category.includes('vidrio') || category.includes('templado') ||
    id.startsWith('VID-') || description.includes('vidrio templado');
}

function isCharger(item) {
  return String(item.categoria || '').toLowerCase().includes('cargador') ||
    String(item.idArticulo || '').toUpperCase().startsWith('CARG-') ||
    String(item.descripcion || '').toLowerCase().includes('cargador');
}

export function calculateAccessoryRecommendations(accessories, equipment) {
  const availableByModel = new Map();
  let availableEquipment = 0;
  for (const phone of equipment) {
    if (!isAvailablePhone(phone)) continue;
    availableEquipment += 1;
    for (const model of new Set(extractModelCodes(phone.modelo))) {
      availableByModel.set(model, (availableByModel.get(model) || 0) + 1);
    }
  }

  const recommendations = new Map();
  for (const accessory of accessories) {
    const id = String(accessory.idArticulo || '');
    if (isCharger(accessory)) {
      const currentStock = Number(accessory.stockActual) || 0;
      recommendations.set(id, {
        availablePhones: [],
        recommendedStock: availableEquipment,
        currentStock,
        unitsToAdd: Math.max(availableEquipment - currentStock, 0)
      });
      continue;
    }

    const models = new Set(extractModelCodes(`${id} ${accessory.descripcion || ''}`));
    if (!models.size) continue;

    if (isTemperedGlass(accessory) &&
        [...models].some(model => SHARED_TEMPERED_GLASS_MODELS.has(model))) {
      SHARED_TEMPERED_GLASS_MODELS.forEach(model => models.add(model));
    }

    const availablePhones = [...models].map(model => ({
      model,
      count: availableByModel.get(model) || 0
    }));
    const recommendedStock = availablePhones.reduce((total, model) => total + model.count, BACKUP_UNITS);
    const currentStock = Number(accessory.stockActual) || 0;
    recommendations.set(id, {
      availablePhones,
      recommendedStock,
      currentStock,
      unitsToAdd: Math.max(recommendedStock - currentStock, 0)
    });
  }
  return recommendations;
}

export function isSharedTemperedGlass(item) {
  return isTemperedGlass(item) &&
    extractModelCodes(`${item.idArticulo || ''} ${item.descripcion || ''}`)
      .some(model => SHARED_TEMPERED_GLASS_MODELS.has(model));
}
