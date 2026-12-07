/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Direct3DLab, GameMode, CameraPerspective, GraphicsQuality } from './components/Direct3DLab';
import { DirectGameHud } from './components/DirectGameHud';
import { ParchmentCardModal } from './components/ParchmentCardModal';
import { TimeVortexTransition } from './components/TimeVortexTransition';
import { LoadingScreen } from './components/LoadingScreen';
import { GrimoireCollectionModal } from './components/GrimoireCollectionModal';
import { MiniQuizModal } from './components/MiniQuizModal';
import { TutorialModal } from './components/TutorialModal';
import { BadgesModal } from './components/BadgesModal';
import { FinalResultsModal } from './components/FinalResultsModal';
import { TimelineModal, EraQuizResult } from './components/TimelineModal';
import { SettingsModal } from './components/SettingsModal';
import { RoutineBuilderMode } from './components/RoutineBuilderMode';
import {
  SkinState,
  calculateSkinHealthScore,
  HistoricalEra,
  HistoricalTreatment,
  HISTORICAL_ERAS,
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  ModernMyth,
  ChemicalFamilyId,
  CHEMICAL_FAMILIES,
  QuizQuestion,
} from './data/skincareData';
import { soundFx } from './utils/audio';
import {
  HistoricalSpecimenIllustration,
  SkinImpactDiagram,
} from './components/ui/EditorialIllustrations';
import { Atom, ShieldCheck, AlertTriangle, FlaskConical, X } from 'lucide-react';

const PROGRESS_STORAGE_KEY = 'dermatime_progress_v1';

const INITIAL_SKIN_STATE: SkinState = {
  hydration: 65,
  irritation: 15,
  blemishes: 20,
  hyperpigmentation: 15,
  oiliness: 35,
  barrierHealth: 70,
};

const ROUTINE_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question:
      '¿Cuál es la forma correcta de combinar Vitamina C (ácido L-ascórbico) y Peróxido de Benzoilo dentro de una rutina diaria?',
    options: [
      'Aplicarlos juntos en el mismo paso nocturno para potenciar su efecto oxidante',
      'Separarlos por horario: Vitamina C por la mañana (AM) y Peróxido de Benzoilo por la noche (PM)',
      'Mezclarlos en el frasco antes de usar para estabilizar el pH en la piel',
    ],
    correctIndex: 1,
    explanation:
      'El peróxido de benzoilo puede oxidar e inactivar el ácido L-ascórbico al aplicarse simultáneamente. Separarlos en AM y PM conserva la eficacia antioxidante y antibacteriana.',
  },
  {
    question:
      '¿Qué paso es indispensable en la rutina de mañana (AM), especialmente cuando se utilizan retinoides o hidroxiácidos por la noche?',
    options: [
      'Exfoliación química con AHA al 10% cada mañana',
      'Aplicar bicarbonato diluido para neutralizar el sebo diurno',
      'Aplicar fotoprotector de amplio espectro (SPF 50+) todos los días',
    ],
    correctIndex: 2,
    explanation:
      'La radiación UV degrada el colágeno, agrava la hiperpigmentación y aumenta la fotosensibilidad tras el uso de activos renovadores nocturnos.',
  },
  {
    question:
      '¿Por qué debe evitarse superponer Retinol y Adapaleno o múltiples exfoliantes ácidos fuertes en un mismo horario?',
    options: [
      'Aumenta la irritación acumulada y compromete la barrera lipídica cutánea',
      'Porque el retinol anula completamente la hidratación del ácido hialurónico',
      'Porque los retinoides solo funcionan en pieles con exceso severo de sebo',
    ],
    correctIndex: 0,
    explanation:
      'Duplicar retinoides o sumar exfoliantes intensos en el mismo paso acelera en exceso el recambio epidérmico y eleva el riesgo de dermatitis irritativa.',
  },
];

interface PersistedProgress {
  currentEraId: string;
  visitedEraIds: string[];
  testedTreatmentIds: string[];
  completedMissionEraIds: string[];
  quizResults: Record<string, EraQuizResult>;
  unlockedRewards: string[];
  discoveredIngredientIds: string[];
  testedMythIds: string[];
  appliedIngredientIds: string[];
  appliedRoutineKeys: string[];
  skinState: SkinState;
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
  return value.filter((item): item is string => typeof item === 'string');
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
    appliedIngredientIds: [],
    appliedRoutineKeys: [],
    skinState: { ...INITIAL_SKIN_STATE },
  };
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const validEra = HISTORICAL_ERAS.some((e) => e.id === parsed.currentEraId)
      ? (parsed.currentEraId as string)
      : defaults.currentEraId;
    const visitedRaw = filterStringArray(parsed.visitedEraIds);
    const visited = visitedRaw.length > 0 ? Array.from(new Set([validEra, ...visitedRaw])) : [validEra];
    const discovered = filterStringArray(parsed.discoveredIngredientIds);
    return {
      currentEraId: validEra,
      visitedEraIds: visited,
      testedTreatmentIds: filterStringArray(parsed.testedTreatmentIds),
      completedMissionEraIds: filterStringArray(parsed.completedMissionEraIds),
      quizResults: parsed.quizResults && typeof parsed.quizResults === 'object' ? parsed.quizResults : {},
      unlockedRewards: filterStringArray(parsed.unlockedRewards),
      discoveredIngredientIds: discovered.length > 0 ? discovered : defaults.discoveredIngredientIds,
      testedMythIds: filterStringArray(parsed.testedMythIds),
      appliedIngredientIds: filterStringArray(parsed.appliedIngredientIds),
      appliedRoutineKeys: filterStringArray(parsed.appliedRoutineKeys),
      skinState: isValidSkinState(parsed.skinState)
        ? { ...parsed.skinState }
        : { ...INITIAL_SKIN_STATE },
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
  const [score, setScore] = useState<number>(() => {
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
  });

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

  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId>('acidos');
  const [selectedIngredientId, setSelectedIngredientId] = useState<string | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string | null>(null);
  const [mentorSpeech, setMentorSpeech] = useState<string | null>(null);
  const [mentorExplainNonce, setMentorExplainNonce] = useState<number>(0);

  const [discoveredIngredientIds, setDiscoveredIngredientIds] = useState<string[]>(
    initialProgress.discoveredIngredientIds
  );
  const [testedMythIds, setTestedMythIds] = useState<string[]>(initialProgress.testedMythIds);
  const [appliedIngredientIds, setAppliedIngredientIds] = useState<string[]>(
    initialProgress.appliedIngredientIds
  );
  const [appliedRoutineKeys, setAppliedRoutineKeys] = useState<string[]>(
    initialProgress.appliedRoutineKeys
  );

  // Small Parchment Inspection Cards (<30% screen)
  const [inspectingIngredient, setInspectingIngredient] = useState<RoutineIngredient | null>(null);
  const [inspectingMyth, setInspectingMyth] = useState<ModernMyth | null>(null);

  // Settings & Modals
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showRoutineBuilder, setShowRoutineBuilder] = useState<boolean>(false);
  const [routineBuilderResetKey, setRoutineBuilderResetKey] = useState<number>(0);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>(() => {
    try {
      const savedBadges = localStorage.getItem('dermatime_badges');
      if (savedBadges) return JSON.parse(savedBadges);
    } catch {
      // ignore
    }
    return [];
  });
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [showBadges, setShowBadges] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [showGrimoire, setShowGrimoire] = useState<boolean>(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    eraId?: string;
    title: string;
    badgeId: string;
    badgeName: string;
    badgeIcon: string;
    questions: QuizQuestion[];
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

  // Persist temporal, collection & skin state progress cleanly without wiping prior scores/badges
  useEffect(() => {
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
        appliedIngredientIds,
        appliedRoutineKeys,
        skinState,
      };
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    currentEra.id,
    visitedEraIds,
    testedTreatmentIds,
    completedMissionEraIds,
    quizResults,
    unlockedRewards,
    discoveredIngredientIds,
    testedMythIds,
    appliedIngredientIds,
    appliedRoutineKeys,
    skinState,
  ]);

  const handleRestart = () => {
    setSkinState({ ...INITIAL_SKIN_STATE });
    setScore(100);
    setCurrentEraIndex(0);
    setCurrentEra(HISTORICAL_ERAS[0]);
    setVisitedEraIds([HISTORICAL_ERAS[0].id]);
    setTestedTreatmentIds([]);
    setCompletedMissionEraIds([]);
    setQuizResults({});
    setUnlockedRewards([]);
    setUnlockedBadges([]);
    setSelectedIngredientId(null);
    setSelectedTreatmentId(null);
    setDiscoveredIngredientIds(['acido_hialuronico']);
    setTestedMythIds([]);
    setAppliedIngredientIds([]);
    setAppliedRoutineKeys([]);
    setFlaskLiquidColor('#0EA5E9');
    setIsFlaskDanger(false);
    setIsFlaskSuccess(false);
    setInspectingIngredient(null);
    setInspectingMyth(null);
    setShowRoutineBuilder(false);
    setRoutineBuilderResetKey((k) => k + 1);
    setShowResults(false);
    try {
      localStorage.setItem('dermatime_score', '100');
      localStorage.removeItem('dermatime_badges');
      localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setMentorSpeech('¡Partida reiniciada! Bienvenido de nuevo al laboratorio.');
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
    if (!unlockedBadges.includes(badgeId)) {
      const updated = [...unlockedBadges, badgeId];
      setUnlockedBadges(updated);
      try {
        localStorage.setItem('dermatime_badges', JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  };

  const handleApplyDelta = (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    scoreGain: number = 0,
    liquidCol?: string,
    message?: string
  ) => {
    if (liquidCol) setFlaskLiquidColor(liquidCol);
    if (isHarmful) {
      setIsFlaskDanger(true);
      setTimeout(() => setIsFlaskDanger(false), 2400);
      soundFx.playWarning();
    } else {
      setIsFlaskSuccess(true);
      setTimeout(() => setIsFlaskSuccess(false), 2400);
      soundFx.playSuccess();
    }

    if (message) setMentorSpeech(message);

    setSkinState((prev) => {
      const clamp = (val: number) => Math.max(0, Math.min(100, val));
      return {
        hydration: clamp(prev.hydration + (delta.hydration || 0)),
        irritation: clamp(prev.irritation + (delta.irritation || 0)),
        blemishes: clamp(prev.blemishes + (delta.blemishes || 0)),
        hyperpigmentation: clamp(prev.hyperpigmentation + (delta.hyperpigmentation || 0)),
        oiliness: clamp(prev.oiliness + (delta.oiliness || 0)),
        barrierHealth: clamp(prev.barrierHealth + (delta.barrierHealth || 0)),
      };
    });

    const addedScore = Number.isFinite(scoreGain) ? scoreGain : 0;
    setScore((prev) => {
      const next = Math.max(0, prev + addedScore);
      try {
        localStorage.setItem('dermatime_score', next.toString());
      } catch {
        // ignore
      }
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
      `${prefix} (${tr.name}): ${tr.attributedUse} ${tr.explanation}${missionNote}`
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
      ing.liquidColor
    );
  };

  const handleApplyMyth = (myth: ModernMyth) => {
    const alreadyTested = testedMythIds.includes(myth.id);
    if (!alreadyTested) {
      setTestedMythIds((prev) => (prev.includes(myth.id) ? prev : [...prev, myth.id]));
    }
    handleApplyDelta(
      myth.deltaState,
      true,
      alreadyTested ? 0 : -20,
      '#EF4444',
      `⚠️ Mito detectado: ${myth.title}. ${myth.reactionDescription}`
    );
  };

  const handleUpdateBuilderFlaskState = useCallback(
    (liquidColor: string, isDanger: boolean, isSuccess: boolean) => {
      if (!showRoutineBuilder) return;
      setFlaskLiquidColor(liquidColor);
      setIsFlaskDanger(isDanger);
      setIsFlaskSuccess(isSuccess);
    },
    [showRoutineBuilder]
  );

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
    }

    if (!isHarmful && routineMeta && routineMeta.ingredientIds.length >= 2 && scoreGain >= 140) {
      unlockBadge('maestro_formulador');
    }

    const effectiveScore = alreadyApplied ? 0 : scoreGain;
    const timingLabel = routineMeta?.timing ?? 'AM';
    const repeatNote = alreadyApplied ? ' (Fórmula ya registrada en este horario · efecto aplicado)' : '';
    const feedback = isHarmful
      ? `⚠️ Rutina ${timingLabel} con incompatibilidad molecular.${repeatNote}`
      : `🧪 Rutina ${timingLabel} aplicada al rostro (${sortedIds.length} activos).${repeatNote}`;

    handleApplyDelta(delta, isHarmful, effectiveScore, liquidColor, feedback);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#160E08]">
      {isLoading && <LoadingScreen onLoaded={() => setIsLoading(false)} />}

      {/* 1. Direct 3D Alchemist Laboratory Viewport */}
      <Direct3DLab
        skinState={skinState}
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
        onSelectIngredientId={(id) => handleSharedIngredientSelect(id)}
        onSelectTreatmentId={(id) => {
          setSelectedTreatmentId(id);
          if (!id) return;
          const tr = currentEra.treatments.find((t) => t.id === id);
          if (tr) {
            setMentorSpeech(`🏺 ${tr.name}: ${tr.attributedUse} ${tr.explanation}`);
          }
        }}
        onApplyHistoricalTreatment={handleApplyHistoricalTreatment}
        onExplainIngredient={(ing) => handleSharedIngredientSelect(ing.id, true)}
        onInspectIngredient={(ing) => setInspectingIngredient(ing)}
        onInspectMyth={(myth) => setInspectingMyth(myth)}
        onApplyMythToHead={handleApplyMyth}
        onRotateEra={handleRotateEra}
        onPerspectiveChange={(p) => setActivePerspective(p)}
        onFamilyChange={(fam) => setSelectedFamily(fam)}
        className="absolute inset-0 z-0"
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
            setMentorSpeech('🧪 Modo Alquimia Moderna: explora las 7 familias químicas y formula rutinas seguras.');
          } else if (mode === 'mitos') {
            setActivePerspective('analisis');
            setMentorSpeech('🔬 Modo Mitos: analiza los frascos caseros sobre la mesa y comprueba su efecto real.');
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
            setMentorSpeech(`🏺 ${tr.name}: ${tr.attributedUse} ${tr.explanation}`);
          }
        }}
        onOpenTimeline={() => setShowTimeline(true)}
        onOpenEraQuiz={() => handleStartEraQuiz(currentEra)}
        onOpenRoutineBuilder={() => {
          soundFx.playClick();
          setShowRoutineBuilder(true);
        }}
        onTapMentor={() => {
          soundFx.playClick();
          if (activeMode === 'historia') {
            if (selectedTreatmentId) {
              const activeTr = currentEra.treatments.find((t) => t.id === selectedTreatmentId);
              if (activeTr) {
                setMentorSpeech(
                  `🧙‍♂️ ${activeTr.name}: Materiales: ${activeTr.materialsUsed.join(', ')}. ${activeTr.attributedUse} ${activeTr.explanation}`
                );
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

          if (selectedIngredientId) {
            const activeIng = DETAILED_INGREDIENTS.find((i) => i.id === selectedIngredientId);
            if (activeIng) {
              setMentorSpeech(
                `🧙‍♂️ ${activeIng.name}: ${activeIng.whatItDoes} Rol químico: ${activeIng.chemicalRole}`
              );
              return;
            }
          }
          setMentorSpeech('📜 Recuerda: protege siempre tu piel con fotoprotección y cuida tu barrera cutánea con ceramidas.');
        }}
        onOpenSettings={() => setShowSettings(true)}
        selectedFamily={selectedFamily}
        selectedIngredientId={selectedIngredientId}
        selectedTreatmentId={selectedTreatmentId}
        testedTreatmentIds={testedTreatmentIds}
        completedMissionEraIds={completedMissionEraIds}
        onFamilyChange={(fam) => setSelectedFamily(fam)}
      />

      {/* 2B. Persistent AM/PM Routine Builder Overlay (keeps independent AM/PM selections mounted) */}
      <div
        className={
          showRoutineBuilder
            ? 'fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#08101E]/52 backdrop-blur-[2px] animate-backdropIn'
            : 'hidden'
        }
        aria-hidden={!showRoutineBuilder}
        onClick={() => {
          soundFx.playClick();
          setShowRoutineBuilder(false);
        }}
      >
        <div
          role="dialog"
          aria-modal={showRoutineBuilder}
          aria-label="Constructor de Rutinas AM y PM"
          className="relative w-full max-w-4xl h-[86vh] max-h-[780px] flex flex-col overflow-hidden rounded-2xl border border-[#83D9D1]/35 bg-[#121D30] shadow-[0_30px_80px_rgba(4,9,20,0.82)] animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-gradient-to-r from-[#111B2E] via-[#17243A] to-[#1F374C] border-b border-[#83D9D1]/24 text-[#F2EADB]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1C2E49] border border-[#83D9D1]/35 flex items-center justify-center text-[#83D9D1] shrink-0">
                <FlaskConical className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-serif font-bold text-sm sm:text-base text-[#F7F0DF] truncate">
                  Mesa de Formulación · Rutinas AM y PM
                </h2>
                <p className="text-[11px] text-[#C6D5E6]/80 truncate">
                  Combina activos por horario respetando estabilidad química y barrera cutánea
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setShowRoutineBuilder(false);
              }}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C2E49] hover:bg-[#243B5C] border border-[#83D9D1]/30 text-xs font-semibold text-[#F2EADB] transition-colors min-h-[36px]"
              aria-label="Cerrar constructor de rutinas"
            >
              <span className="hidden sm:inline">Volver al laboratorio 3D</span>
              <X className="w-4 h-4" />
            </button>
          </header>

          <RoutineBuilderMode
            key={routineBuilderResetKey}
            onApplyRoutine={handleApplyRoutineBuilder}
            onUpdateFlaskState={handleUpdateBuilderFlaskState}
            onStartRoutineQuiz={handleStartRoutineQuiz}
            onOpenGrimoire={() => setShowGrimoire(true)}
            hasUnlockedBadge={unlockedBadges.includes('maestro_formulador')}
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
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#29475A]">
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
                      <ShieldCheck className="w-3.5 h-3.5" />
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
                    <div className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972] mb-2">
                      Perfil fisiológico en piel
                    </div>
                    <SkinImpactDiagram delta={inspectingIngredient.deltaBenefit} />
                  </div>
                )}

                {/* Flowing Editorial Sections */}
                <div className="divide-y divide-[#5E8299]/18">
                  <section className="pb-3.5">
                    <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972] mb-1">
                      Función cosmética
                    </h5>
                    <p className="text-[#213544] leading-relaxed">{inspectingIngredient.whatItDoes}</p>
                  </section>

                  <section className="py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972] mb-1">
                        Mecanismo químico
                      </h5>
                      <p className="text-[#183847] leading-relaxed">{inspectingIngredient.chemicalRole}</p>
                    </div>
                    <div className="sm:border-l sm:border-[#5E8299]/18 sm:pl-4">
                      <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972] mb-1">
                        Pieles recomendadas
                      </h5>
                      <p className="text-[#183847] font-medium leading-relaxed">
                        {inspectingIngredient.recommendedSkinTypes.join(' · ')}
                      </p>
                    </div>
                  </section>

                  <section className="py-3.5">
                    <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#8C2B29] mb-1">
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

      {inspectingMyth && (
        <ParchmentCardModal
          title={inspectingMyth.title}
          subtitle="Expediente de Análisis · Mito o Realidad"
          isOpen={!!inspectingMyth}
          surfaceVariant="dossier"
          headerIcon={<AlertTriangle className="w-5 h-5 text-[#D98583]" />}
          onClose={() => setInspectingMyth(null)}
          onAction={() => handleApplyMyth(inspectingMyth)}
          actionLabel="Probar en el Rostro"
          content={
            <div className="space-y-4 text-[13px] sm:text-sm text-[#162635]">
              <blockquote className="pb-4 border-b border-[#5E8299]/22 font-serif italic text-base text-[#17243A] leading-relaxed">
                &ldquo;{inspectingMyth.claim}&rdquo;
              </blockquote>

              {Object.keys(inspectingMyth.deltaState).length > 0 && (
                <div className="pb-4 border-b border-[#5E8299]/20">
                  <div className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#8C2B29] mb-2">
                    Efecto fisiológico simulado
                  </div>
                  <SkinImpactDiagram delta={inspectingMyth.deltaState} />
                </div>
              )}

              <div className="divide-y divide-[#5E8299]/18">
                <section className="pb-3.5">
                  <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#8C2B29] mb-1">
                    Reacción en la piel
                  </h5>
                  <p className="text-[#662222] leading-relaxed">{inspectingMyth.reactionDescription}</p>
                </section>

                <section className="py-3.5">
                  <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972] mb-1">
                    Explicación científica
                  </h5>
                  <p className="text-[#213544] leading-relaxed">{inspectingMyth.scientificExplanation}</p>
                </section>

                <section className="pt-3.5">
                  <h5 className="font-serif font-bold text-[11px] uppercase tracking-wider text-[#1E543E] mb-1">
                    Alternativa segura recomendada
                  </h5>
                  <p className="text-[#194231] leading-relaxed">
                    <strong>{inspectingMyth.safeReplacement.ingredient}</strong> — {inspectingMyth.safeReplacement.why}
                  </p>
                </section>
              </div>
            </div>
          }
        />
      )}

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
          testedMythIds={testedMythIds}
          onAddToFlask={(ing) => {
            setShowGrimoire(false);
            handleApplySingleIngredient(ing);
          }}
          flaskIngredientIds={[]}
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
          onComplete={(correctCount, badgeUnlocked) => {
            if (activeQuiz.eraId) {
              const targetEraId = activeQuiz.eraId;
              const totalQuestions = activeQuiz.questions.length;
              setQuizResults((prev) => {
                const existing = prev[targetEraId];
                return {
                  ...prev,
                  [targetEraId]: {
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
                setScore((s) => {
                  const next = s + 80;
                  try {
                    localStorage.setItem('dermatime_score', next.toString());
                  } catch {
                    // ignore
                  }
                  return next;
                });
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
          unlockedBadgeIds={unlockedBadges}
          onRestart={handleRestart}
          onClose={() => setShowResults(false)}
        />
      )}
    </div>
  );
}
