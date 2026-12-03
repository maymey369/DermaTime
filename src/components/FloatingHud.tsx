/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CameraViewZone, GraphicsQuality } from './FullScreenAlchemistLab3D';
import { SkinState, HistoricalEra, calculateSkinHealthScore } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  Clock,
  Sparkles,
  HelpCircle,
  Layers,
  Award,
  Volume2,
  VolumeX,
  RotateCcw,
  ShieldCheck,
  CheckCircle,
  BookOpen,
  Camera,
  HeartPulse,
  Settings,
  User,
  FlaskConical,
} from 'lucide-react';

interface FloatingHudProps {
  skinState: SkinState;
  score: number;
  currentEra: HistoricalEra;
  activeViewZone: CameraViewZone;
  graphicsQuality: GraphicsQuality;
  isMuted: boolean;
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  activePanel: 'timetravel' | 'myths' | 'routine' | 'mentor' | null;
  onSelectPanel: (panel: 'timetravel' | 'myths' | 'routine' | 'mentor' | null) => void;
  onZoneChange: (zone: CameraViewZone) => void;
  onQualityChange: (quality: GraphicsQuality) => void;
  onToggleMute: () => void;
  onOpenGrimoire: () => void;
  onOpenBadges: () => void;
  onOpenResults: () => void;
  onOpenTutorial: () => void;
  onRestart: () => void;
}

export const FloatingHud: React.FC<FloatingHudProps> = ({
  skinState,
  score,
  currentEra,
  activeViewZone,
  graphicsQuality,
  isMuted,
  unlockedBadgesCount,
  totalBadgesCount,
  activePanel,
  onSelectPanel,
  onZoneChange,
  onQualityChange,
  onToggleMute,
  onOpenGrimoire,
  onOpenBadges,
  onOpenResults,
  onOpenTutorial,
  onRestart,
}) => {
  const health = calculateSkinHealthScore(skinState);

  const cycleQuality = () => {
    soundFx.playClick();
    if (graphicsQuality === 'alta') onQualityChange('media');
    else if (graphicsQuality === 'media') onQualityChange('baja');
    else onQualityChange('alta');
  };

  return (
    <>
      {/* ================= BARRA SUPERIOR FINA (TOP HUD) ================= */}
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none p-2 sm:p-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Logo & Era & Skin Health */}
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            {/* Title / Era Badge */}
            <button
              onClick={() => {
                soundFx.playClick();
                onSelectPanel(activePanel === 'timetravel' ? null : 'timetravel');
              }}
              className="px-2.5 py-1 rounded-xl bg-[#1A120B]/85 hover:bg-[#1A120B] border border-amber-400/80 text-amber-100 flex items-center gap-1.5 shadow-md backdrop-blur-sm transition-all"
              title="Cambiar época / Viaje en el tiempo"
            >
              <span className="text-base">{currentEra.badgeIcon}</span>
              <div className="text-left">
                <div className="font-serif font-black text-xs text-amber-200 leading-none">
                  {currentEra.name}
                </div>
                <div className="text-[9px] text-amber-300/80 font-sans leading-none mt-0.5">
                  {currentEra.period}
                </div>
              </div>
            </button>

            {/* Compact Skin Health Pill */}
            <div className="px-2.5 py-1 rounded-xl bg-[#1A120B]/85 border border-amber-400/60 text-amber-100 flex items-center gap-1.5 shadow-md backdrop-blur-sm">
              <HeartPulse
                className={`w-3.5 h-3.5 ${
                  health >= 70 ? 'text-[#10B981]' : health >= 40 ? 'text-amber-400' : 'text-rose-400'
                }`}
              />
              <div className="text-[11px] font-bold">
                <span>Piel: </span>
                <span className={health >= 70 ? 'text-[#10B981]' : health >= 40 ? 'text-amber-400' : 'text-rose-400'}>
                  {health}%
                </span>
              </div>
            </div>

            {/* Score Pill */}
            <div className="hidden xs:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#1A120B]/85 border border-amber-400/60 text-amber-200 text-[11px] font-bold shadow-md backdrop-blur-sm">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{score} pts</span>
            </div>
          </div>

          {/* Center: Camera View Zone Pills (Quick 3D Navigation) */}
          <div className="hidden md:flex items-center bg-[#1A120B]/85 rounded-xl p-0.5 border border-amber-400/60 shadow-md backdrop-blur-sm pointer-events-auto">
            {(
              [
                { id: 'laboratorio', label: 'Taller', icon: '🏛️' },
                { id: 'mesa', label: 'Mesa', icon: '⚗️' },
                { id: 'estantes', label: 'Estantes', icon: '📚' },
                { id: 'rostro', label: 'Rostro', icon: '🪞' },
              ] as const
            ).map((zone) => (
              <button
                key={zone.id}
                onClick={() => {
                  soundFx.playClick();
                  onZoneChange(zone.id);
                }}
                className={`px-2 py-0.5 rounded-lg text-xs font-serif font-bold transition-all flex items-center gap-1 ${
                  activeViewZone === zone.id
                    ? 'bg-amber-400 text-slate-950 shadow-2xs'
                    : 'text-amber-200/80 hover:text-white'
                }`}
              >
                <span>{zone.icon}</span>
                <span>{zone.label}</span>
              </button>
            ))}
          </div>

          {/* Right: Quick Tools (Grimoire, Quality, Sound, Help) */}
          <div className="flex items-center gap-1 pointer-events-auto">
            {/* Grimoire trigger */}
            <button
              onClick={() => {
                soundFx.playClick();
                onOpenGrimoire();
              }}
              className="py-1 px-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-xs font-serif font-bold flex items-center gap-1 backdrop-blur-sm shadow-md"
              title="Abrir Grimorio de Tarjetas"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Grimorio</span>
            </button>

            {/* Graphics Quality Toggle */}
            <button
              onClick={cycleQuality}
              className="py-1 px-2 rounded-xl bg-[#1A120B]/85 hover:bg-[#1A120B] border border-amber-400/60 text-amber-200 text-xs font-bold backdrop-blur-sm shadow-md flex items-center gap-1"
              title={`Calidad gráfica actual: ${graphicsQuality}. Toca para cambiar.`}
            >
              <Settings className="w-3.5 h-3.5 text-amber-400" />
              <span className="capitalize text-[10px] hidden xs:inline">{graphicsQuality}</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => {
                soundFx.playClick();
                onToggleMute();
              }}
              className="p-1.5 rounded-xl bg-[#1A120B]/85 hover:bg-[#1A120B] border border-amber-400/60 text-white backdrop-blur-sm shadow-md"
              title={isMuted ? 'Activar sonido' : 'Silenciar'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-300" />}
            </button>

            {/* Results / Badges */}
            <button
              onClick={() => {
                soundFx.playClick();
                onOpenResults();
              }}
              className="p-1.5 rounded-xl bg-[#1A120B]/85 hover:bg-[#1A120B] border border-amber-400/60 text-amber-300 backdrop-blur-sm shadow-md"
              title="Ver resultados y trofeos"
            >
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            </button>

            {/* Tutorial */}
            <button
              onClick={() => {
                soundFx.playClick();
                onOpenTutorial();
              }}
              className="p-1.5 rounded-xl bg-[#1A120B]/85 hover:bg-[#1A120B] border border-amber-400/60 text-amber-200 backdrop-blur-sm shadow-md"
              title="Ayuda y tutorial"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ================= MENÚ INFERIOR COMPACTO (BOTTOM DOCK) ================= */}
      <footer className="fixed bottom-2.5 left-0 right-0 z-30 pointer-events-none px-3">
        <div className="max-w-xl mx-auto flex items-center justify-center pointer-events-auto">
          <div className="bg-[#1C130B]/90 border-2 border-amber-400/90 rounded-2xl p-1.5 shadow-2xl backdrop-blur-md flex items-center gap-1 sm:gap-2">
            {/* Modo 1: Historia */}
            <button
              onClick={() => {
                soundFx.playClick();
                onSelectPanel(activePanel === 'timetravel' ? null : 'timetravel');
              }}
              className={`py-1.5 px-3 rounded-xl text-xs font-serif font-bold transition-all flex items-center gap-1.5 border ${
                activePanel === 'timetravel'
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                  : 'text-amber-200/90 hover:bg-white/10 border-transparent'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Modo 1: Historia</span>
            </button>

            {/* Modo 2: Mitos */}
            <button
              onClick={() => {
                soundFx.playClick();
                onSelectPanel(activePanel === 'myths' ? null : 'myths');
              }}
              className={`py-1.5 px-3 rounded-xl text-xs font-serif font-bold transition-all flex items-center gap-1.5 border ${
                activePanel === 'myths'
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                  : 'text-amber-200/90 hover:bg-white/10 border-transparent'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>Modo 2: Mitos</span>
            </button>

            {/* Modo 3: Alquimia */}
            <button
              onClick={() => {
                soundFx.playClick();
                onSelectPanel(activePanel === 'routine' ? null : 'routine');
              }}
              className={`py-1.5 px-3 rounded-xl text-xs font-serif font-bold transition-all flex items-center gap-1.5 border ${
                activePanel === 'routine'
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                  : 'text-amber-200/90 hover:bg-white/10 border-transparent'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Modo 3: Alquimia</span>
            </button>

            {/* Mentor Alquimio Quick Button */}
            <button
              onClick={() => {
                soundFx.playClick();
                onSelectPanel(activePanel === 'mentor' ? null : 'mentor');
              }}
              className={`p-1.5 rounded-xl transition-all border ${
                activePanel === 'mentor'
                  ? 'bg-purple-600 text-white border-purple-300 shadow-sm'
                  : 'text-amber-200 hover:bg-white/10 border-transparent'
              }`}
              title="Consultar al Maestro Alquimio"
            >
              <User className="w-4 h-4 text-purple-300" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};
