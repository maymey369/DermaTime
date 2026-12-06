/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, ChevronDown, Sparkles } from 'lucide-react';
import { soundFx } from '../utils/audio';

interface FloatingParchmentPanelProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export const FloatingParchmentPanel: React.FC<FloatingParchmentPanelProps> = ({
  title,
  subtitle,
  icon,
  isOpen,
  onClose,
  children,
  className = '',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex items-end md:items-center justify-end p-2 sm:p-4 md:p-6 animate-fadeIn">
      {/* Click outside to close backdrop (semi-transparent) */}
      <div
        className="absolute inset-0 bg-slate-950/30 backdrop-blur-2xs pointer-events-auto"
        onClick={() => {
          soundFx.playClick();
          onClose();
        }}
      />

      {/* Floating Parchment Drawer / Box */}
      <div
        className={`relative pointer-events-auto w-full md:w-[560px] lg:w-[620px] max-h-[85vh] md:max-h-[90vh] bg-[#FFFDF8] border-2 border-amber-400/90 rounded-3xl shadow-2xl overflow-hidden flex flex-col z-10 text-slate-800 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Parchment Ornate Header */}
        <div className="bg-[#1C130B] text-amber-100 px-4 py-2.5 border-b-2 border-amber-500 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {icon && (
              <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40">
                {icon}
              </span>
            )}
            <div>
              <h2 className="font-serif font-black text-sm sm:text-base text-amber-200 tracking-wide flex items-center gap-1.5 leading-tight">
                <span>{title}</span>
              </h2>
              {subtitle && <p className="text-[10px] text-amber-300/80 font-sans">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="py-1 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-serif font-bold flex items-center gap-1 transition-all"
            >
              <span>Ver 3D</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Parchment Content Body */}
        <div className="flex-1 overflow-y-auto bg-[#FAF7F2] p-1">
          {children}
        </div>
      </div>
    </div>
  );
};
