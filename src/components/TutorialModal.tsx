/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundFx } from '../utils/audio';
import {
  Rotate3D,
  Sparkles,
  Layers,
  ShieldCheck,
  ChevronRight,
  Check,
  Compass,
} from 'lucide-react';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';

interface TutorialModalProps {
  onFinish: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ onFinish }) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const reducedMotion = usePrefersReducedMotion();

  const steps = [
    {
      title: '1. Tu Espíritu de la Piel en 3D',
      icon: <Rotate3D className="w-8 h-8 text-[#83D9D1]" />,
      desc: 'Gira el laboratorio con el dedo o el ratón para observar cada estación. Verás en tiempo real cómo responden la hidratación, la calma, las manchas y la barrera cutánea de tu compañero mágico.',
      highlight: 'Usa las cámaras de Panorámica, Estantes, Caldero y Rostro en la barra superior.',
    },
    {
      title: '2. Viaja por 5 Épocas y Detecta Tendencias',
      icon: <Sparkles className="w-8 h-8 text-[#D4AC62]" />,
      desc: 'Abre el Astrolabio para recorrer del Antiguo Egipto a la Actualidad y simular preparados históricos. En Detector de Tendencias, duda e investiga vídeos virales paso a paso y elige su alternativa segura.',
      highlight: 'Descubre cómo las modas virales repiten trucos antiguos sin evidencia dermatológica.',
    },
    {
      title: '3. Formula con Criterio Científico',
      icon: <Layers className="w-8 h-8 text-[#B9ACDF]" />,
      desc: 'Explora las 7 familias químicas en los estantes, consulta al Maestro Alquimio y combina activos compatibles en el caldero respetando pH, horarios AM/PM y fotoprotección.',
      highlight: 'Orientación educativa: ante dudas o condiciones médicas consulta siempre a un dermatólogo.',
    },
  ];

  const handleNext = () => {
    soundFx.playClick();
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      onFinish();
    }
  };

  return (
    <AlchemicalModalShell
      isOpen
      onClose={onFinish}
      title="Crónica de Bienvenida"
      subtitle="Guía rápida del laboratorio DermaTime"
      headerIcon={<Compass className="w-5 h-5" />}
      headerExtra={
        <span className="font-mono tabular-nums text-xs text-[#83D9D1] pr-1">
          {currentStep + 1}/{steps.length}
        </span>
      }
      maxWidthClass="max-w-md"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-7 py-4 sm:py-6"
      closeLabel="Cerrar guía"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onFinish();
            }}
            className="text-xs font-semibold text-[#A9BCD4] hover:text-white py-2 px-2"
          >
            Saltar guía
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="dt-btn-primary py-2 px-5 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[42px]"
          >
            <span>{currentStep < steps.length - 1 ? 'Siguiente' : 'Entrar al laboratorio'}</span>
            {currentStep < steps.length - 1 ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4" />
            )}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Step Progress Conduit */}
        <div className="flex gap-2">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-all duration-200 ${
                idx <= currentStep
                  ? 'bg-gradient-to-r from-[#D4AC62] to-[#83D9D1]'
                  : 'bg-[#29475A]/55'
              }`}
            />
          ))}
        </div>

        <div className="text-center space-y-3.5 py-1">
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-radial from-[#83D9D1]/32 via-[#B9ACDF]/22 to-transparent blur-sm animate-softAura"
              />
            )}
            <div className="relative w-16 h-16 rounded-full bg-[#132035] border border-[#D4AC62]/60 flex items-center justify-center shadow-lg">
              {steps[currentStep].icon}
            </div>
          </div>

          <h3 className="font-serif font-bold text-lg text-[#FAF3E3] leading-snug">
            {steps[currentStep].title}
          </h3>

          <p className="text-xs sm:text-sm text-[#D1DCEB] leading-relaxed">
            {steps[currentStep].desc}
          </p>

          <div className="pt-3 border-t border-[#83D9D1]/18 text-xs text-[#9EE2DC] text-left flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#83D9D1] shrink-0 mt-0.5" />
            <span className="leading-snug">{steps[currentStep].highlight}</span>
          </div>
        </div>
      </div>
    </AlchemicalModalShell>
  );
};
