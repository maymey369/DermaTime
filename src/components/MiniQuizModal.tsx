/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { QuizQuestion } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import confetti from 'canvas-confetti';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import {
  CheckCircle2,
  XCircle,
  Award,
  ChevronRight,
  HelpCircle,
  Sparkles,
  BookOpen,
} from 'lucide-react';

interface MiniQuizModalProps {
  title: string;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  questions: QuizQuestion[];
  onComplete: (correctCount: number, badgeUnlocked: boolean) => void;
  onClose: () => void;
}

export const MiniQuizModal: React.FC<MiniQuizModalProps> = ({
  title,
  badgeName,
  badgeIcon,
  questions,
  onComplete,
  onClose,
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [correctAnswersCount, setCorrectAnswersCount] = useState<number>(0);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const currentQ = questions[currentQuestionIndex];
  const progressPct = isFinished
    ? 100
    : Math.round(((currentQuestionIndex + (isAnswered ? 1 : 0)) / Math.max(1, questions.length)) * 100);

  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedOptionIndex(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    if (isCorrect) {
      soundFx.playSuccess();
      setCorrectAnswersCount((prev) => prev + 1);
    } else {
      soundFx.playWarning();
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswered(false);
      soundFx.playClick();
    } else {
      setIsFinished(true);
      const passed = correctAnswersCount >= 2;
      if (passed) {
        soundFx.playSuccess();
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
        });
      }
      onComplete(correctAnswersCount, passed);
    }
  };

  const passedQuiz = correctAnswersCount >= 2;

  return (
    <AlchemicalModalShell
      isOpen
      onClose={onClose}
      title={title}
      subtitle={
        isFinished
          ? 'Veredicto del desafío de sabiduría'
          : `Pregunta ${currentQuestionIndex + 1} de ${questions.length} · Sello: ${badgeName}`
      }
      headerIcon={<HelpCircle className="w-5 h-5" />}
      headerExtra={
        !isFinished && (
          <span className="text-xs font-mono tabular-nums text-[#83D9D1] pr-1">
            {currentQuestionIndex + 1}/{questions.length}
          </span>
        )
      }
      maxWidthClass="max-w-xl"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-8 py-4 sm:py-6"
      closeLabel="Cerrar cuestionario"
    >
      {!isFinished ? (
        <div className="space-y-6">
          {/* Luminous Spirit Progress Conduit */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#C6D4E5]">
              <span className="font-serif text-[#B9ACDF] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#83D9D1]" />
                <span>Desafío {currentQuestionIndex + 1} de {questions.length}</span>
              </span>
              <span className="font-mono tabular-nums text-[#83D9D1]">{progressPct}%</span>
            </div>
            <div className="h-1 rounded-full bg-[#0E1728] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #D4AC62 0%, #B9ACDF 50%, #83D9D1 100%)',
                }}
              />
            </div>
          </div>

          {/* Open Editorial Question Headline (No inner box wrapper) */}
          <h3 className="font-serif font-bold text-lg sm:text-xl text-[#FAF3E3] leading-snug">
            {currentQ.question}
          </h3>

          {/* Interactive Option Rows Separated by Hairlines */}
          <div className="divide-y divide-[#83D9D1]/16 border-y border-[#83D9D1]/16">
            {currentQ.options.map((opt, idx) => {
              const isSelected = idx === selectedOptionIndex;
              const isRightOption = idx === currentQ.correctIndex;

              let rowClass = 'text-[#E8EEF5] hover:bg-[#1E314D]/45';
              let letterClass = 'border-[#D4AC62]/55 text-[#D4AC62]';

              if (isAnswered) {
                if (isRightOption) {
                  rowClass = 'bg-[#17393B]/65 text-[#E5FAF4] font-semibold';
                  letterClass = 'bg-[#29635B] text-[#E8FAF5] border-[#83D9D1]';
                } else if (isSelected) {
                  rowClass = 'bg-[#381E28]/65 text-[#F8DDDD] font-semibold';
                  letterClass = 'bg-[#8F3535] text-[#FDF2F1] border-[#D98583]';
                } else {
                  rowClass = 'text-[#8396B0] opacity-55';
                  letterClass = 'border-[#405574]/40 text-[#72859F]';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full py-3.5 px-2.5 text-left text-xs sm:text-sm transition-colors flex items-start gap-3.5 min-h-[52px] focus-visible:outline-2 focus-visible:outline-[#83D9D1] ${rowClass}`}
                >
                  <span
                    className={`w-7 h-7 rounded-full border font-serif font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 transition-colors ${letterClass}`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1 leading-snug pt-0.5">{opt}</span>

                  {isAnswered && isRightOption && (
                    <CheckCircle2 className="w-4 h-4 text-[#83D9D1] shrink-0 mt-1" />
                  )}
                  {isAnswered && isSelected && !isRightOption && (
                    <XCircle className="w-4 h-4 text-[#D98583] shrink-0 mt-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Open Inline Scientific Explanation */}
          {isAnswered && (
            <div className="space-y-4 animate-fadeIn">
              <div className="text-xs sm:text-sm text-[#D7ECF2] space-y-1">
                <div className="flex items-center gap-1.5 font-serif font-bold text-[#83D9D1]">
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {selectedOptionIndex === currentQ.correctIndex
                      ? 'Respuesta correcta · Evidencia científica'
                      : 'Evidencia científica'}
                  </span>
                </div>
                <p className="leading-relaxed text-xs sm:text-[13px] opacity-95">
                  {currentQ.explanation}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="dt-btn-primary py-2.5 px-6 rounded-full text-xs font-serif font-bold flex items-center gap-1.5 min-h-[44px]"
                >
                  <span>
                    {currentQuestionIndex < questions.length - 1 ? 'Siguiente pregunta' : 'Ver resultado'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Floating Relic Completion Stage (Zero Nested Boxes) */
        <div className="py-4 text-center space-y-5 animate-fadeIn">
          <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
            {passedQuiz && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-radial from-[#83D9D1]/40 via-[#B9ACDF]/28 to-transparent blur-md animate-softAura"
              />
            )}
            <div
              className={`relative w-20 h-20 rounded-full border-2 flex items-center justify-center text-4xl shadow-lg ${
                passedQuiz
                  ? 'bg-[#1A2D46] border-[#D4AC62] shadow-[0_0_28px_rgba(131,217,209,0.3)]'
                  : 'bg-[#17243A] border-[#5B708F]'
              }`}
            >
              {badgeIcon}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-serif font-bold text-2xl text-[#FAF3E3]">
              {passedQuiz ? 'Desafío superado' : 'Conocimiento en progreso'}
            </h3>
            <p className="text-sm text-[#CBD8E8]">
              Acertaste{' '}
              <strong className="font-mono tabular-nums text-[#83D9D1]">
                {correctAnswersCount}/{questions.length}
              </strong>{' '}
              preguntas dermatológicas.
            </p>
          </div>

          {passedQuiz ? (
            <div className="pt-2 border-t border-[#83D9D1]/18 flex items-center justify-center gap-2.5 text-sm text-[#F2EADB]">
              <Award className="w-5 h-5 text-[#D4AC62]" />
              <span>
                Sello desbloqueado: <strong className="font-serif text-[#FAF3E3]">{badgeName}</strong>
              </span>
            </div>
          ) : (
            <p className="pt-2 border-t border-[#83D9D1]/18 text-xs sm:text-sm text-[#D1DCEB]">
              Necesitas al menos 2 aciertos para iluminar el sello <strong className="text-[#D4AC62]">{badgeName}</strong>. Puedes intentarlo de nuevo cuando desees.
            </p>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="dt-btn-primary py-2.5 px-8 rounded-full text-xs font-serif font-bold min-h-[44px]"
            >
              Volver al laboratorio
            </button>
          </div>
        </div>
      )}
    </AlchemicalModalShell>
  );
};
