/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  QUIZ_PASS_THRESHOLD,
  QuizQuestion,
  QuizQuestionType,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import confetti from 'canvas-confetti';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';
import {
  CheckCircle2,
  XCircle,
  Award,
  ChevronRight,
  HelpCircle,
  Sparkles,
  BookOpen,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';

interface MiniQuizModalProps {
  title: string;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  questions: QuizQuestion[];
  questionCount?: number;
  onComplete: (correctCount: number, badgeUnlocked: boolean, totalQuestions: number) => void;
  onClose: () => void;
}

interface PreparedQuizQuestion extends QuizQuestion {
  bankIndex: number;
}

interface QuizAnswerRecord {
  bankIndex: number;
  question: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  explanation: string;
  isCorrect: boolean;
}

const QUESTION_TYPE_LABELS: Record<QuizQuestionType, string> = {
  comprension: 'Comprensión',
  situacion: 'Situación real',
  verdadero_falso: 'Verdadero o Falso',
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(q: QuizQuestion, bankIndex: number): PreparedQuizQuestion {
  const indices = shuffleArray(q.options.map((_, idx) => idx));
  const shuffledOptions = indices.map((origIdx) => q.options[origIdx]);
  const newCorrectIndex = indices.indexOf(q.correctIndex);

  return {
    type: q.type,
    question: q.question,
    options: shuffledOptions,
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    explanation: q.explanation,
    bankIndex,
  };
}

function selectAttemptQuestions(
  bank: QuizQuestion[],
  desiredCount: number,
  previouslySeen: Set<number>
): { selected: PreparedQuizQuestion[]; nextSeen: Set<number> } {
  const count = Math.min(desiredCount, bank.length);
  const allIndices = bank.map((_, i) => i);
  let unseen = allIndices.filter((i) => !previouslySeen.has(i));

  // If fewer unseen questions remain than needed, reset seen cycle while avoiding
  // immediate back-to-back repeats as much as possible when picking the first slice.
  let nextSeen = new Set(previouslySeen);
  if (unseen.length < count) {
    nextSeen = new Set<number>();
  }

  const pickStratified = (poolIndices: number[], needed: number): number[] => {
    if (poolIndices.length <= needed) return shuffleArray(poolIndices);

    const byType: Record<QuizQuestionType, number[]> = {
      comprension: [],
      situacion: [],
      verdadero_falso: [],
    };
    const untyped: number[] = [];

    for (const idx of shuffleArray(poolIndices)) {
      const t = bank[idx].type;
      if (t && byType[t]) {
        byType[t].push(idx);
      } else {
        untyped.push(idx);
      }
    }

    const picked: number[] = [];
    const pickedSet = new Set<number>();

    const activeTypes = (['comprension', 'situacion', 'verdadero_falso'] as QuizQuestionType[]).filter(
      (t) => byType[t].length > 0
    );

    if (activeTypes.length > 0) {
      // Target balanced representation across available question types
      const baseQuota = Math.floor(needed / activeTypes.length);
      const remainder = needed % activeTypes.length;
      activeTypes.forEach((t, pos) => {
        const targetForType = baseQuota + (pos < remainder ? 1 : 0);
        const take = byType[t].slice(0, targetForType);
        for (const idx of take) {
          picked.push(idx);
          pickedSet.add(idx);
        }
      });
    }

    if (picked.length < needed) {
      const leftovers = shuffleArray([...poolIndices, ...untyped]).filter(
        (idx) => !pickedSet.has(idx)
      );
      for (const idx of leftovers) {
        if (picked.length >= needed) break;
        picked.push(idx);
        pickedSet.add(idx);
      }
    }

    return shuffleArray(picked);
  };

  let chosenIndices: number[];
  if (unseen.length >= count) {
    chosenIndices = pickStratified(unseen, count);
  } else {
    // Take remaining unseen first, then complete from the rest of the bank
    const remainingUnseen = shuffleArray(unseen);
    const unseenSet = new Set(remainingUnseen);
    const fallbackPool = allIndices.filter((i) => !unseenSet.has(i));
    const extra = pickStratified(fallbackPool, count - remainingUnseen.length);
    chosenIndices = shuffleArray([...remainingUnseen, ...extra]);
    nextSeen = new Set<number>();
  }

  for (const idx of chosenIndices) {
    nextSeen.add(idx);
  }

  const selected = chosenIndices.map((idx) => shuffleQuestionOptions(bank[idx], idx));
  return { selected, nextSeen };
}

export const MiniQuizModal: React.FC<MiniQuizModalProps> = ({
  title,
  badgeName,
  badgeIcon,
  questions,
  questionCount,
  onComplete,
  onClose,
}) => {
  const targetCount = Math.min(questionCount ?? questions.length, questions.length);
  const seenIndicesRef = useRef<Set<number>>(new Set());
  const reducedMotion = usePrefersReducedMotion();

  const [attemptQuestions, setAttemptQuestions] = useState<PreparedQuizQuestion[]>(() => {
    const { selected, nextSeen } = selectAttemptQuestions(
      questions,
      targetCount,
      seenIndicesRef.current
    );
    seenIndicesRef.current = nextSeen;
    return selected;
  });

  const [attemptNumber, setAttemptNumber] = useState<number>(1);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [correctAnswersCount, setCorrectAnswersCount] = useState<number>(0);
  const [answerHistory, setAnswerHistory] = useState<QuizAnswerRecord[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState<boolean>(false);

  const totalQuestions = attemptQuestions.length;
  const requiredCorrect = Math.ceil(totalQuestions * QUIZ_PASS_THRESHOLD);
  const passPercentRequired = Math.round(QUIZ_PASS_THRESHOLD * 100);

  const currentQ = attemptQuestions[currentQuestionIndex];
  const progressPct = isFinished
    ? 100
    : Math.round(
        ((currentQuestionIndex + (isAnswered ? 1 : 0)) / Math.max(1, totalQuestions)) * 100
      );

  const missedQuestions = useMemo(
    () => answerHistory.filter((record) => !record.isCorrect),
    [answerHistory]
  );

  const handleSelectOption = (index: number) => {
    if (isAnswered || !currentQ) return;
    setSelectedOptionIndex(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    if (isCorrect) {
      soundFx.playSuccess();
      setCorrectAnswersCount((prev) => prev + 1);
    } else {
      soundFx.playWarning();
    }

    setAnswerHistory((prev) => [
      ...prev,
      {
        bankIndex: currentQ.bankIndex,
        question: currentQ.question,
        options: currentQ.options,
        selectedIndex: index,
        correctIndex: currentQ.correctIndex,
        explanation: currentQ.explanation,
        isCorrect,
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswered(false);
      soundFx.playClick();
    } else {
      setIsFinished(true);
      const passed = correctAnswersCount >= requiredCorrect;
      if (passed) {
        soundFx.playSuccess();
        if (!reducedMotion) {
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
            disableForReducedMotion: true,
          });
        }
      } else {
        soundFx.playWarning();
      }
      onComplete(correctAnswersCount, passed, totalQuestions);
    }
  };

  const handleRetryWithNewQuestions = () => {
    soundFx.playClick();
    const { selected, nextSeen } = selectAttemptQuestions(
      questions,
      targetCount,
      seenIndicesRef.current
    );
    seenIndicesRef.current = nextSeen;
    setAttemptQuestions(selected);
    setAttemptNumber((prev) => prev + 1);
    setCurrentQuestionIndex(0);
    setSelectedOptionIndex(null);
    setIsAnswered(false);
    setCorrectAnswersCount(0);
    setAnswerHistory([]);
    setIsFinished(false);
    setConfirmExitOpen(false);
  };

  const hasProgressToLose = !isFinished && (answerHistory.length > 0 || isAnswered);

  const handleRequestClose = () => {
    if (confirmExitOpen) {
      setConfirmExitOpen(false);
      return;
    }
    if (hasProgressToLose) {
      setConfirmExitOpen(true);
      return;
    }
    onClose();
  };

  const passedQuiz = correctAnswersCount >= requiredCorrect;
  const scorePercent =
    totalQuestions > 0 ? Math.round((correctAnswersCount / totalQuestions) * 100) : 0;

  return (
    <AlchemicalModalShell
      isOpen
      onClose={handleRequestClose}
      title={title}
      subtitle={
        isFinished
          ? 'Veredicto del desafío de sabiduría'
          : `Pregunta ${currentQuestionIndex + 1} de ${totalQuestions} · Apruebas con ${requiredCorrect}/${totalQuestions} (${passPercentRequired}%) · Sello: ${badgeName}`
      }
      headerIcon={<HelpCircle className="w-5 h-5" />}
      headerExtra={
        !isFinished && (
          <span className="text-xs font-mono tabular-nums text-[#83D9D1] pr-1">
            {currentQuestionIndex + 1}/{totalQuestions}
          </span>
        )
      }
      maxWidthClass="max-w-2xl"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-8 py-4 sm:py-6"
      closeLabel="Cerrar cuestionario"
    >
      {/* In-modal Exit Confirmation Overlay when Quiz has Progress */}
      {confirmExitOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="quiz-exit-confirm-title"
          className="mb-5 rounded-xl border border-[#D4AC62]/45 bg-[#121D30]/95 p-4 sm:p-5 shadow-lg animate-fadeIn space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D4AC62] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4
                id="quiz-exit-confirm-title"
                className="font-serif font-bold text-sm sm:text-base text-[#FAF3E3]"
              >
                ¿Salir del cuestionario?
              </h4>
              <p className="text-xs sm:text-sm text-[#CBD8E8] leading-relaxed">
                Llevas{' '}
                <strong className="font-mono tabular-nums text-[#83D9D1]">
                  {answerHistory.length} de {totalQuestions}
                </strong>{' '}
                preguntas respondidas. Si sales ahora perderás el progreso de este intento.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setConfirmExitOpen(false);
              }}
              className="dt-btn-primary py-2 px-4 rounded-full text-xs font-serif font-bold min-h-[40px]"
            >
              Seguir respondiendo
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setConfirmExitOpen(false);
                onClose();
              }}
              className="py-2 px-4 rounded-full text-xs font-serif font-bold border border-[#D98583]/45 bg-[#381E28]/70 hover:bg-[#4D2633] text-[#F8DDDD] transition-colors min-h-[40px]"
            >
              Salir sin guardar
            </button>
          </div>
        </div>
      )}

      {!isFinished && currentQ ? (
        <div className="space-y-5">
          {/* Luminous Spirit Progress Conduit */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C6D4E5]">
              <span className="font-serif text-[#B9ACDF] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#83D9D1]" />
                <span>
                  Intento {attemptNumber} · Pregunta {currentQuestionIndex + 1} de {totalQuestions}
                </span>
                {currentQ.type && (
                  <span className="text-xs text-[#EBD08F] font-sans">
                    · {QUESTION_TYPE_LABELS[currentQ.type]}
                  </span>
                )}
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

          {/* Open Editorial Question Headline */}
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
                  rowClass = 'text-[#AEBFD4] opacity-90';
                  letterClass = 'border-[#6D85A8]/65 text-[#B4C5DA]';
                }
              }

              return (
                <button
                  key={`${attemptNumber}-${currentQuestionIndex}-${idx}`}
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

          {/* Brief Age-Appropriate Explanation */}
          {isAnswered && (
            <div className="space-y-4 animate-fadeIn">
              <div className="text-xs sm:text-sm text-[#D7ECF2] space-y-1">
                <div className="flex items-center gap-1.5 font-serif font-bold text-[#83D9D1]">
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {selectedOptionIndex === currentQ.correctIndex
                      ? 'Respuesta correcta · Explicación'
                      : 'Explicación breve'}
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
                    {currentQuestionIndex < totalQuestions - 1
                      ? 'Siguiente pregunta'
                      : 'Ver resultado'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Completion & Review Stage */
        <div className="py-3 space-y-5 animate-fadeIn">
          <div className="text-center space-y-4">
            <div className="relative mx-auto w-22 h-22 flex items-center justify-center">
              {passedQuiz && !reducedMotion && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-radial from-[#83D9D1]/40 via-[#B9ACDF]/28 to-transparent blur-md animate-softAura"
                />
              )}
              <div
                className={`relative w-18 h-18 rounded-full border-2 flex items-center justify-center text-3xl shadow-lg ${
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
                {passedQuiz ? 'Desafío superado' : 'Aún no alcanzas el 70%'}
              </h3>
              <p className="text-sm text-[#CBD8E8]">
                Acertaste{' '}
                <strong className="font-mono tabular-nums text-[#83D9D1]">
                  {correctAnswersCount}/{totalQuestions} ({scorePercent}%)
                </strong>{' '}
                preguntas. Se requieren al menos{' '}
                <strong className="font-mono tabular-nums text-[#D4AC62]">
                  {requiredCorrect}/{totalQuestions} ({passPercentRequired}%)
                </strong>{' '}
                para aprobar.
              </p>
            </div>

            {passedQuiz ? (
              <div className="pt-2 border-t border-[#83D9D1]/18 flex items-center justify-center gap-2.5 text-sm text-[#F2EADB]">
                <Award className="w-5 h-5 text-[#D4AC62]" />
                <span>
                  Sello desbloqueado:{' '}
                  <strong className="font-serif text-[#FAF3E3]">{badgeName}</strong>
                </span>
              </div>
            ) : (
              <p className="pt-2 border-t border-[#83D9D1]/18 text-xs sm:text-sm text-[#D1DCEB]">
                Revisa abajo las preguntas que fallaste y vuelve a intentarlo con nuevas preguntas
                del banco para iluminar el sello{' '}
                <strong className="text-[#D4AC62]">{badgeName}</strong>.
              </p>
            )}
          </div>

          {/* Failed Questions Breakdown (Shown automatically if failed, or if user missed items) */}
          {!passedQuiz && missedQuestions.length > 0 && (
            <div className="space-y-3 border-t border-[#83D9D1]/18 pt-4">
              <h4 className="font-serif font-bold text-sm text-[#FAF3E3] flex items-center gap-2">
                <XCircle className="w-4 h-4 text-[#D98583]" />
                <span>Preguntas falladas ({missedQuestions.length})</span>
              </h4>
              <div className="space-y-3 max-h-[34vh] overflow-y-auto pr-1">
                {missedQuestions.map((item, idx) => (
                  <div
                    key={`${attemptNumber}-missed-${idx}`}
                    className="rounded-xl border border-[#83D9D1]/18 bg-[#0E1728]/75 p-3.5 space-y-1.5 text-left"
                  >
                    <p className="font-serif font-semibold text-xs sm:text-sm text-[#FAF3E3] leading-snug">
                      {idx + 1}. {item.question}
                    </p>
                    <p className="text-xs text-[#F2B8B5]">
                      <span className="font-semibold">Tu respuesta:</span>{' '}
                      {item.options[item.selectedIndex]}
                    </p>
                    <p className="text-xs text-[#9CE6D4]">
                      <span className="font-semibold">Correcta:</span>{' '}
                      {item.options[item.correctIndex]}
                    </p>
                    <p className="text-xs text-[#C6D5E6] leading-relaxed pt-0.5">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {!passedQuiz && (
              <button
                type="button"
                onClick={handleRetryWithNewQuestions}
                className="dt-btn-primary py-2.5 px-6 rounded-full text-xs font-serif font-bold flex items-center gap-2 min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reintentar con nuevas preguntas</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className={`${
                passedQuiz
                  ? 'dt-btn-primary py-2.5 px-8'
                  : 'py-2.5 px-6 border border-[#83D9D1]/35 bg-[#162338]/75 hover:bg-[#1E314D] text-[#E6EEF8]'
              } rounded-full text-xs font-serif font-bold min-h-[44px] transition-colors`}
            >
              Volver al laboratorio
            </button>
          </div>
        </div>
      )}
    </AlchemicalModalShell>
  );
};
