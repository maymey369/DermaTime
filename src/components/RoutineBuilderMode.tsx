/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
      setMentorSpeech(
        `⚗️ Tu matraz de ${timing === 'AM' ? 'Mañana (AM)' : 'Noche (PM)'} está vacío. Agrega ingredientes desde los estantes para analizar esta rutina.`
      );
      return;
    }

    setIsConsultingMentor(true);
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

      if (!response.ok) throw new Error('Servidor no disponible');

      const data = await response.json();
      if (data.advice) {
        setMentorSpeech(data.advice);
        setMentorMood(hasConflicts ? 'warning' : 'celebrating');
      } else {
        throw new Error('Sin respuesta');
      }
    } catch {
      // Local fallback strictly reflecting active timing compatibility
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
          `✨ ¡BENDICIÓN ALQUÍMICA!: Tu pócima de ${timing} para piel ${skinType} está en perfecto equilibrio molecular. ¡Aplica la fórmula al rostro para ver su esplendor!`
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
    <div className={`flex flex-col h-full bg-[#FAF7F2] select-none ${className}`}>
      {/* 1. Header Banner with Profile Selector */}
      <div className="bg-[#1C130B] text-amber-100 p-2.5 sm:p-3 shrink-0 border-b border-amber-600/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-serif font-black text-amber-300">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>MESA DE FORMULACIÓN ALQUÍMICA</span>
          </div>

          <div className="flex items-center gap-2">
            {/* AM / PM Selector */}
            <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-amber-400/30">
              <button
                type="button"
                data-testid="builder-timing-am"
                onClick={() => handleSwitchTiming('AM')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  timing === 'AM'
                    ? 'bg-amber-400 text-slate-950 shadow-2xs font-serif'
                    : 'text-amber-200 hover:text-white'
                }`}
              >
                <Sun className="w-3 h-3 text-amber-600" />
                AM (Día)
              </button>
              <button
                type="button"
                data-testid="builder-timing-pm"
                onClick={() => handleSwitchTiming('PM')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  timing === 'PM'
                    ? 'bg-purple-600 text-white shadow-2xs font-serif'
                    : 'text-amber-200 hover:text-white'
                }`}
              >
                <Moon className="w-3 h-3 text-purple-200" />
                PM (Noche)
              </button>
            </div>

            {/* Grimoire Button */}
            <button
              onClick={onOpenGrimoire}
              className="py-1 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-serif font-bold flex items-center gap-1"
              title="Abrir Grimorio de Tarjetas"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xs:inline">Grimorio</span>
            </button>
          </div>
        </div>

        {/* Skin Type & Concern Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] uppercase font-bold text-amber-300/80 block mb-0.5">
              Tipo de piel del personaje:
            </label>
            <select
              value={skinType}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  skinType: e.target.value as RoutineSkinType,
                }))
              }
              className="w-full bg-[#2A1D13] text-amber-100 rounded-lg px-2 py-1.5 border border-amber-500/40 text-xs font-medium focus:outline-none"
            >
              <option value="Mixta">Mixta (Zona T grasa / Mejillas secas)</option>
              <option value="Grasa">Grasa (Exceso de sebo / Poros visibles)</option>
              <option value="Seca">Seca (Tirantez / Falta de lípidos)</option>
              <option value="Sensible">Sensible (Tendencia a rojez / Reactiva)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-amber-300/80 block mb-0.5">
              Necesidad prioritaria:
            </label>
            <select
              value={concern}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  concern: e.target.value,
                }))
              }
              className="w-full bg-[#2A1D13] text-amber-100 rounded-lg px-2 py-1.5 border border-amber-500/40 text-xs font-medium focus:outline-none"
            >
              <option value="Acné y poros">Acné activo y comedones</option>
              <option value="Manchas e hiperpigmentación">Manchas e hiperpigmentación</option>
              <option value="Resequedad y tirantez">Resequedad y tirantez</option>
              <option value="Barrera dañada">Barrera dañada / Rojez</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2 & 3. Scrollable Main Workspace: Matraz Slotting + Ingredient Shelves + Collapsible Maestro Alquimio */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5">
        {/* The Active Matraz Slotting Area */}
        <div
          data-testid="builder-matraz"
          className="p-3 bg-white rounded-2xl border-2 border-amber-300/80 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-serif font-black text-amber-950 uppercase tracking-wide mb-1.5">
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full border border-amber-900/30 shrink-0"
                style={{ backgroundColor: hasConflicts ? '#EF4444' : currentLiquidColor }}
                title="Color activo de la pócima en el caldero"
              />
              <FlaskConical className="w-4 h-4 text-[#0EA5E9]" />
              <span>Contenido del Matraz ({selectedIngredients.length}/6 activos)</span>
            </span>
            {hasConflicts ? (
              <span data-testid="builder-status" className="text-rose-600 flex items-center gap-1 text-[11px] font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Incompatible
              </span>
            ) : hasModerateCautions ? (
              <span data-testid="builder-status" className="text-amber-700 flex items-center gap-1 text-[11px] font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Precaución
              </span>
            ) : selectedIngredients.length >= 2 ? (
              <span data-testid="builder-status" className="text-emerald-700 flex items-center gap-1 text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Estable
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[46px] p-2 bg-amber-50/50 rounded-xl border border-amber-200 items-center">
            {selectedIngredients.length === 0 ? (
              <span className="text-xs text-amber-800/70 italic font-serif">
                El matraz está vacío. Selecciona ingredientes de los estantes de abajo para agregarlos...
              </span>
            ) : (
              selectedIngredients.map((ing, idx) => {
                const fam = CHEMICAL_FAMILIES[ing.family];
                return (
                  <div
                    key={ing.id}
                    data-testid={`builder-chip-${ing.id}`}
                    className="flex items-center gap-1.5 bg-[#0B2B4A] text-white px-2.5 py-1 rounded-xl text-xs font-medium shadow-2xs"
                  >
                    <span className="text-[10px] bg-white/20 rounded px-1">{idx + 1}</span>
                    <span>{fam.icon}</span>
                    <span className="font-semibold truncate max-w-[120px]">{ing.name}</span>
                    <button
                      type="button"
                      data-testid={`builder-chip-remove-${ing.id}`}
                      onClick={() => handleRemoveIngredient(ing.id)}
                      className="text-slate-300 hover:text-rose-300 p-0.5"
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
              className={`mt-2 p-2 rounded-xl border text-xs flex items-center gap-2 ${
                mixedState.isHarmful
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : mixedState.isCaution
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-sky-50 border-sky-300 text-sky-950'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: mixedState.liquidColor }}
              />
              <span className="font-medium leading-snug">{mixedState.summary}</span>
            </div>
          )}

          {/* Applied Formula Confirmation + Jump to 3D View */}
          {showAppliedBanner && lastMixSummary && (
            <div
              data-testid="builder-applied-banner"
              className={`mt-2 p-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                lastMixSummary.isHarmful
                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                  : lastMixSummary.isCaution
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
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
                  className="px-2.5 py-1 rounded-lg bg-[#0B2B4A] hover:bg-[#143B63] text-white text-[11px] font-serif font-bold shrink-0"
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
              className="mt-2 p-2 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-950 space-y-1.5"
            >
              <div className="font-bold text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Incompatibilidad severa detectada ({timing}):
              </div>
              {compatibilityResult.conflicts.map((conflict, idx) => (
                <div key={`${conflict.ingredients.join('-')}-${idx}`} className="space-y-0.5">
                  <p className="leading-snug">{conflict.reason}</p>
                  <p className="text-[11px] text-rose-800 font-medium leading-snug">
                    Alternativa segura: {conflict.alternativeSolution}
                  </p>
                </div>
              ))}
            </div>
          )}

          {hasModerateCautions && (
            <div
              data-testid="builder-moderate-alert"
              className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 space-y-1.5"
            >
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Advertencia moderada · Orientación educativa ({timing}):
              </div>
              {compatibilityResult.moderateCautions.map((caution, idx) => (
                <div key={`${caution.ingredients.join('-')}-${idx}`} className="space-y-0.5">
                  <p className="leading-snug">{caution.reason}</p>
                  <p className="text-[11px] text-amber-800 font-medium leading-snug">
                    Alternativa sugerida: {caution.alternativeSolution}
                  </p>
                </div>
              ))}
            </div>
          )}

          {additionalWarnings.length > 0 && (
            <div className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 space-y-1">
              {additionalWarnings.map((warning, idx) => (
                <p key={idx} className="leading-snug">
                  {warning}
                </p>
              ))}
            </div>
          )}

          {timing === 'AM' && !selectedIngredients.some((i) => i.family === 'filtros') && (
            <div className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 flex items-center gap-1.5">
              <Sun className="w-4 h-4 text-amber-500 shrink-0" />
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
        <div className="rounded-2xl border border-amber-300/90 bg-amber-50/70 overflow-hidden">
          <button
            type="button"
            data-testid="builder-mentor-toggle"
            onClick={() => {
              soundFx.playClick();
              setIsMentorExpanded((prev) => !prev);
            }}
            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-xs font-serif font-bold text-amber-950 hover:bg-amber-100/70 transition-colors"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="truncate">
                Maestro Alquimio · {mentorSpeech ? mentorSpeech.split('\n')[0] : 'Consultar consejo y compatibilidad'}
              </span>
            </span>
            <span className="text-[11px] font-sans font-bold text-amber-800 shrink-0">
              {isMentorExpanded ? 'Ocultar ▲' : 'Consultar ▼'}
            </span>
          </button>

          {isMentorExpanded && (
            <div className="p-2 pt-0">
              <MaestroAlquimioDialog
                currentSpeech={mentorSpeech}
                mood={mentorMood}
                onConsultMixing={handleConsultMentor}
                isConsulting={isConsultingMentor}
              />
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom Test Routine Action Bar */}
      <div className="p-2.5 sm:p-3 bg-white border-t border-amber-300/80 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <button
          type="button"
          data-testid="builder-quiz-btn"
          onClick={onStartRoutineQuiz}
          className="min-h-[40px] py-2 px-3 text-xs font-serif font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 rounded-xl border border-amber-300 flex items-center justify-center gap-1.5 transition-all"
        >
          <Award className="w-4 h-4 text-amber-700" />
          <span>Mini Quiz</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
          <button
            type="button"
            data-testid="builder-mix-btn"
            onClick={handleExecuteMix}
            disabled={selectedIngredients.length === 0}
            className="min-h-[40px] py-2 px-3 rounded-xl text-xs font-serif font-bold bg-[#0B2B4A] hover:bg-[#143B63] disabled:opacity-45 text-white border border-sky-400/40 shadow-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <FlaskConical className="w-4 h-4 text-sky-300" />
            <span>Mezclar en Caldero</span>
          </button>

          <button
            type="button"
            data-testid="builder-apply-btn"
            onClick={handleApplyToSkin}
            disabled={selectedIngredients.length === 0}
            className={`min-h-[40px] py-2 px-3 sm:px-4 rounded-xl text-xs font-serif font-black text-white shadow-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 ${
              hasConflicts
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#10B981] hover:bg-emerald-600'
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
