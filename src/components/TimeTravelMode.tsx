/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  HISTORICAL_ERAS,
  HistoricalEra,
  HistoricalTreatment,
  SkinState,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  BookOpen,
  Award,
  ArrowRight,
  Info,
} from 'lucide-react';

interface TimeTravelModeProps {
  onApplyTreatment: (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    particleType: 'water' | 'gold' | 'irritation' | 'bubbles',
    liquidColor: string
  ) => void;
  onEraChange?: (era: HistoricalEra) => void;
  onStartQuiz: (era: HistoricalEra) => void;
  unlockedBadges: string[];
  className?: string;
}

export const TimeTravelMode: React.FC<TimeTravelModeProps> = ({
  onApplyTreatment,
  onEraChange,
  onStartQuiz,
  unlockedBadges,
  className = '',
}) => {
  const [selectedEraIndex, setSelectedEraIndex] = useState<number>(0);
  const [appliedTreatmentIds, setAppliedTreatmentIds] = useState<string[]>([]);
  const [activeTreatmentDetail, setActiveTreatmentDetail] = useState<HistoricalTreatment | null>(null);
  const [showEraSummary, setShowEraSummary] = useState<boolean>(false);
  const [simulatedYears, setSimulatedYears] = useState<number>(0);

  const currentEra = HISTORICAL_ERAS[selectedEraIndex];

  // Handle selecting an era tab
  const handleSelectEra = (index: number) => {
    setSelectedEraIndex(index);
    setAppliedTreatmentIds([]);
    setActiveTreatmentDetail(null);
    setShowEraSummary(false);
    setSimulatedYears(0);
    soundFx.playClick();
    if (onEraChange) {
      onEraChange(HISTORICAL_ERAS[index]);
    }
  };

  // Apply a historical treatment
  const handleApply = (treatment: HistoricalTreatment) => {
    if (!appliedTreatmentIds.includes(treatment.id)) {
      setAppliedTreatmentIds((prev) => [...prev, treatment.id]);
    }
    setActiveTreatmentDetail(treatment);
    setSimulatedYears((prev) => prev + 5);

    // Audio & particles
    if (treatment.isHarmful) {
      soundFx.playWarning();
      onApplyTreatment(treatment.deltaState, true, 'irritation', treatment.liquidColor || '#EF4444');
    } else {
      soundFx.playTreatmentDrop();
      const pType = treatment.name.toLowerCase().includes('miel') || treatment.name.toLowerCase().includes('aceite')
        ? 'gold'
        : 'water';
      onApplyTreatment(treatment.deltaState, false, pType, treatment.liquidColor || '#0EA5E9');
    }
  };

  const isEraCompleted = currentEra.treatments.every((t) => appliedTreatmentIds.includes(t.id));
  const hasUnlockedEraBadge = unlockedBadges.includes(currentEra.badgeId);

  return (
    <div className={`flex flex-col h-full bg-slate-50 ${className}`}>
      {/* 1. Historical Timeline Stepper (Horizontal scrolling on mobile) */}
      <div className="bg-[#0B2B4A] text-white p-3 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0EA5E9]">
            <Clock className="w-3.5 h-3.5" />
            <span>LÍNEA DE TIEMPO DERMATOLÓGICA</span>
          </div>
          <span className="text-[11px] text-slate-300">
            Época {selectedEraIndex + 1} de {HISTORICAL_ERAS.length}
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {HISTORICAL_ERAS.map((era, idx) => {
            const isSelected = idx === selectedEraIndex;
            const isBadgeEarned = unlockedBadges.includes(era.badgeId);

            return (
              <button
                key={era.id}
                onClick={() => handleSelectEra(idx)}
                className={`flex-1 min-w-[110px] py-2 px-2.5 rounded-lg text-left transition-all relative border ${
                  isSelected
                    ? 'bg-[#0EA5E9] text-white border-[#0EA5E9] shadow-sm'
                    : 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-0.5">
                  <span className="text-base">{era.badgeIcon}</span>
                  {isBadgeEarned && (
                    <span title="Insignia desbloqueada">
                      <Award className="w-3.5 h-3.5 text-amber-300" />
                    </span>
                  )}
                </div>
                <div className="font-bold text-xs truncate">{era.name}</div>
                <div className="text-[10px] opacity-80 truncate">{era.period}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Era Details & Environment Challenge Banner */}
      <div className="p-3 bg-white border-b border-slate-200">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>{currentEra.badgeIcon}</span>
              {currentEra.name}
              <span className="text-xs font-normal text-slate-500">({currentEra.period})</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
              {currentEra.description}
            </p>
          </div>

          <div className="shrink-0 text-right bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
            <div className="text-[10px] font-semibold text-amber-800 uppercase">Años vividos</div>
            <div className="text-sm font-bold text-amber-900">+{simulatedYears} años</div>
          </div>
        </div>

        <div className="mt-2 text-[11px] bg-slate-100 rounded-md px-2.5 py-1 text-slate-600 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
          <span className="truncate">
            <strong className="text-slate-700">Reto ambiental:</strong> {currentEra.environmentChallenge}
          </span>
        </div>
      </div>

      {/* 3. Treatments List for this Era */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center justify-between">
          <span>Tratamientos de la época</span>
          <span className="text-[11px] font-normal text-slate-500">
            {appliedTreatmentIds.length} / {currentEra.treatments.length} probados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {currentEra.treatments.map((treatment) => {
            const isApplied = appliedTreatmentIds.includes(treatment.id);
            const isHarmful = treatment.isHarmful;

            return (
              <div
                key={treatment.id}
                className={`p-3 rounded-xl border transition-all ${
                  isApplied
                    ? isHarmful
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-white border-slate-200 hover:border-[#0EA5E9]'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <div className="font-semibold text-xs text-slate-900 leading-snug">
                    {treatment.name}
                  </div>
                  {isApplied ? (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                        isHarmful
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {isHarmful ? (
                        <>
                          <AlertTriangle className="w-3 h-3" />
                          Tóxico
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Eficaz
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 border border-dashed border-slate-300 px-1.5 py-0.5 rounded-full shrink-0">
                      Sin probar
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 mb-2 line-clamp-2">
                  {treatment.historicalContext}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleApply(treatment)}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      isApplied
                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        : 'bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white shadow-xs'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    {isApplied ? 'Re-aplicar a la piel' : 'Aplicar en rostro 3D'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Treatment Scientific Explanation Card */}
        {activeTreatmentDetail && (
          <div
            className={`p-3 rounded-xl border animate-fadeIn text-xs ${
              activeTreatmentDetail.isHarmful
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              {activeTreatmentDetail.isHarmful ? (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <span>Efecto en la piel: {activeTreatmentDetail.name}</span>
            </div>

            <p className="mb-2 leading-relaxed">{activeTreatmentDetail.explanation}</p>

            {activeTreatmentDetail.dangerDetail && (
              <div className="p-2 bg-rose-100/80 rounded-lg text-rose-900 font-medium text-[11px] border border-rose-200">
                <strong>Peligro histórico:</strong> {activeTreatmentDetail.dangerDetail}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Bottom Completion Bar / Summary Trigger */}
      <div className="p-3 bg-white border-t border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs">
            <span className="font-bold text-slate-800">
              {isEraCompleted ? '¡Época explorada!' : 'Aplica los tratamientos'}
            </span>
            <div className="text-[11px] text-slate-500">
              {isEraCompleted
                ? 'Revisa el balance de lo que ayudó y dañó.'
                : 'Observa las reacciones en la cabeza 3D.'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEraSummary(true)}
              className="py-2 px-3 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center gap-1 transition-all"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0B2B4A]" />
              Resumen
            </button>

            <button
              onClick={() => onStartQuiz(currentEra)}
              className="py-2 px-3.5 text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Award className="w-4 h-4 text-white" />
              <span>Mini Quiz</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Era Summary Modal */}
      {showEraSummary && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{currentEra.badgeIcon}</span>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Resumen: {currentEra.name}
                  </h3>
                  <span className="text-xs text-slate-500">{currentEra.period}</span>
                </div>
              </div>
              <button
                onClick={() => setShowEraSummary(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Lo que ayudó */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5 mb-1 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Lo que ayudó a la piel:
                </div>
                <p className="text-emerald-950 leading-relaxed">
                  {currentEra.summary.helped}
                </p>
              </div>

              {/* Lo que dañó */}
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                <div className="font-bold text-rose-800 flex items-center gap-1.5 mb-1 text-sm">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Lo que dañó la piel:
                </div>
                <p className="text-rose-950 leading-relaxed">
                  {currentEra.summary.harmed}
                </p>
              </div>

              {/* Lección Científica */}
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl">
                <div className="font-bold text-sky-800 flex items-center gap-1.5 mb-1 text-sm">
                  <Sparkles className="w-4 h-4 text-[#0EA5E9]" />
                  Lección científica para hoy:
                </div>
                <p className="text-sky-950 leading-relaxed">
                  {currentEra.summary.scientificLesson}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowEraSummary(false)}
                className="py-2 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cerrar
              </button>
              <button
                onClick={() => {
                  setShowEraSummary(false);
                  onStartQuiz(currentEra);
                }}
                className="py-2 px-4 rounded-lg text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                Hacer Mini Quiz de esta época
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
