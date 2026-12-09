/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  FlaskConical,
  Search,
  BookOpen,
  Plus,
  Trash2,
  Sparkles,
  Info,
  Sun,
  Moon,
} from 'lucide-react';

interface IngredientShelvesDrawerProps {
  flaskIngredients: RoutineIngredient[];
  onAddIngredient: (ing: RoutineIngredient) => void;
  onRemoveIngredient: (id: string) => void;
  onInspectCard: (ing: RoutineIngredient) => void;
  className?: string;
}

export const IngredientShelvesDrawer: React.FC<IngredientShelvesDrawerProps> = ({
  flaskIngredients,
  onAddIngredient,
  onRemoveIngredient,
  onInspectCard,
  className = '',
}) => {
  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId | 'todas'>('acidos');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const flaskIds = flaskIngredients.map((i) => i.id);

  // Filtered ingredients for shelves
  const filteredIngredients = DETAILED_INGREDIENTS.filter((ing) => {
    const matchesFamily = selectedFamily === 'todas' || ing.family === selectedFamily;
    const matchesSearch =
      !searchQuery.trim() ||
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ing.whatItDoes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      CHEMICAL_FAMILIES[ing.family].name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFamily && matchesSearch;
  });

  return (
    <div className={`flex flex-col bg-[#FDFBF7] rounded-2xl border-2 border-amber-300/80 shadow-md overflow-hidden ${className}`}>
      {/* 1. Apothecary Wooden Drawers Bar (Family Tabs) */}
      <div className="bg-[#1C130B] p-2.5 border-b border-amber-600/50">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-serif font-black text-xs text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
            <span className="text-amber-400">⚗️</span>
            Estantes de Familias Químicas
          </span>
          <span className="text-[10px] text-amber-300/80 font-sans">
            Toca un activo para agregarlo al matraz
          </span>
        </div>

        {/* Scrollable Family Buttons */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => {
              setSelectedFamily('todas');
              soundFx.playClick();
            }}
            className={`px-2.5 py-1 rounded-xl text-xs font-serif font-bold shrink-0 transition-all border ${
              selectedFamily === 'todas'
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                : 'bg-white/10 text-amber-200 border-white/10 hover:bg-white/15'
            }`}
          >
            Todas
          </button>

          {Object.values(CHEMICAL_FAMILIES).map((fam) => {
            const isSelected = selectedFamily === fam.id;
            return (
              <button
                key={fam.id}
                data-testid={`drawer-family-${fam.id}`}
                onClick={() => {
                  setSelectedFamily(fam.id);
                  soundFx.playClick();
                }}
                className={`px-2.5 py-1 rounded-xl text-xs font-serif font-bold shrink-0 transition-all flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                    : 'bg-white/10 text-amber-200 border-white/10 hover:bg-white/15'
                }`}
              >
                <span>{fam.icon}</span>
                <span>{fam.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Search & Active Family Sub-Banner */}
      <div className="px-3 py-2 bg-amber-50/70 border-b border-amber-200/70 flex items-center justify-between gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-amber-700 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar ingrediente por nombre o beneficio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white text-xs pl-8 pr-3 py-1 rounded-lg border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-sans"
          />
        </div>

        {selectedFamily !== 'todas' && (
          <span className="text-[11px] font-semibold text-amber-900 hidden sm:inline">
            {CHEMICAL_FAMILIES[selectedFamily].description}
          </span>
        )}
      </div>

      {/* 3. Ingredient Cards on Shelf Grid */}
      <div className="p-2.5 sm:p-3 overflow-y-auto max-h-[38dvh] sm:max-h-[290px] grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
        {filteredIngredients.map((ing) => {
          const isAdded = flaskIds.includes(ing.id);
          const fam = CHEMICAL_FAMILIES[ing.family];

          return (
            <div
              key={ing.id}
              className={`p-2.5 rounded-xl border text-xs transition-all flex flex-col justify-between ${
                isAdded
                  ? 'bg-emerald-50/80 border-emerald-300 shadow-2xs'
                  : 'bg-white border-amber-200/90 hover:border-amber-400'
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-start justify-between gap-1 mb-1">
                  <span className="font-serif font-black text-slate-900 leading-snug">
                    {ing.name}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase shrink-0 ${fam.badgeBg}`}
                  >
                    {fam.icon} {ing.level}
                  </span>
                </div>

                {/* Short benefit */}
                <p className="text-[11px] text-slate-600 line-clamp-2 mb-1.5 leading-snug">
                  {ing.whatItDoes}
                </p>
              </div>

              {/* Bottom Shelf Actions */}
              <div className="flex items-center justify-between pt-1.5 border-t border-amber-100 mt-1">
                <button
                  onClick={() => onInspectCard(ing)}
                  className="text-[10px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 transition-all"
                >
                  <BookOpen className="w-3 h-3 text-amber-600" />
                  <span>Ver Tarjeta ↷</span>
                </button>

                <button
                  data-testid={isAdded ? `drawer-ing-remove-${ing.id}` : `drawer-ing-add-${ing.id}`}
                  onClick={() => {
                    soundFx.playClick();
                    if (isAdded) {
                      onRemoveIngredient(ing.id);
                    } else {
                      onAddIngredient(ing);
                    }
                  }}
                  className={`py-1 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-2xs ${
                    isAdded
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 border border-rose-300'
                      : 'bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Trash2 className="w-3 h-3" />
                      <span>Quitar</span>
                    </>
                  ) : (
                    <>
                      <FlaskConical className="w-3 h-3 text-[#0EA5E9]" />
                      <span>Al Matraz +</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
