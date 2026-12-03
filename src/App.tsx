/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Direct3DLab, GameMode, CameraPerspective, GraphicsQuality } from './components/Direct3DLab';
import { DirectGameHud } from './components/DirectGameHud';
import { ParchmentCardModal } from './components/ParchmentCardModal';
import { TimeVortexTransition } from './components/TimeVortexTransition';
import { LoadingScreen } from './components/LoadingScreen';
import { GrimoireCollectionModal } from './components/GrimoireCollectionModal';
import { MiniQuizModal } from './components/MiniQuizModal';
import { TutorialModal } from './components/TutorialModal';
import { BadgesModal, ALL_BADGES } from './components/BadgesModal';
import { FinalResultsModal } from './components/FinalResultsModal';
import {
  SkinState,
  calculateSkinHealthScore,
  HistoricalEra,
  HISTORICAL_ERAS,
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  ModernMyth,
  MODERN_MYTHS,
  ChemicalFamilyId,
  QuizQuestion,
} from './data/skincareData';
import { soundFx } from './utils/audio';
import { Clock, HelpCircle, FlaskConical, Sparkles, X, Award } from 'lucide-react';

const INITIAL_SKIN_STATE: SkinState = {
  hydration: 65,
  irritation: 15,
  blemishes: 20,
  hyperpigmentation: 15,
  oiliness: 35,
  barrierHealth: 70,
};

export default function App() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeMode, setActiveMode] = useState<GameMode>('alquimia');
  const [activePerspective, setActivePerspective] = useState<CameraPerspective>('panoramica');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('alta');

  const [skinState, setSkinState] = useState<SkinState>(INITIAL_SKIN_STATE);
  const [score, setScore] = useState<number>(100);

  const [currentEraIndex, setCurrentEraIndex] = useState<number>(0);
  const [currentEra, setCurrentEra] = useState<HistoricalEra>(HISTORICAL_ERAS[0]);
  const [transitioningEra, setTransitioningEra] = useState<HistoricalEra | null>(null);

  const [flaskLiquidColor, setFlaskLiquidColor] = useState<string>('#0EA5E9');
  const [isFlaskDanger, setIsFlaskDanger] = useState<boolean>(false);
  const [isFlaskSuccess, setIsFlaskSuccess] = useState<boolean>(false);

  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId>('acidos');
  const [mentorSpeech, setMentorSpeech] = useState<string | null>(null);

  const [discoveredIngredientIds, setDiscoveredIngredientIds] = useState<string[]>(['acido_hialuronico']);
  const [testedMythIds, setTestedMythIds] = useState<string[]>([]);

  // Small Parchment Inspection Cards (<30% screen)
  const [inspectingIngredient, setInspectingIngredient] = useState<RoutineIngredient | null>(null);
  const [inspectingMyth, setInspectingMyth] = useState<ModernMyth | null>(null);

  // Settings & Modals
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [showBadges, setShowBadges] = useState<boolean>(false);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [showGrimoire, setShowGrimoire] = useState<boolean>(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    title: string;
    badgeId: string;
    badgeName: string;
    badgeIcon: string;
    questions: QuizQuestion[];
  } | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedBadges = localStorage.getItem('dermatime_badges');
      if (savedBadges) setUnlockedBadges(JSON.parse(savedBadges));
      const savedScore = localStorage.getItem('dermatime_score');
      if (savedScore) setScore(parseInt(savedScore, 10));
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

  const handleRestart = () => {
    setSkinState(INITIAL_SKIN_STATE);
    setScore(100);
    setCurrentEraIndex(0);
    setCurrentEra(HISTORICAL_ERAS[0]);
    setDiscoveredIngredientIds(['acido_hialuronico']);
    setTestedMythIds([]);
    setShowResults(false);
    setMentorSpeech('¡Partida reiniciada! Bienvenido de nuevo al laboratorio.');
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

    const addedScore = isHarmful ? Math.min(-10, scoreGain) : Math.max(20, scoreGain || 35);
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

  // Rotate Era via Astrolabe in 3D
  const handleRotateEra = () => {
    const nextIdx = (currentEraIndex + 1) % HISTORICAL_ERAS.length;
    setCurrentEraIndex(nextIdx);
    const nextEra = HISTORICAL_ERAS[nextIdx];
    setTransitioningEra(nextEra);
    setCurrentEra(nextEra);
    setMentorSpeech(`📜 Has viajado a ${nextEra.name}. ${nextEra.environmentChallenge}`);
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
        onSelectIngredient={(ing) => {
          setFlaskLiquidColor(ing.liquidColor);
          handleApplyDelta(ing.deltaBenefit, false, 40, ing.liquidColor, `⚗️ Aplicaste ${ing.name}: ${ing.whatItDoes}`);
        }}
        onInspectIngredient={(ing) => setInspectingIngredient(ing)}
        onInspectMyth={(myth) => setInspectingMyth(myth)}
        onApplyMythToHead={(myth) => {
          setTestedMythIds((prev) => [...prev, myth.id]);
          handleApplyDelta(myth.deltaState, true, -20, '#EF4444', `⚠️ Mito detectado: ${myth.title}. ${myth.reactionDescription}`);
        }}
        onRotateEra={handleRotateEra}
        onPerspectiveChange={(p) => setActivePerspective(p)}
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
        onModeChange={(mode) => {
          setActiveMode(mode);
          if (mode === 'historia') setActivePerspective('panoramica');
          else if (mode === 'alquimia') setActivePerspective('experimentacion');
          else if (mode === 'mitos') setActivePerspective('analisis');
        }}
        onPerspectiveChange={(p) => setActivePerspective(p)}
        onSelectIngredientSlot={(ing) => {
          setFlaskLiquidColor(ing.liquidColor);
          handleApplyDelta(ing.deltaBenefit, false, 35, ing.liquidColor, `⚗️ Matraz actualizado con ${ing.name}.`);
        }}
        onTapMentor={() => {
          soundFx.playClick();
          setMentorSpeech('📜 Recuerda: protege siempre tu piel con fotoprotección y cuida tu barrera cutánea con ceramidas.');
        }}
        onOpenSettings={() => setShowSettings(true)}
        selectedFamily={selectedFamily}
        onFamilyChange={(fam) => setSelectedFamily(fam)}
      />

      {/* 3. Small Parchment Inspection Cards (<30% screen) */}
      {inspectingIngredient && (
        <ParchmentCardModal
          title={inspectingIngredient.name}
          subtitle={`Familia: ${inspectingIngredient.family}`}
          isOpen={!!inspectingIngredient}
          onClose={() => setInspectingIngredient(null)}
          onAction={() => {
            setFlaskLiquidColor(inspectingIngredient.liquidColor);
            handleApplyDelta(inspectingIngredient.deltaBenefit, false, 40, inspectingIngredient.liquidColor);
          }}
          actionLabel="Aplicar al Rostro"
          content={
            <div className="space-y-2">
              <p><strong>Para qué sirve:</strong> {inspectingIngredient.whatItDoes}</p>
              <p><strong>Rol químico:</strong> {inspectingIngredient.chemicalRole}</p>
              <p className="text-rose-800"><strong>Evitar mezclar con:</strong> {inspectingIngredient.incompatibleWith}</p>
              <p className="italic text-amber-900">Dato curioso: &ldquo;{inspectingIngredient.curiousFact}&rdquo;</p>
            </div>
          }
        />
      )}

      {inspectingMyth && (
        <ParchmentCardModal
          title={inspectingMyth.title}
          subtitle="Veredicto: Mito o Realidad"
          isOpen={!!inspectingMyth}
          onClose={() => setInspectingMyth(null)}
          onAction={() => {
            handleApplyDelta(inspectingMyth.deltaState, true, -20, '#EF4444');
          }}
          actionLabel="Probar en el Rostro"
          content={
            <div className="space-y-2">
              <p className="italic font-serif">&ldquo;{inspectingMyth.claim}&rdquo;</p>
              <p className="text-rose-800"><strong>Efecto en la piel:</strong> {inspectingMyth.reactionDescription}</p>
              <p><strong>Explicación:</strong> {inspectingMyth.scientificExplanation}</p>
              <div className="p-2 bg-amber-100 rounded border border-amber-300">
                <strong>Reemplazo seguro:</strong> {inspectingMyth.safeReplacement.ingredient} — {inspectingMyth.safeReplacement.why}
              </div>
            </div>
          }
        />
      )}

      {/* Settings / Menu Drawer Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs animate-fadeIn">
          <div className="bg-[#FFFDF6] border-4 border-amber-500 rounded-3xl p-6 max-w-sm w-full text-slate-900 shadow-2xl relative">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 text-amber-900 hover:text-rose-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-serif font-black text-lg text-amber-950 mb-4">Ajustes y Menú</h3>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setShowSettings(false);
                  setShowGrimoire(true);
                }}
                className="w-full py-2 px-3 bg-amber-100 hover:bg-amber-200 rounded-xl text-xs font-bold text-amber-950 text-left flex items-center gap-2"
              >
                <span>📖</span> Abrir Grimorio de Tarjetas
              </button>
              <button
                onClick={() => {
                  setShowSettings(false);
                  setShowBadges(true);
                }}
                className="w-full py-2 px-3 bg-amber-100 hover:bg-amber-200 rounded-xl text-xs font-bold text-amber-950 text-left flex items-center gap-2"
              >
                <Award className="w-4 h-4 text-amber-700" /> Ver Insignias
              </button>
              <button
                onClick={() => {
                  setShowSettings(false);
                  setShowResults(true);
                }}
                className="w-full py-2 px-3 bg-emerald-100 hover:bg-emerald-200 rounded-xl text-xs font-bold text-emerald-950 text-left flex items-center gap-2"
              >
                <span>🏆</span> Ver Resultados Finales
              </button>
              <button
                onClick={() => {
                  setShowSettings(false);
                  setShowTutorial(true);
                }}
                className="w-full py-2 px-3 bg-sky-100 hover:bg-sky-200 rounded-xl text-xs font-bold text-sky-950 text-left flex items-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-sky-700" /> Tutorial
              </button>
              <button
                onClick={() => {
                  setShowSettings(false);
                  handleRestart();
                }}
                className="w-full py-2 px-3 bg-rose-100 hover:bg-rose-200 rounded-xl text-xs font-bold text-rose-950 text-left flex items-center gap-2"
              >
                <span>🔄</span> Reiniciar Partida
              </button>
            </div>
          </div>
        </div>
      )}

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
            setFlaskLiquidColor(ing.liquidColor);
            setShowGrimoire(false);
            handleApplyDelta(ing.deltaBenefit, false, 40, ing.liquidColor);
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
          onComplete={(_correctCount, badgeUnlocked) => {
            if (badgeUnlocked) {
              unlockBadge(activeQuiz.badgeId);
              setScore((s) => s + 80);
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
