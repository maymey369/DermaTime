/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, Lock, CheckCircle2 } from 'lucide-react';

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
    name: 'Cazador de Mitos',
    icon: '🛡️',
    category: 'Mitos',
    description: 'Desmentiste los trucos caseros de limón, pasta dental y bicarbonato.',
    howToUnlock: 'Pon a prueba los mitos virales y aprueba el quiz de mitos.',
  },
  {
    id: 'maestro_formulador',
    name: 'Maestro Formulador',
    icon: '🧪',
    category: 'Rutinas',
    description: 'Diseñaste una rutina dermatológica 100% compatible y equilibrada.',
    howToUnlock: 'Formula y aplica una rutina completa sin incompatibilidades.',
  },
  {
    id: 'mente_quimica',
    name: 'Mente Química',
    icon: '💡',
    category: 'Excelencia',
    description: 'Demostraste maestría teórica en todos los quizzes del juego.',
    howToUnlock: 'Alcanza al menos 500 puntos globales en decisiones acertadas.',
  },
];

interface BadgesModalProps {
  unlockedBadgeIds: string[];
  onClose: () => void;
}

export const BadgesModal: React.FC<BadgesModalProps> = ({ unlockedBadgeIds, onClose }) => {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 animate-fadeIn">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
              <Award className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-base text-slate-900">Salón de Insignias</h3>
              <span className="text-xs text-slate-500">
                {unlockedBadgeIds.length} de {ALL_BADGES.length} desbloqueadas
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-base font-bold p-1"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-2">
          {ALL_BADGES.map((b) => {
            const isUnlocked = unlockedBadgeIds.includes(b.id);

            return (
              <div
                key={b.id}
                className={`p-3 rounded-xl border text-xs transition-all ${
                  isUnlocked
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-slate-50/80 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-2xl">{b.icon}</span>
                  {isUnlocked ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Conseguida
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded-full">
                      <Lock className="w-2.5 h-2.5" />
                      Bloqueada
                    </span>
                  )}
                </div>

                <div className="font-bold text-slate-900 mb-0.5">{b.name}</div>
                <p className="text-[11px] text-slate-600 mb-1 leading-snug">{b.description}</p>
                <div className="text-[10px] text-slate-500 italic">
                  <strong>Cómo desbloquear:</strong> {b.howToUnlock}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-4 rounded-xl text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white shadow-xs"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
