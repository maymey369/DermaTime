/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FlaskConical, Sparkles, AlertCircle, CheckCircle, ShieldAlert } from 'lucide-react';

interface ChemistAvatarProps {
  mood?: 'friendly' | 'warning' | 'celebrating' | 'thinking';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ChemistAvatar: React.FC<ChemistAvatarProps> = ({
  mood = 'friendly',
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };

  return (
    <div className={`relative shrink-0 ${sizeClasses[size]} ${className}`}>
      {/* Stylized Chemist Illustration (René Derma) */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-sm select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Background Circle */}
        <circle cx="50" cy="50" r="48" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="3" />

        {/* Lab coat collar & shoulders */}
        <path d="M22 96 C22 75 35 70 50 70 C65 70 78 75 78 96 Z" fill="#FFFFFF" stroke="#0B2B4A" strokeWidth="2.5" />
        <path d="M42 70 L50 82 L58 70 Z" fill="#0EA5E9" />
        {/* Neck */}
        <rect x="44" y="60" width="12" height="14" fill="#FCD34D" rx="4" />

        {/* Head */}
        <circle cx="50" cy="46" r="24" fill="#FDE68A" stroke="#0B2B4A" strokeWidth="2.5" />

        {/* Stylish Modern Hair */}
        <path
          d="M26 44 C26 26 38 20 50 20 C62 20 74 26 74 44 C68 32 58 30 50 30 C40 30 32 34 26 44 Z"
          fill="#1E293B"
        />

        {/* Glasses (Signature Chemist round frames) */}
        <circle cx="41" cy="46" r="8.5" fill="none" stroke="#0B2B4A" strokeWidth="2.5" />
        <circle cx="59" cy="46" r="8.5" fill="none" stroke="#0B2B4A" strokeWidth="2.5" />
        <line x1="49.5" y1="46" x2="50.5" y2="46" stroke="#0B2B4A" strokeWidth="2.5" />

        {/* Eyes inside glasses */}
        {mood === 'warning' ? (
          <>
            <circle cx="41" cy="45" r="2.5" fill="#0B2B4A" />
            <circle cx="59" cy="45" r="2.5" fill="#0B2B4A" />
          </>
        ) : (
          <>
            <circle cx="41" cy="46" r="2" fill="#0B2B4A" />
            <circle cx="59" cy="46" r="2" fill="#0B2B4A" />
            <circle cx="42" cy="45" r="0.8" fill="#FFFFFF" />
            <circle cx="60" cy="45" r="0.8" fill="#FFFFFF" />
          </>
        )}

        {/* Eyebrows */}
        {mood === 'warning' ? (
          <>
            <path d="M34 37 L46 40" stroke="#0B2B4A" strokeWidth="2" strokeLinecap="round" />
            <path d="M66 37 L54 40" stroke="#0B2B4A" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M35 38 Q41 35 47 38" stroke="#0B2B4A" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M53 38 Q59 35 65 38" stroke="#0B2B4A" strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        )}

        {/* Mouth */}
        {mood === 'warning' ? (
          <path d="M44 60 Q50 56 56 60" stroke="#0B2B4A" strokeWidth="2" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M43 56 Q50 63 57 56" stroke="#0B2B4A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        )}
      </svg>

      {/* Mood indicator badge in bottom right corner */}
      <div className="absolute -bottom-1 -right-1 p-1 rounded-full shadow-xs bg-white border border-slate-200">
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
