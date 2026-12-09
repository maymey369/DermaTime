/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  HISTORICAL_ERAS,
  ERA_QUIZ_QUESTION_COUNT,
  DETAILED_INGREDIENTS,
  MODERN_MYTHS,
  SkinState,
  calculateSkinHealthScore,
} from '../data/skincareData';
import { ALL_BADGES } from '../components/BadgesModal';
import { SkinEvolutionState } from './skinEvolution';

export interface EraQuizMeta {
  bestScore: number;
  totalQuestions: number;
  passed: boolean;
}

export interface EraProgressSummary {
  eraId: string;
  eraName: string;
  period: string;
  missionTitle: string;
  missionObjective: string;
  rewardTitle: string;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  visited: boolean;
  discoveredTreatmentsCount: number;
  testedTreatmentsCount: number;
  totalTreatmentsCount: number;
  missionCompleted: boolean;
  quizPassed: boolean;
  quizBestScore: number | null;
  quizTotalQuestions: number;
  badgeUnlocked: boolean;
  rewardUnlocked: boolean;
  eraCompleted: boolean;
  scientificLesson: string;
}

export interface CampaignProgressSummary {
  percent: number;
  completedUnits: number;
  totalUnits: number;
  eras: EraProgressSummary[];
  completedMissionsCount: number;
  completedErasCount: number;
  passedEraQuizzesCount: number;
  testedTreatmentsCount: number;
  totalTreatmentsCount: number;
  discoveredIngredientsCount: number;
  experimentedIngredientsCount: number;
  totalIngredientsCount: number;
  mythsTestedCount: number;
  mythsReplacementsCount: number;
  totalMythsCount: number;
  mythsQuizPassed: boolean;
  mythsChallengeCompleted: boolean;
  routineChallengeCompleted: boolean;
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  skinHealth: number;
  isCampaignCompleted: boolean;
  nextPendingObjective: string;
}

export interface ComputeCampaignInput {
  visitedEraIds: string[];
  testedTreatmentIds: string[];
  completedMissionEraIds: string[];
  quizResults: Record<string, EraQuizMeta>;
  unlockedRewards: string[];
  discoveredIngredientIds: string[];
  appliedIngredientIds: string[];
  testedMythIds: string[];
  investigatedMythIds?: string[];
  appliedMythReplacementIds: string[];
  unlockedBadgeIds: string[];
  skinState: SkinState;
  evolutionState?: SkinEvolutionState;
}

export function computeCampaignProgress(input: ComputeCampaignInput): CampaignProgressSummary {
  const visitedSet = new Set(input.visitedEraIds);
  const testedTrSet = new Set(input.testedTreatmentIds);
  const missionDoneSet = new Set(input.completedMissionEraIds);
  const rewardSet = new Set(input.unlockedRewards);
  const badgeSet = new Set(input.unlockedBadgeIds);

  const validIngredientIds = new Set(DETAILED_INGREDIENTS.map((i) => i.id));
  const discoveredIngSet = new Set(
    input.discoveredIngredientIds.filter((id) => validIngredientIds.has(id))
  );
  const appliedIngSet = new Set(
    input.appliedIngredientIds.filter((id) => validIngredientIds.has(id))
  );

  const validMythIds = new Set(MODERN_MYTHS.map((m) => m.id));
  const testedMythSet = new Set(input.testedMythIds.filter((id) => validMythIds.has(id)));
  const investigatedMythSet = new Set(
    (input.investigatedMythIds ?? []).filter((id) => validMythIds.has(id))
  );
  const analyzedMythSet = new Set([...testedMythSet, ...investigatedMythSet]);
  const replacementMythSet = new Set(
    input.appliedMythReplacementIds.filter((id) => validMythIds.has(id))
  );

  const eras: EraProgressSummary[] = HISTORICAL_ERAS.map((era) => {
    const visited = visitedSet.has(era.id);
    const testedTreatmentsCount = era.treatments.filter((t) => testedTrSet.has(t.id)).length;
    const totalTreatmentsCount = era.treatments.length;
    const discoveredTreatmentsCount = visited
      ? totalTreatmentsCount
      : testedTreatmentsCount;

    const missionCompleted =
      missionDoneSet.has(era.id) || testedTreatmentsCount >= totalTreatmentsCount;

    const quizRecord = input.quizResults[era.id];
    const badgeUnlocked = badgeSet.has(era.badgeId);
    const quizPassed = Boolean(quizRecord?.passed || badgeUnlocked);
    const rewardUnlocked = rewardSet.has(era.mission.rewardTitle) || missionCompleted;
    const eraCompleted = missionCompleted && quizPassed;

    return {
      eraId: era.id,
      eraName: era.name,
      period: era.period,
      missionTitle: era.mission.title,
      missionObjective: era.mission.objective,
      rewardTitle: era.mission.rewardTitle,
      badgeId: era.badgeId,
      badgeName: era.badgeName,
      badgeIcon: era.badgeIcon,
      visited,
      discoveredTreatmentsCount,
      testedTreatmentsCount,
      totalTreatmentsCount,
      missionCompleted,
      quizPassed,
      quizBestScore: quizRecord ? quizRecord.bestScore : null,
      quizTotalQuestions: quizRecord?.totalQuestions ?? ERA_QUIZ_QUESTION_COUNT,
      badgeUnlocked,
      rewardUnlocked,
      eraCompleted,
      scientificLesson: era.summary.scientificLesson,
    };
  });

  const completedMissionsCount = eras.filter((e) => e.missionCompleted).length;
  const passedEraQuizzesCount = eras.filter((e) => e.quizPassed).length;
  const completedErasCount = eras.filter((e) => e.eraCompleted).length;
  const testedTreatmentsCount = eras.reduce((acc, e) => acc + e.testedTreatmentsCount, 0);
  const totalTreatmentsCount = eras.reduce((acc, e) => acc + e.totalTreatmentsCount, 0);

  const mythsTestedCount = analyzedMythSet.size;
  const mythsReplacementsCount = replacementMythSet.size;
  const totalMythsCount = MODERN_MYTHS.length;
  const mythsQuizPassed =
    badgeSet.has('cazador_mitos') || Boolean(input.quizResults.mitos?.passed);
  const mythsChallengeCompleted =
    mythsTestedCount >= totalMythsCount &&
    mythsReplacementsCount >= totalMythsCount &&
    mythsQuizPassed;

  const routineChallengeCompleted =
    badgeSet.has('maestro_formulador') || Boolean(input.quizResults.rutina?.passed);

  const validBadgeIds = new Set(ALL_BADGES.map((b) => b.id));
  const unlockedBadgesCount = Array.from(badgeSet).filter((id) => validBadgeIds.has(id)).length;

  const totalUnits =
    totalTreatmentsCount +
    HISTORICAL_ERAS.length +
    totalMythsCount * 2 +
    1 +
    1;

  const completedUnits =
    testedTreatmentsCount +
    passedEraQuizzesCount +
    mythsTestedCount +
    mythsReplacementsCount +
    (mythsQuizPassed ? 1 : 0) +
    (routineChallengeCompleted ? 1 : 0);

  const percent = totalUnits > 0 ? Math.min(100, Math.round((completedUnits / totalUnits) * 100)) : 0;
  const isCampaignCompleted =
    completedErasCount >= HISTORICAL_ERAS.length &&
    mythsChallengeCompleted &&
    routineChallengeCompleted;

  let nextPendingObjective =
    '¡Campaña completada! Puedes revisar tu Crónica Final o seguir explorando libremente las 5 épocas.';

  const firstPendingEra = eras.find((e) => !e.eraCompleted);
  if (firstPendingEra) {
    if (!firstPendingEra.missionCompleted) {
      nextPendingObjective = `${firstPendingEra.eraName}: experimenta ${firstPendingEra.testedTreatmentsCount}/${firstPendingEra.totalTreatmentsCount} prácticas históricas (${firstPendingEra.missionTitle}).`;
    } else {
      nextPendingObjective = `${firstPendingEra.eraName}: aprueba el Mini Quiz para obtener la insignia «${firstPendingEra.badgeName}».`;
    }
  } else if (!mythsChallengeCompleted) {
    if (mythsTestedCount < totalMythsCount) {
      nextPendingObjective = `Detector de Tendencias: investiga o prueba las tendencias virales (${mythsTestedCount}/${totalMythsCount} analizadas).`;
    } else if (mythsReplacementsCount < totalMythsCount) {
      nextPendingObjective = `Detector de Tendencias: elige las alternativas seguras (${mythsReplacementsCount}/${totalMythsCount}).`;
    } else {
      nextPendingObjective = 'Detector de Tendencias: aprueba el Mini Quiz de Cazador de Tendencias.';
    }
  } else if (!routineChallengeCompleted) {
    nextPendingObjective =
      'Alquimia Moderna: personaliza y aplica una rutina AM/PM compatible en el constructor o aprueba su Mini Quiz.';
  }

  return {
    percent,
    completedUnits,
    totalUnits,
    eras,
    completedMissionsCount,
    completedErasCount,
    passedEraQuizzesCount,
    testedTreatmentsCount,
    totalTreatmentsCount,
    discoveredIngredientsCount: discoveredIngSet.size,
    experimentedIngredientsCount: appliedIngSet.size,
    totalIngredientsCount: DETAILED_INGREDIENTS.length,
    mythsTestedCount,
    mythsReplacementsCount,
    totalMythsCount,
    mythsQuizPassed,
    mythsChallengeCompleted,
    routineChallengeCompleted,
    unlockedBadgesCount,
    totalBadgesCount: ALL_BADGES.length,
    skinHealth: calculateSkinHealthScore(input.skinState),
    isCampaignCompleted,
    nextPendingObjective,
  };
}
