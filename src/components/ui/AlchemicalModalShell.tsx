/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { soundFx } from '../../utils/audio';
import { useAccessibleModal } from '../../utils/useAccessibleModal';

interface AlchemicalModalShellProps {
  isOpen?: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerIcon?: React.ReactNode;
  headerExtra?: React.ReactNode;
  maxWidthClass?: string;
  surfaceVariant?: 'parchment' | 'wood' | 'dossier' | 'retro';
  children: React.ReactNode;
  footer?: React.ReactNode;
  bodyClassName?: string;
  closeLabel?: string;
}

export const AlchemicalModalShell: React.FC<AlchemicalModalShellProps> = ({
  isOpen = true,
  onClose,
  title,
  subtitle,
  headerIcon,
  headerExtra,
  maxWidthClass = 'max-w-3xl',
  surfaceVariant = 'parchment',
  children,
  footer,
  bodyClassName = 'p-5 sm:p-6',
  closeLabel = 'Cerrar ventana',
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useAccessibleModal({
    isOpen,
    onClose,
    containerRef: panelRef,
  });

  if (!isOpen) return null;

  const surfaceClass =
    surfaceVariant === 'wood'
      ? 'dt-night-surface text-[#F2EADB] border-[#83D9D1]/28'
      : surfaceVariant === 'dossier'
        ? 'dt-dossier-surface text-[#162635] border-[#5E8299]/35'
        : surfaceVariant === 'retro'
          ? 'dt-retro-archive-surface text-[#1A2D38] border-[#3E6A75]/35'
          : 'dt-ivory-surface text-[#1C2434] border-[#C89B3C]/32';

  const footerBorderClass =
    surfaceVariant === 'wood'
      ? 'border-[#83D9D1]/18 bg-[#121D30]/92 text-[#F2EADB]'
      : surfaceVariant === 'dossier'
        ? 'border-[#5E8299]/22 bg-[#EDF3F7]/95 text-[#162635]'
        : surfaceVariant === 'retro'
          ? 'border-[#3E6A75]/22 bg-[#ECECE2]/95 text-[#1A2D38]'
          : 'border-[#C89B3C]/22 bg-[#EFE6D4]/95 text-[#1C2434]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-5 bg-[#08101E]/68 backdrop-blur-sm select-none animate-backdropIn"
      onClick={() => {
        soundFx.playClick();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative w-full ${maxWidthClass} max-h-[94vh] max-h-[94dvh] flex flex-col overflow-hidden rounded-2xl border shadow-[0_30px_80px_rgba(4,9,20,0.78)] ring-1 ring-inset ring-[#B9ACDF]/15 animate-fadeIn focus:outline-none ${surfaceClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Atmospheric Diegetic Header (open, minimal, zero heavy gold frame clutter) */}
        <header className="relative z-20 shrink-0 overflow-hidden flex items-center justify-between gap-2.5 px-3.5 sm:px-7 py-2.5 sm:py-3.5 bg-gradient-to-r from-[#111B2E]/96 via-[#17243A]/96 to-[#1F374C]/96 border-b border-[#83D9D1]/22 text-[#F2EADB]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 right-24 w-32 h-16 rounded-full bg-[#83D9D1]/12 blur-2xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 left-16 w-28 h-12 rounded-full bg-[#B9ACDF]/14 blur-xl"
          />

          <div className="relative flex items-center gap-2.5 min-w-0 flex-1">
            {headerIcon && (
              <div
                aria-hidden="true"
                className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2E49]/85 border border-[#83D9D1]/35 flex items-center justify-center text-[#83D9D1]"
              >
                {headerIcon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="font-serif font-bold text-sm sm:text-base md:text-lg text-[#F7F0DF] tracking-wide leading-tight truncate"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#D3E0EE] leading-snug truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="relative flex items-center gap-2 sm:gap-3 shrink-0">
            {headerExtra}
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              aria-label={closeLabel}
              title={closeLabel}
              className="min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#192840]/80 hover:bg-[#29475A] border border-[#B9ACDF]/28 hover:border-[#83D9D1]/70 text-[#DCE4EE] hover:text-white flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-[#83D9D1]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Content Region strictly below fixed header */}
        <div
          className={`relative z-0 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scroll-pt-6 ${bodyClassName}`}
        >
          {children}
        </div>

        {/* Optional Fixed Footer */}
        {footer && (
          <footer
            className={`relative z-20 shrink-0 px-3.5 sm:px-7 py-2.5 sm:py-3 border-t ${footerBorderClass} flex flex-wrap items-center justify-between gap-2`}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
