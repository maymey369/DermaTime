/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Award,
  Sparkles,
  HeartPulse,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Compass,
  BookOpen,
} from 'lucide-react';
import { ALL_BADGES } from './BadgesModal';
import { AlquimioAvatar } from './AlquimioAvatar';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { EraMedallion } from './ui/EraMedallion';
import { soundFx } from '../utils/audio';
import { SkinEvolutionState } from '../utils/skinEvolution';
import { CampaignProgressSummary } from '../utils/campaignProgress';
import { HISTORICAL_ERAS, SkinState } from '../data/skincareData';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface FinalResultsModalProps {
  score: number;
  skinHealth: number;
  skinState?: SkinState;
  unlockedBadgeIds: string[];
  unlockedRewards?: string[];
  evolutionState?: SkinEvolutionState;
  campaignProgress?: CampaignProgressSummary;
  onOpenEvolution?: () => void;
  onContinueExploringEras?: () => void;
  onRestart: () => void;
  onClose: () => void;
}

export const FinalResultsModal: React.FC<FinalResultsModalProps> = ({
  score,
  skinHealth,
  skinState,
  unlockedBadgeIds,
  unlockedRewards = [],
  evolutionState,
  campaignProgress,
  onOpenEvolution,
  onContinueExploringEras,
  onRestart,
  onClose,
}) => {
  const isCompleted = Boolean(campaignProgress?.isCampaignCompleted);
  const initialSkin = evolutionState?.initialSnapshot.skinState;
  const currentSkin = skinState;
  const reducedMotion = usePrefersReducedMotion();

  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title={
        isCompleted
          ? 'Desenlace de Campaña · Maestro de la Piel'
          : 'Crónica y Progreso de Campaña'
      }
      subtitle={
        isCompleted
          ? 'Has completado la travesía histórica y los desafíos científicos de DermaTime'
          : 'Balance real de tu recorrido por las cinco épocas y tu criterio dermocosmético'
      }
      headerIcon={<Award className="w-5 h-5" />}
      maxWidthClass="max-w-3xl"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-8 py-4 sm:py-6 space-y-5 sm:space-y-7"
      closeLabel="Cerrar resultados"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onRestart();
            }}
            className="dt-btn-danger-soft py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar partida</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {onContinueExploringEras && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onClose();
                  onContinueExploringEras();
                }}
                className="dt-btn-secondary-dark py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
              >
                <Compass className="w-3.5 h-3.5 text-[#D4AC62]" />
                <span>{isCompleted ? 'Regresar a las épocas' : 'Explorar épocas'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="dt-btn-primary py-2 px-6 rounded-full text-xs font-serif font-bold min-h-[42px]"
            >
              {isCompleted ? 'Seguir en el laboratorio' : 'Volver al laboratorio'}
            </button>
          </div>
        </>
      }
    >
      {/* Ceremonial Open Mastery Crest + Inline Metrics Ribbon */}
      <section className="pb-6 border-b border-[#83D9D1]/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {isCompleted ? (
            <AlquimioAvatar mood="celebrating" size="md" />
          ) : (
            <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
              {!reducedMotion && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-radial from-[#83D9D1]/40 via-[#B9ACDF]/28 to-transparent blur-sm animate-softAura"
                />
              )}
              <div className="relative w-14 h-14 rounded-full bg-[#101A2C] border-2 border-[#D4AC62] flex items-center justify-center text-2xl shadow-inner">
                🏆
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-mono text-[#83D9D1] uppercase tracking-wider">
              {isCompleted
                ? 'Proclamación Final del Maestro Alquimio'
                : 'Balance del Maestro Alquimio'}
            </div>
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#FAF3E3] mt-0.5 leading-tight">
              {isCompleted
                ? 'Gran Guardián del Espíritu de la Piel'
                : unlockedBadgeIds.length >= 5
                  ? 'Maestría Alquímica en Dermatología'
                  : unlockedBadgeIds.length >= 2
                    ? 'Aprendiz Avanzado del Laboratorio'
                    : 'Explorador de los Orígenes de la Piel'}
            </h3>
            {isCompleted && (
              <p className="text-xs text-[#D8E5F2] mt-1.5 leading-relaxed max-w-md">
                «Has unido la memoria de cinco épocas con la evidencia química moderna. El Espíritu de la Piel conserva la huella de cada ensayo, pero hoy comprende cómo proteger su barrera con criterio científico.»
              </p>
            )}
          </div>
        </div>

        {/* Unboxed Inline Metrics Strip */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-6">
          {campaignProgress && (
            <>
              <div>
                <div className="text-xs text-[#B6C7DA]">Campaña</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#D4AC62]">
                  {campaignProgress.percent}%
                </div>
              </div>
              <div className="h-9 w-px bg-[#83D9D1]/20" aria-hidden="true" />
            </>
          )}

          <div>
            <div className="text-xs text-[#B6C7DA]">Puntaje</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#83D9D1] flex items-center gap-1">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{score}</span>
            </div>
          </div>

          <div className="h-9 w-px bg-[#83D9D1]/20" aria-hidden="true" />

          <div>
            <div className="text-xs text-[#B6C7DA]">Salud piel</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#6BBF9B] flex items-center gap-1">
              <HeartPulse className="w-4 h-4 shrink-0" />
              <span>{skinHealth}%</span>
            </div>
          </div>

          <div className="h-9 w-px bg-[#83D9D1]/20" aria-hidden="true" />

          <div>
            <div className="text-xs text-[#B6C7DA]">Sellos</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#D4AC62] flex items-center gap-1">
              <Award className="w-4 h-4 shrink-0" />
              <span>
                {unlockedBadgeIds.length}/{ALL_BADGES.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Real Campaign Progress Breakdown */}
      {campaignProgress && (
        <section className="pb-5 border-b border-[#83D9D1]/18 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-serif font-bold text-sm text-[#FAF3E3]">
              {isCompleted ? 'Conocimiento y hazañas completadas' : 'Avance real de la aventura'}
            </span>
            <span className="font-mono text-[#83D9D1]">
              {campaignProgress.completedUnits}/{campaignProgress.totalUnits} hitos educativos
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[#9DB2CA]">Épocas completadas</div>
              <div className="font-mono font-bold text-[#FAF3E3]">
                {campaignProgress.completedErasCount}/{HISTORICAL_ERAS.length}
              </div>
            </div>
            <div>
              <div className="text-[#9DB2CA]">Prácticas históricas</div>
              <div className="font-mono font-bold text-[#83D9D1]">
                {campaignProgress.testedTreatmentsCount}/{campaignProgress.totalTreatmentsCount}
              </div>
            </div>
            <div>
              <div className="text-[#9DB2CA]">Tendencias y alternativas</div>
              <div className="font-mono font-bold text-[#6BBF9B]">
                {campaignProgress.mythsTestedCount}/{campaignProgress.totalMythsCount} ·{' '}
                {campaignProgress.mythsReplacementsCount}/{campaignProgress.totalMythsCount}
              </div>
            </div>
            <div>
              <div className="text-[#9DB2CA]">Activos descubiertos</div>
              <div className="font-mono font-bold text-[#B9ACDF]">
                {campaignProgress.discoveredIngredientsCount}/{campaignProgress.totalIngredientsCount}
              </div>
            </div>
          </div>

          {!isCompleted && (
            <p className="text-xs text-[#EBD08F]">
              <strong>Siguiente requisito para el desenlace:</strong> {campaignProgress.nextPendingObjective}
            </p>
          )}
        </section>
      )}

      {/* Open Two-Column Chronicle Spread */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left: Relic Seals & Historical Rewards */}
        <section className="space-y-4">
          <div className="font-serif font-bold text-sm text-[#FAF3E3] pb-2 border-b border-[#83D9D1]/18">
            Insignias y logros ({unlockedBadgeIds.length}/{ALL_BADGES.length})
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
            {ALL_BADGES.map((b) => {
              const isEarned = unlockedBadgeIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`flex items-center gap-2.5 text-xs ${
                    isEarned ? 'text-[#FAF3E3]' : 'text-[#A9BACF]'
                  }`}
                  title={b.name}
                >
                  <span
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-sm shrink-0 ${
                      isEarned
                        ? 'bg-[#1B314E] border-[#D4AC62]/80 shadow-[0_0_10px_rgba(212,172,98,0.25)]'
                        : 'bg-[#101A2C] border-[#334966] grayscale'
                    }`}
                  >
                    {b.icon}
                  </span>
                  <span className="font-medium truncate flex-1">{b.name}</span>
                  {!isEarned && <Lock className="w-3 h-3 shrink-0 text-[#A9BACF]" />}
                </div>
              );
            })}
          </div>

          {unlockedRewards.length > 0 && (
            <div className="pt-2 border-t border-[#83D9D1]/14 space-y-1.5 text-xs">
              <div className="font-serif font-bold text-[#D4AC62]">
                Reliquias históricas reunidas ({unlockedRewards.length}/{HISTORICAL_ERAS.length})
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#D7E3F0]">
                {unlockedRewards.map((rw) => (
                  <span key={rw} className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#6BBF9B]" />
                    <span>{rw}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Historical Discoveries & Scientific Principles */}
        <section className="space-y-3 md:border-l md:border-[#83D9D1]/18 md:pl-8">
          <div className="font-serif font-bold text-sm text-[#83D9D1] pb-2 border-b border-[#83D9D1]/18 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6BBF9B]" />
            <span>Descubrimientos históricos y científicos</span>
          </div>

          <div className="space-y-2.5 text-xs leading-relaxed text-[#D4E0EE]">
            {HISTORICAL_ERAS.map((era) => {
              const prog = campaignProgress?.eras.find((e) => e.eraId === era.id);
              const done = Boolean(prog?.eraCompleted);
              return (
                <div key={era.id} className="flex items-start gap-2.5">
                  <EraMedallion eraId={era.id} size={18} visited={Boolean(prog?.visited)} active={done} className="mt-0.5 shrink-0" />
                  <div>
                    <strong className="text-[#FAF3E3]">{era.name}:</strong>{' '}
                    <span className="text-[#CBD8E8]">{era.summary.scientificLesson}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Evolución cutánea comparativa (Inicial vs Final / Actual) */}
      {evolutionState && (
        <section className="pt-5 border-t border-[#83D9D1]/18 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-serif font-bold text-sm text-[#FAF3E3]">
              Comparación del estado inicial y final de la piel
            </div>
            {onOpenEvolution && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onClose();
                  onOpenEvolution();
                }}
                className="text-xs font-serif font-bold text-[#83D9D1] hover:text-[#FAF3E3] underline underline-offset-4"
              >
                Ver detalle completo
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="py-2 border-l-2 border-[#B9ACDF]/60 pl-3">
              <div className="text-[#B9ACDF] font-semibold">Inicial</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#FAF3E3]">
                {evolutionState.initialSnapshot.skinHealth}% salud piel
              </div>
              {initialSkin && (
                <div className="text-xs font-mono text-[#B7C7DA] mt-0.5">
                  Hidr. {initialSkin.hydration}% · Barrera {initialSkin.barrierHealth}% · Irrit. {initialSkin.irritation}%
                </div>
              )}
            </div>
            <div className="py-2 border-l-2 border-[#D98583]/65 pl-3">
              <div className="text-[#D98583] font-semibold">Tras experimentar</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#FAF3E3]">
                {evolutionState.afterExperimentSnapshot
                  ? `${evolutionState.afterExperimentSnapshot.skinHealth}% salud piel`
                  : 'Sin pruebas aún'}
              </div>
              {evolutionState.afterExperimentSnapshot && (
                <div className="text-xs font-mono text-[#E8C5C4] mt-0.5">
                  Hidr. {evolutionState.afterExperimentSnapshot.skinState.hydration}% · Barrera {evolutionState.afterExperimentSnapshot.skinState.barrierHealth}% · Irrit. {evolutionState.afterExperimentSnapshot.skinState.irritation}%
                </div>
              )}
            </div>
            <div className="py-2 border-l-2 border-[#6BBF9B]/70 pl-3">
              <div className="text-[#6BBF9B] font-semibold">{isCompleted ? 'Estado final' : 'Estado actual'}</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#FAF3E3]">
                {skinHealth}% salud piel
              </div>
              {currentSkin && (
                <div className="text-xs font-mono text-[#BFE5D5] mt-0.5">
                  Hidr. {currentSkin.hydration}% · Barrera {currentSkin.barrierHealth}% · Irrit. {currentSkin.irritation}%
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono text-[#C6D4E5]">
            <span>UV acumulado: <strong className="text-[#D4AC62]">{evolutionState.exposure.cumulativeUV}%</strong></span>
            <span>Tóxico acumulado: <strong className="text-[#D98583]">{evolutionState.exposure.toxicExposure}%</strong></span>
            <span>Barrera deteriorada: <strong className="text-[#E8B8A9]">{evolutionState.exposure.barrierDamage}%</strong></span>
            <span>Cuidados: <strong className="text-[#6BBF9B]">{evolutionState.exposure.protectiveCare}%</strong></span>
          </div>
        </section>
      )}

      {/* Educational Conclusion on Skin Care Evolution */}
      <section className="pt-4 border-t border-[#D4AC62]/25 space-y-2">
        <div className="font-serif font-bold text-sm text-[#D4AC62] flex items-center gap-2">
          <BookOpen className="w-4 h-4" />
          <span>Conclusión educativa sobre la evolución de los cuidados cutáneos</span>
        </div>
        <p className="text-xs sm:text-[13px] text-[#DCE6F2] leading-relaxed">
          De las resinas, mieles y aceites empíricos del mundo antiguo a las mezclas tóxicas con plomo y sales radiactivas que confundían apariencia con salud, la historia de la cosmética demuestra que la piel responde a la química, el pH y la exposición acumulada. La dermatología actual sustituye el ensayo a ciegas por ingredientes con evidencia: respeto al manto ácido, reparación lipídica de la barrera con ceramidas, dosis graduadas y fotoprotección diaria frente al daño acumulativo.
        </p>
      </section>

      <p className="pt-2 border-t border-[#83D9D1]/16 text-xs text-[#9DB0C7] italic text-center">
        Orientación educativa: ante dudas o afecciones dermatológicas consulta siempre a un médico dermatólogo.
      </p>
    </AlchemicalModalShell>
  );
};
