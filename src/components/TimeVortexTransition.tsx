/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { HistoricalEra } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import { Compass } from 'lucide-react';
import { EraMedallion } from './ui/EraMedallion';
import { getEraVisualTheme } from '../utils/eraTheme';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface TimeVortexTransitionProps {
  era: HistoricalEra;
  onFinish: () => void;
}

export const TimeVortexTransition: React.FC<TimeVortexTransitionProps> = ({ era, onFinish }) => {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    soundFx.playTimeWarpWhoosh();
    const timer = setTimeout(
      () => {
        onFinish();
      },
      reducedMotion ? 220 : 1350
    );
    return () => clearTimeout(timer);
  }, [onFinish, reducedMotion]);

  const theme = getEraVisualTheme(era.id);

  return (
    <div
      className={`fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden ${
        reducedMotion ? '' : 'animate-backdropIn'
      }`}
    >
      {/* Night-Blue & Petrol astral vortex backdrop */}
      <div className="absolute inset-0 bg-radial from-[#29475A]/45 via-[#17243A]/90 to-[#0B1322]/96 backdrop-blur-md" />

      {/* Astrolabe Portal Rings (disabled when user prefers reduced motion) */}
      <div className="relative flex items-center justify-center">
        {!reducedMotion && (
          <>
            <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full border-2 border-dashed border-[#D4AC62]/75 animate-spin duration-1000" />
            <div className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-dotted border-[#83D9D1]/75 animate-spin duration-700 reverse" />
            <div className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border border-[#B9ACDF]/45" />
            <div className="absolute w-36 h-36 rounded-full bg-radial from-[#83D9D1]/35 via-[#B9ACDF]/22 to-transparent blur-lg animate-softAura" />
          </>
        )}

        {/* Center Era Medallion Plaque */}
        <div
          className={`relative text-center text-[#F2EADB] px-7 py-5 rounded-2xl dt-night-surface border border-[#D4AC62]/65 ring-1 ring-inset ring-[#83D9D1]/25 shadow-[0_24px_60px_rgba(4,9,20,0.8)] flex flex-col items-center ${
            reducedMotion ? '' : 'animate-fadeIn'
          }`}
        >
          <EraMedallion eraId={era.id} size={56} active visited className="mb-2.5" />
          <div className="text-xs uppercase font-mono tracking-widest text-[#83D9D1] flex items-center justify-center gap-1.5 mb-1">
            <Compass className={`w-3.5 h-3.5 text-[#D4AC62] ${reducedMotion ? '' : 'animate-spin'}`} />
            <span>Travesía temporal</span>
          </div>
          <h2 className="font-serif font-bold text-xl text-[#F2EADB]">{era.name}</h2>
          <p className="font-mono text-xs text-[#C7BBE6] mt-0.5 tabular-nums">{era.period}</p>
          <p className="text-xs font-medium text-[#EBD08F] mt-1">{theme.eraTag}</p>
        </div>
      </div>
    </div>
  );
};
