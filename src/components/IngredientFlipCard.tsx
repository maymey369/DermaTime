/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoutineIngredient, CHEMICAL_FAMILIES } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  RotateCw,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  FlaskConical,
  Sun,
  Moon,
  Info,
} from 'lucide-react';

interface IngredientFlipCardProps {
  ingredient: RoutineIngredient;
  onAddToFlask?: (ingredient: RoutineIngredient) => void;
  isInFlask?: boolean;
  className?: string;
}

export const IngredientFlipCard: React.FC<IngredientFlipCardProps> = ({
  ingredient,
  onAddToFlask,
  isInFlask = false,
  className = '',
}) => {
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const family = CHEMICAL_FAMILIES[ingredient.family];

  const handleFlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFlipped(!isFlipped);
    soundFx.playClick();
  };

  return (
    <div className={`perspective-1000 w-full min-h-[300px] select-none ${className}`}>
      <div
        className={`relative w-full h-full duration-500 transform-style-3d transition-transform ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* ================= FRENTE (ANVERSO) ================= */}
        <div className="w-full h-full backface-hidden rounded-2xl bg-[#FFFDF9] border-2 border-amber-300/80 shadow-md p-4 flex flex-col justify-between text-slate-800">
          <div>
            {/* Top Bar: Family Badge & Timing */}
            <div className="flex items-center justify-between gap-1 mb-2">
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${family.badgeBg}`}
              >
                <span>{family.icon}</span>
                <span>{family.name}</span>
              </span>

              <div className="flex items-center gap-1 text-[11px] text-slate-500 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                {ingredient.timing === 'AM' && <Sun className="w-3 h-3 text-amber-500" />}
                {ingredient.timing === 'PM' && <Moon className="w-3 h-3 text-purple-500" />}
                {ingredient.timing === 'AM_PM' && <Sparkles className="w-3 h-3 text-sky-500" />}
                <span>{ingredient.timing}</span>
              </div>
            </div>

            {/* Title & Level */}
            <h3 className="font-serif font-black text-base text-slate-900 leading-snug mb-1">
              {ingredient.name}
            </h3>

            <div className="flex items-center gap-1 text-[10px] text-slate-500 mb-2.5">
              <span className="font-bold uppercase tracking-wider text-amber-800">Nivel:</span>
              <span className="font-semibold capitalize text-slate-700">{ingredient.level}</span>
              <span>•</span>
              <span className="font-bold uppercase tracking-wider text-amber-800">Paso:</span>
              <span className="font-semibold text-slate-700">Paso {ingredient.stepOrder}</span>
            </div>

            {/* Para qué sirve */}
            <div className="mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                ¿Para qué sirve?
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">{ingredient.whatItDoes}</p>
            </div>

            {/* Tipos de piel recomendados */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Tipos de piel recomendados:
              </span>
              <div className="flex flex-wrap gap-1">
                {ingredient.recommendedSkinTypes.map((type, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-medium bg-amber-100/70 text-amber-900 px-2 py-0.5 rounded-md border border-amber-200/60"
                  >
                    {type}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Card Controls */}
          <div className="pt-3 mt-3 border-t border-amber-200/60 flex items-center justify-between gap-2">
            <button
              onClick={handleFlip}
              className="py-1.5 px-2.5 text-xs font-semibold text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-300 flex items-center gap-1 transition-all"
            >
              <RotateCw className="w-3 h-3 text-amber-600" />
              <span>Ver Advertencias ↷</span>
            </button>

            {onAddToFlask && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToFlask(ingredient);
                }}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs ${
                  isInFlask
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>{isInFlask ? 'En el Matraz ✓' : 'Colocar en Matraz'}</span>
              </button>
            )}
          </div>
        </div>

        {/* ================= REVERSO ================= */}
        <div className="w-full h-full backface-hidden rotate-y-180 absolute inset-0 rounded-2xl bg-[#FFF9EE] border-2 border-amber-400/90 shadow-md p-4 flex flex-col justify-between text-slate-800">
          <div>
            {/* Reverse Header */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-200">
              <span className="font-serif font-bold text-xs text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Seguridad e Incompatibilidades
              </span>
              <button
                onClick={handleFlip}
                className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-1 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-300"
              >
                <RotateCw className="w-3 h-3" />
                Frente
              </button>
            </div>

            {/* Incompatible With */}
            <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200 text-xs mb-2.5">
              <div className="font-bold text-rose-800 text-[11px] mb-0.5 flex items-center gap-1">
                <span>⛔ Con qué NO mezclarlo:</span>
              </div>
              <div className="font-semibold text-rose-950 text-xs mb-1">
                {ingredient.incompatibleWith}
              </div>
              <p className="text-[11px] text-rose-900/90 leading-snug">
                {ingredient.incompatibilityReason}
              </p>
            </div>

            {/* Dato Curioso Alquímico */}
            <div className="p-2.5 rounded-xl bg-amber-100/70 border border-amber-300 text-xs">
              <div className="font-bold text-amber-900 text-[11px] mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Dato Curioso Alquímico:</span>
              </div>
              <p className="text-[11px] text-amber-950 leading-relaxed italic">
                &ldquo;{ingredient.curiousFact}&rdquo;
              </p>
            </div>
          </div>

          {/* Reverse Footer */}
          <div className="pt-2 border-t border-amber-200 flex items-center justify-between">
            <span className="text-[10px] text-amber-800 italic">
              Colección Alquímica de la Piel
            </span>
            <button
              onClick={handleFlip}
              className="py-1 px-3 text-xs font-bold bg-[#0B2B4A] text-white rounded-lg hover:bg-[#0B2B4A]/90"
            >
              Voltear al Frente ↶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
