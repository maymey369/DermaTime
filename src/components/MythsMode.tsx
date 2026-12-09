/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MODERN_MYTHS, ModernMyth, SkinState } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  Award,
  ArrowRight,
  Flame,
  Info,
} from 'lucide-react';

interface MythsModeProps {
  onApplyMythEffect: (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    particleType: 'water' | 'gold' | 'irritation' | 'bubbles'
  ) => void;
  onApplySafeReplacement: (ingredientName: string) => void;
  onStartMythsQuiz: () => void;
  hasUnlockedBadge: boolean;
  className?: string;
}

export const MythsMode: React.FC<MythsModeProps> = ({
  onApplyMythEffect,
  onApplySafeReplacement,
  onStartMythsQuiz,
  hasUnlockedBadge,
  className = '',
}) => {
  const [testedMythIds, setTestedMythIds] = useState<string[]>([]);
  const [selectedMyth, setSelectedMyth] = useState<ModernMyth | null>(null);
  const [showResultCard, setShowResultCard] = useState<boolean>(false);
  const [appliedReplacements, setAppliedReplacements] = useState<string[]>([]);

  // Apply a myth test
  const handleTestMyth = (myth: ModernMyth) => {
    setSelectedMyth(myth);
    setShowResultCard(true);

    if (!testedMythIds.includes(myth.id)) {
      setTestedMythIds((prev) => [...prev, myth.id]);
    }

    // Play warning sound & trigger irritation particle effect
    soundFx.playWarning();
    onApplyMythEffect(myth.deltaState, true, 'irritation');
  };

  // Apply dermatologist-approved safe replacement
  const handleApplyReplacement = (myth: ModernMyth) => {
    if (!appliedReplacements.includes(myth.id)) {
      setAppliedReplacements((prev) => [...prev, myth.id]);
    }
    soundFx.playTreatmentDrop();

    // Reverses skin damage & boosts barrier
    onApplyMythEffect(
      {
        irritation: -30,
        barrierHealth: 25,
        hydration: 20,
      },
      false,
      'water'
    );
    onApplySafeReplacement(myth.safeReplacement.ingredient);
  };

  const isAllTested = MODERN_MYTHS.every((m) => testedMythIds.includes(m.id));

  return (
    <div className={`flex flex-col h-full bg-slate-50 ${className}`}>
      {/* Header Banner */}
      <div className="bg-[#0B2B4A] text-white p-3 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0EA5E9]">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>LABORATORIO DE MITOS VIRALES</span>
          </div>
          <span className="text-[11px] text-slate-300">
            {testedMythIds.length} / {MODERN_MYTHS.length} mitos analizados
          </span>
        </div>
        <p className="text-xs text-slate-200">
          Pon a prueba los trucos caseros más compartidos en internet, observa el daño celular en la cabeza 3D y descubre su reemplazo dermatológico seguro.
        </p>
      </div>

      {/* Myths Cards Grid */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MODERN_MYTHS.map((myth) => {
            const isTested = testedMythIds.includes(myth.id);
            const isReplacementApplied = appliedReplacements.includes(myth.id);

            return (
              <div
                key={myth.id}
                className={`p-3 rounded-xl border transition-all ${
                  isTested
                    ? 'bg-rose-50/60 border-rose-200'
                    : 'bg-white border-slate-200 hover:border-[#0EA5E9]'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5 mb-1.5">
                  <span className="text-xs font-bold text-slate-900 leading-snug">
                    {myth.title}
                  </span>
                  {isTested ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 shrink-0 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Mito
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-full shrink-0">
                      Sin probar
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 italic mb-2">
                  &ldquo;{myth.claim}&rdquo;
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleTestMyth(myth)}
                    className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white flex items-center justify-center gap-1.5 shadow-xs transition-all"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    {isTested ? 'Re-testear daño' : 'Probar en rostro 3D'}
                  </button>

                  {isTested && (
                    <button
                      onClick={() => {
                        setSelectedMyth(myth);
                        setShowResultCard(true);
                      }}
                      className="py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700"
                      title="Ver tarjeta científica"
                    >
                      Info
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Scientific Myth Card / Modal */}
      {showResultCard && selectedMyth && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-600">
                    VEREDICTO CIENTÍFICO: MITO DAÑINO
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">
                    {selectedMyth.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowResultCard(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Immediate Skin Reaction */}
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                <strong className="block font-bold text-rose-800 mb-0.5">
                  Reacción observada en la piel:
                </strong>
                <p>{selectedMyth.reactionDescription}</p>
              </div>

              {/* Scientific explanation */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800">
                <strong className="block font-bold text-slate-900 mb-1 flex items-center gap-1.5 text-xs">
                  <Info className="w-4 h-4 text-[#0EA5E9]" />
                  ¿Por qué la ciencia lo desaconseja?
                </strong>
                <p className="leading-relaxed text-[11px] text-slate-700">
                  {selectedMyth.scientificExplanation}
                </p>
              </div>

              {/* Dermatologist-Approved Safe Replacement */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5 mb-1 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Reemplazo cosmético seguro avalado:
                </div>
                <div className="font-bold text-sm text-emerald-900 mb-1">
                  {selectedMyth.safeReplacement.ingredient}
                </div>
                <p className="text-[11px] text-emerald-800 leading-snug mb-2">
                  {selectedMyth.safeReplacement.why}
                </p>
                <div className="text-[10px] text-emerald-700 bg-emerald-100/70 px-2 py-1 rounded-md">
                  <strong>Paso de aplicación:</strong> {selectedMyth.safeReplacement.step}
                </div>
              </div>
            </div>

            {/* Modal actions */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowResultCard(false)}
                className="min-h-[40px] py-2 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 flex-1 sm:flex-initial"
              >
                Cerrar
              </button>

              <button
                onClick={() => handleApplyReplacement(selectedMyth)}
                className="min-h-[40px] py-2 px-3.5 rounded-lg text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white flex items-center justify-center gap-1.5 shadow-xs flex-1 sm:flex-initial"
              >
                <Sparkles className="w-4 h-4" />
                <span>Aplicar reemplazo seguro en piel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Action Footer */}
      <div className="p-2.5 sm:p-3 bg-white border-t border-slate-200 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            <span className="font-bold text-slate-800">
              {isAllTested ? '¡Todos los mitos analizados!' : 'Continúa desmintiendo'}
            </span>
            <div className="text-[11px] text-slate-500">
              {isAllTested
                ? 'Desbloquea la insignia de Cazador de Mitos.'
                : 'Protege tu piel evitando recetas caseras abrasivas.'}
            </div>
          </div>

          <button
            onClick={onStartMythsQuiz}
            className="min-h-[40px] py-2 px-3.5 text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto"
          >
            <Award className="w-4 h-4 text-white" />
            <span>Mini Quiz de Mitos</span>
          </button>
        </div>
      </div>
    </div>
  );
};
