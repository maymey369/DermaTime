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
    <section
      aria-label="Estantes de Familias Químicas"
      className={`flex flex-col dt-apothecary-wood rounded-2xl border border-[#D4AC62]/45 shadow-[0_14px_34px_rgba(4,9,20,0.48)] overflow-hidden ${className}`}
    >
      {/* 1. Apothecary Shelf Header & Family Controls */}
      <div className="bg-gradient-to-b from-[#1A2840] to-[#121D30] px-3 py-2.5 border-b border-[#D4AC62]/35">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-serif font-bold text-xs sm:text-[13px] text-[#EBD08F] tracking-wide flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
            <span>Estantes de Familias Químicas</span>
          </span>
          <span className="text-[11px] text-[#B9CCE0] font-sans">
            Toca un activo para incorporarlo al matraz
          </span>
        </div>

        {/* Scrollable Alchemical Shelf Tabs */}
        <div
          role="tablist"
          aria-label="Familias químicas"
          className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedFamily === 'todas'}
            onClick={() => {
              setSelectedFamily('todas');
              soundFx.playClick();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-serif font-bold shrink-0 transition-all whitespace-nowrap min-h-[34px] ${
              selectedFamily === 'todas'
                ? 'dt-btn-primary'
                : 'bg-[#1A2B44]/85 text-[#D8E2EE] border border-[#83D9D1]/20 hover:border-[#D4AC62]/60 hover:text-[#FAF3E3]'
            }`}
          >
            Todas
          </button>

          {Object.values(CHEMICAL_FAMILIES).map((fam) => {
            const isSelected = selectedFamily === fam.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                key={fam.id}
                data-testid={`drawer-family-${fam.id}`}
                onClick={() => {
                  setSelectedFamily(fam.id);
                  soundFx.playClick();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-serif font-bold shrink-0 transition-all flex items-center gap-1.5 whitespace-nowrap min-h-[34px] ${
                  isSelected
                    ? 'dt-btn-primary'
                    : 'bg-[#1A2B44]/85 text-[#D8E2EE] border border-[#83D9D1]/20 hover:border-[#D4AC62]/60 hover:text-[#FAF3E3]'
                }`}
              >
                <span aria-hidden="true">{fam.icon}</span>
                <span>{fam.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Search & Active Family Description Bar */}
      <div className="px-3 py-2 bg-[#0E1828]/90 border-b border-[#83D9D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#83D9D1] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Buscar ingrediente por nombre o beneficio"
            placeholder="Buscar activo o beneficio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#15243B] text-[#F2EADB] placeholder:text-[#8FA4BF] text-xs pl-8 pr-3 py-1.5 rounded-lg border border-[#D4AC62]/35 focus:outline-none focus:border-[#83D9D1] font-sans min-h-[34px]"
          />
        </div>

        {selectedFamily !== 'todas' && (
          <p className="text-[11px] font-medium text-[#D8E3F0] leading-snug sm:text-right flex-1">
            {CHEMICAL_FAMILIES[selectedFamily].description}
          </p>
        )}
      </div>

      {/* 3. Apothecary Compartments Grid (Warm Parchment & Brass Hairlines) */}
      <div className="p-2.5 sm:p-3 bg-[#0E1728]/70 overflow-y-auto max-h-[38dvh] sm:max-h-[300px] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filteredIngredients.length === 0 ? (
          <div className="col-span-full py-6 text-center text-xs text-[#C6D5E6] font-serif">
            No hay activos en este estante que coincidan con «{searchQuery}».
          </div>
        ) : (
          filteredIngredients.map((ing) => {
            const isAdded = flaskIds.includes(ing.id);
            const fam = CHEMICAL_FAMILIES[ing.family];

            return (
              <div
                key={ing.id}
                className={`p-3 rounded-xl border text-xs transition-all flex flex-col justify-between ${
                  isAdded
                    ? 'bg-gradient-to-b from-[#DFEFE7] to-[#CDE5D9] border-[#3D7F63] ring-1 ring-[#6BBF9B]/70 shadow-[0_4px_14px_rgba(61,127,99,0.22)]'
                    : 'dt-apothecary-tray border-[#C39B51]/55 hover:border-[#D4AC62] shadow-[0_4px_12px_rgba(4,9,20,0.28)]'
                }`}
              >
                <div>
                  {/* Header row: Title + Legible Intensity Label */}
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full border border-[#1B2434]/35 mt-1 shrink-0"
                        style={{ backgroundColor: ing.liquidColor }}
                      />
                      <span className="font-serif font-bold text-[13px] text-[#182233] leading-snug break-words">
                        {ing.name}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 whitespace-nowrap tracking-wide capitalize ${
                        ing.level === 'avanzada'
                          ? 'bg-[#7F1D1D]/12 text-[#7F1D1D] border-[#991B1B]/30'
                          : ing.level === 'moderada'
                            ? 'bg-[#78350F]/12 text-[#78350F] border-[#92400E]/30'
                            : 'bg-[#14532D]/12 text-[#14532D] border-[#166534]/30'
                      }`}
                    >
                      {fam.icon} {ing.level}
                    </span>
                  </div>

                  {/* Scientific benefit description */}
                  <p className="text-[11px] sm:text-xs text-[#2B374B] line-clamp-2 mb-2 leading-relaxed">
                    {ing.whatItDoes}
                  </p>
                </div>

                {/* Bottom Shelf Actions with subtle gold hairline */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#B8924A]/30 mt-1">
                  <button
                    type="button"
                    onClick={() => onInspectCard(ing)}
                    className="dt-btn-secondary-parchment text-[11px] font-serif font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg min-h-[32px]"
                  >
                    <BookOpen className="w-3 h-3 text-[#7C5B21]" />
                    <span>Ver Tarjeta ↷</span>
                  </button>

                  <button
                    type="button"
                    data-testid={isAdded ? `drawer-ing-remove-${ing.id}` : `drawer-ing-add-${ing.id}`}
                    onClick={() => {
                      soundFx.playClick();
                      if (isAdded) {
                        onRemoveIngredient(ing.id);
                      } else {
                        onAddIngredient(ing);
                      }
                    }}
                    className={`py-1 px-3 rounded-lg text-xs font-serif font-bold flex items-center gap-1.5 min-h-[32px] ${
                      isAdded ? 'dt-btn-danger-soft' : 'dt-btn-spirit'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Trash2 className="w-3 h-3" />
                        <span>Quitar</span>
                      </>
                    ) : (
                      <>
                        <FlaskConical className="w-3 h-3 text-[#83D9D1]" />
                        <span>Al Matraz +</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
