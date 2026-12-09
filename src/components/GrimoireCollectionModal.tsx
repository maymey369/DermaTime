/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  MODERN_MYTHS,
  HISTORICAL_ERAS,
  ERA_QUIZ_QUESTION_COUNT,
  MYTHS_QUIZ_QUESTION_COUNT,
  ROUTINE_QUIZ_QUESTION_COUNT,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
} from '../data/skincareData';
import { ALL_BADGES } from './BadgesModal';
import { IngredientFlipCard } from './IngredientFlipCard';
import { CampaignProgressSummary, EraQuizMeta } from '../utils/campaignProgress';
import { soundFx } from '../utils/audio';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { EraMedallion } from './ui/EraMedallion';
import {
  BookOpen,
  Sparkles,
  AlertTriangle,
  RotateCw,
  Search,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Award,
  Clock,
  Lock,
} from 'lucide-react';

type GrimoireTab = 'ingredientes' | 'mitos' | 'epocas' | 'logros';

interface GrimoireCollectionModalProps {
  discoveredIngredientIds: string[];
  appliedIngredientIds?: string[];
  testedMythIds: string[];
  investigatedMythIds?: string[];
  appliedMythReplacementIds?: string[];
  visitedEraIds?: string[];
  testedTreatmentIds?: string[];
  completedMissionEraIds?: string[];
  unlockedBadgeIds?: string[];
  unlockedRewards?: string[];
  quizResults?: Record<string, EraQuizMeta>;
  campaignProgress?: CampaignProgressSummary;
  onAddToFlask?: (ingredient: RoutineIngredient) => void;
  flaskIngredientIds?: string[];
  onClose: () => void;
}

export const GrimoireCollectionModal: React.FC<GrimoireCollectionModalProps> = ({
  discoveredIngredientIds,
  appliedIngredientIds = [],
  testedMythIds,
  investigatedMythIds = [],
  appliedMythReplacementIds = [],
  visitedEraIds = [],
  testedTreatmentIds = [],
  completedMissionEraIds = [],
  unlockedBadgeIds = [],
  unlockedRewards = [],
  quizResults = {},
  campaignProgress,
  onAddToFlask,
  flaskIngredientIds = [],
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GrimoireTab>('ingredientes');
  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId | 'todas'>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [flippedMythIds, setFlippedMythIds] = useState<string[]>([]);

  const discoveredIngSet = new Set(discoveredIngredientIds);
  const appliedIngSet = new Set(appliedIngredientIds);
  const testedMythSet = new Set(testedMythIds);
  const investigatedMythSet = new Set(investigatedMythIds);
  const replacementMythSet = new Set(appliedMythReplacementIds);
  const visitedEraSet = new Set(visitedEraIds);
  const testedTrSet = new Set(testedTreatmentIds);
  const missionDoneSet = new Set(completedMissionEraIds);
  const unlockedBadgeSet = new Set(unlockedBadgeIds);
  const rewardSet = new Set(unlockedRewards);

  const toggleMythFlip = (id: string) => {
    soundFx.playClick();
    setFlippedMythIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredIngredients = DETAILED_INGREDIENTS.filter((ing) => {
    const matchesFamily = selectedFamily === 'todas' || ing.family === selectedFamily;
    const matchesSearch =
      !searchQuery.trim() ||
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ing.whatItDoes.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFamily && matchesSearch;
  });

  const discoveredCount = DETAILED_INGREDIENTS.filter(
    (i) => discoveredIngSet.has(i.id) || appliedIngSet.has(i.id)
  ).length;
  const experimentedCount = DETAILED_INGREDIENTS.filter((i) => appliedIngSet.has(i.id)).length;
  const testedMythCount = MODERN_MYTHS.filter(
    (m) => testedMythSet.has(m.id) || investigatedMythSet.has(m.id)
  ).length;
  const replacementCount = MODERN_MYTHS.filter((m) => replacementMythSet.has(m.id)).length;
  const completedEraCount = HISTORICAL_ERAS.filter(
    (e) =>
      (missionDoneSet.has(e.id) || e.treatments.every((t) => testedTrSet.has(t.id))) &&
      Boolean(quizResults[e.id]?.passed || unlockedBadgeSet.has(e.badgeId))
  ).length;
  const unlockedBadgeCount = ALL_BADGES.filter((b) => unlockedBadgeSet.has(b.id)).length;

  const headerStatText =
    activeTab === 'ingredientes'
      ? `Descubiertos ${discoveredCount}/${DETAILED_INGREDIENTS.length} · Experimentados ${experimentedCount}/${DETAILED_INGREDIENTS.length}`
      : activeTab === 'mitos'
        ? `Analizados ${testedMythCount}/${MODERN_MYTHS.length} · Alternativas ${replacementCount}/${MODERN_MYTHS.length}`
        : activeTab === 'epocas'
          ? `Épocas completadas ${completedEraCount}/${HISTORICAL_ERAS.length} · Prácticas ${testedTrSet.size}/20`
          : `Insignias ${unlockedBadgeCount}/${ALL_BADGES.length}${campaignProgress ? ` · Campaña ${campaignProgress.percent}%` : ''}`;

  const quizEntries = [
    ...HISTORICAL_ERAS.map((era) => {
      const rec = quizResults[era.id];
      const passed = Boolean(rec?.passed || unlockedBadgeSet.has(era.badgeId));
      return {
        id: era.id,
        title: `Mini Quiz · ${era.name}`,
        badgeName: era.badgeName,
        passed,
        bestScore: rec?.bestScore ?? null,
        totalQuestions: rec?.totalQuestions ?? ERA_QUIZ_QUESTION_COUNT,
      };
    }),
    {
      id: 'mitos',
      title: 'Mini Quiz · Detector de Tendencias',
      badgeName: 'Detector de Tendencias',
      passed: Boolean(quizResults.mitos?.passed || unlockedBadgeSet.has('cazador_mitos')),
      bestScore: quizResults.mitos?.bestScore ?? null,
      totalQuestions: quizResults.mitos?.totalQuestions ?? MYTHS_QUIZ_QUESTION_COUNT,
    },
    {
      id: 'rutina',
      title: 'Desafío · Maestro Formulador',
      badgeName: 'Maestro Formulador',
      passed: Boolean(quizResults.rutina?.passed || unlockedBadgeSet.has('maestro_formulador')),
      bestScore: quizResults.rutina?.bestScore ?? null,
      totalQuestions: quizResults.rutina?.totalQuestions ?? ROUTINE_QUIZ_QUESTION_COUNT,
    },
  ];

  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title="Grimorio Alquímico de la Piel"
      subtitle="Archivo central de activos, épocas históricas, tendencias virales, insignias y cuestionarios"
      headerIcon={<BookOpen className="w-5 h-5" />}
      headerExtra={
        <div className="hidden md:block text-xs font-mono tabular-nums text-[#83D9D1] pr-1">
          {headerStatText}
        </div>
      }
      maxWidthClass="max-w-4xl"
      surfaceVariant="wood"
      bodyClassName="p-0 flex flex-col"
      closeLabel="Cerrar grimorio"
    >
      {/* Typographic Mode Navigation (No Capsule Boxes) */}
      <div className="px-5 sm:px-7 border-b border-[#83D9D1]/18 bg-[#0E1728]/78 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Secciones del grimorio" className="flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-none">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ingredientes'}
            onClick={() => {
              setActiveTab('ingredientes');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'ingredientes'
                ? 'text-[#FAF3E3]'
                : 'text-[#B6C5D8] hover:text-white'
            }`}
          >
            <Sparkles aria-hidden="true" className={`w-3.5 h-3.5 ${activeTab === 'ingredientes' ? 'text-[#83D9D1]' : 'opacity-85'}`} />
            <span>Activos ({DETAILED_INGREDIENTS.length})</span>
            {activeTab === 'ingredientes' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D4AC62] via-[#83D9D1] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'epocas'}
            onClick={() => {
              setActiveTab('epocas');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'epocas'
                ? 'text-[#FAF3E3]'
                : 'text-[#B6C5D8] hover:text-white'
            }`}
          >
            <Compass aria-hidden="true" className={`w-3.5 h-3.5 ${activeTab === 'epocas' ? 'text-[#D4AC62]' : 'opacity-85'}`} />
            <span>Épocas ({HISTORICAL_ERAS.length})</span>
            {activeTab === 'epocas' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D4AC62] via-[#83D9D1] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mitos'}
            onClick={() => {
              setActiveTab('mitos');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'mitos'
                ? 'text-[#FAF3E3]'
                : 'text-[#B6C5D8] hover:text-white'
            }`}
          >
            <AlertTriangle aria-hidden="true" className={`w-3.5 h-3.5 ${activeTab === 'mitos' ? 'text-[#E39C9A]' : 'opacity-85'}`} />
            <span>Tendencias ({MODERN_MYTHS.length})</span>
            {activeTab === 'mitos' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#E39C9A] via-[#B9ACDF] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'logros'}
            onClick={() => {
              setActiveTab('logros');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'logros'
                ? 'text-[#FAF3E3]'
                : 'text-[#B6C5D8] hover:text-white'
            }`}
          >
            <Award aria-hidden="true" className={`w-3.5 h-3.5 ${activeTab === 'logros' ? 'text-[#B9ACDF]' : 'opacity-85'}`} />
            <span>Insignias y Quizzes</span>
            {activeTab === 'logros' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#B9ACDF] via-[#83D9D1] to-transparent"
              />
            )}
          </button>
        </div>

        <span className="md:hidden text-xs font-mono tabular-nums text-[#83D9D1]">
          {headerStatText}
        </span>
      </div>

      {/* Open Search & Chemical Family Filter Bar */}
      {activeTab === 'ingredientes' && (
        <div className="px-5 sm:px-7 py-4 border-b border-[#83D9D1]/16 space-y-3">
          <div className="relative max-w-md">
            <Search aria-hidden="true" className="w-4 h-4 text-[#83D9D1] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Buscar principio activo o función"
              placeholder="Buscar principio activo o función..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-[#F2EADB] placeholder:text-[#A9BACF] pl-6 pr-3 py-1.5 border-b border-[#83D9D1]/28 focus:outline-none focus:border-[#83D9D1]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setSelectedFamily('todas');
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all min-h-[32px] ${
                selectedFamily === 'todas'
                  ? 'dt-btn-primary font-bold'
                  : 'text-[#C6D4E5] hover:text-white hover:bg-[#1E314D]/60'
              }`}
            >
              Todas las familias
            </button>

            {Object.values(CHEMICAL_FAMILIES).map((fam) => (
              <button
                type="button"
                key={fam.id}
                onClick={() => {
                  soundFx.playClick();
                  setSelectedFamily(fam.id);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all min-h-[32px] ${
                  selectedFamily === fam.id
                    ? 'bg-[#29475A] text-[#FAF3E3] font-semibold ring-1 ring-[#83D9D1]/70'
                    : 'text-[#C6D4E5] hover:text-white hover:bg-[#1E314D]/60'
                }`}
              >
                <span aria-hidden="true">{fam.icon}</span>
                <span>{fam.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cards & Chronicle Showcase */}
      <div className="p-5 sm:p-7">
        {activeTab === 'ingredientes' && (
          filteredIngredients.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredIngredients.map((ing) => {
                const status = appliedIngSet.has(ing.id)
                  ? 'experimentado'
                  : discoveredIngSet.has(ing.id)
                    ? 'descubierto'
                    : 'pendiente';
                return (
                  <IngredientFlipCard
                    key={ing.id}
                    ingredient={ing}
                    onAddToFlask={onAddToFlask}
                    isInFlask={flaskIngredientIds.includes(ing.id)}
                    status={status}
                  />
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[#B7C6DA]">
              No se encontraron activos que coincidan con &ldquo;{searchQuery}&rdquo;.
            </div>
          )
        )}

        {activeTab === 'epocas' && (
          <div className="divide-y divide-[#83D9D1]/18">
            {HISTORICAL_ERAS.map((era) => {
              const isVisited = visitedEraSet.has(era.id);
              const testedInEra = era.treatments.filter((t) => testedTrSet.has(t.id)).length;
              const missionDone = missionDoneSet.has(era.id) || testedInEra >= era.treatments.length;
              const quizMeta = quizResults[era.id];
              const badgeEarned = unlockedBadgeSet.has(era.badgeId);
              const quizPassed = Boolean(quizMeta?.passed || badgeEarned);
              const rewardEarned = rewardSet.has(era.mission.rewardTitle) || missionDone;
              const eraCompleted = missionDone && quizPassed;

              return (
                <section key={era.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <EraMedallion eraId={era.id} size={36} visited={isVisited} active={eraCompleted} />
                      <div>
                        <div className="text-xs font-mono text-[#B6C5D8]">{era.period}</div>
                        <h3 className="font-serif font-bold text-base sm:text-lg text-[#FAF3E3]">
                          {era.name}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <span
                        className={
                          eraCompleted
                            ? 'text-[#6BBF9B]'
                            : isVisited || testedInEra > 0
                              ? 'text-[#83D9D1]'
                              : 'text-[#B6C5D8]'
                        }
                      >
                        {eraCompleted
                          ? '✓ Completada'
                          : isVisited || testedInEra > 0
                            ? 'Descubierta · en progreso'
                            : 'Pendiente'}
                      </span>
                      <span aria-hidden="true" className="text-[#83D9D1]/35">·</span>
                      <span className="font-mono text-[#D4AC62]">
                        {testedInEra}/{era.treatments.length} experimentados
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#D5E1EE] leading-relaxed">
                    <strong className="text-[#D4AC62] font-serif">Misión ({era.mission.title}):</strong>{' '}
                    {era.mission.objective}
                  </p>

                  {/* 4 Historical Treatments */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-1 text-xs">
                    {era.treatments.map((tr) => {
                      const tested = testedTrSet.has(tr.id);
                      const statusLabel = tested
                        ? 'Experimentado'
                        : isVisited
                          ? 'Descubierto'
                          : 'Pendiente';
                      return (
                        <div
                          key={tr.id}
                          className="flex items-center justify-between gap-2 py-1 border-b border-[#83D9D1]/10"
                        >
                          <span className="text-[#E6EEF7] truncate">{tr.name}</span>
                          <span
                            className={`font-mono text-xs shrink-0 ${
                              tested
                                ? 'text-[#6BBF9B]'
                                : isVisited
                                  ? 'text-[#83D9D1]'
                                  : 'text-[#A9BACF]'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Era Quiz, Badge & Reward Status Row */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-[#C6D4E5]">
                    <span>
                      Cuestionario:{' '}
                      <strong className={quizPassed ? 'text-[#6BBF9B]' : 'text-[#EBD08F]'}>
                        {quizPassed
                          ? `Aprobado${quizMeta ? ` (${quizMeta.bestScore}/${quizMeta.totalQuestions})` : ''}`
                          : 'Pendiente'}
                      </strong>
                    </span>
                    <span>
                      Insignia {era.badgeName}:{' '}
                      <strong className={badgeEarned ? 'text-[#6BBF9B]' : 'text-[#B6C5D8]'}>
                        {badgeEarned ? 'Obtenida' : 'Pendiente'}
                      </strong>
                    </span>
                    <span>
                      Recompensa ({era.mission.rewardTitle}):{' '}
                      <strong className={rewardEarned ? 'text-[#D4AC62]' : 'text-[#B6C5D8]'}>
                        {rewardEarned ? 'Conseguida' : 'Pendiente'}
                      </strong>
                    </span>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {activeTab === 'mitos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MODERN_MYTHS.map((myth) => {
              const isFlipped = flippedMythIds.includes(myth.id);
              const isMythTested = testedMythSet.has(myth.id) || investigatedMythSet.has(myth.id);
              const isReplacementApplied = replacementMythSet.has(myth.id);
              const mythStatus =
                isMythTested && isReplacementApplied
                  ? 'Completado'
                  : isMythTested
                    ? 'Analizada'
                    : 'Pendiente';

              return (
                <div key={myth.id} className="perspective-1000 w-full min-h-[326px] select-none">
                  <div
                    className={`relative w-full h-full duration-300 transform-style-3d transition-transform ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    <article className="w-full h-full backface-hidden rounded-2xl bg-[#162238]/95 border border-[#D98583]/38 shadow-lg p-5 flex flex-col justify-between text-[#F2EADB]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#D98583]/22">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#83D9D1] shrink-0">
                            <AlertTriangle aria-hidden="true" className="w-3.5 h-3.5 text-[#E39C9A]" />
                            <span>{myth.creatorHandle} · {myth.likesCount.replace(' me gusta', '')}</span>
                          </span>
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                                mythStatus === 'Completado'
                                  ? 'text-[#6BBF9B]'
                                  : mythStatus === 'Analizada'
                                    ? 'text-[#83D9D1]'
                                    : 'text-[#B6C5D8]'
                              }`}
                            >
                              {mythStatus !== 'Pendiente' ? (
                                <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5" />
                              ) : (
                                <Clock aria-hidden="true" className="w-3.5 h-3.5" />
                              )}
                              <span>{mythStatus}</span>
                            </span>
                            {isReplacementApplied && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#83D9D1] shrink-0">
                                <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                                <span>Alternativa</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="font-serif font-bold text-base sm:text-lg text-[#FAF3E3] leading-snug">
                          {myth.viralTitle}
                        </h3>

                        <blockquote className="font-serif italic text-xs sm:text-[13px] text-[#D8E3F0] leading-relaxed">
                          &ldquo;{myth.claim}&rdquo;
                        </blockquote>

                        <p className="pt-2 border-t border-[#D98583]/18 text-xs text-[#EBD08F] leading-relaxed">
                          <strong className="text-[#D4AC62]">Origen ({myth.historicalOrigin.era}):</strong>{' '}
                          {myth.historicalOrigin.summary}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-[#83D9D1]/18 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#B9ACDF] truncate">{myth.ingredient}</span>
                        <button
                          type="button"
                          aria-expanded={isFlipped}
                          onClick={() => toggleMythFlip(myth.id)}
                          className="dt-btn-primary py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[38px] shrink-0"
                        >
                          <RotateCw aria-hidden="true" className="w-3.5 h-3.5" />
                          <span>Ver veredicto</span>
                        </button>
                      </div>
                    </article>

                    <article className="w-full h-full backface-hidden rotate-y-180 absolute inset-0 rounded-2xl dt-dossier-surface border border-[#83D9D1]/45 shadow-lg p-5 flex flex-col justify-between text-[#162635]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between pb-2.5 border-b border-[#5D7E96]/22">
                          <span className="font-serif font-bold text-xs sm:text-sm text-[#1E543E] flex items-center gap-1.5">
                            <ShieldCheck aria-hidden="true" className="w-4 h-4 text-[#2E6E58]" />
                            <span>Sustituto dermatológico</span>
                          </span>
                          <button
                            type="button"
                            aria-expanded={isFlipped}
                            onClick={() => toggleMythFlip(myth.id)}
                            className="text-xs font-semibold text-[#29475A] hover:text-[#17243A] flex items-center gap-1"
                          >
                            <RotateCw aria-hidden="true" className="w-3 h-3" />
                            <span>Frente</span>
                          </button>
                        </div>

                        <p className="text-xs sm:text-[13px] text-[#213544] leading-relaxed">
                          {myth.scientificExplanation}
                        </p>

                        <div className="pt-2.5 border-t border-[#5D7E96]/18 text-xs text-[#194231] space-y-0.5">
                          <div className="flex items-center justify-between gap-2 font-serif font-bold text-[#1D543D]">
                            <span>Reemplazo seguro: {myth.safeReplacement.ingredient}</span>
                            {isReplacementApplied && (
                              <span className="text-xs font-sans font-semibold text-[#175B49]">
                                ✓ Aplicada
                              </span>
                            )}
                          </div>
                          <p className="leading-snug">{myth.safeReplacement.why}</p>
                        </div>

                        <p className="text-xs text-[#29475A] italic">
                          ✦ &ldquo;{myth.curiousFact}&rdquo;
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#5D7E96]/20 flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleMythFlip(myth.id)}
                          className="text-xs font-serif font-bold text-[#29475A] hover:text-[#17243A] underline underline-offset-4 py-1"
                        >
                          Voltear al frente
                        </button>
                      </div>
                    </article>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'logros' && (
          <div className="space-y-7">
            {campaignProgress && (
              <section className="pb-5 border-b border-[#83D9D1]/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif font-bold text-base text-[#FAF3E3]">
                    Resumen de progreso de la aventura
                  </h3>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#D4AC62]">
                    {campaignProgress.percent}% completado
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-[#B6C5D8]">Épocas completadas</div>
                    <div className="font-mono text-base font-bold text-[#FAF3E3]">
                      {campaignProgress.completedErasCount}/{HISTORICAL_ERAS.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#B6C5D8]">Misiones históricas</div>
                    <div className="font-mono text-base font-bold text-[#83D9D1]">
                      {campaignProgress.completedMissionsCount}/{HISTORICAL_ERAS.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#B6C5D8]">Tendencias y alternativas</div>
                    <div className="font-mono text-base font-bold text-[#6BBF9B]">
                      {campaignProgress.mythsTestedCount}/{campaignProgress.totalMythsCount} ·{' '}
                      {campaignProgress.mythsReplacementsCount}/{campaignProgress.totalMythsCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#B6C5D8]">Activos experimentados</div>
                    <div className="font-mono text-base font-bold text-[#B9ACDF]">
                      {campaignProgress.experimentedIngredientsCount}/{campaignProgress.totalIngredientsCount}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#C6D5E6]">
                  <strong className="text-[#D4AC62]">Siguiente objetivo:</strong>{' '}
                  {campaignProgress.nextPendingObjective}
                </p>
              </section>
            )}

            {/* Badges List */}
            <section className="space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#FAF3E3] pb-2 border-b border-[#83D9D1]/18">
                Insignias ({unlockedBadgeCount}/{ALL_BADGES.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ALL_BADGES.map((badge) => {
                  const earned = unlockedBadgeSet.has(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className="flex items-start gap-3 pb-3 border-b border-[#83D9D1]/12 text-xs"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-10 h-10 rounded-full border flex items-center justify-center text-lg shrink-0 ${
                          earned
                            ? 'bg-[#1C3352] border-[#D4AC62]'
                            : 'bg-[#101A2C] border-[#384E6D]/70 grayscale opacity-55'
                        }`}
                      >
                        {badge.icon}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif font-bold text-sm text-[#FAF3E3] truncate">
                            {badge.name}
                          </span>
                          <span
                            className={`text-xs font-semibold shrink-0 flex items-center gap-1 ${
                              earned ? 'text-[#6BBF9B]' : 'text-[#B6C5D8]'
                            }`}
                          >
                            {earned ? (
                              <>
                                <CheckCircle2 aria-hidden="true" className="w-3 h-3" />
                                <span>Obtenida</span>
                              </>
                            ) : (
                              <>
                                <Lock aria-hidden="true" className="w-3 h-3" />
                                <span>Pendiente</span>
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-[#C4D3E4] leading-snug">
                          {earned ? badge.description : badge.howToUnlock}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quizzes Status */}
            <section className="space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#FAF3E3] pb-2 border-b border-[#83D9D1]/18">
                Cuestionarios y desafíos ({quizEntries.filter((q) => q.passed).length}/{quizEntries.length})
              </h3>
              <div className="divide-y divide-[#83D9D1]/12 text-xs">
                {quizEntries.map((q) => (
                  <div key={q.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-serif font-bold text-[#FAF3E3]">{q.title}</div>
                      <div className="text-xs text-[#B6C5D8]">Sello asociado: {q.badgeName}</div>
                    </div>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        q.passed ? 'text-[#6BBF9B]' : 'text-[#EBD08F]'
                      }`}
                    >
                      {q.passed
                        ? `Aprobado${q.bestScore !== null ? ` (${q.bestScore}/${q.totalQuestions})` : ''}`
                        : 'Pendiente'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </AlchemicalModalShell>
  );
};
