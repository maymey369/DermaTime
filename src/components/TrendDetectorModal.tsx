/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  MODERN_MYTHS,
  ModernMyth,
  RED_FLAGS_LESSON,
} from '../data/skincareData';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { AlquimioAvatar } from './AlquimioAvatar';
import { SkinImpactDiagram } from './ui/EditorialIllustrations';
import { soundFx } from '../utils/audio';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  FlaskConical,
  Heart,
  HelpCircle,
  History,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Smartphone,
} from 'lucide-react';

export type TrendDetectorTab = 'feed' | 'consejos';

interface TrendDetectorModalProps {
  isOpen: boolean;
  initialMyth: ModernMyth | null;
  initialTab?: TrendDetectorTab;
  testedMythIds: string[];
  doubtedMythIds: string[];
  investigatedMythIds: string[];
  appliedMythReplacementIds: string[];
  redFlagsLessonSeen: boolean;
  hasUnlockedMythsBadge: boolean;
  onSelectMyth: (myth: ModernMyth | null) => void;
  onTestMyth: (myth: ModernMyth) => void;
  onDoubtMyth: (myth: ModernMyth) => void;
  onCompleteInvestigateMyth: (myth: ModernMyth) => void;
  onApplySafeReplacement: (myth: ModernMyth) => void;
  onMarkLessonSeen: () => void;
  onOpenMythsQuiz: () => void;
  onClose: () => void;
}

export const TrendDetectorModal: React.FC<TrendDetectorModalProps> = ({
  isOpen,
  initialMyth,
  initialTab = 'feed',
  testedMythIds,
  doubtedMythIds,
  investigatedMythIds,
  appliedMythReplacementIds,
  redFlagsLessonSeen,
  hasUnlockedMythsBadge,
  onSelectMyth,
  onTestMyth,
  onDoubtMyth,
  onCompleteInvestigateMyth,
  onApplySafeReplacement,
  onMarkLessonSeen,
  onOpenMythsQuiz,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<TrendDetectorTab>(initialTab);
  const [revealedStepsByMyth, setRevealedStepsByMyth] = useState<Record<string, number>>({});
  const [selectedWrongOptByMyth, setSelectedWrongOptByMyth] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialMyth ? 'feed' : initialTab);
  }, [isOpen, initialMyth, initialTab]);

  if (!isOpen) return null;

  const analyzedSet = new Set([...testedMythIds, ...investigatedMythIds]);
  const analyzedCount = MODERN_MYTHS.filter((m) => analyzedSet.has(m.id)).length;
  const investigatedCount = MODERN_MYTHS.filter((m) => investigatedMythIds.includes(m.id)).length;
  const replacementCount = MODERN_MYTHS.filter((m) => appliedMythReplacementIds.includes(m.id)).length;
  const canStartQuiz = analyzedCount >= MODERN_MYTHS.length;

  const currentMyth = initialMyth;

  const handleOpenFeedCard = (myth: ModernMyth) => {
    soundFx.playClick();
    setActiveTab('feed');
    onSelectMyth(myth);
  };

  const handleAdvanceInvestigation = (myth: ModernMyth) => {
    const alreadyInvestigated = investigatedMythIds.includes(myth.id);
    const totalSteps = myth.investigationSteps.length;
    const currentStepCount = alreadyInvestigated
      ? totalSteps
      : revealedStepsByMyth[myth.id] ?? 0;

    if (alreadyInvestigated) {
      soundFx.playClick();
      return;
    }

    const nextCount = Math.min(totalSteps, currentStepCount + 1);
    setRevealedStepsByMyth((prev) => ({
      ...prev,
      [myth.id]: nextCount,
    }));

    if (nextCount >= totalSteps) {
      onCompleteInvestigateMyth(myth);
    } else {
      soundFx.playGlassChime();
    }
  };

  const handlePickAlternativeOption = (myth: ModernMyth, optId: string, isCorrect: boolean) => {
    if (appliedMythReplacementIds.includes(myth.id)) return;
    if (isCorrect) {
      setSelectedWrongOptByMyth((prev) => ({ ...prev, [myth.id]: null }));
      onApplySafeReplacement(myth);
    } else {
      soundFx.playWarning();
      setSelectedWrongOptByMyth((prev) => ({ ...prev, [myth.id]: optId }));
    }
  };

  const renderCardInspector = (myth: ModernMyth) => {
    const isTested = testedMythIds.includes(myth.id);
    const isDoubted = doubtedMythIds.includes(myth.id);
    const isInvestigated = investigatedMythIds.includes(myth.id);
    const isReplacementApplied = appliedMythReplacementIds.includes(myth.id);
    const isRiceGentle = myth.id === 'mito_arroz_casero';

    const totalSteps = myth.investigationSteps.length;
    const revealedSteps = isInvestigated
      ? totalSteps
      : revealedStepsByMyth[myth.id] ?? 0;
    const hasStartedInvestigation = revealedSteps > 0 || isInvestigated;
    const canChooseSafeReplacement = isInvestigated || isTested;
    const wrongOptId = selectedWrongOptByMyth[myth.id] ?? null;
    const wrongOptionFeedback = wrongOptId
      ? myth.safeReplacementOptions.find((o) => o.id === wrongOptId)?.feedback ?? null
      : null;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onSelectMyth(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-serif font-bold text-[#83D9D1] hover:text-[#FAF3E3] transition-colors py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ver las {MODERN_MYTHS.length} tendencias</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {isDoubted && (
              <span className="inline-flex items-center gap-1 text-[#EBD08F]">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Dudada</span>
              </span>
            )}
            {isTested && (
              <span className="inline-flex items-center gap-1 text-[#D98583]">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Probada en 3D</span>
              </span>
            )}
            {isInvestigated && (
              <span className="inline-flex items-center gap-1 text-[#83D9D1]">
                <Search className="w-3.5 h-3.5" />
                <span>Investigada (+10 pts)</span>
              </span>
            )}
            {isReplacementApplied && (
              <span className="inline-flex items-center gap-1 text-[#6BBF9B]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Alternativa (+20 pts)</span>
              </span>
            )}
          </div>
        </div>

        {/* Fictional Short-Video Card Preview */}
        <article className="rounded-2xl bg-[#0D1729] border border-[#D4AC62]/45 shadow-[0_18px_40px_rgba(4,9,20,0.65)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#1A2942] via-[#21334E] to-[#172338] px-4 py-3 border-b border-[#83D9D1]/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#29475A] border border-[#D4AC62]/70 flex items-center justify-center text-sm font-serif font-bold text-[#FAF3E3] shrink-0">
                {myth.creatorName.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#FAF3E3] truncate">{myth.creatorName}</div>
                <div className="text-xs font-mono text-[#83D9D1] truncate">
                  {myth.creatorHandle} · <span className="text-[#B9ACDF]">{myth.videoTag}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono text-[#E8EEF5] shrink-0">
              <span className="inline-flex items-center gap-1 text-[#F48FB1]">
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>{myth.likesCount}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#A9BCD4]">
                <Eye className="w-3.5 h-3.5" />
                <span>{myth.viewsCount}</span>
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-serif uppercase tracking-wider text-[#EBD08F] font-bold">
                Video viral ficticio · {myth.ingredient}
              </span>
              <span className="text-[#9DB2CA]">Contenido educativo simulado</span>
            </div>

            <h3 className="font-serif font-bold text-base sm:text-xl text-[#FAF3E3] leading-snug">
              {myth.viralTitle}
            </h3>

            <blockquote className="text-xs sm:text-sm text-[#DCE6F2] italic border-l-2 border-[#D4AC62]/65 pl-3 py-0.5 leading-relaxed">
              &ldquo;{myth.claim}&rdquo;
            </blockquote>

            {/* 3 Clear Decision Buttons: Probar · Dudar · Investigar */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                data-testid="trend-action-probar"
                onClick={() => onTestMyth(myth)}
                className={`py-2.5 px-3 rounded-xl text-xs font-serif font-bold flex items-center justify-center gap-1.5 border transition-all min-h-[42px] ${
                  isTested
                    ? 'bg-[#3D1D24] border-[#D98583]/70 text-[#FCD5D5]'
                    : 'bg-[#291923] hover:bg-[#3B2130] border-[#D98583]/50 text-[#FAF3E3]'
                }`}
              >
                <FlaskConical className="w-4 h-4 text-[#D98583]" />
                <span>{isTested ? 'Volver a probar (0 pts)' : 'Probar en piel (0 pts)'}</span>
              </button>

              <button
                type="button"
                data-testid="trend-action-dudar"
                onClick={() => onDoubtMyth(myth)}
                className={`py-2.5 px-3 rounded-xl text-xs font-serif font-bold flex items-center justify-center gap-1.5 border transition-all min-h-[42px] ${
                  isDoubted
                    ? 'bg-[#2A2616] border-[#D4AC62] text-[#F5DFAA]'
                    : 'dt-btn-secondary-dark hover:border-[#D4AC62]/75'
                }`}
              >
                <HelpCircle className="w-4 h-4 text-[#EBD08F]" />
                <span>{isDoubted ? 'Dudado ✓' : 'Dudar'}</span>
              </button>

              <button
                type="button"
                data-testid="trend-action-investigar"
                onClick={() => handleAdvanceInvestigation(myth)}
                className={`py-2.5 px-3 rounded-xl text-xs font-serif font-bold flex items-center justify-center gap-1.5 transition-all min-h-[42px] ${
                  isInvestigated
                    ? 'bg-[#17403B] border border-[#6BBF9B]/75 text-[#BFE5D5]'
                    : 'dt-btn-primary'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>
                  {isInvestigated
                    ? 'Investigado (+10 pts ✓)'
                    : hasStartedInvestigation
                      ? `Siguiente pista (${revealedSteps}/${totalSteps})`
                      : 'Investigar (+10 pts)'}
                </span>
              </button>
            </div>
          </div>
        </article>

        {/* Feedback when user chooses "Dudar" */}
        {isDoubted && !isInvestigated && (
          <div className="rounded-xl bg-[#212B3F] border border-[#D4AC62]/45 p-3.5 flex items-start gap-3">
            <AlquimioAvatar mood="thinking" size="sm" />
            <div className="text-xs sm:text-[13px] text-[#E8EEF5] leading-relaxed">
              <strong className="text-[#EBD08F] block mb-0.5">
                ¡Excelente instinto científico!
              </strong>
              Dudar de promesas virales antes de ponerlas en tu cara protege tu barrera cutánea. Ahora pulsa{' '}
              <strong className="text-[#83D9D1]">«Investigar (+10 pts)»</strong> para descubrir las pistas paso a paso y su origen en la historia.
            </div>
          </div>
        )}

        {/* Result when user chooses "Probar" (Visual/skin damage only, ZERO negative points) */}
        {isTested && (
          <section className="rounded-2xl dt-dossier-surface border border-[#D98583]/45 p-4 sm:p-5 text-[#162635] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5E8299]/20 pb-2.5">
              <h4 className="font-serif font-bold text-sm text-[#8C2B29] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  {isRiceGentle
                    ? 'Resultado observado en el rostro 3D (sin exagerar)'
                    : 'Efecto observado en el rostro 3D (0 pts de penalización)'}
                </span>
              </h4>
              <span className="text-xs font-semibold text-[#29475A]">
                Probar muestra el efecto real en la piel sin quitarte puntos
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#2A1D22] leading-relaxed">
              {myth.reactionDescription}
            </p>

            {Object.keys(myth.deltaState).length > 0 && (
              <div>
                <div className="font-serif font-bold text-xs uppercase tracking-wider text-[#8C2B29] mb-1.5">
                  Cambios medidos en la piel
                </div>
                <SkinImpactDiagram delta={myth.deltaState} />
              </div>
            )}
          </section>
        )}

        {/* Step-by-Step Investigation with Maestro Alquimio + Historical Origin */}
        {hasStartedInvestigation && (
          <section
            data-testid="trend-investigation-panel"
            className="rounded-2xl bg-[#132238] border border-[#83D9D1]/45 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#83D9D1]/18 pb-2.5">
              <div className="flex items-center gap-2.5">
                <AlquimioAvatar mood={isInvestigated ? 'celebrating' : 'thinking'} size="sm" />
                <div>
                  <h4 className="font-serif font-bold text-sm text-[#FAF3E3]">
                    Investigación paso a paso con Maestro Alquimio
                  </h4>
                  <p className="text-xs text-[#83D9D1]">
                    Pistas descubiertas: {revealedSteps}/{totalSteps}
                  </p>
                </div>
              </div>

              {!isInvestigated && (
                <button
                  type="button"
                  onClick={() => handleAdvanceInvestigation(myth)}
                  className="dt-btn-primary py-1.5 px-3.5 rounded-lg text-xs font-serif font-bold"
                >
                  {revealedSteps + 1 >= totalSteps
                    ? 'Revelar veredicto (+10 pts)'
                    : `Siguiente pista (${revealedSteps + 1}/${totalSteps})`}
                </button>
              )}
            </div>

            <ol className="space-y-2.5">
              {myth.investigationSteps.slice(0, revealedSteps).map((step, idx) => (
                <li
                  key={idx}
                  className="rounded-xl bg-[#0F1B2E] border border-[#83D9D1]/25 p-3 text-xs sm:text-[13px] text-[#E8EEF5] leading-relaxed flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-[#29475A] border border-[#83D9D1]/60 text-xs font-mono font-bold text-[#83D9D1] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {isInvestigated && (
              <div className="space-y-3 pt-2 border-t border-[#83D9D1]/20">
                <div className="rounded-xl bg-[#1A293F] border border-[#D4AC62]/50 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-[#EBD08F]">
                    <History className="w-4 h-4 text-[#D4AC62]" />
                    <span>Conexión con la historia · {myth.historicalOrigin.era}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#E6ECF5] leading-relaxed">
                    {myth.historicalOrigin.summary}
                  </p>
                </div>

                <div className="rounded-xl bg-[#0F1B2E] border border-[#B9ACDF]/30 p-3.5 space-y-1">
                  <div className="text-xs font-serif font-bold uppercase tracking-wider text-[#B9ACDF]">
                    Explicación científica completa
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#D8E3F0] leading-relaxed">
                    {myth.scientificExplanation}
                  </p>
                  <p className="text-xs text-[#83D9D1] italic pt-1">
                    ✦ Dato curioso: {myth.curiousFact}
                  </p>
                </div>

                {myth.sources && myth.sources.length > 0 && (
                  <div className="rounded-xl bg-[#0B1523] border border-[#5E8299]/35 p-3.5 space-y-2">
                    <div className="text-xs font-serif font-bold uppercase tracking-wider text-[#A8C7DC] flex items-center gap-1.5">
                      <ExternalLink className="w-3.5 h-3.5 text-[#83D9D1]" />
                      <span>Fuentes para saber más</span>
                    </div>
                    <ul className="space-y-1.5">
                      {myth.sources.map((src, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#83D9D1]" />
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#83D9D1] hover:text-[#B5F2E4] underline transition-colors inline-flex items-center gap-1"
                          >
                            <span>{src.name}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Safe Alternative Choice (+20 pts) */}
        <section className="rounded-2xl dt-dossier-surface border border-[#6BBF9B]/55 p-4 sm:p-5 text-[#162635] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5E8299]/20 pb-2">
            <h4 className="font-serif font-bold text-sm text-[#1E543E] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1E543E]" />
              <span>Elige la alternativa segura (+20 pts)</span>
            </h4>
            {!canChooseSafeReplacement && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C4920]">
                <Lock className="w-3 h-3" />
                <span>Investiga o prueba la tendencia primero</span>
              </span>
            )}
          </div>

          {!canChooseSafeReplacement ? (
            <p className="text-xs text-[#29475A] leading-relaxed">
              Pulsa <strong className="text-[#17243A]">«Investigar (+10 pts)»</strong> para verificar el consejo y desbloquear la elección de alternativa dermatológica segura (+20 pts).
            </p>
          ) : isReplacementApplied ? (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-[#175B49]/15 border border-[#1E543E]/40 text-xs sm:text-[13px] text-[#143D2C] leading-relaxed">
                <strong>¡Alternativa segura elegida y aplicada (+20 pts)!</strong>{' '}
                <span>{myth.safeReplacement.ingredient}</span> — {myth.safeReplacement.why}
                <div className="mt-1 text-xs text-[#1D4E3B]">
                  <strong>Uso recomendado:</strong> {myth.safeReplacement.step}
                </div>
              </div>
              {Object.keys(myth.safeReplacement.recoveryDelta).length > 0 && (
                <SkinImpactDiagram delta={myth.safeReplacement.recoveryDelta} />
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-[#213544]">
                ¿Qué opción segura recomendarías en lugar de este consejo viral? Elige la correcta para aplicarla en la piel y ganar <strong>+20 puntos</strong>:
              </p>
              <div className="grid grid-cols-1 gap-2">
                {myth.safeReplacementOptions.map((opt) => {
                  const isWrongPicked = wrongOptId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickAlternativeOption(myth, opt.id, opt.isCorrect)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] font-semibold transition-all ${
                        isWrongPicked
                          ? 'bg-[#8C2B29]/12 border-[#8C2B29]/55 text-[#662222]'
                          : 'bg-white/75 hover:bg-white border-[#5E8299]/40 hover:border-[#1E543E] text-[#17243A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {wrongOptionFeedback && (
                <p className="text-xs text-[#8C2B29] bg-[#8C2B29]/10 border border-[#8C2B29]/30 rounded-lg px-3 py-2">
                  <strong>Maestro Alquimio:</strong> {wrongOptionFeedback} Intenta otra opción (sin perder puntos).
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderFeed = () => (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#132238]/90 border border-[#83D9D1]/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AlquimioAvatar mood="friendly" size="sm" />
          <div className="text-xs text-[#DCE6F2] leading-snug">
            <strong className="text-[#FAF3E3] block">
              Bienvenido al Detector de Tendencias
            </strong>
            Elige un vídeo viral ficticio para <strong>Probar</strong> (0 penalización),{' '}
            <strong>Dudar</strong> o <strong>Investigar</strong> paso a paso (+10 pts) y elegir su{' '}
            <strong>alternativa segura</strong> (+20 pts).
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            setActiveTab('consejos');
          }}
          className="dt-btn-secondary-dark px-3 py-1.5 rounded-lg text-xs font-serif font-bold flex items-center gap-1.5 shrink-0"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-[#EBD08F]" />
          <span>Cómo reconocer un consejo falso</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {MODERN_MYTHS.map((myth) => {
          const isTested = testedMythIds.includes(myth.id);
          const isDoubted = doubtedMythIds.includes(myth.id);
          const isInvestigated = investigatedMythIds.includes(myth.id);
          const isSafeDone = appliedMythReplacementIds.includes(myth.id);
          const isDone = (isInvestigated || isTested) && isSafeDone;

          return (
            <button
              key={myth.id}
              type="button"
              onClick={() => handleOpenFeedCard(myth)}
              className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 ${
                isDone
                  ? 'bg-[#132D2E]/90 border-[#6BBF9B]/60 shadow-md'
                  : 'bg-[#121F34]/95 border-[#D4AC62]/35 hover:border-[#83D9D1]/70 shadow-lg'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#83D9D1] truncate">{myth.creatorHandle}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#F48FB1] shrink-0">
                    <Heart className="w-3 h-3 fill-current" />
                    <span>{myth.likesCount.replace(' me gusta', '')}</span>
                  </span>
                </div>

                <h3 className="font-serif font-bold text-sm text-[#FAF3E3] leading-snug line-clamp-2">
                  {myth.viralTitle}
                </h3>

                <p className="text-xs text-[#C8D4E3] line-clamp-2 leading-relaxed">
                  {myth.claim}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#83D9D1]/15 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#EBD08F] truncate">
                  Origen: {myth.historicalOrigin.era}
                </span>
                <span
                  className={`font-semibold shrink-0 inline-flex items-center gap-1 ${
                    isDone
                      ? 'text-[#6BBF9B]'
                      : isInvestigated || isTested || isDoubted
                        ? 'text-[#83D9D1]'
                        : 'text-[#9DB2CA]'
                  }`}
                >
                  {isDone ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completado</span>
                    </>
                  ) : isInvestigated ? (
                    <span>Investigado</span>
                  ) : isTested ? (
                    <span>Probado</span>
                  ) : isDoubted ? (
                    <span>Dudado</span>
                  ) : (
                    <span>Analizar →</span>
                  )}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderRedFlagsLesson = () => (
    <div data-testid="red-flags-lesson" className="space-y-5">
      <div className="rounded-2xl bg-[#132238] border border-[#D4AC62]/50 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <AlquimioAvatar mood="celebrating" size="md" />
        <div className="space-y-1">
          <div className="text-xs font-serif uppercase tracking-wider text-[#EBD08F] font-bold">
            Mini-lección final · Pensamiento crítico
          </div>
          <h3 className="font-serif font-bold text-lg sm:text-xl text-[#FAF3E3]">
            {RED_FLAGS_LESSON.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#D6E1EE] leading-relaxed">
            {RED_FLAGS_LESSON.intro}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RED_FLAGS_LESSON.signals.map((sig) => (
          <article
            key={sig.id}
            className="rounded-2xl dt-dossier-surface border border-[#D4AC62]/45 p-4 text-[#162635] space-y-2 shadow-md"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#17243A] text-[#EBD08F] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                {sig.number}
              </span>
              <h4 className="font-serif font-bold text-sm sm:text-base text-[#17243A]">
                {sig.title}
              </h4>
            </div>
            <p className="text-xs sm:text-[13px] text-[#213544] leading-relaxed">
              {sig.summary}
            </p>
            <p className="text-xs italic text-[#662222] bg-[#8C2B29]/10 border border-[#8C2B29]/25 rounded-lg px-2.5 py-1.5">
              Ejemplo típico: {sig.example}
            </p>
          </article>
        ))}
      </div>

      <div className="rounded-xl bg-[#173A38] border border-[#6BBF9B]/55 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs sm:text-[13px] text-[#DDF2EA] leading-relaxed">
            <strong className="text-[#83D9D1]">✦ {RED_FLAGS_LESSON.closingTip}</strong>
          </p>
          <p className="text-xs sm:text-[13px] text-[#B5DFD4] font-medium">
            {RED_FLAGS_LESSON.medicalAdvice || 'Ante cualquier duda sobre tu piel, habla con un adulto y consulta a un dermatólogo.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundFx.playSuccess();
            onMarkLessonSeen();
          }}
          className={`px-4 py-2 rounded-full text-xs font-serif font-bold shrink-0 min-h-[38px] ${
            redFlagsLessonSeen
              ? 'bg-[#6BBF9B]/25 border border-[#6BBF9B] text-[#DDF2EA]'
              : 'dt-btn-primary'
          }`}
        >
          {redFlagsLessonSeen ? '✓ Guía aprendida' : 'Marcar como aprendida'}
        </button>
      </div>
    </div>
  );

  return (
    <AlchemicalModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Detector de Tendencias"
      subtitle={
        currentMyth
          ? `${currentMyth.creatorHandle} · Analiza, duda o investiga antes de aplicar`
          : 'Videos virales ficticios, origen histórico y guía contra consejos falsos'
      }
      headerIcon={<Smartphone className="w-5 h-5 text-[#83D9D1]" />}
      headerExtra={
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono tabular-nums text-[#83D9D1] pr-1">
          <span>
            Analizadas {analyzedCount}/{MODERN_MYTHS.length}
          </span>
          <span className="text-[#566C89]">·</span>
          <span className="text-[#6BBF9B]">
            Seguras {replacementCount}/{MODERN_MYTHS.length}
          </span>
        </div>
      }
      maxWidthClass="max-w-4xl"
      surfaceVariant="wood"
      bodyClassName="p-0 flex flex-col"
      closeLabel="Cerrar Detector de Tendencias"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#C6D5E6]">
            Investigadas: <strong className="text-[#83D9D1]">{investigatedCount}/{MODERN_MYTHS.length}</strong>{' '}
            · Alternativas seguras: <strong className="text-[#6BBF9B]">{replacementCount}/{MODERN_MYTHS.length}</strong>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canStartQuiz}
              onClick={() => {
                if (!canStartQuiz) return;
                soundFx.playClick();
                onOpenMythsQuiz();
              }}
              className={`py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[40px] ${
                canStartQuiz
                  ? 'dt-btn-primary'
                  : 'dt-btn-secondary-dark opacity-60 cursor-not-allowed'
              }`}
              title={
                canStartQuiz
                  ? 'Abrir Mini Quiz de Detector de Tendencias'
                  : `Investiga o prueba las ${MODERN_MYTHS.length} tendencias para desbloquear (${analyzedCount}/${MODERN_MYTHS.length})`
              }
            >
              {canStartQuiz ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#D4AC62]" />
              )}
              <span>
                {hasUnlockedMythsBadge ? 'Mini Quiz ✓' : 'Mini Quiz de Tendencias'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="dt-btn-secondary-dark py-2 px-4 rounded-full text-xs font-serif font-bold min-h-[40px]"
            >
              Cerrar
            </button>
          </div>
        </div>
      }
    >
      {/* Top Sub-navigation Tabs inside Detector de Tendencias */}
      <div className="px-5 sm:px-7 border-b border-[#83D9D1]/18 bg-[#0E1728]/78 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setActiveTab('feed');
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'feed'
                ? 'text-[#FAF3E3]'
                : 'text-[#9DB1C9] hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#83D9D1]" />
            <span>Tendencias ({MODERN_MYTHS.length})</span>
            {activeTab === 'feed' && (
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
              onSelectMyth(null);
              setActiveTab('consejos');
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'consejos'
                ? 'text-[#FAF3E3]'
                : 'text-[#9DB1C9] hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-[#EBD08F]" />
            <span>Cómo reconocer un consejo falso</span>
            {activeTab === 'consejos' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#EBD08F] via-[#6BBF9B] to-transparent"
              />
            )}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-7 overflow-y-auto">
        {activeTab === 'consejos'
          ? renderRedFlagsLesson()
          : currentMyth
            ? renderCardInspector(currentMyth)
            : renderFeed()}
      </div>
    </AlchemicalModalShell>
  );
};
