/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Compass,
  BookOpen,
  Award,
  Trophy,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { soundFx } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTimeline: () => void;
  onOpenGrimoire: () => void;
  onOpenBadges: () => void;
  onOpenResults: () => void;
  onOpenTutorial: () => void;
  onRestart: () => void;
  onMuteChange?: (muted: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenTimeline,
  onOpenGrimoire,
  onOpenBadges,
  onOpenResults,
  onOpenTutorial,
  onRestart,
  onMuteChange,
}) => {
  const [muted, setMuted] = useState<boolean>(() => soundFx.isMuted);

  const toggleSound = () => {
    const next = !muted;
    soundFx.setMuted(next);
    setMuted(next);
    onMuteChange?.(next);
    if (!next) soundFx.playClick();
  };

  const navEntries = [
    {
      label: 'Astrolabio Temporal (5 Épocas)',
      icon: <Compass className="w-4 h-4 text-[#D4AC62]" />,
      action: onOpenTimeline,
    },
    {
      label: 'Grimorio de Activos y Mitos',
      icon: <BookOpen className="w-4 h-4 text-[#83D9D1]" />,
      action: onOpenGrimoire,
    },
    {
      label: 'Cámara de Insignias',
      icon: <Award className="w-4 h-4 text-[#D4AC62]" />,
      action: onOpenBadges,
    },
    {
      label: 'Resultados Finales',
      icon: <Trophy className="w-4 h-4 text-[#83D9D1]" />,
      action: onOpenResults,
    },
    {
      label: 'Guía del Laboratorio (Tutorial)',
      icon: <HelpCircle className="w-4 h-4 text-[#B9ACDF]" />,
      action: onOpenTutorial,
    },
  ];

  return (
    <AlchemicalModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Menú del Laboratorio"
      subtitle="Navegación, archivo de sabiduría y preferencias"
      headerIcon={<Settings className="w-5 h-5" />}
      maxWidthClass="max-w-sm"
      surfaceVariant="wood"
      bodyClassName="px-5 py-4 space-y-4"
      closeLabel="Cerrar menú"
    >
      <div className="divide-y divide-[#83D9D1]/16">
        {navEntries.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
              item.action();
            }}
            className="w-full py-3 px-2 text-left flex items-center justify-between gap-3 text-xs sm:text-[13px] font-serif font-bold text-[#F2EADB] hover:text-[#83D9D1] transition-colors min-h-[46px]"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
          </button>
        ))}
      </div>

      {/* Audio & Reset Section */}
      <div className="pt-3 border-t border-[#D4AC62]/28 space-y-1">
        <button
          type="button"
          onClick={toggleSound}
          className="w-full py-2.5 px-2 text-xs font-semibold text-[#D9E5F2] hover:text-white flex items-center justify-between min-h-[44px] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#8EA2BC]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#83D9D1]" />
            )}
            <span>Efectos de sonido</span>
          </span>
          <span className="font-mono text-[11px] text-[#83D9D1]">
            {muted ? 'Silenciado' : 'Activo'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.playWarning();
            onClose();
            onRestart();
          }}
          className="w-full py-2.5 px-2 text-xs font-serif font-bold text-[#E7A19F] hover:text-[#FFD6D5] text-left flex items-center gap-2.5 min-h-[44px] transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-[#D98583] shrink-0" />
          <span>Reiniciar partida</span>
        </button>
      </div>
    </AlchemicalModalShell>
  );
};
