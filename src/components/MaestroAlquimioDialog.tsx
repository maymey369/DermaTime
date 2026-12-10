/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AlquimioAvatar } from './AlquimioAvatar';
import { soundFx } from '../utils/audio';
import {
  ALQUIMIO_EDUCATIONAL_DISCLAIMER,
  ALQUIMIO_LOCAL_SOURCE_LABEL,
  buildLocalMentorFallback,
  MAX_MENTOR_QUESTION_LENGTH,
} from '../utils/alquimioFallback';
import {
  Send,
  FlaskConical,
  MessageSquare,
  HelpCircle,
  Loader2,
  AlertTriangle,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';

interface MaestroAlquimioDialogProps {
  currentSpeech: string | null;
  speechSource?: 'ia' | 'local' | null;
  consultingError?: string | null;
  mood?: 'friendly' | 'warning' | 'celebrating' | 'thinking';
  onConsultMixing: () => void;
  isConsulting?: boolean;
  className?: string;
}

export const MaestroAlquimioDialog: React.FC<MaestroAlquimioDialogProps> = ({
  currentSpeech,
  speechSource = null,
  consultingError = null,
  mood = 'friendly',
  onConsultMixing,
  isConsulting = false,
  className = '',
}) => {
  const [userQuestion, setUserQuestion] = useState<string>('');
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [answerSpeech, setAnswerSpeech] = useState<string | null>(null);
  const [answerSource, setAnswerSource] = useState<'ia' | 'local' | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  useEffect(() => {
    setAnswerSpeech(null);
    setAnswerSource(null);
    setAskError(null);
  }, [currentSpeech, speechSource, consultingError]);

  const quickQuestions = [
    '¿Qué es la barrera de la piel y por qué cuidarla?',
    '¿Por qué la vitamina C se usa en la mañana?',
    '¿Es verdad que ponerse limón quita las manchas?',
  ];

  const handleAsk = async (questionToAsk?: string) => {
    const raw = questionToAsk ?? userQuestion;
    const q = raw.trim().slice(0, MAX_MENTOR_QUESTION_LENGTH);
    if (!q || isAsking) return;

    setIsAsking(true);
    setAskError(null);
    soundFx.playClick();

    try {
      const response = await fetch('/api/ask-mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 400 || response.status === 429) {
        const fallbackMsg =
          response.status === 429
            ? 'Demasiadas consultas al Maestro Alquimio. Espera unos segundos e inténtalo de nuevo.'
            : `Por favor revisa tu pregunta (máximo ${MAX_MENTOR_QUESTION_LENGTH} caracteres).`;
        setAskError(typeof data?.message === 'string' && data.message ? data.message : fallbackMsg);
        return;
      }

      if (response.ok && data?.success === true && typeof data?.answer === 'string' && data.answer.trim()) {
        setAnswerSpeech(data.answer.trim());
        setAnswerSource(data.source === 'local' ? 'local' : 'ia');
        setUserQuestion('');
        return;
      }

      const serverFallbackAnswer =
        typeof data?.answer === 'string' && data.answer.trim()
          ? data.answer.trim()
          : buildLocalMentorFallback(q);
      setAnswerSpeech(serverFallbackAnswer);
      setAnswerSource('local');
      setUserQuestion('');
    } catch {
      setAnswerSpeech(buildLocalMentorFallback(q));
      setAnswerSource('local');
      setUserQuestion('');
    } finally {
      setIsAsking(false);
    }
  };

  const activeSource = answerSpeech ? answerSource : speechSource;
  const activeError = askError ?? consultingError;
  const displayedText =
    answerSpeech ||
    currentSpeech ||
    '¡Bienvenido a mi laboratorio, aprendiz! Agrega ingredientes al matraz o pregúntame cualquier duda sobre cómo cuidar tu piel y evitar mitos de internet.';

  return (
    <div
      className={`dt-apothecary-tray rounded-xl border border-[#D4AC62]/55 shadow-[0_8px_22px_rgba(4,9,20,0.35)] p-3 sm:p-3.5 flex flex-col justify-between ${className}`}
    >
      {/* Mentor Header & Speech */}
      <div className="flex items-start gap-3 mb-2.5">
        <AlquimioAvatar mood={activeError ? 'warning' : mood} size="md" />

        <div className="flex-1 text-xs min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-serif font-bold text-[#1A2538] text-sm">
                Maestro Alquimio
              </span>
              <span className="text-xs font-medium text-[#5A4622]">
                · Mentor de la Piel
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setAskError(null);
                onConsultMixing();
              }}
              disabled={isConsulting}
              className="dt-touch-target-40 dt-btn-spirit text-xs font-serif font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 disabled:opacity-50 min-h-[36px]"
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

          {activeError && (
            <div
              role="alert"
              data-testid="mentor-error-banner"
              className="mb-2 p-2.5 rounded-lg bg-[#FCE8E6] border border-[#C74343]/55 text-[#7F1D1D] text-xs flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              <span className="leading-snug font-medium">{activeError}</span>
            </div>
          )}

          {activeSource === 'local' && (
            <div
              data-testid="mentor-local-source-label"
              className="mb-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#E9D7B5] border border-[#A67F38]/55 text-[#4B3510] text-xs font-semibold"
            >
              <BookOpen className="w-3 h-3 text-[#6D440A] shrink-0" aria-hidden="true" />
              <span>{ALQUIMIO_LOCAL_SOURCE_LABEL}</span>
            </div>
          )}

          {/* Speech dialogue bubble */}
          <div className="p-2.5 rounded-lg bg-[#E4D5BA]/65 border border-[#C39B51]/45 text-[#1B2434] leading-relaxed whitespace-pre-line text-xs">
            {displayedText}
          </div>
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        <span className="text-xs font-bold text-[#5A4622] uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" aria-hidden="true" />
          Preguntas clave:
        </span>
        {quickQuestions.map((q, idx) => (
          <button
            type="button"
            key={idx}
            onClick={() => handleAsk(q)}
            disabled={isAsking}
            className="dt-touch-target-40 dt-btn-secondary-parchment text-xs font-medium px-2.5 py-1.5 rounded-lg shrink-0 truncate max-w-[230px] min-h-[36px]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Freeform Question Input with maxLength & live character counter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="flex flex-col gap-1"
      >
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <MessageSquare className="w-3.5 h-3.5 text-[#5A4622] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              maxLength={MAX_MENTOR_QUESTION_LENGTH}
              placeholder="Escribe una pregunta sobre la piel al Maestro Alquimio..."
              value={userQuestion}
              onChange={(e) => {
                setUserQuestion(e.target.value.slice(0, MAX_MENTOR_QUESTION_LENGTH));
                if (askError) setAskError(null);
              }}
              disabled={isAsking}
              aria-label="Pregunta para el Maestro Alquimio"
              className="w-full bg-[#F7EFE1] text-[#1B2434] placeholder:text-[#6B5B42] text-xs pl-8 pr-14 py-1.5 rounded-lg border border-[#C39B51]/55 focus:outline-none focus:ring-1 focus:ring-[#29475A] font-sans"
            />
            <span
              data-testid="mentor-char-counter"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono pointer-events-none ${
                userQuestion.length >= MAX_MENTOR_QUESTION_LENGTH - 20
                  ? 'text-[#9A3412] font-bold'
                  : 'text-[#5C4D36]'
              }`}
            >
              {userQuestion.length}/{MAX_MENTOR_QUESTION_LENGTH}
            </span>
          </div>

          <button
            type="submit"
            disabled={!userQuestion.trim() || isAsking}
            aria-label="Enviar pregunta al Maestro Alquimio"
            className="dt-btn-secondary-dark py-1.5 px-3 rounded-lg text-xs font-serif font-bold flex items-center gap-1 disabled:opacity-40 shrink-0 min-h-[40px]"
          >
            {isAsking ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Send className="w-3.5 h-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">Preguntar</span>
          </button>
        </div>

        {/* Fixed, always-visible educational disclaimer */}
        <div
          data-testid="mentor-educational-disclaimer"
          className="mt-1 pt-1.5 border-t border-[#C39B51]/35 flex items-center gap-1.5 text-xs font-medium text-[#4B3510]"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-[#6D440A] shrink-0" aria-hidden="true" />
          <span>{ALQUIMIO_EDUCATIONAL_DISCLAIMER}</span>
        </div>
      </form>
    </div>
  );
};
