/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  GameMode,
  CameraPerspective,
  GraphicsQuality,
} from './Direct3DLab';
import {
  SkinState,
  HistoricalEra,
  HistoricalTreatment,
  RoutineIngredient,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
  DETAILED_INGREDIENTS,
  MODERN_MYTHS,
  calculateSkinHealthScore,
} from '../data/skincareData';
import { SkinEvolutionState } from '../utils/skinEvolution';
import { CampaignProgressSummary } from '../utils/campaignProgress';
import { soundFx } from '../utils/audio';
import { EraMedallion } from './ui/EraMedallion';
import {
  Clock,
  FlaskConical,
  User,
  Sparkles,
  Settings,
  HeartPulse,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Layers,
  Box,
  Smile,
  Compass,
  HelpCircle,
  CheckCircle2,
  ShieldCheck,
  Lock,
} from 'lucide-react';

interface DirectGameHudProps {
  skinState: SkinState;
  score: number;
  currentEra: HistoricalEra;
  activeMode: GameMode;
  activePerspective: CameraPerspective;
  graphicsQuality: GraphicsQuality;
  mentorBubbleText: string | null;
  mentorExplainNonce?: number;
  onModeChange: (mode: GameMode) => void;
  onPerspectiveChange: (p: CameraPerspective) => void;
  onSelectIngredientSlot: (ing: RoutineIngredient) => void;
  onSelectTreatmentSlot?: (tr: HistoricalTreatment) => void;
  onOpenTimeline?: () => void;
  onOpenEraQuiz?: () => void;
  onOpenRoutineBuilder?: () => void;
  onTapMentor: () => void;
  onOpenSettings: () => void;
  selectedFamily: ChemicalFamilyId;
  selectedIngredientId?: string | null;
  selectedTreatmentId?: string | null;
  testedTreatmentIds?: string[];
  completedMissionEraIds?: string[];
  testedMythIds?: string[];
  appliedMythReplacementIds?: string[];
  hasUnlockedMythsBadge?: boolean;
  onOpenMythsQuiz?: () => void;
  evolutionState?: SkinEvolutionState;
  onOpenEvolution?: () => void;
  campaignProgress?: CampaignProgressSummary;
  onOpenResults?: () => void;
  onFamilyChange: (fam: ChemicalFamilyId) => void;
}

const FAMILY_IDS: ChemicalFamilyId[] = [
  'acidos',
  'retinoides',
  'antioxidantes',
  'hidratantes',
  'barrera',
  'filtros',
  'antiacne',
];

export const DirectGameHud: React.FC<DirectGameHudProps> = ({
  skinState,
  score,
  currentEra,
  activeMode,
  activePerspective,
  mentorBubbleText,
  mentorExplainNonce = 0,
  onModeChange,
  onPerspectiveChange,
  onSelectIngredientSlot,
  onSelectTreatmentSlot,
  onOpenTimeline,
  onOpenEraQuiz,
  onOpenRoutineBuilder,
  onTapMentor,
  onOpenSettings,
  selectedFamily,
  selectedIngredientId = null,
  selectedTreatmentId = null,
  testedTreatmentIds = [],
  completedMissionEraIds = [],
  testedMythIds = [],
  appliedMythReplacementIds = [],
  hasUnlockedMythsBadge = false,
  onOpenMythsQuiz,
  evolutionState,
  onOpenEvolution,
  campaignProgress,
  onOpenResults,
  onFamilyChange,
}) => {
  const [showShelfSlots, setShowShelfSlots] = useState(false);
  const [showShelfMentorBubble, setShowShelfMentorBubble] = useState(false);
  const isShelfView = activePerspective === 'ingredientes';
  const isHistoryMode = activeMode === 'historia';
  const isMythsMode = activeMode === 'mitos';
  const canStartMythsQuiz = testedMythIds.length >= MODERN_MYTHS.length;
  const health = calculateSkinHealthScore(skinState);
  const familyIndex = FAMILY_IDS.indexOf(selectedFamily);

  useEffect(() => {
    if (mentorExplainNonce > 0) {
      setShowShelfMentorBubble(true);
    }
  }, [mentorExplainNonce]);

  const handleNextFamily = () => {
    soundFx.playClick();
    const nextIdx = (familyIndex + 1) % FAMILY_IDS.length;
    onFamilyChange(FAMILY_IDS[nextIdx]);
  };

  const handlePrevFamily = () => {
    soundFx.playClick();
    const prevIdx = (familyIndex - 1 + FAMILY_IDS.length) % FAMILY_IDS.length;
    onFamilyChange(FAMILY_IDS[prevIdx]);
  };

  const familyIngredients = DETAILED_INGREDIENTS.filter((i) => i.family === selectedFamily).slice(0, 6);
  const selectedIngMeta = selectedIngredientId
    ? DETAILED_INGREDIENTS.find((i) => i.id === selectedIngredientId) ?? null
    : null;
  const famMeta = CHEMICAL_FAMILIES[selectedFamily];

  const selectedTrMeta = selectedTreatmentId
    ? currentEra.treatments.find((t) => t.id === selectedTreatmentId) ?? null
    : null;
  const testedCountForEra = currentEra.treatments.filter((t) =>
    testedTreatmentIds.includes(t.id)
  ).length;
  const isCurrentMissionDone = completedMissionEraIds.includes(currentEra.id);

  return (
    <>
      {/* 1. TOP COMPACT BAR (<15% screen coverage) */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none p-1.5 sm:p-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Left: Clickable Era Seal -> Opens Astrolabio Temporal */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenTimeline?.();
            }}
            className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#D4AC62]/55 hover:border-[#83D9D1]/80 text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all whitespace-nowrap shrink-0 min-h-[38px]"
            title="Abrir Astrolabio Temporal (5 Épocas)"
          >
            <EraMedallion eraId={currentEra.id} size={20} visited active className="shrink-0" />
            <span className="font-serif font-bold text-xs text-[#F2EADB] max-w-[80px] xs:max-w-none truncate">
              {currentEra.name}
            </span>
            <Compass className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
          </button>

          {/* Center: Interactive Skin Health & Evolution Gauge */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenEvolution?.();
            }}
            className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#83D9D1]/40 hover:border-[#83D9D1]/85 text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all whitespace-nowrap shrink-0 min-h-[38px]"
            title="Ver evolución cutánea y exposición acumulada"
            aria-label="Ver evolución cutánea"
          >
            <HeartPulse
              className={`w-3.5 h-3.5 shrink-0 ${
                health >= 70 ? 'text-[#6BBF9B]' : health >= 40 ? 'text-[#EBD08F]' : 'text-[#D98583]'
              }`}
            />
            <div className="text-xs font-semibold flex items-center gap-1">
              <span>
                <span className="hidden xs:inline text-[#C8D4E3]">Piel </span>
                <span
                  className={`font-mono tabular-nums ${
                    health >= 70 ? 'text-[#6BBF9B]' : health >= 40 ? 'text-[#EBD08F]' : 'text-[#D98583]'
                  }`}
                >
                  {health}%
                </span>
              </span>
              {evolutionState && evolutionState.uvShieldStrength >= 40 && (
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#83D9D1] shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
          </button>

          {/* Right: Campaign Progress, Score & Menu */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            {campaignProgress && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  if (campaignProgress.isCampaignCompleted && onOpenResults) {
                    onOpenResults();
                  } else {
                    onOpenTimeline?.();
                  }
                }}
                className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl dt-hud-glass border text-xs font-semibold shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all whitespace-nowrap min-h-[38px] ${
                  campaignProgress.isCampaignCompleted
                    ? 'border-[#6BBF9B]/75 text-[#6BBF9B] hover:border-[#83D9D1]'
                    : 'border-[#D4AC62]/45 text-[#F2EADB] hover:border-[#83D9D1]/75'
                }`}
                title={campaignProgress.nextPendingObjective}
                aria-label="Ver progreso de campaña"
              >
                <Compass className="w-3.5 h-3.5 text-[#D4AC62]" />
                <span className="font-mono tabular-nums">
                  {campaignProgress.isCampaignCompleted ? '100% ★' : `${campaignProgress.percent}%`}
                </span>
              </button>
            )}

            <div className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#B9ACDF]/45 text-[#F2EADB] text-xs font-semibold shadow-[0_8px_22px_rgba(6,12,24,0.48)] whitespace-nowrap min-h-[38px]">
              <Sparkles className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
              <span className="font-mono tabular-nums">{score} <span className="hidden xs:inline">pts</span></span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenSettings();
              }}
              className="p-2 rounded-xl dt-hud-glass border border-[#D4AC62]/55 hover:border-[#83D9D1]/80 text-[#EBD08F] hover:text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all min-h-[38px] min-w-[38px] flex items-center justify-center shrink-0"
              title="Menú y Ajustes"
              aria-label="Abrir menú del laboratorio"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 1.5. PERSPECTIVE NAV BAR */}
      <nav
        aria-label="Cámaras del laboratorio"
        className="fixed top-12 sm:top-13 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1 p-1 rounded-xl dt-hud-glass border border-[#83D9D1]/35 shadow-[0_12px_28px_rgba(6,12,24,0.55)] max-w-[96vw] overflow-x-auto scrollbar-none"
      >
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('panoramica');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'panoramica'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Vista Panorámica del Laboratorio"
        >
          <Box className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Panorámica</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('ingredientes');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'ingredientes'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Vista de Estantes e Ingredientes"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Estantes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('experimentacion');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'experimentacion'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Estación de Experimentación"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Caldero</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('analisis');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'analisis'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Análisis del Espíritu de la Piel"
        >
          <Smile className="w-3.5 h-3.5" />
          <span>Rostro</span>
        </button>
      </nav>

      {/* 2. MENTOR SPEECH NOTE (Translucent Astral & Skin Spirit Wisdom Note) */}
      {isShelfView && !showShelfMentorBubble ? (
        <div className="fixed bottom-20 left-2 sm:left-3 z-30 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setShowShelfMentorBubble(true);
              onTapMentor();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl dt-hud-glass border border-[#B9ACDF]/55 hover:border-[#83D9D1] text-[#F2EADB] text-xs font-serif font-bold shadow-[0_8px_22px_rgba(6,12,24,0.55)] transition-all min-h-[36px]"
            title="Consejo del Maestro Alquimio"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#83D9D1]" />
            <span>Alquimio</span>
          </button>
        </div>
      ) : (
        <div
          className={`fixed ${
            isShelfView
              ? 'bottom-20 left-2 sm:left-3 max-w-[260px]'
              : 'bottom-22 sm:bottom-28 left-2 sm:left-4 max-w-[calc(100vw-5.2rem)] sm:max-w-xs'
          } z-30 pointer-events-auto animate-fadeIn`}
        >
          <div
            onClick={() => {
              soundFx.playClick();
              onTapMentor();
            }}
            className="relative dt-hud-glass border border-[#B9ACDF]/48 ring-1 ring-inset ring-[#83D9D1]/20 rounded-xl p-2.5 sm:p-3 shadow-[0_14px_32px_rgba(5,10,22,0.58)] cursor-pointer hover:border-[#83D9D1]/75 transition-all"
          >
            <div className="flex items-center justify-between gap-2 mb-1 text-[11px] font-serif font-bold text-[#EBD08F]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
                <span className="truncate">Maestro Alquimio</span>
                <span className="hidden xs:inline text-[10px] font-sans font-normal text-[#B9ACDF]/90 truncate">· Toca para consejo</span>
              </div>
              {isShelfView && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFx.playClick();
                    setShowShelfMentorBubble(false);
                  }}
                  className="text-[#C8D4E3] hover:text-[#F2EADB] font-bold px-1"
                  title="Minimizar"
                  aria-label="Minimizar nota"
                >
                  ✕
                </button>
              )}
            </div>
            <p className="text-xs text-[#E8EEF5] leading-snug">
              {mentorBubbleText ||
                (isHistoryMode
                  ? `Época actual: ${currentEra.name}. Toca el astrolabio o los recipientes del estante para comparar práctica histórica y evidencia actual.`
                  : isShelfView
                    ? 'Toca cualquier frasco del estante para seleccionarlo o mantén pulsado para abrir su ficha.'
                    : 'Explora los estantes, experimenta en el caldero o examina al Espíritu de la Piel.')}
            </p>
          </div>
        </div>
      )}

      {/* 3. CORNER MODE SWITCHER ICONS */}
      <div className="fixed right-2 sm:right-3 bottom-22 sm:bottom-28 z-30 pointer-events-auto flex flex-col gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('historia');
          }}
          className={`p-2.5 sm:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[42px] min-h-[42px] ${
            activeMode === 'historia'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Modo Historia (5 Épocas y prácticas históricas)"
          aria-label="Modo Historia"
        >
          <Clock className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('alquimia');
          }}
          className={`p-2.5 sm:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[42px] min-h-[42px] ${
            activeMode === 'alquimia'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Modo Alquimia (7 Familias químicas)"
          aria-label="Modo Alquimia"
        >
          <FlaskConical className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('mitos');
          }}
          className={`p-2.5 sm:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[42px] min-h-[42px] ${
            activeMode === 'mitos'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Modo Mitos (Analizar mitos sobre la mesa)"
          aria-label="Modo Mitos"
        >
          <User className="w-5 h-5" />
        </button>
      </div>

      {/* 4. BOTTOM HOTBAR */}
      <footer className="fixed bottom-2 left-0 right-0 z-30 pointer-events-none px-3">
        <div className={`${isShelfView && !showShelfSlots ? 'max-w-md' : 'max-w-lg'} mx-auto pointer-events-auto`}>
          {isHistoryMode ? (
            <>
              <div
                className={`flex items-center justify-between gap-2 dt-hud-glass border border-[#D4AC62]/50 px-3 py-1.5 shadow-[0_12px_28px_rgba(5,10,22,0.58)] ${
                  !isShelfView || showShelfSlots ? 'rounded-t-xl border-b-0' : 'rounded-xl'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 text-xs font-serif font-bold text-[#F2EADB]">
                  <EraMedallion eraId={currentEra.id} size={20} visited active className="shrink-0" />
                  <span className="truncate">{currentEra.name}</span>
                  <span
                    className={`shrink-0 font-mono tabular-nums text-[11px] font-semibold ${
                      isCurrentMissionDone ? 'text-[#6BBF9B]' : 'text-[#83D9D1]'
                    }`}
                  >
                    {isCurrentMissionDone
                      ? '✓ Misión'
                      : `${testedCountForEra}/${currentEra.treatments.length}`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenTimeline && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onOpenTimeline();
                      }}
                      className="dt-btn-primary px-2.5 py-1 rounded-lg text-[11px] font-serif font-bold flex items-center gap-1"
                      title="Abrir Astrolabio Temporal de 5 Épocas"
                    >
                      <Compass className="w-3 h-3" />
                      <span>Épocas</span>
                    </button>
                  )}
                  {onOpenEraQuiz && (() => {
                    const currentEraProg = campaignProgress?.eras.find((e) => e.eraId === currentEra.id);
                    const eraQuizDone = Boolean(currentEraProg?.quizPassed);
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          onOpenEraQuiz();
                        }}
                        className="dt-btn-secondary-dark px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                        title={eraQuizDone ? `Quiz aprobado (${currentEra.badgeName})` : `Mini Quiz de ${currentEra.name}`}
                      >
                        <HelpCircle className={`w-3 h-3 ${eraQuizDone ? 'text-[#6BBF9B]' : 'text-[#83D9D1]'}`} />
                        <span>{eraQuizDone ? 'Quiz ✓' : 'Quiz'}</span>
                      </button>
                    );
                  })()}
                  {isShelfView && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setShowShelfSlots((prev) => !prev);
                      }}
                      className="pl-1.5 border-l border-[#83D9D1]/30 flex items-center gap-0.5 text-[11px] font-serif font-bold text-[#83D9D1] hover:text-[#F2EADB]"
                      title={showShelfSlots ? 'Ocultar prácticas' : 'Mostrar prácticas'}
                    >
                      <span>{showShelfSlots ? 'Ocultar' : 'Prácticas'}</span>
                      {showShelfSlots ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              {isShelfView && !showShelfSlots && (
                <p className="mt-1 text-center text-[11px] font-medium text-[#E8EEF5]/95 drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
                  {selectedTrMeta
                    ? `Práctica: ${selectedTrMeta.name} · Simula o consulta su ficha`
                    : `Toca un recipiente de ${currentEra.name} en el estante o abre Épocas`}
                </p>
              )}

              {(!isShelfView || showShelfSlots) && (
                <div className="bg-[#0F1B2E]/92 backdrop-blur-md border border-[#D4AC62]/50 rounded-b-xl p-2 shadow-2xl grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {currentEra.treatments.map((tr) => {
                    const isSelectedTr = tr.id === selectedTreatmentId;
                    const isTestedTr = testedTreatmentIds.includes(tr.id);
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          soundFx.playGlassChime();
                          onSelectTreatmentSlot?.(tr);
                        }}
                        className={`relative rounded-lg border p-1.5 flex flex-col items-center justify-center gap-1 transition-all text-center min-h-[52px] sm:min-h-[60px] ${
                          isSelectedTr
                            ? 'bg-gradient-to-b from-[#29475A] to-[#1A3147] border-[#D4AC62] ring-1 ring-[#83D9D1]/60 shadow-md'
                            : isTestedTr
                              ? 'bg-[#17363A]/85 border-[#6BBF9B]/55 hover:bg-[#1E4448]'
                              : 'bg-[#17263E]/90 border-[#B9ACDF]/30 hover:border-[#83D9D1]/70'
                        }`}
                        title={`${tr.name} — ${tr.materialsUsed.join(', ')}`}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="w-3 h-3 rounded-full border border-white/50 shadow-xs shrink-0"
                            style={{ backgroundColor: tr.liquidColor }}
                          />
                          {isTestedTr && <CheckCircle2 className="w-3 h-3 text-[#6BBF9B] shrink-0" />}
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-serif font-bold text-[#F2EADB] leading-tight line-clamp-2 break-words w-full">
                          {tr.name.split('(')[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : isMythsMode ? (
            <>
              <div className="flex items-center justify-between gap-2 dt-hud-glass border border-[#D4AC62]/50 px-2.5 sm:px-3 py-1.5 rounded-xl shadow-[0_12px_28px_rgba(5,10,22,0.58)]">
                <div className="flex items-center gap-2 min-w-0 text-xs font-serif font-bold text-[#F2EADB]">
                  <ShieldCheck className="w-4 h-4 text-[#83D9D1] shrink-0" />
                  <span className="font-mono tabular-nums text-[11px] text-[#83D9D1] whitespace-nowrap">
                    Mitos {testedMythIds.length}/{MODERN_MYTHS.length}
                  </span>
                  <span aria-hidden="true" className="text-[#83D9D1]/40">·</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#6BBF9B] whitespace-nowrap truncate">
                    Alternativas {appliedMythReplacementIds.length}/{MODERN_MYTHS.length}
                  </span>
                </div>

                {onOpenMythsQuiz && (
                  <button
                    type="button"
                    disabled={!canStartMythsQuiz}
                    onClick={() => {
                      if (!canStartMythsQuiz) return;
                      soundFx.playClick();
                      onOpenMythsQuiz();
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-serif font-bold flex items-center gap-1 shrink-0 transition-all min-h-[32px] ${
                      canStartMythsQuiz
                        ? 'dt-btn-primary'
                        : 'dt-btn-secondary-dark opacity-60 cursor-not-allowed'
                    }`}
                    title={
                      canStartMythsQuiz
                        ? 'Realizar Mini Quiz de Mitos'
                        : `Prueba los ${MODERN_MYTHS.length} mitos en el laboratorio 3D para desbloquear (${testedMythIds.length}/${MODERN_MYTHS.length})`
                    }
                  >
                    {canStartMythsQuiz ? (
                      <HelpCircle className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3 text-[#D4AC62]" />
                    )}
                    <span>{hasUnlockedMythsBadge ? 'Quiz Mitos ✓' : 'Mini Quiz'}</span>
                  </button>
                )}
              </div>
              <p className="mt-1 text-center text-[11px] font-medium text-[#E8EEF5]/95 drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
                {canStartMythsQuiz
                  ? '¡6/6 mitos probados! Aplica sus alternativas seguras o realiza el Mini Quiz.'
                  : 'Toca un objeto de mito sobre la mesa 3D para probar su efecto y aplicar su alternativa segura'}
              </p>
            </>
          ) : (
            <>
              <div
                className={`flex items-center justify-between dt-hud-glass border border-[#D4AC62]/50 px-2.5 sm:px-3 py-1.5 shadow-[0_12px_28px_rgba(5,10,22,0.58)] ${
                  !isShelfView || showShelfSlots ? 'rounded-t-xl border-b-0' : 'rounded-xl'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-between">
                  <button
                    type="button"
                    onClick={handlePrevFamily}
                    className="text-[#83D9D1] hover:text-[#F2EADB] p-1 shrink-0"
                    title="Familia anterior en estante"
                    aria-label="Familia anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-serif font-bold text-[#F2EADB] min-w-0">
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: famMeta.colorHex }}
                    />
                    <span className="shrink-0">{famMeta.icon}</span>
                    <span className="truncate">{famMeta.name}</span>
                    {selectedIngMeta && selectedIngMeta.family === selectedFamily && (
                      <span className="hidden sm:inline-flex items-center gap-1 ml-1 text-[11px] font-sans font-medium text-[#83D9D1] truncate max-w-[130px]">
                        · {selectedIngMeta.name.split('(')[0].trim()}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextFamily}
                    className="text-[#83D9D1] hover:text-[#F2EADB] p-1 shrink-0"
                    title="Siguiente familia en estante"
                    aria-label="Siguiente familia"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {activeMode === 'alquimia' && onOpenRoutineBuilder && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onOpenRoutineBuilder();
                    }}
                    className="ml-1.5 sm:ml-2 dt-btn-primary px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-serif font-bold flex items-center gap-1 shrink-0 min-h-[32px]"
                    title="Abrir Constructor de Rutinas AM y PM"
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span className="hidden xs:inline">Rutinas AM/PM</span>
                    <span className="xs:hidden">Rutinas</span>
                  </button>
                )}

                {isShelfView && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setShowShelfSlots((prev) => !prev);
                    }}
                    className="ml-2 pl-2 border-l border-[#83D9D1]/30 flex items-center gap-1 text-[11px] font-serif font-bold text-[#83D9D1] hover:text-[#F2EADB] shrink-0"
                    title={showShelfSlots ? 'Ocultar accesos rápidos' : 'Mostrar accesos rápidos'}
                  >
                    <span>{showShelfSlots ? 'Ocultar' : 'Ranuras'}</span>
                    {showShelfSlots ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {isShelfView && !showShelfSlots && (
                <p className="mt-1 text-center text-[11px] font-medium text-[#E8EEF5]/95 drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
                  {selectedIngMeta
                    ? `Seleccionado: ${selectedIngMeta.name} · Toca otro frasco o abre Ranuras`
                    : 'Toca un frasco del estante · Mantén pulsado para ficha completa'}
                </p>
              )}

              {(!isShelfView || showShelfSlots) && (
                <div className="bg-[#0F1B2E]/92 backdrop-blur-md border border-[#D4AC62]/50 rounded-b-xl p-2 shadow-2xl grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const ing = familyIngredients[idx];
                    const isSelectedSlot = !!ing && ing.id === selectedIngredientId;

                    return (
                      <button
                        type="button"
                        key={idx}
                        disabled={!ing}
                        onClick={() => {
                          if (ing) {
                            soundFx.playGlassChime();
                            onSelectIngredientSlot(ing);
                          }
                        }}
                        className={`relative rounded-lg border flex flex-col items-center justify-center p-1.5 transition-all min-h-[48px] sm:min-h-[58px] ${
                          isSelectedSlot
                            ? 'bg-gradient-to-b from-[#29475A] to-[#1A3147] border-[#D4AC62] ring-1 ring-[#83D9D1]/65 shadow-md'
                            : ing
                              ? 'bg-[#17263E]/90 border-[#B9ACDF]/32 hover:border-[#83D9D1]/70'
                              : 'bg-[#0C1525]/55 border-[#29475A]/35 opacity-45 cursor-default'
                        }`}
                        title={ing ? `${ing.name} - ${ing.whatItDoes}` : 'Ranura vacía'}
                      >
                        {ing ? (
                          <>
                            <div
                              className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full shadow-xs mb-1 border border-white/50 shrink-0"
                              style={{ backgroundColor: ing.liquidColor }}
                            />
                            <span className="text-[10px] sm:text-[11px] font-serif font-bold text-[#F2EADB] text-center leading-tight line-clamp-1 truncate w-full">
                              {ing.name.split(' ')[0]}
                            </span>
                          </>
                        ) : (
                          <span className="text-[10px] text-[#7890A8] font-mono tabular-nums">
                            {idx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </footer>
    </>
  );
};
