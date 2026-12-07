/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, ScrollText, ShieldCheck } from 'lucide-react';
import { soundFx } from '../utils/audio';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';

interface ParchmentCardModalProps {
  title: string;
  subtitle?: string;
  content: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  onAction?: () => void;
  actionLabel?: string;
  actionDisabled?: boolean;
  closeOnAction?: boolean;
  onSecondaryAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionDisabled?: boolean;
  closeOnSecondaryAction?: boolean;
  surfaceVariant?: 'parchment' | 'wood' | 'dossier' | 'retro';
  headerIcon?: React.ReactNode;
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
  actionDisabled = false,
  closeOnAction = true,
  onSecondaryAction,
  secondaryActionLabel,
  secondaryActionDisabled = false,
  closeOnSecondaryAction = true,
  surfaceVariant = 'parchment',
  headerIcon,
}) => {
  return (
    <AlchemicalModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      headerIcon={headerIcon ?? <ScrollText className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      surfaceVariant={surfaceVariant}
      bodyClassName="px-5 sm:px-7 py-5 sm:py-6 text-[13px] sm:text-sm leading-relaxed"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="dt-btn-secondary-parchment py-2 px-4 rounded-full text-xs font-serif font-bold min-h-[42px]"
          >
            Cerrar
          </button>

          {onSecondaryAction && secondaryActionLabel && (
            <button
              type="button"
              disabled={secondaryActionDisabled}
              onClick={() => {
                if (secondaryActionDisabled) return;
                soundFx.playSuccess();
                onSecondaryAction();
                if (closeOnSecondaryAction) {
                  onClose();
                }
              }}
              className={`py-2 px-4 sm:px-5 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px] transition-all border ${
                secondaryActionDisabled
                  ? 'bg-[#1D353A]/45 border-[#6BBF9B]/25 text-[#9DB1C9] opacity-65 cursor-not-allowed'
                  : 'bg-[#175B49] hover:bg-[#1E725C] text-[#FAF3E3] border-[#6BBF9B]/70 shadow-md'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{secondaryActionLabel}</span>
            </button>
          )}

          {onAction && actionLabel && (
            <button
              type="button"
              disabled={actionDisabled}
              onClick={() => {
                if (actionDisabled) return;
                soundFx.playSuccess();
                onAction();
                if (closeOnAction) {
                  onClose();
                }
              }}
              className={`dt-btn-primary py-2 px-5 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px] ${
                actionDisabled ? 'opacity-60 cursor-not-allowed' : ''
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{actionLabel}</span>
            </button>
          )}
        </>
      }
    >
      {content}
    </AlchemicalModalShell>
  );
};
