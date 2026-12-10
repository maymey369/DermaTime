/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  DETAILED_INGREDIENTS,
  RoutineIngredient,
  SkinState,
  evaluateRoutineCompatibility,
  IncompatibilityRule,
  CHEMICAL_FAMILIES,
} from '../data/skincareData';
import { IngredientShelvesDrawer } from './IngredientShelvesDrawer';
import { MaestroAlquimioDialog } from './MaestroAlquimioDialog';
import { FlipCardModal } from './FlipCardModal';
import { buildRoutineApplicationPayload } from '../utils/routineFormulation';
import { soundFx } from '../utils/audio';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Sun,
  Moon,
  Trash2,
  FlaskConical,
  Award,
  Layers,
  ShieldCheck,
  BookOpen,
  ChevronDown,
  Check,
} from 'lucide-react';

export type RoutineSkinType = 'Grasa' | 'Seca' | 'Mixta' | 'Sensible';

export interface RoutineBuilderDraft {
  skinType: RoutineSkinType;
  concern: string;
  timing: 'AM' | 'PM';
  routinesByTiming: {
    AM: string[];
    PM: string[];
  };
}

const VALID_SKIN_TYPES = new Set<RoutineSkinType>(['Grasa', 'Seca', 'Mixta', 'Sensible']);
const VALID_CONCERNS = new Set<string>([
  'Acné y poros',
  'Manchas e hiperpigmentación',
  'Resequedad y tirantez',
  'Barrera dañada',
]);
const VALID_INGREDIENT_IDS = new Set<string>(DETAILED_INGREDIENTS.map((i) => i.id));
const MAX_ROUTINE_INGREDIENTS = 6;
const STARTER_AM_INGREDIENT_IDS = ['acido_hialuronico', 'filtro_uv_amplio'];

export function isCustomizedRoutineFormula(routineMeta?: {
  timing: 'AM' | 'PM';
  ingredientIds: string[];
}): boolean {
  if (!routineMeta || routineMeta.ingredientIds.length === 0) return false;
  if (routineMeta.timing === 'PM') return true;
  const uniqueIds = Array.from(new Set(routineMeta.ingredientIds));
  if (uniqueIds.length !== STARTER_AM_INGREDIENT_IDS.length) return true;
  return !STARTER_AM_INGREDIENT_IDS.every((id) => uniqueIds.includes(id));
}

export function createDefaultRoutineDraft(): RoutineBuilderDraft {
  return {
    skinType: 'Mixta',
    concern: 'Acné y poros',
    timing: 'AM',
    routinesByTiming: {
      AM: [...STARTER_AM_INGREDIENT_IDS],
      PM: [],
    },
  };
}

function sanitizeIngredientList(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_INGREDIENT_IDS.has(item) && !seen.has(item)) {
      seen.add(item);
      unique.push(item);
      if (unique.length >= MAX_ROUTINE_INGREDIENTS) break;
    }
  }
  return unique;
}

export function sanitizeRoutineDraft(raw: unknown): RoutineBuilderDraft {
  const defaults = createDefaultRoutineDraft();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const obj = raw as Record<string, unknown>;

  const skinType: RoutineSkinType =
    typeof obj.skinType === 'string' && VALID_SKIN_TYPES.has(obj.skinType as RoutineSkinType)
      ? (obj.skinType as RoutineSkinType)
      : defaults.skinType;

  const concern: string =
    typeof obj.concern === 'string' && VALID_CONCERNS.has(obj.concern)
      ? obj.concern
      : defaults.concern;

  const timing: 'AM' | 'PM' = obj.timing === 'PM' ? 'PM' : 'AM';

  const rawRoutines =
    obj.routinesByTiming && typeof obj.routinesByTiming === 'object' && !Array.isArray(obj.routinesByTiming)
      ? (obj.routinesByTiming as Record<string, unknown>)
      : null;

  return {
    skinType,
    concern,
    timing,
    routinesByTiming: {
      AM: sanitizeIngredientList(rawRoutines?.AM, defaults.routinesByTiming.AM),
      PM: sanitizeIngredientList(rawRoutines?.PM, defaults.routinesByTiming.PM),
    },
  };
}

const SKIN_TYPE_OPTIONS: Array<{ value: RoutineSkinType; label: string }> = [
  { value: 'Mixta', label: 'Mixta (Zona T grasa / Mejillas secas)' },
  { value: 'Grasa', label: 'Grasa (Exceso de sebo / Poros visibles)' },
  { value: 'Seca', label: 'Seca (Tirantez / Falta de lípidos)' },
  { value: 'Sensible', label: 'Sensible (Tendencia a rojez / Reactiva)' },
];

const CONCERN_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Acné y poros', label: 'Acné activo y comedones' },
  { value: 'Manchas e hiperpigmentación', label: 'Manchas e hiperpigmentación' },
  { value: 'Resequedad y tirantez', label: 'Resequedad y tirantez' },
  { value: 'Barrera dañada', label: 'Barrera dañada / Rojez' },
];

interface AlchemicalSelectProps {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  testId?: string;
}

const AlchemicalSelect: React.FC<AlchemicalSelectProps> = ({
  id,
  label,
  value,
  options,
  onChange,
  testId,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleDocKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleDocKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleDocKeyDown);
    };
  }, [isOpen]);

  const commitOption = (nextVal: string) => {
    soundFx.playClick();
    onChange(nextVal);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setHighlightedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
        setIsOpen(true);
      } else {
        setHighlightedIdx((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setHighlightedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
        setIsOpen(true);
      } else {
        setHighlightedIdx((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Home' && isOpen) {
      e.preventDefault();
      setHighlightedIdx(0);
    } else if (e.key === 'End' && isOpen) {
      e.preventDefault();
      setHighlightedIdx(options.length - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
      e.preventDefault();
      const target = options[highlightedIdx];
      if (target) commitOption(target.value);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'Tab' && isOpen) {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        id={`${id}-label`}
        htmlFor={id}
        className="text-xs font-serif font-bold text-[#EBD08F] block mb-1 tracking-wide"
      >
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        data-testid={testId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${id}-label ${id}`}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={isOpen ? `${id}-opt-${highlightedIdx}` : undefined}
        onClick={() => {
          soundFx.playClick();
          setHighlightedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-left transition-all border focus-visible:outline-2 focus-visible:outline-[#83D9D1] ${
          isOpen
            ? 'bg-[#1D314F] border-[#83D9D1]/80 text-[#FAF3E3] shadow-[0_0_0_1px_rgba(131,217,209,0.25)]'
            : 'bg-[#15243C]/95 border-[#D4AC62]/45 hover:border-[#83D9D1]/65 text-[#F2EADB]'
        }`}
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#83D9D1] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          data-testid={testId ? `${testId}-listbox` : undefined}
          className="absolute left-0 right-0 mt-1.5 z-50 py-1 rounded-xl bg-[#101C30] border border-[#D4AC62]/60 shadow-[0_18px_42px_rgba(3,8,18,0.9)] max-h-56 overflow-y-auto"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIdx;
            return (
              <li
                key={opt.value}
                id={`${id}-opt-${idx}`}
                role="option"
                aria-selected={isSelected}
                data-testid={testId ? `${testId}-opt-${idx}` : undefined}
                onMouseEnter={() => setHighlightedIdx(idx)}
                onClick={() => commitOption(opt.value)}
                className={`px-3 py-2.5 text-xs cursor-pointer flex items-center justify-between gap-2 transition-colors min-h-[38px] ${
                  isSelected
                    ? 'bg-[#213B5C] text-[#EBD08F] font-semibold'
                    : isHighlighted
                      ? 'bg-[#1A2D49] text-[#FAF3E3]'
                      : 'text-[#DCE5F2] hover:bg-[#1A2D49]'
                }`}
              >
                <span className="leading-snug">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface RoutineBuilderModeProps {
  draft?: RoutineBuilderDraft;
  initialDraft?: RoutineBuilderDraft;
  onDraftChange?: (draft: RoutineBuilderDraft) => void;
  onApplyRoutine: (
    delta: Partial<SkinState>,
    isHarmful: boolean,
    scoreGain: number,
    particleType: 'water' | 'gold' | 'irritation' | 'bubbles',
    liquidColor: string,
    routineMeta?: { timing: 'AM' | 'PM'; ingredientIds: string[] }
  ) => void;
  onUpdateFlaskState: (liquidColor: string, isDanger: boolean, isSuccess: boolean) => void;
  onStartRoutineQuiz: () => void;
  onOpenGrimoire: () => void;
  hasUnlockedBadge: boolean;
  lastMixSummary?: { text: string; isHarmful: boolean; isCaution: boolean } | null;
  onCloseToLab?: () => void;
  className?: string;
}

export const RoutineBuilderMode: React.FC<RoutineBuilderModeProps> = ({
  draft,
  initialDraft,
  onDraftChange,
  onApplyRoutine,
  onUpdateFlaskState,
  onStartRoutineQuiz,
  onOpenGrimoire,
  hasUnlockedBadge: _hasUnlockedBadge,
  lastMixSummary = null,
  onCloseToLab,
  className = '',
}) => {
  const [localDraft, setLocalDraft] = useState<RoutineBuilderDraft>(() =>
    sanitizeRoutineDraft(draft ?? initialDraft)
  );
  const activeDraft = draft ?? localDraft;
  const { skinType, concern, timing, routinesByTiming } = activeDraft;
  const selectedIngredientIds = routinesByTiming[timing];

  const updateDraft = (updater: (prev: RoutineBuilderDraft) => RoutineBuilderDraft) => {
    const next = updater(activeDraft);
    if (!draft) {
      setLocalDraft(next);
    }
    onDraftChange?.(next);
  };

  // Card inspect modal
  const [inspectingIngredient, setInspectingIngredient] = useState<RoutineIngredient | null>(null);

  // Mentor state (collapsible inside scroll workspace so it never blocks Matraz/Actions)
  const [isMentorExpanded, setIsMentorExpanded] = useState<boolean>(false);
  const [isConsultingMentor, setIsConsultingMentor] = useState<boolean>(false);
  const [mentorSpeech, setMentorSpeech] = useState<string | null>(null);
  const [mentorSource, setMentorSource] = useState<'ia' | 'local' | null>(null);
  const [mentorError, setMentorError] = useState<string | null>(null);
  const [mentorMood, setMentorMood] = useState<'friendly' | 'warning' | 'celebrating' | 'thinking'>('friendly');

  // Explicit mix step preview + applied feedback tracking
  const [mixedState, setMixedState] = useState<{
    formulaKey: string;
    liquidColor: string;
    isHarmful: boolean;
    isCaution: boolean;
    summary: string;
  } | null>(null);
  const [appliedFormulaKey, setAppliedFormulaKey] = useState<string | null>(null);

  const currentFormulaKey = `${timing}:${[...selectedIngredientIds].sort().join(',')}`;

  // Evaluate compatibility strictly for the active timing routine
  const compatibilityResult = evaluateRoutineCompatibility(selectedIngredientIds, timing);
  const hasConflicts = compatibilityResult.conflicts.length > 0;
  const hasModerateCautions = compatibilityResult.moderateCautions.length > 0;

  // Non-sunscreen warnings (the missing AM sunscreen alert has its own dedicated banner below)
  const additionalWarnings = compatibilityResult.warnings.filter(
    (w) => !w.startsWith('Falta fotoprotección SPF en tu rutina de día')
  );

  // Selected routine ingredients objects (active timing only)
  const selectedIngredients = selectedIngredientIds
    .map((id) => DETAILED_INGREDIENTS.find((i) => i.id === id))
    .filter(Boolean) as RoutineIngredient[];

  // Current liquid color based on latest added ingredient of active routine
  const currentLiquidColor =
    selectedIngredients.length > 0
      ? selectedIngredients[selectedIngredients.length - 1].liquidColor
      : '#0EA5E9';

  // Sync flask state with 3D scene
  useEffect(() => {
    onUpdateFlaskState(
      hasConflicts ? '#EF4444' : currentLiquidColor,
      hasConflicts,
      selectedIngredients.length >= 2 && !hasConflicts && !hasModerateCautions
    );
  }, [currentLiquidColor, hasConflicts, hasModerateCautions, selectedIngredients.length, onUpdateFlaskState]);

  // Switch between AM and PM keeping each routine's selection independent
  const handleSwitchTiming = (nextTiming: 'AM' | 'PM') => {
    if (nextTiming === timing) return;
    soundFx.playClick();
    updateDraft((prev) => ({ ...prev, timing: nextTiming }));

    const nextIds = routinesByTiming[nextTiming];
    const check = evaluateRoutineCompatibility(nextIds, nextTiming);
    setMentorSource(null);
    setMentorError(null);
    if (check.conflicts.length > 0) {
      setMentorMood('warning');
      setMentorSpeech(
        `⚠️ ¡Atención al matraz (${nextTiming})! ${check.conflicts[0].reason}\n\n💡 Alternativa de sabio: ${check.conflicts[0].alternativeSolution}`
      );
    } else if (check.moderateCautions.length > 0) {
      setMentorMood('friendly');
      setMentorSpeech(
        `📋 Orientación (${nextTiming}): ${check.moderateCautions[0].reason}\n\n💡 Alternativa sugerida: ${check.moderateCautions[0].alternativeSolution}`
      );
    } else {
      setMentorMood('friendly');
      setMentorSpeech(null);
    }
  };

  // Add ingredient to active routine flask (max 6 per routine)
  const handleAddIngredient = (ing: RoutineIngredient) => {
    const currentIds = routinesByTiming[timing];
    if (currentIds.includes(ing.id)) return;
    if (currentIds.length >= 6) {
      soundFx.playWarning();
      setMentorMood('warning');
      setMentorSpeech(
        `⚠️ El matraz de alquimia tiene capacidad máxima para 6 ingredientes en la rutina ${timing}.`
      );
      return;
    }

    soundFx.playClick();
    const nextList = [...currentIds, ing.id];
    updateDraft((prev) => ({
      ...prev,
      routinesByTiming: {
        ...prev.routinesByTiming,
        [timing]: nextList,
      },
    }));

    // Check conflicts & moderate cautions strictly within the active timing routine
    const check = evaluateRoutineCompatibility(nextList, timing);
    setMentorSource(null);
    setMentorError(null);
    if (check.conflicts.length > 0) {
      setMentorMood('warning');
      setMentorSpeech(
        `⚠️ ¡Atención al matraz (${timing})! ${check.conflicts[0].reason}\n\n💡 Alternativa de sabio: ${check.conflicts[0].alternativeSolution}`
      );
    } else if (check.moderateCautions.length > 0) {
      setMentorMood('friendly');
      setMentorSpeech(
        `📋 Precaución moderada (${timing}): ${check.moderateCautions[0].reason}\n\n💡 Alternativa sugerida: ${check.moderateCautions[0].alternativeSolution}`
      );
    } else if (check.warnings.length > 0) {
      setMentorMood('friendly');
      setMentorSpeech(
        `⚗️ Has añadido ${ing.name} a tu rutina ${timing}. ${ing.whatItDoes}\n\n📋 Aviso de formulación (${timing}): ${check.warnings.join(' ')}`
      );
    } else {
      setMentorMood('friendly');
      setMentorSpeech(
        `⚗️ Has añadido ${ing.name} a tu rutina ${timing}. ${ing.whatItDoes}`
      );
    }
  };

  // Remove ingredient from active routine flask
  const handleRemoveIngredient = (id: string) => {
    soundFx.playClick();
    const nextList = routinesByTiming[timing].filter((item) => item !== id);
    updateDraft((prev) => ({
      ...prev,
      routinesByTiming: {
        ...prev.routinesByTiming,
        [timing]: nextList,
      },
    }));

    const check = evaluateRoutineCompatibility(nextList, timing);
    setMentorSource(null);
    setMentorError(null);
    if (check.conflicts.length > 0) {
      setMentorMood('warning');
      setMentorSpeech(
        `⚠️ ¡Atención al matraz (${timing})! ${check.conflicts[0].reason}\n\n💡 Alternativa de sabio: ${check.conflicts[0].alternativeSolution}`
      );
    } else if (check.moderateCautions.length > 0) {
      setMentorMood('friendly');
      setMentorSpeech(
        `📋 Precaución moderada (${timing}): ${check.moderateCautions[0].reason}\n\n💡 Alternativa sugerida: ${check.moderateCautions[0].alternativeSolution}`
      );
    } else {
      setMentorMood('friendly');
      setMentorSpeech(null);
    }
  };

  // Consult Maestro Alquimio (active timing and ingredients only)
  const handleConsultMentor = async () => {
    soundFx.playClick();

    if (selectedIngredients.length === 0) {
      setMentorMood('friendly');
      setMentorSource(null);
      setMentorError(null);
      setMentorSpeech(
        `⚗️ Tu matraz de ${timing === 'AM' ? 'Mañana (AM)' : 'Noche (PM)'} está vacío. Agrega ingredientes desde los estantes para analizar esta rutina.`
      );
      return;
    }

    setIsConsultingMentor(true);
    setMentorError(null);
    setMentorSource(null);
    setMentorMood('thinking');

    const selectedIngNames = selectedIngredients.map((i) => i.name);

    try {
      const response = await fetch('/api/engineer-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: selectedIngNames,
          skinType,
          concern,
          userContext: `Rutina de ${timing === 'AM' ? 'Mañana (AM)' : 'Noche (PM)'}`,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 400 || response.status === 429) {
        const fallbackMsg =
          response.status === 429
            ? 'Demasiadas consultas al Maestro Alquimio. Espera unos segundos e inténtalo de nuevo.'
            : 'Revisa los ingredientes seleccionados antes de consultar al Maestro Alquimio.';
        setMentorError(typeof data?.message === 'string' && data.message ? data.message : fallbackMsg);
        setMentorMood('warning');
        return;
      }

      if (response.ok && data?.success === true && typeof data?.advice === 'string' && data.advice.trim()) {
        setMentorSpeech(data.advice.trim());
        setMentorSource(data.source === 'local' ? 'local' : 'ia');
        setMentorMood(hasConflicts ? 'warning' : 'celebrating');
        return;
      }

      throw new Error('Fallback local');
    } catch {
      // Local fallback strictly reflecting active timing compatibility
      setMentorSource('local');
      if (hasConflicts) {
        const c = compatibilityResult.conflicts[0];
        const extraWarnings =
          compatibilityResult.warnings.length > 0
            ? `\n\n📋 Avisos adicionales (${timing}): ${compatibilityResult.warnings.join(' ')}`
            : '';
        setMentorSpeech(
          `📜 SABIDURÍA DEL GRIMORIO — Rutina ${timing} (Catálogo Validado):\n⚠️ Incompatibilidad severa: ${c.reason}\n\n💡 Consejo seguro: ${c.alternativeSolution}${extraWarnings}`
        );
        setMentorMood('warning');
      } else if (hasModerateCautions) {
        const c = compatibilityResult.moderateCautions[0];
        const extraWarnings =
          compatibilityResult.warnings.length > 0
            ? `\n\n📋 Avisos adicionales (${timing}): ${compatibilityResult.warnings.join(' ')}`
            : '';
        setMentorSpeech(
          `📜 ORIENTACIÓN ALQUÍMICA — Rutina ${timing}:\n📋 Precaución moderada: ${c.reason}\n\n💡 Alternativa sugerida: ${c.alternativeSolution}${extraWarnings}`
        );
        setMentorMood('friendly');
      } else if (compatibilityResult.warnings.length > 0) {
        const guidanceTip =
          timing === 'AM'
            ? '💡 Revisa la fotoprotección diurna, el soporte de barrera y la separación entre activos según tu fórmula.'
            : '💡 Revisa el soporte hidratante o de barrera y la tolerancia nocturna según tu fórmula.';
        setMentorSpeech(
          `📜 ANÁLISIS DEL MAESTRO ALQUIMIO (Rutina ${timing}):\n${compatibilityResult.warnings.join(
            '\n'
          )}\n\n${guidanceTip}`
        );
        setMentorMood('friendly');
      } else {
        setMentorSpeech(
          `✨ ¡BENDICIÓN ALQUÍMICA!: Tu pócima de ${timing} para piel ${skinType} está en equilibrio seguro en el juego. ¡Aplica la fórmula al rostro para ver el resultado!`
        );
        setMentorMood('celebrating');
      }
    } finally {
      setIsConsultingMentor(false);
    }
  };

  // Execute Mix in Flask (previews real formulation outcome & updates 3D cauldron state before/independently of skin apply)
  const handleExecuteMix = () => {
    if (selectedIngredients.length === 0) return;
    const payload = buildRoutineApplicationPayload(selectedIngredientIds, timing);
    const activeColor = payload.hasConflicts ? '#EF4444' : payload.currentLiquidColor;

    if (payload.hasConflicts) {
      soundFx.playWarning();
      setMentorMood('warning');
    } else if (payload.hasModerateCautions) {
      soundFx.playClick();
      setMentorMood('friendly');
    } else {
      soundFx.playLiquidPour();
      setMentorMood('celebrating');
    }

    onUpdateFlaskState(
      activeColor,
      payload.hasConflicts,
      !payload.hasConflicts && !payload.hasModerateCautions
    );

    const summary = payload.hasConflicts
      ? `Mezcla ${timing} preparada con incompatibilidad severa: ${payload.compatibilityResult.conflicts[0].reason}`
      : payload.hasModerateCautions
        ? `Mezcla ${timing} preparada con precaución moderada (efecto irritativo leve y reversible).`
        : `Mezcla ${timing} homogénea y compatible (${selectedIngredients.length} activos). Lista para aplicar al rostro 3D.`;

    setMixedState({
      formulaKey: currentFormulaKey,
      liquidColor: activeColor,
      isHarmful: payload.hasConflicts,
      isCaution: !payload.hasConflicts && payload.hasModerateCautions,
      summary,
    });
  };

  // Test Active Routine on 3D Skin (using single shared formulation engine)
  const handleApplyToSkin = () => {
    if (selectedIngredients.length === 0) return;
    const payload = buildRoutineApplicationPayload(selectedIngredientIds, timing);

    if (payload.hasConflicts) {
      soundFx.playWarning();
    } else if (payload.hasModerateCautions) {
      soundFx.playClick();
    } else {
      soundFx.playSuccess();
    }

    setAppliedFormulaKey(currentFormulaKey);
    onApplyRoutine(
      payload.delta,
      payload.isHarmful,
      payload.scoreGain,
      payload.particleType,
      payload.hasConflicts ? '#EF4444' : payload.currentLiquidColor,
      payload.routineMeta
    );
  };

  const isCurrentMixed = mixedState?.formulaKey === currentFormulaKey;
  const showAppliedBanner = Boolean(lastMixSummary && appliedFormulaKey === currentFormulaKey);

  return (
    <div className={`flex flex-col h-full bg-[#0F1929] text-[#F2EADB] select-none ${className}`}>
      {/* 1. Apothecary Station Bar: Timing Switch, Grimoire & Custom Skin/Concern Controls */}
      <div className="relative z-30 dt-apothecary-wood p-2.5 sm:px-4 sm:py-3 shrink-0 border-b border-[#D4AC62]/35">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 text-xs font-serif font-bold text-[#EBD08F] tracking-wide">
            <Layers className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
            <span>Estación de Formulación Alquímica</span>
          </div>

          <div className="flex items-center gap-2">
            {/* AM / PM Selector */}
            <div className="flex items-center bg-[#0B1424]/85 rounded-xl p-0.5 border border-[#83D9D1]/30">
              <button
                type="button"
                data-testid="builder-timing-am"
                aria-pressed={timing === 'AM'}
                onClick={() => handleSwitchTiming('AM')}
                className={`dt-touch-target-40 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all min-h-[34px] ${
                  timing === 'AM'
                    ? 'dt-btn-primary font-serif'
                    : 'text-[#C8D4E3] hover:text-white'
                }`}
              >
                <Sun className={`w-3.5 h-3.5 ${timing === 'AM' ? 'text-[#141C2C]' : 'text-[#EBD08F]'}`} />
                <span>AM (Día)</span>
              </button>
              <button
                type="button"
                data-testid="builder-timing-pm"
                aria-pressed={timing === 'PM'}
                onClick={() => handleSwitchTiming('PM')}
                className={`dt-touch-target-40 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all min-h-[34px] ${
                  timing === 'PM'
                    ? 'bg-gradient-to-b from-[#6D48B8] to-[#523196] text-white border border-[#B9ACDF]/60 shadow-sm font-serif'
                    : 'text-[#C8D4E3] hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-[#D8CCF7]" />
                <span>PM (Noche)</span>
              </button>
            </div>

            {/* Grimoire Button */}
            <button
              type="button"
              onClick={onOpenGrimoire}
              className="dt-btn-secondary-dark py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-serif font-bold flex items-center gap-1.5 min-h-[40px]"
              title="Abrir Grimorio de Tarjetas"
              aria-label="Abrir Grimorio de Tarjetas"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#EBD08F]" aria-hidden="true" />
              <span className="hidden sm:inline">Grimorio</span>
            </button>
          </div>
        </div>

        {/* Custom Integrated Skin Type & Priority Need Menus */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <AlchemicalSelect
            id="builder-skin-type"
            testId="builder-skin-select"
            label="Tipo de piel del personaje"
            value={skinType}
            options={SKIN_TYPE_OPTIONS}
            onChange={(val) =>
              updateDraft((prev) => ({
                ...prev,
                skinType: val as RoutineSkinType,
              }))
            }
          />

          <AlchemicalSelect
            id="builder-concern"
            testId="builder-concern-select"
            label="Necesidad prioritaria"
            value={concern}
            options={CONCERN_OPTIONS}
            onChange={(val) =>
              updateDraft((prev) => ({
                ...prev,
                concern: val,
              }))
            }
          />
        </div>
      </div>

      {/* 2 & 3. Scrollable Main Workspace: Matraz Slotting + Apothecary Shelves + Collapsible Maestro Alquimio */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-4 space-y-3 bg-gradient-to-b from-[#0E1728] via-[#111E33] to-[#0D1626]">
        {/* The Active Matraz Slotting Tray (Warm Aged Parchment & Brass Frame) */}
        <div
          data-testid="builder-matraz"
          className="p-3 sm:p-3.5 dt-apothecary-tray rounded-2xl border border-[#D4AC62]/65 shadow-[0_12px_28px_rgba(4,9,20,0.45)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-serif font-bold text-[#1A2538] tracking-wide mb-2">
            <span className="flex items-center gap-2">
              <span
                className="w-3.5 h-3.5 rounded-full border border-[#1B2434]/35 shrink-0 shadow-xs"
                style={{ backgroundColor: hasConflicts ? '#EF4444' : currentLiquidColor }}
                title="Color activo de la pócima en el caldero"
              />
              <FlaskConical className="w-4 h-4 text-[#1E5670]" />
              <span>Contenido del Matraz ({selectedIngredients.length}/6 activos)</span>
            </span>
            {hasConflicts ? (
              <span data-testid="builder-status" className="text-[#9E2121] flex items-center gap-1 text-xs font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Incompatible
              </span>
            ) : hasModerateCautions ? (
              <span data-testid="builder-status" className="text-[#8A4B08] flex items-center gap-1 text-xs font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Precaución
              </span>
            ) : selectedIngredients.length >= 2 ? (
              <span data-testid="builder-status" className="text-[#1D6B4B] flex items-center gap-1 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Estable
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[48px] p-2 bg-[#DFCFB3]/65 rounded-xl border border-[#B8924A]/50 items-center shadow-[inset_0_1px_4px_rgba(27,36,52,0.08)]">
            {selectedIngredients.length === 0 ? (
              <span className="text-xs text-[#4E3E26] italic font-serif">
                El matraz está vacío. Selecciona activos de las bandejas inferiores para incorporarlos...
              </span>
            ) : (
              selectedIngredients.map((ing, idx) => {
                const fam = CHEMICAL_FAMILIES[ing.family];
                return (
                  <div
                    key={ing.id}
                    data-testid={`builder-chip-${ing.id}`}
                    className="flex items-center gap-1.5 bg-[#15253E] text-[#F5EDE0] border border-[#83D9D1]/40 px-2.5 py-1 rounded-xl text-xs font-medium shadow-xs"
                  >
                    <span className="text-xs font-mono bg-[#D4AC62]/25 text-[#EBD08F] rounded px-1 tabular-nums">
                      {idx + 1}
                    </span>
                    <span aria-hidden="true">{fam.icon}</span>
                    <span className="font-semibold truncate max-w-[128px]">{ing.name}</span>
                    <button
                      type="button"
                      data-testid={`builder-chip-remove-${ing.id}`}
                      onClick={() => handleRemoveIngredient(ing.id)}
                      className="text-[#B8C7DA] hover:text-[#FCA5A5] p-0.5 rounded transition-colors"
                      title="Quitar del matraz"
                      aria-label={`Quitar ${ing.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Mix Preview Banner */}
          {isCurrentMixed && mixedState && (
            <div
              data-testid="builder-mixed-banner"
              className={`mt-2.5 p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                mixedState.isHarmful
                  ? 'bg-[#F9E3E2] border-[#C96B69] text-[#6B1818]'
                  : mixedState.isCaution
                    ? 'bg-[#F8ECD4] border-[#C78F38] text-[#5E3A08]'
                    : 'bg-[#DCEEF5] border-[#4A8FA6] text-[#113342]'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: mixedState.liquidColor }}
              />
              <span className="font-semibold leading-snug">{mixedState.summary}</span>
            </div>
          )}

          {/* Applied Formula Confirmation + Jump to 3D View */}
          {showAppliedBanner && lastMixSummary && (
            <div
              data-testid="builder-applied-banner"
              className={`mt-2.5 p-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                lastMixSummary.isHarmful
                  ? 'bg-[#F9E3E2] border-[#C96B69] text-[#6B1818]'
                  : lastMixSummary.isCaution
                    ? 'bg-[#F8ECD4] border-[#C78F38] text-[#5E3A08]'
                    : 'bg-[#DCF0E6] border-[#3D7F63] text-[#123D2B]'
              }`}
            >
              <span className="font-semibold leading-snug flex-1 min-w-[180px]">
                {lastMixSummary.text}
              </span>
              {onCloseToLab && (
                <button
                  type="button"
                  data-testid="builder-observe-3d-btn"
                  onClick={() => {
                    soundFx.playClick();
                    onCloseToLab();
                  }}
                  className="dt-btn-spirit px-3 py-1.5 rounded-lg text-xs font-serif font-bold shrink-0"
                >
                  Observar en Piel 3D →
                </button>
              )}
            </div>
          )}

          {/* Incompatibility / Moderate Caution / Warning Alerts */}
          {hasConflicts && (
            <div
              data-testid="builder-severe-alert"
              className="mt-2.5 p-2.5 bg-[#F8E2E2] border border-[#C66161] rounded-xl text-xs text-[#611717] space-y-1.5"
            >
              <div className="font-bold text-[#881B1B] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
                Incompatibilidad severa detectada ({timing}):
              </div>
              {compatibilityResult.conflicts.map((conflict, idx) => (
                <div key={`${conflict.ingredients.join('-')}-${idx}`} className="space-y-0.5">
                  <p className="leading-snug">{conflict.reason}</p>
                  <p className="text-xs text-[#7B1E1E] font-semibold leading-snug">
                    Alternativa segura: {conflict.alternativeSolution}
                  </p>
                </div>
              ))}
            </div>
          )}

          {hasModerateCautions && (
            <div
              data-testid="builder-moderate-alert"
              className="mt-2.5 p-2.5 bg-[#F7EAD1] border border-[#C48E37] rounded-xl text-xs text-[#543408] space-y-1.5"
            >
              <div className="font-bold text-[#7A4506] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                Advertencia moderada · Orientación educativa ({timing}):
              </div>
              {compatibilityResult.moderateCautions.map((caution, idx) => (
                <div key={`${caution.ingredients.join('-')}-${idx}`} className="space-y-0.5">
                  <p className="leading-snug">{caution.reason}</p>
                  <p className="text-xs text-[#6B3E09] font-semibold leading-snug">
                    Alternativa sugerida: {caution.alternativeSolution}
                  </p>
                </div>
              ))}
            </div>
          )}

          {additionalWarnings.length > 0 && (
            <div className="mt-2.5 p-2.5 bg-[#F4E6CB] border border-[#C19A4B]/60 rounded-xl text-xs text-[#4B3510] space-y-1">
              {additionalWarnings.map((warning, idx) => (
                <p key={idx} className="leading-snug">
                  {warning}
                </p>
              ))}
            </div>
          )}

          {timing === 'AM' && !selectedIngredients.some((i) => i.family === 'filtros') && (
            <div className="mt-2.5 p-2.5 bg-[#F4E6CB] border border-[#C19A4B]/65 rounded-xl text-xs text-[#4B3510] flex items-center gap-2">
              <Sun className="w-4 h-4 text-[#9A6011] shrink-0" />
              <span>
                <strong>Aviso de día:</strong> Te falta el protector solar SPF 50+. Es indispensable en la mañana.
              </span>
            </div>
          )}
        </div>

        {/* The Apothecary Shelves Drawer Component */}
        <IngredientShelvesDrawer
          flaskIngredients={selectedIngredients}
          onAddIngredient={handleAddIngredient}
          onRemoveIngredient={handleRemoveIngredient}
          onInspectCard={(ing) => setInspectingIngredient(ing)}
        />

        {/* Non-blocking, collapsible Maestro Alquimio consultation drawer inside scroll area */}
        <div className="rounded-2xl border border-[#D4AC62]/45 bg-[#15243A] overflow-hidden shadow-md">
          <button
            type="button"
            data-testid="builder-mentor-toggle"
            onClick={() => {
              soundFx.playClick();
              setIsMentorExpanded((prev) => !prev);
            }}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-serif font-bold text-[#F2EADB] hover:bg-[#1C2F4B] transition-colors"
          >
            <span className="flex items-center gap-2 truncate">
              <Sparkles className="w-3.5 h-3.5 text-[#83D9D1] shrink-0" />
              <span className="truncate">
                Maestro Alquimio · {mentorSpeech ? mentorSpeech.split('\n')[0] : 'Consultar consejo y compatibilidad'}
              </span>
            </span>
            <span className="text-xs font-sans font-bold text-[#EBD08F] shrink-0">
              {isMentorExpanded ? 'Ocultar ▲' : 'Consultar ▼'}
            </span>
          </button>

          {isMentorExpanded && (
            <div className="p-2.5 pt-0">
              <MaestroAlquimioDialog
                currentSpeech={mentorSpeech}
                speechSource={mentorSource}
                consultingError={mentorError}
                mood={mentorMood}
                onConsultMixing={handleConsultMentor}
                isConsulting={isConsultingMentor}
              />
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom Test Routine Action Bar Integrated with Dark Game Frame */}
      <div className="p-2.5 sm:px-4 sm:py-3 bg-gradient-to-r from-[#0F1829] via-[#152338] to-[#1A2D45] border-t border-[#83D9D1]/25 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-[0_-8px_24px_rgba(4,9,20,0.45)]">
        <button
          type="button"
          data-testid="builder-quiz-btn"
          onClick={onStartRoutineQuiz}
          className="dt-btn-secondary-dark min-h-[40px] py-2 px-3 rounded-xl text-xs font-serif font-bold flex items-center justify-center gap-1.5"
        >
          <Award className="w-4 h-4 text-[#EBD08F]" />
          <span>Mini Quiz</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
          <button
            type="button"
            data-testid="builder-mix-btn"
            onClick={handleExecuteMix}
            disabled={selectedIngredients.length === 0}
            className="dt-btn-spirit min-h-[40px] py-2 px-3 rounded-xl text-xs font-serif font-bold disabled:opacity-45 flex items-center justify-center gap-1.5"
          >
            <FlaskConical className="w-4 h-4 text-[#83D9D1]" />
            <span>Mezclar en Caldero</span>
          </button>

          <button
            type="button"
            data-testid="builder-apply-btn"
            onClick={handleApplyToSkin}
            disabled={selectedIngredients.length === 0}
            className={`min-h-[40px] py-2 px-3.5 sm:px-4 rounded-xl text-xs font-serif font-bold shadow-md flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 ${
              hasConflicts
                ? 'bg-gradient-to-b from-[#C74343] to-[#982B2B] hover:brightness-110 text-white border border-[#FCA5A5]/50'
                : 'bg-gradient-to-b from-[#23966F] to-[#176E51] hover:brightness-110 text-[#F7FBF9] border border-[#83D9D1]/45'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Aplicar Pócima al Rostro 3D</span>
          </button>
        </div>
      </div>

      {/* 5. Flip Card Inspector Modal */}
      {inspectingIngredient && (
        <FlipCardModal
          ingredient={inspectingIngredient}
          onAddToFlask={(ing) => handleAddIngredient(ing)}
          isInFlask={selectedIngredientIds.includes(inspectingIngredient.id)}
          onClose={() => setInspectingIngredient(null)}
        />
      )}
    </div>
  );
};
