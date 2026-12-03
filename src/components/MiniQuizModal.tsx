/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { QuizQuestion } from '../data/skincareData';
import { soundFx } from '../utils/audio';
import confetti from 'canvas-confetti';
import { CheckCircle2, XCircle, Award, ChevronRight, HelpCircle, Sparkles } from 'lucide-react';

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
  badgeId,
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
      const passed = correctAnswersCount + (selectedOptionIndex === currentQ.correctIndex ? 0 : 0) >= 2;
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

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 animate-fadeIn">
        {!isFinished ? (
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-sky-100 text-[#0EA5E9]">
                  <HelpCircle className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{title}</h3>
                  <span className="text-[11px] text-slate-500">
                    Pregunta {currentQuestionIndex + 1} de {questions.length}
                  </span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Question Text */}
            <div className="text-sm font-bold text-slate-800 mb-3 leading-snug">
              {currentQ.question}
            </div>

            {/* Options List */}
            <div className="space-y-2 mb-4">
              {currentQ.options.map((opt, idx) => {
                let btnStyle = 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200';

                if (isAnswered) {
                  if (idx === currentQ.correctIndex) {
                    btnStyle = 'bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold';
                  } else if (idx === selectedOptionIndex) {
                    btnStyle = 'bg-rose-50 text-rose-900 border-rose-300 font-semibold';
                  } else {
                    btnStyle = 'bg-slate-50 text-slate-400 border-slate-100 opacity-60';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all flex items-start gap-2.5 ${btnStyle}`}
                  >
                    <span className="font-bold shrink-0 mt-0.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1 leading-snug">{opt}</span>

                    {isAnswered && idx === currentQ.correctIndex && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {isAnswered && idx === selectedOptionIndex && idx !== currentQ.correctIndex && (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation card after answering */}
            {isAnswered && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-950 mb-4 animate-fadeIn">
                <strong className="block font-bold text-sky-900 mb-0.5">
                  Explicación científica:
                </strong>
                <p className="leading-relaxed text-[11px] text-slate-700">{currentQ.explanation}</p>
              </div>
            )}

            {/* Next question button */}
            {isAnswered && (
              <div className="flex justify-end">
                <button
                  onClick={handleNextQuestion}
                  className="py-2 px-4 rounded-lg text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <span>
                    {currentQuestionIndex < questions.length - 1 ? 'Siguiente Pregunta' : 'Ver Resultados'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Finished Screen */
          <div className="text-center py-2">
            <div className="text-4xl mb-2">{badgeIcon}</div>
            <h3 className="font-black text-lg text-slate-900 mb-1">
              {correctAnswersCount >= 2 ? '¡Excelente aprendizaje!' : 'Buen intento'}
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Acertaste <strong className="text-slate-900">{correctAnswersCount}</strong> de{' '}
              <strong className="text-slate-900">{questions.length}</strong> preguntas científicas.
            </p>

            {correctAnswersCount >= 2 ? (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl mb-4 text-left flex items-center gap-3">
                <span className="p-2 bg-emerald-100 rounded-xl text-emerald-700">
                  <Award className="w-6 h-6" />
                </span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Insignia Desbloqueada
                  </div>
                  <div className="font-bold text-sm text-emerald-950">{badgeName}</div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-4 text-xs text-slate-600">
                Necesitas al menos 2 aciertos para desbloquear la insignia. ¡Puedes intentarlo de nuevo cuando quieras!
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#0B2B4A] hover:bg-[#0B2B4A]/90 text-white shadow-sm"
            >
              Continuar jugando
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
