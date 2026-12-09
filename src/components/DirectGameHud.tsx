/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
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
  evaluateRoutineCompatibility,
} from '../data/skincareData';
import { RoutineBuilderDraft } from './RoutineBuilderMode';
import { SkinEvolutionState } from '../utils/skinEvolution';
import { CampaignProgressSummary } from '../utils/campaignProgress';
import { soundFx } from '../utils/audio';
import { EraMedallion } from './ui/EraMedallion';
import {
  Clock,
  FlaskConical,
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
  Sun,
  Moon,
  Plus,
  Trash2,
  AlertTriangle,
  X,
  Smartphone,
  ShieldAlert,
} from 'lucide-react';

function getShortIngredientLabel(ing: RoutineIngredient): string {
  switch (ing.id) {
    case 'acido_glicolico':
      return 'Glicólico';
    case 'acido_salicilico':
      return 'Salicílico';
    case 'acido_lactico':
      return 'Láctico';
    case 'acido_azelaico':
      return 'Azelaico';
    case 'acido_hialuronico':
      return 'Hialurónico';
    case 'acido_ferulico':
      return 'Ferúlico';
    case 'vitamina_c':
      return 'Vitamina C';
    case 'vitamina_e':
      return 'Vitamina E';
    case 'filtro_uv_amplio':
      return 'SPF 50+';
    case 'filtro_mineral_zinc':
      return 'Zinc SPF';
    case 'peroxido_benzoilo':
      return 'Peróxido';
    case 'azufre_coloidal':
      return 'Azufre';
    case 'ceramidas_complejo':
      return 'Ceramidas';
    case 'niacinamida_5':
      return 'Niacinamida';
    case 'pantenol_b5':
      return 'Pantenol';
    case 'glicerina_pura':
      return 'Glicerina';
    case 'urea_purificada':
      return 'Urea 5%';
    default:
      return ing.name.split('(')[0].trim();
  }
}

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
  routineDraft?: RoutineBuilderDraft;
  onSwitchCauldronTiming?: (timing: 'AM' | 'PM') => void;
  onAddIngredientToCauldron?: (ing: RoutineIngredient) => void;
  onRemoveIngredientFromCauldron?: (ingId: string) => void;
  onClearCauldron?: () => void;
  onMixCauldron?: () => void;
  lastMixSummary?: { text: string; isHarmful: boolean; isCaution: boolean } | null;
  onTapMentor: () => void;
  onOpenSettings: () => void;
  selectedFamily: ChemicalFamilyId;
  selectedIngredientId?: string | null;
  selectedTreatmentId?: string | null;
  testedTreatmentIds?: string[];
  completedMissionEraIds?: string[];
  testedMythIds?: string[];
  investigatedMythIds?: string[];
  appliedMythReplacementIds?: string[];
  hasUnlockedMythsBadge?: boolean;
  onOpenMythsQuiz?: () => void;
  onOpenTrendDetector?: (tab?: 'feed' | 'consejos') => void;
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
  routineDraft,
  onSwitchCauldronTiming,
  onAddIngredientToCauldron,
  onRemoveIngredientFromCauldron,
  onClearCauldron,
  onMixCauldron,
  lastMixSummary = null,
  onTapMentor,
  onOpenSettings,
  selectedFamily,
  selectedIngredientId = null,
  selectedTreatmentId = null,
  testedTreatmentIds = [],
  completedMissionEraIds = [],
  testedMythIds = [],
  investigatedMythIds = [],
  appliedMythReplacementIds = [],
  hasUnlockedMythsBadge = false,
  onOpenMythsQuiz,
  onOpenTrendDetector,
  evolutionState,
  onOpenEvolution,
  campaignProgress,
  onOpenResults,
  onFamilyChange,
}) => {
  const [showShelfSlots, setShowShelfSlots] = useState(true);
  const [showMentorBubble, setShowMentorBubble] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isMentorTextExpanded, setIsMentorTextExpanded] = useState(false);
  const [hasOverflowingMentorText, setHasOverflowingMentorText] = useState(false);
  const mentorTextRef = useRef<HTMLParagraphElement | null>(null);
  const [showCauldronDetails, setShowCauldronDetails] = useState(true);
  const isShelfView = activePerspective === 'ingredientes';
  const isCauldronView = activeMode === 'alquimia' && activePerspective === 'experimentacion';
  const isHistoryMode = activeMode === 'historia';
  const isMythsMode = activeMode === 'mitos';
  const analyzedMythCount = MODERN_MYTHS.filter(
    (m) => testedMythIds.includes(m.id) || investigatedMythIds.includes(m.id)
  ).length;
  const canStartMythsQuiz = analyzedMythCount >= MODERN_MYTHS.length;
  const health = calculateSkinHealthScore(skinState);
  const familyIndex = FAMILY_IDS.indexOf(selectedFamily);

  const resolvedMentorText =
    mentorBubbleText ||
    (isHistoryMode
      ? `Época actual: ${currentEra.name}. Toca el astrolabio o los recipientes del estante para comparar práctica histórica y evidencia actual.`
      : isShelfView
        ? 'Toca cualquier frasco del estante para seleccionarlo o mantén pulsado para abrir su ficha.'
        : 'Explora los estantes, experimenta en el caldero o examina al Espíritu de la Piel.');

  useEffect(() => {
    setIsMentorTextExpanded(false);
  }, [mentorBubbleText]);

  useEffect(() => {
    if (mentorExplainNonce > 0) {
      setShowMentorBubble(true);
    }
  }, [mentorExplainNonce]);

  useEffect(() => {
    if (!showMentorBubble) return;
    const measureOverflow = () => {
      const el = mentorTextRef.current;
      if (!el || isMentorTextExpanded) return;
      setHasOverflowingMentorText(el.scrollHeight > el.clientHeight + 2);
    };
    const raf = requestAnimationFrame(measureOverflow);
    window.addEventListener('resize', measureOverflow);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureOverflow);
    };
  }, [resolvedMentorText, showMentorBubble, isMentorTextExpanded, isShelfView]);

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

  const cauldronTiming = routineDraft?.timing ?? 'AM';
  const cauldronIngredientIds = routineDraft ? routineDraft.routinesByTiming[cauldronTiming] : [];
  const cauldronIngredients = cauldronIngredientIds
    .map((id) => DETAILED_INGREDIENTS.find((i) => i.id === id))
    .filter(Boolean) as RoutineIngredient[];
  const cauldronCompat = evaluateRoutineCompatibility(cauldronIngredientIds, cauldronTiming);
  const cauldronHasConflicts = cauldronCompat.conflicts.length > 0;
  const cauldronHasModerate = cauldronCompat.moderateCautions.length > 0;
  const cauldronMissingAmSpf =
    cauldronTiming === 'AM' &&
    cauldronIngredients.length > 0 &&
    !cauldronIngredients.some((i) => i.family === 'filtros');
  const cauldronOtherWarnings = cauldronCompat.warnings.filter(
    (w) => !w.startsWith('Falta fotoprotección SPF en tu rutina de día')
  );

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
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-2">
          {/* Left: Clickable Era Seal -> Opens Astrolabio Temporal */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenTimeline?.();
            }}
            className="pointer-events-auto flex items-center gap-1 min-[375px]:gap-1.5 sm:gap-2 px-2 min-[375px]:px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#D4AC62]/55 hover:border-[#83D9D1]/80 text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all whitespace-nowrap shrink-0 min-h-[36px] min-[375px]:min-h-[38px]"
            title="Abrir Astrolabio Temporal (5 Épocas)"
            aria-label={`Abrir Astrolabio Temporal, época actual ${currentEra.name}`}
          >
            <EraMedallion eraId={currentEra.id} size={20} visited active className="shrink-0" />
            <span
              data-testid="hud-era-name"
              className="font-serif font-bold text-xs text-[#F2EADB] max-w-[78px] min-[375px]:max-w-[175px] sm:max-w-none truncate"
            >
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
            className="pointer-events-auto flex items-center gap-1 min-[375px]:gap-1.5 sm:gap-2 px-2 min-[375px]:px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#83D9D1]/40 hover:border-[#83D9D1]/85 text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all whitespace-nowrap shrink-0 min-h-[36px] min-[375px]:min-h-[38px]"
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
                <span className="hidden sm:inline text-[#C8D4E3]">Piel </span>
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

            <div className="flex items-center gap-1 px-2 min-[375px]:px-2.5 sm:px-3 py-1.5 rounded-xl dt-hud-glass border border-[#B9ACDF]/45 text-[#F2EADB] text-xs font-semibold shadow-[0_8px_22px_rgba(6,12,24,0.48)] whitespace-nowrap min-h-[36px] min-[375px]:min-h-[38px]">
              <Sparkles className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
              <span className="font-mono tabular-nums">{score} <span className="hidden sm:inline">pts</span></span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenSettings();
              }}
              className="p-1.5 min-[375px]:p-2 rounded-xl dt-hud-glass border border-[#D4AC62]/55 hover:border-[#83D9D1]/80 text-[#EBD08F] hover:text-[#F2EADB] shadow-[0_8px_22px_rgba(6,12,24,0.48)] transition-all min-h-[36px] min-w-[34px] min-[375px]:min-h-[38px] min-[375px]:min-w-[38px] flex items-center justify-center shrink-0"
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
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'panoramica'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Vista Panorámica del Laboratorio"
          aria-label="Vista Panorámica del Laboratorio"
          aria-pressed={activePerspective === 'panoramica'}
        >
          <Box className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Panorámica</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('ingredientes');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'ingredientes'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Vista de Estantes e Ingredientes"
          aria-label="Vista de Estantes e Ingredientes"
          aria-pressed={activePerspective === 'ingredientes'}
        >
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Estantes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('experimentacion');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'experimentacion'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Estación de Experimentación"
          aria-label="Vista del Caldero de Experimentación"
          aria-pressed={activePerspective === 'experimentacion'}
        >
          <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Caldero</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('analisis');
          }}
          className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-serif font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[34px] ${
            activePerspective === 'analisis'
              ? 'dt-btn-primary'
              : 'text-[#D6E0EC] hover:text-[#F2EADB] hover:bg-[#29475A]/60'
          }`}
          title="Análisis del Espíritu de la Piel"
          aria-label="Vista de Análisis del Espíritu de la Piel"
          aria-pressed={activePerspective === 'analisis'}
        >
          <Smile className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Rostro</span>
        </button>
      </nav>

      {/* 2. MENTOR SPEECH NOTE (Minimizable across ALL perspectives; anchored away from center cauldron & bottom dock) */}
      {!showMentorBubble ? (
        <div
          className={`fixed z-30 pointer-events-auto ${
            isShelfView ? 'bottom-20 left-2 sm:left-3' : 'top-24 left-2 sm:left-3'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setShowMentorBubble(true);
              onTapMentor();
            }}
            data-testid="mentor-toggle-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl dt-hud-glass border border-[#B9ACDF]/55 hover:border-[#83D9D1] text-[#F2EADB] text-xs font-serif font-bold shadow-[0_8px_22px_rgba(6,12,24,0.55)] transition-all min-h-[36px]"
            title="Consejo del Maestro Alquimio"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#83D9D1]" />
            <span>Alquimio</span>
          </button>
        </div>
      ) : (
        <div
          data-testid="mentor-bubble"
          className={`fixed z-30 pointer-events-auto animate-fadeIn ${
            isShelfView
              ? 'bottom-20 left-2 sm:left-3 max-w-[min(270px,calc(100vw-1rem))]'
              : 'top-24 left-2 sm:left-3 max-w-[min(295px,calc(100vw-4.4rem))]'
          }`}
        >
          <div
            onClick={() => {
              soundFx.playClick();
              onTapMentor();
            }}
            className="relative dt-hud-glass border border-[#B9ACDF]/48 ring-1 ring-inset ring-[#83D9D1]/20 rounded-xl p-2.5 sm:p-3 shadow-[0_14px_32px_rgba(5,10,22,0.58)] cursor-pointer hover:border-[#83D9D1]/75 transition-all"
          >
            <div className="flex items-center justify-between gap-2 mb-1 text-xs font-serif font-bold text-[#EBD08F]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" aria-hidden="true" />
                <span className="truncate">Maestro Alquimio</span>
                <span className="hidden sm:inline text-xs font-sans font-normal text-[#C8BFE6] truncate">· Consejo</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFx.playClick();
                  setShowMentorBubble(false);
                }}
                data-testid="mentor-minimize-btn"
                className="text-[#C8D4E3] hover:text-[#F2EADB] font-bold px-1.5 py-0.5 rounded hover:bg-white/10 shrink-0"
                title="Minimizar nota de Maestro Alquimio"
                aria-label="Minimizar nota"
              >
                ✕
              </button>
            </div>

            <div
              data-testid="mentor-bubble-body"
              className={
                isMentorTextExpanded
                  ? 'max-h-[26dvh] overflow-y-auto overscroll-contain pr-1'
                  : ''
              }
            >
              <p
                ref={mentorTextRef}
                className={`text-xs text-[#E8EEF5] leading-snug break-words whitespace-pre-line ${
                  !isMentorTextExpanded ? 'line-clamp-2' : ''
                }`}
              >
                {resolvedMentorText}
              </p>
            </div>

            {(hasOverflowingMentorText || isMentorTextExpanded) && (
              <button
                type="button"
                data-testid="mentor-expand-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  soundFx.playClick();
                  setIsMentorTextExpanded((prev) => !prev);
                }}
                aria-expanded={isMentorTextExpanded}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-serif font-bold text-[#83D9D1] hover:text-[#EBD08F] transition-colors"
              >
                <span>
                  {isMentorTextExpanded ? 'Contraer consejo ▲' : 'Leer consejo completo ▼'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. CORNER MODE SWITCHER ICONS */}
      <div className="fixed right-2 sm:right-3 top-[86px] sm:top-24 lg:top-auto lg:bottom-28 z-30 pointer-events-auto flex flex-col gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('historia');
          }}
          className={`p-2 sm:p-2.5 lg:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[42px] sm:min-h-[42px] ${
            activeMode === 'historia'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Modo Historia (5 Épocas y prácticas históricas)"
          aria-label="Modo Historia"
        >
          <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('alquimia');
          }}
          className={`p-2 sm:p-2.5 lg:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[42px] sm:min-h-[42px] ${
            activeMode === 'alquimia'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Modo Alquimia (7 Familias químicas)"
          aria-label="Modo Alquimia"
        >
          <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onModeChange('mitos');
          }}
          className={`p-2 sm:p-2.5 lg:p-3 rounded-xl border transition-all shadow-xl flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[42px] sm:min-h-[42px] ${
            activeMode === 'mitos'
              ? 'dt-btn-primary scale-105'
              : 'dt-hud-glass text-[#D6E0EC] border-[#B9ACDF]/40 hover:border-[#83D9D1]/75 hover:text-[#F2EADB]'
          }`}
          title="Detector de Tendencias (Vídeos virales y consejos falsos)"
          aria-label="Detector de Tendencias"
        >
          <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* 4. BOTTOM HOTBAR & INTEGRATED CAULDRON DOCK */}
      <footer className="fixed bottom-2 left-0 right-0 z-30 pointer-events-none px-2 sm:px-3">
        <div
          className={`${
            isCauldronView
              ? 'max-w-2xl'
              : isShelfView && !showShelfSlots
                ? 'max-w-md'
                : 'max-w-lg'
          } mx-auto pointer-events-auto space-y-1.5`}
        >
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
                    className={`shrink-0 font-mono tabular-nums text-xs font-semibold ${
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
                      className="dt-btn-primary px-2.5 py-1 rounded-lg text-xs font-serif font-bold flex items-center gap-1"
                      title="Abrir Astrolabio Temporal de 5 Épocas"
                      aria-label="Abrir Astrolabio Temporal de 5 Épocas"
                    >
                      <Compass className="w-3 h-3" aria-hidden="true" />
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
                        className="dt-btn-secondary-dark px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1"
                        title={eraQuizDone ? `Quiz aprobado (${currentEra.badgeName})` : `Mini Quiz de ${currentEra.name}`}
                        aria-label={eraQuizDone ? `Quiz aprobado de ${currentEra.name}` : `Abrir Mini Quiz de ${currentEra.name}`}
                      >
                        <HelpCircle className={`w-3 h-3 ${eraQuizDone ? 'text-[#6BBF9B]' : 'text-[#83D9D1]'}`} aria-hidden="true" />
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
                      aria-expanded={showShelfSlots}
                      aria-label={showShelfSlots ? 'Ocultar lista de prácticas históricas' : 'Mostrar lista de prácticas históricas'}
                      className="pl-1.5 border-l border-[#83D9D1]/30 flex items-center gap-0.5 text-xs font-serif font-bold text-[#83D9D1] hover:text-[#F2EADB]"
                      title={showShelfSlots ? 'Ocultar prácticas' : 'Mostrar prácticas'}
                    >
                      <span>{showShelfSlots ? 'Ocultar' : 'Prácticas'}</span>
                      {showShelfSlots ? <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </div>

              {isShelfView && !showShelfSlots && (
                <p className="mt-1 text-center text-xs font-medium text-[#E8EEF5] drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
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
                        aria-pressed={isSelectedTr}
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
                          {isTestedTr && <CheckCircle2 className="w-3 h-3 text-[#6BBF9B] shrink-0" aria-hidden="true" />}
                        </div>
                        <span className="text-xs font-serif font-bold text-[#F2EADB] leading-tight line-clamp-2 break-words w-full">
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
              <div className="flex flex-wrap items-center justify-between gap-2 dt-hud-glass border border-[#D4AC62]/50 px-2.5 sm:px-3 py-1.5 rounded-xl shadow-[0_12px_28px_rgba(5,10,22,0.58)]">
                <div className="flex items-center gap-2 min-w-0 text-xs font-serif font-bold text-[#F2EADB]">
                  <Smartphone className="w-4 h-4 text-[#83D9D1] shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums text-xs text-[#83D9D1] whitespace-nowrap">
                    Tendencias {analyzedMythCount}/{MODERN_MYTHS.length}
                  </span>
                  <span aria-hidden="true" className="text-[#83D9D1]/40">·</span>
                  <span className="font-mono tabular-nums text-xs text-[#6BBF9B] whitespace-nowrap truncate">
                    Seguras {appliedMythReplacementIds.length}/{MODERN_MYTHS.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenTrendDetector && (
                    <>
                      <button
                        type="button"
                        data-testid="hud-open-trends-btn"
                        onClick={() => {
                          soundFx.playClick();
                          onOpenTrendDetector('feed');
                        }}
                        className="dt-btn-primary px-2.5 py-1 rounded-lg text-xs font-serif font-bold flex items-center gap-1 min-h-[32px]"
                        title="Abrir tarjetas virales del Detector de Tendencias"
                        aria-label="Abrir tarjetas virales de Tendencias"
                      >
                        <Smartphone className="w-3 h-3" aria-hidden="true" />
                        <span>Tendencias</span>
                      </button>

                      <button
                        type="button"
                        data-testid="hud-open-redflags-btn"
                        onClick={() => {
                          soundFx.playClick();
                          onOpenTrendDetector('consejos');
                        }}
                        className="dt-btn-secondary-dark px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 min-h-[32px]"
                        title="Lección: Cómo reconocer un consejo falso (4 señales)"
                        aria-label="Abrir lección 4 señales de consejo falso"
                      >
                        <ShieldAlert className="w-3 h-3 text-[#EBD08F]" aria-hidden="true" />
                        <span>4 Señales</span>
                      </button>
                    </>
                  )}

                  {onOpenMythsQuiz && (
                    <button
                      type="button"
                      disabled={!canStartMythsQuiz}
                      onClick={() => {
                        if (!canStartMythsQuiz) return;
                        soundFx.playClick();
                        onOpenMythsQuiz();
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-serif font-bold flex items-center gap-1 shrink-0 transition-all min-h-[32px] ${
                        canStartMythsQuiz
                          ? 'dt-btn-primary'
                          : 'dt-btn-secondary-dark opacity-75 cursor-not-allowed'
                      }`}
                      title={
                        canStartMythsQuiz
                          ? 'Realizar Mini Quiz de Detector de Tendencias'
                          : `Investiga o prueba las ${MODERN_MYTHS.length} tendencias para desbloquear (${analyzedMythCount}/${MODERN_MYTHS.length})`
                      }
                      aria-label={hasUnlockedMythsBadge ? 'Mini Quiz de Tendencias aprobado' : 'Abrir Mini Quiz de Tendencias'}
                    >
                      {canStartMythsQuiz ? (
                        <HelpCircle className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3 h-3 text-[#D4AC62]" aria-hidden="true" />
                      )}
                      <span>{hasUnlockedMythsBadge ? 'Quiz ✓' : 'Quiz'}</span>
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1 text-center text-xs font-medium text-[#E8EEF5] drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
                {canStartMythsQuiz
                  ? `¡${MODERN_MYTHS.length}/${MODERN_MYTHS.length} tendencias analizadas! Revisa las 4 señales o haz el Mini Quiz.`
                  : 'Toca un frasco sobre la mesa o pulsa «Tendencias» para Probar, Dudar o Investigar'}
              </p>
            </>
          ) : (
            <>
              {/* DIRECT 3D CAULDRON FORMULATION DOCK (Only in Alquimia + Caldero perspective; powered by single evaluateRoutineCompatibility engine) */}
              {isCauldronView && routineDraft && (
                <section
                  aria-label="Estación del Caldero de Formulación"
                  data-testid="cauldron-dock"
                  className="dt-hud-glass border border-[#83D9D1]/50 rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 shadow-[0_14px_34px_rgba(4,9,20,0.68)] space-y-1 sm:space-y-1.5"
                >
                  {/* Row 1: Cauldron title, AM/PM switch, Compatibility status, Collapse toggle & Mix CTA */}
                  <div className="flex items-center justify-between gap-1 sm:gap-1.5">
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                      <FlaskConical className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" aria-hidden="true" />
                      <span className="font-serif font-bold text-xs text-[#F2EADB] whitespace-nowrap">
                        Caldero ({cauldronIngredients.length}/6)
                      </span>
                      {cauldronIngredients.length === 0 ? (
                        <span className="text-xs font-semibold text-[#B6C5D8] whitespace-nowrap">
                          · Vacío
                        </span>
                      ) : cauldronHasConflicts ? (
                        <span
                          data-testid="cauldron-status"
                          className="text-xs font-bold text-[#FCA5A5] flex items-center gap-0.5 whitespace-nowrap"
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="sm:hidden">Severo</span>
                          <span className="hidden sm:inline">Conflicto severo</span>
                        </span>
                      ) : cauldronHasModerate ? (
                        <span
                          data-testid="cauldron-status"
                          className="text-xs font-bold text-[#FCD34D] flex items-center gap-0.5 whitespace-nowrap"
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="sm:hidden">Moderada</span>
                          <span className="hidden sm:inline">Precaución moderada</span>
                        </span>
                      ) : cauldronMissingAmSpf || cauldronOtherWarnings.length > 0 ? (
                        <span
                          data-testid="cauldron-status"
                          className="text-xs font-bold text-[#FDE68A] whitespace-nowrap"
                        >
                          · Aviso {cauldronTiming}
                        </span>
                      ) : (
                        <span
                          data-testid="cauldron-status"
                          className="text-xs font-bold text-[#6BBF9B] flex items-center gap-0.5 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Compatible
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {/* Independent AM / PM Timing Switch */}
                      <div className="flex items-center bg-[#091221]/85 rounded-lg p-0.5 border border-[#83D9D1]/30">
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            onSwitchCauldronTiming?.('AM');
                          }}
                          data-testid="cauldron-timing-am"
                          aria-label="Cambiar caldero a rutina de mañana AM"
                          aria-pressed={cauldronTiming === 'AM'}
                          className={`flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-xs font-bold transition-all min-h-[26px] ${
                            cauldronTiming === 'AM'
                              ? 'bg-[#EBD08F] text-[#111B2E]'
                              : 'text-[#C8D4E3] hover:text-white'
                          }`}
                        >
                          <Sun className="w-3 h-3" aria-hidden="true" />
                          <span>AM</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            onSwitchCauldronTiming?.('PM');
                          }}
                          data-testid="cauldron-timing-pm"
                          aria-label="Cambiar caldero a rutina de noche PM"
                          aria-pressed={cauldronTiming === 'PM'}
                          className={`flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-xs font-bold transition-all min-h-[26px] ${
                            cauldronTiming === 'PM'
                              ? 'bg-[#7C3AED] text-white'
                              : 'text-[#C8D4E3] hover:text-white'
                          }`}
                        >
                          <Moon className="w-3 h-3" aria-hidden="true" />
                          <span>PM</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setShowCauldronDetails((prev) => !prev);
                        }}
                        className="px-1.5 py-0.5 sm:py-1 rounded-md bg-[#17263E]/80 border border-[#83D9D1]/25 text-xs font-semibold text-[#83D9D1] hover:text-[#F2EADB] flex items-center gap-0.5 min-h-[26px]"
                        title={showCauldronDetails ? 'Contraer caldero' : 'Expandir caldero'}
                        aria-label={showCauldronDetails ? 'Contraer detalles del caldero' : 'Expandir detalles del caldero'}
                        aria-expanded={showCauldronDetails}
                      >
                        <span className="hidden sm:inline">{showCauldronDetails ? 'Ocultar' : 'Detalle'}</span>
                        {showCauldronDetails ? (
                          <ChevronDown className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <ChevronUp className="w-3 h-3" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Row 2 & 3: Active Cauldron Slots (1-6) + Live Validation (bounded scroll on compact/short screens) */}
                  {showCauldronDetails && (
                    <div className="space-y-1 max-h-[54px] sm:max-h-none [@media(max-height:680px)]:max-h-[54px] overflow-y-auto overscroll-contain pr-0.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {Array.from({ length: 6 }).map((_, idx) => {
                          const ing = cauldronIngredients[idx];
                          if (!ing) {
                            return (
                              <span
                                key={`empty-${idx}`}
                                className="px-1.5 py-0.5 rounded-md border border-dashed border-[#83D9D1]/30 bg-[#091221]/65 text-xs font-mono text-[#9DB1C6]"
                              >
                                {idx + 1}·libre
                              </span>
                            );
                          }
                          return (
                            <span
                              key={ing.id}
                              data-testid={`cauldron-slot-${ing.id}`}
                              className="inline-flex items-center gap-1 pl-1.5 pr-1 py-0.5 rounded-md bg-[#16304B] border border-[#83D9D1]/45 text-xs font-semibold text-[#F2EADB]"
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0 border border-white/50"
                                style={{ backgroundColor: ing.liquidColor }}
                              />
                              <span className="truncate max-w-[78px] sm:max-w-[92px]">{getShortIngredientLabel(ing)}</span>
                              <button
                                type="button"
                                onClick={() => onRemoveIngredientFromCauldron?.(ing.id)}
                                data-testid={`cauldron-remove-${ing.id}`}
                                className="text-[#CBD5E1] hover:text-[#FCA5A5] p-0.5 rounded"
                                title={`Quitar ${ing.name} del caldero`}
                                aria-label={`Quitar ${ing.name} del caldero`}
                              >
                                <X className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </span>
                          );
                        })}

                        {cauldronIngredients.length > 0 && onClearCauldron && (
                          <button
                            type="button"
                            onClick={onClearCauldron}
                            data-testid="cauldron-clear-btn"
                            className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#1F2937]/85 hover:bg-[#7F1D1D]/70 border border-[#94A3B8]/35 text-xs text-[#E2E8F0]"
                            title="Vaciar ingredientes de este horario"
                            aria-label="Vaciar ingredientes de este horario"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Vaciar</span>
                          </button>
                        )}
                      </div>

                      <div className="text-xs leading-snug">
                        {cauldronHasConflicts ? (
                          <div
                            data-testid="cauldron-validation-msg"
                            className="px-2 py-1 rounded-lg bg-[#7F1D1D]/55 border border-[#FCA5A5]/45 text-[#FEE2E2]"
                          >
                            <strong>Conflicto severo:</strong> {cauldronCompat.conflicts[0].reason}{' '}
                            <span className="text-[#FDE68A]">
                              💡 {cauldronCompat.conflicts[0].alternativeSolution}
                            </span>
                          </div>
                        ) : cauldronHasModerate ? (
                          <div
                            data-testid="cauldron-validation-msg"
                            className="px-2 py-1 rounded-lg bg-[#78350F]/55 border border-[#FCD34D]/45 text-[#FEF3C7]"
                          >
                            <strong>Precaución moderada:</strong> {cauldronCompat.moderateCautions[0].reason}{' '}
                            <span className="text-[#BAE6FD]">
                              💡 {cauldronCompat.moderateCautions[0].alternativeSolution}
                            </span>
                          </div>
                        ) : cauldronMissingAmSpf ? (
                          <div
                            data-testid="cauldron-validation-msg"
                            className="px-2 py-1 rounded-lg bg-[#78350F]/45 border border-[#FCD34D]/35 text-[#FEF3C7]"
                          >
                            <strong>Aviso AM:</strong> Falta fotoprotección SPF 50+ en tu fórmula de día.
                          </div>
                        ) : cauldronOtherWarnings.length > 0 ? (
                          <div
                            data-testid="cauldron-validation-msg"
                            className="px-2 py-1 rounded-lg bg-[#1E3A5F]/65 border border-[#83D9D1]/35 text-[#E0F2FE]"
                          >
                            {cauldronOtherWarnings[0]}
                          </div>
                        ) : lastMixSummary ? (
                          <div
                            data-testid="cauldron-validation-msg"
                            className={`px-2 py-1 rounded-lg border ${
                              lastMixSummary.isHarmful
                                ? 'bg-[#7F1D1D]/55 border-[#FCA5A5]/45 text-[#FEE2E2]'
                                : lastMixSummary.isCaution
                                  ? 'bg-[#78350F]/50 border-[#FCD34D]/40 text-[#FEF3C7]'
                                  : 'bg-[#064E3B]/55 border-[#6EE7B7]/45 text-[#D1FAE5]'
                            }`}
                          >
                            {lastMixSummary.text}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {/* Row 4: Action Controls — Incorporate selected ingredient + Mix & Apply */}
                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    {selectedIngMeta ? (
                      (() => {
                        const alreadyIn = cauldronIngredientIds.includes(selectedIngMeta.id);
                        const isFull = cauldronIngredientIds.length >= 6 && !alreadyIn;
                        return (
                          <button
                            type="button"
                            disabled={isFull}
                            onClick={() => {
                              if (alreadyIn) {
                                onRemoveIngredientFromCauldron?.(selectedIngMeta.id);
                              } else {
                                onAddIngredientToCauldron?.(selectedIngMeta);
                              }
                            }}
                            data-testid="cauldron-incorporate-btn"
                            className={`flex-1 min-w-0 py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg text-xs font-serif font-bold flex items-center justify-center gap-1 min-h-[32px] sm:min-h-[34px] transition-all ${
                              alreadyIn
                                ? 'bg-[#175B49]/90 hover:bg-[#8C3736] text-[#F2EADB] border border-[#6BBF9B]/55'
                                : isFull
                                  ? 'bg-[#1E293B] text-[#B6C5D8] border border-[#475569] cursor-not-allowed'
                                  : 'dt-btn-secondary-dark border-[#83D9D1]/65 text-[#F2EADB] hover:border-[#EBD08F]'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {alreadyIn
                                ? `Quitar ${getShortIngredientLabel(selectedIngMeta)}`
                                : isFull
                                  ? 'Caldero lleno (6/6)'
                                  : `Incorporar ${getShortIngredientLabel(selectedIngMeta)}`}
                            </span>
                          </button>
                        );
                      })()
                    ) : (
                      <span className="text-xs text-[#C8D4E3] italic truncate flex-1 min-w-0">
                        Toca un activo abajo para incorporarlo
                      </span>
                    )}

                    {onOpenRoutineBuilder && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          onOpenRoutineBuilder();
                        }}
                        data-testid="cauldron-open-builder-btn"
                        aria-label="Abrir Constructor de Rutinas AM y PM"
                        className="py-1 sm:py-1.5 px-2 sm:px-3 rounded-lg text-xs font-serif font-bold flex items-center justify-center gap-1 min-h-[32px] sm:min-h-[34px] shrink-0 dt-btn-secondary-dark border-[#EBD08F]/45 text-[#F2EADB] hover:border-[#83D9D1]"
                        title="Abrir Constructor de Rutinas AM y PM"
                      >
                        <FlaskConical className="w-3.5 h-3.5 shrink-0 text-[#EBD08F]" aria-hidden="true" />
                        <span className="hidden md:inline">Constructor</span>
                        <span className="md:hidden">Mesa</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={cauldronIngredients.length === 0}
                      onClick={() => onMixCauldron?.()}
                      data-testid="cauldron-mix-btn"
                      aria-label="Mezclar y Aplicar fórmula al rostro"
                      className={`py-1 sm:py-1.5 px-2.5 sm:px-4 rounded-lg text-xs font-serif font-bold flex items-center justify-center gap-1 sm:gap-1.5 min-h-[32px] sm:min-h-[34px] shrink-0 transition-all shadow-md ${
                        cauldronIngredients.length === 0
                          ? 'bg-[#1E293B] text-[#A6B7CC] border border-[#475569] cursor-not-allowed'
                          : cauldronHasConflicts
                            ? 'bg-gradient-to-b from-[#DC2626] to-[#991B1B] text-white border border-[#FCA5A5]/60 hover:brightness-110'
                            : cauldronHasModerate
                              ? 'bg-gradient-to-b from-[#D97706] to-[#B45309] text-white border border-[#FDE68A]/55 hover:brightness-110'
                              : 'bg-gradient-to-b from-[#10B981] to-[#047857] text-white border border-[#6EE7B7]/60 hover:brightness-110'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="sm:hidden">Mezclar</span>
                      <span className="hidden sm:inline">Mezclar y Aplicar</span>
                    </button>
                  </div>
                </section>
              )}

              <div>
                <div
                  className={`flex items-center justify-between dt-hud-glass border border-[#D4AC62]/50 px-2 sm:px-3 py-1 sm:py-1.5 shadow-[0_12px_28px_rgba(5,10,22,0.58)] ${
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
                        <span className="hidden sm:inline-flex items-center gap-1 ml-1 text-xs font-sans font-medium text-[#83D9D1] truncate max-w-[140px]">
                          · {getShortIngredientLabel(selectedIngMeta)}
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
                      aria-label="Abrir Constructor de Rutinas AM y PM"
                      className="ml-1.5 sm:ml-2 dt-btn-primary px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-xs font-serif font-bold flex items-center gap-1 shrink-0 min-h-[28px] sm:min-h-[32px]"
                      title="Abrir Constructor de Rutinas AM y PM"
                    >
                      <FlaskConical className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Rutinas AM/PM</span>
                      <span className="sm:hidden">Rutinas</span>
                    </button>
                  )}

                  {isShelfView && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setShowShelfSlots((prev) => !prev);
                      }}
                      aria-expanded={showShelfSlots}
                      aria-label={showShelfSlots ? 'Ocultar lista de ingredientes' : 'Mostrar lista de ingredientes'}
                      className="ml-2 pl-2 border-l border-[#83D9D1]/30 flex items-center gap-1 text-xs font-serif font-bold text-[#83D9D1] hover:text-[#F2EADB] shrink-0"
                      title={showShelfSlots ? 'Ocultar accesos rápidos' : 'Mostrar accesos rápidos'}
                    >
                      <span>{showShelfSlots ? 'Ocultar' : 'Ranuras'}</span>
                      {showShelfSlots ? <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />}
                    </button>
                  )}
                </div>

                {isShelfView && !showShelfSlots && (
                  <p className="mt-1 text-center text-xs font-medium text-[#E8EEF5] drop-shadow-[0_1px_3px_rgba(4,9,20,0.95)]">
                    {selectedIngMeta
                      ? `Seleccionado: ${selectedIngMeta.name} · Toca otro frasco o abre Ranuras`
                      : 'Toca un frasco del estante · Mantén pulsado para ficha completa'}
                  </p>
                )}

                {(!isShelfView || showShelfSlots) && (
                  <div className="bg-[#0F1B2E]/92 backdrop-blur-md border border-[#D4AC62]/50 rounded-b-xl p-1 sm:p-2 shadow-2xl grid grid-cols-3 sm:grid-cols-6 gap-1 sm:gap-2">
                    {Array.from({ length: 6 }).map((_, idx) => {
                      const ing = familyIngredients[idx];
                      const isSelectedSlot = !!ing && ing.id === selectedIngredientId;
                      const isInCauldron = !!ing && cauldronIngredientIds.includes(ing.id);

                      return (
                        <button
                          type="button"
                          key={idx}
                          disabled={!ing}
                          data-testid={ing ? `ingredient-slot-${ing.id}` : undefined}
                          onClick={() => {
                            if (ing) {
                              soundFx.playGlassChime();
                              onSelectIngredientSlot(ing);
                            }
                          }}
                          aria-pressed={isSelectedSlot}
                          className={`relative rounded-lg border flex flex-col items-center justify-center p-0.5 sm:p-1.5 transition-all min-h-[34px] sm:min-h-[54px] ${
                            isSelectedSlot
                              ? 'bg-gradient-to-b from-[#29475A] to-[#1A3147] border-[#D4AC62] ring-1 ring-[#83D9D1]/65 shadow-md'
                              : ing
                                ? 'bg-[#17263E]/90 border-[#B9ACDF]/32 hover:border-[#83D9D1]/70'
                                : 'bg-[#0C1525]/80 border-[#29475A]/45 cursor-default'
                          }`}
                          title={ing ? `${ing.name} - ${ing.whatItDoes}` : 'Ranura vacía'}
                        >
                          {ing ? (
                            <>
                              {isInCauldron && (
                                <CheckCircle2
                                  className="absolute top-1 right-1 w-3 h-3 text-[#6BBF9B]"
                                  aria-label="En el caldero"
                                />
                              )}
                              <div
                                className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full shadow-xs mb-0.5 border border-white/50 shrink-0"
                                style={{ backgroundColor: ing.liquidColor }}
                              />
                              <span className="text-xs font-serif font-bold text-[#F2EADB] text-center leading-tight line-clamp-1 truncate w-full">
                                {getShortIngredientLabel(ing)}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-[#9DB1C6] font-mono tabular-nums">
                              {idx + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </footer>
    </>
  );
};
