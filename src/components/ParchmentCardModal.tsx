/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, ScrollText } from 'lucide-react';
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

          {onAction && actionLabel && (
            <button
              type="button"
              onClick={() => {
                soundFx.playSuccess();
                onAction();
                onClose();
              }}
              className="dt-btn-primary py-2 px-5 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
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
