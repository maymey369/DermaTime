/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId, useRef } from 'react';
import { RoutineIngredient } from '../data/skincareData';
import { IngredientFlipCard } from './IngredientFlipCard';
import { useAccessibleModal } from '../utils/useAccessibleModal';

interface FlipCardModalProps {
  ingredient: RoutineIngredient;
  onAddToFlask?: (ingredient: RoutineIngredient) => void;
  isInFlask?: boolean;
  onClose: () => void;
}

export const FlipCardModal: React.FC<FlipCardModalProps> = ({
  ingredient,
  onAddToFlask,
  isInFlask,
  onClose,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useAccessibleModal({
    isOpen: true,
    onClose,
    containerRef: panelRef,
  });

  return (
    <div
      className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="max-w-md w-full focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="sr-only">
          Ficha de ingrediente: {ingredient.name}
        </h2>
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha de ingrediente"
            className="text-amber-200 hover:text-white font-bold bg-[#1A130B]/90 px-3.5 py-2 rounded-full border border-amber-400 text-xs shadow-md min-h-[40px] flex items-center justify-center"
          >
            Cerrar ✕
          </button>
        </div>

        <IngredientFlipCard
          ingredient={ingredient}
          onAddToFlask={onAddToFlask}
          isInFlask={isInFlask}
        />
      </div>
    </div>
  );
};
