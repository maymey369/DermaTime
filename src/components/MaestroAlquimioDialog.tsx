/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlquimioAvatar } from './AlquimioAvatar';
import { soundFx } from '../utils/audio';
import {
  Send,
  Sparkles,
  FlaskConical,
  MessageSquare,
  HelpCircle,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface MaestroAlquimioDialogProps {
  currentSpeech: string | null;
  mood?: 'friendly' | 'warning' | 'celebrating' | 'thinking';
  onConsultMixing: () => void;
  isConsulting?: boolean;
  className?: string;
}

export const MaestroAlquimioDialog: React.FC<MaestroAlquimioDialogProps> = ({
  currentSpeech,
  mood = 'friendly',
  onConsultMixing,
  isConsulting = false,
  className = '',
}) => {
  const [userQuestion, setUserQuestion] = useState<string>('');
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [answerSpeech, setAnswerSpeech] = useState<string | null>(null);

  const quickQuestions = [
    '¿Qué es la barrera cutánea y por qué cuidarla?',
    '¿Por qué la vitamina C va en la mañana?',
    '¿Cómo empezar con retinol sin irritarse?',
  ];

  const handleAsk = async (questionToAsk?: string) => {
    const q = questionToAsk || userQuestion;
    if (!q.trim() || isAsking) return;

    setIsAsking(true);
    soundFx.playClick();

    try {
      const response = await fetch('/api/ask-mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });

      if (!response.ok) throw new Error('Error de conexión');

      const data = await response.json();
      if (data.answer) {
        setAnswerSpeech(data.answer);
      } else {
        throw new Error('Sin respuesta');
      }
    } catch {
      // Local wisdom fallback
      if (q.toLowerCase().includes('barrera')) {
        setAnswerSpeech(
          '📜 La barrera cutánea es la bicapa lipídica de ceramidas, colesterol y ácidos grasos que retiene el agua y bloquea bacterias. ¡Trátala con amor y lípidos fisiológicos!'
        );
      } else if (q.toLowerCase().includes('vitamina c')) {
        setAnswerSpeech(
          '📜 La Vitamina C dona electrones que neutralizan los radicales libres producidos por el sol diurno. Por eso brilla con mayor gloria bajo tu protector solar matutino.'
        );
      } else if (q.toLowerCase().includes('retinol')) {
        setAnswerSpeech(
          '📜 ¡Paciencia de sabio! Comienza 1 o 2 noches por semana, en dosis pequeña (0.2-0.3%), siempre sobre piel seca y sellando con una buena crema de ceramidas.'
        );
      } else {
        setAnswerSpeech(
          '📜 ¡Recuerda, querido aprendiz!: Una piel radiante se forja con constancia, respeto a su manto ácido (~5.0) y protección solar diaria no negociable.'
        );
      }
    } finally {
      setIsAsking(false);
      setUserQuestion('');
    }
  };

  const displayedText =
    answerSpeech ||
    currentSpeech ||
    '¡Bienvenido a mi laboratorio, noble aprendiz! Arrastra ingredientes al matraz o pregúntame cualquier misterio sobre el cuidado de tu piel. Nunca temas equivocarte: ¡aquí experimentamos para aprender!';

  return (
    <div
      className={`dt-apothecary-tray rounded-xl border border-[#D4AC62]/55 shadow-[0_8px_22px_rgba(4,9,20,0.35)] p-3 sm:p-3.5 flex flex-col justify-between ${className}`}
    >
      {/* Mentor Header & Speech */}
      <div className="flex items-start gap-3 mb-2.5">
        <AlquimioAvatar mood={mood} size="md" />

        <div className="flex-1 text-xs min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-serif font-bold text-[#1A2538] text-sm">
                Maestro Alquimio
              </span>
              <span className="text-[11px] font-medium text-[#5A4622]">
                · Mentor de la Piel
              </span>
            </div>

            <button
              type="button"
              onClick={onConsultMixing}
              disabled={isConsulting}
              className="dt-btn-spirit text-[11px] font-serif font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 disabled:opacity-50"
            >
              {isConsulting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-[#83D9D1]" />
                  <span>Analizando matraz...</span>
                </>
              ) : (
                <>
                  <FlaskConical className="w-3 h-3 text-[#83D9D1]" />
                  <span>Analizar Pócima</span>
                </>
              )}
            </button>
          </div>

          {/* Speech dialogue bubble */}
          <div className="p-2.5 rounded-lg bg-[#E4D5BA]/65 border border-[#C39B51]/45 text-[#1B2434] leading-relaxed whitespace-pre-line text-xs">
            {displayedText}
          </div>
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        <span className="text-[10px] font-bold text-[#5A4622] uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" />
          Preguntas clave:
        </span>
        {quickQuestions.map((q, idx) => (
          <button
            type="button"
            key={idx}
            onClick={() => handleAsk(q)}
            disabled={isAsking}
            className="dt-btn-secondary-parchment text-[11px] font-medium px-2.5 py-1 rounded-lg shrink-0 truncate max-w-[210px]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Freeform Question Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="flex items-center gap-1.5"
      >
        <div className="relative flex-1">
          <MessageSquare className="w-3.5 h-3.5 text-[#5A4622] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Escribe una pregunta sobre la piel al Maestro Alquimio..."
            value={userQuestion}
            onChange={(e) => setUserQuestion(e.target.value)}
            disabled={isAsking}
            className="w-full bg-[#F7EFE1] text-[#1B2434] placeholder:text-[#6B5B42] text-xs pl-8 pr-3 py-1.5 rounded-lg border border-[#C39B51]/55 focus:outline-none focus:ring-1 focus:ring-[#29475A] font-sans"
          />
        </div>

        <button
          type="submit"
          disabled={!userQuestion.trim() || isAsking}
          className="dt-btn-secondary-dark py-1.5 px-3 rounded-lg text-xs font-serif font-bold flex items-center gap-1 disabled:opacity-40 shrink-0 min-h-[34px]"
        >
          {isAsking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">Preguntar</span>
        </button>
      </form>
    </div>
  );
};
