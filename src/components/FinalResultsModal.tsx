/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Award,
  Sparkles,
  HeartPulse,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { ALL_BADGES } from './BadgesModal';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { soundFx } from '../utils/audio';

interface FinalResultsModalProps {
  score: number;
  skinHealth: number;
  unlockedBadgeIds: string[];
  onRestart: () => void;
  onClose: () => void;
}

export const FinalResultsModal: React.FC<FinalResultsModalProps> = ({
  score,
  skinHealth,
  unlockedBadgeIds,
  onRestart,
  onClose,
}) => {
  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title="Crónica y Resultados de Maestría"
      subtitle="Balance de tu viaje por las cinco épocas y tu criterio dermocosmético"
      headerIcon={<Award className="w-5 h-5" />}
      maxWidthClass="max-w-3xl"
      surfaceVariant="wood"
      bodyClassName="px-6 sm:px-8 py-6 space-y-7"
      closeLabel="Cerrar resultados"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onRestart();
            }}
            className="dt-btn-danger-soft py-2 px-4 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar partida</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="dt-btn-primary py-2 px-6 rounded-full text-xs font-serif font-bold min-h-[42px]"
          >
            Volver al laboratorio
          </button>
        </>
      }
    >
      {/* Ceremonial Open Mastery Crest + Inline Metrics Ribbon (No 3 nested stat boxes) */}
      <section className="pb-6 border-b border-[#83D9D1]/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-radial from-[#83D9D1]/40 via-[#B9ACDF]/28 to-transparent blur-sm animate-softAura"
            />
            <div className="relative w-14 h-14 rounded-full bg-[#101A2C] border-2 border-[#D4AC62] flex items-center justify-center text-2xl shadow-inner">
              🏆
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-[#83D9D1] uppercase tracking-wider">
              Balance del Maestro Alquimio
            </div>
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#FAF3E3] mt-0.5 leading-tight">
              {unlockedBadgeIds.length >= 5
                ? 'Maestría Alquímica en Dermatología'
                : unlockedBadgeIds.length >= 2
                  ? 'Aprendiz Avanzado del Laboratorio'
                  : 'Explorador de los Orígenes de la Piel'}
            </h3>
          </div>
        </div>

        {/* Unboxed Inline Metrics Strip */}
        <div className="flex items-center gap-5 sm:gap-7 shrink-0">
          <div>
            <div className="text-[11px] text-[#9EB4CC]">Puntaje</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#83D9D1] flex items-center gap-1">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{score}</span>
            </div>
          </div>

          <div className="h-9 w-px bg-[#83D9D1]/20" aria-hidden="true" />

          <div>
            <div className="text-[11px] text-[#9EB4CC]">Salud piel</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#6BBF9B] flex items-center gap-1">
              <HeartPulse className="w-4 h-4 shrink-0" />
              <span>{skinHealth}%</span>
            </div>
          </div>

          <div className="h-9 w-px bg-[#83D9D1]/20" aria-hidden="true" />

          <div>
            <div className="text-[11px] text-[#9EB4CC]">Sellos</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#D4AC62] flex items-center gap-1">
              <Award className="w-4 h-4 shrink-0" />
              <span>
                {unlockedBadgeIds.length}/{ALL_BADGES.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Open Two-Column Chronicle Spread (Zero outer boxed cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left: Relic Seals Constellation */}
        <section className="space-y-3">
          <div className="font-serif font-bold text-sm text-[#FAF3E3] pb-2 border-b border-[#83D9D1]/18">
            Sellos de la colección
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
            {ALL_BADGES.map((b) => {
              const isEarned = unlockedBadgeIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`flex items-center gap-2.5 text-xs ${
                    isEarned ? 'text-[#FAF3E3]' : 'text-[#7387A3] opacity-70'
                  }`}
                  title={b.name}
                >
                  <span
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-sm shrink-0 ${
                      isEarned
                        ? 'bg-[#1B314E] border-[#D4AC62]/80 shadow-[0_0_10px_rgba(212,172,98,0.25)]'
                        : 'bg-[#101A2C] border-[#334966] grayscale'
                    }`}
                  >
                    {b.icon}
                  </span>
                  <span className="font-medium truncate flex-1">{b.name}</span>
                  {!isEarned && <Lock className="w-3 h-3 shrink-0 opacity-65" />}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Editorial Clinical Principles */}
        <section className="space-y-3 md:border-l md:border-[#83D9D1]/18 md:pl-8">
          <div className="font-serif font-bold text-sm text-[#83D9D1] pb-2 border-b border-[#83D9D1]/18 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6BBF9B]" />
            <span>Principios esenciales aprendidos</span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-[#D4E0EE]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#6BBF9B] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FAF3E3]">Fotoprotección diaria:</strong> el filtro solar SPF 50+ es la defensa más respaldada frente al fotoenvejecimiento.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#6BBF9B] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FAF3E3]">Respeto al pH cutáneo:</strong> el manto ácido (~5.0) se daña con extremos caseros como limón (pH 2) o bicarbonato (pH 9).
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#6BBF9B] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FAF3E3]">Compatibilidad activa:</strong> alternar retinoides y ácidos exfoliantes protege la barrera lipídica frente a la irritación.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#6BBF9B] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#FAF3E3]">Evidencia sobre mito:</strong> la eficacia depende de la molécula, su concentración y el vehículo cosmético.
              </span>
            </div>
          </div>
        </section>
      </div>

      <p className="pt-2 border-t border-[#83D9D1]/16 text-xs text-[#9DB0C7] italic text-center">
        Orientación educativa: ante dudas o afecciones dermatológicas consulta siempre a un médico dermatólogo.
      </p>
    </AlchemicalModalShell>
  );
};
