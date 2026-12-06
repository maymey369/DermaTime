/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, ShieldAlert, FlaskConical } from 'lucide-react';

interface AlquimioAvatarProps {
  mood?: 'friendly' | 'warning' | 'celebrating' | 'thinking';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AlquimioAvatar: React.FC<AlquimioAvatarProps> = ({
  mood = 'friendly',
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-11 h-11',
    md: 'w-16 h-16',
    lg: 'w-22 h-22',
  };

  return (
    <div className={`relative shrink-0 ${sizeClasses[size]} ${className}`}>
      {/* Stylized Alchemist Mentor (Maestro Alquimio) */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-md select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Gold Ring */}
        <circle cx="50" cy="50" r="48" fill="#1A130B" stroke="#D4AF37" strokeWidth="2.5" />

        {/* Background Aura */}
        <circle cx="50" cy="50" r="43" fill="#2E1C0C" />

        {/* Scholar Robes / Velvet Cloak */}
        <path
          d="M18 96 C18 70 32 64 50 64 C68 64 82 70 82 96 Z"
          fill="#3B1E54"
          stroke="#D4AF37"
          strokeWidth="2"
        />
        {/* Golden Cloak Clasp */}
        <circle cx="50" cy="68" r="4.5" fill="#F59E0B" stroke="#FFF" strokeWidth="1" />

        {/* Head */}
        <circle cx="50" cy="45" r="21" fill="#FDE68A" stroke="#2E1C0C" strokeWidth="2" />

        {/* Silver/Grey Beard of Wisdom */}
        <path
          d="M32 48 C32 70 42 82 50 82 C58 82 68 70 68 48 C62 52 50 56 32 48 Z"
          fill="#E2E8F0"
          stroke="#94A3B8"
          strokeWidth="1.5"
        />

        {/* Wise Mustache */}
        <path
          d="M36 50 Q50 56 64 50 Q50 52 36 50 Z"
          fill="#CBD5E1"
          stroke="#94A3B8"
          strokeWidth="1"
        />

        {/* Alchemist Scholar Cap with gold trim */}
        <path
          d="M26 38 C28 18 50 14 74 38 C64 30 36 30 26 38 Z"
          fill="#581C87"
          stroke="#D4AF37"
          strokeWidth="1.5"
        />
        <circle cx="50" cy="22" r="3" fill="#F59E0B" />

        {/* Spectacles (Signature golden alchemical lenses) */}
        <circle cx="42" cy="42" r="7.5" fill="none" stroke="#D4AF37" strokeWidth="2" />
        <circle cx="58" cy="42" r="7.5" fill="none" stroke="#D4AF37" strokeWidth="2" />
        <line x1="49.5" y1="42" x2="50.5" y2="42" stroke="#D4AF37" strokeWidth="2" />

        {/* Eyes (Warm, smiling crescent arcs) */}
        <path
          d="M38 42 Q42 39 46 42"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M54 42 Q58 39 62 42"
          fill="none"
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Eyebrows */}
        <path d="M36 34 Q42 31 48 34" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M52 34 Q58 31 64 34" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>

      {/* Mood indicator badge in bottom right */}
      <div className="absolute -bottom-1 -right-1 p-1 rounded-full shadow-md bg-white border border-amber-300">
        {mood === 'warning' ? (
          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
        ) : mood === 'celebrating' ? (
          <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
        ) : (
          <FlaskConical className="w-3.5 h-3.5 text-[#0EA5E9]" />
        )}
      </div>
    </div>
  );
};
