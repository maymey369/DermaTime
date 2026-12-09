/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, Lock, CheckCircle2, Sparkles } from 'lucide-react';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { soundFx } from '../utils/audio';

export interface BadgeItem {
  id: string;
  name: string;
  icon: string;
  category: string;
  description: string;
  howToUnlock: string;
}

export const ALL_BADGES: BadgeItem[] = [
  {
    id: 'alquimista_egipcio',
    name: 'Alquimista del Nilo',
    icon: '🏺',
    category: 'Historia',
    description: 'Dominaste los remedios humectantes y los secretos del Antiguo Egipto.',
    howToUnlock: 'Completa los tratamientos y el quiz del Antiguo Egipto.',
  },
  {
    id: 'erudito_termas',
    name: 'Erudito de las Termas',
    icon: '🏛️',
    category: 'Historia',
    description: 'Entendiste la limpieza por afinidad lipídica en la Roma clásica.',
    howToUnlock: 'Completa los tratamientos y el quiz de la Roma Antigua.',
  },
  {
    id: 'superviviente_cerusa',
    name: 'Superviviente del Cerusa',
    icon: '👑',
    category: 'Historia',
    description: 'Descubriste la extrema toxicidad del plomo renacentista y sobreviviste.',
    howToUnlock: 'Supera el Renacimiento y su mini quiz sin colapsar la piel.',
  },
  {
    id: 'revolucion_cientifica',
    name: 'Pionero Científico',
    icon: '⚡',
    category: 'Historia',
    description: 'Viviste el nacimiento de la dermatología activa y los retinoides en el siglo XX.',
    howToUnlock: 'Completa el siglo XX y su mini quiz.',
  },
  {
    id: 'dermatologo_futuro',
    name: 'Dermatólogo del Futuro',
    icon: '🧬',
    category: 'Historia',
    description: 'Consagraste la fotoprotección de amplio espectro y las ceramidas biomiméticas.',
    howToUnlock: 'Completa la época actual del siglo XXI.',
  },
  {
    id: 'cazador_mitos',
    name: 'Detector de Tendencias',
    icon: '🛡️',
    category: 'Tendencias',
    description: 'Investigaste retos virales de cocina y elegiste alternativas seguras con criterio científico.',
    howToUnlock: 'Analiza todas las tendencias virales y aprueba el Mini Quiz de Detector de Tendencias.',
  },
  {
    id: 'maestro_formulador',
    name: 'Maestro Formulador',
    icon: '🧪',
    category: 'Rutinas',
    description: 'Personalizaste y aplicaste una rutina compatible o superaste el desafío de formulación.',
    howToUnlock: 'Personaliza tu fórmula AM/PM (sin usar solo la receta base precargada) y aplícala sin conflictos ni avisos críticos, o aprueba el Mini Quiz de rutinas.',
  },
  {
    id: 'mente_quimica',
    name: 'Mente Química',
    icon: '💡',
    category: 'Excelencia',
    description: 'Alcanzaste 500 puntos globales tomando decisiones científicas acertadas.',
    howToUnlock: 'Alcanza al menos 500 puntos globales mediante decisiones acertadas en el laboratorio.',
  },
];

interface BadgesModalProps {
  unlockedBadgeIds: string[];
  onClose: () => void;
}

export const BadgesModal: React.FC<BadgesModalProps> = ({ unlockedBadgeIds, onClose }) => {
  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title="Cámara de Insignias y Sellos"
      subtitle={`${unlockedBadgeIds.length} de ${ALL_BADGES.length} reliquias conseguidas en tu travesía`}
      headerIcon={<Award className="w-5 h-5" />}
      headerExtra={
        <span className="font-mono tabular-nums text-xs text-[#83D9D1] pr-1 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AC62]" />
          {unlockedBadgeIds.length}/{ALL_BADGES.length}
        </span>
      }
      maxWidthClass="max-w-3xl"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-8 py-4 sm:py-6"
      closeLabel="Cerrar cámara de insignias"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#B6C5D8]">
            Supera desafíos y prácticas para despertar la luz de cada sello.
          </span>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="dt-btn-primary py-2 px-5 rounded-full text-xs font-serif font-bold min-h-[42px]"
          >
            Cerrar
          </button>
        </div>
      }
    >
      {/* Relic Gallery: Floating Medallion Pedestals Separated by Hairlines (No Card Boxes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
        {ALL_BADGES.map((b) => {
          const isUnlocked = unlockedBadgeIds.includes(b.id);

          return (
            <article
              key={b.id}
              className="pb-5 border-b border-[#83D9D1]/16 flex items-start gap-4"
            >
              {/* Floating Relic Medallion Pedestal */}
              <div className="relative shrink-0 mt-0.5">
                {isUnlocked && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-full bg-radial from-[#83D9D1]/42 via-[#D4AC62]/28 to-transparent blur-sm animate-softAura"
                  />
                )}
                <div
                  className={`relative w-14 h-14 rounded-full border-2 flex items-center justify-center text-2xl transition-all ${
                    isUnlocked
                      ? 'bg-gradient-to-br from-[#1C3352] to-[#132238] border-[#D4AC62] shadow-[0_0_20px_rgba(131,217,209,0.22)]'
                      : 'bg-[#101A2C] border-[#384E6D]/70 grayscale opacity-45'
                  }`}
                >
                  {b.icon}
                </div>
              </div>

              {/* Unboxed Engraved Caption */}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={isUnlocked ? 'text-[#EBD08F] font-semibold' : 'text-[#A9BACF]'}>
                    {b.category}
                  </span>
                  <span aria-hidden="true" className="text-[#8EA2BC]">·</span>
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#83D9D1]">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Conseguida</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#A9BACF]">
                      <Lock className="w-3 h-3" />
                      <span>Por despertar</span>
                    </span>
                  )}
                </div>

                <h3
                  className={`font-serif font-bold text-base leading-snug ${
                    isUnlocked ? 'text-[#FAF3E3]' : 'text-[#BAC9DC]'
                  }`}
                >
                  {b.name}
                </h3>

                <p
                  className={`text-xs leading-relaxed ${
                    isUnlocked ? 'text-[#D6E1EE]' : 'text-[#B4C3D6]'
                  }`}
                >
                  {isUnlocked ? b.description : b.howToUnlock}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </AlchemicalModalShell>
  );
};
