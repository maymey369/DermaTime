/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, Sparkles, Scroll, RotateCw } from 'lucide-react';
import { soundFx } from '../utils/audio';

interface ParchmentCardModalProps {
  title: string;
  subtitle?: string;
  content: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
}

export const ParchmentCardModal: React.FC<ParchmentCardModalProps> = ({
  title,
  subtitle,
  content,
  isOpen,
  onClose,
  onAction,
  actionLabel,
  className = '',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-3 select-none animate-fadeIn">
      {/* Click outside backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-3xs pointer-events-auto"
        onClick={() => {
          soundFx.playClick();
          onClose();
        }}
      />

      {/* Small Floating Parchment Card (Max 30% screen coverage) */}
      <div
        className={`relative pointer-events-auto w-full max-w-sm sm:max-w-md bg-[#FFFDF6] border-4 border-amber-500/90 rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col justify-between z-10 text-slate-900 overflow-hidden ${className}`}
        style={{
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5), inset 0 0 40px rgba(212, 175, 55, 0.15)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle watermark parchment icon */}
        <div className="absolute -right-4 -bottom-4 opacity-10 pointer-events-none">
          <Scroll className="w-32 h-32 text-amber-900" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-2 mb-2.5 border-b-2 border-amber-300/80">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-amber-200/80 border border-amber-400 text-amber-900">
              <Scroll className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif font-black text-sm sm:text-base text-amber-950 leading-tight">
                {title}
              </h3>
              {subtitle && <p className="text-[10px] text-amber-900/70 font-sans">{subtitle}</p>}
            </div>
          </div>

          <button
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="text-amber-900 hover:text-rose-700 p-1 text-sm font-bold transition-all"
            title="Cerrar tarjeta"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="text-xs text-slate-800 leading-relaxed font-sans mb-4 max-h-[45vh] overflow-y-auto">
          {content}
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-amber-300/60">
          <button
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="py-1.5 px-3 rounded-xl text-xs font-serif font-semibold text-amber-900 hover:bg-amber-100"
          >
            Cerrar
          </button>

          {onAction && actionLabel && (
            <button
              onClick={() => {
                soundFx.playSuccess();
                onAction();
                onClose();
              }}
              className="py-1.5 px-4 rounded-xl text-xs font-serif font-black bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white shadow-md flex items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
