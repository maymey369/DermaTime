/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  GameMode,
  CameraPerspective,
  GraphicsQuality,
} from './Direct3DLab';
import {
  SkinState,
  HistoricalEra,
  RoutineIngredient,
  ModernMyth,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
  DETAILED_INGREDIENTS,
  calculateSkinHealthScore,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  Clock,
  FlaskConical,
  User,
  Sparkles,
  Settings,
  HeartPulse,
  ChevronRight,
  ChevronLeft,
  Eye,
  Layers,
  Box,
  Smile,
} from 'lucide-react';

interface DirectGameHudProps {
  skinState: SkinState;
  score: number;
  currentEra: HistoricalEra;
  activeMode: GameMode;
  activePerspective: CameraPerspective;
  graphicsQuality: GraphicsQuality;
  mentorBubbleText: string | null;
  onModeChange: (mode: GameMode) => void;
  onPerspectiveChange: (p: CameraPerspective) => void;
  onSelectIngredientSlot: (ing: RoutineIngredient) => void;
  onTapMentor: () => void;
  onOpenSettings: () => void;
  selectedFamily: ChemicalFamilyId;
  onFamilyChange: (fam: ChemicalFamilyId) => void;
}

const FAMILY_IDS: ChemicalFamilyId[] = [
  'acidos',
  'retinoides',
  'antioxidantes',
  'hidratantes',
  'barrera',
  'filtros',
  'antiacne',
];

export const DirectGameHud: React.FC<DirectGameHudProps> = ({
  skinState,
  score,
  currentEra,
  activeMode,
  activePerspective,
  graphicsQuality,
  mentorBubbleText,
  onModeChange,
  onPerspectiveChange,
  onSelectIngredientSlot,
  onTapMentor,
  onOpenSettings,
  selectedFamily,
  onFamilyChange,
}) => {
  const health = calculateSkinHealthScore(skinState);
  const familyIndex = FAMILY_IDS.indexOf(selectedFamily);

  const handleNextFamily = () => {
    soundFx.playClick();
    const nextIdx = (familyIndex + 1) % FAMILY_IDS.length;
    onFamilyChange(FAMILY_IDS[nextIdx]);
  };

  const handlePrevFamily = () => {
    soundFx.playClick();
    const prevIdx = (familyIndex - 1 + FAMILY_IDS.length) % FAMILY_IDS.length;
    onFamilyChange(FAMILY_IDS[prevIdx]);
  };

  const familyIngredients = DETAILED_INGREDIENTS.filter((i) => i.family === selectedFamily).slice(0, 6);
  const famMeta = CHEMICAL_FAMILIES[selectedFamily];

  return (
    <>
      {/* 1. TOP MINIMALIST BAR (<15% screen coverage) */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none p-2 sm:p-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Era Seal Stamp */}
          <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-2xl bg-[#1A120B]/90 border-2 border-amber-500/80 text-amber-100 shadow-lg backdrop-blur-sm">
            <span className="text-base">{currentEra.badgeIcon}</span>
            <span className="font-serif font-black text-xs text-amber-200">{currentEra.name}</span>
          </div>

          {/* Center: Fine Skin Health Bar */}
          <div className="pointer-events-auto flex items-center gap-2 px-3 py-1 rounded-2xl bg-[#1A120B]/90 border-2 border-amber-500/85 text-amber-100 shadow-lg backdrop-blur-sm">
            <HeartPulse className="w-3.5 h-3.5 text-[#10B981]" />
            <div className="text-xs font-bold">
              <span>Piel: </span>
              <span className={health >= 70 ? 'text-[#10B981]' : health >= 40 ? 'text-amber-400' : 'text-rose-400'}>
                {health}%
              </span>
            </div>
          </div>

          {/* Right: Score & Gear Settings */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="flex items-center gap-1 px-3 py-1 rounded-2xl bg-[#1A120B]/90 border-2 border-amber-500/80 text-amber-200 text-xs font-bold shadow-lg backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{score} pts</span>
            </div>

            <button
              onClick={() => {
                soundFx.playClick();
                onOpenSettings();
              }}
              className="p-1.5 rounded-2xl bg-[#1A120B]/90 border-2 border-amber-500/85 text-amber-200 hover:text-white shadow-lg backdrop-blur-sm transition-all"
              title="Ajustes y Menú"
            >
              <Settings className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </div>
      </header>

      {/* 1.5. PERSPECTIVE NAV BAR (Floating Top-Center/Right below header) */}
      <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1.5 p-1 rounded-2xl bg-[#1A120B]/85 border border-amber-500/60 shadow-xl backdrop-blur-md">
        <button
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('panoramica');
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-serif font-bold transition-all flex items-center gap-1 ${
            activePerspective === 'panoramica'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-amber-200 hover:bg-amber-950/50'
          }`}
          title="Vista Panorámica del Laboratorio"
        >
          <Box className="w-3.5 h-3.5" /> Panorámica
        </button>
        <button
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('ingredientes');
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-serif font-bold transition-all flex items-center gap-1 ${
            activePerspective === 'ingredientes'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-amber-200 hover:bg-amber-950/50'
          }`}
          title="Vista de Estantes e Ingredientes"
        >
          <Layers className="w-3.5 h-3.5" /> Estantes
        </button>
        <button
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('experimentacion');
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-serif font-bold transition-all flex items-center gap-1 ${
            activePerspective === 'experimentacion'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-amber-200 hover:bg-amber-950/50'
          }`}
          title="Estación de Experimentación y Caldero"
        >
          <FlaskConical className="w-3.5 h-3.5" /> Caldero
        </button>
        <button
          onClick={() => {
            soundFx.playClick();
            onPerspectiveChange('analisis');
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-serif font-bold transition-all flex items-center gap-1 ${
            activePerspective === 'analisis'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-amber-200 hover:bg-amber-950/50'
          }`}
          title="Análisis Cinematográfico del Rostro"
        >
          <Smile className="w-3.5 h-3.5" /> Rostro
        </button>
      </div>

      {/* 2. MENTOR SPEECH BUBBLE (Appears bottom-left near mentor) */}
      <div className="fixed bottom-28 left-4 z-30 pointer-events-auto max-w-xs animate-fadeIn">
        <div
          onClick={() => {
            soundFx.playClick();
            onTapMentor();
          }}
          className="relative bg-[#FFFDF6] border-2 border-amber-500 rounded-2xl p-3 shadow-xl cursor-pointer hover:border-amber-600 transition-all text-slate-900"
          style={{
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4), inset 0 0 20px rgba(212, 175, 55, 0.1)',
          }}
        >
          <div className="flex items-center gap-1.5 mb-1 text-[10px] font-serif font-bold text-amber-900">
            <span>🧙‍♂️ Maestro Alquimio</span>
            <span className="text-[9px] opacity-60">(Toca para repetir)</span>
          </div>
          <p className="text-xs text-slate-800 leading-snug font-sans">
            {mentorBubbleText ||
              `¡Bienvenido al laboratorio 3D! Explora los estantes, usa el caldero o analiza el rostro del personaje.`}
          </p>
        </div>
      </div>

      {/* 3. CORNER MODE SWITCHER ICONS (Right side) */}
      <div className="fixed right-3 bottom-28 z-30 pointer-events-auto flex flex-col gap-2">
        <button
          onClick={() => {
            soundFx.playClick();
            onModeChange('historia');
          }}
          className={`p-3 rounded-2xl border-2 transition-all shadow-xl flex items-center justify-center ${
            activeMode === 'historia'
              ? 'bg-amber-400 text-slate-950 border-amber-300 scale-105'
              : 'bg-[#1C130B]/90 text-amber-200 border-amber-500/80 hover:bg-[#1C130B]'
          }`}
          title="Modo Historia (Gira el astrolabio en 3D)"
        >
          <Clock className="w-5 h-5" />
        </button>

        <button
          onClick={() => {
            soundFx.playClick();
            onModeChange('alquimia');
          }}
          className={`p-3 rounded-2xl border-2 transition-all shadow-xl flex items-center justify-center ${
            activeMode === 'alquimia'
              ? 'bg-amber-400 text-slate-950 border-amber-300 scale-105'
              : 'bg-[#1C130B]/90 text-amber-200 border-amber-500/80 hover:bg-[#1C130B]'
          }`}
          title="Modo Alquimia (Usa el matraz e inventario)"
        >
          <FlaskConical className="w-5 h-5" />
        </button>

        <button
          onClick={() => {
            soundFx.playClick();
            onModeChange('mitos');
          }}
          className={`p-3 rounded-2xl border-2 transition-all shadow-xl flex items-center justify-center ${
            activeMode === 'mitos'
              ? 'bg-amber-400 text-slate-950 border-amber-300 scale-105'
              : 'bg-[#1C130B]/90 text-amber-200 border-amber-500/80 hover:bg-[#1C130B]'
          }`}
          title="Modo Mitos (Toca objetos en la mesa)"
        >
          <User className="w-5 h-5" />
        </button>
      </div>

      {/* 4. BOTTOM INVENTORY HOTBAR */}
      <footer className="fixed bottom-2 left-0 right-0 z-30 pointer-events-none px-3">
        <div className="max-w-lg mx-auto pointer-events-auto">
          {/* Family Header Selector */}
          <div className="flex items-center justify-between bg-[#1C130B]/90 border-t-2 border-x-2 border-amber-500/80 rounded-t-2xl px-3 py-1 shadow-lg backdrop-blur-md">
            <button
              onClick={handlePrevFamily}
              className="text-amber-300 hover:text-white p-1"
              title="Familia anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-xs font-serif font-black text-amber-200">
              <span>{famMeta.icon}</span>
              <span>{famMeta.name}</span>
            </div>

            <button
              onClick={handleNextFamily}
              className="text-amber-300 hover:text-white p-1"
              title="Siguiente familia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 6 Inventory Slots */}
          <div className="bg-[#120B07]/95 border-2 border-amber-500/90 rounded-b-2xl p-2 shadow-2xl backdrop-blur-md grid grid-cols-6 gap-2">
            {Array.from({ length: 6 }).map((_, idx) => {
              const ing = familyIngredients[idx];

              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (ing) {
                      soundFx.playGlassChime();
                      onSelectIngredientSlot(ing);
                      onPerspectiveChange('experimentacion');
                    }
                  }}
                  className={`relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-1 cursor-pointer transition-all ${
                    ing
                      ? 'bg-amber-950/40 border-amber-400/80 hover:bg-amber-900/50 hover:scale-105 shadow-inner'
                      : 'bg-black/40 border-amber-900/40 opacity-40 cursor-default'
                  }`}
                  title={ing ? `${ing.name} - ${ing.whatItDoes}` : 'Ranura vacía'}
                >
                  {ing ? (
                    <>
                      <div
                        className="w-5 h-5 rounded-full shadow-md mb-1 border border-white/40"
                        style={{ backgroundColor: ing.liquidColor }}
                      />
                      <span className="text-[9px] font-serif font-bold text-amber-200 text-center leading-none truncate w-full">
                        {ing.name.split(' ')[0]}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10px] text-amber-700 font-mono">{idx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </footer>
    </>
  );
};
