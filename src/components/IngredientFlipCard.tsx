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
  FlaskConical,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';

interface IngredientFlipCardProps {
  ingredient: RoutineIngredient;
  onAddToFlask?: (ingredient: RoutineIngredient) => void;
  isInFlask?: boolean;
  status?: 'experimentado' | 'descubierto' | 'pendiente';
  className?: string;
}

export const IngredientFlipCard: React.FC<IngredientFlipCardProps> = ({
  ingredient,
  onAddToFlask,
  isInFlask = false,
  status,
  className = '',
}) => {
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const family = CHEMICAL_FAMILIES[ingredient.family];

  const handleFlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFlipped(!isFlipped);
    soundFx.playClick();
  };

  const levelLabel =
    ingredient.level === 'leve'
      ? 'Uso básico'
      : ingredient.level === 'moderada'
        ? 'Uso intermedio'
        : 'Uso avanzado';

  const levelTextColor =
    ingredient.level === 'leve'
      ? 'text-[#1E543E]'
      : ingredient.level === 'moderada'
        ? 'text-[#29475A]'
        : 'text-[#4B3F72]';

  const timingLabel =
    ingredient.timing === 'AM' ? 'Uso AM' : ingredient.timing === 'PM' ? 'Uso PM' : 'AM y PM';

  return (
    <div className={`perspective-1000 w-full min-h-[320px] sm:min-h-[348px] select-none ${className}`}>
      <div
        className={`relative w-full h-full duration-300 transform-style-3d transition-transform ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* ================= ANVERSO: LÁMINA CLÍNICA EDITORIAL (SIN CAJAS ANIDADAS) ================= */}
        <article className="w-full h-full backface-hidden rounded-2xl dt-dossier-surface border border-[#5D7E96]/35 shadow-lg p-3.5 sm:p-5 flex flex-col justify-between text-[#162635] overflow-y-auto max-h-[80dvh] sm:max-h-none">
          <div className="space-y-3.5">
            {/* Specimen Vial + Unboxed Metadata */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#5D7E96]/20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#17243A] border border-[#D4AC62]/50 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
                    <path
                      d="M14 5 H22 V13 L28 27 C29 29.5 27 31 24.5 31 H11.5 C9 31 7 29.5 8 27 L14 13 Z"
                      fill="#0E1728"
                      stroke="#D4AC62"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10.5 23 L25.5 23 L27.3 27.3 C28 29 26.7 30 24.5 30 H11.5 C9.3 30 8 29 8.7 27.3 Z"
                      fill={ingredient.liquidColor}
                      fillOpacity="0.88"
                    />
                  </svg>
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#29475A] flex items-center gap-1 truncate">
                    <span aria-hidden="true">{family.icon}</span>
                    <span className="truncate">{family.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#314A5E] mt-0.5">
                    {ingredient.timing === 'AM' && <Sun className="w-3 h-3 text-[#9E6E14]" />}
                    {ingredient.timing === 'PM' && <Moon className="w-3 h-3 text-[#574596]" />}
                    {ingredient.timing === 'AM_PM' && <Sparkles className="w-3 h-3 text-[#216375]" />}
                    <span>{timingLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Paso {ingredient.stepOrder}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-0.5 shrink-0">
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${levelTextColor}`}>
                  {ingredient.level === 'leve' ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{levelLabel}</span>
                </span>
                {status && (
                  <span
                    className={`text-xs font-mono font-bold ${
                      status === 'experimentado'
                        ? 'text-[#175B49]'
                        : status === 'descubierto'
                          ? 'text-[#2B5972]'
                          : 'text-[#314A5E]'
                    }`}
                  >
                    {status === 'experimentado'
                      ? '✓ Experimentado'
                      : status === 'descubierto'
                        ? '• Descubierto'
                        : 'Pendiente'}
                  </span>
                )}
              </div>
            </div>

            <h3 className="font-serif font-bold text-base sm:text-lg text-[#132232] leading-snug">
              {ingredient.name}
            </h3>

            {/* Flowing Open Prose (Zero nested boxes) */}
            <div className="divide-y divide-[#5D7E96]/16 text-xs leading-relaxed">
              <p className="pb-2.5 text-[#223545]">{ingredient.whatItDoes}</p>
              <p className="py-2 text-[#183847]">
                <strong className="text-[#29475A]">Pieles ideales:</strong>{' '}
                {ingredient.recommendedSkinTypes.join(' · ')}
              </p>
              <p className="pt-2 text-[#6E2626]">
                <strong>Precaución:</strong> {ingredient.incompatibleWith}
                {ingredient.requiresSunscreenNextDay ? ' · Requiere SPF diario.' : ''}
              </p>
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-[#5D7E96]/20 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleFlip}
              className="dt-touch-target-40 text-xs font-semibold text-[#29475A] hover:text-[#17243A] flex items-center gap-1.5 py-2 px-1 underline underline-offset-4 min-h-[40px]"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Química y riesgo</span>
            </button>

            {onAddToFlask && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToFlask(ingredient);
                }}
                className={`py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[40px] ${
                  isInFlask ? 'dt-btn-spirit' : 'dt-btn-primary'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{isInFlask ? 'En el matraz' : 'Colocar en matraz'}</span>
              </button>
            )}
          </div>
        </article>

        {/* ================= REVERSO: SEGURIDAD Y QUÍMICA NOCTURNA ================= */}
        <article className="w-full h-full backface-hidden rotate-y-180 absolute inset-0 rounded-2xl dt-night-surface border border-[#83D9D1]/32 shadow-lg p-3.5 sm:p-5 flex flex-col justify-between text-[#F2EADB] overflow-y-auto max-h-[80dvh] sm:max-h-none">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#83D9D1]/20">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D98583]" />
                <span className="font-serif font-bold text-sm text-[#FAF2E2]">
                  Seguridad y Química
                </span>
              </div>
              <button
                type="button"
                onClick={handleFlip}
                className="dt-touch-target-40 text-xs font-semibold text-[#83D9D1] hover:text-white flex items-center gap-1 py-1 px-1.5 min-h-[40px]"
              >
                <RotateCw className="w-3 h-3" />
                <span>Anverso</span>
              </button>
            </div>

            <div className="divide-y divide-[#83D9D1]/16 text-xs leading-relaxed">
              <div className="pb-2.5 space-y-1">
                <div className="font-serif font-bold text-[#D98583]">Incompatibilidades</div>
                <div className="font-semibold text-[#F6DFDF]">{ingredient.incompatibleWith}</div>
                <p className="text-[#E3C6C6]">{ingredient.incompatibilityReason}</p>
              </div>

              <div className="py-2.5">
                <div className="font-serif font-bold text-[#83D9D1] mb-0.5">Rol químico</div>
                <p className="text-[#D4E8F0]">{ingredient.chemicalRole}</p>
              </div>

              <blockquote className="pt-2.5 font-serif italic text-[#DCD6EE]">
                <span aria-hidden="true" className="text-[#B9ACDF] not-italic mr-1.5">✦</span>
                &ldquo;{ingredient.curiousFact}&rdquo;
              </blockquote>
            </div>
          </div>

          <div className="pt-3 border-t border-[#83D9D1]/20 flex items-center justify-between gap-2">
            <span className="text-xs text-[#C6D2E3] truncate">{ingredient.name}</span>
            <button
              type="button"
              onClick={handleFlip}
              className="dt-touch-target-40 text-xs font-serif font-bold text-[#D4AC62] hover:text-white underline underline-offset-4 py-1 min-h-[40px] flex items-center"
            >
              Volver al frente
            </button>
          </div>
        </article>
      </div>
    </div>
  );
};
