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
          setTimeout(onLoaded, 300);
          return 100;
        }
        return prev + Math.floor(Math.random() * 20) + 12;
      });
    }, 150);

    return () => clearInterval(interval);
  }, [onLoaded]);

  return (
    <div className="fixed inset-0 z-50 bg-[#160E08] text-amber-100 flex flex-col items-center justify-center p-4 select-none">
      {/* Background ambient glow */}
      <div className="absolute w-72 h-72 rounded-full bg-amber-600/15 blur-3xl" />

      {/* Animated Filling Alchemical Flask SVG */}
      <div className="relative w-28 h-36 mb-4 flex items-center justify-center">
        <svg viewBox="0 0 100 130" className="w-full h-full drop-shadow-xl" xmlns="http://www.w3.org/2000/svg">
          {/* Flask Outer Glass Outline */}
          <path
            d="M40 10 L60 10 L60 40 L88 110 C92 120 84 125 76 125 L24 125 C16 125 8 120 12 110 L40 40 Z"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Flask Lip */}
          <rect x="36" y="6" width="28" height="6" rx="2" fill="#D4AF37" />

          {/* Liquid Fill Clip Path */}
          <defs>
            <clipPath id="flaskClip">
              <path d="M40 10 L60 10 L60 40 L88 110 C92 120 84 125 76 125 L24 125 C16 125 8 120 12 110 L40 40 Z" />
            </clipPath>
          </defs>

          {/* Rising Glowing Liquid */}
          <g clipPath="url(#flaskClip)">
            <rect
              x="0"
              y={125 - (Math.min(100, progress) / 100) * 95}
              width="100"
              height="100"
              fill="url(#liquidGrad)"
              className="transition-all duration-200 ease-out"
            />
            {/* Bubbles in liquid */}
            <circle cx="35" cy="105" r="3" fill="#FFF" opacity="0.6" />
            <circle cx="65" cy="95" r="2.5" fill="#FFF" opacity="0.5" />
            <circle cx="50" cy="115" r="2" fill="#FFF" opacity="0.7" />
          </g>

          <linearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="60%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0B2B4A" />
          </linearGradient>
        </svg>
      </div>

      {/* Title & Progress */}
      <h1 className="font-serif font-black text-xl text-amber-200 tracking-wide mb-1 flex items-center gap-1.5">
        <Sparkles className="w-4 h-4 text-amber-400" />
        <span>DermaTime</span>
      </h1>
      <p className="text-xs text-amber-300/80 mb-3 font-sans">
        Preparando el laboratorio de la piel...
      </p>

      {/* Progress Bar */}
      <div className="w-48 bg-slate-900 h-2 rounded-full border border-amber-500/40 overflow-hidden mb-1">
        <div
          className="bg-gradient-to-r from-amber-400 to-[#0EA5E9] h-full rounded-full transition-all duration-200"
          style={{ width: `${Math.min(100, progress)}%` }}
        />
      </div>
      <span className="text-[10px] text-amber-400 font-bold">{Math.min(100, progress)}%</span>
    </div>
  );
};
