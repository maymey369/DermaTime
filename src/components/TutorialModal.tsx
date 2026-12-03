/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { soundFx } from '../utils/audio';
import { Rotate3D, Sparkles, Layers, ShieldCheck, ChevronRight, Check } from 'lucide-react';

interface TutorialModalProps {
  onFinish: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ onFinish }) => {
  const [currentStep, setCurrentStep] = useState<number>(0);

  const steps = [
    {
      title: '1. Tu Personaje en 3D y la Piel Viva',
      icon: <Rotate3D className="w-8 h-8 text-[#0EA5E9]" />,
      desc: 'Gira la cabeza 3D con el dedo o el ratón para inspeccionar cada ángulo. Verás en tiempo real cómo cambian la hidratación, las rojeces, las manchas, el brillo y la salud de la barrera cutánea.',
      highlight: 'Usa los botones de Frente, Perfiles o Zoom para acercar la textura.',
    },
    {
      title: '2. Viaja en el Tiempo y Caza Mitos',
      icon: <Sparkles className="w-8 h-8 text-amber-500" />,
      desc: 'Explora 5 épocas históricas (desde el Antiguo Egipto hasta hoy) y prueba tratamientos reales. Después, desafía mitos virales caseros (limón, pasta dental, bicarbonato) para comprobar el daño que causan y descubrir su reemplazo seguro.',
      highlight: 'Cada práctica peligrosa incluye su explicación científica dermatológica.',
    },
    {
      title: '3. Formula con el Ingeniero Químico',
      icon: <Layers className="w-8 h-8 text-[#10B981]" />,
      desc: 'Elige el tipo de piel (grasa, seca, mixta o sensible) y combina ingredientes activos puros (nunca marcas). El Ingeniero Químico René analizará incompatibilidades de pH y oxidación para ayudarte a crear la rutina perfecta.',
      highlight: 'Aviso importante: Orientación educativa; ante cualquier duda o condición médica consulta a un dermatólogo.',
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
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 animate-fadeIn">
        {/* Step indicator pills */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-1.5">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentStep ? 'w-8 bg-[#0EA5E9]' : 'w-2.5 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Paso {currentStep + 1} de 3
          </span>
        </div>

        {/* Step Content */}
        <div className="text-center py-2">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shadow-xs">
            {steps[currentStep].icon}
          </div>

          <h3 className="font-black text-lg text-slate-900 mb-2">
            {steps[currentStep].title}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed mb-4">
            {steps[currentStep].desc}
          </p>

          <div className="p-2.5 bg-sky-50 border border-sky-100 rounded-xl text-[11px] font-medium text-sky-900 text-left flex items-start gap-2 mb-5">
            <ShieldCheck className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
            <span>{steps[currentStep].highlight}</span>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={onFinish}
            className="py-2 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Saltar tutorial
          </button>

          <button
            onClick={handleNext}
            className="py-2.5 px-5 rounded-xl text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white flex items-center gap-1.5 shadow-sm transition-all"
          >
            <span>{currentStep < steps.length - 1 ? 'Siguiente' : '¡Comenzar DermaTime!'}</span>
            {currentStep < steps.length - 1 ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4 text-[#10B981]" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
