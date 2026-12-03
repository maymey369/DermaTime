/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  MODERN_MYTHS,
  ModernMyth,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
} from '../data/skincareData';
import { IngredientFlipCard } from './IngredientFlipCard';
import { soundFx } from '../utils/audio';
import {
  BookOpen,
  Sparkles,
  AlertTriangle,
  RotateCw,
  Search,
  Filter,
  CheckCircle2,
  ShieldCheck,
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

  // Toggle myth flip
  const toggleMythFlip = (id: string) => {
    soundFx.playClick();
    setFlippedMythIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Filtered ingredients
  const filteredIngredients = DETAILED_INGREDIENTS.filter((ing) => {
    const matchesFamily = selectedFamily === 'todas' || ing.family === selectedFamily;
    const matchesSearch =
      !searchQuery.trim() ||
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ing.whatItDoes.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFamily && matchesSearch;
  });

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 select-none animate-fadeIn">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl border-2 border-amber-400 flex flex-col">
        {/* Top Ornate Header */}
        <div className="bg-[#1A130B] text-amber-100 px-4 py-3 border-b-2 border-amber-500 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-serif font-black text-base sm:text-lg text-amber-200 tracking-wide flex items-center gap-2">
                <span>Grimorio Alquímico de la Piel</span>
                <span className="text-[10px] font-sans font-normal text-amber-400 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-700/50">
                  Colección de Sabiduría
                </span>
              </h2>
              <p className="text-[11px] text-amber-300/80">
                Tarjetas de principios activos y mitos populares con explicaciones de frente y reverso.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-amber-300 hover:text-white p-1 text-lg font-bold transition-all"
          >
            ✕
          </button>
        </div>

        {/* Tab switcher: Ingredientes vs Mitos */}
        <div className="bg-[#2A1D13] px-4 py-2 border-b border-amber-700/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setActiveTab('ingredientes');
                soundFx.playClick();
              }}
              className={`py-1.5 px-3 rounded-xl text-xs font-serif font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'ingredientes'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'bg-white/10 hover:bg-white/15 text-amber-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Activos Dermatológicos ({DETAILED_INGREDIENTS.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('mitos');
                soundFx.playClick();
              }}
              className={`py-1.5 px-3 rounded-xl text-xs font-serif font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'mitos'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'bg-white/10 hover:bg-white/15 text-amber-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Mitos Desmentidos ({MODERN_MYTHS.length})</span>
            </button>
          </div>

          <div className="text-[11px] text-amber-300 font-serif">
            {activeTab === 'ingredientes' ? (
              <span>
                Probados en matraz:{' '}
                <strong className="text-amber-200">
                  {discoveredIngredientIds.length}/{DETAILED_INGREDIENTS.length}
                </strong>
              </span>
            ) : (
              <span>
                Mitos testeados:{' '}
                <strong className="text-amber-200">
                  {testedMythIds.length}/{MODERN_MYTHS.length}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Search & Family Filter Bar (for Ingredients) */}
        {activeTab === 'ingredientes' && (
          <div className="p-3 bg-amber-50/80 border-b border-amber-200/80 flex flex-col sm:flex-row gap-2 shrink-0">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-amber-700 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por activo o beneficio..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white text-xs pl-8 pr-3 py-1.5 rounded-xl border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-sans"
              />
            </div>

            {/* Family Filter Pills */}
            <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none">
              <button
                onClick={() => setSelectedFamily('todas')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all ${
                  selectedFamily === 'todas'
                    ? 'bg-[#0B2B4A] text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-amber-100/70 border border-amber-300'
                }`}
              >
                Todas
              </button>

              {Object.values(CHEMICAL_FAMILIES).map((fam) => (
                <button
                  key={fam.id}
                  onClick={() => setSelectedFamily(fam.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium shrink-0 flex items-center gap-1 transition-all ${
                    selectedFamily === fam.id
                      ? 'bg-[#0B2B4A] text-white font-bold shadow-2xs'
                      : 'bg-white text-slate-700 hover:bg-amber-100/70 border border-amber-300'
                  }`}
                >
                  <span>{fam.icon}</span>
                  <span className="hidden xs:inline">{fam.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'ingredientes' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            /* Mitos Flip Cards */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MODERN_MYTHS.map((myth) => {
                const isFlipped = flippedMythIds.includes(myth.id);

                return (
                  <div
                    key={myth.id}
                    className="perspective-1000 w-full min-h-[300px] select-none"
                  >
                    <div
                      className={`relative w-full h-full duration-500 transform-style-3d transition-transform ${
                        isFlipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* Myth Front */}
                      <div className="w-full h-full backface-hidden rounded-2xl bg-[#FFFDF9] border-2 border-rose-300 shadow-md p-4 flex flex-col justify-between text-slate-800">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              Mito Casero Viral
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {myth.ingredient}
                            </span>
                          </div>

                          <h3 className="font-serif font-black text-base text-slate-900 leading-snug mb-2">
                            {myth.title}
                          </h3>

                          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs italic text-amber-950 mb-3">
                            &ldquo;{myth.claim}&rdquo;
                          </div>

                          <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                            <strong>Efecto real observado en piel:</strong>{' '}
                            {myth.reactionDescription}
                          </div>
                        </div>

                        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
                          <button
                            onClick={() => toggleMythFlip(myth.id)}
                            className="py-1.5 px-3 rounded-lg text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white flex items-center gap-1 transition-all"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Ver Veredicto y Reemplazo ↷</span>
                          </button>
                        </div>
                      </div>

                      {/* Myth Reverse */}
                      <div className="w-full h-full backface-hidden rotate-y-180 absolute inset-0 rounded-2xl bg-[#FFF9EE] border-2 border-emerald-400 shadow-md p-4 flex flex-col justify-between text-slate-800">
                        <div>
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-200">
                            <span className="font-serif font-bold text-xs text-emerald-900 flex items-center gap-1">
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                              Explicación y Sustituto Seguro
                            </span>
                            <button
                              onClick={() => toggleMythFlip(myth.id)}
                              className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-1 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-300"
                            >
                              <RotateCw className="w-3 h-3" />
                              Frente
                            </button>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed mb-2.5">
                            {myth.scientificExplanation}
                          </p>

                          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 mb-2">
                            <div className="font-bold text-emerald-900 text-[11px] mb-0.5">
                              ✨ Reemplazo dermatológico seguro:
                            </div>
                            <div className="font-semibold text-emerald-800 text-xs">
                              {myth.safeReplacement.ingredient}
                            </div>
                            <p className="text-[11px] text-emerald-900/90 leading-snug">
                              {myth.safeReplacement.why}
                            </p>
                          </div>

                          <div className="p-2 rounded-xl bg-amber-100/70 border border-amber-300 text-[11px] text-amber-950 italic">
                            <strong>Dato Curioso:</strong> &ldquo;{myth.curiousFact}&rdquo;
                          </div>
                        </div>

                        <div className="pt-2 border-t border-amber-200 flex justify-end">
                          <button
                            onClick={() => toggleMythFlip(myth.id)}
                            className="py-1 px-3 text-xs font-bold bg-[#0B2B4A] text-white rounded-lg hover:bg-[#0B2B4A]/90"
                          >
                            Voltear al Frente ↶
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
