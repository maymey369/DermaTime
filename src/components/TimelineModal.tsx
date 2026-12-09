/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { HISTORICAL_ERAS, HistoricalEra, HistoricalTreatment } from '../data/skincareData';
import { SkinEvolutionState } from '../utils/skinEvolution';
import { CampaignProgressSummary } from '../utils/campaignProgress';
import { soundFx } from '../utils/audio';
import { getEraVisualTheme } from '../utils/eraTheme';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { EraMedallion } from './ui/EraMedallion';
import {
  HistoricalSpecimenIllustration,
  SkinImpactDiagram,
  EraArchiveSeal,
  FormulationArchitectureDiagram,
  SpiritAmbientFiligree,
} from './ui/EditorialIllustrations';
import {
  Compass,
  CheckCircle2,
  Award,
  BookOpen,
  HelpCircle,
  AlertTriangle,
  ScrollText,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Eye,
  Lock,
  Atom,
  ArrowLeft,
  MapPin,
} from 'lucide-react';

export interface EraQuizResult {
  bestScore: number;
  totalQuestions: number;
  passed: boolean;
}

export type TimelineViewMode = 'mapa' | 'diario' | 'resumen';

interface TimelineModalProps {
  isOpen: boolean;
  currentEra: HistoricalEra;
  visitedEraIds: string[];
  testedTreatmentIds: string[];
  completedMissionEraIds: string[];
  unlockedBadgeIds: string[];
  quizResults: Record<string, EraQuizResult>;
  onSelectTravelEra: (era: HistoricalEra) => void;
  onStartQuiz: (era: HistoricalEra) => void;
  onInspectTreatmentInLab?: (era: HistoricalEra, treatmentId: string) => void;
  onOpenResults?: () => void;
  onClose: () => void;
  initialView?: TimelineViewMode;
  evolutionState?: SkinEvolutionState;
  campaignProgress?: CampaignProgressSummary;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V'];

// Exact percentage coordinates synced 1:1 with SVG viewBox="0 0 600 400"
const STAR_MAP_NODES: Array<{ x: number; y: number; svgX: number; svgY: number }> = [
  { x: 14, y: 62, svgX: 84, svgY: 248 },   // Antiguo Egipto
  { x: 32, y: 32, svgX: 192, svgY: 128 },  // Roma Antigua
  { x: 50, y: 61, svgX: 300, svgY: 244 },  // Renacimiento
  { x: 68, y: 29, svgX: 408, svgY: 116 },  // Siglo XX
  { x: 84, y: 56, svgX: 504, svgY: 224 },  // Actualidad
];

function getContextualExpedienteLabels(era: HistoricalEra, tr: HistoricalTreatment) {
  const isActualidad = era.id === 'actualidad';
  const isSiglo20 = era.id === 'siglo20';
  const usesModernFormulation =
    isActualidad || tr.id === 's20_cold_cream' || tr.id === 's20_retinoides_inicial';

  let useHeading = 'Uso atribuido en la época';
  if (isSiglo20) {
    useHeading = 'Uso documentado en el período';
  } else if (isActualidad) {
    if (tr.isHarmful) {
      useHeading = 'Uso atribuido en tendencia viral actual';
    } else if (tr.id === 'act_niacinamida_ha') {
      useHeading = 'Función cosmética actual';
    } else {
      useHeading = 'Uso clínico actual';
    }
  }

  return {
    usesModernFormulation,
    useHeading,
  };
}

export const TimelineModal: React.FC<TimelineModalProps> = ({
  isOpen,
  currentEra,
  visitedEraIds,
  testedTreatmentIds,
  completedMissionEraIds,
  unlockedBadgeIds,
  quizResults,
  onSelectTravelEra,
  onStartQuiz,
  onInspectTreatmentInLab,
  onOpenResults,
  onClose,
  initialView = 'mapa',
  evolutionState,
  campaignProgress,
}) => {
  const [focusedEraId, setFocusedEraId] = useState<string>(currentEra.id);
  const [activeView, setActiveView] = useState<TimelineViewMode>(initialView);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string>(
    currentEra.treatments[0]?.id ?? ''
  );
  const [mobileCodexPage, setMobileCodexPage] = useState<'indice' | 'folio'>('folio');
  const detailArticleRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (isOpen) {
      setFocusedEraId(currentEra.id);
      setSelectedTreatmentId(currentEra.treatments[0]?.id ?? '');
      setActiveView(initialView);
      setMobileCodexPage('folio');
    }
  }, [isOpen, currentEra, initialView]);

  const focusedEra = HISTORICAL_ERAS.find((e) => e.id === focusedEraId) ?? currentEra;
  const focusedIdx = Math.max(
    0,
    HISTORICAL_ERAS.findIndex((e) => e.id === focusedEra.id)
  );
  const eraTheme = getEraVisualTheme(focusedEra.id);
  const isCurrentEra = focusedEra.id === currentEra.id;
  const isModernDossier = focusedEra.id === 'actualidad';
  const isSiglo20 = focusedEra.id === 'siglo20';

  const testedCountForFocused = focusedEra.treatments.filter((t) =>
    testedTreatmentIds.includes(t.id)
  ).length;
  const isFocusedVisited = visitedEraIds.includes(focusedEra.id);
  const discoveredCountForFocused = isFocusedVisited
    ? focusedEra.treatments.length
    : testedCountForFocused;
  const progressPct = Math.round(
    (testedCountForFocused / Math.max(1, focusedEra.treatments.length)) * 100
  );
  const missionDone =
    completedMissionEraIds.includes(focusedEra.id) ||
    testedCountForFocused >= focusedEra.treatments.length;
  const quizMeta = quizResults[focusedEra.id];
  const badgeUnlocked = unlockedBadgeIds.includes(focusedEra.badgeId);
  const quizPassed = Boolean(quizMeta?.passed || badgeUnlocked);
  const eraFullyCompleted = missionDone && quizPassed;

  const selectedPractice =
    focusedEra.treatments.find((t) => t.id === selectedTreatmentId) ??
    focusedEra.treatments[0];
  const contextualLabels = selectedPractice
    ? getContextualExpedienteLabels(focusedEra, selectedPractice)
    : null;

  const handleSelectEra = (era: HistoricalEra) => {
    soundFx.playClick();
    setFocusedEraId(era.id);
    setSelectedTreatmentId(era.treatments[0]?.id ?? '');
  };

  const codexLeftPageClass = isModernDossier
    ? 'dt-codex-left-dossier text-[#162635]'
    : isSiglo20
      ? 'dt-codex-left-retro text-[#1A2D38]'
      : 'dt-codex-left-page text-[#1F2430]';

  const codexRightPageClass = isModernDossier
    ? 'dt-dossier-surface text-[#162635]'
    : isSiglo20
      ? 'dt-retro-archive-surface text-[#1A2D38]'
      : 'dt-codex-right-page text-[#1F2430]';

  return (
    <AlchemicalModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={
        activeView === 'mapa'
          ? 'Astrolabio Temporal'
          : activeView === 'diario'
            ? 'Diario de Misiones · Códice'
            : 'Síntesis Histórica y Ciencia'
      }
      subtitle={`Ancla actual: ${currentEra.name} (${currentEra.period})`}
      headerIcon={
        activeView === 'mapa' ? (
          <Compass className="w-5 h-5" />
        ) : activeView === 'diario' ? (
          <ScrollText className="w-5 h-5" />
        ) : (
          <BookOpen className="w-5 h-5" />
        )
      }
      headerExtra={
        <div className="hidden sm:flex items-center gap-2.5 text-xs text-[#C6D5E6] font-mono tabular-nums pr-1">
          <span>
            Épocas {visitedEraIds.length}/{HISTORICAL_ERAS.length}
          </span>
          <span aria-hidden="true" className="text-[#83D9D1]/50">
            ·
          </span>
          <span>
            Misiones {completedMissionEraIds.length}/{HISTORICAL_ERAS.length}
          </span>
          {campaignProgress && (
            <>
              <span aria-hidden="true" className="text-[#83D9D1]/50">
                ·
              </span>
              <span className="text-[#D4AC62]">
                Campaña {campaignProgress.percent}%
              </span>
            </>
          )}
        </div>
      }
      maxWidthClass="max-w-5xl"
      surfaceVariant="wood"
      bodyClassName="p-0"
      closeLabel="Cerrar astrolabio"
    >
      {/* Top Diegetic Artifact Navigation (Clean Typographic Links, Zero Box Pills) */}
      <nav
        aria-label="Vistas del artefacto temporal"
        className="px-5 sm:px-8 border-b border-[#83D9D1]/18 bg-[#0E1728]/78 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-6 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setActiveView('mapa');
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeView === 'mapa'
                ? 'text-[#F7F1E5]'
                : 'text-[#9CB0C9] hover:text-[#E8DFCE]'
            }`}
          >
            <Compass className={`w-3.5 h-3.5 ${activeView === 'mapa' ? 'text-[#83D9D1]' : 'opacity-70'}`} />
            <span>Mapa Astral</span>
            {activeView === 'mapa' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D4AC62] via-[#83D9D1] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setActiveView('diario');
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeView === 'diario'
                ? 'text-[#F7F1E5]'
                : 'text-[#9CB0C9] hover:text-[#E8DFCE]'
            }`}
          >
            <ScrollText className={`w-3.5 h-3.5 ${activeView === 'diario' ? 'text-[#D4AC62]' : 'opacity-70'}`} />
            <span>Diario de Misiones</span>
            {activeView === 'diario' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D4AC62] via-[#83D9D1] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setActiveView('resumen');
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeView === 'resumen'
                ? 'text-[#F7F1E5]'
                : 'text-[#9CB0C9] hover:text-[#E8DFCE]'
            }`}
          >
            <BookOpen className={`w-3.5 h-3.5 ${activeView === 'resumen' ? 'text-[#B9ACDF]' : 'opacity-70'}`} />
            <span>Resumen Histórico y Ciencia</span>
            {activeView === 'resumen' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#B9ACDF] via-[#83D9D1] to-transparent"
              />
            )}
          </button>
        </div>

        <span className="hidden md:inline text-xs font-mono text-[#D4AC62]">
          Foco: {focusedEra.name}
        </span>
      </nav>

      {/* =====================================================================
          VIEW 1: ASTROLABIO TEMPORAL — MAPA ASTRAL DE NAVEGACIÓN (NO BOXES)
         ===================================================================== */}
      {activeView === 'mapa' && (
        <div className="relative overflow-hidden px-5 sm:px-8 py-6 sm:py-8">
          {/* Ambient Astral Depth Nebula (subtle background glow) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 w-80 h-80 rounded-full bg-[#29475A]/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-1/3 w-72 h-72 rounded-full bg-[#B9ACDF]/10 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-[1.22fr_0.93fr] gap-8 lg:gap-9 items-center">
            {/* LEFT ZONE: Spatial Constellation Star Chart */}
            <div className="relative">
              {/* Spatial Constellation Map (md+ with aspect-matched 3:2 coordinate system) */}
              <div className="hidden md:block relative w-full aspect-[3/2] max-w-[590px] mx-auto select-none">
                {/* Celestial Coordinate Rings & Curved Time Trajectory */}
                <svg
                  viewBox="0 0 600 400"
                  preserveAspectRatio="xMidYMid meet"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="astralArcGrad" x1="0%" y1="75%" x2="100%" y2="35%">
                      <stop offset="0%" stopColor="#D4AC62" stopOpacity="0.72" />
                      <stop offset="50%" stopColor="#B9ACDF" stopOpacity="0.78" />
                      <stop offset="100%" stopColor="#83D9D1" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>

                  {/* Concentric Non-Distorted Astrolabe Rings */}
                  <circle
                    cx="296"
                    cy="192"
                    r="164"
                    fill="none"
                    stroke="#D4AC62"
                    strokeWidth="0.9"
                    strokeDasharray="4 6"
                    opacity="0.34"
                  />
                  <circle
                    cx="296"
                    cy="192"
                    r="112"
                    fill="none"
                    stroke="#83D9D1"
                    strokeWidth="0.8"
                    strokeDasharray="2.5 5.5"
                    opacity="0.32"
                  />
                  <line x1="36" y1="192" x2="556" y2="192" stroke="#B9ACDF" strokeWidth="0.6" opacity="0.18" />
                  <line x1="296" y1="22" x2="296" y2="362" stroke="#B9ACDF" strokeWidth="0.6" opacity="0.18" />

                  {/* Delicate Astrolabe Degree Ticks */}
                  <line x1="296" y1="22" x2="296" y2="32" stroke="#D4AC62" strokeWidth="1" opacity="0.55" />
                  <line x1="296" y1="352" x2="296" y2="362" stroke="#D4AC62" strokeWidth="1" opacity="0.55" />
                  <line x1="126" y1="192" x2="136" y2="192" stroke="#83D9D1" strokeWidth="1" opacity="0.5" />
                  <line x1="456" y1="192" x2="466" y2="192" stroke="#83D9D1" strokeWidth="1" opacity="0.5" />

                  {/* Pearl, Ice-Blue & Lavender Constellation Star Motes */}
                  <circle cx="78" cy="86" r="1.8" fill="#83D9D1" opacity="0.7" />
                  <circle cx="144" cy="64" r="1.3" fill="#B9ACDF" opacity="0.68" />
                  <circle cx="288" cy="48" r="2" fill="#F7F2E7" opacity="0.72" />
                  <circle cx="498" cy="74" r="1.7" fill="#83D9D1" opacity="0.7" />
                  <circle cx="462" cy="322" r="1.5" fill="#B9ACDF" opacity="0.65" />
                  <circle cx="204" cy="336" r="1.4" fill="#D4AC62" opacity="0.55" />

                  {/* Smooth Curved Trajectory Anchored Exactly Through the 5 Node Centers */}
                  <path
                    d="M 84 248 C 122 182, 152 146, 192 128 C 232 110, 260 228, 300 244 C 340 260, 368 134, 408 116 C 444 100, 474 176, 504 224"
                    fill="none"
                    stroke="url(#astralArcGrad)"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />

                  {/* Subtle Spirit Halo Ring Around Current Era Coordinate */}
                  {(() => {
                    const currIdx = Math.max(0, HISTORICAL_ERAS.findIndex((e) => e.id === currentEra.id));
                    const currNode = STAR_MAP_NODES[currIdx] ?? STAR_MAP_NODES[0];
                    return (
                      <g opacity="0.82">
                        <circle
                          cx={currNode.svgX}
                          cy={currNode.svgY}
                          r="42"
                          fill="none"
                          stroke="#83D9D1"
                          strokeWidth="0.9"
                          strokeDasharray="3 5"
                          opacity="0.55"
                        />
                        <circle
                          cx={currNode.svgX - 38}
                          cy={currNode.svgY - 24}
                          r="1.8"
                          fill="#F7F2E7"
                        />
                        <circle
                          cx={currNode.svgX + 41}
                          cy={currNode.svgY - 14}
                          r="1.5"
                          fill="#B9ACDF"
                        />
                      </g>
                    );
                  })()}
                </svg>

                {/* 5 Suspended Historical Medallions */}
                {HISTORICAL_ERAS.map((era, idx) => {
                  const pos = STAR_MAP_NODES[idx] ?? { x: 50, y: 50, svgX: 300, svgY: 200 };
                  const isFocused = era.id === focusedEra.id;
                  const isHere = era.id === currentEra.id;
                  const isVisited = visitedEraIds.includes(era.id);
                  const eraDone = completedMissionEraIds.includes(era.id);
                  const placeLabelAbove = idx === 1 || idx === 3;

                  return (
                    <button
                      key={era.id}
                      type="button"
                      data-testid={`timeline-desktop-era-${era.id}`}
                      aria-label={`${era.name} (${era.period})${isHere ? ' · Ubicación actual' : eraDone ? ' · Completada' : ''}`}
                      onClick={() => handleSelectEra(era)}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                      className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center text-center focus-visible:outline-2 focus-visible:outline-[#83D9D1] z-10"
                    >
                      <div className="relative flex items-center justify-center">
                        {(isHere || isFocused) && (
                          <span
                            aria-hidden="true"
                            className={`absolute -inset-2.5 rounded-full blur-[6px] ${
                              prefersReducedMotion ? '' : 'animate-softAura'
                            } ${
                              isHere
                                ? 'bg-radial from-[#83D9D1]/28 via-[#B9ACDF]/16 to-transparent'
                                : 'bg-radial from-[#B9ACDF]/22 via-[#D4AC62]/14 to-transparent'
                            }`}
                          />
                        )}
                        {isHere && !prefersReducedMotion && (
                          <>
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 12 12"
                              fill="none"
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-2.5 -left-2.5 animate-spiritSparkle"
                            >
                              <path
                                d="M6 0.5L7.2 4.8L11.5 6L7.2 7.2L6 11.5L4.8 7.2L0.5 6L4.8 4.8L6 0.5Z"
                                fill="#F7F2E7"
                              />
                            </svg>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-1.5 -right-2.5 w-1.5 h-1.5 rounded-full bg-[#83D9D1] animate-spiritSparkle"
                            />
                          </>
                        )}
                        {isFocused && (
                          <span
                            aria-hidden="true"
                            className={`absolute -inset-2 rounded-full border border-dashed border-[#D4AC62]/75 ${
                              prefersReducedMotion ? '' : 'animate-spin [animation-duration:22s]'
                            }`}
                          />
                        )}
                        <EraMedallion
                          eraId={era.id}
                          size={isHere ? 62 : isFocused ? 56 : 48}
                          active={isFocused || isHere}
                          visited={isVisited}
                          className={`relative transition-transform duration-200 group-hover:scale-108 ${
                            !isVisited && !isFocused ? 'opacity-80 saturate-90' : ''
                          }`}
                        />

                        {isVisited && (
                          <span
                            title="Época explorada"
                            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#15363D] border border-[#83D9D1]/85 flex items-center justify-center text-[#83D9D1] shadow-md"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                          </span>
                        )}
                        {!isVisited && (
                          <span
                            title="Por descubrir"
                            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#101929] border border-[#5B7497] flex items-center justify-center text-[#B2C3DB]"
                          >
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>

                      {/* High-Legibility Label Anchored Above/Below Medallion Clear of Astral Arcs */}
                      <div
                        data-testid={`timeline-desktop-label-${era.id}`}
                        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[168px] px-2 py-1 rounded-lg bg-[#0A1323]/92 backdrop-blur-[2px] border border-[#83D9D1]/18 shadow-[0_4px_14px_rgba(4,9,20,0.86)] ${
                          placeLabelAbove ? 'bottom-full mb-2.5' : 'top-full mt-2.5'
                        }`}
                      >
                        <div
                          className={`font-mono text-xs font-medium tracking-wide leading-snug ${
                            isFocused || isVisited ? 'text-[#EBD08F]' : 'text-[#D4AC62]'
                          }`}
                        >
                          {ROMAN_NUMERALS[idx]} · {era.period}
                        </div>
                        <div
                          className={`font-serif font-bold text-[13px] lg:text-[14px] leading-snug mt-0.5 ${
                            isFocused
                              ? 'text-[#FFF9EC]'
                              : isVisited
                                ? 'text-[#EEF3FA]'
                                : 'text-[#C6D3E6]'
                          }`}
                        >
                          {era.name}
                        </div>
                        {isHere ? (
                          <div className="text-xs font-semibold text-[#83D9D1] mt-0.5 leading-tight">
                            Ubicación actual
                          </div>
                        ) : eraDone ? (
                          <div className="text-xs font-semibold text-[#6BBF9B] mt-0.5 leading-tight">
                            Completada
                          </div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Vertical Constellation Trajectory (zero horizontal scroll) */}
              <div className="md:hidden relative pl-4 space-y-3 py-1">
                <span
                  aria-hidden="true"
                  className="absolute left-[38px] top-6 bottom-6 w-px bg-gradient-to-b from-[#D4AC62]/65 via-[#B9ACDF]/65 to-[#83D9D1]/70"
                />
                {HISTORICAL_ERAS.map((era, idx) => {
                  const isFocused = era.id === focusedEra.id;
                  const isHere = era.id === currentEra.id;
                  const isVisited = visitedEraIds.includes(era.id);

                  return (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => handleSelectEra(era)}
                      className={`relative w-full text-left flex items-center gap-3.5 py-2 pr-3 rounded-xl transition-all min-h-[54px] ${
                        isFocused
                          ? 'bg-[#1D314E]/60'
                          : 'hover:bg-[#16253C]/45'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <EraMedallion
                          eraId={era.id}
                          size={44}
                          active={isFocused || isHere}
                          visited={isVisited}
                        />
                        {isVisited && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#15363D] border border-[#83D9D1] flex items-center justify-center text-[#83D9D1]">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs font-mono text-[#D4AC62]">
                          <span>{ROMAN_NUMERALS[idx]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#BCCCE0]">{era.period}</span>
                          {isHere && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#83D9D1] font-sans font-semibold">Actual</span>
                            </>
                          )}
                        </div>
                        <div
                          className={`font-serif font-bold text-sm leading-snug ${
                            isFocused ? 'text-[#FAF3E3]' : isVisited ? 'text-[#DCE5F2]' : 'text-[#B6C5D8]'
                          }`}
                        >
                          {era.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT ZONE: Open Cartographic Map Annotation (No Boxes Inside Boxes) */}
            <aside
              aria-label={`Anotación cartográfica de ${focusedEra.name}`}
              className="lg:border-l lg:border-[#83D9D1]/18 lg:pl-8 space-y-5"
            >
              {/* Era Kicker + Display Name */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-[#B9ACDF]">
                  <span className="text-[#D4AC62] font-semibold">{eraTheme.eraTag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{focusedEra.period}</span>
                </div>

                <div className="flex items-center gap-3.5">
                  <EraMedallion
                    eraId={focusedEra.id}
                    size={48}
                    active
                    visited={visitedEraIds.includes(focusedEra.id)}
                    className="shrink-0"
                  />
                  <h3 className="font-serif font-bold text-2xl sm:text-[26px] text-[#FAF3E3] leading-tight">
                    {focusedEra.name}
                  </h3>
                </div>
              </div>

              <p className="text-sm text-[#D8E2EE] leading-relaxed">
                {focusedEra.description}
              </p>

              {/* Hairline Editorial Breakdown (No Rectangular Cards) */}
              <div className="border-t border-[#83D9D1]/18 pt-4 space-y-3.5 text-xs sm:text-[13px]">
                <div>
                  <div className="font-serif font-bold text-[#83D9D1] mb-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Contexto dermatológico y entorno</span>
                  </div>
                  <p className="text-[#CBD8E8] leading-relaxed">
                    {focusedEra.visualIdentity}
                  </p>
                </div>

                <div>
                  <div className="font-serif font-bold text-[#E39C9A] mb-0.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Desafío de la época</span>
                  </div>
                  <p className="text-[#EED3D2] leading-relaxed">
                    {focusedEra.environmentChallenge}
                  </p>
                </div>
                <div>
                  <div className="font-serif font-bold text-[#D4AC62] mb-0.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Objetivo de la misión: {focusedEra.mission.title}</span>
                  </div>
                  <p className="text-[#E6EEF7] leading-relaxed">
                    {focusedEra.mission.objective}
                  </p>
                </div>
              </div>

              {/* Open Progress & Reward Strip */}
              <div className="border-t border-[#83D9D1]/18 pt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#C6D4E5] font-medium">
                    Descubiertos {discoveredCountForFocused}/{focusedEra.treatments.length} · Experimentados {testedCountForFocused}/{focusedEra.treatments.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5" aria-label={`Progreso ${progressPct}%`}>
                      {focusedEra.treatments.map((tr) => {
                        const done = testedTreatmentIds.includes(tr.id);
                        return (
                          <span
                            key={tr.id}
                            className={`w-2.5 h-2.5 rounded-full transition-all ${
                              done
                                ? missionDone
                                  ? 'bg-[#6BBF9B] shadow-[0_0_8px_rgba(107,191,155,0.65)]'
                                  : 'bg-[#83D9D1] shadow-[0_0_8px_rgba(131,217,209,0.55)]'
                                : 'border border-[#5A7294] bg-transparent'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono tabular-nums text-[#83D9D1] font-semibold">
                      {progressPct}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 text-[#D8E3F0]">
                    <HelpCircle className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" aria-hidden="true" />
                    <span>
                      Cuestionario:{' '}
                      <strong className={quizPassed ? 'text-[#6BBF9B]' : 'text-[#EBD08F]'}>
                        {quizPassed
                          ? `Aprobado${quizMeta ? ` (${quizMeta.bestScore}/${quizMeta.totalQuestions})` : ''}`
                          : 'Pendiente'}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[#D8E3F0]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#B9ACDF] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Insignia {focusedEra.badgeName}:{' '}
                      <strong className={badgeUnlocked ? 'text-[#6BBF9B]' : 'text-[#B6C5D8]'}>
                        {badgeUnlocked ? 'Obtenida' : 'Pendiente'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E8DFCE]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Award className="w-4 h-4 text-[#D4AC62] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Recompensa: <strong className="font-serif text-[#FAF3E3]">{focusedEra.mission.rewardTitle}</strong>{' '}
                      <span className="font-mono tabular-nums text-[#83D9D1]">(+{focusedEra.mission.bonusPoints} pts)</span>
                    </span>
                  </div>
                  <span
                    className={`font-semibold text-xs shrink-0 ${
                      eraFullyCompleted
                        ? 'text-[#6BBF9B]'
                        : missionDone
                          ? 'text-[#83D9D1]'
                          : 'text-[#B6C5D8]'
                    }`}
                  >
                    {eraFullyCompleted
                      ? '✓ Época completada'
                      : missionDone
                        ? 'Conseguida · falta quiz'
                        : 'Pendiente'}
                  </span>
                </div>
              </div>

              {/* Travel Portal CTA + Unboxed Secondary Actions */}
              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onSelectTravelEra(focusedEra);
                  }}
                  className={`w-full py-3 px-5 rounded-full text-xs sm:text-[13px] font-serif font-bold flex items-center justify-center gap-2 min-h-[46px] ${
                    isCurrentEra ? 'dt-btn-spirit' : 'dt-btn-primary'
                  }`}
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>
                    {isCurrentEra
                      ? `Permanecer en ${focusedEra.name}`
                      : `Activar travesía hacia ${focusedEra.name}`}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setActiveView('diario');
                    }}
                    className="font-serif font-bold text-[#D4AC62] hover:text-[#FAF3E3] underline decoration-[#D4AC62]/40 underline-offset-4 transition-colors flex items-center gap-1.5 min-h-[36px]"
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>Abrir Códice de {focusedEra.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onStartQuiz(focusedEra);
                    }}
                    className="font-medium text-[#83D9D1] hover:text-white underline decoration-[#83D9D1]/40 underline-offset-4 transition-colors flex items-center gap-1.5 min-h-[36px]"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>
                      {quizMeta
                        ? `Repetir Quiz (${quizMeta.bestScore}/${quizMeta.totalQuestions})`
                        : `Mini Quiz · ${focusedEra.badgeName}`}
                    </span>
                  </button>
                </div>

                {campaignProgress?.isCampaignCompleted && onOpenResults && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onClose();
                      onOpenResults();
                    }}
                    className="text-xs font-serif font-bold text-[#6BBF9B] hover:text-[#FAF3E3] underline underline-offset-4 transition-colors flex items-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Abrir Crónica Final de Campaña (100%)</span>
                  </button>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: DIARIO DE MISIONES — CÓDICE ABIERTO DEL MAESTRO ALQUIMIO
         ===================================================================== */}
      {activeView === 'diario' && (
        <div className="p-2 sm:p-4 bg-gradient-to-b from-[#0E1728] to-[#121F34]">
          {/* Bound Open Codex Spread (Full-height stretched left & right book pages + integrated central spine) */}
          <div className="relative rounded-2xl overflow-hidden shadow-[0_22px_50px_rgba(3,7,18,0.65)] border border-[#D4AC62]/30 grid grid-cols-1 md:grid-cols-[276px_1fr] md:items-stretch">
            {/* Integrated Central Book Spine & Bookmark Ribbon */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:flex flex-col items-center justify-between absolute top-0 bottom-0 left-[276px] -translate-x-1/2 w-8 z-20 dt-codex-spine"
            >
              <svg width="14" height="30" viewBox="0 0 14 30" fill="none" className="drop-shadow-sm">
                <path d="M2 0H12V28L7 22L2 28V0Z" fill="#D4AC62" />
                <path d="M4.5 0H9.5V22L7 19L4.5 22V0Z" fill="#83D9D1" fillOpacity="0.45" />
              </svg>
              <div className="flex flex-col gap-16 opacity-30 py-8">
                <span className="w-2.5 h-px bg-[#17243A]" />
                <span className="w-2.5 h-px bg-[#17243A]" />
                <span className="w-2.5 h-px bg-[#17243A]" />
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AC62]/45 mb-3" />
            </div>

            {/* LEFT BOOK PAGE: ÍNDICE DE DESCUBRIMIENTOS (Continuous Full-Height Paper) */}
            <aside
              className={`${codexLeftPageClass} p-5 sm:p-6 md:pr-8 flex flex-col justify-between ${
                mobileCodexPage === 'indice' ? 'flex' : 'hidden md:flex'
              }`}
              aria-label="Índice del códice"
            >
              <div className="md:sticky md:top-4 md:max-h-[calc(88dvh-10rem)] md:overflow-y-auto md:pr-1 space-y-5">
                {/* Chapter Switcher (Switch between the 5 eras without closing the Codex) */}
                <div className="pb-3.5 border-b border-current/12">
                  <div className="text-xs font-mono uppercase tracking-widest opacity-90 mb-2">
                    Capítulos de la Travesía
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    {HISTORICAL_ERAS.map((era, idx) => {
                      const isFocused = era.id === focusedEra.id;
                      const done = completedMissionEraIds.includes(era.id);
                      return (
                        <button
                          key={era.id}
                          type="button"
                          onClick={() => handleSelectEra(era)}
                          title={era.name}
                          aria-label={`Capítulo ${ROMAN_NUMERALS[idx]}: ${era.name}`}
                          aria-pressed={isFocused}
                          className={`relative px-2.5 py-1.5 rounded-lg font-serif font-bold text-xs transition-all min-h-[36px] flex items-center gap-1 ${
                            isFocused
                              ? 'bg-[#17243A] text-[#F2EADB] shadow-sm'
                              : 'opacity-90 hover:opacity-100 hover:bg-black/5'
                          }`}
                        >
                          <span>{ROMAN_NUMERALS[idx]}</span>
                          {done && (
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full ${
                                isFocused ? 'bg-[#83D9D1]' : 'bg-[#3D7F63]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Chapter Mission Intro directly typeset on the page */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono opacity-90">
                    <span>Capítulo {ROMAN_NUMERALS[focusedIdx]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{focusedEra.name}</span>
                  </div>
                  <h3 className={`font-serif font-bold text-base leading-snug ${eraTheme.titleColorClass}`}>
                    {focusedEra.mission.title}
                  </h3>
                  <p className="text-xs leading-relaxed opacity-95">
                    {focusedEra.mission.objective}
                  </p>

                  <div className="pt-1 flex items-center justify-between text-xs font-semibold">
                    <span className={missionDone ? 'text-[#1E543E]' : 'opacity-95'}>
                      {missionDone
                        ? '✓ Misión completada'
                        : `Progreso: ${testedCountForFocused}/${focusedEra.treatments.length}`}
                    </span>
                    <span className="font-mono opacity-90">+{focusedEra.mission.bonusPoints} pts</span>
                  </div>
                </div>

                {/* Vertical Illuminated Table of Contents with Connecting Line */}
                <div className="pt-2" role="listbox" aria-label="Prácticas de la época">
                  <div className="text-xs font-mono uppercase tracking-widest opacity-90 mb-3">
                    Índice de prácticas
                  </div>

                  <div className="relative pl-4 space-y-1.5">
                    <span
                      aria-hidden="true"
                      className="absolute left-[11px] top-3 bottom-3 w-px bg-current opacity-20"
                    />

                    {focusedEra.treatments.map((tr, trIdx) => {
                      const isSelected = selectedPractice?.id === tr.id;
                      const isTested = testedTreatmentIds.includes(tr.id);

                      return (
                        <button
                          key={tr.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            soundFx.playClick();
                            setSelectedTreatmentId(tr.id);
                            setMobileCodexPage('folio');
                            requestAnimationFrame(() => {
                              detailArticleRef.current?.scrollIntoView({
                                behavior: prefersReducedMotion ? 'auto' : 'smooth',
                                block: 'nearest',
                              });
                            });
                          }}
                          className={`relative w-full text-left py-2.5 pl-4 pr-2.5 rounded-lg transition-all flex items-start justify-between gap-2 min-h-[52px] ${
                            isSelected
                              ? 'bg-[#17243A]/9 text-[#111D30]'
                              : 'hover:bg-black/4 opacity-95 hover:opacity-100'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[9px] top-4 w-2.5 h-2.5 rounded-full border transition-transform ${
                              isSelected
                                ? 'scale-115 bg-[#17243A] border-[#D4AC62]'
                                : isTested
                                  ? 'bg-[#3D7F63] border-[#3D7F63]'
                                  : 'bg-[#F2EADB] border-current/45'
                            }`}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs font-mono opacity-95">
                              <span className="font-bold">0{trIdx + 1}</span>
                              <span aria-hidden="true">·</span>
                              <span className={tr.isHarmful ? 'text-[#8C2B29]' : 'text-[#1E543E]'}>
                                {tr.isHarmful ? 'Riesgo' : 'Compatible'}
                              </span>
                            </div>
                            <div
                              className={`font-serif text-[13px] leading-snug mt-0.5 break-words ${
                                isSelected ? 'font-bold underline decoration-[#D4AC62]/70 underline-offset-4' : 'font-semibold'
                              }`}
                            >
                              {tr.name}
                            </div>
                          </div>

                          {isTested && (
                            <CheckCircle2
                              className="w-4 h-4 text-[#28634B] shrink-0 mt-1"
                              aria-label="Analizado"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Left Page Discrete Folio Numbering */}
              <div className="hidden md:flex items-center justify-between pt-6 mt-6 text-xs font-mono opacity-90 select-none">
                <span>Folio {ROMAN_NUMERALS[focusedIdx]}</span>
                <span>pág. 1</span>
              </div>
            </aside>

            {/* RIGHT BOOK PAGE: PÁGINA PRINCIPAL & EXPEDIENTE EDITORIAL */}
            {selectedPractice && contextualLabels && (
              <article
                ref={detailArticleRef}
                className={`${codexRightPageClass} p-5 sm:p-8 md:pl-10 flex flex-col justify-between scroll-mt-5 ${
                  mobileCodexPage === 'folio' ? 'flex' : 'hidden md:flex'
                }`}
              >
                <div key={`${focusedEra.id}-${selectedPractice.id}`} className="animate-fadeIn">
                  {/* Mobile Page-Flip Navigation */}
                  <div className="md:hidden flex items-center justify-between pb-3 mb-4 border-b border-current/15 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setMobileCodexPage('indice');
                      }}
                      className="font-serif font-bold flex items-center gap-1.5 text-[#17243A] min-h-[38px]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Índice ({focusedEra.name})</span>
                    </button>
                    <span className="font-mono text-xs opacity-90">
                      {ROMAN_NUMERALS[focusedIdx]} · {focusedEra.treatments.findIndex((t) => t.id === selectedPractice.id) + 1}/{focusedEra.treatments.length}
                    </span>
                  </div>

                  {/* Editorial Folio Masthead */}
                  <header className={`pb-5 border-b ${eraTheme.headerStripClass}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono opacity-95">
                          <EraArchiveSeal eraId={focusedEra.id} isHarmful={selectedPractice.isHarmful} />
                          <span aria-hidden="true" className="opacity-70">·</span>
                          <span className="tabular-nums">{focusedEra.period}</span>
                        </div>

                        <h4 className={`font-serif font-bold text-xl sm:text-2xl leading-tight break-words ${eraTheme.titleColorClass}`}>
                          {selectedPractice.name}
                        </h4>

                        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs font-semibold">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              selectedPractice.isHarmful ? 'text-[#8A2626]' : 'text-[#1E543E]'
                            }`}
                          >
                            {selectedPractice.isHarmful ? (
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {selectedPractice.isHarmful ? 'Práctica nociva documentada' : 'Uso compatible'}
                            </span>
                          </span>
                          <span aria-hidden="true" className="opacity-65">·</span>
                          <span className="text-xs font-normal opacity-90">
                            Recompensa: {focusedEra.mission.rewardTitle}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 flex flex-col items-center gap-1.5">
                        <HistoricalSpecimenIllustration
                          eraId={focusedEra.id}
                          liquidColor={selectedPractice.liquidColor}
                          isHarmful={selectedPractice.isHarmful}
                          size={72}
                        />
                        {eraTheme.isScientificModern ? (
                          <span className="inline-flex items-center gap-1 text-xs font-mono text-[#29475A]">
                            <Atom className="w-3 h-3" aria-hidden="true" />
                            <span>{isSiglo20 ? 'Archivo' : 'Clínico'}</span>
                          </span>
                        ) : (
                          <EraMedallion eraId={focusedEra.id} size={28} active visited />
                        )}
                      </div>
                    </div>
                  </header>

                  {/* Real Data-Backed Visual Diagrams (Negative-Space Separation — No Heavy Lines) */}
                  <div className="space-y-6 mt-6 text-[13px] sm:text-sm leading-relaxed">
                    {testedTreatmentIds.includes(selectedPractice.id) &&
                      Object.keys(selectedPractice.deltaState).length > 0 && (
                        <section className="space-y-2.5">
                          <h5 className={eraTheme.labelClass}>
                            Impacto fisiológico observado
                          </h5>
                          <SkinImpactDiagram delta={selectedPractice.deltaState} />
                        </section>
                      )}

                    {contextualLabels.usesModernFormulation ? (
                      <section className="space-y-2.5">
                        <h5 className={eraTheme.labelClass}>Componentes y formulación</h5>
                        <FormulationArchitectureDiagram
                          materialsUsed={selectedPractice.materialsUsed}
                          isHarmful={selectedPractice.isHarmful}
                          eraId={focusedEra.id}
                        />
                        <p className={`${eraTheme.bodyColorClass} opacity-95`}>
                          <strong className="font-semibold">Formulación: </strong>
                          {selectedPractice.historicalPreparation}
                        </p>
                      </section>
                    ) : (
                      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7">
                        <div>
                          <h5 className={`${eraTheme.labelClass} mb-1.5`}>Materiales</h5>
                          <p className={`${eraTheme.bodyColorClass} font-medium`}>
                            {selectedPractice.materialsUsed.join(' · ')}
                          </p>
                        </div>
                        <div>
                          <h5 className={`${eraTheme.labelClass} mb-1.5`}>Preparación</h5>
                          <p className={`${eraTheme.bodyColorClass} opacity-95`}>
                            {selectedPractice.historicalPreparation}
                          </p>
                        </div>
                      </section>
                    )}

                    {/* Editorial Pull-Quote */}
                    <section>
                      <h5 className={`${eraTheme.labelClass} mb-1.5`}>{contextualLabels.useHeading}</h5>
                      <blockquote className="pl-1 font-serif italic text-[14px] sm:text-[15px] leading-relaxed opacity-95">
                        <span aria-hidden="true" className="text-[#6D440A] mr-1.5 font-sans not-italic">✦</span>
                        {selectedPractice.attributedUse}
                      </blockquote>
                    </section>

                    {/* Open Guided Explanation Only After Applying */}
                    {testedTreatmentIds.includes(selectedPractice.id) ? (
                      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7">
                        <div>
                          <h5 className={`${eraTheme.labelClass} mb-1.5`}>
                            El Maestro Alquimio te explica
                          </h5>
                          <p className="text-[#163242] leading-relaxed font-medium">
                            {selectedPractice.maestroNote}
                          </p>
                        </div>

                        <div className="sm:border-l sm:border-current/12 sm:pl-6">
                          <h5 className={`${eraTheme.labelClass} mb-1.5`}>Qué nota la piel</h5>
                          {selectedPractice.dangerDetail ? (
                            <p className="text-[#782424] leading-relaxed font-medium">
                              {selectedPractice.dangerDetail}
                            </p>
                          ) : (
                            <p className="text-[#1E4D39] leading-relaxed">
                              No provoca daños graves si se aplica como se indica; observa siempre cómo responde tu piel.
                            </p>
                          )}
                        </div>
                      </section>
                    ) : (
                      <section className="border-l-2 border-[#83D9D1]/60 pl-3.5 py-1">
                        <h5 className={`${eraTheme.labelClass} mb-1`}>
                          El Maestro Alquimio te explica
                        </h5>
                        <p className={`${eraTheme.bodyColorClass} text-xs sm:text-[13px] opacity-95`}>
                          Aplica primero esta práctica en el estante del laboratorio 3D para descubrir qué le pasa realmente a la piel.
                        </p>
                      </section>
                    )}

                    {/* Editorial Marginalia Annotation */}
                    <section className="border-l-2 border-[#D4AC62]/50 pl-3.5 py-0.5">
                      <h5 className={`${eraTheme.labelClass} mb-1`}>Marginalia · Precauciones de archivo</h5>
                      <p className={`${eraTheme.bodyColorClass} text-xs sm:text-[13px] opacity-95 italic`}>
                        {focusedEra.mission.educationalNote}
                      </p>
                    </section>
                  </div>
                </div>

                {/* Open Book Folio Footer + Page Number */}
                <footer className={`pt-4 mt-7 border-t ${eraTheme.headerStripClass} flex flex-wrap items-center justify-between gap-3`}>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium opacity-95">
                    <span className="flex items-center gap-1.5">
                      {testedTreatmentIds.includes(selectedPractice.id) ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#28634B]" aria-hidden="true" />
                          <span className="text-[#1E543E] font-semibold">
                            Ya simulado en el laboratorio
                          </span>
                        </>
                      ) : (
                        <>
                          <FlaskConical className="w-4 h-4 text-[#29475A]" aria-hidden="true" />
                          <span>Pendiente de probar en el estante 3D</span>
                        </>
                      )}
                    </span>
                    <span className="hidden sm:inline font-mono text-xs opacity-90">
                      · pág. 2
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onStartQuiz(focusedEra);
                      }}
                      className="text-xs font-serif font-bold text-[#29475A] hover:text-[#17243A] underline underline-offset-4 px-2 py-2"
                    >
                      Mini Quiz
                    </button>

                    {onInspectTreatmentInLab && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          onInspectTreatmentInLab(focusedEra, selectedPractice.id);
                        }}
                        className="dt-btn-primary py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver en estante 3D</span>
                      </button>
                    )}
                  </div>
                </footer>
              </article>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: RESUMEN HISTÓRICO Y CIENCIA — COMPOSICIÓN EDITORIAL ABIERTA
         ===================================================================== */}
      {activeView === 'resumen' && (
        <div key={focusedEra.id} className="px-6 sm:px-10 py-6 sm:py-8 space-y-8 animate-fadeIn">
          {/* Era Header with Floating Medallion & Chapter Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#83D9D1]/20">
            <div className="flex items-center gap-4">
              <EraMedallion
                eraId={focusedEra.id}
                size={54}
                active
                visited={visitedEraIds.includes(focusedEra.id)}
              />
              <div>
                <div className="text-xs font-mono text-[#83D9D1]">
                  {focusedEra.period} · {eraTheme.eraTag}
                </div>
                <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#FAF3E3]">
                  {focusedEra.name}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {HISTORICAL_ERAS.map((era, idx) => (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => handleSelectEra(era)}
                  aria-label={`Ver resumen de ${era.name}`}
                  aria-pressed={era.id === focusedEra.id}
                  className={`px-2.5 py-1.5 rounded-lg font-serif font-bold text-xs transition-colors min-h-[36px] ${
                    era.id === focusedEra.id
                      ? 'bg-[#D4AC62] text-[#141C2C]'
                      : 'text-[#B6C5D8] hover:text-white'
                  }`}
                >
                  {ROMAN_NUMERALS[idx]}
                </button>
              ))}
            </div>
          </div>

          {/* Open Two-Column Balance (Zero nested boxes!) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
            <div className="space-y-2">
              <div className="font-serif font-bold text-base text-[#83D9D1] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6BBF9B]" aria-hidden="true" />
                <span>Qué ayudó a la piel</span>
              </div>
              <p className="text-sm text-[#D8EAE6] leading-relaxed">
                {focusedEra.summary.helped}
              </p>
            </div>

            <div className="space-y-2 md:border-l md:border-[#83D9D1]/18 md:pl-8">
              <div className="font-serif font-bold text-base text-[#E39C9A] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#E39C9A]" aria-hidden="true" />
                <span>Qué dañó la barrera cutánea</span>
              </div>
              <p className="text-sm text-[#F0D5D4] leading-relaxed">
                {focusedEra.summary.harmed}
              </p>
            </div>
          </div>

          {/* Center Editorial Pull-Quote with Delicate Spirit Filigree */}
          <blockquote className="py-5 border-y border-[#B9ACDF]/20 text-center max-w-2xl mx-auto space-y-2.5">
            <div className="flex flex-col items-center gap-1.5">
              <SpiritAmbientFiligree />
              <div className="text-xs font-serif font-bold uppercase tracking-widest text-[#B9ACDF] flex items-center justify-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#83D9D1]" aria-hidden="true" />
                <span>Lección científica de {focusedEra.name}</span>
              </div>
            </div>
            <p className="font-serif italic text-base sm:text-lg text-[#FAF3E3] leading-relaxed">
              &ldquo;{focusedEra.summary.scientificLesson}&rdquo;
            </p>
          </blockquote>

          {/* Quiet Colophon: Badge Relic + Caution Note */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#C6D4E5]">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-11 h-11 rounded-full bg-[#192A45] border border-[#D4AC62]/65 flex items-center justify-center text-xl shrink-0">
                {focusedEra.badgeIcon}
              </span>
              <div>
                <div className="font-serif font-bold text-sm text-[#FAF3E3]">
                  Insignia: {focusedEra.badgeName}
                </div>
                <div className={badgeUnlocked ? 'text-[#6BBF9B] font-semibold' : 'text-[#B6C5D8]'}>
                  {badgeUnlocked
                    ? '✓ Sello desbloqueado en tu cámara de insignias'
                    : 'Aprueba el Mini Quiz (2/3 aciertos) para desbloquearla'}
                </div>
              </div>
            </div>

            <p className="sm:max-w-sm text-[#B9ACDF] italic leading-relaxed">
              {focusedEra.mission.educationalNote}
            </p>
          </div>

          {evolutionState && evolutionState.eraRecords[focusedEra.id] && (
            <div className="pt-3 border-t border-[#83D9D1]/14 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#B7C9DE]">
              <span>
                Huella en tu piel ({focusedEra.name}):{' '}
                {evolutionState.eraRecords[focusedEra.id].practicesCount} pruebas registradas
              </span>
              <span className="flex items-center gap-3">
                <span className="text-[#D4AC62]">+{evolutionState.eraRecords[focusedEra.id].uvGain} UV</span>
                <span className="text-[#E39C9A]">+{evolutionState.eraRecords[focusedEra.id].toxicGain} Tóx.</span>
                <span className="text-[#6BBF9B]">+{evolutionState.eraRecords[focusedEra.id].careGain} Cuid.</span>
              </span>
            </div>
          )}
        </div>
      )}
    </AlchemicalModalShell>
  );
};
