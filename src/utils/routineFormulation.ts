/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  SkinState,
  evaluateRoutineCompatibility,
  IncompatibilityRule,
} from '../data/skincareData';

export interface RoutineApplicationPayload {
  selectedIngredients: RoutineIngredient[];
  compatibilityResult: {
    conflicts: IncompatibilityRule[];
    moderateCautions: IncompatibilityRule[];
    warnings: string[];
    scoreAdjustment: number;
  };
  hasConflicts: boolean;
  hasModerateCautions: boolean;
  currentLiquidColor: string;
  delta: Partial<SkinState>;
  isHarmful: boolean;
  scoreGain: number;
  particleType: 'water' | 'gold' | 'irritation' | 'bubbles';
  routineMeta: {
    timing: 'AM' | 'PM';
    ingredientIds: string[];
  };
}

/**
 * Single shared formulation evaluator used by both the 3D Cauldron flow
 * and the full AM/PM RoutineBuilderMode modal without duplicating rules.
 */
export function buildRoutineApplicationPayload(
  selectedIngredientIds: string[],
  timing: 'AM' | 'PM'
): RoutineApplicationPayload {
  const selectedIngredients = selectedIngredientIds
    .map((id) => DETAILED_INGREDIENTS.find((i) => i.id === id))
    .filter(Boolean) as RoutineIngredient[];

  const compatibilityResult = evaluateRoutineCompatibility(selectedIngredientIds, timing);
  const hasConflicts = compatibilityResult.conflicts.length > 0;
  const hasModerateCautions = compatibilityResult.moderateCautions.length > 0;

  const currentLiquidColor =
    selectedIngredients.length > 0
      ? selectedIngredients[selectedIngredients.length - 1].liquidColor
      : '#0EA5E9';

  let deltaHydration = 0;
  let deltaIrritation = 0;
  let deltaBlemishes = 0;
  let deltaHyperpigmentation = 0;
  let deltaBarrier = 0;
  let deltaOil = 0;

  selectedIngredients.forEach((ing) => {
    if (ing.deltaBenefit.hydration) deltaHydration += ing.deltaBenefit.hydration;
    if (ing.deltaBenefit.irritation) deltaIrritation += ing.deltaBenefit.irritation;
    if (ing.deltaBenefit.blemishes) deltaBlemishes += ing.deltaBenefit.blemishes;
    if (ing.deltaBenefit.hyperpigmentation) deltaHyperpigmentation += ing.deltaBenefit.hyperpigmentation;
    if (ing.deltaBenefit.barrierHealth) deltaBarrier += ing.deltaBenefit.barrierHealth;
    if (ing.deltaBenefit.oiliness) deltaOil += ing.deltaBenefit.oiliness;
  });

  const baseReward = 140;

  if (hasConflicts) {
    deltaIrritation += 50;
    deltaBarrier -= 40;
    const scoreGain = Math.min(-10, compatibilityResult.scoreAdjustment);
    return {
      selectedIngredients,
      compatibilityResult,
      hasConflicts,
      hasModerateCautions,
      currentLiquidColor,
      delta: {
        irritation: deltaIrritation,
        barrierHealth: deltaBarrier,
        hydration: deltaHydration,
      },
      isHarmful: true,
      scoreGain,
      particleType: 'irritation',
      routineMeta: { timing, ingredientIds: selectedIngredientIds },
    };
  }

  if (hasModerateCautions) {
    const moderateCount = compatibilityResult.moderateCautions.length;
    deltaIrritation += Math.min(20, 10 * moderateCount);
    deltaBarrier -= Math.min(14, 8 * moderateCount);
  }

  if (timing === 'AM' && !selectedIngredients.some((i) => i.family === 'filtros')) {
    deltaHyperpigmentation += 20;
  }

  const scoreGain = Math.max(0, baseReward + compatibilityResult.scoreAdjustment);

  return {
    selectedIngredients,
    compatibilityResult,
    hasConflicts,
    hasModerateCautions,
    currentLiquidColor,
    delta: {
      hydration: deltaHydration,
      barrierHealth: deltaBarrier,
      irritation: Math.max(-25, deltaIrritation),
      blemishes: deltaBlemishes,
      hyperpigmentation: deltaHyperpigmentation,
      oiliness: deltaOil,
    },
    isHarmful: false,
    scoreGain,
    particleType: 'water',
    routineMeta: { timing, ingredientIds: selectedIngredientIds },
  };
}
