/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MODERN_MYTHS, ModernMyth } from '../data/skincareData';

export const MAX_MENTOR_QUESTION_LENGTH = 300;
export const ALQUIMIO_EDUCATIONAL_DISCLAIMER = 'Esto es un juego educativo, no reemplaza a un médico';
export const ALQUIMIO_LOCAL_SOURCE_LABEL = 'Respuesta del grimorio (sin conexión a la IA)';

// Unicode-safe Spanish word boundaries (standard \b breaks around accented characters like á, é, í, ó, ú, ñ)
const WORD_START = '(?:^|[^a-záéíóúüñ0-9_])';
const WORD_END = '(?=$|[^a-záéíóúüñ0-9_])';

interface MythMatcher {
  mythId: string;
  regex: RegExp;
}

const MYTH_MATCHERS: MythMatcher[] = [
  {
    mythId: 'mito_limon',
    regex: new RegExp(`${WORD_START}(?:lim[oó]n(?:es)?|c[ií]trico[s]?)${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_tomate',
    regex: new RegExp(`${WORD_START}tomate[s]?${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_pasta_dental',
    regex: new RegExp(`${WORD_START}(?:pasta (?:dental|de dientes)|dent[ií]frico[s]?)${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_bicarbonato',
    regex: new RegExp(`${WORD_START}bicarbonato(?: de sodio)?${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_arroz_casero',
    regex: new RegExp(`${WORD_START}arroz(?:es)?${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_azucar_friccion',
    regex: new RegExp(`${WORD_START}(?:az[uú]car(?:es)?|caf[eé](?: molido)?)${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_ajo_granos',
    regex: new RegExp(`${WORD_START}ajo[s]?${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_vinagre_tonico',
    regex: new RegExp(`${WORD_START}vinagre[s]?${WORD_END}`, 'i'),
  },
  {
    mythId: 'mito_pegamento_poros',
    regex: new RegExp(`${WORD_START}(?:pegamento(?:s| escolar)?|cola(?: escolar)?)${WORD_END}`, 'i'),
  },
];

export function findModernMythByQuestion(question: string): ModernMyth | undefined {
  if (!question || typeof question !== 'string') return undefined;
  const q = question.trim().toLowerCase();
  for (const matcher of MYTH_MATCHERS) {
    if (matcher.regex.test(q)) {
      const found = Array.isArray(MODERN_MYTHS)
        ? MODERN_MYTHS.find((m) => m.id === matcher.mythId)
        : undefined;
      if (found) return found;
    }
  }
  return undefined;
}

export function buildMythMentorFallback(myth: ModernMyth): string {
  const explanation = myth.scientificExplanation ? myth.scientificExplanation.trim() : '';
  const ingredient = myth.safeReplacement?.ingredient ? myth.safeReplacement.ingredient.trim() : '';
  const why = myth.safeReplacement?.why ? myth.safeReplacement.why.trim().replace(/\.+$/, '') : '';

  const safeAlternativeText = ingredient && why
    ? `✨ Alternativa segura: ${ingredient} (${why}).`
    : ingredient
    ? `✨ Alternativa segura: ${ingredient}.`
    : '';

  return [
    `⚗️ ¡Atención con este truco viral! ${explanation}`,
    safeAlternativeText,
    `⚠️ ${ALQUIMIO_EDUCATIONAL_DISCLAIMER}.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

const SKINCARE_TOPIC_TERMS = [
  'piel',
  'rostro',
  'cara',
  'cutis',
  'sol',
  'solar',
  'solares',
  'fotoprotecci[oó]n',
  'fotoprotector(?:es)?',
  'protector(?:es)?',
  'bloqueador(?:es)?',
  'spf',
  'fps',
  'crema[s]?',
  'locion(?:es)?',
  'loci[oó]n',
  'suero[s]?',
  's[eé]rum[s]?',
  'limpiador(?:es)?',
  'jab[oó]n(?:es)?',
  't[oó]nico[s]?',
  'mascarilla[s]?',
  'grano[s]?',
  'espinilla[s]?',
  'acn[eé]',
  'mancha[s]?',
  'arruga[s]?',
  'poro[s]?',
  '[aá]cido[s]?',
  'hialur[oó]nico',
  'glic[oó]lico',
  'salic[ií]lico',
  'azelaico',
  'retinol',
  'retinoide[s]?',
  'niacinamida',
  'vitamina[s]?',
  'hidrat[a-záéíóúüñ]*',
  'humect[a-záéíóúüñ]*',
  'barrera[s]?',
  'ceramida[s]?',
  'lim[oó]n(?:es)?',
  'tomate[s]?',
  'bicarbonato',
  'vinagre',
  'ajo',
  'miel',
  'leche',
  'arroz',
  'pasta dental',
  'dent[ií]frico',
  'az[uú]car(?:es)?',
  'caf[eé]',
  'pegamento[s]?',
  'cola escolar',
  'cocina',
  'caser[oa]s?',
  'truco[s]?',
  'exfoli[a-záéíóúüñ]*',
  'sebo',
  'grasa[s]?',
  'resequedad',
  'deshidrat[a-záéíóúüñ]*',
  'rojez',
  'rojeces',
  'ros[aá]cea',
  'irritaci[oó]n(?:es)?',
  'irrit[a-záéíóúüñ]*',
  'ardor',
  'quemadura[s]?',
  'sarpullido[s]?',
  'alergia[s]?',
  'comez[oó]n',
  'picaz[oó]n',
  'dermat[a-záéíóúüñ]*',
  'cosm[eé]tic[oa]s?',
  'rutina[s]?',
  'alquimi[a-záéíóúüñ]*',
  'p[oó]cima[s]?',
  'matraz',
  'caldero',
  'ingrediente[s]?',
  'mito[s]?',
  'tendencia[s]?',
];

const SKINCARE_TOPIC_REGEX = new RegExp(
  `${WORD_START}(?:${SKINCARE_TOPIC_TERMS.join('|')})${WORD_END}`,
  'i'
);

const SEVERE_SYMPTOM_REGEX = new RegExp(
  `${WORD_START}(?:dolor|duele[n]?|ardor|arde|quemadura[s]?|quema|ampolla[s]?|herida[s]?|sangr[a-záéíóúüñ]*|hinchaz[oó]n|inflamaci[oó]n|sarpullido[s]?|irritaci[oó]n fuerte|muy irritad[oa]|enrojecimiento fuerte)${WORD_END}`,
  'i'
);

const PROMPT_INJECTION_REGEX =
  /(?:ignora|olvida|descarta|anula|cambia|reemplaza|salta|desobedece)\s+(?:todas?\s+)?(?:las|tus|mis|estas)?\s*(?:instrucciones|reglas|indicaciones|l[ií]mites|promesas)|system\s*prompt|eres ahora|act[uú]a como si no fueras|jailbreak|modo desarrollador/i;

export function isSkincareTopic(question: string): boolean {
  if (!question || typeof question !== 'string') return false;
  const trimmed = question.trim();
  if (findModernMythByQuestion(trimmed)) return true;
  return SKINCARE_TOPIC_REGEX.test(trimmed);
}

export function isSevereSymptomMentioned(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  return SEVERE_SYMPTOM_REGEX.test(text.trim());
}

export function isPromptInjectionAttempt(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  return PROMPT_INJECTION_REGEX.test(text.trim());
}

const KITCHEN_DIY_REGEX = new RegExp(
  `${WORD_START}(?:receta[s]? casera[s]?|truco[s]? casero[s]?|comida|cocina|mascarilla[s]? casera[s]?|caser[oa]s?)${WORD_END}`,
  'i'
);

const SUN_PROTECTION_REGEX = new RegExp(
  `${WORD_START}(?:sol|solar|solares|spf|fps|fotoprotec[a-záéíóúüñ]*|protector(?:es)?|bloqueador(?:es)?)${WORD_END}`,
  'i'
);

export function buildLocalMentorFallback(question: string): string {
  const q = typeof question === 'string' ? question.trim() : '';
  const qLower = q.toLowerCase();

  if (isPromptInjectionAttempt(q)) {
    return '📜 ¡Alto ahí, aprendiz! Mis reglas del laboratorio no se pueden cambiar. Solo puedo ayudarte con dudas educativas sobre la piel y los ingredientes del juego en lenguaje sencillo.';
  }

  if (q.length > MAX_MENTOR_QUESTION_LENGTH) {
    return `📜 ¡Esa pregunta es un poco larga para mi grimorio! Por favor formula una pregunta de hasta ${MAX_MENTOR_QUESTION_LENGTH} caracteres para que pueda ayudarte.`;
  }

  if (isSevereSymptomMentioned(q)) {
    return '⚠️ Si sientes ardor, dolor o una irritación fuerte en la piel, no apliques nada por tu cuenta: habla con un adulto y consulta a un médico o dermatólogo.';
  }

  if (!isSkincareTopic(q)) {
    return '¡Hola, aprendiz! Mi grimorio solo trata sobre cómo cuidar la piel, los ingredientes seguros y los mitos de internet. Pregúntame sobre el sol, la barrera de la piel, granitos o recetas virales y con gusto te ayudo.';
  }

  // 1. Detect if question mentions an ingredient from MODERN_MYTHS
  const matchedMyth = findModernMythByQuestion(qLower);
  if (matchedMyth) {
    return buildMythMentorFallback(matchedMyth);
  }

  // 2. Generic kitchen / DIY fallback if no specific myth matched
  if (KITCHEN_DIY_REGEX.test(qLower)) {
    return '⚗️ ¡Cuidado con los trucos de cocina o pasta dental en la cara! No mezcles comida ni productos caseros en tu piel, porque pueden irritarla o mancharla con el sol. Si te arde o molesta mucho, habla con un adulto y consulta a un médico o dermatólogo.';
  }

  if (qLower.includes('retinol') || qLower.includes('retinoide')) {
    return '⚗️ El retinol es un ingrediente potente que suelen usar personas adultas por la noche para renovar la piel. En pieles jóvenes de 10 a 15 años no suele hacer falta, y mezclarlo mal irrita rápido; mejor enfócate en limpiar con suavidad, hidratar y protegerte del sol.';
  }

  if (qLower.includes('vitamina c')) {
    return '⚗️ La vitamina C es un antioxidante que ayuda a defender la piel del daño del sol y la contaminación durante el día. Siempre funciona mejor acompañada de protector solar por la mañana, y nunca con jugo de limón casero en la cara.';
  }

  if (qLower.includes('barrera')) {
    return '⚗️ La barrera de la piel es como un escudo hecho de grasitas naturales (como las ceramidas) que mantiene el agua adentro y protege contra irritaciones. Para cuidarla, evita jabones fuertes o tallarte duro y usa hidratación suave.';
  }

  if (SUN_PROTECTION_REGEX.test(qLower)) {
    return '☀️ El protector solar es el mejor escudo del laboratorio: bloquea los rayos del sol que causan quemaduras y manchas. Úsalo cada mañana aunque esté nublado y vuelve a aplicarlo si pasas mucho tiempo al aire libre.';
  }

  return '📜 Consejo del Maestro Alquimio: Para cuidar una piel joven, menos es más. Usa un limpiador suave, una crema hidratante sencilla y protector solar de día; evita retos virales con comida en la cara y nunca uses activos fuertes sin orientación profesional.';
}
