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
      className={`bg-[#FFFDF8] rounded-2xl border-2 border-amber-300 shadow-sm p-3.5 flex flex-col justify-between ${className}`}
    >
      {/* Mentor Header & Speech */}
      <div className="flex items-start gap-3 mb-2.5">
        <AlquimioAvatar mood={mood} size="md" />

        <div className="flex-1 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
            <span className="font-serif font-black text-amber-950 text-sm flex items-center gap-1.5">
              <span>Maestro Alquimio</span>
              <span className="text-[10px] font-sans font-bold bg-amber-100 text-amber-800 px-2 py-0.2 rounded-full border border-amber-300">
                Mentor de la Piel
              </span>
            </span>

            <button
              onClick={onConsultMixing}
              disabled={isConsulting}
              className="text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-400 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all shadow-2xs disabled:opacity-50"
            >
              {isConsulting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-amber-700" />
                  <span>Analizando matraz...</span>
                </>
              ) : (
                <>
                  <FlaskConical className="w-3 h-3 text-[#0EA5E9]" />
                  <span>Analizar Pócima</span>
                </>
              )}
            </button>
          </div>

          {/* Speech dialogue bubble */}
          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/90 text-amber-950 leading-relaxed whitespace-pre-line text-[11px]">
            {displayedText}
          </div>
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" />
          Preguntas clave:
        </span>
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleAsk(q)}
            disabled={isAsking}
            className="text-[10px] font-medium text-slate-700 bg-white hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full shrink-0 transition-all truncate max-w-[200px]"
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
          <MessageSquare className="w-3.5 h-3.5 text-amber-700 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Escribe una pregunta sobre la piel al Maestro Alquimio..."
            value={userQuestion}
            onChange={(e) => setUserQuestion(e.target.value)}
            disabled={isAsking}
            className="w-full bg-white text-xs pl-8 pr-3 py-1.5 rounded-xl border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 font-sans"
          />
        </div>

        <button
          type="submit"
          disabled={!userQuestion.trim() || isAsking}
          className="py-1.5 px-3 rounded-xl text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white flex items-center gap-1 shadow-2xs disabled:opacity-40 transition-all shrink-0"
        >
          {isAsking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span className="hidden xs:inline">Preguntar</span>
        </button>
      </form>
    </div>
  );
};
