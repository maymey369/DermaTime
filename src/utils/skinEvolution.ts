/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  SkinState,
  HistoricalTreatment,
  RoutineIngredient,
  ModernMyth,
  HISTORICAL_ERAS,
  DETAILED_INGREDIENTS,
  calculateSkinHealthScore,
} from '../data/skincareData';

export interface CumulativeExposure {
  cumulativeUV: number;        // 0-100: radiación UV acumulada (persistente, no se borra con cremas)
  oxidativeStress: number;     // 0-100: estrés oxidativo acumulado (antioxidantes lo atenúan parcialmente)
  toxicExposure: number;       // 0-100: exposición repetida a plomo/radio (persistente)
  recurrentIrritation: number; // 0-100: irritación/inflamación recurrente (recuperable progresivamente)
  barrierDamage: number;       // 0-100: deterioro estructural de barrera (recuperable progresivamente)
  protectiveCare: number;      // 0-100: protección y cuidados acumulados
}

export interface EvolutionSnapshot {
  label: string;
  eraId: string;
  skinState: SkinState;
  skinHealth: number;
  exposure: CumulativeExposure;
  uvShieldStrength: number;
}

export interface EraExposureRecord {
  eraId: string;
  practicesCount: number;
  harmfulCount: number;
  protectiveCount: number;
  uvGain: number;
  oxidativeGain: number;
  toxicGain: number;
  careGain: number;
}

export interface SkinEvolutionState {
  exposure: CumulativeExposure;
  uvShieldStrength: number; // 0-100: prevención activa frente a NUEVAS exposiciones UV
  initialSnapshot: EvolutionSnapshot;
  afterExperimentSnapshot: EvolutionSnapshot | null;
  afterCareSnapshot: EvolutionSnapshot | null;
  eraRecords: Record<string, EraExposureRecord>;
  totalEvents: number;
}

export interface ExposureProfile {
  category: 'experiment' | 'care';
  eraId?: string;
  uvDelta?: number;
  oxidativeDelta?: number;
  toxicDelta?: number;
  irritationDelta?: number;
  barrierDelta?: number;
  careDelta?: number;
  /** Reducción parcial progresiva (se expresa en positivo y se resta con tope gradual) */
  barrierRecovery?: number;
  irritationRecovery?: number;
  oxidativeRecovery?: number;
  activatesUvShield?: boolean;
  uvShieldGain?: number;
  uvShieldConsume?: number;
  isHarmfulPractice?: boolean;
}

const clamp100 = (val: number): number => Math.max(0, Math.min(100, Math.round(val)));

const VALID_ERA_IDS = new Set<string>(HISTORICAL_ERAS.map((e) => e.id));

const SAFE_FALLBACK_SKIN_STATE: SkinState = {
  hydration: 65,
  irritation: 15,
  blemishes: 20,
  hyperpigmentation: 15,
  oiliness: 35,
  barrierHealth: 70,
};

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

function isFiniteInRange(val: unknown, min: number, max: number): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

function isValidSkinState(val: unknown): val is SkinState {
  if (!isPlainObject(val)) return false;
  const keys: (keyof SkinState)[] = [
    'hydration',
    'irritation',
    'blemishes',
    'hyperpigmentation',
    'oiliness',
    'barrierHealth',
  ];
  return keys.every((k) => isFiniteInRange(val[k], 0, 100));
}

export function createEmptyExposure(): CumulativeExposure {
  return {
    cumulativeUV: 0,
    oxidativeStress: 0,
    toxicExposure: 0,
    recurrentIrritation: 0,
    barrierDamage: 0,
    protectiveCare: 0,
  };
}

function createInitialEraRecords(): Record<string, EraExposureRecord> {
  const records: Record<string, EraExposureRecord> = {};
  for (const era of HISTORICAL_ERAS) {
    records[era.id] = {
      eraId: era.id,
      practicesCount: 0,
      harmfulCount: 0,
      protectiveCount: 0,
      uvGain: 0,
      oxidativeGain: 0,
      toxicGain: 0,
      careGain: 0,
    };
  }
  return records;
}

export function createInitialEvolutionState(initialSkin: SkinState): SkinEvolutionState {
  const safeSkin: SkinState = isValidSkinState(initialSkin)
    ? {
        hydration: clamp100(initialSkin.hydration),
        irritation: clamp100(initialSkin.irritation),
        blemishes: clamp100(initialSkin.blemishes),
        hyperpigmentation: clamp100(initialSkin.hyperpigmentation),
        oiliness: clamp100(initialSkin.oiliness),
        barrierHealth: clamp100(initialSkin.barrierHealth),
      }
    : { ...SAFE_FALLBACK_SKIN_STATE };
  const exposure = createEmptyExposure();
  const initialSnapshot: EvolutionSnapshot = {
    label: 'Estado inicial',
    eraId: HISTORICAL_ERAS[0]?.id ?? 'egipto',
    skinState: safeSkin,
    skinHealth: calculateSkinHealthScore(safeSkin),
    exposure: { ...exposure },
    uvShieldStrength: 0,
  };

  return {
    exposure,
    uvShieldStrength: 0,
    initialSnapshot,
    afterExperimentSnapshot: null,
    afterCareSnapshot: null,
    eraRecords: createInitialEraRecords(),
    totalEvents: 0,
  };
}

/**
 * Perfiles de exposición acumulada ligados a las prácticas históricas y sus condiciones ambientales.
 */
const HISTORICAL_TREATMENT_PROFILES: Record<string, ExposureProfile> = {
  // Antiguo Egipto (alta radiación UV desértica y clima árido)
  egipto_miel: {
    category: 'care',
    eraId: 'egipto',
    uvDelta: 4, // Exposición solar ambiental antigua sin filtro UV moderno
    careDelta: 8,
    barrierRecovery: 5,
    irritationRecovery: 4,
    isHarmfulPractice: false,
  },
  egipto_aceites: {
    category: 'care',
    eraId: 'egipto',
    uvDelta: 5, // Emoliente frente al aire seco, pero no sustituye filtro UV
    careDelta: 8,
    barrierRecovery: 6,
    isHarmfulPractice: false,
  },
  egipto_alabastro: {
    category: 'experiment',
    eraId: 'egipto',
    uvDelta: 6,
    oxidativeDelta: 6,
    irritationDelta: 12,
    barrierDelta: 14,
    uvShieldConsume: 10,
    isHarmfulPractice: true,
  },
  egipto_kohl_plomo: {
    category: 'experiment',
    eraId: 'egipto',
    uvDelta: 4,
    oxidativeDelta: 8,
    toxicDelta: 16,
    irritationDelta: 8,
    barrierDelta: 6,
    isHarmfulPractice: true,
  },

  // Roma Antigua (termas, humo urbano, blanqueo con plomo)
  roma_caldarium: {
    category: 'care',
    eraId: 'roma',
    careDelta: 9,
    barrierRecovery: 6,
    irritationRecovery: 4,
    isHarmfulPractice: false,
  },
  roma_estrigil_fuerte: {
    category: 'experiment',
    eraId: 'roma',
    oxidativeDelta: 4,
    irritationDelta: 11,
    barrierDelta: 13,
    uvShieldConsume: 10,
    isHarmfulPractice: true,
  },
  roma_cerussa: {
    category: 'experiment',
    eraId: 'roma',
    oxidativeDelta: 10,
    toxicDelta: 22,
    irritationDelta: 16,
    barrierDelta: 16,
    isHarmfulPractice: true,
  },
  roma_pepino_leche: {
    category: 'care',
    eraId: 'roma',
    careDelta: 5,
    irritationRecovery: 4,
    barrierRecovery: 2, // Alivio superficial transitorio, recuperación estructural muy moderada
    isHarmfulPractice: false,
  },

  // Renacimiento (capas de plomo veneciano, acidez extrema sin control de pH)
  ren_cerusa_veneciana: {
    category: 'experiment',
    eraId: 'renacimiento',
    oxidativeDelta: 14,
    toxicDelta: 26,
    irritationDelta: 20,
    barrierDelta: 20,
    isHarmfulPractice: true,
  },
  ren_vinagre_azufre: {
    category: 'experiment',
    eraId: 'renacimiento',
    uvDelta: 4,
    oxidativeDelta: 8,
    irritationDelta: 15,
    barrierDelta: 15,
    uvShieldConsume: 12,
    isHarmfulPractice: true,
  },
  ren_clara_huevo: {
    category: 'experiment',
    eraId: 'renacimiento',
    barrierDelta: 2, // Efecto tensor físico pasajero sin beneficio de barrera
    isHarmfulPractice: false,
  },
  ren_agua_rosas: {
    category: 'care',
    eraId: 'renacimiento',
    careDelta: 5,
    irritationRecovery: 4,
    barrierRecovery: 3,
    isHarmfulPractice: false,
  },

  // Siglo XX (radiación ionizante, bronceado sin SPF, oclusivos purificados, primeros retinoides)
  s20_crema_radio: {
    category: 'experiment',
    eraId: 'siglo20',
    // Radiación ionizante (sales de radio y torio): se modela con toxicidad persistente y estrés oxidativo, nunca como radiación UV
    oxidativeDelta: 24,
    toxicDelta: 30,
    irritationDelta: 20,
    barrierDelta: 22,
    isHarmfulPractice: true,
  },
  s20_aceite_bronceador: {
    category: 'experiment',
    eraId: 'siglo20',
    uvDelta: 24,
    oxidativeDelta: 18,
    irritationDelta: 12,
    barrierDelta: 12,
    isHarmfulPractice: true,
  },
  s20_cold_cream: {
    category: 'care',
    eraId: 'siglo20',
    careDelta: 9,
    barrierRecovery: 7,
    isHarmfulPractice: false,
  },
  s20_retinoides_inicial: {
    category: 'care',
    eraId: 'siglo20',
    uvDelta: 5, // Mayor sensibilidad ante exposición solar si no hay fotoprotección activa
    irritationDelta: 4,
    careDelta: 10,
    oxidativeRecovery: 5,
    isHarmfulPractice: false,
  },

  // Actualidad (evidencia dermatológica vs sobreexfoliación viral)
  act_protector_spf50: {
    category: 'care',
    eraId: 'actualidad',
    activatesUvShield: true,
    uvShieldGain: 85,
    careDelta: 14,
    oxidativeRecovery: 6,
    barrierRecovery: 5,
    isHarmfulPractice: false,
  },
  act_ceramidas_lipidos: {
    category: 'care',
    eraId: 'actualidad',
    careDelta: 14,
    barrierRecovery: 11,
    irritationRecovery: 8,
    isHarmfulPractice: false,
  },
  act_niacinamida_ha: {
    category: 'care',
    eraId: 'actualidad',
    careDelta: 12,
    barrierRecovery: 8,
    oxidativeRecovery: 6,
    irritationRecovery: 5,
    isHarmfulPractice: false,
  },
  act_sobreexfoliacion_viral: {
    category: 'experiment',
    eraId: 'actualidad',
    uvDelta: 12,
    oxidativeDelta: 12,
    irritationDelta: 18,
    barrierDelta: 20,
    uvShieldConsume: 25,
    isHarmfulPractice: true,
  },
};

export function getHistoricalTreatmentProfile(tr: HistoricalTreatment, currentEraId: string): ExposureProfile {
  const mapped = HISTORICAL_TREATMENT_PROFILES[tr.id];
  if (mapped) return mapped;
  return {
    category: tr.isHarmful ? 'experiment' : 'care',
    eraId: tr.eraId ?? currentEraId,
    irritationDelta: tr.isHarmful ? 10 : 0,
    barrierDelta: tr.isHarmful ? 10 : 0,
    careDelta: tr.isHarmful ? 0 : 7,
    barrierRecovery: tr.isHarmful ? 0 : 5,
    isHarmfulPractice: tr.isHarmful,
  };
}

export function getIngredientProfile(ing: RoutineIngredient, currentEraId: string): ExposureProfile {
  if (ing.family === 'filtros') {
    return {
      category: 'care',
      eraId: currentEraId,
      activatesUvShield: true,
      uvShieldGain: 80,
      careDelta: 13,
      oxidativeRecovery: 5,
      barrierRecovery: 4,
    };
  }
  if (ing.family === 'antioxidantes') {
    return {
      category: 'care',
      eraId: currentEraId,
      careDelta: 11,
      oxidativeRecovery: 9,
      barrierRecovery: 4,
    };
  }
  if (ing.family === 'barrera' || ing.family === 'hidratantes') {
    return {
      category: 'care',
      eraId: currentEraId,
      careDelta: 12,
      barrierRecovery: ing.family === 'barrera' ? 10 : 6,
      irritationRecovery: ing.family === 'barrera' ? 7 : 3,
    };
  }
  if (ing.family === 'retinoides') {
    return {
      category: 'care',
      eraId: currentEraId,
      careDelta: 9,
      uvDelta: ing.requiresSunscreenNextDay ? 4 : 0,
      irritationDelta: 3,
      oxidativeRecovery: 4,
    };
  }
  // ácidos o antiacné
  return {
    category: 'care',
    eraId: currentEraId,
    careDelta: 7,
    uvDelta: ing.requiresSunscreenNextDay ? 5 : 0,
    irritationDelta: 3,
    barrierRecovery: 2,
  };
}

export function getMythProfile(myth: ModernMyth, currentEraId: string): ExposureProfile {
  if (myth.id === 'mito_limon') {
    return {
      category: 'experiment',
      eraId: currentEraId,
      uvDelta: 16, // Fitofotodermatitis + UV
      oxidativeDelta: 12,
      irritationDelta: 16,
      barrierDelta: 14,
      uvShieldConsume: 15,
      isHarmfulPractice: true,
    };
  }
  if (myth.id === 'mito_bicarbonato' || myth.id === 'mito_azucar_friccion' || myth.id === 'mito_pegamento_poros') {
    return {
      category: 'experiment',
      eraId: currentEraId,
      oxidativeDelta: 6,
      irritationDelta: 14,
      barrierDelta: 16,
      uvShieldConsume: 10,
      isHarmfulPractice: true,
    };
  }
  if (myth.id === 'mito_pasta_dental' || myth.id === 'mito_ajo_granos' || myth.id === 'mito_vinagre_tonico') {
    return {
      category: 'experiment',
      eraId: currentEraId,
      oxidativeDelta: 8,
      irritationDelta: 15,
      barrierDelta: 13,
      isHarmfulPractice: true,
    };
  }
  if (myth.id === 'mito_arroz_casero') {
    return {
      category: 'experiment',
      eraId: currentEraId,
      careDelta: 1,
      irritationDelta: 0,
      barrierDelta: 0,
      oxidativeDelta: 0,
      isHarmfulPractice: false,
    };
  }
  // tomate crudo
  return {
    category: 'experiment',
    eraId: currentEraId,
    oxidativeDelta: 4,
    irritationDelta: 9,
    barrierDelta: 7,
    isHarmfulPractice: true,
  };
}

export function getMythReplacementProfile(currentEraId: string): ExposureProfile {
  return {
    category: 'care',
    eraId: currentEraId,
    careDelta: 8,
    barrierRecovery: 6,
    irritationRecovery: 5,
    oxidativeRecovery: 4,
    isHarmfulPractice: false,
  };
}

export function getRoutineProfile(
  timing: 'AM' | 'PM',
  ingredientIds: string[],
  isHarmful: boolean,
  currentEraId: string
): ExposureProfile {
  const ingredients = ingredientIds
    .map((id) => DETAILED_INGREDIENTS.find((i) => i.id === id))
    .filter((i): i is RoutineIngredient => !!i);

  const hasSunscreen = ingredients.some((i) => i.family === 'filtros');
  const hasAntioxidant = ingredients.some((i) => i.family === 'antioxidantes');
  const hasBarrierOrHydration = ingredients.some(
    (i) => i.family === 'barrera' || i.family === 'hidratantes'
  );
  const hasPhotosensitizingOrRenewing = ingredients.some(
    (i) => i.requiresSunscreenNextDay || i.family === 'acidos' || i.family === 'retinoides'
  );

  if (isHarmful) {
    return {
      category: 'experiment',
      eraId: currentEraId,
      uvDelta: timing === 'AM' && !hasSunscreen ? 12 : 0,
      oxidativeDelta: 10,
      irritationDelta: 14,
      barrierDelta: 14,
      uvShieldConsume: 15,
      isHarmfulPractice: true,
    };
  }

  return {
    category: 'care',
    eraId: currentEraId,
    activatesUvShield: hasSunscreen && timing === 'AM',
    uvShieldGain: hasSunscreen && timing === 'AM' ? 90 : 0,
    uvDelta: timing === 'AM' && !hasSunscreen ? (hasPhotosensitizingOrRenewing ? 9 : 4) : 0,
    careDelta: (hasBarrierOrHydration ? 8 : 4) + (hasSunscreen ? 6 : 0) + (hasAntioxidant ? 4 : 0),
    barrierRecovery: hasBarrierOrHydration ? 9 : 2,
    irritationRecovery: hasBarrierOrHydration ? 6 : 1,
    oxidativeRecovery: hasAntioxidant ? 8 : 2,
    isHarmfulPractice: false,
  };
}

/**
 * Aplica una transición evolutiva diferenciando daños persistentes (UV, toxicidad)
 * de marcadores parcialmente recuperables (barrera, irritación, hidratación, estrés oxidativo).
 */
export function applyEvolutionEvent(
  prev: SkinEvolutionState,
  nextSkinState: SkinState,
  profile: ExposureProfile
): SkinEvolutionState {
  const prevExp = prev.exposure;

  // 1. Escudo UV preventivo actual (reduce NUEVA exposición UV sin borrar la previa)
  const effectiveShield = profile.activatesUvShield
    ? Math.max(prev.uvShieldStrength, clamp100(prev.uvShieldStrength + (profile.uvShieldGain ?? 75)))
    : prev.uvShieldStrength;

  const rawUvGain = Math.max(0, profile.uvDelta ?? 0);
  const shieldMitigation = (effectiveShield / 100) * 0.85;
  const effectiveUvGain =
    rawUvGain > 0 ? Math.max(0, Math.round(rawUvGain * (1 - shieldMitigation))) : 0;

  // El UV acumulado es persistente: solo puede crecer o mantenerse igual, nunca decrece por cuidados
  const nextCumulativeUV = clamp100(prevExp.cumulativeUV + effectiveUvGain);

  // La toxicidad (metales pesados, radio) también persiste educativamente
  const toxicGain = Math.max(0, profile.toxicDelta ?? 0);
  const nextToxic = clamp100(prevExp.toxicExposure + toxicGain);

  // Estrés oxidativo sube con UV/toxinas/inflamación y mejora parcialmente con antioxidantes
  const rawOxGain =
    Math.max(0, profile.oxidativeDelta ?? 0) + Math.round(effectiveUvGain * 0.45);
  const oxRecovery = Math.min(10, Math.max(0, profile.oxidativeRecovery ?? 0));
  const nextOxidative = clamp100(prevExp.oxidativeStress + rawOxGain - oxRecovery);

  // Irritación recurrente y deterioro de barrera permiten recuperación parcial progresiva (con tope por paso)
  const irrGain = Math.max(0, profile.irritationDelta ?? 0);
  const irrRecovery = Math.min(8, Math.max(0, profile.irritationRecovery ?? 0));
  const nextRecurrentIrritation = clamp100(prevExp.recurrentIrritation + irrGain - irrRecovery);

  const barGain = Math.max(0, profile.barrierDelta ?? 0);
  const barRecovery = Math.min(12, Math.max(0, profile.barrierRecovery ?? 0));
  const nextBarrierDamage = clamp100(prevExp.barrierDamage + barGain - barRecovery);

  const careGain = Math.max(0, profile.careDelta ?? 0);
  const nextProtectiveCare = clamp100(prevExp.protectiveCare + careGain);

  // El escudo UV se consume ligeramente tras exposiciones o abrasiones posteriores
  const nextUvShield = profile.activatesUvShield
    ? effectiveShield
    : clamp100(
        prev.uvShieldStrength -
          (rawUvGain > 0 ? 12 : 0) -
          Math.max(0, profile.uvShieldConsume ?? 0)
      );

  const nextExposure: CumulativeExposure = {
    cumulativeUV: nextCumulativeUV,
    oxidativeStress: nextOxidative,
    toxicExposure: nextToxic,
    recurrentIrritation: nextRecurrentIrritation,
    barrierDamage: nextBarrierDamage,
    protectiveCare: nextProtectiveCare,
  };

  const eraId = profile.eraId ?? HISTORICAL_ERAS[0]?.id ?? 'egipto';
  const snapshotBase: EvolutionSnapshot = {
    label: profile.category === 'experiment' ? 'Después de experimentar' : 'Después de los cuidados',
    eraId,
    skinState: { ...nextSkinState },
    skinHealth: calculateSkinHealthScore(nextSkinState),
    exposure: { ...nextExposure },
    uvShieldStrength: nextUvShield,
  };

  const nextEraRecords = { ...prev.eraRecords };
  if (eraId) {
    const existing = nextEraRecords[eraId] ?? {
      eraId,
      practicesCount: 0,
      harmfulCount: 0,
      protectiveCount: 0,
      uvGain: 0,
      oxidativeGain: 0,
      toxicGain: 0,
      careGain: 0,
    };
    nextEraRecords[eraId] = {
      ...existing,
      practicesCount: existing.practicesCount + 1,
      harmfulCount: existing.harmfulCount + (profile.isHarmfulPractice ? 1 : 0),
      protectiveCount: existing.protectiveCount + (!profile.isHarmfulPractice && careGain > 0 ? 1 : 0),
      uvGain: existing.uvGain + effectiveUvGain,
      oxidativeGain: existing.oxidativeGain + rawOxGain,
      toxicGain: existing.toxicGain + toxicGain,
      careGain: existing.careGain + careGain,
    };
  }

  let nextAfterExperiment = prev.afterExperimentSnapshot;
  let nextAfterCare = prev.afterCareSnapshot;

  if (profile.category === 'experiment') {
    nextAfterExperiment = { ...snapshotBase, label: 'Después de experimentar' };
  } else {
    nextAfterCare = { ...snapshotBase, label: 'Después de los cuidados' };
    if (!nextAfterExperiment) {
      nextAfterExperiment = { ...snapshotBase, label: 'Tras primera exploración' };
    }
  }

  return {
    exposure: nextExposure,
    uvShieldStrength: nextUvShield,
    initialSnapshot: prev.initialSnapshot,
    afterExperimentSnapshot: nextAfterExperiment,
    afterCareSnapshot: nextAfterCare,
    eraRecords: nextEraRecords,
    totalEvents: prev.totalEvents + 1,
  };
}

/**
 * Calcula un delta moderado sobre `skinState` garantizando que una única crema o cuidado
 * no restaure instantáneamente al 100% si existe daño acumulado elevado.
 */
export function applySkinStateWithEvolutionConstraints(
  prevSkin: SkinState,
  delta: Partial<SkinState>,
  prevExposure: CumulativeExposure,
  isCareAction: boolean
): SkinState {
  const clamp = (val: number) => Math.max(0, Math.min(100, Math.round(val)));

  // Si hay deterioro acumulado severo o toxicidad previa, la mejoría en una sola aplicación se modera
  const cumulativeBurden =
    (prevExposure.barrierDamage * 0.45 +
      prevExposure.toxicExposure * 0.3 +
      prevExposure.cumulativeUV * 0.25) /
    100;
  const recoveryDamping = isCareAction ? Math.max(0.58, 1 - cumulativeBurden * 0.38) : 1;

  const scalePositiveRecovery = (val: number | undefined, positiveImproves: boolean): number => {
    const raw = val ?? 0;
    if (!isCareAction || raw === 0) return raw;
    const isImprovement = positiveImproves ? raw > 0 : raw < 0;
    return isImprovement ? Math.round(raw * recoveryDamping) : raw;
  };

  // Las manchas derivadas de UV acumulado conservan un suelo persistente parcial
  const persistentSpotFloor = Math.round(prevExposure.cumulativeUV * 0.35);

  return {
    hydration: clamp(prevSkin.hydration + scalePositiveRecovery(delta.hydration, true)),
    irritation: clamp(prevSkin.irritation + scalePositiveRecovery(delta.irritation, false)),
    blemishes: clamp(prevSkin.blemishes + scalePositiveRecovery(delta.blemishes, false)),
    hyperpigmentation: Math.max(
      persistentSpotFloor,
      clamp(prevSkin.hyperpigmentation + scalePositiveRecovery(delta.hyperpigmentation, false))
    ),
    oiliness: clamp(prevSkin.oiliness + (delta.oiliness ?? 0)),
    barrierHealth: clamp(prevSkin.barrierHealth + scalePositiveRecovery(delta.barrierHealth, true)),
  };
}

function isValidExposure(val: unknown): val is CumulativeExposure {
  if (!isPlainObject(val)) return false;
  const keys: (keyof CumulativeExposure)[] = [
    'cumulativeUV',
    'oxidativeStress',
    'toxicExposure',
    'recurrentIrritation',
    'barrierDamage',
    'protectiveCare',
  ];
  return keys.every((k) => isFiniteInRange(val[k], 0, 100));
}

function sanitizeExposureCopy(val: CumulativeExposure): CumulativeExposure {
  return {
    cumulativeUV: clamp100(val.cumulativeUV),
    oxidativeStress: clamp100(val.oxidativeStress),
    toxicExposure: clamp100(val.toxicExposure),
    recurrentIrritation: clamp100(val.recurrentIrritation),
    barrierDamage: clamp100(val.barrierDamage),
    protectiveCare: clamp100(val.protectiveCare),
  };
}

function sanitizeSnapshot(snap: unknown): EvolutionSnapshot | null {
  if (!isPlainObject(snap)) return null;
  if (
    typeof snap.label !== 'string' ||
    snap.label.trim().length === 0 ||
    snap.label.length > 120 ||
    typeof snap.eraId !== 'string' ||
    !VALID_ERA_IDS.has(snap.eraId) ||
    !isFiniteInRange(snap.skinHealth, 0, 100) ||
    !isFiniteInRange(snap.uvShieldStrength, 0, 100) ||
    !isValidSkinState(snap.skinState) ||
    !isValidExposure(snap.exposure)
  ) {
    return null;
  }

  return {
    label: snap.label.trim(),
    eraId: snap.eraId,
    skinState: {
      hydration: clamp100(snap.skinState.hydration),
      irritation: clamp100(snap.skinState.irritation),
      blemishes: clamp100(snap.skinState.blemishes),
      hyperpigmentation: clamp100(snap.skinState.hyperpigmentation),
      oiliness: clamp100(snap.skinState.oiliness),
      barrierHealth: clamp100(snap.skinState.barrierHealth),
    },
    skinHealth: clamp100(snap.skinHealth),
    exposure: sanitizeExposureCopy(snap.exposure),
    uvShieldStrength: clamp100(snap.uvShieldStrength),
  };
}

function sanitizeEraRecord(eraId: string, rec: unknown): EraExposureRecord | null {
  if (!isPlainObject(rec)) return null;
  if (rec.eraId !== undefined && rec.eraId !== eraId) return null;

  const isIntCount = (v: unknown): v is number =>
    isFiniteInRange(v, 0, 10000) && Number.isInteger(v);
  const isGainNum = (v: unknown): v is number => isFiniteInRange(v, 0, 10000);

  if (
    !isIntCount(rec.practicesCount) ||
    !isIntCount(rec.harmfulCount) ||
    !isIntCount(rec.protectiveCount) ||
    rec.harmfulCount + rec.protectiveCount > rec.practicesCount ||
    !isGainNum(rec.uvGain) ||
    !isGainNum(rec.oxidativeGain) ||
    !isGainNum(rec.toxicGain) ||
    !isGainNum(rec.careGain)
  ) {
    return null;
  }

  return {
    eraId,
    practicesCount: rec.practicesCount,
    harmfulCount: rec.harmfulCount,
    protectiveCount: rec.protectiveCount,
    uvGain: Math.round(rec.uvGain),
    oxidativeGain: Math.round(rec.oxidativeGain),
    toxicGain: Math.round(rec.toxicGain),
    careGain: Math.round(rec.careGain),
  };
}

export function sanitizeEvolutionState(
  raw: unknown,
  fallbackSkin: SkinState
): SkinEvolutionState {
  const defaults = createInitialEvolutionState(fallbackSkin);
  if (!isPlainObject(raw)) return defaults;

  const exposure = isValidExposure(raw.exposure)
    ? sanitizeExposureCopy(raw.exposure)
    : defaults.exposure;
  const uvShieldStrength = isFiniteInRange(raw.uvShieldStrength, 0, 100)
    ? clamp100(raw.uvShieldStrength)
    : 0;

  const eraRecords = createInitialEraRecords();
  if (isPlainObject(raw.eraRecords)) {
    for (const [eraId, rec] of Object.entries(raw.eraRecords)) {
      if (VALID_ERA_IDS.has(eraId) && eraId in eraRecords) {
        const sanitized = sanitizeEraRecord(eraId, rec);
        if (sanitized) {
          eraRecords[eraId] = sanitized;
        }
      }
    }
  }

  const totalEvents =
    isFiniteInRange(raw.totalEvents, 0, 100000) && Number.isInteger(raw.totalEvents)
      ? raw.totalEvents
      : 0;

  return {
    exposure,
    uvShieldStrength,
    initialSnapshot: sanitizeSnapshot(raw.initialSnapshot) ?? defaults.initialSnapshot,
    afterExperimentSnapshot: sanitizeSnapshot(raw.afterExperimentSnapshot),
    afterCareSnapshot: sanitizeSnapshot(raw.afterCareSnapshot),
    eraRecords,
    totalEvents,
  };
}
