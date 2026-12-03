/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SkinState, calculateSkinHealthScore } from '../data/skincareData';
import { Droplet, Flame, SunMedium, ShieldCheck, HeartPulse, Sparkles } from 'lucide-react';

interface SkinStatusBarsProps {
  state: SkinState;
  score: number;
  className?: string;
}

export const SkinStatusBars: React.FC<SkinStatusBarsProps> = ({
  state,
  score,
  className = '',
}) => {
  const healthScore = calculateSkinHealthScore(state);

  // Status color helpers
  const getHealthColor = (val: number) => {
    if (val >= 75) return 'text-[#10B981] bg-emerald-50 border-emerald-200';
    if (val >= 45) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  return (
    <div className={`bg-white/95 rounded-xl border border-slate-200 shadow-xs p-3 ${className}`}>
      {/* Top Header: Overall Skin Health + Score */}
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-100 text-[#10B981]">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Salud de la piel
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">{healthScore}%</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${getHealthColor(healthScore)}`}>
                {healthScore >= 75 ? 'Óptima' : healthScore >= 45 ? 'Comprometida' : 'En Riesgo'}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Puntaje</div>
          <div className="text-lg font-black text-[#0EA5E9] flex items-center justify-end gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#0EA5E9]" />
            <span>{score} pts</span>
          </div>
        </div>
      </div>

      {/* 4 Core Status Bars */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* 1. Hidratación */}
        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="flex items-center gap-1 font-medium">
              <Droplet className="w-3.5 h-3.5 text-[#0EA5E9]" />
              Hidratación
            </span>
            <span className="font-bold text-[#0EA5E9]">{Math.round(state.hydration)}%</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#0EA5E9] h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, state.hydration))}%` }}
            />
          </div>
        </div>

        {/* 2. Barrera Cutánea */}
        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
              Barrera
            </span>
            <span className="font-bold text-[#10B981]">{Math.round(state.barrierHealth)}%</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#10B981] h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, state.barrierHealth))}%` }}
            />
          </div>
        </div>

        {/* 3. Irritación */}
        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="flex items-center gap-1 font-medium">
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              Irritación
            </span>
            <span className={`font-bold ${state.irritation > 30 ? 'text-rose-600' : 'text-slate-600'}`}>
              {Math.round(state.irritation)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                state.irritation > 50 ? 'bg-rose-500' : state.irritation > 25 ? 'bg-amber-500' : 'bg-slate-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, state.irritation))}%` }}
            />
          </div>
        </div>

        {/* 4. Manchas */}
        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
          <div className="flex items-center justify-between text-slate-700 mb-1">
            <span className="flex items-center gap-1 font-medium">
              <SunMedium className="w-3.5 h-3.5 text-amber-600" />
              Manchas
            </span>
            <span className={`font-bold ${state.hyperpigmentation > 30 ? 'text-amber-700' : 'text-slate-600'}`}>
              {Math.round(state.hyperpigmentation)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-amber-600 h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, state.hyperpigmentation))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
