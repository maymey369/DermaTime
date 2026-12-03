/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { HistoricalEra } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import { Sparkles, Compass } from 'lucide-react';

interface TimeVortexTransitionProps {
  era: HistoricalEra;
  onFinish: () => void;
}

export const TimeVortexTransition: React.FC<TimeVortexTransitionProps> = ({ era, onFinish }) => {
  useEffect(() => {
    soundFx.playTimeWarpWhoosh();
    const timer = setTimeout(() => {
      onFinish();
    }, 1400);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden animate-fadeIn">
      {/* Background radial time warp glow */}
      <div className="absolute inset-0 bg-radial from-amber-400/30 via-slate-950/70 to-slate-950/95 backdrop-blur-md" />

      {/* Swirling Portals */}
      <div className="relative flex items-center justify-center">
        {/* Outer Vortex Ring */}
        <div className="w-80 h-80 sm:w-96 sm:h-96 rounded-full border-4 border-dashed border-amber-400/80 animate-spin duration-1000" />

        {/* Middle Chromatic Ring */}
        <div className="absolute w-60 h-60 sm:w-72 sm:h-72 rounded-full border-2 border-dotted border-sky-400 animate-spin duration-700 reverse" />

        {/* Inner Light Core */}
        <div className="absolute w-36 h-36 rounded-full bg-gradient-to-tr from-amber-300 via-amber-100 to-sky-300 blur-lg animate-pulse" />

        {/* Center Era Information Badge */}
        <div className="absolute text-center text-amber-100 px-6 py-4 rounded-2xl bg-[#1A120B]/90 border-2 border-amber-400 shadow-2xl backdrop-blur-md animate-fadeIn">
          <div className="text-3xl mb-1">{era.badgeIcon}</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-amber-400 flex items-center justify-center gap-1 mb-1">
            <Compass className="w-3.5 h-3.5 animate-spin" />
            <span>VIAJE EN EL TIEMPO</span>
          </div>
          <h2 className="font-serif font-black text-xl text-amber-200">
            {era.name}
          </h2>
          <p className="text-xs text-amber-300/80 mt-0.5">{era.period}</p>
        </div>
      </div>
    </div>
  );
};
