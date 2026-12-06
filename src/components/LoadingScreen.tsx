/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

interface LoadingScreenProps {
  onLoaded: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onLoaded }) => {
  const [progress, setProgress] = useState<number>(10);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onLoaded, 260);
          return 100;
        }
        return prev + Math.floor(Math.random() * 20) + 12;
      });
    }, 150);

    return () => clearInterval(interval);
  }, [onLoaded]);

  const pct = Math.min(100, progress);

  return (
    <div className="fixed inset-0 z-50 dt-night-surface text-[#F2EADB] flex flex-col items-center justify-center p-4 select-none overflow-hidden">
      {/* Subtle Skin Spirit & Astral Auras */}
      <div className="absolute w-80 h-80 rounded-full bg-[#83D9D1]/12 blur-3xl pointer-events-none" />
      <div className="absolute w-64 h-64 translate-x-12 -translate-y-8 rounded-full bg-[#B9ACDF]/14 blur-3xl pointer-events-none" />
      <div className="absolute w-48 h-48 -translate-x-14 translate-y-12 rounded-full bg-[#D4AC62]/10 blur-3xl pointer-events-none" />

      {/* Alchemical & Spirit Flask SVG */}
      <div className="relative w-28 h-36 mb-4 flex items-center justify-center">
        <div className="absolute inset-3 rounded-full border border-[#83D9D1]/20 animate-softAura pointer-events-none" />
        <svg viewBox="0 0 100 130" className="w-full h-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="flaskClip">
              <path d="M40 10 L60 10 L60 40 L88 110 C92 120 84 125 76 125 L24 125 C16 125 8 120 12 110 L40 40 Z" />
            </clipPath>
            <linearGradient id="liquidGrad" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#83D9D1" />
              <stop offset="50%" stopColor="#B9ACDF" />
              <stop offset="100%" stopColor="#29475A" />
            </linearGradient>
          </defs>

          <g clipPath="url(#flaskClip)">
            <rect
              x="0"
              y={125 - (pct / 100) * 95}
              width="100"
              height="100"
              fill="url(#liquidGrad)"
              className="transition-all duration-200 ease-out"
            />
            <circle cx="35" cy="105" r="3" fill="#F2EADB" opacity="0.6" />
            <circle cx="65" cy="95" r="2.5" fill="#83D9D1" opacity="0.7" />
            <circle cx="50" cy="115" r="2" fill="#B9ACDF" opacity="0.75" />
          </g>

          <path
            d="M40 10 L60 10 L60 40 L88 110 C92 120 84 125 76 125 L24 125 C16 125 8 120 12 110 L40 40 Z"
            fill="none"
            stroke="#D4AC62"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="36" y="6" width="28" height="6" rx="2" fill="#D4AC62" />
        </svg>
      </div>

      <h1 className="font-serif font-bold text-2xl text-[#F2EADB] tracking-wide mb-1 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#83D9D1]" />
        <span>DermaTime</span>
      </h1>
      <p className="text-xs text-[#C6D2E1] mb-4">
        Preparando el laboratorio de la piel...
      </p>

      <div className="w-52 bg-[#0D1627] h-2 rounded-full border border-[#83D9D1]/35 overflow-hidden mb-1.5 shadow-inner">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, #D4AC62 0%, #83D9D1 55%, #B9ACDF 100%)',
          }}
        />
      </div>
      <span className="text-[11px] text-[#83D9D1] font-mono tabular-nums font-semibold">
        {pct}%
      </span>
    </div>
  );
};
