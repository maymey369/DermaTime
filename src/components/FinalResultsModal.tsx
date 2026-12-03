/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, Sparkles, HeartPulse, RotateCcw, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ALL_BADGES } from './BadgesModal';

interface FinalResultsModalProps {
  score: number;
  skinHealth: number;
  unlockedBadgeIds: string[];
  onRestart: () => void;
  onClose: () => void;
}

export const FinalResultsModal: React.FC<FinalResultsModalProps> = ({
  score,
  skinHealth,
  unlockedBadgeIds,
  onRestart,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 animate-fadeIn">
        {/* Header */}
        <div className="text-center pb-3 border-b border-slate-100">
          <div className="text-3xl mb-1">🎓</div>
          <h2 className="text-lg font-black text-slate-900">
            DermaTime: Resultados Finales
          </h2>
          <p className="text-xs text-slate-500">
            Balance integral de tu viaje en el tiempo y tu aprendizaje dermocosmético
          </p>
        </div>

        {/* Core Stats Overview */}
        <div className="grid grid-cols-3 gap-2.5 my-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
              Puntaje Total
            </div>
            <div className="text-xl font-black text-[#0EA5E9] flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4 text-[#0EA5E9]" />
              {score}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
              Salud de la Piel
            </div>
            <div className="text-xl font-black text-[#10B981] flex items-center justify-center gap-1">
              <HeartPulse className="w-4 h-4 text-[#10B981]" />
              {skinHealth}%
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
              Insignias
            </div>
            <div className="text-xl font-black text-amber-500 flex items-center justify-center gap-1">
              <Award className="w-4 h-4 text-amber-500" />
              {unlockedBadgeIds.length}/{ALL_BADGES.length}
            </div>
          </div>
        </div>

        {/* Insignias logradas */}
        <div className="mb-4">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
            Insignias Desbloqueadas:
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_BADGES.map((b) => {
              const isEarned = unlockedBadgeIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                    isEarned
                      ? 'bg-amber-50 text-amber-900 border-amber-200 shadow-2xs'
                      : 'bg-slate-100 text-slate-400 border-slate-200 opacity-50'
                  }`}
                  title={b.name}
                >
                  <span className="text-sm">{b.icon}</span>
                  <span className="font-semibold">{b.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lo que aprendiste */}
        <div className="space-y-2 mb-4 text-xs">
          <div className="font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            Lo que aprendiste para cuidar tu piel:
          </div>

          <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1.5 text-emerald-950">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Fotoprotección no negociable:</strong> El protector solar SPF 50+ diario es el escudo antienvejecimiento más probado por la ciencia.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>El pH fisiológico importa:</strong> La piel es ácida (~5.0). El limón (pH 2) causa quemaduras con el sol y el bicarbonato (pH 9) destruye las ceramidas.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Química de compatibilidad:</strong> Los activos potentes como el retinol y los exfoliantes químicos (AHA/BHA) deben alternarse en días distintos para no sobre-exfoliar.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Ingredientes, no marcas:</strong> La efectividad reside en la molécula activa, su concentración y el vehículo cosmético, no en el marketing.
              </span>
            </div>
          </div>
        </div>

        {/* Safety Disclaimer */}
        <div className="p-2.5 bg-slate-100 rounded-xl text-[11px] text-slate-600 mb-4 text-center">
          Orientación educativa; ante dudas o condiciones dermatológicas consulta siempre a un médico dermatólogo.
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={onRestart}
            className="py-2.5 px-3.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar partida
          </button>

          <button
            onClick={onClose}
            className="py-2.5 px-5 rounded-xl text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white shadow-xs transition-all"
          >
            Volver al juego
          </button>
        </div>
      </div>
    </div>
  );
};
