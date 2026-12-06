/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RoutineIngredient } from '../data/skincareData';
import { IngredientFlipCard } from './IngredientFlipCard';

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
  return (
    <div
      className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end mb-2">
          <button
            onClick={onClose}
            className="text-amber-200 hover:text-white font-bold bg-[#1A130B]/80 px-2.5 py-1 rounded-full border border-amber-400 text-xs shadow-md"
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
