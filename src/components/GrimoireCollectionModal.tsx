/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  MODERN_MYTHS,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
} from '../data/skincareData';
import { IngredientFlipCard } from './IngredientFlipCard';
import { soundFx } from '../utils/audio';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import {
  BookOpen,
  Sparkles,
  AlertTriangle,
  RotateCw,
  Search,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface GrimoireCollectionModalProps {
  discoveredIngredientIds: string[];
  testedMythIds: string[];
  onAddToFlask?: (ingredient: RoutineIngredient) => void;
  flaskIngredientIds?: string[];
  onClose: () => void;
}

export const GrimoireCollectionModal: React.FC<GrimoireCollectionModalProps> = ({
  discoveredIngredientIds,
  testedMythIds,
  onAddToFlask,
  flaskIngredientIds = [],
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'ingredientes' | 'mitos'>('ingredientes');
  const [selectedFamily, setSelectedFamily] = useState<ChemicalFamilyId | 'todas'>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [flippedMythIds, setFlippedMythIds] = useState<string[]>([]);

  const toggleMythFlip = (id: string) => {
    soundFx.playClick();
    setFlippedMythIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredIngredients = DETAILED_INGREDIENTS.filter((ing) => {
    const matchesFamily = selectedFamily === 'todas' || ing.family === selectedFamily;
    const matchesSearch =
      !searchQuery.trim() ||
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ing.whatItDoes.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFamily && matchesSearch;
  });

  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title="Grimorio Alquímico de la Piel"
      subtitle="Compendio de principios activos y mitos analizados con evidencia"
      headerIcon={<BookOpen className="w-5 h-5" />}
      headerExtra={
        <div className="hidden sm:block text-xs font-mono tabular-nums text-[#83D9D1] pr-1">
          {activeTab === 'ingredientes'
            ? `Descubiertos ${discoveredIngredientIds.length}/${DETAILED_INGREDIENTS.length}`
            : `Analizados ${testedMythIds.length}/${MODERN_MYTHS.length}`}
        </div>
      }
      maxWidthClass="max-w-4xl"
      surfaceVariant="wood"
      bodyClassName="p-0 flex flex-col"
      closeLabel="Cerrar grimorio"
    >
      {/* Typographic Mode Navigation (No Capsule Boxes) */}
      <div className="px-5 sm:px-7 border-b border-[#83D9D1]/18 bg-[#0E1728]/78 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('ingredientes');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'ingredientes'
                ? 'text-[#FAF3E3]'
                : 'text-[#9DB1C9] hover:text-white'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${activeTab === 'ingredientes' ? 'text-[#83D9D1]' : 'opacity-70'}`} />
            <span>Activos ({DETAILED_INGREDIENTS.length})</span>
            {activeTab === 'ingredientes' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D4AC62] via-[#83D9D1] to-transparent"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('mitos');
              soundFx.playClick();
            }}
            className={`relative py-3 text-xs sm:text-[13px] font-serif font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'mitos'
                ? 'text-[#FAF3E3]'
                : 'text-[#9DB1C9] hover:text-white'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'mitos' ? 'text-[#D98583]' : 'opacity-70'}`} />
            <span>Mitos ({MODERN_MYTHS.length})</span>
            {activeTab === 'mitos' && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#D98583] via-[#B9ACDF] to-transparent"
              />
            )}
          </button>
        </div>

        <span className="sm:hidden text-xs font-mono tabular-nums text-[#83D9D1]">
          {activeTab === 'ingredientes'
            ? `${discoveredIngredientIds.length}/${DETAILED_INGREDIENTS.length} probados`
            : `${testedMythIds.length}/${MODERN_MYTHS.length} probados`}
        </span>
      </div>

      {/* Open Search & Chemical Family Filter Bar */}
      {activeTab === 'ingredientes' && (
        <div className="px-5 sm:px-7 py-4 border-b border-[#83D9D1]/16 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#83D9D1] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar principio activo o función..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-[#F2EADB] placeholder:text-[#7E92AF] pl-6 pr-3 py-1.5 border-b border-[#83D9D1]/28 focus:outline-none focus:border-[#83D9D1]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setSelectedFamily('todas');
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all min-h-[32px] ${
                selectedFamily === 'todas'
                  ? 'dt-btn-primary font-bold'
                  : 'text-[#C6D4E5] hover:text-white hover:bg-[#1E314D]/60'
              }`}
            >
              Todas las familias
            </button>

            {Object.values(CHEMICAL_FAMILIES).map((fam) => (
              <button
                type="button"
                key={fam.id}
                onClick={() => {
                  soundFx.playClick();
                  setSelectedFamily(fam.id);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all min-h-[32px] ${
                  selectedFamily === fam.id
                    ? 'bg-[#29475A] text-[#FAF3E3] font-semibold ring-1 ring-[#83D9D1]/70'
                    : 'text-[#C6D4E5] hover:text-white hover:bg-[#1E314D]/60'
                }`}
              >
                <span aria-hidden="true">{fam.icon}</span>
                <span>{fam.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cards Showcase */}
      <div className="p-5 sm:p-7">
        {activeTab === 'ingredientes' ? (
          filteredIngredients.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredIngredients.map((ing) => (
                <IngredientFlipCard
                  key={ing.id}
                  ingredient={ing}
                  onAddToFlask={onAddToFlask}
                  isInFlask={flaskIngredientIds.includes(ing.id)}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[#B7C6DA]">
              No se encontraron activos que coincidan con &ldquo;{searchQuery}&rdquo;.
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MODERN_MYTHS.map((myth) => {
              const isFlipped = flippedMythIds.includes(myth.id);
              const isMythTested = testedMythIds.includes(myth.id);

              return (
                <div key={myth.id} className="perspective-1000 w-full min-h-[326px] select-none">
                  <div
                    className={`relative w-full h-full duration-300 transform-style-3d transition-transform ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* Myth Front (Open Editorial Layout without inner nested boxes) */}
                    <article className="w-full h-full backface-hidden rounded-2xl bg-[#162238]/95 border border-[#D98583]/38 shadow-lg p-5 flex flex-col justify-between text-[#F2EADB]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#D98583]/22">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#D98583]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Mito casero viral</span>
                          </span>
                          <div className="flex items-center gap-2 min-w-0">
                            {isMythTested && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6BBF9B] shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Probado</span>
                              </span>
                            )}
                            <span className="text-[#B9ACDF] truncate">{myth.ingredient}</span>
                          </div>
                        </div>

                        <h3 className="font-serif font-bold text-base sm:text-lg text-[#FAF3E3] leading-snug">
                          {myth.title}
                        </h3>

                        <blockquote className="font-serif italic text-xs sm:text-[13px] text-[#D8E3F0] leading-relaxed">
                          &ldquo;{myth.claim}&rdquo;
                        </blockquote>

                        <p className="pt-2 border-t border-[#D98583]/18 text-xs text-[#F2D5D4] leading-relaxed">
                          <strong className="text-[#D98583]">Efecto real en piel:</strong>{' '}
                          {myth.reactionDescription}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-[#83D9D1]/18 flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleMythFlip(myth.id)}
                          className="dt-btn-primary py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[38px]"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Ver veredicto científico</span>
                        </button>
                      </div>
                    </article>

                    {/* Myth Reverse (Pearl Clinical Verdict without inner boxes) */}
                    <article className="w-full h-full backface-hidden rotate-y-180 absolute inset-0 rounded-2xl dt-dossier-surface border border-[#83D9D1]/45 shadow-lg p-5 flex flex-col justify-between text-[#162635]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between pb-2.5 border-b border-[#5D7E96]/22">
                          <span className="font-serif font-bold text-xs sm:text-sm text-[#1E543E] flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-[#2E6E58]" />
                            <span>Sustituto dermatológico</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleMythFlip(myth.id)}
                            className="text-xs font-semibold text-[#29475A] hover:text-[#17243A] flex items-center gap-1"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Frente</span>
                          </button>
                        </div>

                        <p className="text-xs sm:text-[13px] text-[#213544] leading-relaxed">
                          {myth.scientificExplanation}
                        </p>

                        <div className="pt-2.5 border-t border-[#5D7E96]/18 text-xs text-[#194231] space-y-0.5">
                          <div className="font-serif font-bold text-[#1D543D]">
                            Reemplazo seguro: {myth.safeReplacement.ingredient}
                          </div>
                          <p className="leading-snug">{myth.safeReplacement.why}</p>
                        </div>

                        <p className="text-xs text-[#29475A] italic">
                          ✦ &ldquo;{myth.curiousFact}&rdquo;
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#5D7E96]/20 flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleMythFlip(myth.id)}
                          className="text-xs font-serif font-bold text-[#29475A] hover:text-[#17243A] underline underline-offset-4 py-1"
                        >
                          Voltear al frente
                        </button>
                      </div>
                    </article>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AlchemicalModalShell>
  );
};
