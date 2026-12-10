/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, useMemo, useId, lazy, Suspense } from 'react';
import type { GameMode, CameraPerspective, GraphicsQuality } from './components/Direct3DLab';
import type { EraQuizResult } from './components/TimelineModal';
import { DirectGameHud } from './components/DirectGameHud';
import { ParchmentCardModal } from './components/ParchmentCardModal';
import { TimeVortexTransition } from './components/TimeVortexTransition';
import { LoadingScreen } from './components/LoadingScreen';
import { MiniQuizModal } from './components/MiniQuizModal';
import { TutorialModal } from './components/TutorialModal';
import { BadgesModal } from './components/BadgesModal';
import { SettingsModal } from './components/SettingsModal';
import {
  RoutineBuilderDraft,
  createDefaultRoutineDraft,
  sanitizeRoutineDraft,
  isCustomizedRoutineFormula,
} from './components/RoutineBuilderMode';
import { buildRoutineApplicationPayload } from './utils/routineFormulation';
import { TrendDetectorModal, TrendDetectorTab } from './components/TrendDetectorModal';

const Direct3DLab = lazy(() => import('./components/Direct3DLab').then((m) => ({ default: m.Direct3DLab })));
const GrimoireCollectionModal = lazy(() => import('./components/GrimoireCollectionModal').then((m) => ({ default: m.GrimoireCollectionModal })));
const TimelineModal = lazy(() => import('./components/TimelineModal').then((m) => ({ default: m.TimelineModal })));
const SkinEvolutionModal = lazy(() => import('./components/SkinEvolutionModal').then((m) => ({ default: m.SkinEvolutionModal })));
const FinalResultsModal = lazy(() => import('./components/FinalResultsModal').then((m) => ({ default: m.FinalResultsModal })));
const RoutineBuilderMode = lazy(() => import('./components/RoutineBuilderMode').then((m) => ({ default: m.RoutineBuilderMode })));
import {
  SkinState,
  calculateSkinHealthScore,
  evaluateRoutineCompatibility,
  HistoricalEra,
  HistoricalTreatment,
  HISTORICAL_ERAS,
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  MODERN_MYTHS,
  MYTHS_QUIZ_QUESTIONS,
  ROUTINE_QUIZ_QUESTIONS,
  ERA_QUIZ_QUESTION_COUNT,
  ROUTINE_QUIZ_QUESTION_COUNT,
  MYTHS_QUIZ_QUESTION_COUNT,
  ModernMyth,
  ChemicalFamilyId,
  CHEMICAL_FAMILIES,
  QuizQuestion,
} from './data/skincareData';
import {
  SkinEvolutionState,
  ExposureProfile,
  createInitialEvolutionState,
  applyEvolutionEvent,
  applySkinStateWithEvolutionConstraints,
  sanitizeEvolutionState,
  getHistoricalTreatmentProfile,
  getIngredientProfile,
  getMythProfile,
  getMythReplacementProfile,
  getRoutineProfile,
} from './utils/skinEvolution';
import { soundFx } from './utils/audio';
import { computeCampaignProgress } from './utils/campaignProgress';
import { useAccessibleModal } from './utils/useAccessibleModal';
import {
  HistoricalSpecimenIllustration,
  SkinImpactDiagram,
} from './components/ui/EditorialIllustrations';
import { Atom, ShieldCheck, FlaskConical, X } from 'lucide-react';
import { ALL_BADGES } from './components/BadgesModal';

const PROGRESS_STORAGE_KEY = 'dermatime_progress_v1';

const IS_DEBUG_MODE =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).get('debug') === '1' ||
   new URLSearchParams(window.location.search).has('debug'));

const INITIAL_SKIN_STATE: SkinState = {
  hydration: 65,
  irritation: 15,
  blemishes: 20,
  hyperpigmentation: 15,
  oiliness: 35,
  barrierHealth: 70,
};

interface PersistedProgress {
  currentEraId: string;
  visitedEraIds: string[];
  testedTreatmentIds: string[];
  completedMissionEraIds: string[];
  quizResults: Record<string, EraQuizResult>;
  unlockedRewards: string[];
  discoveredIngredientIds: string[];
  testedMythIds: string[];
  doubtedMythIds?: string[];
  investigatedMythIds?: string[];
  appliedMythReplacementIds: string[];
  redFlagsLessonSeen?: boolean;
  appliedIngredientIds: string[];
  appliedRoutineKeys: string[];
  score?: number;
  unlockedBadges?: string[];
  endingPresented?: boolean;
  skinState: SkinState;
  evolutionState?: SkinEvolutionState;
  routineDraft?: RoutineBuilderDraft;
}

function isValidSkinState(value: unknown): value is SkinState {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  const keys: (keyof SkinState)[] = [
    'hydration',
    'irritation',
    'blemishes',
    'hyperpigmentation',
    'oiliness',
    'barrierHealth',
  ];
  return keys.every((key) => {
    const num = obj[key];
    return typeof num === 'number' && Number.isFinite(num) && num >= 0 && num <= 100;
  });
}

function filterStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(value.filter((item): item is string => typeof item === 'string' && item.trim() !== ''))
  );
}

function loadLegacyScore(): number {
  try {
    const savedScore = localStorage.getItem('dermatime_score');
    if (savedScore !== null) {
      const parsed = parseInt(savedScore, 10);
      if (!Number.isNaN(parsed)) return Math.max(0, parsed);
    }
  } catch {
    // ignore
  }
  return 100;
}

function loadLegacyBadges(): string[] {
  try {
    const savedBadges = localStorage.getItem('dermatime_badges');
    if (savedBadges) return filterStringArray(JSON.parse(savedBadges));
  } catch {
    // ignore
  }
  return [];
}

function validateQuizResults(rawResults: unknown): Record<string, EraQuizResult> {
  if (!rawResults || typeof rawResults !== 'object') return {};
  const validKeys = new Set([...HISTORICAL_ERAS.map((e) => e.id), 'mitos', 'rutina']);
  const validated: Record<string, EraQuizResult> = {};

  for (const [key, val] of Object.entries(rawResults as Record<string, unknown>)) {
    if (!validKeys.has(key)) continue;
    if (!val || typeof val !== 'object') continue;
    const item = val as Record<string, unknown>;
    const bestScore =
      typeof item.bestScore === 'number' && Number.isFinite(item.bestScore)
        ? Math.max(0, Math.round(item.bestScore))
        : 0;
    const defaultTotal =
      key === 'mitos'
        ? MYTHS_QUIZ_QUESTION_COUNT
        : key === 'rutina'
        ? ROUTINE_QUIZ_QUESTION_COUNT
        : ERA_QUIZ_QUESTION_COUNT;
    const totalQuestions =
      typeof item.totalQuestions === 'number' && Number.isFinite(item.totalQuestions)
        ? Math.max(1, Math.round(item.totalQuestions))
        : defaultTotal;
    const passed =
      typeof item.passed === 'boolean'
        ? item.passed
        : bestScore >= Math.ceil(totalQuestions * 0.7);

    validated[key] = {
      bestScore: Math.min(bestScore, totalQuestions),
      totalQuestions,
      passed,
    };
  }
  return validated;
}

function loadSavedProgress(): PersistedProgress {
  const defaults: PersistedProgress = {
    currentEraId: HISTORICAL_ERAS[0].id,
    visitedEraIds: [HISTORICAL_ERAS[0].id],
    testedTreatmentIds: [],
    completedMissionEraIds: [],
    quizResults: {},
    unlockedRewards: [],
    discoveredIngredientIds: ['acido_hialuronico'],
    testedMythIds: [],
    doubtedMythIds: [],
    investigatedMythIds: [],
    appliedMythReplacementIds: [],
    redFlagsLessonSeen: false,
    appliedIngredientIds: [],
    appliedRoutineKeys: [],
    score: 100,
    unlockedBadges: [],
    endingPresented: false,
    skinState: { ...INITIAL_SKIN_STATE },
    evolutionState: createInitialEvolutionState(INITIAL_SKIN_STATE),
    routineDraft: createDefaultRoutineDraft(),
  };
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      return {
        ...defaults,
        score: loadLegacyScore(),
        unlockedBadges: loadLegacyBadges(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const validEra = HISTORICAL_ERAS.some((e) => e.id === parsed.currentEraId)
      ? (parsed.currentEraId as string)
      : defaults.currentEraId;
    const visitedRaw = filterStringArray(parsed.visitedEraIds);
    const visited = visitedRaw.length > 0 ? Array.from(new Set([validEra, ...visitedRaw])) : [validEra];
    const discovered = filterStringArray(parsed.discoveredIngredientIds);
    const resolvedSkinState = isValidSkinState(parsed.skinState)
      ? { ...parsed.skinState }
      : { ...INITIAL_SKIN_STATE };
    const resolvedScore =
      typeof parsed.score === 'number' && Number.isFinite(parsed.score)
        ? Math.max(0, Math.round(parsed.score))
        : loadLegacyScore();
    const resolvedBadges = Array.isArray(parsed.unlockedBadges)
      ? filterStringArray(parsed.unlockedBadges)
      : loadLegacyBadges();

    return {
      currentEraId: validEra,
      visitedEraIds: visited,
      testedTreatmentIds: filterStringArray(parsed.testedTreatmentIds),
      completedMissionEraIds: filterStringArray(parsed.completedMissionEraIds),
      quizResults: validateQuizResults(parsed.quizResults),
      unlockedRewards: filterStringArray(parsed.unlockedRewards),
      discoveredIngredientIds: discovered.length > 0 ? discovered : defaults.discoveredIngredientIds,
      testedMythIds: filterStringArray(parsed.testedMythIds),
      doubtedMythIds: filterStringArray(parsed.doubtedMythIds),
      investigatedMythIds: filterStringArray(parsed.investigatedMythIds),
      appliedMythReplacementIds: filterStringArray(parsed.appliedMythReplacementIds),
      redFlagsLessonSeen: parsed.redFlagsLessonSeen === true,
      appliedIngredientIds: filterStringArray(parsed.appliedIngredientIds),
      appliedRoutineKeys: filterStringArray(parsed.appliedRoutineKeys),
      score: resolvedScore,
      unlockedBadges: resolvedBadges,
      endingPresented: parsed.endingPresented === true,
      skinState: resolvedSkinState,
      evolutionState: sanitizeEvolutionState(parsed.evolutionState, resolvedSkinState),
      routineDraft: sanitizeRoutineDraft(parsed.routineDraft),
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [initialProgress] = useState<PersistedProgress>(() => loadSavedProgress());
  const initialEraIdx = Math.max(
    0,
    HISTORICAL_ERAS.findIndex((e) => e.id === initialProgress.currentEraId)
  );

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeMode, setActiveMode] = useState<GameMode>('alquimia');
  const [activePerspective, setActivePerspective] = useState<CameraPerspective>('panoramica');
  const [graphicsQuality] = useState<GraphicsQuality>('alta');

  const [skinState, setSkinState] = useState<SkinState>(initialProgress.skinState);
  const skinStateRef = useRef<SkinState>(skinState);
  skinStateRef.current = skinState;

  const [evolutionState, setEvolutionState] = useState<SkinEvolutionState>(() =>
    sanitizeEvolutionState(initialProgress.evolutionState, initialProgress.skinState)
  );
  const evolutionStateRef = useRef<SkinEvolutionState>(evolutionState);
  evolutionStateRef.current = evolutionState;
  const [score, setScore] = useState<number>(initialProgress.score ?? 100);

  const [currentEraIndex, setCurrentEraIndex] = useState<number>(initialEraIdx);
  const [currentEra, setCurrentEra] = useState<HistoricalEra>(HISTORICAL_ERAS[initialEraIdx]);
  const [transitioningEra, setTransitioningEra] = useState<HistoricalEra | null>(null);

  const [visitedEraIds, setVisitedEraIds] = useState<string[]>(initialProgress.visitedEraIds);
  const [testedTreatmentIds, setTestedTreatmentIds] = useState<string[]>(initialProgress.testedTreatmentIds);
  const [completedMissionEraIds, setCompletedMissionEraIds] = useState<string[]>(
    initialProgress.completedMissionEraIds
  );
  const [quizResults, setQuizResults] = useState<Record<string, EraQuizResult>>(
    initialProgress.quizResults
  );
  const [unlockedRewards, setUnlockedRewards] = useState<string[]>(initialProgress.unlockedRewards);

  const [flaskLiquidColor, setFlaskLiquidColor] = useState<string>('#0EA5E9');
  const [isFlaskDanger, setIsFlaskDanger] = useState<boolean>(false);
  const [isFlaskSuccess, setIsFlaskSuccess] = useState<boolean>(false);
  const mixPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lastMixSummary, setLastMixSummary] = useState<{
    text: string;
    isHarmful: boolean;
    isCaution: boolean;
  } | null>(null);

  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId>('acidos');
  const [selectedIngredientId, setSelectedIngredientId] = useState<string | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string | null>(null);
  const [mentorSpeech, setMentorSpeech] = useState<string | null>(null);
  const [mentorExplainNonce, setMentorExplainNonce] = useState<number>(0);

  const [discoveredIngredientIds, setDiscoveredIngredientIds] = useState<string[]>(
    initialProgress.discoveredIngredientIds
  );
  const [testedMythIds, setTestedMythIds] = useState<string[]>(initialProgress.testedMythIds);
  const [doubtedMythIds, setDoubtedMythIds] = useState<string[]>(
    initialProgress.doubtedMythIds ?? []
  );
  const [investigatedMythIds, setInvestigatedMythIds] = useState<string[]>(
    initialProgress.investigatedMythIds ?? []
  );
  const [appliedMythReplacementIds, setAppliedMythReplacementIds] = useState<string[]>(
    initialProgress.appliedMythReplacementIds
  );
  const [redFlagsLessonSeen, setRedFlagsLessonSeen] = useState<boolean>(
    initialProgress.redFlagsLessonSeen ?? false
  );
  const [appliedIngredientIds, setAppliedIngredientIds] = useState<string[]>(
    initialProgress.appliedIngredientIds
  );
  const [appliedRoutineKeys, setAppliedRoutineKeys] = useState<string[]>(
    initialProgress.appliedRoutineKeys
  );

  // Small Parchment Inspection Cards & Detector de Tendencias Modal
  const [inspectingIngredient, setInspectingIngredient] = useState<RoutineIngredient | null>(null);
  const [inspectingMyth, setInspectingMyth] = useState<ModernMyth | null>(null);
  const [showTrendDetector, setShowTrendDetector] = useState<boolean>(false);
  const [trendDetectorTab, setTrendDetectorTab] = useState<TrendDetectorTab>('feed');

  // Settings & Modals
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showRoutineBuilder, setShowRoutineBuilder] = useState<boolean>(false);
  const routineBuilderPanelRef = useRef<HTMLDivElement | null>(null);
  const routineBuilderTitleId = useId();
  useAccessibleModal({
    isOpen: showRoutineBuilder,
    onClose: () => {
      soundFx.playClick();
      setShowRoutineBuilder(false);
      if (!mixPulseTimerRef.current) {
        setIsFlaskDanger(false);
        setIsFlaskSuccess(false);
      }
    },
    containerRef: routineBuilderPanelRef,
  });
  const [routineBuilderResetKey, setRoutineBuilderResetKey] = useState<number>(0);
  const [routineDraft, setRoutineDraft] = useState<RoutineBuilderDraft>(() =>
    sanitizeRoutineDraft(initialProgress.routineDraft)
  );
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>(
    initialProgress.unlockedBadges ?? []
  );
  const [endingPresented, setEndingPresented] = useState<boolean>(
    initialProgress.endingPresented ?? false
  );
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [showBadges, setShowBadges] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [showGrimoire, setShowGrimoire] = useState<boolean>(false);
  const [showEvolution, setShowEvolution] = useState<boolean>(false);
  const [isWebGLUnavailable, setIsWebGLUnavailable] = useState<boolean>(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    eraId?: string;
    title: string;
    badgeId: string;
    badgeName: string;
    badgeIcon: string;
    questions: QuizQuestion[];
    questionCount: number;
  } | null>(null);

  const [, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedTutorial = localStorage.getItem('dermatime_tutorial_seen');
      if (!savedTutorial) setShowTutorial(true);
      const savedMuted = localStorage.getItem('dermatime_muted');
      if (savedMuted === 'true') {
        setIsMuted(true);
        soundFx.setMuted(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const campaignProgress = useMemo(
    () =>
      computeCampaignProgress({
        visitedEraIds,
        testedTreatmentIds,
        completedMissionEraIds,
        quizResults,
        unlockedRewards,
        discoveredIngredientIds,
        appliedIngredientIds,
        testedMythIds,
        investigatedMythIds,
        appliedMythReplacementIds,
        unlockedBadgeIds: unlockedBadges,
        skinState,
        evolutionState,
      }),
    [
      visitedEraIds,
      testedTreatmentIds,
      completedMissionEraIds,
      quizResults,
      unlockedRewards,
      discoveredIngredientIds,
      appliedIngredientIds,
      testedMythIds,
      investigatedMythIds,
      appliedMythReplacementIds,
      unlockedBadges,
      skinState,
      evolutionState,
    ]
  );

  // Unlock cumulative scientific score badge automatically when reaching 500 pts
  useEffect(() => {
    if (score >= 500 && !unlockedBadges.includes('mente_quimica')) {
      setUnlockedBadges((prev) =>
        prev.includes('mente_quimica') ? prev : [...prev, 'mente_quimica']
      );
    }
  }, [score, unlockedBadges]);

  // Present final narrative resolution automatically once when full campaign completes
  useEffect(() => {
    if (
      campaignProgress.isCampaignCompleted &&
      !endingPresented &&
      !activeQuiz &&
      !transitioningEra
    ) {
      setEndingPresented(true);
      setInspectingIngredient(null);
      setInspectingMyth(null);
      setShowTrendDetector(false);
      setShowRoutineBuilder(false);
      setShowTimeline(false);
      setShowGrimoire(false);
      setShowBadges(false);
      setShowEvolution(false);
      setShowResults(true);
      soundFx.playSuccess();
      setMentorSpeech(
        '🏆 ¡Campaña completada al 100%! Has dominado las cinco épocas, la química cosmética y el Detector de Tendencias. Descubre el desenlace final de tu laboratorio.'
      );
    }
  }, [campaignProgress.isCampaignCompleted, endingPresented, activeQuiz, transitioningEra]);

  // Persist complete unified campaign progress with ~400ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const payload: PersistedProgress = {
          currentEraId: currentEra.id,
          visitedEraIds,
          testedTreatmentIds,
          completedMissionEraIds,
          quizResults,
          unlockedRewards,
          discoveredIngredientIds,
          testedMythIds,
          doubtedMythIds,
          investigatedMythIds,
          appliedMythReplacementIds,
          redFlagsLessonSeen,
          appliedIngredientIds,
          appliedRoutineKeys,
          score,
          unlockedBadges,
          endingPresented,
          skinState,
          evolutionState,
          routineDraft,
        };
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // ignore
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [
    currentEra.id,
    visitedEraIds,
    testedTreatmentIds,
    completedMissionEraIds,
    quizResults,
    unlockedRewards,
    discoveredIngredientIds,
    testedMythIds,
    doubtedMythIds,
    investigatedMythIds,
    appliedMythReplacementIds,
    redFlagsLessonSeen,
    appliedIngredientIds,
    appliedRoutineKeys,
    score,
    unlockedBadges,
    endingPresented,
    skinState,
    evolutionState,
    routineDraft,
  ]);

  const handleRestart = () => {
    const freshSkin = { ...INITIAL_SKIN_STATE };
    const freshEvolution = createInitialEvolutionState(freshSkin);
    skinStateRef.current = freshSkin;
    evolutionStateRef.current = freshEvolution;
    setSkinState(freshSkin);
    setEvolutionState(freshEvolution);
    setScore(100);
    setCurrentEraIndex(0);
    setCurrentEra(HISTORICAL_ERAS[0]);
    setTransitioningEra(null);
    setVisitedEraIds([HISTORICAL_ERAS[0].id]);
    setTestedTreatmentIds([]);
    setCompletedMissionEraIds([]);
    setQuizResults({});
    setUnlockedRewards([]);
    setUnlockedBadges([]);
    setEndingPresented(false);
    setSelectedIngredientId(null);
    setSelectedTreatmentId(null);
    setDiscoveredIngredientIds(['acido_hialuronico']);
    setTestedMythIds([]);
    setDoubtedMythIds([]);
    setInvestigatedMythIds([]);
    setAppliedMythReplacementIds([]);
    setRedFlagsLessonSeen(false);
    setAppliedIngredientIds([]);
    setAppliedRoutineKeys([]);
    setFlaskLiquidColor('#0EA5E9');
    setIsFlaskDanger(false);
    setIsFlaskSuccess(false);
    setInspectingIngredient(null);
    setInspectingMyth(null);
    setShowTrendDetector(false);
    setTrendDetectorTab('feed');
    setShowRoutineBuilder(false);
    setRoutineDraft(createDefaultRoutineDraft());
    setRoutineBuilderResetKey((k) => k + 1);
    setLastMixSummary(null);
    setShowTimeline(false);
    setShowGrimoire(false);
    setShowBadges(false);
    setShowResults(false);
    setShowEvolution(false);
    setActiveQuiz(null);
    try {
      localStorage.removeItem('dermatime_score');
      localStorage.removeItem('dermatime_badges');
      localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setMentorSpeech('¡Partida reiniciada! Bienvenido de nuevo al laboratorio.');
  };

  const handleDebugCompleteCampaign = () => {
    const allEraIds = HISTORICAL_ERAS.map((e) => e.id);
    const allTreatmentIds = HISTORICAL_ERAS.flatMap((e) => e.treatments.map((t) => t.id));
    const allRewards = HISTORICAL_ERAS.map((e) => e.mission.rewardTitle);
    const allBadgeIds = ALL_BADGES.map((b) => b.id);
    const allIngredientIds = DETAILED_INGREDIENTS.map((i) => i.id);
    const allMythIds = MODERN_MYTHS.map((m) => m.id);

    const fullQuizResults: Record<string, EraQuizResult> = {};
    for (const era of HISTORICAL_ERAS) {
      fullQuizResults[era.id] = {
        bestScore: ERA_QUIZ_QUESTION_COUNT,
        totalQuestions: ERA_QUIZ_QUESTION_COUNT,
        passed: true,
      };
    }
    fullQuizResults.mitos = {
      bestScore: MYTHS_QUIZ_QUESTION_COUNT,
      totalQuestions: MYTHS_QUIZ_QUESTION_COUNT,
      passed: true,
    };
    fullQuizResults.rutina = {
      bestScore: ROUTINE_QUIZ_QUESTION_COUNT,
      totalQuestions: ROUTINE_QUIZ_QUESTION_COUNT,
      passed: true,
    };

    const optimalSkin: SkinState = {
      hydration: 90,
      irritation: 5,
      blemishes: 0,
      hyperpigmentation: 5,
      oiliness: 45,
      barrierHealth: 95,
    };
    skinStateRef.current = optimalSkin;
    setSkinState(optimalSkin);
    setScore((prev) => Math.max(prev, 850));
    setVisitedEraIds(allEraIds);
    setTestedTreatmentIds(allTreatmentIds);
    setCompletedMissionEraIds(allEraIds);
    setUnlockedRewards(allRewards);
    setQuizResults(fullQuizResults);
    setUnlockedBadges(allBadgeIds);
    setDiscoveredIngredientIds(allIngredientIds);
    setAppliedIngredientIds(allIngredientIds);
    setTestedMythIds(allMythIds);
    setInvestigatedMythIds(allMythIds);
    setDoubtedMythIds(allMythIds);
    setAppliedMythReplacementIds(allMythIds);
    setRedFlagsLessonSeen(true);
    setAppliedRoutineKeys([
      'rutina_basica_am',
      'rutina_basica_pm',
      'rutina_antiacne_am',
      'rutina_antiacne_pm',
    ]);

    setInspectingIngredient(null);
    setInspectingMyth(null);
    setShowTrendDetector(false);
    setShowRoutineBuilder(false);
    setShowTimeline(false);
    setShowGrimoire(false);
    setShowBadges(false);
    setShowEvolution(false);
    setShowSettings(false);
    setShowTutorial(false);
    setActiveQuiz(null);

    setEndingPresented(true);
    setShowResults(true);
    soundFx.playSuccess();
    setMentorSpeech(
      '🏆 ¡Campaña completada al 100%! Has dominado las cinco épocas, la química cosmética y el Detector de Tendencias. Descubre el desenlace final de tu laboratorio.'
    );
  };

  const handleSharedIngredientSelect = (ingId: string | null, openMentorBubble: boolean = false) => {
    setSelectedIngredientId(ingId);
    if (!ingId) return;
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === ingId);
    if (!ing) return;

    setSelectedFamily(ing.family);
    setDiscoveredIngredientIds((prev) => (prev.includes(ing.id) ? prev : [...prev, ing.id]));
    const famName = CHEMICAL_FAMILIES[ing.family]?.name ?? ing.family;
    setMentorSpeech(`🧪 ${ing.name} (${famName}): ${ing.chemicalRole} ${ing.curiousFact}`);
    if (openMentorBubble) {
      setMentorExplainNonce((n) => n + 1);
    }
  };

  const unlockBadge = (badgeId: string) => {
    setUnlockedBadges((prev) => (prev.includes(badgeId) ? prev : [...prev, badgeId]));
  };

  const handleApplyDelta = (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    scoreGain: number = 0,
    liquidCol?: string,
    message?: string,
    evolutionProfile?: ExposureProfile
  ) => {
    if (liquidCol) setFlaskLiquidColor(liquidCol);
    if (mixPulseTimerRef.current) {
      clearTimeout(mixPulseTimerRef.current);
      mixPulseTimerRef.current = null;
    }
    if (isHarmful) {
      setIsFlaskSuccess(false);
      setIsFlaskDanger(true);
      mixPulseTimerRef.current = setTimeout(() => {
        setIsFlaskDanger(false);
        mixPulseTimerRef.current = null;
      }, 2400);
      soundFx.playWarning();
    } else {
      setIsFlaskDanger(false);
      setIsFlaskSuccess(true);
      mixPulseTimerRef.current = setTimeout(() => {
        setIsFlaskSuccess(false);
        mixPulseTimerRef.current = null;
      }, 2400);
      soundFx.playSuccess();
    }

    if (message) setMentorSpeech(message);

    const prevSkin = skinStateRef.current;
    const prevEvo = evolutionStateRef.current;
    const isCareAction = evolutionProfile ? evolutionProfile.category === 'care' : !isHarmful;
    const nextSkin = applySkinStateWithEvolutionConstraints(
      prevSkin,
      delta,
      prevEvo.exposure,
      isCareAction
    );
    skinStateRef.current = nextSkin;
    setSkinState(nextSkin);

    if (evolutionProfile) {
      const nextEvo = applyEvolutionEvent(prevEvo, nextSkin, evolutionProfile);
      evolutionStateRef.current = nextEvo;
      setEvolutionState(nextEvo);
    }

    const addedScore = Number.isFinite(scoreGain) ? scoreGain : 0;
    setScore((prev) => {
      const next = Math.max(0, prev + addedScore);
      return next;
    });
  };

  // Travel to any of the 5 historical eras via interactive Timeline or Astrolabe
  const handleTravelToEra = (
    targetEra: HistoricalEra,
    options?: {
      keepTreatmentId?: string | null;
      targetPerspective?: CameraPerspective;
      switchToHistoryMode?: boolean;
    }
  ) => {
    const idx = Math.max(
      0,
      HISTORICAL_ERAS.findIndex((e) => e.id === targetEra.id)
    );
    const isChangingEra = targetEra.id !== currentEra.id;

    setShowTimeline(false);
    setCurrentEraIndex(idx);
    setCurrentEra(targetEra);
    setVisitedEraIds((prev) => (prev.includes(targetEra.id) ? prev : [...prev, targetEra.id]));
    setSelectedIngredientId(null);
    setSelectedTreatmentId(options?.keepTreatmentId ?? null);

    if (options?.switchToHistoryMode !== false) {
      setActiveMode('historia');
    }
    if (options?.targetPerspective) {
      setActivePerspective(options.targetPerspective);
    }

    if (isChangingEra) {
      setTransitioningEra(targetEra);
    }

    setMentorSpeech(
      `📜 ${targetEra.name} (${targetEra.period}): ${targetEra.mission.title}. ${targetEra.environmentChallenge}`
    );
  };

  // Astrolabe click opens the interactive 5-era visual timeline
  const handleRotateEra = () => {
    setShowTimeline(true);
  };

  const handleStartEraQuiz = (era: HistoricalEra) => {
    setShowTimeline(false);
    setActiveQuiz({
      eraId: era.id,
      title: `Mini Quiz · ${era.name}`,
      badgeId: era.badgeId,
      badgeName: era.badgeName,
      badgeIcon: era.badgeIcon,
      questions: era.quiz,
      questionCount: ERA_QUIZ_QUESTION_COUNT,
    });
  };

  const handleStartRoutineQuiz = () => {
    setActiveQuiz({
      eraId: undefined,
      title: 'Mini Quiz · Maestro Formulador',
      badgeId: 'maestro_formulador',
      badgeName: 'Maestro Formulador',
      badgeIcon: '🧪',
      questions: ROUTINE_QUIZ_QUESTIONS,
      questionCount: ROUTINE_QUIZ_QUESTION_COUNT,
    });
  };

  const handleStartMythsQuiz = () => {
    const allAnalyzed = MODERN_MYTHS.every(
      (m) => investigatedMythIds.includes(m.id) || testedMythIds.includes(m.id)
    );
    if (!allAnalyzed) return;
    setShowTrendDetector(false);
    setActiveQuiz({
      eraId: undefined,
      title: 'Mini Quiz · Detector de Tendencias',
      badgeId: 'cazador_mitos',
      badgeName: 'Detector de Tendencias',
      badgeIcon: '🛡️',
      questions: MYTHS_QUIZ_QUESTIONS,
      questionCount: MYTHS_QUIZ_QUESTION_COUNT,
    });
  };

  const handleApplyHistoricalTreatment = (tr: HistoricalTreatment) => {
    const alreadyTested = testedTreatmentIds.includes(tr.id);
    const nextTested = alreadyTested ? testedTreatmentIds : [...testedTreatmentIds, tr.id];
    if (!alreadyTested) {
      setTestedTreatmentIds(nextTested);
    }

    const allEraTested = currentEra.treatments.every((t) => nextTested.includes(t.id));
    const newlyCompletedMission =
      allEraTested && !completedMissionEraIds.includes(currentEra.id);

    if (newlyCompletedMission) {
      setCompletedMissionEraIds((prev) =>
        prev.includes(currentEra.id) ? prev : [...prev, currentEra.id]
      );
      setUnlockedRewards((prev) =>
        prev.includes(currentEra.mission.rewardTitle)
          ? prev
          : [...prev, currentEra.mission.rewardTitle]
      );
    }

    const prefix = tr.isHarmful ? '⚠️ Práctica histórica nociva' : '🏺 Práctica histórica';
    const missionNote = newlyCompletedMission
      ? ` · 🏆 ¡Misión "${currentEra.mission.title}" completada (+${currentEra.mission.bonusPoints} pts · ${currentEra.mission.rewardTitle})!`
      : '';

    const bonusPts = newlyCompletedMission ? currentEra.mission.bonusPoints : 0;
    const basePts = alreadyTested ? 0 : tr.isHarmful ? -10 : 35;

    handleApplyDelta(
      tr.deltaState,
      tr.isHarmful,
      basePts + bonusPts,
      tr.liquidColor,
      `${prefix} (${tr.name}) · El Maestro Alquimio te explica: ${tr.maestroNote}${missionNote}`,
      getHistoricalTreatmentProfile(tr, currentEra.id)
    );
  };

  const handleApplySingleIngredient = (ing: RoutineIngredient) => {
    const alreadyApplied = appliedIngredientIds.includes(ing.id);
    if (!alreadyApplied) {
      setAppliedIngredientIds((prev) => (prev.includes(ing.id) ? prev : [...prev, ing.id]));
    }
    setDiscoveredIngredientIds((prev) => (prev.includes(ing.id) ? prev : [...prev, ing.id]));
    setFlaskLiquidColor(ing.liquidColor);
    handleApplyDelta(
      ing.deltaBenefit,
      false,
      alreadyApplied ? 0 : 40,
      ing.liquidColor,
      undefined,
      getIngredientProfile(ing, currentEra.id)
    );
  };

  const handleApplyMyth = (myth: ModernMyth) => {
    const alreadyTested = testedMythIds.includes(myth.id);
    if (!alreadyTested) {
      setTestedMythIds((prev) => (prev.includes(myth.id) ? prev : [...prev, myth.id]));
    }
    const isRiceGentle = myth.id === 'mito_arroz_casero';
    handleApplyDelta(
      myth.deltaState,
      !isRiceGentle,
      0,
      isRiceGentle ? '#CBD5E1' : '#EF4444',
      isRiceGentle
        ? `🍚 ${myth.title} (0 pts): ${myth.reactionDescription}`
        : `⚠️ Tendencia probada en piel (0 pts de penalización): ${myth.reactionDescription}`,
      getMythProfile(myth, currentEra.id)
    );
  };

  const handleDoubtMyth = (myth: ModernMyth) => {
    soundFx.playClick();
    if (!doubtedMythIds.includes(myth.id)) {
      setDoubtedMythIds((prev) => (prev.includes(myth.id) ? prev : [...prev, myth.id]));
    }
    setMentorSpeech(
      `🤔 ¡Buen criterio al dudar de «${myth.viralTitle}»! Pulsa «Investigar» para descubrir la verdad paso a paso (+10 pts).`
    );
  };

  const handleCompleteInvestigateMyth = (myth: ModernMyth) => {
    const alreadyInvestigated = investigatedMythIds.includes(myth.id);
    if (!alreadyInvestigated) {
      setInvestigatedMythIds((prev) => (prev.includes(myth.id) ? prev : [...prev, myth.id]));
      setScore((prev) => prev + 10);
      soundFx.playSuccess();
    } else {
      soundFx.playClick();
    }
    setMentorSpeech(
      `🔍 Investigación completada${alreadyInvestigated ? '' : ' (+10 pts)'}: ${myth.historicalOrigin.summary}`
    );
  };

  const handleApplyMythReplacement = (myth: ModernMyth) => {
    const canApply =
      investigatedMythIds.includes(myth.id) || testedMythIds.includes(myth.id);
    if (!canApply || appliedMythReplacementIds.includes(myth.id)) {
      return;
    }
    setAppliedMythReplacementIds((prev) => (prev.includes(myth.id) ? prev : [...prev, myth.id]));
    handleApplyDelta(
      myth.safeReplacement.recoveryDelta,
      false,
      20,
      '#10B981',
      `🌿 Alternativa segura aplicada (+20 pts · ${myth.safeReplacement.ingredient}): ${myth.safeReplacement.why}`,
      getMythReplacementProfile(currentEra.id)
    );
  };

  const showRoutineBuilderRef = useRef<boolean>(showRoutineBuilder);
  showRoutineBuilderRef.current = showRoutineBuilder;

  const handleUpdateBuilderFlaskState = useCallback(
    (liquidColor: string, isDanger: boolean, isSuccess: boolean) => {
      if (mixPulseTimerRef.current) return;
      setFlaskLiquidColor(liquidColor);
      if (!showRoutineBuilderRef.current) return;
      setIsFlaskDanger(isDanger);
      setIsFlaskSuccess(isSuccess);
    },
    []
  );

  const handleRoutineDraftChange = useCallback((nextDraft: RoutineBuilderDraft) => {
    setRoutineDraft(nextDraft);
  }, []);

  const syncFlaskColorFromDraft = useCallback((draftSnapshot: RoutineBuilderDraft) => {
    const activeIds = draftSnapshot.routinesByTiming[draftSnapshot.timing];
    const lastIng =
      activeIds.length > 0
        ? DETAILED_INGREDIENTS.find((i) => i.id === activeIds[activeIds.length - 1])
        : undefined;
    setFlaskLiquidColor(lastIng?.liquidColor ?? '#0EA5E9');
  }, []);

  const handleSwitchCauldronTiming = useCallback(
    (nextTiming: 'AM' | 'PM') => {
      if (routineDraft.timing === nextTiming) return;
      const nextDraft: RoutineBuilderDraft = {
        ...routineDraft,
        timing: nextTiming,
      };
      setRoutineDraft(nextDraft);
      syncFlaskColorFromDraft(nextDraft);
      setLastMixSummary(null);

      const nextIds = nextDraft.routinesByTiming[nextTiming];
      const check = evaluateRoutineCompatibility(nextIds, nextTiming);
      if (check.conflicts.length > 0) {
        setMentorSpeech(
          `⚠️ ¡Atención al caldero (${nextTiming})! ${check.conflicts[0].reason} 💡 ${check.conflicts[0].alternativeSolution}`
        );
      } else if (check.moderateCautions.length > 0) {
        setMentorSpeech(
          `📋 Precaución moderada (${nextTiming}): ${check.moderateCautions[0].reason} 💡 ${check.moderateCautions[0].alternativeSolution}`
        );
      } else if (nextIds.length === 0) {
        setMentorSpeech(
          `⚗️ Horario ${nextTiming} seleccionado (0/6 activos). Selecciona ingredientes e incorpóralos al caldero.`
        );
      }
    },
    [routineDraft, syncFlaskColorFromDraft]
  );

  const handleAddIngredientToCauldron = useCallback(
    (ing: RoutineIngredient) => {
      const timing = routineDraft.timing;
      const currentIds = routineDraft.routinesByTiming[timing];
      setSelectedIngredientId(ing.id);
      setSelectedFamily(ing.family);
      setDiscoveredIngredientIds((prev) => (prev.includes(ing.id) ? prev : [...prev, ing.id]));

      if (currentIds.includes(ing.id)) {
        setMentorSpeech(`⚗️ ${ing.name} ya está dentro del caldero (${timing}).`);
        return;
      }
      if (currentIds.length >= 6) {
        soundFx.playWarning();
        setMentorSpeech(
          `⚠️ El caldero tiene capacidad máxima para 6 activos en el horario ${timing}.`
        );
        return;
      }

      soundFx.playLiquidPour();
      const nextList = [...currentIds, ing.id];
      const nextDraft: RoutineBuilderDraft = {
        ...routineDraft,
        routinesByTiming: {
          ...routineDraft.routinesByTiming,
          [timing]: nextList,
        },
      };
      setRoutineDraft(nextDraft);
      setFlaskLiquidColor(ing.liquidColor);
      setLastMixSummary(null);

      const check = evaluateRoutineCompatibility(nextList, timing);
      if (check.conflicts.length > 0) {
        setMentorSpeech(
          `⚠️ Conflicto severo en caldero (${timing}): ${check.conflicts[0].reason} 💡 ${check.conflicts[0].alternativeSolution}`
        );
      } else if (check.moderateCautions.length > 0) {
        setMentorSpeech(
          `📋 Precaución moderada (${timing}): ${check.moderateCautions[0].reason} 💡 ${check.moderateCautions[0].alternativeSolution}`
        );
      } else {
        setMentorSpeech(
          `⚗️ Incorporaste ${ing.name} al caldero (${timing}: ${nextList.length}/6). Pulsa «Mezclar y Aplicar» o toca el caldero 3D.`
        );
      }
    },
    [routineDraft]
  );

  const handleRemoveIngredientFromCauldron = useCallback(
    (ingId: string) => {
      const timing = routineDraft.timing;
      const nextList = routineDraft.routinesByTiming[timing].filter((id) => id !== ingId);
      soundFx.playClick();
      const nextDraft: RoutineBuilderDraft = {
        ...routineDraft,
        routinesByTiming: {
          ...routineDraft.routinesByTiming,
          [timing]: nextList,
        },
      };
      setRoutineDraft(nextDraft);
      syncFlaskColorFromDraft(nextDraft);
      setLastMixSummary(null);

      const check = evaluateRoutineCompatibility(nextList, timing);
      if (check.conflicts.length > 0) {
        setMentorSpeech(
          `⚠️ Conflicto severo (${timing}): ${check.conflicts[0].reason}`
        );
      } else if (check.moderateCautions.length > 0) {
        setMentorSpeech(
          `📋 Precaución moderada (${timing}): ${check.moderateCautions[0].reason}`
        );
      } else {
        setMentorSpeech(
          `⚗️ Ingrediente retirado del caldero (${timing}: ${nextList.length}/6 espacios ocupados).`
        );
      }
    },
    [routineDraft, syncFlaskColorFromDraft]
  );

  const handleClearCauldron = useCallback(() => {
    const timing = routineDraft.timing;
    soundFx.playClick();
    const nextDraft: RoutineBuilderDraft = {
      ...routineDraft,
      routinesByTiming: {
        ...routineDraft.routinesByTiming,
        [timing]: [],
      },
    };
    setRoutineDraft(nextDraft);
    setFlaskLiquidColor('#0EA5E9');
    setLastMixSummary(null);
    setMentorSpeech(`⚗️ Caldero ${timing} vaciado (0/6). Selecciona nuevos activos para formular.`);
  }, [routineDraft]);

  const handleApplyRoutineBuilder = (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    scoreGain: number,
    _particleType: 'water' | 'gold' | 'irritation' | 'bubbles',
    liquidColor: string,
    routineMeta?: { timing: 'AM' | 'PM'; ingredientIds: string[] }
  ) => {
    const sortedIds = routineMeta ? [...routineMeta.ingredientIds].sort() : [];
    const canonicalKey = routineMeta ? `${routineMeta.timing}:${sortedIds.join(',')}` : '';
    const alreadyApplied = canonicalKey !== '' && appliedRoutineKeys.includes(canonicalKey);

    if (canonicalKey && !alreadyApplied) {
      setAppliedRoutineKeys((prev) => (prev.includes(canonicalKey) ? prev : [...prev, canonicalKey]));
    }

    if (routineMeta && routineMeta.ingredientIds.length > 0) {
      setDiscoveredIngredientIds((prev) =>
        Array.from(new Set([...prev, ...routineMeta.ingredientIds]))
      );
      setAppliedIngredientIds((prev) =>
        Array.from(new Set([...prev, ...routineMeta.ingredientIds]))
      );
    }

    const timingLabel = routineMeta?.timing ?? 'AM';
    const compatCheck = evaluateRoutineCompatibility(routineMeta?.ingredientIds ?? [], timingLabel);
    const hasCaution = !isHarmful && compatCheck.moderateCautions.length > 0;

    const isCustomizedFormula = isCustomizedRoutineFormula(routineMeta);
    const unlockedNow =
      !isHarmful &&
      isCustomizedFormula &&
      Boolean(routineMeta && routineMeta.ingredientIds.length >= 2 && scoreGain >= 140);

    if (unlockedNow) {
      unlockBadge('maestro_formulador');
    }

    const effectiveScore = alreadyApplied ? 0 : scoreGain;
    const scoreTag =
      effectiveScore > 0
        ? ` (+${effectiveScore} pts)`
        : effectiveScore < 0
          ? ` (${effectiveScore} pts)`
          : '';
    const repeatNote = alreadyApplied ? ' (Fórmula ya registrada en este horario · 0 pts extra)' : '';
    const customizeNote =
      !isHarmful && !hasCaution && !isCustomizedFormula && !unlockedBadges.includes('maestro_formulador')
        ? ' Personaliza la fórmula (añade o cambia activos, o formula en PM) para desbloquear Maestro Formulador.'
        : '';

    const feedback = isHarmful
      ? `⚠️ Rutina ${timingLabel} con incompatibilidad severa${scoreTag}: irritación elevada y barrera comprometida.${repeatNote}`
      : hasCaution
        ? `📋 Rutina ${timingLabel} aplicada con precaución moderada${scoreTag}: irritación leve reversible; alternar noches o sumar soporte calmante mejora la tolerancia.${repeatNote}`
        : `🧪 Rutina ${timingLabel} aplicada al rostro (${sortedIds.length} activos)${scoreTag}.${repeatNote}${customizeNote}`;

    setLastMixSummary({
      text: feedback,
      isHarmful,
      isCaution: hasCaution,
    });

    handleApplyDelta(
      delta,
      isHarmful,
      effectiveScore,
      liquidColor,
      feedback,
      getRoutineProfile(timingLabel, routineMeta?.ingredientIds ?? [], isHarmful, currentEra.id)
    );
  };

  const handleMixCauldron = () => {
    const timing = routineDraft.timing;
    const activeIds = routineDraft.routinesByTiming[timing];
    if (activeIds.length === 0) {
      soundFx.playWarning();
      setMentorSpeech(
        `⚗️ El caldero (${timing}) está vacío. Incorpora al menos un ingrediente antes de mezclar.`
      );
      return;
    }
    const payload = buildRoutineApplicationPayload(activeIds, timing);
    handleApplyRoutineBuilder(
      payload.delta,
      payload.isHarmful,
      payload.scoreGain,
      payload.particleType,
      payload.currentLiquidColor,
      payload.routineMeta
    );
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#160E08]">
      {isLoading && <LoadingScreen onLoaded={() => setIsLoading(false)} />}

      {/* 1. Direct 3D Alchemist Laboratory Viewport */}
      <Direct3DLab
        skinState={skinState}
        evolutionState={evolutionState}
        currentEra={currentEra}
        activeMode={activeMode}
        activePerspective={activePerspective}
        liquidColor={flaskLiquidColor}
        isMixingDanger={isFlaskDanger}
        isMixingSuccess={isFlaskSuccess}
        graphicsQuality={graphicsQuality}
        selectedFamily={selectedFamily}
        selectedIngredientId={selectedIngredientId}
        selectedTreatmentId={selectedTreatmentId}
        testedTreatmentIds={testedTreatmentIds}
        onSelectIngredientId={(id) => handleSharedIngredientSelect(id)}
        onSelectTreatmentId={(id) => {
          setSelectedTreatmentId(id);
          if (!id) return;
          const tr = currentEra.treatments.find((t) => t.id === id);
          if (tr) {
            if (testedTreatmentIds.includes(tr.id)) {
              setMentorSpeech(`🧙‍♂️ El Maestro Alquimio te explica (${tr.name}): ${tr.maestroNote}`);
            } else {
              setMentorSpeech(`🏺 ${tr.name}: ${tr.attributedUse}`);
            }
          }
        }}
        onApplyHistoricalTreatment={handleApplyHistoricalTreatment}
        onExplainIngredient={(ing) => handleSharedIngredientSelect(ing.id, true)}
        onInspectIngredient={(ing) => setInspectingIngredient(ing)}
        onInspectMyth={(myth) => {
          setInspectingMyth(myth);
          setTrendDetectorTab('feed');
          setShowTrendDetector(true);
        }}
        onApplyMythToHead={handleApplyMyth}
        onRotateEra={handleRotateEra}
        onPerspectiveChange={(p) => setActivePerspective(p)}
        onFamilyChange={(fam) => setSelectedFamily(fam)}
        onTapCauldron={() => {
          if (activeMode === 'alquimia') {
            soundFx.playClick();
            syncFlaskColorFromDraft(routineDraft);
            setShowRoutineBuilder(true);
          } else {
            soundFx.playLiquidPour();
            setMentorSpeech(
              activeMode === 'historia'
                ? '🏺 En Modo Historia, selecciona un recipiente de la época para simular su preparado o cambia a Alquimia para abrir el constructor de rutinas.'
                : '📱 En Detector de Tendencias, abre las tarjetas virales o toca los frascos sobre la mesa para Probar, Dudar o Investigar.'
            );
          }
        }}
        onAddIngredientToCauldron={handleAddIngredientToCauldron}
        onRemoveIngredientFromCauldron={handleRemoveIngredientFromCauldron}
        cauldronIngredientIds={routineDraft.routinesByTiming[routineDraft.timing]}
        onOpenGrimoire={() => setShowGrimoire(true)}
        onOpenTimeline={() => setShowTimeline(true)}
        onOpenEraQuiz={() => handleStartEraQuiz(currentEra)}
        onOpenRoutineBuilder={() => {
          soundFx.playClick();
          syncFlaskColorFromDraft(routineDraft);
          setShowRoutineBuilder(true);
        }}
        onOpenRoutineQuiz={handleStartRoutineQuiz}
        onOpenTrendDetector={() => {
          setInspectingMyth(null);
          setTrendDetectorTab('feed');
          setShowTrendDetector(true);
        }}
        onOpenSettings={() => setShowSettings(true)}
        onWebGLUnavailableChange={setIsWebGLUnavailable}
        className={isWebGLUnavailable ? 'absolute inset-0 z-[35]' : 'absolute inset-0 z-0'}
      />

      {/* 2. Direct Game HUD (<15% coverage, bottom hotbar, top status) */}
      <DirectGameHud
        skinState={skinState}
        score={score}
        currentEra={currentEra}
        activeMode={activeMode}
        activePerspective={activePerspective}
        graphicsQuality={graphicsQuality}
        mentorBubbleText={mentorSpeech}
        mentorExplainNonce={mentorExplainNonce}
        onModeChange={(mode) => {
          setActiveMode(mode);
          setSelectedIngredientId(null);
          setSelectedTreatmentId(null);
          if (mode === 'historia') {
            setActivePerspective('panoramica');
            setMentorSpeech(
              `🕰️ Modo Historia (${currentEra.name}): ${currentEra.mission.objective} Toca el astrolabio o los recipientes del estante.`
            );
          } else if (mode === 'alquimia') {
            setActivePerspective('experimentacion');
            syncFlaskColorFromDraft(routineDraft);
            setMentorSpeech('🧪 Modo Alquimia Moderna: explora las 7 familias químicas y formula rutinas seguras.');
          } else if (mode === 'mitos') {
            setActivePerspective('analisis');
            setMentorSpeech(
              '📱 Detector de Tendencias: abre «Tendencias» o toca un frasco en la mesa para Probar, Dudar o Investigar paso a paso.'
            );
          }
        }}
        onPerspectiveChange={(p) => setActivePerspective(p)}
        onSelectIngredientSlot={(ing) => {
          handleSharedIngredientSelect(selectedIngredientId === ing.id ? null : ing.id);
        }}
        onSelectTreatmentSlot={(tr) => {
          const nextId = selectedTreatmentId === tr.id ? null : tr.id;
          setSelectedTreatmentId(nextId);
          if (nextId) {
            if (testedTreatmentIds.includes(tr.id)) {
              setMentorSpeech(`🧙‍♂️ El Maestro Alquimio te explica (${tr.name}): ${tr.maestroNote}`);
            } else {
              setMentorSpeech(`🏺 ${tr.name}: ${tr.attributedUse}`);
            }
          }
        }}
        onOpenTimeline={() => setShowTimeline(true)}
        onOpenEraQuiz={() => handleStartEraQuiz(currentEra)}
        onOpenRoutineBuilder={() => {
          soundFx.playClick();
          setShowRoutineBuilder(true);
        }}
        routineDraft={routineDraft}
        onSwitchCauldronTiming={handleSwitchCauldronTiming}
        onAddIngredientToCauldron={handleAddIngredientToCauldron}
        onRemoveIngredientFromCauldron={handleRemoveIngredientFromCauldron}
        onClearCauldron={handleClearCauldron}
        onMixCauldron={handleMixCauldron}
        lastMixSummary={lastMixSummary}
        onTapMentor={() => {
          soundFx.playClick();
          if (activeMode === 'historia') {
            if (selectedTreatmentId) {
              const activeTr = currentEra.treatments.find((t) => t.id === selectedTreatmentId);
              if (activeTr) {
                if (testedTreatmentIds.includes(activeTr.id)) {
                  setMentorSpeech(
                    `🧙‍♂️ El Maestro Alquimio te explica (${activeTr.name}): ${activeTr.maestroNote}`
                  );
                } else {
                  setMentorSpeech(
                    `🏺 ${activeTr.name} — Materiales: ${activeTr.materialsUsed.join(', ')}. ${activeTr.attributedUse} Simúlalo en la piel para escuchar qué pasa realmente.`
                  );
                }
                return;
              }
            }
            const testedCount = currentEra.treatments.filter((t) =>
              testedTreatmentIds.includes(t.id)
            ).length;
            setMentorSpeech(
              `🕰️ ${currentEra.name} (${testedCount}/${currentEra.treatments.length}): ${currentEra.mission.objective} Lección clave: ${currentEra.summary.scientificLesson}`
            );
            return;
          }

          if (activeMode === 'mitos') {
            const analyzedCount = MODERN_MYTHS.filter(
              (m) => testedMythIds.includes(m.id) || investigatedMythIds.includes(m.id)
            ).length;
            setMentorSpeech(
              `📱 Detector de Tendencias: llevas ${analyzedCount}/${MODERN_MYTHS.length} tendencias analizadas y ${appliedMythReplacementIds.length}/${MODERN_MYTHS.length} alternativas seguras elegidas. ${
                analyzedCount >= MODERN_MYTHS.length
                  ? 'Ya puedes abrir el Mini Quiz de Tendencias o revisar las 4 señales de alerta.'
                  : 'Pulsa «Tendencias» o toca un frasco en la mesa para Probar, Dudar o Investigar.'
              }`
            );
            return;
          }

          if (selectedIngredientId) {
            const activeIng = DETAILED_INGREDIENTS.find((i) => i.id === selectedIngredientId);
            if (activeIng) {
              setMentorSpeech(
                `🧙‍♂️ ${activeIng.name}: ${activeIng.whatItDoes} Rol químico: ${activeIng.chemicalRole}`
              );
              return;
            }
          }
          setMentorSpeech(`📜 ${campaignProgress.nextPendingObjective}`);
        }}
        onOpenSettings={() => setShowSettings(true)}
        selectedFamily={selectedFamily}
        selectedIngredientId={selectedIngredientId}
        selectedTreatmentId={selectedTreatmentId}
        testedTreatmentIds={testedTreatmentIds}
        completedMissionEraIds={completedMissionEraIds}
        testedMythIds={testedMythIds}
        investigatedMythIds={investigatedMythIds}
        appliedMythReplacementIds={appliedMythReplacementIds}
        hasUnlockedMythsBadge={unlockedBadges.includes('cazador_mitos')}
        onOpenMythsQuiz={handleStartMythsQuiz}
        onOpenTrendDetector={(tab = 'feed') => {
          setInspectingMyth(null);
          setTrendDetectorTab(tab);
          setShowTrendDetector(true);
        }}
        evolutionState={evolutionState}
        onOpenEvolution={() => setShowEvolution(true)}
        campaignProgress={campaignProgress}
        onOpenResults={() => setShowResults(true)}
        onFamilyChange={(fam) => setSelectedFamily(fam)}
      />

      {/* 2B. Persistent AM/PM Routine Builder Overlay (keeps independent AM/PM selections mounted) */}
      <div
        className={
          showRoutineBuilder
            ? 'fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 bg-[#08101E]/52 backdrop-blur-[2px] animate-backdropIn'
            : 'hidden'
        }
        aria-hidden={!showRoutineBuilder}
        onClick={() => {
          soundFx.playClick();
          setShowRoutineBuilder(false);
          if (!mixPulseTimerRef.current) {
            setIsFlaskDanger(false);
            setIsFlaskSuccess(false);
          }
        }}
      >
        <div
          ref={routineBuilderPanelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal={showRoutineBuilder}
          aria-labelledby={routineBuilderTitleId}
          className="relative w-full max-w-4xl h-[92vh] h-[92dvh] sm:h-[86vh] sm:h-[86dvh] max-h-[820px] flex flex-col overflow-hidden rounded-2xl border border-[#83D9D1]/35 bg-[#121D30] shadow-[0_30px_80px_rgba(4,9,20,0.82)] animate-fadeIn focus:outline-none"
          onClick={(e) => e.stopPropagation()}
        >
          <header className="shrink-0 flex items-center justify-between gap-2.5 px-3.5 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-[#111B2E] via-[#17243A] to-[#1F374C] border-b border-[#83D9D1]/24 text-[#F2EADB]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1C2E49] border border-[#83D9D1]/35 flex items-center justify-center text-[#83D9D1] shrink-0">
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id={routineBuilderTitleId}
                  className="font-serif font-bold text-xs sm:text-base text-[#F7F0DF] truncate"
                >
                  Mesa de Formulación · Rutinas AM y PM
                </h2>
                <p className="text-xs text-[#C6D5E6] truncate">
                  Combina activos por horario respetando estabilidad química y barrera cutánea
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setShowRoutineBuilder(false);
                if (!mixPulseTimerRef.current) {
                  setIsFlaskDanger(false);
                  setIsFlaskSuccess(false);
                }
              }}
              className="shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#1C2E49] hover:bg-[#243B5C] border border-[#83D9D1]/30 text-xs font-semibold text-[#F2EADB] transition-colors min-h-[36px]"
              aria-label="Cerrar constructor de rutinas"
            >
              <span className="hidden sm:inline">Volver al laboratorio 3D</span>
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </header>

          <RoutineBuilderMode
            key={routineBuilderResetKey}
            draft={routineDraft}
            initialDraft={routineDraft}
            onDraftChange={handleRoutineDraftChange}
            onApplyRoutine={handleApplyRoutineBuilder}
            onUpdateFlaskState={handleUpdateBuilderFlaskState}
            onStartRoutineQuiz={handleStartRoutineQuiz}
            onOpenGrimoire={() => setShowGrimoire(true)}
            hasUnlockedBadge={unlockedBadges.includes('maestro_formulador')}
            lastMixSummary={lastMixSummary}
            onCloseToLab={() => {
              setShowRoutineBuilder(false);
              if (!mixPulseTimerRef.current) {
                setIsFlaskDanger(false);
                setIsFlaskSuccess(false);
              }
            }}
            className="flex-1 min-h-0"
          />
        </div>
      </div>

      {/* 3. Ingredient & Myth Inspection Cards */}
      {inspectingIngredient && (() => {
        const famMeta = CHEMICAL_FAMILIES[inspectingIngredient.family];
        const usageLevelText =
          inspectingIngredient.level === 'leve'
            ? 'Nivel de uso: básico'
            : inspectingIngredient.level === 'moderada'
              ? 'Nivel de uso: intermedio'
              : 'Nivel de uso: avanzado';

        return (
          <ParchmentCardModal
            title={inspectingIngredient.name}
            subtitle={`${famMeta?.icon ?? '🧪'} Familia: ${famMeta?.name ?? inspectingIngredient.family} · ${usageLevelText}`}
            isOpen={!!inspectingIngredient}
            surfaceVariant="dossier"
            headerIcon={<Atom className="w-5 h-5" />}
            onClose={() => setInspectingIngredient(null)}
            onAction={() => handleApplySingleIngredient(inspectingIngredient)}
            actionLabel="Aplicar al Rostro"
            content={
              <div className="space-y-4 text-[13px] sm:text-sm text-[#162635]">
                {/* Editorial Clinical Masthead */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#5E8299]/24">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#29475A]">
                      <span className="font-semibold">Informe Dermatológico</span>
                      <span aria-hidden="true">·</span>
                      <span>Paso {inspectingIngredient.stepOrder}</span>
                      <span aria-hidden="true">·</span>
                      <span>{inspectingIngredient.timing === 'AM_PM' ? 'AM / PM' : inspectingIngredient.timing}</span>
                    </div>
                    <h3 className="font-serif font-bold text-xl text-[#132232] leading-tight">
                      {inspectingIngredient.name}
                    </h3>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E543E]">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{usageLevelText}</span>
                    </div>
                  </div>
                  <HistoricalSpecimenIllustration
                    eraId="actualidad"
                    liquidColor={inspectingIngredient.liquidColor}
                    isHarmful={false}
                    size={66}
                    className="shrink-0"
                  />
                </div>

                {/* Data-backed Impact Diagram */}
                {Object.keys(inspectingIngredient.deltaBenefit).length > 0 && (
                  <div className="pb-4 border-b border-[#5E8299]/20">
                    <div className="font-serif font-bold text-xs uppercase tracking-wider text-[#2B5972] mb-2">
                      Perfil fisiológico en piel
                    </div>
                    <SkinImpactDiagram delta={inspectingIngredient.deltaBenefit} />
                  </div>
                )}

                {/* Flowing Editorial Sections */}
                <div className="divide-y divide-[#5E8299]/18">
                  <section className="pb-3.5">
                    <h5 className="font-serif font-bold text-xs uppercase tracking-wider text-[#2B5972] mb-1">
                      Función cosmética
                    </h5>
                    <p className="text-[#213544] leading-relaxed">{inspectingIngredient.whatItDoes}</p>
                  </section>

                  <section className="py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-serif font-bold text-xs uppercase tracking-wider text-[#2B5972] mb-1">
                        Mecanismo químico
                      </h5>
                      <p className="text-[#183847] leading-relaxed">{inspectingIngredient.chemicalRole}</p>
                    </div>
                    <div className="sm:border-l sm:border-[#5E8299]/18 sm:pl-4">
                      <h5 className="font-serif font-bold text-xs uppercase tracking-wider text-[#2B5972] mb-1">
                        Pieles recomendadas
                      </h5>
                      <p className="text-[#183847] font-medium leading-relaxed">
                        {inspectingIngredient.recommendedSkinTypes.join(' · ')}
                      </p>
                    </div>
                  </section>

                  <section className="py-3.5">
                    <h5 className="font-serif font-bold text-xs uppercase tracking-wider text-[#8C2B29] mb-1">
                      Incompatibilidades y pauta ({inspectingIngredient.timing === 'AM_PM' ? 'AM / PM' : inspectingIngredient.timing})
                    </h5>
                    <p className="text-[#662222] font-semibold leading-relaxed">
                      {inspectingIngredient.incompatibleWith}
                    </p>
                    <p className="text-[#591F1D] text-xs sm:text-[13px] mt-1 leading-relaxed">
                      {inspectingIngredient.incompatibilityReason}
                      {inspectingIngredient.requiresSunscreenNextDay ? ' Requiere protector solar diario.' : ''}
                    </p>
                  </section>

                  <section className="pt-3.5">
                    <blockquote className="font-serif italic text-xs sm:text-[13px] text-[#29475A] leading-relaxed">
                      <span aria-hidden="true" className="text-[#83D9D1] mr-1.5 font-sans not-italic">✦</span>
                      Dato de archivo: &ldquo;{inspectingIngredient.curiousFact}&rdquo;
                    </blockquote>
                  </section>
                </div>
              </div>
            }
          />
        );
      })()}

      <TrendDetectorModal
        isOpen={showTrendDetector}
        initialMyth={inspectingMyth}
        initialTab={trendDetectorTab}
        testedMythIds={testedMythIds}
        doubtedMythIds={doubtedMythIds}
        investigatedMythIds={investigatedMythIds}
        appliedMythReplacementIds={appliedMythReplacementIds}
        redFlagsLessonSeen={redFlagsLessonSeen}
        hasUnlockedMythsBadge={unlockedBadges.includes('cazador_mitos')}
        onSelectMyth={(myth) => setInspectingMyth(myth)}
        onTestMyth={handleApplyMyth}
        onDoubtMyth={handleDoubtMyth}
        onCompleteInvestigateMyth={handleCompleteInvestigateMyth}
        onApplySafeReplacement={handleApplyMythReplacement}
        onMarkLessonSeen={() => setRedFlagsLessonSeen(true)}
        onOpenMythsQuiz={handleStartMythsQuiz}
        onClose={() => {
          setShowTrendDetector(false);
          setInspectingMyth(null);
        }}
      />

      {/* Unified Settings & Navigation Menu Modal */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onOpenTimeline={() => setShowTimeline(true)}
        onOpenGrimoire={() => setShowGrimoire(true)}
        onOpenBadges={() => setShowBadges(true)}
        onOpenResults={() => setShowResults(true)}
        onOpenTutorial={() => setShowTutorial(true)}
        onRestart={handleRestart}
        onMuteChange={(muted) => setIsMuted(muted)}
      />

      {/* Interactive 5-Era Timeline Modal */}
      <TimelineModal
        isOpen={showTimeline}
        currentEra={currentEra}
        visitedEraIds={visitedEraIds}
        testedTreatmentIds={testedTreatmentIds}
        completedMissionEraIds={completedMissionEraIds}
        unlockedBadgeIds={unlockedBadges}
        quizResults={quizResults}
        onSelectTravelEra={(era) => handleTravelToEra(era)}
        onStartQuiz={(era) => handleStartEraQuiz(era)}
        onInspectTreatmentInLab={(era, trId) =>
          handleTravelToEra(era, {
            keepTreatmentId: trId,
            targetPerspective: 'ingredientes',
            switchToHistoryMode: true,
          })
        }
        onOpenResults={() => setShowResults(true)}
        evolutionState={evolutionState}
        campaignProgress={campaignProgress}
        onClose={() => setShowTimeline(false)}
      />

      {/* Time Vortex Transition */}
      {transitioningEra && (
        <TimeVortexTransition
          era={transitioningEra}
          onFinish={() => setTransitioningEra(null)}
        />
      )}

      {/* Grimoire Modal */}
      {showGrimoire && (
        <GrimoireCollectionModal
          discoveredIngredientIds={discoveredIngredientIds}
          appliedIngredientIds={appliedIngredientIds}
          testedMythIds={testedMythIds}
          investigatedMythIds={investigatedMythIds}
          appliedMythReplacementIds={appliedMythReplacementIds}
          visitedEraIds={visitedEraIds}
          testedTreatmentIds={testedTreatmentIds}
          completedMissionEraIds={completedMissionEraIds}
          unlockedBadgeIds={unlockedBadges}
          unlockedRewards={unlockedRewards}
          quizResults={quizResults}
          campaignProgress={campaignProgress}
          onAddToFlask={(ing) => {
            setShowGrimoire(false);
            handleApplySingleIngredient(ing);
          }}
          flaskIngredientIds={appliedIngredientIds}
          onClose={() => setShowGrimoire(false)}
        />
      )}

      {/* Mini Quiz Modal */}
      {activeQuiz && (
        <MiniQuizModal
          title={activeQuiz.title}
          badgeId={activeQuiz.badgeId}
          badgeName={activeQuiz.badgeName}
          badgeIcon={activeQuiz.badgeIcon}
          questions={activeQuiz.questions}
          questionCount={activeQuiz.questionCount}
          onComplete={(correctCount, badgeUnlocked, totalQuestions) => {
            const quizKey =
              activeQuiz.eraId ??
              (activeQuiz.badgeId === 'cazador_mitos'
                ? 'mitos'
                : activeQuiz.badgeId === 'maestro_formulador'
                  ? 'rutina'
                  : undefined);
            if (quizKey) {
              setQuizResults((prev) => {
                const existing = prev[quizKey];
                return {
                  ...prev,
                  [quizKey]: {
                    bestScore: Math.max(existing?.bestScore ?? 0, correctCount),
                    totalQuestions,
                    passed: Boolean(existing?.passed || badgeUnlocked),
                  },
                };
              });
            }
            if (badgeUnlocked) {
              const wasAlreadyUnlocked = unlockedBadges.includes(activeQuiz.badgeId);
              unlockBadge(activeQuiz.badgeId);
              if (!wasAlreadyUnlocked) {
                setScore((s) => s + 80);
              }
            }
          }}
          onClose={() => setActiveQuiz(null)}
        />
      )}

      {showTutorial && (
        <TutorialModal
          onFinish={() => {
            setShowTutorial(false);
            try {
              localStorage.setItem('dermatime_tutorial_seen', 'true');
            } catch {
              // ignore
            }
          }}
        />
      )}

      {showBadges && (
        <BadgesModal
          unlockedBadgeIds={unlockedBadges}
          onClose={() => setShowBadges(false)}
        />
      )}

      {showResults && (
        <FinalResultsModal
          score={score}
          skinHealth={calculateSkinHealthScore(skinState)}
          skinState={skinState}
          unlockedBadgeIds={unlockedBadges}
          unlockedRewards={unlockedRewards}
          evolutionState={evolutionState}
          campaignProgress={campaignProgress}
          onOpenEvolution={() => {
            setShowResults(false);
            setShowEvolution(true);
          }}
          onContinueExploringEras={() => setShowTimeline(true)}
          onRestart={handleRestart}
          onClose={() => setShowResults(false)}
        />
      )}

      <SkinEvolutionModal
        isOpen={showEvolution}
        skinState={skinState}
        evolutionState={evolutionState}
        currentEraId={currentEra.id}
        onClose={() => setShowEvolution(false)}
      />

      {IS_DEBUG_MODE && (
        <button
          type="button"
          onClick={handleDebugCompleteCampaign}
          className="fixed bottom-2 left-2 z-40 px-3 py-1.5 rounded-lg bg-[#8C2B29]/90 hover:bg-[#A83230] border border-[#EBD08F]/80 text-[#FAF3E3] text-xs font-mono font-bold shadow-2xl backdrop-blur-md transition-all flex items-center gap-1.5 pointer-events-auto min-h-[36px]"
          title="Atajo de prueba: marca completada la campaña y abre el Desenlace de Campaña"
        >
          <span>Completar campaña (prueba)</span>
        </button>
      )}
    </div>
  );
}
