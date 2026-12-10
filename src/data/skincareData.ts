/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SkinState {
  hydration: number;         // 0-100 (Hidratación: piel turgente y suave)
  irritation: number;        // 0-100 (Irritación / Rojez / Eritema)
  blemishes: number;         // 0-100 (Acné / Pústulas / Comedones)
  hyperpigmentation: number; // 0-100 (Manchas / Melasma / Daño solar)
  oiliness: number;          // 0-100 (Seborrea / Brillo graso)
  barrierHealth: number;     // 0-100 (Salud de la barrera cutánea)
}

export function calculateSkinHealthScore(state: SkinState): number {
  if (!state || typeof state !== 'object') return 50;
  const clamp = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 50);
  const hydration = clamp(state.hydration);
  const irritation = clamp(state.irritation);
  const blemishes = clamp(state.blemishes);
  const hyperpigmentation = clamp(state.hyperpigmentation);
  const oiliness = clamp(state.oiliness);
  const barrierHealth = clamp(state.barrierHealth);

  const positive = hydration * 0.3 + barrierHealth * 0.4;
  const negative = (irritation * 0.4) + (blemishes * 0.3) + (hyperpigmentation * 0.3);
  const raw = positive + (100 - negative) * 0.3;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export type ChemicalFamilyId =
  | 'acidos'
  | 'retinoides'
  | 'antioxidantes'
  | 'hidratantes'
  | 'barrera'
  | 'filtros'
  | 'antiacne';

export interface ChemicalFamilyMeta {
  id: ChemicalFamilyId;
  name: string;
  icon: string;
  colorHex: string;
  badgeBg: string;
  badgeText: string;
  description: string;
}

export const CHEMICAL_FAMILIES: Record<ChemicalFamilyId, ChemicalFamilyMeta> = {
  acidos: {
    id: 'acidos',
    name: 'Ácidos Exfoliantes',
    icon: '🧪',
    colorHex: '#F97316',
    badgeBg: 'bg-orange-100 text-orange-800 border-orange-300',
    badgeText: 'text-orange-600',
    description: 'Moléculas queratolíticas (AHA, BHA, dicarboxílicos) que facilitan la renovación del estrato córneo y ayudan a desobstruir poros.',
  },
  retinoides: {
    id: 'retinoides',
    name: 'Retinoides',
    icon: '🌙',
    colorHex: '#8B5CF6',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-300',
    badgeText: 'text-purple-600',
    description: 'Derivados de la vitamina A que regulan la diferenciación epidérmica y estimulan la síntesis de colágeno.',
  },
  antioxidantes: {
    id: 'antioxidantes',
    name: 'Antioxidantes',
    icon: '☀️',
    colorHex: '#F59E0B',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
    badgeText: 'text-amber-600',
    description: 'Moléculas reductoras que ayudan a neutralizar especies reactivas de oxígeno generadas por radiación UV y polución.',
  },
  hidratantes: {
    id: 'hidratantes',
    name: 'Hidratantes y Humectantes',
    icon: '💧',
    colorHex: '#0EA5E9',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-300',
    badgeText: 'text-sky-600',
    description: 'Moléculas hidrófilas capaces de atraer y retener agua en el estrato córneo.',
  },
  barrera: {
    id: 'barrera',
    name: 'Reparadores de Barrera',
    icon: '🛡️',
    colorHex: '#10B981',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    badgeText: 'text-emerald-600',
    description: 'Lípidos biomiméticos y activos calmantes que refuerzan la función barrera del estrato córneo.',
  },
  filtros: {
    id: 'filtros',
    name: 'Filtros Solares UV',
    icon: '⛱️',
    colorHex: '#D97706',
    badgeBg: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    badgeText: 'text-yellow-600',
    description: 'Filtros orgánicos e inorgánicos que atenúan la radiación ultravioleta UVA y UVB principalmente absorbiéndola y dispersándola.',
  },
  antiacne: {
    id: 'antiacne',
    name: 'Antiacné y Antimicrobianos',
    icon: '🔬',
    colorHex: '#EF4444',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-300',
    badgeText: 'text-rose-600',
    description: 'Principios activos que ayudan a controlar Cutibacterium acnes y la hiperqueratinización folicular.',
  },
};

export interface RoutineIngredient {
  id: string;
  name: string;
  family: ChemicalFamilyId;
  stepOrder: number; // 1: Limpiador, 2: Tratamiento/Sérum, 3: Hidratante, 4: Protector Solar
  timing: 'AM' | 'PM' | 'AM_PM';
  level: 'leve' | 'moderada' | 'avanzada';
  whatItDoes: string;
  recommendedSkinTypes: string[];
  incompatibleWith: string;
  incompatibilityReason: string;
  curiousFact: string;
  chemicalRole: string;
  deltaBenefit: Partial<SkinState>;
  liquidColor: string; // Color for the flask liquid animation
  requiresSunscreenNextDay?: boolean;
}

export const DETAILED_INGREDIENTS: RoutineIngredient[] = [
  // 1. ÁCIDOS
  {
    id: 'acido_glicolico',
    name: 'Ácido Glicólico (AHA 7%)',
    family: 'acidos',
    stepOrder: 2,
    timing: 'PM',
    level: 'avanzada',
    whatItDoes: 'Exfolia la superficie cutánea debilitando las uniones proteicas (corneodesmosomas) entre corneocitos envejecidos, aportando suavidad y ayudando a unificar el tono.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Normal', 'Fotoenvejecida'],
    incompatibleWith: 'Retinoides y peróxido de benzoilo al superponer productos en la misma sesión.',
    incompatibilityReason: 'Por su pequeño tamaño molecular penetra con rapidez; superponerlo en casa con otros renovadores potentes eleva el riesgo de irritación y deterioro de barrera, aunque existen fórmulas clínicas combinadas.',
    curiousFact: 'Se obtiene tradicionalmente de la caña de azúcar y es el alfahidroxiácido de menor peso molecular en cosmética (76 Da).',
    chemicalRole: 'Debilita los corneodesmosomas entre corneocitos superficiales en formulaciones ácidas (habitualmente pH ~3,5–4,0).',
    deltaBenefit: { hyperpigmentation: -30, blemishes: -15, hydration: 10, irritation: 15 },
    liquidColor: '#F97316',
    requiresSunscreenNextDay: true,
  },
  {
    id: 'acido_salicilico',
    name: 'Ácido Salicílico (BHA 2%)',
    family: 'acidos',
    stepOrder: 2,
    timing: 'PM',
    level: 'moderada',
    whatItDoes: 'Al ser liposoluble, penetra en folículos con exceso de sebo, ayuda a disolver tapones de queratina y aporta efecto calmante suave.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Propensa a acné'],
    incompatibleWith: 'Superposición sin pauta con retinoides o varios ácidos fuertes en la misma aplicación.',
    incompatibilityReason: 'Combinar varios queratolíticos en la misma rutina puede resecar en exceso y sensibilizar la barrera cutánea si la piel no está tolerada.',
    curiousFact: 'Relacionado estructuralmente con los salicilatos de la corteza de sauce (Salix alba), origen histórico de la aspirina.',
    chemicalRole: 'Betahidroxiácido lipofílico con acción queratolítica y comedolítica intrafolicular.',
    deltaBenefit: { blemishes: -35, oiliness: -30, hyperpigmentation: -10, irritation: 5 },
    liquidColor: '#FB923C',
  },
  {
    id: 'acido_lactico',
    name: 'Ácido Láctico (AHA 5%)',
    family: 'acidos',
    stepOrder: 2,
    timing: 'PM',
    level: 'leve',
    whatItDoes: 'Exfolia con suavidad mientras ayuda a retener agua en el estrato córneo, siendo mejor tolerado que el glicólico en pieles delicadas.',
    recommendedSkinTypes: ['Seca', 'Sensible', 'Deshidratada'],
    incompatibleWith: 'Evitar superponer peelings concentrados en la misma noche.',
    incompatibilityReason: 'La sobreexfoliación acumulada puede irritar y comprometer su perfil humectante.',
    curiousFact: 'La leyenda popular atribuye baños de leche de burra a Cleopatra, aunque las fuentes clásicas documentan esta práctica sobre todo en la Roma imperial (como en relatos sobre Popea Sabina); cuando la leche fermentaba, generaba ácido láctico de forma natural.',
    chemicalRole: 'AHA hidrófilo de mayor tamaño que el glicólico y componente natural del Factor Natural de Hidratación (NMF).',
    deltaBenefit: { hydration: 25, hyperpigmentation: -20, barrierHealth: 10 },
    liquidColor: '#FDBA74',
  },
  {
    id: 'acido_azelaico',
    name: 'Ácido Azelaico al 10%',
    family: 'acidos',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'moderada',
    whatItDoes: 'Ayuda a atenuar marcas post-inflamatorias, calmar rojeces asociadas a tendencia rosácea y controlar imperfecciones leves a moderadas.',
    recommendedSkinTypes: ['Sensible', 'Grasa', 'Con tendencia a rojeces', 'Con manchas'],
    incompatibleWith: 'Alta compatibilidad; precaución solo al combinar con varios ácidos irritantes o solventes agresivos en piel sensible.',
    incompatibilityReason: 'Es bien tolerado por la mayoría de pieles y suele combinarse en dermatología con otros activos bien pautados.',
    curiousFact: 'Es producido de forma natural por levaduras del género Malassezia presentes en el microbioma cutáneo sano.',
    chemicalRole: 'Ácido dicarboxílico con acción queratolítica suave, moduladora de la pigmentación y antiinflamatoria.',
    deltaBenefit: { irritation: -25, hyperpigmentation: -30, blemishes: -20, barrierHealth: 15 },
    liquidColor: '#F472B6',
  },

  // 2. RETINOIDES
  {
    id: 'retinol',
    name: 'Retinol (0.3%)',
    family: 'retinoides',
    stepOrder: 2,
    timing: 'PM',
    level: 'avanzada',
    whatItDoes: 'Estimula la renovación epidérmica, ayuda a atenuar líneas finas, unifica gradualmente el tono y favorece la síntesis de colágeno dérmico.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Madura', 'Con manchas'],
    incompatibleWith: 'Precaución al superponer en la misma sesión con exfoliantes ácidos fuertes o peróxido de benzoilo sin conocer la estabilidad de la fórmula.',
    incompatibilityReason: 'La posible degradación oxidativa del retinol frente al peróxido de benzoilo depende del vehículo y de la formulación (encapsulación o estabilizantes, no conocidos de antemano); con ácidos fuertes superpuestos aumenta además el riesgo de irritación acumulativa.',
    curiousFact: 'En la piel se convierte primero en retinaldehído y después en ácido retinoico para activar su vía biológica.',
    chemicalRole: 'Precursor metabólico que modula la expresión génica a través de receptores nucleares RAR/RXR.',
    deltaBenefit: { blemishes: -35, hyperpigmentation: -35, barrierHealth: 15, irritation: 15 },
    liquidColor: '#8B5CF6',
    requiresSunscreenNextDay: true,
  },
  {
    id: 'retinal',
    name: 'Retinaldehído (Retinal 0.05%)',
    family: 'retinoides',
    stepOrder: 2,
    timing: 'PM',
    level: 'avanzada',
    whatItDoes: 'Se convierte en ácido retinoico en un solo paso metabólico (frente a los dos del retinol), mostrando buena eficacia a dosis bajas y actividad antibacteriana complementaria frente a bacterias del acné.',
    recommendedSkinTypes: ['Grasa con tendencia acneica', 'Fotoenvejecida'],
    incompatibleWith: 'Precaución al superponer en la misma noche con exfoliantes ácidos fuertes o peróxido de benzoilo según el vehículo.',
    incompatibilityReason: 'La estabilidad del retinaldehído frente al peróxido de benzoilo depende del vehículo y la formulación; al desconocer la fórmula comercial exacta conviene espaciar su uso para prevenir pérdida oxidativa o irritación acumulativa.',
    curiousFact: 'Posee un tono amarillo intenso característico debido a su estructura conjugada de vitamina A; en la literatura de marketing suele simplificarse su rapidez frente al retinol, aunque en la práctica depende de la concentración y el vehículo.',
    chemicalRole: 'Precursor directo a un solo paso de oxidación del ácido retinoico activo.',
    deltaBenefit: { blemishes: -40, hyperpigmentation: -35, barrierHealth: 10, irritation: 20 },
    liquidColor: '#7C3AED',
    requiresSunscreenNextDay: true,
  },
  {
    id: 'adapaleno',
    name: 'Adapaleno al 0.1%',
    family: 'retinoides',
    stepOrder: 2,
    timing: 'PM',
    level: 'avanzada',
    whatItDoes: 'Retinoide sintético de tercera generación que regula la queratinización folicular y reduce la inflamación en acné comedoniano e inflamatorio leve a moderado.',
    recommendedSkinTypes: ['Grasa', 'Propensa a acné leve a moderado'],
    incompatibleWith: 'Químicamente estable con peróxido de benzoilo (existen medicamentos combinados); precaución por irritación acumulativa con ácidos exfoliantes fuertes.',
    incompatibilityReason: 'A diferencia de otros retinoides tradicionales, el adapaleno es químicamente estable frente al peróxido de benzoilo; la precaución al asociarlos o combinarlos con ácidos responde principalmente a la posible irritación acumulativa.',
    curiousFact: 'Es notablemente más fotoestable y resistente a la oxidación que el retinol convencional.',
    chemicalRole: 'Retinoide sintético selectivo para receptores nucleares RAR-beta y RAR-gamma foliculares.',
    deltaBenefit: { blemishes: -50, oiliness: -25, irritation: 20 },
    liquidColor: '#6D28D9',
    requiresSunscreenNextDay: true,
  },

  // 3. ANTIOXIDANTES
  {
    id: 'vitamina_c',
    name: 'Vitamina C Pura (Ácido L-Ascórbico 15%)',
    family: 'antioxidantes',
    stepOrder: 2,
    timing: 'AM',
    level: 'moderada',
    whatItDoes: 'Ayuda a neutralizar radicales libres inducidos por radiación UV, participa en la síntesis de colágeno y contribuye a mejorar la luminosidad y el tono.',
    recommendedSkinTypes: ['Normal', 'Seca', 'Mixta', 'Con manchas'],
    incompatibleWith: 'Evitar mezclar directamente en el mismo paso con peróxido de benzoilo; precaución con ácidos fuertes solo en piel sensible.',
    incompatibilityReason: 'Si se mezclan directamente sobre la piel, el peróxido de benzoilo puede oxidar el ácido L-ascórbico reduciendo su actividad; sin embargo, no existe conflicto al aplicarlos en momentos separados (por ejemplo, vitamina C de día y peróxido de benzoilo de noche).',
    curiousFact: 'Los seres humanos perdimos la enzima funcional para sintetizar vitamina C hace alrededor de 60 millones de años.',
    chemicalRole: 'Antioxidante hidrosoluble donador de electrones y cofactor de enzimas clave en la síntesis de colágeno.',
    deltaBenefit: { hyperpigmentation: -30, barrierHealth: 15, hydration: 10 },
    liquidColor: '#F59E0B',
  },
  {
    id: 'vitamina_e',
    name: 'Vitamina E (Tocoferol puro)',
    family: 'antioxidantes',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Protege los lípidos de membrana frente a la peroxidación oxidativa y actúa en sinergia antioxidante con la vitamina C.',
    recommendedSkinTypes: ['Seca', 'Muy seca', 'Sensible'],
    incompatibleWith: 'Alta compatibilidad con la mayoría de rutinas cosméticas.',
    incompatibilityReason: 'Es un antioxidante lipofílico bien tolerado que suele mejorar la estabilidad lipídica.',
    curiousFact: 'En la red antioxidante cutánea, cuando la vitamina E neutraliza un radical lipídico y se oxida, la vitamina C le dona un electrón para regenerarla y devolverla a su forma activa.',
    chemicalRole: 'Antioxidante lipofílico que interrumpe la peroxidación de lípidos en membranas y estrato córneo.',
    deltaBenefit: { barrierHealth: 25, hydration: 20, irritation: -10 },
    liquidColor: '#D97706',
  },
  {
    id: 'acido_ferulico',
    name: 'Ácido Ferúlico al 0.5%',
    family: 'antioxidantes',
    stepOrder: 2,
    timing: 'AM',
    level: 'moderada',
    whatItDoes: 'Ayuda a estabilizar el ácido L-ascórbico y el tocoferol en formulación, potenciando la defensa antioxidante combinada frente al estrés UV.',
    recommendedSkinTypes: ['Todas las pieles bajo protector solar'],
    incompatibleWith: 'Requiere un pH ácido en la fórmula original (y precaución en piel reactiva si se suma a varios ácidos).',
    incompatibilityReason: 'Su estabilidad óptima junto con ácido L-ascórbico depende de mantener el pH formulado adecuado dentro del envase.',
    curiousFact: 'Se encuentra de manera natural en paredes celulares vegetales como el salvado de arroz, la avena y las semillas de manzana.',
    chemicalRole: 'Antioxidante fenólico que estabiliza radicales libres y mejora la estabilidad química de las vitaminas C y E.',
    deltaBenefit: { hyperpigmentation: -25, barrierHealth: 20 },
    liquidColor: '#B45309',
  },

  // 4. HIDRATANTES
  {
    id: 'acido_hialuronico',
    name: 'Ácido Hialurónico Multimolecular',
    family: 'hidratantes',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Atrae y retiene agua en las capas superficiales de la epidermis, suavizando líneas finas causadas por deshidratación.',
    recommendedSkinTypes: ['Todas las pieles sin excepción'],
    incompatibleWith: 'Alta compatibilidad con cualquier rutina cosmética.',
    incompatibilityReason: 'Es una molécula biocompatible presente de forma natural en la matriz extracelular.',
    curiousFact: 'Puede retener cientos de veces su propio peso en agua, aunque su efecto cosmético depende del tamaño molecular y ocurre principalmente en la epidermis superficial.',
    chemicalRole: 'Glicosaminoglicano higroscópico que fija agua en el estrato córneo.',
    deltaBenefit: { hydration: 40, barrierHealth: 15, irritation: -5 },
    liquidColor: '#0EA5E9',
  },
  {
    id: 'glicerina_pura',
    name: 'Glicerina Pura USP (5%)',
    family: 'hidratantes',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Humectante clásico de referencia que atrae humedad al estrato córneo y favorece la hidratación mediante canales de acuaporinas.',
    recommendedSkinTypes: ['Seca', 'Sensibilizada', 'Sensible'],
    incompatibleWith: 'Compatible con la práctica totalidad de fórmulas cosméticas.',
    incompatibilityReason: 'Es un poliol humectante fisiológico de altísima tolerancia.',
    curiousFact: 'A pesar de su sencillez, numerosos ensayos dermatológicos confirman que es uno de los humectantes más eficaces y sostenibles para el estrato córneo.',
    chemicalRole: 'Trihidroxialcohol de bajo peso molecular que hidrata el estrato córneo y se asocia al transporte por acuaporina-3.',
    deltaBenefit: { hydration: 35, barrierHealth: 20, irritation: -10 },
    liquidColor: '#38BDF8',
  },
  {
    id: 'urea_purificada',
    name: 'Urea Hidroreguladora al 5%',
    family: 'hidratantes',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'moderada',
    whatItDoes: 'Forma parte del Factor Natural de Hidratación (NMF); mejora la flexibilidad de la piel seca y alivia la tirantez.',
    recommendedSkinTypes: ['Seca', 'Áspera', 'Con descamación'],
    incompatibleWith: 'Precaución al aplicarla sobre piel fisurada o junto a ácidos muy intensos.',
    incompatibilityReason: 'Puede generar escozor transitorio si la barrera está muy agrietada.',
    curiousFact: 'A bajas concentraciones (~2–10 %) actúa sobre todo como humectante; a concentraciones altas (>20 %) predomina su efecto queratolítico.',
    chemicalRole: 'Componente fisiológico del NMF que retiene agua y modula enlaces de hidrógeno en queratinas.',
    deltaBenefit: { hydration: 35, barrierHealth: 20, irritation: -5 },
    liquidColor: '#7DD3FC',
  },

  // 5. REPARADORES DE BARRERA
  {
    id: 'ceramidas_complejo',
    name: 'Ceramidas Fisiológicas (Ratio 3:1:1)',
    family: 'barrera',
    stepOrder: 3,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Refuerza el "cemento" lipídico entre corneocitos del estrato córneo, disminuyendo la pérdida transepidérmica de agua.',
    recommendedSkinTypes: ['Todas las pieles, especialmente piel seca, sensible o irritada'],
    incompatibleWith: 'Compatible con toda la rutina; ayuda a mejorar la tolerancia de activos renovadores.',
    incompatibilityReason: 'Su perfil lipídico biomimético imita la composición natural del estrato córneo.',
    curiousFact: 'Con la edad, el clima seco o el uso frecuente de limpiadores agresivos, los lípidos protectores del estrato córneo disminuyen progresivamente.',
    chemicalRole: 'Esfingolípidos intercelulares que constituyen en torno al 50 % en peso de los lípidos del estrato córneo.',
    deltaBenefit: { barrierHealth: 45, hydration: 30, irritation: -25 },
    liquidColor: '#10B981',
  },
  {
    id: 'niacinamida_5',
    name: 'Niacinamida (Vitamina B3) al 5%',
    family: 'barrera',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Favorece la síntesis de ceramidas propias, ayuda a moderar el sebo superficial, suaviza rojeces y colabora en el control de manchas.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Sensible', 'Con manchas'],
    incompatibleWith: 'Muy versátil; en pieles sensibles conviene priorizar concentraciones entre el 2 % y el 5 % en lugar de superar el 10 %.',
    incompatibilityReason: 'Estable cerca de pH neutro-fisiológico (~5–7); en medios muy ácidos y cálidos puede hidrolizarse lentamente a ácido nicotínico y causar rubor transitorio en algunas personas.',
    curiousFact: 'Estudiada inicialmente en la investigación de la pelagra (deficiencia de vitamina B3), hoy es uno de los activos multifunción con mayor respaldo cosmético.',
    chemicalRole: 'Precursora de coenzimas NAD+/NADH y NADP+/NADPH esenciales para el metabolismo celular y la barrera.',
    deltaBenefit: { barrierHealth: 30, oiliness: -25, blemishes: -20, hyperpigmentation: -20, irritation: -15 },
    liquidColor: '#34D399',
  },
  {
    id: 'pantenol_b5',
    name: 'Pantenol (Pro-Vitamina B5) al 5%',
    family: 'barrera',
    stepOrder: 2,
    timing: 'AM_PM',
    level: 'leve',
    whatItDoes: 'Calma la piel sensibilizada, atrae humedad y favorece el confort y la recuperación de la barrera superficial.',
    recommendedSkinTypes: ['Sensible', 'Irritada', 'Deshidratada'],
    incompatibleWith: 'Alta compatibilidad con todos los activos cosméticos.',
    incompatibilityReason: 'No presenta incompatibilidades químicas relevantes en rutinas tópicas.',
    curiousFact: 'En la piel se transforma en ácido pantoténico (vitamina B5), cofactor metabólico implicado en la síntesis lipídica y la reparación epidérmica.',
    chemicalRole: 'Análogo alcohólico humectante y calmante que apoya la recuperación del estrato córneo.',
    deltaBenefit: { irritation: -40, barrierHealth: 30, hydration: 20 },
    liquidColor: '#6EE7B7',
  },

  // 6. FILTROS SOLARES
  {
    id: 'filtro_uv_amplio',
    name: 'Filtros Solares Fotoestables SPF 50+',
    family: 'filtros',
    stepOrder: 4,
    timing: 'AM',
    level: 'leve',
    whatItDoes: 'Absorbe la radiación UVA y UVB antes de que dañe el ADN celular y las fibras de colágeno, ayudando a prevenir quemaduras y manchas solares.',
    recommendedSkinTypes: ['Recomendado de forma generalizada ante exposición solar'],
    incompatibleWith: 'Aplicar como paso propio sobre la piel sin diluirlo previamente en la mano con otra crema.',
    incompatibilityReason: 'Diluyéndolo en la palma se altera la formación continua de la película protectora sobre la piel y disminuye de forma significativa la protección efectiva.',
    curiousFact: 'Diversos estudios observacionales asocian una proporción mayoritaria del envejecimiento facial visible a la exposición UV acumulada, por lo que la fotoprotección diaria es la herramienta preventiva cosmética con mayor respaldo.',
    chemicalRole: 'Moléculas orgánicas fotoestables con sistemas conjugados que absorben fotones UV y disipan la energía como calor inocuo.',
    deltaBenefit: { barrierHealth: 30, hyperpigmentation: -30, irritation: -10 },
    liquidColor: '#F59E0B',
  },
  {
    id: 'filtro_mineral_zinc',
    name: 'Óxido de Zinc Mineral SPF 50',
    family: 'filtros',
    stepOrder: 4,
    timing: 'AM',
    level: 'leve',
    whatItDoes: 'Filtro mineral (inorgánico) de amplio espectro UVA/UVB que atenúa la radiación principalmente mediante absorción y, en menor medida, dispersión; además aporta efecto calmante suave.',
    recommendedSkinTypes: ['Sensible', 'Con tendencia a rojeces', 'Infantil y embarazo'],
    incompatibleWith: 'Compatible en la rutina diurna como último paso cosmético.',
    incompatibilityReason: 'Es muy bien tolerado sobre la piel; en formulación suelen usarse partículas recubiertas para evitar variaciones de pH o interacción con ciertos filtros orgánicos.',
    curiousFact: 'Compuestos de zinc como el óxido de zinc o la calamina se han empleado tradicionalmente para proteger la piel irritada gracias a su tolerancia y efecto calmante.',
    chemicalRole: 'Semiconductor inorgánico de amplio espectro que protege frente a UVA y UVB principalmente por absorción electrónica y parcialmente por dispersión física.',
    deltaBenefit: { barrierHealth: 35, irritation: -20, hyperpigmentation: -25 },
    liquidColor: '#FBBF24',
  },

  // 7. ANTIACNÉ Y ANTIMICROBIANOS
  {
    id: 'peroxido_benzoilo',
    name: 'Peróxido de Benzoilo al 2.5%',
    family: 'antiacne',
    stepOrder: 2,
    timing: 'PM',
    level: 'moderada',
    whatItDoes: 'Libera especies reactivas de oxígeno en el folículo reduciendo Cutibacterium acnes sin inducir resistencia bacteriana.',
    recommendedSkinTypes: ['Grasa con imperfecciones inflamatorias'],
    incompatibleWith: 'Evitar mezcla directa con vitamina C pura en el mismo paso; precaución según formulación con retinol o retinal. Químicamente estable con adapaleno.',
    incompatibilityReason: 'Como agente oxidante, puede oxidar el ácido L-ascórbico si se mezclan directamente y degradar retinol o retinal según su vehículo; en cambio, es químicamente estable junto a adapaleno (existen fórmulas combinadas). En todos los casos conviene vigilar la irritación acumulativa.',
    curiousFact: 'Al actuar por oxidación directa sobre proteínas y lípidos bacterianos, las bacterias no desarrollan resistencia frente a él.',
    chemicalRole: 'Agente oxidante antimicrobiano con acción queratolítica leve que reduce la carga de Cutibacterium acnes.',
    deltaBenefit: { blemishes: -45, oiliness: -20, irritation: 15 },
    liquidColor: '#EF4444',
  },
  {
    id: 'azufre_coloidal',
    name: 'Azufre Purificado al 3%',
    family: 'antiacne',
    stepOrder: 2,
    timing: 'PM',
    level: 'moderada',
    whatItDoes: 'Ayuda a absorber el exceso de sebo, regula suavemente la descamación folicular y ejerce una acción antimicrobiana moderada.',
    recommendedSkinTypes: ['Grasa con tendencia acneica o seborreica'],
    incompatibleWith: 'Precaución al combinarlo en la misma noche con retinoides o ácidos secantes.',
    incompatibilityReason: 'Su efecto secante sumado a otros activos irritantes puede favorecer tirantez y descamación.',
    curiousFact: 'Las aguas termales sulfurosas se usaban ya en el mundo grecorromano para aliviar distintas afecciones cutáneas.',
    chemicalRole: 'Queratolítico y seborregulador superficial suave con actividad antimicrobiana moderada.',
    deltaBenefit: { blemishes: -35, oiliness: -35, irritation: 10 },
    liquidColor: '#F87171',
  },
];

// Compatibility rules matrix
export interface IncompatibilityRule {
  ingredients: [string, string];
  conflictType:
    | 'ph_mismatch'
    | 'over_exfoliation'
    | 'chemical_oxidation'
    | 'severe_irritation'
    | 'cumulative_irritation'
    | 'vehicle_dependent';
  severity: 'moderada' | 'severa';
  reason: string;
  alternativeSolution: string;
}

export const INCOMPATIBILITY_RULES: IncompatibilityRule[] = [
  {
    ingredients: ['vitamina_c', 'peroxido_benzoilo'],
    conflictType: 'chemical_oxidation',
    severity: 'severa',
    reason: 'Incompatibilidad química directa: el ácido L-ascórbico puro (reductor) y el peróxido de benzoilo (oxidante) pueden reaccionar al mezclarse en el mismo paso, oxidando e inactivando la vitamina C además de sumar irritación.',
    alternativeSolution: 'Sepáralos por horario: vitamina C por la mañana bajo protector solar y peróxido de benzoilo por la noche.',
  },
  {
    ingredients: ['retinol', 'adapaleno'],
    conflictType: 'severe_irritation',
    severity: 'severa',
    reason: 'Incompatibilidad por duplicación de retinoides: aplicar dos retinoides juntos en el mismo horario no aporta beneficio adicional y eleva de forma marcada el riesgo de dermatitis retinoide, eritema y deterioro de barrera.',
    alternativeSolution: 'Elige un único retinoide por rutina o alterna según tolerancia y pauta dermatológica.',
  },
  {
    ingredients: ['retinal', 'adapaleno'],
    conflictType: 'severe_irritation',
    severity: 'severa',
    reason: 'Incompatibilidad por duplicación de retinoides: combinar retinaldehído y adapaleno en la misma aplicación sobreestimula el recambio epidérmico y aumenta el riesgo de irritación severa.',
    alternativeSolution: 'Utiliza solo un retinoide en tu rutina nocturna para preservar la barrera cutánea.',
  },
  {
    ingredients: ['retinol', 'retinal'],
    conflictType: 'severe_irritation',
    severity: 'severa',
    reason: 'Incompatibilidad por duplicación de retinoides: ambos pertenecen a la misma familia precursora de ácido retinoico; superponerlos en el mismo paso multiplica la irritación sin mejorar la eficacia.',
    alternativeSolution: 'Selecciona únicamente uno de los dos retinoides según tu tolerancia cutánea.',
  },
  {
    ingredients: ['retinol', 'acido_glicolico'],
    conflictType: 'over_exfoliation',
    severity: 'moderada',
    reason: 'Advertencia de irritación acumulativa (no es incompatibilidad química universal): existen fórmulas combinadas estabilizadas, pero superponer dos productos renovadores sin conocer su vehículo ni tolerancia puede causar descamación e irritación.',
    alternativeSolution: 'Alterna noches (una noche ácido glicólico y otra retinol), salvo que emplees una fórmula combinada tolerada.',
  },
  {
    ingredients: ['retinal', 'acido_glicolico'],
    conflictType: 'over_exfoliation',
    severity: 'moderada',
    reason: 'Advertencia de irritación acumulativa y sobreexfoliación: combinar retinaldehído y ácido glicólico en una sola aplicación nocturna puede irritar pieles no aclimatadas según concentración y vehículo.',
    alternativeSolution: 'Separa su aplicación en noches distintas para respetar el estrato córneo.',
  },
  {
    ingredients: ['retinol', 'acido_salicilico'],
    conflictType: 'cumulative_irritation',
    severity: 'moderada',
    reason: 'Advertencia de irritación acumulativa (sin destrucción química entre moléculas): aplicar dos activos secantes o renovadores en el mismo paso puede provocar tirantez y enrojecimiento en pieles sensibles.',
    alternativeSolution: 'Usa el ácido salicílico en noches alternas o en otro horario si notas sensibilidad.',
  },
  {
    ingredients: ['vitamina_c', 'acido_glicolico'],
    conflictType: 'cumulative_irritation',
    severity: 'moderada',
    reason: 'Advertencia de tolerancia por pH ácido (químicamente compatibles en fórmulas estabilizadas): superponer dos productos ácidos concentrados en la misma aplicación puede causar escozor transitorio en pieles reactivas.',
    alternativeSolution: 'Si notas escozor al superponer ambos frascos, reserva la vitamina C para la mañana y el ácido glicólico para noches alternas.',
  },
  {
    ingredients: ['acido_glicolico', 'peroxido_benzoilo'],
    conflictType: 'cumulative_irritation',
    severity: 'moderada',
    reason: 'Precaución por irritación acumulativa: combinar un AHA queratolítico como el ácido glicólico y un agente oxidante como el peróxido de benzoilo en la misma sesión puede resecar y sensibilizar la barrera cutánea.',
    alternativeSolution: 'Sepáralos en horarios distintos (por ejemplo, ácido glicólico por la noche y peróxido de benzoilo en otra sesión) o alternas noches.',
  },
];

for (const ing of DETAILED_INGREDIENTS) {
  ing.incompatibleWith = generateIncompatibleSummary(ing.id);
}

export interface IngredientIncompatibilityItem {
  otherIngredientId: string;
  otherName: string;
  severity: 'moderada' | 'severa';
  reason: string;
  alternativeSolution: string;
}

export function getIngredientIncompatibilities(ingredientId: string): IngredientIncompatibilityItem[] {
  const items: IngredientIncompatibilityItem[] = [];
  for (const rule of INCOMPATIBILITY_RULES) {
    if (rule.ingredients.includes(ingredientId)) {
      const otherId = rule.ingredients[0] === ingredientId ? rule.ingredients[1] : rule.ingredients[0];
      const otherIng = DETAILED_INGREDIENTS.find((i) => i.id === otherId);
      items.push({
        otherIngredientId: otherId,
        otherName: otherIng?.name ?? otherId,
        severity: rule.severity,
        reason: rule.reason,
        alternativeSolution: rule.alternativeSolution,
      });
    }
  }
  return items;
}

export function generateIncompatibleSummary(ingredientId: string): string {
  const items = getIngredientIncompatibilities(ingredientId);
  if (items.length === 0) {
    return 'Alta compatibilidad con la mayoría de rutinas cosméticas.';
  }
  return items.map((item) => `${item.otherName} (${item.severity === 'severa' ? 'Incompatible' : 'Precaución'})`).join('; ') + '.';
}

export function evaluateRoutineCompatibility(rawSelectedIds: string[], timing: 'AM' | 'PM'): {
  conflicts: IncompatibilityRule[];
  moderateCautions: IncompatibilityRule[];
  warnings: string[];
  scoreAdjustment: number;
} {
  const selectedIds = Array.from(new Set((rawSelectedIds || []).filter(Boolean)));
  const conflicts: IncompatibilityRule[] = [];
  const moderateCautions: IncompatibilityRule[] = [];
  const warnings: string[] = [];
  let scoreAdjustment = 0;

  // Distinguish severe incompatibilities from moderate cautions
  for (const rule of INCOMPATIBILITY_RULES) {
    const [a, b] = rule.ingredients;
    if (selectedIds.includes(a) && selectedIds.includes(b)) {
      if (rule.severity === 'severa') {
        conflicts.push(rule);
        scoreAdjustment -= 45;
      } else {
        moderateCautions.push(rule);
        scoreAdjustment -= 20;
      }
    }
  }

  // Formulation-dependent retinoid + benzoyl peroxide guidance (no universal destruction claimed)
  const hasBpo = selectedIds.includes('peroxido_benzoilo');
  if (hasBpo && selectedIds.includes('retinol')) {
    warnings.push(
      'Precaución dependiente del vehículo e irritación (Retinol + Peróxido de Benzoilo): no existe destrucción química universal en todos los vehículos, pero la estabilidad oxidativa del retinol depende de la formulación (encapsulación o estabilizantes). Al no conocer la fórmula comercial exacta, conviene espaciarlos (AM/PM o noches alternas).'
    );
    scoreAdjustment -= 10;
  }
  if (hasBpo && selectedIds.includes('retinal')) {
    warnings.push(
      'Precaución dependiente del vehículo e irritación (Retinal + Peróxido de Benzoilo): la estabilidad del retinaldehído frente al peróxido de benzoilo varía según vehículo y tecnología de formulación; no es una inactivación universal, pero al desconocer la formulación exacta es prudente separarlos y vigilar la irritación acumulativa.'
    );
    scoreAdjustment -= 10;
  }
  if (hasBpo && selectedIds.includes('adapaleno')) {
    warnings.push(
      'Compatibilidad química confirmada (Adapaleno + Peróxido de Benzoilo): combinación químicamente compatible y estable (existen fórmulas combinadas aprobadas). La precaución radica en vigilar una posible irritación acumulativa inicial y proteger la barrera.'
    );
  }

  // Check timing suitability (differentiating stability, UV sensitivity, convenience/tolerance, and AM/PM flexibility)
  for (const id of selectedIds) {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    if (!ing) continue;

    if (timing === 'AM' && ing.timing === 'PM') {
      if (ing.id === 'retinol' || ing.id === 'retinal') {
        warnings.push(
          `${ing.name} suele reservarse para la noche (PM) debido a su menor estabilidad frente a la luz UV y características de formulación, no por una prohibición absoluta ni porque todos los retinoides causen fotosensibilidad directa; acompaña siempre el día con fotoprotección.`
        );
        scoreAdjustment -= 5;
      } else if (ing.id === 'adapaleno') {
        warnings.push(
          `${ing.name} es fotoestable y no provoca fotosensibilidad directa por sí mismo; suele recomendarse por la noche por comodidad y tolerancia, pudiendo ajustarse según pauta profesional y siempre con fotoprotección diurna.`
        );
      } else if (ing.id === 'acido_glicolico' || ing.id === 'acido_lactico') {
        warnings.push(
          `${ing.name} es un AHA exfoliante que puede aumentar la sensibilidad de la piel a la radiación UV; suele recomendarse por la noche y requiere protector solar durante el día.`
        );
        scoreAdjustment -= 5;
      } else if (ing.id === 'acido_salicilico' || ing.id === 'peroxido_benzoilo' || ing.id === 'azufre_coloidal') {
        warnings.push(
          `${ing.name} puede utilizarse tanto por la mañana como por la noche según su formulación y pauta; a menudo se sugiere por la noche por comodidad cosmética o tolerancia (por ejemplo, para no decolorar tejidos o espaciar activos).`
        );
      }
    }

    if (timing === 'PM' && ing.family === 'filtros') {
      warnings.push(`El protector solar no es necesario durante el descanso nocturno (PM); resérvalo para la mañana.`);
    }
    if (timing === 'PM' && (ing.id === 'vitamina_c' || ing.id === 'acido_ferulico')) {
      warnings.push(
        `${ing.name} puede emplearse tanto por la mañana como por la noche según tolerancia y formulación, aunque suele aprovecharse especialmente de día como refuerzo bajo el protector solar.`
      );
    }
  }

  // Check missing sunscreen in AM
  const hasSunscreen = selectedIds.some((id) => {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    return ing?.family === 'filtros';
  });

  if (timing === 'AM' && !hasSunscreen) {
    warnings.push('Falta fotoprotección SPF en tu rutina de día: sin filtro UV la piel queda expuesta al fotodaño, especialmente si usas activos renovadores.');
    scoreAdjustment -= 30;
  }

  // Check missing barrier support if multiple treatments
  const treatmentCount = selectedIds.filter((id) => {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    return ing?.family === 'acidos' || ing?.family === 'retinoides' || ing?.family === 'antiacne';
  }).length;

  const hasBarrier = selectedIds.some((id) => {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    return ing?.family === 'barrera' || ing?.family === 'hidratantes';
  });

  if (treatmentCount >= 2 && !hasBarrier) {
    warnings.push('Alerta de barrera: estás aplicando múltiples tratamientos activos sin un soporte hidratante o reparador (ceramidas, pantenol o ácido hialurónico).');
    scoreAdjustment -= 15;
  }

  return { conflicts, moderateCautions, warnings, scoreAdjustment };
}

// ----------------- HISTORICAL ERAS -----------------
export type QuizQuestionType = 'comprension' | 'situacion' | 'verdadero_falso';

export const ERA_QUIZ_QUESTION_COUNT = 6;
export const ROUTINE_QUIZ_QUESTION_COUNT = 6;
export const MYTHS_QUIZ_QUESTION_COUNT = 8;
export const QUIZ_PASS_THRESHOLD = 0.7;

export interface QuizQuestion {
  type?: QuizQuestionType;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface HistoricalTreatment {
  id: string;
  name: string;
  eraId?: string;
  materialsUsed: string[];
  historicalPreparation: string;
  attributedUse: string;
  historicalContext: string;
  isHarmful: boolean;
  deltaState: Partial<SkinState>;
  explanation: string;
  maestroNote: string;
  dangerDetail?: string;
  liquidColor: string;
}

export interface EraMission {
  id: string;
  title: string;
  objective: string;
  educationalNote: string;
  rewardTitle: string;
  bonusPoints: number;
}

export interface HistoricalEra {
  id: string;
  name: string;
  period: string;
  visualIdentity: string;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  description: string;
  environmentChallenge: string;
  labTheme: 'egipto_roma' | 'renacimiento' | 'moderno';
  mission: EraMission;
  treatments: HistoricalTreatment[];
  summary: {
    helped: string;
    harmed: string;
    scientificLesson: string;
  };
  quiz: QuizQuestion[];
}

export const HISTORICAL_ERAS: HistoricalEra[] = [
  {
    id: 'egipto',
    name: 'Antiguo Egipto',
    period: 'c. 1500 a. C.',
    visualIdentity: 'Piedra arenisca dorada, papiros, vasijas de arcilla y luz solar del Nilo.',
    badgeId: 'alquimista_egipcio',
    badgeName: 'Alquimista del Nilo',
    badgeIcon: '🏺',
    description: 'En el árido desierto del Nilo, la radiación solar y el viento obligaron a los egipcios a desarrollar las primeras emulsiones protectoras y ungüentos de la historia.',
    environmentChallenge: 'Clima desértico abrasador, arena en suspensión y fuerte radiación ultravioleta.',
    labTheme: 'egipto_roma',
    mission: {
      id: 'mission_egipto',
      title: 'Cuidados del Nilo sin abrasión',
      objective: 'Explora los 4 preparados egipcios para distinguir cuáles protegen del clima seco y cuáles lesionan la barrera o intoxican con plomo.',
      educationalNote: 'Simulación histórica educativa (sin valor diagnóstico): nunca repliques polvos minerales abrasivos ni preparados con plomo sobre piel real.',
      rewardTitle: 'Sello del Papiro de Ebers',
      bonusPoints: 60,
    },
    treatments: [
      {
        id: 'egipto_miel',
        name: 'Miel del Nilo y leche agria para suavizar',
        materialsUsed: ['Miel cruda del valle del Nilo', 'Leche dejada reposar'],
        historicalPreparation: 'En la mesa egipcia mezclaban miel en cuencos de barro; la versión con leche agria nace de relatos antiguos sobre baños de belleza.',
        attributedUse: 'Decían en Egipto: "Unta miel del Nilo con leche fresca para que el rostro quede suave como el lino nuevo".',
        historicalContext: 'Los papiros egipcios cuentan que usaban mucha miel en pomadas para curar y cuidar la piel, mientras que mezclarla con leche viene de leyendas posteriores.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 20, irritation: -15 },
        explanation: 'La miel retiene la humedad de la piel y ayuda a mantenerla limpia con suavidad.',
        maestroNote: 'Es segura si se prepara fresca y se aclara bien con agua. La miel atrae agua hacia la superficie para hidratar y deja la piel suave, aunque nunca sustituye al protector contra el sol. Si usas un producto moderno hoy, recuerda lavarlo sin dejar comida reposando días en el frasco.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'egipto_aceites',
        name: 'Aceite de moringa y ricino contra el viento seco',
        materialsUsed: ['Aceite prensado de semillas de moringa', 'Aceite de ricino vegetal'],
        historicalPreparation: 'Prensaban semillas en piedra y guardaban el aceite en vasijas cerradas para untarlo antes de salir al aire caliente.',
        attributedUse: 'Decían en Egipto: "Frota aceite de moringa y ricino para que la brisa del desierto no agriete la cara ni los brazos".',
        historicalContext: 'En el Antiguo Egipto usaban aceites de plantas tras el baño para protegerse del clima seco; esta mezcla concreta recrea esas costumbres.',
        isHarmful: false,
        deltaState: { barrierHealth: 25, hydration: 15, oiliness: 10 },
        explanation: 'Los aceites vegetales forman una capa protectora que frena la pérdida de agua en climas secos.',
        maestroNote: 'Es segura, aunque depende de tu tipo de piel porque un aceite muy denso puede dar brillos si tienes granos. Crea una película encima de la epidermis (la capa más externa de la piel) que evita que el agua se escape con el viento seco. Eso sí, los aceites no bloquean la radiación UV (rayos invisibles del sol que queman), así que de día hace falta protector solar.',
        liquidColor: '#D97706',
      },
      {
        id: 'egipto_alabastro',
        name: 'Pasta de piedra alabastro, sal y natrón (Ebers 715)',
        materialsUsed: [
          'Polvo de piedra alabastro',
          'Polvo de sal natrón',
          'Sal blanca del río',
          'Miel',
        ],
        historicalPreparation: 'Molían piedra blanca y sales del desierto con miel hasta lograr una pasta áspera para frotar el cuerpo.',
        attributedUse: 'Decían en el Papiro Ebers: "Frota esta pasta sobre el cuerpo para pulir la piel y darle buen aspecto".',
        historicalContext: 'Un famoso rollo médico egipcio recoge esta receta embellecedora, aunque frotar polvo de piedra y sales tan fuertes raspaba la piel.',
        isHarmful: true,
        deltaState: { irritation: 35, barrierHealth: -25, hyperpigmentation: 10 },
        dangerDetail: 'Raspa la piel por los granos duros de piedra y sal, y deja la cara roja y tirante.',
        explanation: 'Las partículas duras hacen pequeños rasguños y las sales alcalinas rompen la acidez natural que protege la piel.',
        maestroNote: 'Es peligrosa si la frotas en la cara porque los granos de piedra y sal hacen microcortes en la barrera cutánea (el escudo natural que protege tu piel) y la sal alcalina (lo contrario de suave y ácido) la irrita y reseca. Alternativa segura de hoy: usa un limpiador suave o un exfoliante líquido con ácido láctico (ingrediente suave que despega células muertas sin frotar).',
        liquidColor: '#EF4444',
      },
      {
        id: 'egipto_kohl_plomo',
        name: 'Polvo negro kohl con mineral galena',
        materialsUsed: ['Piedra galena molida muy fina', 'Grasa o aceite para pegarlo'],
        historicalPreparation: 'Machacaban un mineral oscuro brillante sobre una paleta de piedra y lo mezclaban con grasa para pintar alrededor de los ojos.',
        attributedUse: 'Decían en Egipto: "Pinta los ojos con kohl oscuro para frenar el brillo del sol del Nilo y espantar insectos".',
        historicalContext: 'El delineado negro era muy popular en templos y casas egipcias para proteger la vista del reflejo del sol, pero la galena escondía un metal venenoso.',
        isHarmful: true,
        deltaState: { irritation: 25, barrierHealth: -15 },
        dangerDetail: 'Lleva plomo venenoso que el cuerpo absorbe poco a poco y resulta muy peligroso.',
        explanation: 'La galena es un mineral rico en plomo; ese metal pesado se acumula en el organismo y es tóxico.',
        maestroNote: 'Es peligrosa porque la piedra galena contiene plomo (un metal pesado tóxico que daña el cerebro y el cuerpo aunque no duela al aplicarlo). Aunque en Egipto buscaban evitar el brillo solar y los bichos, hoy está prohibido usar plomo cerca de los ojos. Alternativa segura de hoy: usa lápices de ojos modernos aprobados o gafas de sol con filtro UV (protección contra rayos solares).',
        liquidColor: '#7F1D1D',
      },
    ],
    summary: {
      helped: 'La miel (documentada en papiros médicos) y los aceites vegetales emolientes frente al aire seco del desierto.',
      harmed: 'La abrasión con polvos minerales alcalinos y la exposición crónica a cosméticos con plomo como la galena.',
      scientificLesson: 'Proteger la barrera con lípidos y humectantes ayuda frente al clima árido, mientras que la fricción mineral y los metales pesados comprometen la salud cutánea.',
    },
    quiz: [
      {
        type: 'comprension',
        question: '¿Por qué la miel ayudaba a cuidar la piel en el Antiguo Egipto?',
        options: [
          'Atrae agua para hidratar y cuida la piel con suavidad',
          'Bloquea los rayos del sol como un filtro solar moderno',
          'Cambia el color natural de la piel de forma definitiva',
          'Seca por completo los aceites naturales del rostro',
        ],
        correctIndex: 0,
        explanation:
          'La miel atrapa la humedad del ambiente para mantener la piel suave y ayuda a evitar que crezcan organismos dañinos.',
      },
      {
        type: 'comprension',
        question: '¿Qué daño causaba frotar el cuerpo con polvo de alabastro, sal y natrón?',
        options: [
          'Sellaba los poros e impedía sudar durante semanas',
          'Rayaba la capa externa y alteraba la acidez natural',
          'Aumentaba la grasa facial de manera permanente',
          'Oscurecía las cejas sin tocar la epidermis',
        ],
        correctIndex: 1,
        explanation:
          'Los granos duros hacen pequeños rasguños en la piel y las sales quitan la acidez suave que la protege.',
      },
      {
        type: 'comprension',
        question: '¿Cuál era el peligro oculto del kohl egipcio hecho con galena?',
        options: [
          'Se derretía al instante con el viento del desierto',
          'Cerraba los párpados con una goma vegetal espesa',
          'Contenía plomo, un metal tóxico que se acumula',
          'Hacía crecer las pestañas con demasiada rapidez',
        ],
        correctIndex: 2,
        explanation:
          'La galena es un mineral con plomo, y si ese metal entra poco a poco en el cuerpo puede dañar la salud.',
      },
      {
        type: 'comprension',
        question: '¿Para qué servían los aceites de moringa y ricino en el clima del Nilo?',
        options: [
          'Para enfriar el agua fresca en las vasijas de arcilla',
          'Para teñir las vendas de lino de un tono dorado suave',
          'Para borrar cicatrices profundas en una sola noche',
          'Para formar una capa grasa que evita la sequedad',
        ],
        correctIndex: 3,
        explanation:
          'Los aceites cubren la superficie con una película protectora que frena la pérdida de agua frente al aire seco del desierto.',
      },
      {
        type: 'situacion',
        question:
          'Una amiga quiere copiar una receta del Papiro Ebers con sal gruesa y polvo mineral para exfoliarse la cara. ¿Qué le aconsejas?',
        options: [
          'Que la frote más fuerte para limpiar en menos tiempo',
          'Que no la use porque irrita y raya la piel del rostro',
          'Que añada vinagre puro para volverla más refrescante',
          'Que la aplique antes de tomar el sol del mediodía',
        ],
        correctIndex: 1,
        explanation:
          'Las partículas minerales duras y las sales fuertes lastiman la cara y dejan la piel roja y sensible. Es mejor usar productos suaves actuales.',
      },
      {
        type: 'situacion',
        question:
          'En un museo ves una paleta egipcia de kohl antiguo y alguien dice que sería genial usarlo como delineador hoy. ¿Qué respondes?',
        options: [
          'Que solo es seguro si se mezcla antes con arena fina del río',
          'Que conviene probarlo primero detrás de la oreja derecha',
          'Que no debe usarse porque contiene plomo muy dañino',
          'Que es inocuo si luego se lava la cara con leche tibia',
        ],
        correctIndex: 2,
        explanation:
          'El kohl tradicional llevaba plomo, un metal pesado que hoy está prohibido en el maquillaje porque resulta tóxico para el organismo.',
      },
      {
        type: 'situacion',
        question:
          'Vives en una zona muy seca y ventosa y tu piel está tirante. ¿Qué idea del Antiguo Egipto sigue teniendo sentido hoy?',
        options: [
          'Aplicar un aceite o crema suave que retenga el agua',
          'Lavar el rostro cinco veces al día con ceniza alcalina',
          'Frotar piedra pómez seca hasta notar calor en la cara',
          'Dejar la piel sin hidratar para que fabrique más agua',
        ],
        correctIndex: 0,
        explanation:
          'Proteger la piel con aceites suaves ayuda a mantener su humedad cuando el aire es muy seco. Eso sí, no reemplaza al protector solar.',
      },
      {
        type: 'situacion',
        question:
          'En una feria escolar proponen poner miel en una crema casera y dejarla un mes sin nevera. ¿Cuál es el problema?',
        options: [
          'La miel se convierte en sal mineral después de dos días',
          'Los aceites se evaporan y dejan polvo seco en el tarro',
          'La mezcla bloquea la luz solar con demasiada fuerza',
          'Sin conservantes seguros pueden crecer bichitos dentro',
        ],
        correctIndex: 3,
        explanation:
          'Las mezclas caseras con agua o leche se contaminan rápido con bacterias y hongos si no tienen conservantes. Por eso conviene prepararlas frescas o usar cosméticos testados.',
      },
      {
        type: 'verdadero_falso',
        question:
          'El aceite de moringa usado por los egipcios protegía por sí solo contra las quemaduras solares del desierto.',
        options: [
          'Verdadero: cualquier aceite vegetal bloquea los rayos UV',
          'Falso: hidrataba la piel pero no sustituye a un filtro solar',
        ],
        correctIndex: 1,
        explanation:
          'Los aceites suavizan y evitan que la piel se seque, pero no filtran la radiación solar. Para protegerse del sol hacen falta sombra, ropa y filtro UV.',
      },
      {
        type: 'verdadero_falso',
        question:
          'La miel aparece documentada en antiguos papiros médicos egipcios como ingrediente para cuidar la piel.',
        options: [
          'Verdadero: se usaba en ungüentos y vendajes para la piel',
          'Falso: los egipcios prohibían usar miel fuera de la cocina',
        ],
        correctIndex: 0,
        explanation:
          'Papiros médicos como el de Ebers mencionan la miel en pomadas y curas por su capacidad para mantener la humedad.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Qué se creía sobre el natrón egipcio en comparación con los hidratantes actuales?',
        options: [
          'Verdadero: se pensaba que hidrataba sin alterar el equilibrio cutáneo',
          'Falso: el natrón era una sal capaz de resecar e irritar',
        ],
        correctIndex: 1,
        explanation:
          'El natrón es una mezcla de sales que rompe el equilibrio ácido natural de la piel. No hidrata como los productos modernos.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Combinar miel con leche fermentada en mascarillas egipcias es una recreación educativa y no una receta facial probada en papiros.',
        options: [
          'Verdadero: combina datos de papiros con relatos posteriores',
          'Falso: existe un papiro entero dedicado solo a esa mascarilla',
        ],
        correctIndex: 0,
        explanation:
          'La miel sí está muy documentada en papiros egipcios, pero unirla con leche fermentada para la cara viene de leyendas y reconstrucciones posteriores.',
      },
      {
        type: 'situacion',
        question:
          'Un reto en redes propone usar natrón y sal del Nilo para quitar puntos negros. Viste este vídeo, ¿qué haces primero y por qué?',
        options: [
          'Probar la mezcla en la nariz porque los granos limpian rápido',
          'Rechazar el reto porque las sales raspan la piel viva del rostro',
          'Añadir vinagre fuerte a las sales para acelerar los resultados',
          'Dejar la pasta seca toda la noche para que absorba la suciedad',
        ],
        correctIndex: 1,
        explanation:
          'Frotar sales gruesas en el rostro produce raspaduras y enrojecimiento en lugar de una limpieza saludable.',
      },
      {
        type: 'comprension',
        question:
          'Un vídeo viral propone ponerse leche agria con miel como hacía Cleopatra. ¿Qué parte de esta costumbre tiene respaldo?',
        options: [
          'La miel ayuda a retener agua pero la leche casera puede criar bichitos',
          'La leche agria sustituye por completo la crema solar en días calurosos',
          'Ambos ingredientes borran las cicatrices profundas en una sola noche',
          'La mezcla es dañina siempre aunque se prepare fresca y se lave bien',
        ],
        correctIndex: 0,
        explanation:
          'La miel fresca retiene humedad suavemente, pero guardar mezclas de leche sin conservantes favorece el crecimiento de bacterias.',
      },
      {
        type: 'comprension',
        question:
          'Si un egipcio mezclaba polvo áspero de alabastro con aceites protectores, ¿por qué el preparado seguía dañando la piel?',
        options: [
          'Porque el aceite hacía que la pasta atrajera el calor del mediodía',
          'Porque los granos de piedra raspaban igual la piel al frotar con fuerza',
          'Porque la mezcla impedía sudar durante varias semanas completas',
          'Porque el aceite vegetal disolvía la piedra hasta volverla venenosa',
        ],
        correctIndex: 1,
        explanation:
          'Aunque el aceite aporte lubricación suave, las partículas minerales duras rayan y dañan la superficie de la piel al frotar.',
      },
      {
        type: 'situacion',
        question:
          'Quieres proteger tu rostro del viento seco recordando el aceite de moringa de Egipto. ¿Cómo lo aplicarías hoy?',
        options: [
          'Ponerlo sobre la cara sin lavar antes de tomar el sol directo',
          'Aplicarlo sobre la piel limpia y acompañarlo de protector solar',
          'Mezclarlo con sal gruesa para raspar las impurezas de los poros',
          'Usarlo como reemplazo de la crema solar durante todo el verano',
        ],
        correctIndex: 1,
        explanation:
          'Los aceites vegetales ayudan a sellar la humedad, pero no filtran los rayos ultravioleta y requieren protección solar diurna.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Los retos virales de frotar sal o minerales en la cara repiten errores del Antiguo Egipto que ya raspaban la piel?',
        options: [
          'Verdadero: frotar sales duras raspa la cara igual que en el Nilo',
          'Falso: en la antigüedad nunca se usaron sales minerales en la piel',
        ],
        correctIndex: 0,
        explanation:
          'Recetas como las del Papiro Ebers ya usaban sales y minerales que provocaban microlesiones al frotarse sobre el rostro.',
      },
    ],
  },
  {
    id: 'roma',
    name: 'Roma Antigua',
    period: 'Imperio romano, siglos I–III d. C.',
    visualIdentity: 'Mármol travertino, columnas clásicas, mosaicos geométricos y vapor termal.',
    badgeId: 'erudito_termas',
    badgeName: 'Erudito de las Termas',
    badgeIcon: '🏛️',
    description: 'En el Imperio romano (siglos I–III d. C.), grandes complejos termales —como las posteriores Termas de Caracalla, inauguradas en 216 d. C.— eran centros de higiene y descanso. Sin embargo, la obsesión patricia por la tez pálida también impulsó pastas cosméticas abrasivas o tóxicas.',
    environmentChallenge: 'Humo de braseros urbanos, contrastes térmicos extremos en las termas y búsqueda obsesiva de blancura.',
    labTheme: 'egipto_roma',
    mission: {
      id: 'mission_roma',
      title: 'Higiene termal frente al blanqueo tóxico',
      objective: 'Analiza los 4 rituales de los siglos I–III d. C. en el Imperio romano para distinguir la higiene lipídica cotidiana (con aceite y estrígil suave) de las prácticas abrasivas o tóxicas con plomo.',
      educationalNote: 'Simulación histórica educativa (sin valor diagnóstico): la cerussa romana contenía carbonato básico de plomo tóxico.',
      rewardTitle: 'Laurel de las Termas de Caracalla',
      bonusPoints: 60,
    },
    treatments: [
      {
        id: 'roma_caldarium',
        name: 'Aceite de oliva y raspador suave en las termas',
        materialsUsed: ['Aceite de oliva prensado', 'Vapor caliente de las termas', 'Raspador de metal romo pasado con suavidad'],
        historicalPreparation: 'En la sala templada untaban el cuerpo con aceite de oliva para soltar el polvo y el sudor, y luego lo retiraban despacio con el raspador curvo.',
        attributedUse: 'Decían en Roma: "Úntate aceite tras el ejercicio y pásate el raspador con mimo para salir limpio y con la piel flexible".',
        historicalContext: 'En las termas romanas no usaban jabones fuertes en el cuerpo; el aceite atrapaba la suciedad y el raspador romo la quitaba sin herir.',
        isHarmful: false,
        deltaState: { hydration: 20, barrierHealth: 15, irritation: -10 },
        explanation: 'El aceite disuelve sudor y sebo por afinidad, y pasar un utensilio romo con suavidad limpia sin dañar la piel.',
        maestroNote: 'Es segura cuando se hace con suavidad sobre la piel bien aceitada. El aceite atrapa el sudor y el polvo sin resecar, respetando el manto lipídico (la capa de grasita buena que mantiene hidratada la piel). Es el antepasado de los limpiadores en aceite modernos para retirar crema solar o suciedad.',
        liquidColor: '#10B981',
      },
      {
        id: 'roma_estrigil_fuerte',
        name: 'Raspado fuerte en seco con estrígil metálico',
        materialsUsed: ['Raspador curvo de metal apretado con fuerza', 'Piel casi seca y con arena de la pista'],
        historicalPreparation: 'Cuando había prisa, algunos atletas apretaban el metal directo sobre la piel con arena y sin suficiente aceite.',
        attributedUse: 'Creían algunos bañistas: "Cuanto más fuerte raspes con el hierro, más profunda queda la limpieza de la piel".',
        historicalContext: 'El utensilio no era malo si iba bien aceitado, pero raspar fuerte o sobre granos de arena dejaba la piel roja y dolorida.',
        isHarmful: true,
        deltaState: { irritation: 30, barrierHealth: -20 },
        dangerDetail: 'Frotar metal duro sobre arena o piel seca levanta rozaduras, arañazos y ardor.',
        explanation: 'La fricción exagerada desgasta la capa externa de la piel y la deja sensible e irritada.',
        maestroNote: 'Es peligrosa porque raspar con fuerza sobre la piel seca o con arena arranca células sanas de la epidermis (la capa protectora exterior) y deja rojeces y escozor. Limpiar más fuerte no limpia mejor: solo lastima tu piel. Alternativa segura de hoy: lávate con agua tibia, un gel syndet (limpiador suave sin jabón agresivo) y seca dando toques con una toalla.',
        liquidColor: '#B45309',
      },
      {
        id: 'roma_cerussa',
        name: 'Pasta blanca de cerussa para empalidecer',
        materialsUsed: ['Láminas de plomo puestas sobre vinagre para sacar polvo blanco', 'Grasa o miel'],
        historicalPreparation: 'Dejaban tiras de metal plomo sobre vapor de vinagre semanas enteras, raspaban el polvillo blanco y hacían una pasta facial espesa.',
        attributedUse: 'Decían las damas romanas: "Ponte pasta blanca de cerussa en la cara para lucir pálida, distinguida y sin ninguna marca".',
        historicalContext: 'En Roma estaba de moda llevar la cara muy blanca como señal de riqueza; incluso escritores antiguos avisaban de que esa pasta enfermaba a quien la usaba.',
        isHarmful: true,
        deltaState: { irritation: 45, barrierHealth: -35, hyperpigmentation: 25 },
        dangerDetail: 'Quemaba y abría heridas en la cara y envenenaba poco a poco el cuerpo con plomo.',
        explanation: 'La cerussa es un compuesto de plomo muy tóxico que lesiona la piel y provoca intoxicación grave.',
        maestroNote: 'Es peligrosa porque esa pasta blanca estaba hecha con plomo (un metal venenoso que atraviesa la piel dañada e intoxica los órganos del cuerpo). Causaba llagas, manchas y enfermedades graves aunque al principio tapara los granos. Alternativa segura de hoy: usa bases de maquillaje o protectores con color aprobados con pigmentos minerales (colores seguros que no entran en la sangre).',
        liquidColor: '#DC2626',
      },
      {
        id: 'roma_pepino_leche',
        name: 'Mascarilla fría de pepino machacado y leche',
        materialsUsed: ['Pulpa fresca de pepino machacado', 'Leche fresca de cabra o de oveja'],
        historicalPreparation: 'Machacaban pepino frío en un mortero de piedra, lo mezclaban con un chorro de leche y lo ponían sobre la cara acalorada.',
        attributedUse: 'Decían en Roma: "Ponte pepino fresco con leche tras el baño o el sol para calmar el calor y dejar la cara fresquita".',
        historicalContext: 'Poetas romanos describían mascarillas caseras de leche, harinas y vegetales frescos para refrescar la piel tras días calurosos.',
        isHarmful: false,
        deltaState: { hydration: 25, irritation: -20, barrierHealth: 10 },
        explanation: 'El agua del pepino refresca al instante y los lípidos lácteos suavizan brevemente la superficie.',
        maestroNote: 'Es segura si se prepara al momento y se aclara después con agua, aunque sus efectos duran poquito. El agua del pepino enfría y calma la piel acalorada mientras la leche suaviza la capa superficial, pero no quita arrugas ni protege del sol. Si la usas hoy, no guardes restos de comida húmeda para otro día porque pueden crecer bacterias.',
        liquidColor: '#34D399',
      },
    ],
    summary: {
      helped: 'El ritual termal con aceite y estrígil suave sobre piel lubricada, que retiraba impurezas por afinidad lipídica sin resecar.',
      harmed: 'El uso de cerussa con plomo para blanquear y únicamente el raspado excesivo o en seco con el estrígil.',
      scientificLesson: 'La limpieza con aceites y utensilios suaves respetaba la barrera cutánea, mientras que los metales pesados tóxicos y la fricción exagerada la dañaban.',
    },
    quiz: [
      {
        type: 'comprension',
        question: '¿Cómo limpiaban la piel con aceite y estrígil en las termas romanas?',
        options: [
          'El aceite atrapaba la suciedad y el estrígil la quitaba suave',
          'El aceite quemaba los poros para cerrarlos por completo siempre',
          'El estrígil raspaba la piel en seco sin nada de aceite lubricante',
          'El vapor derretía el metal hasta formar una pasta blanca espesa',
        ],
        correctIndex: 0,
        explanation:
          'La grasa del aceite disolvía el sudor y el polvo, y luego el estrígil romo se deslizaba con suavidad sin lastimar la barrera cutánea.',
      },
      {
        type: 'comprension',
        question: '¿Qué ingrediente tóxico llevaba la pasta blanqueadora llamada Cerussa?',
        options: [
          'Harina blanca de trigo mezclada con agua pura de manantial',
          'Carbonato básico de plomo muy peligroso para el cuerpo',
          'Arcilla suave del río mezclada con miel de flores silvestres',
          'Polvo blanco de arroz cocido con unas gotas de aceite',
        ],
        correctIndex: 1,
        explanation:
          'La cerussa se fabricaba corroyendo láminas de plomo con vinagre. Ese metal provocaba llagas en la piel e intoxicación grave en todo el cuerpo.',
      },
      {
        type: 'comprension',
        question: '¿Qué beneficio real daba la cataplasma de pepino fresco y leche?',
        options: [
          'Protegía del sol todo el día como un SPF 50 moderno',
          'Cambiaba las capas profundas de la piel en pocos minutos',
          'Refrescaba un rato por el agua y suavizaba la superficie',
          'Curaba cualquier infección bacteriana en una sola tarde',
        ],
        correctIndex: 2,
        explanation:
          'El pepino aporta agua fresca que calma el calor al instante, mientras que la grasa de la leche deja una suavidad pasajera.',
      },
      {
        type: 'comprension',
        question: '¿Cuándo se volvía dañino usar el estrígil metálico en la palestra?',
        options: [
          'Siempre que se aplicaba aceite tibio antes de usarlo',
          'Cuando el usuario salía de la piscina de agua fría',
          'Solo si se combinaba con pulpa fresca de pepino',
          'Al raspar en seco con demasiada fuerza o sobre arena',
        ],
        correctIndex: 3,
        explanation:
          'El estrígil bien lubricado era higiénico, pero frotar fuerte sobre arena o piel seca rasgaba la capa protectora y causaba irritación.',
      },
      {
        type: 'situacion',
        question:
          'Tras entrenar en el gimnasio tienes polvo y sudor en los brazos. Si aplicaras la idea romana correcta, ¿qué harías?',
        options: [
          'Raspar la piel seca con una espátula metálica de borde muy duro',
          'Limpiar con un producto suave que respete los aceites naturales',
          'Frotar arena fina del patio para arrastrar toda la grasa del día',
          'Aplicar una capa gruesa de pasta blanca con sales de baño',
        ],
        correctIndex: 1,
        explanation:
          'Limpiar respetando la grasa natural de la piel retira la suciedad sin resecar ni irritar. Frotar en seco con arena o metal rompe la protección.',
      },
      {
        type: 'situacion',
        question:
          'En una obra de teatro sobre Roma alguien quiere blanquearse la cara buscando "cerussa auténtica". ¿Por qué debes detenerlo?',
        options: [
          'Porque su olor a pepino resulta demasiado fuerte en escena',
          'Porque la cerussa solo funciona bajo luz solar intensa',
          'Porque contiene plomo venenoso y hoy existen maquillajes seguros',
          'Porque tarda dos horas en secarse sobre la piel grasa',
        ],
        correctIndex: 2,
        explanation:
          'La cerussa tradicional llevaba plomo tóxico capaz de dañar la piel y el sistema nervioso. Hoy se usan pigmentos seguros testados para teatro.',
      },
      {
        type: 'situacion',
        question:
          'Un día de mucho calor te pones rodajas de pepino en las mejillas y sientes alivio. ¿Significa que ya puedes saltarte el protector solar?',
        options: [
          'No, porque refresca la piel pero no bloquea los rayos UV',
          'Sí, porque el agua del pepino rebota toda la radiación solar',
          'Sí, siempre que después apliques unas gotas de aceite tibio',
          'Solo hace falta protector si la piel se nota muy pegajosa',
        ],
        correctIndex: 0,
        explanation:
          'El pepino enfría y calma la piel acalorada durante unos minutos, pero no tiene ningún filtro capaz de frenar el daño solar.',
      },
      {
        type: 'situacion',
        question:
          'Un compañero se ducha con esponjas muy ásperas y frota con fuerza diciendo que así limpia mejor. ¿Qué le pasará a su piel?',
        options: [
          'Se volverá más gruesa y resistente al frío de golpe',
          'Producirá menos sudor durante toda la semana',
          'Absorberá mejor la vitamina C sin necesidad de crema',
          'Se irritará, perderá hidratación y quedará más sensible',
        ],
        correctIndex: 3,
        explanation:
          'Igual que pasaba con el raspado excesivo del estrígil, frotar con demasiada fuerza daña el escudo natural de la piel y la deja roja y seca.',
      },
      {
        type: 'verdadero_falso',
        question:
          'El estrígil romano era siempre un instrumento peligroso que destruía la piel en cualquier situación.',
        options: [
          'Verdadero: su borde afilado cortaba la piel aunque hubiera aceite',
          'Falso: usado suave sobre piel aceitada limpiaba sin dañarla',
        ],
        correctIndex: 1,
        explanation:
          'El estrígil tenía borde romo y servía para retirar aceite y sudor sin herir la piel. Solo dañaba cuando se raspaba en seco o con fuerza exagerada.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Algunos escritores romanos ya sabían que la cerussa era peligrosa para la salud.',
        options: [
          'Verdadero: autores como Plinio mencionaron su toxicidad',
          'Falso: nadie en Roma sospechó jamás que tuviera riesgos',
        ],
        correctIndex: 0,
        explanation:
          'Textos romanos antiguos ya advertían que la cerussa era venenosa, pero la moda de tener la piel muy blanca hizo que se siguiera usando.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Los complejos termales como las Termas de Caracalla combinaban salas de vapor y baño con cuidados de higiene diarios.',
        options: [
          'Verdadero: las termas eran centros públicos de baño y cuidado',
          'Falso: en el Imperio romano estaban prohibidos los baños públicos',
        ],
        correctIndex: 0,
        explanation:
          'Las termas eran lugares muy populares para bañarse, hacer ejercicio, ungirse con aceite y cuidar la higiene corporal.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Qué se creía antiguamente sobre aplicar leche fría en la cara durante la noche?',
        options: [
          'Verdadero: se pensaba que sus proteínas entraban rápido hasta el fondo',
          'Falso: solo suaviza y refresca de forma superficial y pasajera',
        ],
        correctIndex: 1,
        explanation:
          'Los ingredientes de la leche no penetran tan hondo como para crear sustancias firmes nuevas, aunque sí aportan suavidad temporal en la superficie.',
      },
      {
        type: 'situacion',
        question:
          'Viste un vídeo viral que dice que frotes una cuchara de metal con fuerza sobre granos para limpiarlos como en Roma. ¿Qué haces primero y por qué?',
        options: [
          'Probar con una cuchara fría porque el metal desatasca los poros',
          'Evitarlo porque raspar en seco lesiona la piel y empeora los granos',
          'Añadir arena fina de río para que rasque más rápido las marcas',
          'Frotar dos veces al día para que la piel se acostumbre al raspado',
        ],
        correctIndex: 1,
        explanation:
          'El raspado en seco con metal desgasta la protección natural de la piel y agrava la inflamación de las espinillas.',
      },
      {
        type: 'comprension',
        question:
          'Hoy muchos vídeos recomiendan lavarse con aceites vegetales. ¿En qué se parece esto al caldarium de las termas romanas?',
        options: [
          'En que el aceite atrapa la suciedad grasa sin agredir la piel suave',
          'En que el aceite quema los microbios con calor extremo en segundos',
          'En que ambos métodos sustituyen al protector solar durante el día',
          'En que el aceite blanquea la cara de forma permanente en una hora',
        ],
        correctIndex: 0,
        explanation:
          'La limpieza oleosa disuelve impurezas y grasas acumuladas sin resecar, de forma semejante al aceite con estrígil suave de Roma.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué mezclar cerussa de plomo con baños calientes en las termas aumentaba el envenenamiento?',
        options: [
          'Porque el calor abría el paso y facilitaba que el plomo entrase al cuerpo',
          'Porque el vapor de agua convertía el plomo en un gas dorado y aromático',
          'Porque la miel de la mezcla hacía que el plomo se evaporase al instante',
          'Porque el agua fría congelaba el metal sobre la superficie de la piel',
        ],
        correctIndex: 0,
        explanation:
          'El calor y la piel húmeda o lastimada por la fricción facilitaban la absorción transcutánea del plomo tóxico.',
      },
      {
        type: 'situacion',
        question:
          'Un amigo quiere preparar cerussa romana con vinagre y láminas de plomo para un disfraz. ¿Cómo actúas?',
        options: [
          'Ayudar a mezclarla en un cuenco de barro para que sea más auténtica',
          'Advertirle del peligro de intoxicación y comprar maquillaje seguro',
          'Aconsejar añadir pepino machacado para quitar el veneno del metal',
          'Decirle que la pruebe primero en los párpados para ver si le pica',
        ],
        correctIndex: 1,
        explanation:
          'La cerussa contiene sales de plomo venenosas que nunca deben fabricarse ni aplicarse; el maquillaje moderno testado es la vía segura.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿El raspado enérgico con instrumentos metálicos que promueven algunos retos virales repite el error del estrígil usado con demasiada fuerza en Roma?',
        options: [
          'Verdadero: raspar con fuerza rompe la piel sana igual que en la antigüedad',
          'Falso: los instrumentos de metal modernos nunca pueden irritar el rostro',
        ],
        correctIndex: 0,
        explanation:
          'Frotar bordes metálicos duros sobre la piel sin lubricación suficiente arranca capas protectoras y causa enrojecimiento.',
      },
    ],
  },
  {
    id: 'renacimiento',
    name: 'Renacimiento',
    period: 'Siglo XVI',
    visualIdentity: 'Botica clásica de madera tallada, alambiques de cobre, libros y luz cálida de vela.',
    badgeId: 'superviviente_cerusa',
    badgeName: 'Superviviente del Cerusa',
    badgeIcon: '👑',
    description: 'En las cortes europeas del siglo XVI, el ideal de tez pálida impulsó el uso de pastas con plomo como la cerusa veneciana. Al mismo tiempo, teorías médicas temían que los baños calientes de inmersión abrieran los poros a miasmas, por lo que la higiene cotidiana se basó a menudo en paños de lino limpios y aguas destiladas.',
    environmentChallenge: 'Uso repetido de maquillaje con plomo en capas, desconfianza médica hacia los baños calientes públicos y fórmulas ácidas sin control de pH.',
    labTheme: 'renacimiento',
    mission: {
      id: 'mission_renacimiento',
      title: 'Botica entre venenos cortesanos e hidrolatos',
      objective: 'Evalúa los 4 preparados renacentistas para comprender por qué la destilación floral ayudaba mientras los metales pesados y ácidos sin control destruían la piel.',
      educationalNote: 'Simulación histórica educativa (sin valor diagnóstico): el carbonato/acetato de plomo veneciano causaba intoxicación grave.',
      rewardTitle: 'Códice de la Botica Veneciana',
      bonusPoints: 70,
    },
    treatments: [
      {
        id: 'ren_cerusa_veneciana',
        name: 'Albayalde veneciano en capas sobre el rostro',
        materialsUsed: ['Polvo blanco de plomo veneciano', 'Vinagre destilado', 'Clara de huevo o aceite'],
        historicalPreparation: 'Molían polvo blanco sobre piedra y lo extendían en varias capas gruesas por cara y cuello para tapar cualquier rojez o cicatriz.',
        attributedUse: 'Decían en las cortes: "Cubre cada mañana el rostro con albayalde blanco para ocultar las marcas y mostrar nobleza".',
        historicalContext: 'Las cortes europeas del siglo XVI usaban estas pastas blancas una capa sobre otra, tapando las heridas que la propia pintura iba creando.',
        isHarmful: true,
        deltaState: { irritation: 60, barrierHealth: -50, hyperpigmentation: 35 },
        dangerDetail: 'Comía y agrietaba la piel sana, y cuanta más pasta ponían encima para taparlo, más veneno entraba.',
        explanation: 'Reaplicar compuestos de plomo sobre piel lesionada multiplica la toxicidad cutánea y el riesgo de intoxicación.',
        maestroNote: 'Es peligrosa porque combina un metal venenoso, el plomo (sustancia tóxica que se acumula en huesos y órganos), con el error de tapar heridas poniendo más capas encima. En lugar de curar la piel irritada, impedía que respirara y empeoraba las llagas. Alternativa segura de hoy: deja descansar la piel irritada y usa crema calmante con pantenol (vitamina B5 que ayuda a reparar la piel) y protector solar.',
        liquidColor: '#991B1B',
      },
      {
        id: 'ren_vinagre_azufre',
        name: 'Loción de vinagre fuerte con polvo de azufre',
        materialsUsed: ['Vinagre fuerte de vino', 'Polvo amarillo de azufre'],
        historicalPreparation: 'Agitaban el polvo amarillo dentro de un frasco con vinagre fuerte y pasaban un paño mojado sobre pecas y granos.',
        attributedUse: 'Decían los boticarios: "Frota vinagre fuerte con azufre sobre las pecas y granos para secarlos y quemarlos de una vez".',
        historicalContext: 'Los recetarios de botica buscaban borrar pecas y espinillas a base de líquidos muy fuertes sin saber medir su fuerza.',
        isHarmful: true,
        deltaState: { irritation: 40, barrierHealth: -30, blemishes: -15 },
        dangerDetail: 'Quema e irrita la piel viva con ardor intenso y deja manchas oscuras al curar.',
        explanation: 'El vinagre sin diluir es muy ácido y el azufre no se disuelve en él; esa agresión rompe la protección natural de la piel.',
        maestroNote: 'Es peligrosa porque el vinagre fuerte sin diluir tiene una acidez muy alta (demasiado agresiva para la cara) y puede provocar una quemadura química superficial y manchas después. Además, el azufre sólido ni siquiera se disuelve en vinagre, así que solo irrita sin controlar la dosis. Alternativa segura de hoy: trata los granos suaves con un ingrediente medido que desatasca el poro sin quemar.',
        liquidColor: '#D97706',
      },
      {
        id: 'ren_clara_huevo',
        name: 'Barniz tensor de clara de huevo batida',
        materialsUsed: ['Clara de huevo fresca batida'],
        historicalPreparation: 'Batían clara de huevo hasta hacer espuma ligera y la pintaban con una brocha fina antes de ir a una fiesta.',
        attributedUse: 'Decían las damas: "Pinta la cara con clara batida y quédate quieta al secar para que la piel brille y se estire al instante".',
        historicalContext: 'Usaban este truco rápido antes de reuniones para notar la cara más lisa durante unas horas hasta lavarse.',
        isHarmful: false,
        deltaState: { oiliness: -15, hydration: -5 },
        explanation: 'Al evaporarse el agua, las proteínas de la clara se encogen ligeramente dando sensación pasajera de tersura.',
        maestroNote: 'Es segura si usas huevo limpio y te lavas bien después, aunque depende de si tienes alergia al huevo (reacción del cuerpo a sus proteínas). Al secarse forma una telita fina que estira la piel solo por fuera mientras dura puesta, pero en cuanto la aclaras todo vuelve a estar igual. No alimenta ni rejuvenece la piel por dentro.',
        liquidColor: '#FEF08A',
      },
      {
        id: 'ren_agua_rosas',
        name: 'Agua floral de rosas y saúco destilada',
        materialsUsed: ['Pétalos de rosa', 'Flores de saúco', 'Agua hervida al vapor en alambique de cobre'],
        historicalPreparation: 'Hervían pétalos y flores en un alambique para recoger gota a gota un agua olorosa con la que mojar paños de lino limpios.',
        attributedUse: 'Decían en las casas: "Refresca la cara con agua de rosas y un paño limpio de lino para asearte sin entrar en baños públicos".',
        historicalContext: 'En el Renacimiento no se abandonó el aseo: usaban paños limpios y aguas florales aromáticas para limpiarse todos los días.',
        isHarmful: false,
        deltaState: { hydration: 20, irritation: -15, barrierHealth: 10 },
        explanation: 'Aporta un frescor suave agradable, aunque hervir flores en alambique no la convierte en desinfectante ni evita que se estropee sin conservantes.',
        maestroNote: 'Es segura cuando está recién hecha y limpia, aunque depende de si lleva conservantes (sustancias seguras que evitan que se eche a perder el agua) y de si tu piel tolera los perfumes de flores. Refresca ligeramente la superficie, pero no desinfecta heridas ni hidrata tan bien como una crema moderna. Si la guardas muchos días sin envase cerrado y frío puede echarse a perder.',
        liquidColor: '#F472B6',
      },
    ],
    summary: {
      helped: 'La higiene con paños limpios y el uso cosmético refrescante de aguas florales destiladas (como agua de rosas o saúco) sin confundirlas con desinfectantes.',
      harmed: 'La cerusa veneciana provocó saturnismo y lesiones cutáneas, agravadas por las lociones ácidas sin control de pH.',
      scientificLesson: 'La higiene cotidiana se transformó (no desapareció), pero ocultar lesiones bajo capas repetidas de plomo multiplicaba el daño cutáneo y sistémico.',
    },
    quiz: [
      {
        type: 'comprension',
        question: '¿Por qué la cerusa veneciana hacía cada vez más daño en el siglo XVI?',
        options: [
          'Porque se reaplicaba en capas sobre piel ya dañada',
          'Porque llevaba demasiada vitamina C sin estabilizar',
          'Porque las leyes prohibían usar paños de lino limpios',
          'Porque el agua de rosas volvía sólido al maquillaje',
        ],
        correctIndex: 0,
        explanation:
          'Al tapar las heridas causadas por el plomo con más pasta de plomo, el veneno seguía entrando y empeoraba las lesiones de la piel.',
      },
      {
        type: 'comprension',
        question: '¿Qué creían las damas renacentistas que hacía el glaseado de clara de huevo en el rostro?',
        options: [
          'Fabricaba sustancias firmes dentro de la piel',
          'Tensaba la superficie un rato al secarse el agua',
          'Absorbía el plomo tóxico de la cerusa veneciana',
          'Borraba las pecas solares de forma definitiva',
        ],
        correctIndex: 1,
        explanation:
          'Cuando el agua de la clara se evapora, sus proteínas forman una película fina que estira un poco la piel de forma temporal, sin cambiarla por dentro.',
      },
      {
        type: 'comprension',
        question: '¿Qué ocurría al frotar la cara con vinagre fuerte sin controlar su acidez?',
        options: [
          'Reforzaba la protección natural al instante',
          'Hidrataba tanto como una crema moderna muy suave',
          'Causaba demasiada acidez e irritaba la capa protectora',
          'Transformaba el sebo en un agua floral muy aromática',
        ],
        correctIndex: 2,
        explanation:
          'El vinagre puro es mucho más ácido de lo que la piel soporta, por lo que provoca ardor, enrojecimiento y descamación.',
      },
      {
        type: 'comprension',
        question: '¿Para qué servía realmente el agua de rosas destilada en la botica?',
        options: [
          'Para esterilizar heridas profundas sin conservantes',
          'Para sustituir por completo a los protectores solares',
          'Para disolver metales pesados en un minuto',
          'Para refrescar y limpiar suavemente con un paño',
        ],
        correctIndex: 3,
        explanation:
          'Las aguas florales eran agradables y refrescantes para limpiar la piel con suavidad, aunque no eran desinfectantes ni estériles por sí solas.',
      },
      {
        type: 'situacion',
        question:
          'Un vídeo de curiosidades dice que en el Renacimiento nadie se lavaba nunca. Según las pruebas históricas, ¿qué respondes?',
        options: [
          'Que evitaban baños calientes, pero usaban paños y aguas florales',
          'Que todo el mundo se bañaba tres veces al día en agua muy helada',
          'Que solo se limpiaban usando capas gruesas de azufre en polvo fino',
          'Que es cierto y casi nadie tocaba el agua en toda Europa',
        ],
        correctIndex: 0,
        explanation:
          'Aunque muchos médicos temían los baños calientes públicos, la gente se aseaba a diario con paños de lino limpios y aguas aromáticas.',
      },
      {
        type: 'situacion',
        question:
          'Ves un tutorial en internet que recomienda ponerse vinagre de cocina en la cara para quitar granos y pecas. ¿Qué ocurrirá?',
        options: [
          'Las manchas desaparecerán en horas sin ninguna molestia',
          'Puede causar ardor, irritación y hasta quemaduras leves',
          'La piel producirá más grasa protectora al instante',
          'El vinagre cerrará los poros para siempre con seguridad',
        ],
        correctIndex: 1,
        explanation:
          'El ácido del vinagre sin diluir ni controlar la acidez quema e irrita la piel sana, y esa inflamación puede dejar manchas aún más oscuras.',
      },
      {
        type: 'situacion',
        question:
          'Alguien mezcla azufre en polvo dentro de agua con vinagre y nota que el polvo cae al fondo sin disolverse. ¿Por qué pasa?',
        options: [
          'Porque el vidrio del frasco absorbe el azufre sólido',
          'Porque el vinagre solo disuelve azufre bajo la luna llena',
          'Porque el azufre no se disuelve en agua y forma suspensión',
          'Porque le falta añadir clara de huevo para hervirlo',
        ],
        correctIndex: 2,
        explanation:
          'El azufre elemental no se disuelve ni en agua ni en vinagre, así que sus partículas quedan flotando y se van al fondo al dejar el frasco quieto.',
      },
      {
        type: 'situacion',
        question:
          'Te pones clara de huevo batida en la frente y al secarse notas la piel tirante. ¿Significa que tus arrugas desaparecieron para siempre?',
        options: [
          'Sí, porque la clara penetra hasta el músculo facial',
          'Sí, si repites la mascarilla tres mañanas seguidas',
          'Solo si se mezcla primero con polvo de tiza blanca',
          'No, al lavarte la cara el efecto tensor desaparece',
        ],
        correctIndex: 3,
        explanation:
          'La película seca de huevo solo estira por fuera mientras está puesta; en cuanto te lavas, la piel vuelve exactamente a su estado anterior.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Destilar agua de rosas en un alambique de cobre la convierte en un desinfectante potente y estéril.',
        options: [
          'Verdadero: el vapor mata bichitos para siempre sin conservantes',
          'Falso: sin conservantes ni envase estéril puede contaminarse',
        ],
        correctIndex: 1,
        explanation:
          'Aunque la destilación usa vapor, el agua floral no mata bacterias en la piel ni queda estéril indefinidamente si no lleva conservantes adecuados.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Está 100% demostrado por análisis directos que la reina Isabel I usaba cerusa con plomo en su rostro.',
        options: [
          'Verdadero: se conservan sus tarros originales con su firma',
          'Falso: los historiadores lo debaten y no hay prueba directa',
        ],
        correctIndex: 1,
        explanation:
          'El uso de cerusa en las cortes del siglo XVI sí está comprobado, pero atribuírselo personalmente a Isabel I se basa en relatos posteriores y retratos.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Medían los boticarios antiguos la acidez exacta de sus lociones de vinagre con azufre?',
        options: [
          'Verdadero: se hacían sin medir acidez y podían quemar la piel',
          'Falso: los boticarios medían la acidez exacta con instrumentos modernos',
        ],
        correctIndex: 0,
        explanation:
          'En el siglo XVI no existían las mediciones de acidez ni los estándares actuales, por lo que esas lociones ácidas irritaban con facilidad.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Cubrir la piel irritada con maquillaje tóxico como el albayalde empeoraba tanto la piel como la salud general.',
        options: [
          'Verdadero: el plomo seguía absorbiéndose y dañando el tejido',
          'Falso: la pasta seca creaba un escudo que curaba las heridas',
        ],
        correctIndex: 0,
        explanation:
          'Poner capas repetidas de plomo sobre la piel rota facilitaba su absorción y agravaba las lesiones y el envenenamiento.',
      },
      {
        type: 'situacion',
        question:
          'Viste un vídeo en redes donde usan vinagre puro de manzana y clara de huevo para tensar la piel. ¿Qué haces primero al ver esto?',
        options: [
          'Prepararlo de inmediato porque la clara y el vinagre son alimentos',
          'Dudar del vídeo porque el vinagre quema y la clara solo estira un rato',
          'Mezclarlo con sal gruesa para aumentar el efecto blanqueador diario',
          'Aplicarlo dos veces al día antes de exponer la cara al sol directo',
        ],
        correctIndex: 1,
        explanation:
          'El vinagre puro es demasiado ácido y lesiona la piel, mientras que la clara solo produce un efecto tensor temporal al evaporarse el agua.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué la tendencia actual de usar tónicos caseros de vinagre puro repite los problemas de las lociones del Renacimiento?',
        options: [
          'Porque el vinagre sin diluir es demasiado ácido e irrita la piel',
          'Porque el vinagre atrae sales de plomo que se absorben en el rostro',
          'Porque el vinagre elimina las vitaminas del agua potable de casa',
          'Porque el vinagre tiñe la cara de color morado durante varios meses',
        ],
        correctIndex: 0,
        explanation:
          'Tanto en los recetarios del siglo XVI como en los retos de internet, el vinagre puro agrede el manto protector por exceso de acidez.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué en el Renacimiento poner vinagre ácido sobre heridas causadas por el albayalde de plomo era doblemente dañino?',
        options: [
          'Porque el ácido quemaba la carne viva y ayudaba a que el veneno entrase',
          'Porque el vinagre transformaba el plomo en un azúcar dulce inofensivo',
          'Porque el olor alejaba las abejas que fabricaban la miel de botica',
          'Porque la mezcla congelaba la superficie facial al secarse con el aire',
        ],
        correctIndex: 0,
        explanation:
          'El vinagre despojaba la piel de sus defensas y facilitaba que las sales de plomo penetrasen con mayor facilidad en el organismo.',
      },
      {
        type: 'situacion',
        question:
          'Encuentras una receta antigua de agua de rosas en un libro y quieres usarla hoy como tónico refrescante. ¿Qué precaución debes tomar?',
        options: [
          'Hervirla diez veces seguidas para que nunca pueda descomponerse',
          'Guardarla en frío y desecharla si cambia de olor o lleva muchos días',
          'Añadirle polvo de azufre para volverla un desinfectante permanente',
          'Usarla en lugar de la crema protectora cuando vayas a la playa',
        ],
        correctIndex: 1,
        explanation:
          'Las aguas florales caseras sin conservantes se contaminan con rapidez con bacterias y hongos si no se refrigeran o se usan frescas.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Muchos remedios caseros actuales con clara de huevo prometen borrar arrugas igual que prometían las recetas renacentistas?',
        options: [
          'Verdadero: ambos aprovechan la tirantez pasajera para prometer milagros',
          'Falso: en el Renacimiento nadie usaba clara de huevo sobre la piel',
        ],
        correctIndex: 0,
        explanation:
          'La clara de huevo forma una película que estira ligeramente al secar, pero no elimina arrugas ni frena el envejecimiento real.',
      },
    ],
  },
  {
    id: 'siglo20',
    name: 'Siglo XX',
    period: 'Años 1920 - 1980',
    visualIdentity: 'Laboratorio histórico de botica industrial, vitrinas acristaladas y material de vidrio.',
    badgeId: 'revolucion_cientifica',
    badgeName: 'Pionero Científico',
    badgeIcon: '⚡',
    description: 'La ciencia química moderna entra en la cosmética. De la peligrosa moda del radio y el bronceado sin filtro, al aislamiento de los primeros retinoides y alfahidroxiácidos.',
    environmentChallenge: 'Polución industrial, auge del bronceado playero desprotegido y experimentación con nuevos sintéticos.',
    labTheme: 'moderno',
    mission: {
      id: 'mission_siglo20',
      title: 'Del mito radiactivo al nacimiento de los retinoides',
      objective: 'Contrasta las pseudociencias de entreguerras y el bronceado sin protección con las primeras formulaciones basadas en ensayo clínico.',
      educationalNote: 'Simulación histórica educativa (sin valor diagnóstico): la radiación ionizante y la exposición solar sin filtro provocan daño celular acumulativo.',
      rewardTitle: 'Archivo Clínico del Siglo XX',
      bonusPoints: 75,
    },
    treatments: [
      {
        id: 's20_crema_radio',
        name: 'Crema de lujo con energía de radio (1930s)',
        materialsUsed: ['Polvo de sales de radio', 'Polvo de torio', 'Crema grasa de tocador'],
        historicalPreparation: 'Las farmacias de los años 30 vendían tarros elegantes que mezclaban crema de belleza con materiales radiactivos recién descubiertos.',
        attributedUse: 'Decían los anuncios de 1930: "¡Despierta la luz de tu rostro con la maravillosa energía viva del radio!".',
        historicalContext: 'En los años 30 la gente estaba fascinada por el radio y compraba cremas radiactivas antes de descubrir lo mortales que eran y prohibirlas.',
        isHarmful: true,
        deltaState: { irritation: 70, barrierHealth: -60, hyperpigmentation: 40 },
        dangerDetail: 'Lanza rayos invisibles peligrosos que rompen las células y causan llagas graves y enfermedades.',
        explanation: 'La radiación ionizante daña el ADN celular y provoca lesiones severas; hoy está terminantemente prohibida en cosmética.',
        maestroNote: 'Es muy peligrosa porque el radio emite radiación ionizante (energía invisible tan fuerte que rompe el ADN, que son las instrucciones internas de nuestras células). En lugar de dar belleza, causaba quemaduras profundas y cáncer de piel hasta que la prohibieron. Alternativa segura de hoy: busca luminosidad con vitamina C cosmética (antioxidante seguro que protege la piel del ambiente).',
        liquidColor: '#84CC16',
      },
      {
        id: 's20_aceite_bronceador',
        name: 'Aceite de coco y yodo para tostarse al sol (1970s)',
        materialsUsed: ['Aceite de coco o aceite mineral', 'Unas gotas de tintura de yodo', 'Cero protección solar'],
        historicalPreparation: 'Mezclaban aceite con gotas de yodo en una botella transparente y se lo untaban en la playa para ponerse muy morenos en un día.',
        attributedUse: 'Decían en la playa en los años 70: "Échate aceite con yodo bajo el sol del mediodía para coger un moreno rápido y dorado".',
        historicalContext: 'Durante décadas estuvo de moda broncearse con aceites brillantes sin ninguna pantalla contra el sol, sumando quemaduras cada verano.',
        isHarmful: true,
        deltaState: { hyperpigmentation: 50, irritation: 40, barrierHealth: -30, hydration: -30 },
        dangerDetail: 'Deja pasar todo el sol directo, provoca quemaduras dolorosas, manchas y envejecimiento rápido.',
        explanation: 'Un aceite sin filtros UV no frena la radiación solar y acelera el daño solar acumulativo.',
        maestroNote: 'Es peligrosa porque el aceite y el yodo dejan pasar toda la radiación UV (rayos invisibles del sol que queman las células por dentro) y además atraen más calor en la superficie. Cada quemadura solar deja huella acumulada que con los años provoca manchas y cáncer de piel. Alternativa segura de hoy: usa fotoprotector SPF 50+ (crema con filtros solares probados) y reaplícalo cada dos horas.',
        liquidColor: '#B45309',
      },
      {
        id: 's20_cold_cream',
        name: 'Cold Cream clásica de cera y vaselina (1950s)',
        materialsUsed: ['Vaselina pura de botica', 'Cera de abejas', 'Agua limpia y bórax'],
        historicalPreparation: 'Batían en fábrica cera de abejas, vaselina y agua hasta lograr una crema blanca espesa que no se estropeaba en el tocador.',
        attributedUse: 'Decían en los años 50: "Úsala cada noche para quitar el maquillaje pesado y proteger la cara del frío del invierno".',
        historicalContext: 'Fue la crema estrella de millones de casas en el siglo XX para limpiar y evitar que el frío cortara las mejillas.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 25, oiliness: 20 },
        explanation: 'La vaselina purificada actúa como oclusivo seguro que reduce la pérdida de agua en climas fríos o secos.',
        maestroNote: 'Es segura para proteger pieles secas o agrietadas por el frío, aunque depende de si tienes piel muy grasa porque es bastante espesa. La vaselina purificada crea un sello oclusivo (una capa suave que impide que se escape el agua de la piel) y ayuda a retirar suciedad sin frotar. Hoy sigue usándose en cremas reparadoras cuando el aire está muy seco.',
        liquidColor: '#38BDF8',
      },
      {
        id: 's20_retinoides_inicial',
        name: 'Crema médica de vitamina A para los granos (1970s)',
        materialsUsed: ['Vitamina A concentrada recetada por el médico', 'Crema base suave estabilizada'],
        historicalPreparation: 'Los médicos empezaron a medir la dosis justa de vitamina A en laboratorio y probarla en pacientes reales antes de recetarla.',
        attributedUse: 'Decían los médicos en los años 70: "Aplica por la noche solo un guisante de esta crema recetada para destapar poros y frenar los granos".',
        historicalContext: 'Fue el paso de los remedios caseros a medicinas probadas en hospitales para tratar el acné rebelde bajo control médico.',
        isHarmful: false,
        deltaState: { blemishes: -40, hyperpigmentation: -25, irritation: 20, barrierHealth: -10 },
        explanation: 'Normaliza la renovación celular de los poros bajo supervisión médica; requiere adaptación gradual y protección solar diaria.',
        maestroNote: 'Es segura pero depende totalmente de usarla bajo guía médica y poco a poco, porque si te pasas irrita y pela la piel. Este ingrediente llamado retinoide (forma médica de vitamina A que ordena cómo se renuevan las células del poro) destapa puntos negros y mejora el acné real. Al usarla, tu piel nueva queda más delicada y necesita protector solar cada mañana.',
        liquidColor: '#8B5CF6',
      },
    ],
    summary: {
      helped: 'El desarrollo de moléculas con ensayo clínico como la tretinoína y emulsiones oclusivas refinadas.',
      harmed: 'La moda de cosméticos radiactivos y décadas de exposición solar con bronceadores sin filtros UV.',
      scientificLesson: 'La seguridad cosmética exige evidencia toxicológica y clínica; ni la radiación ionizante ni el bronceado desprotegido son saludables para la piel.',
    },
    quiz: [
      {
        type: 'comprension',
        question: '¿Por qué eran tan peligrosas las cremas con radio y torio de los años 30?',
        options: [
          'Emitían radiación que dañaba el ADN de las células',
          'Secaban la piel un poco sin ningún riesgo profundo',
          'Tapaban los poros con cera fría durante dos horas',
          'Teñían el pelo de amarillo al entrar en contacto',
        ],
        correctIndex: 0,
        explanation:
          'Los materiales radiactivos lanzan radiación invisible capaz de romper el ADN de las células y causar quemaduras graves y enfermedades serias.',
      },
      {
        type: 'comprension',
        question: '¿Por qué los aceites bronceadores de los años 70 aceleraban el daño solar?',
        options: [
          'Porque llevaban metales pesados tóxicos de color oscuro y denso',
          'Porque no tenían filtros solares y dejaban entrar los rayos UV',
          'Porque enfriaban la piel por debajo de su temperatura normal',
          'Porque eliminaban toda el agua del cuerpo en unos pocos minutos',
        ],
        correctIndex: 1,
        explanation:
          'Sin filtros UV, la radiación solar golpea directamente la piel, provocando quemaduras, manchas y envejecimiento rápido.',
      },
      {
        type: 'comprension',
        question: '¿Qué cambio importante trajo la tretinoína (ácido retinoico) en los años 70?',
        options: [
          'Demostró que el agua floral cura el acné grave',
          'Eliminó la necesidad de usar protector solar de día',
          'Inició los tratamientos probados en estudios médicos',
          'Confirmó que todas las cremas grasas son peligrosas',
        ],
        correctIndex: 2,
        explanation:
          'Con la tretinoína se comprobó en ensayos reales cómo una molécula ayuda a renovar la piel y tratar el acné bajo control médico.',
      },
      {
        type: 'comprension',
        question: '¿Cómo ayuda la clásica Cold Cream con petrolato purificado a la piel?',
        options: [
          'Aporta vitaminas ácidas que exfolian en profundidad',
          'Sustituye los filtros solares en la playa de verano',
          'Destruye las bacterias con radiación ultravioleta',
          'Forma una capa suave que frena la pérdida de agua',
        ],
        correctIndex: 3,
        explanation:
          'El petrolato bien refinado sella ligeramente la superficie de la piel para que no se escape la hidratación en climas fríos o secos.',
      },
      {
        type: 'situacion',
        question:
          'Un familiar dice que ponerse aceite de coco con yodo en la playa da un bronceado "sano y rápido". ¿Qué le explicas?',
        options: [
          'Que es buen truco si se toma el sol directo al mediodía de julio',
          'Que sin filtro solar solo aumenta quemaduras y daño celular',
          'Que el yodo fabrica una pantalla natural contra los rayos del sol',
          'Que el aceite de coco equivale a un protector solar SPF 50',
        ],
        correctIndex: 1,
        explanation:
          'Broncearse con aceite sin filtros deja a la piel desprotegida frente al sol. Cada quemadura suma daño en las células de la piel.',
      },
      {
        type: 'situacion',
        question:
          'En un mercadillo encuentras un frasco antiguo de crema que presume de llevar "energía del radio". ¿Es seguro probarla?',
        options: [
          'Sí, porque el radio da un brillo saludable muy natural',
          'Sí, si solo se aplica una vez a la semana de noche',
          'No, la radiactividad es muy peligrosa y está prohibida',
          'Solo si se lava después con jabón neutro y agua tibia',
        ],
        correctIndex: 2,
        explanation:
          'La cosmética radiactiva se prohibió cuando se descubrió el grave daño de la radiación en las células. Nunca debe tocar la piel.',
      },
      {
        type: 'situacion',
        question:
          'Un médico receta tretinoína para el acné y recomienda usar protector solar cada mañana. ¿Por qué insiste en el protector?',
        options: [
          'Porque al renovar la piel queda más sensible ante el sol',
          'Porque la tretinoína oscurece el vidrio del baño con luz',
          'Porque el sol convierte la crema en aceite mineral',
          'Porque sin protector el acné vuelve en diez minutos',
        ],
        correctIndex: 0,
        explanation:
          'Los retinoides aceleran la renovación de las capas externas de la piel, dejándola más vulnerable si recibe radiación solar sin protección.',
      },
      {
        type: 'situacion',
        question:
          'Alguien afirma que la vaselina o petrolato cosmético es tóxica porque viene del petróleo. ¿Qué dice la ciencia?',
        options: [
          'Que siempre quema la piel igual que el aceite caliente',
          'Que contiene radio invisible peligroso para el rostro',
          'Que disuelve las células sanas en pocas horas',
          'Que el petrolato muy purificado es seguro e hidrata bien',
        ],
        correctIndex: 3,
        explanation:
          'El petrolato de grado farmacéutico y cosmético pasa por procesos muy estrictos de limpieza y es uno de los mejores ingredientes para evitar la sequedad.',
      },
      {
        type: 'verdadero_falso',
        question:
          'En los años 30 se vendieron cremas con sustancias radiactivas como producto de lujo antes de prohibirlas.',
        options: [
          'Verdadero: la moda del radio llevó a vender esas cremas',
          'Falso: nunca existieron cosméticos con ingredientes radiactivos',
        ],
        correctIndex: 0,
        explanation:
          'Marcas como Tho-Radia aprovecharon la fama del radio en la década de 1930 antes de que las leyes prohibieran estos peligrosos productos.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Ponerse más aceites en la playa sustituye a la crema solar porque hace resbalar los rayos UV.',
        options: [
          'Verdadero: la capa brillante refleja toda la radiación del sol',
          'Falso: los aceites comunes no filtran la radiación ultravioleta',
        ],
        correctIndex: 1,
        explanation:
          'La radiación solar atraviesa sin problemas una capa de aceite común y sigue quemando la piel si no hay filtros UV testados.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Los retinoides como la tretinoína funcionan bien desde el primer día si te pones mucha cantidad junta.',
        options: [
          'Verdadero: cuanta más cantidad apliques, más rápido cura sin irritar',
          'Falso: usar demasiada cantidad irrita mucho y requiere adaptación gradual',
        ],
        correctIndex: 1,
        explanation:
          'Los retinoides son potentes y deben introducirse poco a poco y en pequeña cantidad; abusar de ellos enrojece y pela la piel.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Durante el siglo XX la dermatología empezó a probar sus ingredientes en estudios médicos antes de recomendarlos.',
        options: [
          'Verdadero: se pasó de recetas empíricas a pruebas clínicas',
          'Falso: todas las fórmulas del siglo XX eran secretos sin probar',
        ],
        correctIndex: 0,
        explanation:
          'A partir de la mitad del siglo XX, experimentos clínicos demostraron qué moléculas funcionaban de verdad y cuáles eran peligrosas.',
      },
      {
        type: 'situacion',
        question:
          'Encuentras un vídeo en redes que aconseja mezclar tintura de yodo con aceite para broncearse en el balcón. ¿Qué decides y por qué?',
        options: [
          'Probarlo unos minutos porque el yodo aporta nutrientes naturales',
          'Rechazarlo porque carece de filtros solares y causa quemaduras graves',
          'Añadirle alcohol para que el bronceado se fije más rápido en la piel',
          'Usarlo solo en días nublados para evitar cualquier tipo de molestia',
        ],
        correctIndex: 1,
        explanation:
          'Los aceites con yodo aceleran el calor y dejan la piel completamente desprotegida ante la radiación ultravioleta.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué la moda de TikTok de usar bronceadores caseros con aceite y refresco repite el error de los años 70?',
        options: [
          'Porque ambos dejan la piel sin protección frente a los rayos ultravioleta',
          'Porque los refrescos contienen radio que emite radiación ionizante',
          'Porque el gas disuelve las células sanas de la cara en pocas horas',
          'Porque el aceite se congela al exponerse a la luz solar directa',
        ],
        correctIndex: 0,
        explanation:
          'Cualquier aceite o bebida casera carece de filtros UV fotoestables y expone la piel a quemaduras y daño solar acumulativo.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué usar una crema con radio y exponerse al sol sin filtro en los años 30 multiplicaba el peligro celular?',
        options: [
          'Porque la radiación del radio y los rayos solares sumaban doble daño al ADN',
          'Porque el calor del sol apagaba la luminosidad brillante del producto',
          'Porque el radio impedía que la piel pudiera sudar durante varios días',
          'Porque la crema se convertía en una pasta de plomo venenoso en la cara',
        ],
        correctIndex: 0,
        explanation:
          'Tanto la radiación ionizante del radio como los rayos UV dañan el material genético de las células cutáneas.',
      },
      {
        type: 'situacion',
        question:
          'Un dermatólogo te receta tretinoína y te da instrucciones para empezar. ¿Qué combinación de pasos es la correcta?',
        options: [
          'Poner mucha crema cada noche y tomar el sol para acelerar los efectos',
          'Aplicar poca cantidad de noche, hidratar y usar protector solar de día',
          'Mezclarla con exfoliantes fuertes de café para limpiar los poros antes',
          'Usarla únicamente en la playa para proteger la piel del calor solar',
        ],
        correctIndex: 1,
        explanation:
          'La tretinoína exige dosis progresiva nocturna, soporte de hidratación y fotoprotección estricta durante el día.',
      },
      {
        type: 'verdadero_falso',
        question:
          '¿Los intentos actuales de ponerse moreno rápido con mezclas caseras repiten los errores de los años 70 antes de la fotoprotección moderna?',
        options: [
          'Verdadero: ambos descuidan los filtros y provocan quemaduras solares',
          'Falso: en los años setenta ya existían protectores solares obligatorios',
        ],
        correctIndex: 0,
        explanation:
          'Durante décadas el bronceado sin filtro provocó quemaduras masivas que hoy se intentan prevenir con protectores de amplio espectro.',
      },
    ],
  },
  {
    id: 'actualidad',
    name: 'Actualidad',
    period: 'Siglo XXI (Hoy)',
    visualIdentity: 'Laboratorio dermatológico moderno, microscopio óptico, acero y vidrio científico.',
    badgeId: 'dermatologo_futuro',
    badgeName: 'Dermatólogo del Futuro',
    badgeIcon: '🧬',
    description: 'La era de la cosmética y dermatología basadas en la evidencia, formulaciones biocompatibles, respeto al microbioma y fotoprotección diaria de amplio espectro.',
    environmentChallenge: 'Radiación solar UV y luz visible de alta energía, polución urbana (PM 2.5) y desinformación viral en redes.',
    labTheme: 'moderno',
    mission: {
      id: 'mission_actualidad',
      title: 'Evidencia científica frente a modas virales',
      objective: 'Compara los pilares del cuidado moderno (SPF 50+, ceramidas y niacinamida) contra los riesgos actuales de la sobre-exfoliación viral.',
      educationalNote: 'Simulación educativa: esta herramienta lúdica orienta sobre química cosmética básica y no constituye diagnóstico ni prescripción médica.',
      rewardTitle: 'Credencial de Evidencia Dermatológica',
      bonusPoints: 80,
    },
    treatments: [
      {
        id: 'act_protector_spf50',
        name: 'Protector solar SPF 50+ de amplio espectro (UVA/UVB)',
        materialsUsed: ['Filtros UV (moléculas que frenan rayos UVA que envejecen y UVB que queman)', 'Base crema resistente'],
        historicalPreparation: 'Fórmula probada en laboratorio para crear una película uniforme que frena los rayos del sol sin tapar los poros.',
        attributedUse: 'Consejo actual: "Aplica dos dedos de protector solar SPF 50+ (factor que multiplica tu defensa frente a quemaduras) cada mañana antes de salir".',
        historicalContext: 'Es la herramienta número uno recomendada por dermatólogos hoy para prevenir quemaduras, manchas y daño celular por el sol.',
        isHarmful: false,
        deltaState: { hyperpigmentation: -30, barrierHealth: 30, irritation: -15 },
        explanation: 'Los filtros solares bloquean la radiación UVA y UVB antes de que dañe las células y el colágeno (proteína que da firmeza a la piel).',
        maestroNote: 'Es totalmente segura y el paso diario más importante para cualquier edad. Los filtros de amplio espectro (protección contra rayos UVA que producen manchas y UVB que queman la superficie) actúan como un escudo invisible sobre la piel. Úsala todos los días del año y reaplícala cada dos horas si estás jugando al aire libre.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'act_ceramidas_lipidos',
        name: 'Crema reparadora con Ceramidas (lípidos de barrera)',
        materialsUsed: ['Ceramidas (grasas naturales que unen las células de la piel)', 'Colesterol y ácidos grasos (lípidos que evitan la sequedad)'],
        historicalPreparation: 'Crema diseñada en laboratorio copiando exactamente las grasas naturales que fabrican las células sanas de nuestra piel.',
        attributedUse: 'Consejo actual: "Usa una crema con ceramidas (lípidos que sellan la hidratación como el cemento entre ladrillos) cuando notes tirantez o rojez".',
        historicalContext: 'Estudios modernos demostraron que imitar las grasas naturales de la piel ayuda a recuperar rápido una barrera irritada.',
        isHarmful: false,
        deltaState: { barrierHealth: 45, hydration: 35, irritation: -25 },
        explanation: 'Las ceramidas y ácidos grasos se integran entre las células superficiales para frenar la pérdida de agua y calmar la sensibilidad.',
        maestroNote: 'Es segura para todo tipo de piel, especialmente cuando está seca, tirante o irritada. Las ceramidas (grasas buenas que rellenan los huecos entre células como el cemento entre ladrillos) reparan la barrera cutánea (el escudo exterior de la piel) y mantienen el agua dentro. Puedes usarla mañana y noche sin miedo a que pique.',
        liquidColor: '#10B981',
      },
      {
        id: 'act_niacinamida_ha',
        name: 'Sérum de Niacinamida al 5% y Ácido Hialurónico',
        materialsUsed: ['Niacinamida al 5% (vitamina B3 que calma y regula brillos)', 'Ácido Hialurónico (molécula que atrapa agua para hidratar)', 'Base de pH 5.5 (acidez equilibrada)'],
        historicalPreparation: 'Sérum ligero de agua preparado con acidez suave igual a la de la piel sana para que se absorba sin dejar grasa.',
        attributedUse: 'Consejo actual: "Aplica niacinamida (vitamina B3 calmante) con ácido hialurónico (captador de agua) sobre la cara húmeda para hidratar sin engrasar".',
        historicalContext: 'Es una de las parejas de ingredientes más estudiadas hoy para hidratar, suavizar rojeces y equilibrar pieles jóvenes o mixtas.',
        isHarmful: false,
        deltaState: { hydration: 40, blemishes: -25, oiliness: -20, barrierHealth: 20 },
        explanation: 'La niacinamida apoya la fabricación de grasas protectoras mientras el ácido hialurónico retiene agua en la superficie sin taponar poros.',
        maestroNote: 'Es segura y muy bien tolerada por casi todas las pieles. El ácido hialurónico (molécula que actúa como una esponja microscópica para retener agua) hidrata al instante y la niacinamida (vitamina B3 suave) calma el enrojecimiento y equilibra el sebo (la grasa natural del rostro). Recuerda poner siempre crema o protector encima después.',
        liquidColor: '#0EA5E9',
      },
      {
        id: 'act_sobreexfoliacion_viral',
        name: 'Cóctel viral de 3 exfoliantes ácidos diarios sin SPF',
        materialsUsed: ['Varios exfoliantes AHA/BHA (ácidos que despegan células muertas) juntos cada noche', 'Sin protector solar SPF (filtro de sol)'],
        historicalPreparation: 'Moda viral de redes sociales que consiste en ponerse tres líquidos exfoliantes potentes seguidos todas las noches sin descansar.',
        attributedUse: 'Tendencia viral actual: "¡Si los ácidos exfoliantes (líquidos que pelan la superficie) pican mucho es que funcionan más rápido!".',
        historicalContext: 'Hoy muchos jóvenes acuden al médico con la cara quemada e irritada por mezclar varios exfoliantes fuertes vistos en vídeos virales sin descansar ni usar protector.',
        isHarmful: true,
        deltaState: { irritation: 65, barrierHealth: -55, hyperpigmentation: 30 },
        dangerDetail: 'Destruye la capa protectora de la piel, causando ardor, rojez continua y manchas oscuras después.',
        explanation: 'Exfoliar más de lo que la piel puede reparar rompe la barrera cutánea (escudo natural) y multiplica el daño solar.',
        maestroNote: 'Es peligrosa porque juntar varios exfoliantes químicos (ácidos que disuelven células de la capa externa) cada noche arranca también las células sanas y destruye el manto ácido (la fina capa ácida que defiende la piel). El ardor fuerte es una señal de daño, nunca de eficacia. Alternativa segura de hoy: usa un solo exfoliante suave 1 o 2 noches por semana y ponte siempre protector solar SPF 50+ de día.',
        liquidColor: '#EF4444',
      },
    ],
    summary: {
      helped: 'La fotoprotección diaria de amplio espectro, las ceramidas biomiméticas y el respeto al pH fisiológico (~4,7–5,5).',
      harmed: 'La sobreexfoliación diaria impulsada por tendencias virales y el descuido de la barrera cutánea.',
      scientificLesson: 'Una piel sana no necesita estar "pulida" ni esterilizada: mantiene intacta su barrera lipídica, su pH ligeramente ácido y su defensa frente al sol.',
    },
    quiz: [
      {
        type: 'comprension',
        question: '¿Por qué es tan importante usar protector solar SPF 50+ todos los días?',
        options: [
          'Porque sella los poros e impide que salga grasa facial',
          'Porque frena los rayos UV que dañan células y colágeno',
          'Porque reemplaza la necesidad de beber agua cada día',
          'Porque borra las cicatrices antiguas en un solo uso',
        ],
        correctIndex: 1,
        explanation:
          'El protector solar reduce la cantidad de radiación UV que llega a la piel, ayudando a prevenir quemaduras, manchas y envejecimiento prematuro.',
      },
      {
        type: 'comprension',
        question: '¿Qué hacen las ceramidas dentro de la barrera natural de la piel?',
        options: [
          'Exfolian la superficie disolviendo las células nuevas',
          'Actúan como pigmento que da color dorado al rostro',
          'Unen las células como un cemento protector e hidratante',
          'Son bacterias buenas que fabrican filtros ultravioleta',
        ],
        correctIndex: 2,
        explanation:
          'Las ceramidas son lípidos esenciales que rellenan los espacios entre células de la superficie para retener el agua y frenar irritantes.',
      },
      {
        type: 'comprension',
        question: '¿Qué riesgo tiene usar varios ácidos exfoliantes fuertes todas las noches?',
        options: [
          'Romper la barrera protectora e irritar mucho la piel',
          'Volver la piel impermeable para toda la vida entera',
          'Acelerar la producción de colágeno sin molestia alguna',
          'Neutralizar por completo las vitaminas de los alimentos',
        ],
        correctIndex: 0,
        explanation:
          'Exfoliar más de lo que la piel puede reparar la deja enrojecida, seca y mucho más sensible al sol y a cualquier producto.',
      },
      {
        type: 'comprension',
        question: '¿Para qué sirve combinar Niacinamida al 5% con Ácido Hialurónico?',
        options: [
          'Para quemar granos profundos con acidez extrema',
          'Para reemplazar el lavado diario con agua y jabón',
          'Para teñir las manchas oscuras de color claro',
          'Para hidratar, calmar brillos y cuidar la barrera',
        ],
        correctIndex: 3,
        explanation:
          'El ácido hialurónico retiene agua en la superficie mientras la niacinamida refuerza la barrera natural y ayuda a equilibrar el exceso de grasa.',
      },
      {
        type: 'situacion',
        question:
          'Un reto viral dice que "si un exfoliante arde mucho es porque está funcionando bien". ¿Qué haces?',
        options: [
          'Me lo dejo media hora más para notar mejores resultados',
          'Lo aclaro con agua porque el ardor indica irritación real',
          'Le añado otro ácido diferente para potenciar la limpieza',
          'Salgo a tomar el sol enseguida para secar la rojez',
        ],
        correctIndex: 1,
        explanation:
          'El escozor fuerte avisa de que la barrera de la piel se está dañando, no de que esté funcionando mejor. Conviene retirarlo y usar productos suaves.',
      },
      {
        type: 'situacion',
        question:
          'Hoy está nublado y vas a pasar la tarde jugando al aire libre. ¿Debes ponerte protector solar igual?',
        options: [
          'No, porque las nubes bloquean el 100% de la radiación UV',
          'Solo hace falta si notas que el aire está muy caliente',
          'Sí, porque gran parte de los rayos UV atraviesan nubes',
          'Basta con ponerse un poco de agua floral en las mejillas',
        ],
        correctIndex: 2,
        explanation:
          'Aunque no notes calor ni veas el sol directo, los rayos ultravioleta cruzan las nubes con facilidad y siguen afectando la piel.',
      },
      {
        type: 'situacion',
        question:
          'Después de abusar de exfoliantes tienes la piel tirante, roja y te pica hasta la crema básica. ¿Qué te ayudará a recuperarla?',
        options: [
          'Suspender ácidos y usar limpiador suave con ceramidas',
          'Frotar la cara con un cepillo seco para quitar pieles',
          'Aplicar limón fresco para devolver el pH ácido rápido',
          'Usar tres sueros distintos de vitamina C cada mañana',
        ],
        correctIndex: 0,
        explanation:
          'Cuando la barrera está dañada necesita descanso de activos fuertes, hidratación calmante con ceramidas y protección solar diaria.',
      },
      {
        type: 'situacion',
        question:
          'Te compras cinco productos exfoliantes distintos para usarlos juntos desde la primera noche. ¿Qué aconseja la ciencia?',
        options: [
          'Mezclarlos todos en la palma para ahorrar tiempo',
          'Aplicarlos en capas seguidas sin esperar entre pasos',
          'Usarlos mañana y noche para limpiar más rápido',
          'Empezar de uno en uno y dejar descansar a la piel',
        ],
        correctIndex: 3,
        explanation:
          'Introducir demasiados activos a la vez irrita la piel y hace imposible saber qué ingrediente te sentó mal si aparece una reacción.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Una piel sana tiene una acidez natural suave (pH alrededor de 5) que la ayuda a defenderse de microbios.',
        options: [
          'Verdadero: ese manto ácido ligero protege la barrera',
          'Falso: la piel sana necesita jabones muy alcalinos a diario',
        ],
        correctIndex: 0,
        explanation:
          'El equilibrio ligeramente ácido de la piel mantiene ordenados sus lípidos y dificulta el crecimiento de bacterias dañinas.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Exfoliar la cara todos los días con ácidos fuertes vuelve la piel más sana y resistente.',
        options: [
          'Verdadero: cuanto más se pule la cara, más fuerte se vuelve',
          'Falso: abusar de los ácidos debilita y sensibiliza la barrera',
        ],
        correctIndex: 1,
        explanation:
          'La piel necesita tiempo para renovarse; exfoliarla a diario la deja delgada, irritada y propensa a manchas tras el sol.',
      },
      {
        type: 'verdadero_falso',
        question:
          'La dosis de protector solar importa mucho: aplicar solo una gotita no da la protección que marca el envase.',
        options: [
          'Verdadero: hace falta cubrir bien con la cantidad indicada',
          'Falso: una gota diminuta protege igual todo el rostro',
        ],
        correctIndex: 0,
        explanation:
          'El número de SPF se mide usando una capa uniforme y generosa; si pones muy poca cantidad, la protección real baja muchísimo.',
      },
      {
        type: 'verdadero_falso',
        question:
          'Las pieles con tendencia a granos o grasa también necesitan hidratación ligera y protector solar.',
        options: [
          'Falso: las pieles grasas deben secarse siempre al máximo',
          'Verdadero: hidratar sin exceso equilibra y protege la piel',
        ],
        correctIndex: 1,
        explanation:
          'Resecar demasiado la piel grasa empeora la irritación; una crema ligera sin aceites pesados mantiene la barrera sana.',
      },
      {
        type: 'situacion',
        question:
          'Un vídeo viral con millones de visitas propone mezclar retinol, ácido glicólico y salicílico la misma noche para "piel de cristal". ¿Qué haces primero?',
        options: [
          'Pruebo la mezcla en toda la cara para ver si el efecto es rápido',
          'Añado pasta dental a la mezcla para calmar posibles rojeces',
          'Dudo del truco: juntar tantos exfoliantes irrita y daña la piel',
          'Los uso solo de día bajo el sol para secar cualquier impureza',
        ],
        correctIndex: 2,
        explanation:
          'Combinar varios exfoliantes fuertes y retinol en una misma rutina rompe la barrera de la piel, provocando ardor, descamación y mucha irritación.',
      },
      {
        type: 'comprension',
        question:
          'Retos virales recomiendan frotar limón o tomate para aclarar manchas. ¿Con qué creencia antigua conecta y por qué es un error hoy?',
        options: [
          'Con el plomo de Roma: ambos dejan la piel blanca sin riesgo alguno',
          'Con la corteza del siglo XX: ambos calman la hinchazón al instante',
          'Con el vinagre del Renacimiento: creían que pelar la piel blanqueaba',
          'Con el barro del Nilo: ambos aportaban minerales estables y alivio',
        ],
        correctIndex: 2,
        explanation:
          'Desde el Renacimiento se usaban vinagres creyendo que "pelar" la cara la aclaraba. Los cítricos crudos no controlan su acidez y causan manchas oscuras y quemaduras bajo el sol.',
      },
      {
        type: 'situacion',
        question:
          'Ves un consejo de aplicar ácido salicílico y peróxido de benzoilo juntos en el mismo punto para "borrar un grano en dos horas". ¿Qué ocurre si lo sigues?',
        options: [
          'El grano desaparece al instante sin dejar rastro de enrojecimiento',
          'Ambos activos se anulan y se convierten en agua sin ningún efecto',
          'Provocas resequedad extrema, ardor y descamación por sobrecarga',
          'La piel se vuelve inmune a cualquier tratamiento futuro de granos',
        ],
        correctIndex: 2,
        explanation:
          'Tanto el ácido salicílico como el peróxido de benzoilo son muy secantes y renovadores. Aplicarlos juntos en la misma zona multiplica la irritación, rojez y pelado.',
      },
      {
        type: 'situacion',
        question:
          'Tras seguir un reto de exfoliación agresiva con bicarbonato casero, tu piel arde y cualquier crema escuece. ¿Cuál es el plan de recuperación correcto?',
        options: [
          'Poner jugo de naranja para acidificar la piel y luego un exfoliante',
          'Lavar suave, hidratar con ceramidas y proteger del sol sin activos',
          'Frotar con una esponja vegetal para retirar las pieles desprendidas',
          'Aplicar alcohol puro para impedir que entren bacterias por grietas',
        ],
        correctIndex: 1,
        explanation:
          'Con la barrera dañada se deben suspender todos los exfoliantes. Lo único que ayuda es higiene suave, ceramidas para restaurar los lípidos y protección solar.',
      },
      {
        type: 'comprension',
        question:
          '¿Por qué un ingrediente en un cosmético de laboratorio actúa de forma muy distinta al mismo alimento crudo de la cocina (como arroz o limón)?',
        options: [
          'El laboratorio ajusta dosis, pH seguro y pureza sin microbios',
          'En la cocina los alimentos tienen conservantes que irritan el cutis',
          'En el laboratorio quitan vitaminas para evitar alimentar microbios',
          'En la cocina la comida pierde su efecto al tocar el aire ambiental',
        ],
        correctIndex: 0,
        explanation:
          'Los cosméticos probados regulan la concentración y el pH para no quemar, y garantizan que no haya bacterias u hongos que sí proliferan en comida cruda.',
      },
    ],
  },
];

// ----------------- DETECTOR DE TENDENCIAS (DESINFORMACIÓN VIRAL Y MITOS) -----------------
export interface MythAlternativeOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface RedFlagSignal {
  id: string;
  number: number;
  title: string;
  summary: string;
  example: string;
}

export interface RedFlagsLesson {
  title: string;
  subtitle: string;
  intro: string;
  signals: RedFlagSignal[];
  closingTip: string;
  medicalAdvice?: string;
}

export const RED_FLAGS_LESSON: RedFlagsLesson = {
  title: 'Cómo reconocer un consejo falso',
  subtitle: '4 señales rápidas para detectar desinformación sobre la piel antes de probarla',
  intro:
    'Muchos retos virales parecen trucos mágicos, pero casi siempre repiten las mismas cuatro pistas de alerta. Si ves una o varias en un vídeo, detente y compruébalo antes de aplicarlo en tu cara:',
  signals: [
    {
      id: 'flag_one_day',
      number: 1,
      title: 'Promete resultados en un día',
      summary:
        'La piel se renueva poco a poco a lo largo de semanas. Ningún ingrediente seguro borra granos, manchas ni arrugas en 24 horas.',
      example: '«Cero manchas mañana por la mañana con un truco de dos minutos.»',
    },
    {
      id: 'flag_kitchen',
      number: 2,
      title: 'Usa ingredientes de cocina como "milagro"',
      summary:
        'Que un alimento se pueda comer no significa que sea seguro para tu cara: el limón, el ajo o el vinagre pueden irritar o quemar la piel sin control de pH.',
      example: '«Solo necesitas limón, bicarbonato o pasta dental de tu casa.»',
    },
    {
      id: 'flag_no_sources',
      number: 3,
      title: 'No cita fuentes',
      summary:
        'Habla de "estudios secretos" o dice "me funcionó a mí", pero no nombra investigaciones reales, dermatólogos colegiados ni evidencia médica verificable.',
      example: '«Los médicos no quieren que sepas esto, créeme y hazlo hoy.»',
    },
    {
      id: 'flag_sells',
      number: 4,
      title: 'Vende algo',
      summary:
        'Al final del vídeo intenta empujarte con prisa a comprar un frasco "milagroso", un enlace afiliado o una mezcla casera con descuento urgente.',
      example: '«Corre al enlace de mi perfil antes de que se agote esta fórmula.»',
    },
  ],
  closingTip:
    'Regla del Maestro Alquimio: dudar de una promesa mágica no te quita puntos; te protege la piel y te convierte en investigador científico.',
  medicalAdvice:
    'Ante cualquier duda sobre tu piel, habla con un adulto y consulta a un dermatólogo.',
};

export interface ModernMyth {
  id: string;
  title: string;
  ingredient: string;
  creatorHandle: string;
  creatorName: string;
  viralTitle: string;
  likesCount: string;
  viewsCount: string;
  videoTag: string;
  claim: string;
  isReal: boolean;
  deltaState: Partial<SkinState>;
  reactionDescription: string;
  scientificExplanation: string;
  historicalOrigin: {
    era: string;
    summary: string;
  };
  investigationSteps: string[];
  curiousFact: string;
  safeReplacement: {
    ingredient: string;
    why: string;
    step: string;
    recoveryDelta: Partial<SkinState>;
  };
  safeReplacementOptions: MythAlternativeOption[];
  sources?: { name: string; url: string }[];
}

export const MODERN_MYTHS: ModernMyth[] = [
  {
    id: 'mito_limon',
    title: 'Jugo de limón directo para "aclarar manchas y secar granos"',
    ingredient: 'Jugo de limón natural',
    creatorHandle: '@brillo.express99',
    creatorName: 'Sol Rápido Tips',
    viralTitle: '¡LIMÓN PURO = CERO MANCHAS EN 24 HORAS!',
    likesCount: '418K me gusta',
    viewsCount: '2.6M vistas',
    videoTag: '#Reto24Horas',
    claim: 'Afirma que frotar jugo de limón directo aclara pecas al instante y seca cualquier grano de la noche a la mañana.',
    isReal: false,
    deltaState: { irritation: 60, barrierHealth: -40, hyperpigmentation: 45, hydration: -30 },
    reactionDescription: 'Irritación ácida inmediata, enrojecimiento y alto riesgo de quemadura con manchas oscuras al recibir luz solar.',
    scientificExplanation: 'El limón tiene un pH cercano a 2.0 (unas 1000 veces más ácido que el pH natural de la piel ~5.0) y contiene furocumarinas (psoralenos). Con la luz UV, estas sustancias provocan fitofotodermatitis: dañan las células superficiales y dejan inflamación y manchas oscuras persistentes.',
    historicalOrigin: {
      era: 'Renacimiento',
      summary: 'Esto ya lo hacían en el Renacimiento: en los tocadores europeos usaban zumos agrios y ácidos sin rebajar para "blanquear" pecas, provocando quemaduras y manchas peores bajo el sol.',
    },
    investigationSteps: [
      'Pista 1 · Química real: medimos el zumo recién exprimido y marca pH 2.0, un ácido demasiado fuerte que irrita el manto protector del rostro.',
      'Pista 2 · Trampa solar: el limón contiene moléculas llamadas furocumarinas (sustancias que reaccionan con los rayos UV del sol) y pueden causar quemaduras con manchas marrones.',
      'Pista 3 · Veredicto y origen: prometer "cero manchas en 24 horas" con fruta de cocina es falso. Para unificar el tono hacen falta fórmulas estables a pH seguro y protector solar.',
    ],
    curiousFact: 'La llamada "dermatitis del margarita" aparece en medicina cuando alguien se mancha las manos o la cara con zumo de lima o limón al sol.',
    safeReplacement: {
      ingredient: 'Vitamina C estabilizada o Ácido Azelaico al 10%',
      why: 'Formulados a un pH seguro y sin sustancias fotosensibilizantes, ayudan a igualar el tono sin quemar la piel.',
      step: 'Sérum en la mañana antes de la crema hidratante y el protector solar SPF 50+.',
      recoveryDelta: { irritation: -24, barrierHealth: 18, hyperpigmentation: -16, hydration: 14 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_limon_ok',
        label: 'Vitamina C estabilizada o Ácido Azelaico + SPF 50+',
        isCorrect: true,
        feedback: '¡Exacto! Actúan a un pH pensado para el rostro, sin moléculas que quemen al sol, y cuidan el tono de forma progresiva.',
      },
      {
        id: 'opt_limon_bad1',
        label: 'Mezclar el limón con bicarbonato antes de salir al sol',
        isCorrect: false,
        feedback: 'Eso sigue irritando la barrera y no elimina las sustancias del limón que reaccionan con los rayos UV.',
      },
      {
        id: 'opt_limon_bad2',
        label: 'Frotar cáscara de naranja en las mejillas cada mediodía',
        isCorrect: false,
        feedback: 'Los aceites y jugos de cítricos crudos también irritan y pueden manchar la piel con el sol.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_tomate',
    title: 'Tomate en la cara para "cerrar los poros"',
    ingredient: 'Pulpa de tomate crudo',
    creatorHandle: '@cero.poros.hoy',
    creatorName: 'Luz de Filtro',
    viralTitle: 'FRÓTATE TOMATE Y CIERRA TODOS TUS POROS HOY ✨',
    likesCount: '295K me gusta',
    viewsCount: '1.8M vistas',
    videoTag: '#PielDeFiltro',
    claim: 'Asegura que frotar medio tomate fresco encoge los poros para siempre y elimina toda la grasa al instante.',
    isReal: false,
    deltaState: { irritation: 45, barrierHealth: -25, blemishes: 15 },
    reactionDescription: 'Escozor, enrojecimiento reactivo y sequedad irritativa en pieles sensibles sin cambiar el tamaño real del poro.',
    scientificExplanation: 'Los poros no son compuertas con músculos que se "abran o cierren". El tomate crudo aporta ácidos orgánicos (cítrico y málico) sin pH regulado ni conservantes, que pueden irritar la piel sensible sin limpiar el interior del poro.',
    historicalOrigin: {
      era: 'Siglo XX temprano',
      summary: 'Esto ya lo hacían a inicios del siglo XX: algunas revistas caseras recomendaban frotar rodajas de tomate y frutas ácidas como supuesto "tónico reductor de poros" antes de existir la cosmética regulada.',
    },
    investigationSteps: [
      'Pista 1 · Anatomía del poro: los poros no tienen músculos para abrirse o cerrarse con comida fría; solo parecen más grandes cuando acumulan grasa y células.',
      'Pista 2 · Lo que pasa al frotarlo: el tomate maduro lleva ácidos sin control que pueden hacer picar la cara, aunque su acidez no limpia dentro del poro.',
      'Pista 3 · Veredicto: no encoge poros; la sensación tirante tras enjuagarse viene de irritación y sequedad superficial.',
    ],
    curiousFact: 'El aspecto de los poros mejora cuando están limpios de grasa oxidada y la piel está bien hidratada, no por frotar verduras.',
    safeReplacement: {
      ingredient: 'Niacinamida (Vitamina B3) al 5%',
      why: 'Ayuda a equilibrar el exceso de brillo y reforzar la barrera cutánea, haciendo que la textura se vea más uniforme.',
      step: 'Sérum ligero en rutina de mañana o noche.',
      recoveryDelta: { irritation: -20, barrierHealth: 14, blemishes: -8, oiliness: -10 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_tomate_bad1',
        label: 'Aplicar hielo con zumo de tomate tres veces al día',
        isCorrect: false,
        feedback: 'El frío extremo y el jugo ácido directo irritan la cara y solo encogen la zona unos minutos.',
      },
      {
        id: 'opt_tomate_ok',
        label: 'Niacinamida al 5% con limpieza facial suave',
        isCorrect: true,
        feedback: '¡Correcto! La niacinamida ayuda a regular el sebo y fortalecer la barrera sin irritar con comida cruda.',
      },
      {
        id: 'opt_tomate_bad2',
        label: 'Dejar puré de tomate toda la noche sin lavar',
        isCorrect: false,
        feedback: 'Dejar comida húmeda horas en el rostro irrita la epidermis y puede ensuciar la almohada con microbios.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_pasta_dental',
    title: 'Pasta de dientes sobre el grano para "secarlo mientras duermes"',
    ingredient: 'Pasta dental convencional',
    creatorHandle: '@trucos.noche.vip',
    creatorName: 'Menta Exprés',
    viralTitle: 'PONTE PASTA DENTAL Y DESPIERTA SIN GRANOS 😱',
    likesCount: '530K me gusta',
    viewsCount: '3.4M vistas',
    videoTag: '#AcneEnUnaNoche',
    claim: 'El clásico truco viral que promete desaparecer un grano inflamado en una sola noche usando pasta de dientes.',
    isReal: false,
    deltaState: { irritation: 55, barrierHealth: -35, hyperpigmentation: 35 },
    reactionDescription: 'Irritación intensa alrededor del grano, descamación y riesgo de dejar una mancha oscura durante semanas.',
    scientificExplanation: 'La pasta dental está diseñada para el esmalte duro de los dientes e incluye abrasivos, mentol, aromas y detergentes espumosos (SLS). Sobre la piel inflamada produce quemadura química leve e hiperpigmentación post-inflamatoria (mancha tras inflamación).',
    historicalOrigin: {
      era: 'Siglo XX',
      summary: 'Esto ya lo hacían en el siglo XX: desde que se popularizó la pasta mentolada en los años 50, se empezó a usar como "remedio de emergencia" casero al confundir el frescor del mentol con curación.',
    },
    investigationSteps: [
      'Pista 1 · Etiqueta del producto: una pasta de dientes lleva sílice abrasiva, espuma fuerte y menta pensadas para dientes duros, jamás para piel del rostro.',
      'Pista 2 · Ilusión del secado: la costra dura que ves por la mañana no es el grano curado, sino la piel sana de alrededor deshidratada y quemada.',
      'Pista 3 · Consecuencia real: al inflamar más la zona, es muy fácil que el grano deje una marca oscura que tarda meses en borrarse.',
    ],
    curiousFact: 'El frescor del mentol engaña a los nervios de la piel haciéndote creer que calma, mientras los detergentes dañan la barrera.',
    safeReplacement: {
      ingredient: 'Parches hidrocoloides o Peróxido de Benzoilo al 2.5%',
      why: 'El parche protege el grano del roce y absorbe líquido; el peróxido en dosis bajas actúa sobre bacterias sin quemar alrededor.',
      step: 'Tratamiento puntual nocturno solo sobre la lesión limpia.',
      recoveryDelta: { irritation: -22, barrierHealth: 16, hyperpigmentation: -12, blemishes: -12 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_pasta_ok',
        label: 'Parche hidrocoloide o Peróxido de Benzoilo al 2.5%',
        isCorrect: true,
        feedback: '¡Muy bien! Protege el grano de las manos y trata la imperfección con ingredientes hechos para la piel.',
      },
      {
        id: 'opt_pasta_bad1',
        label: 'Pasta dental blanqueadora porque es más fuerte',
        isCorrect: false,
        feedback: 'Las pastas blanqueadoras traen aún más abrasivos y peróxidos fuertes que irritan y pelan la cara.',
      },
      {
        id: 'opt_pasta_bad2',
        label: 'Aplastar el grano con las uñas y taparlo con alcohol',
        isCorrect: false,
        feedback: 'Apretarlo empuja la inflamación hacia dentro y el alcohol puro reseca y aumenta el riesgo de cicatriz.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_bicarbonato',
    title: 'Bicarbonato de sodio como exfoliante "purificante"',
    ingredient: 'Polvo de bicarbonato de sodio',
    creatorHandle: '@piel.de.cristal24',
    creatorName: 'Polvo Mágico',
    viralTitle: 'EXFOLIANTE DE BICARBONATO: NARIZ LIMPIA EN 30 SEG',
    likesCount: '362K me gusta',
    viewsCount: '2.2M vistas',
    videoTag: '#AdiosPuntosNegros',
    claim: 'Promueve frotar bicarbonato con agua para desincrustar impurezas y puntos negros de raíz al instante.',
    isReal: false,
    deltaState: { irritation: 50, barrierHealth: -50, hydration: -35, blemishes: 20 },
    reactionDescription: 'Pérdida rápida de la acidez natural, tirantez, escozor y descamación seca.',
    scientificExplanation: 'El bicarbonato mezclado con agua tiene un pH muy alcalino (alrededor de 8.5–9.0). El estrato córneo necesita un pH ligeramente ácido (~4.7–5.5) para que funcionen las enzimas que fabrican los lípidos protectores; alcalinizar y frotar granos duros rompe la barrera.',
    historicalOrigin: {
      era: 'Antiguo Egipto y Roma',
      summary: 'Esto ya lo hacían en el Antiguo Egipto y Roma: usaban natrón y cenizas muy alcalinas con arena fina para limpiar, pero al raspar tanto resecaban e irritaban la piel.',
    },
    investigationSteps: [
      'Pista 1 · Escala de pH: la piel sana es suavemente ácida (pH 5), mientras el bicarbonato sube a pH 9 y rompe su equilibrio protector.',
      'Pista 2 · Fricción mineral: los granitos duros del polvo tienen bordes irregulares que rayan la superficie al frotarlos en la nariz.',
      'Pista 3 · Efecto rebote: tras dejar la piel reseca e indefensa, suelen aparecer más rojeces y brotes.',
    ],
    curiousFact: 'Cuando el pH sube demasiado, las enzimas que producen las ceramidas protectoras de la piel dejan de trabajar bien.',
    safeReplacement: {
      ingredient: 'Ácido Salicílico (BHA) al 1% - 2%',
      why: 'Se disuelve en la grasa del poro y ayuda a desobstruirlo sin raspar ni alterar el pH saludable.',
      step: 'Exfoliante líquido suave 2 o 3 noches por semana.',
      recoveryDelta: { irritation: -20, barrierHealth: 22, hydration: 14, blemishes: -10 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_bicarb_bad1',
        label: 'Frotar sal de cocina gruesa con jabón de lavar platos',
        isCorrect: false,
        feedback: 'El jabón de cocina y la sal gruesa arrasan los lípidos naturales y lastiman la piel todavía más.',
      },
      {
        id: 'opt_bicarb_bad2',
        label: 'Mezclar bicarbonato con limón para "neutralizar"',
        isCorrect: false,
        feedback: 'Una mezcla casera burbujeante sigue teniendo sales irritantes y compuestos cítricos inestables.',
      },
      {
        id: 'opt_bicarb_ok',
        label: 'Ácido Salicílico (BHA) al 1% - 2% bien formulado',
        isCorrect: true,
        feedback: '¡Acertaste! El BHA entra suavemente en el poro graso a pH biocompatible y evita raspar la piel.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'National Health Service (NHS)', url: 'https://www.nhs.uk' },
    ],
  },
  {
    id: 'mito_arroz_casero',
    title: 'Crema casera de arroz hervido como "máscara de porcelana"',
    ingredient: 'Puré de arroz hervido casero',
    creatorHandle: '@arroz.milenario',
    creatorName: 'Recetas Suaves',
    viralTitle: '¿MÁSCARA DE ARROZ BORRA ARRUGAS EN 3 DÍAS? 🤔',
    likesCount: '485K me gusta',
    viewsCount: '3.0M vistas',
    videoTag: '#PielPorcelana',
    claim: 'Se viralizó asegurando que hervir arroz de cocina y untarlo en la cara borra arrugas y cambia la piel en 3 días.',
    isReal: false,
    deltaState: { hydration: 4, blemishes: 4 },
    reactionDescription: 'No hace daño grave si está recién hecho y limpio, pero tampoco borra arrugas ni cumple el milagro: solo deja suavidad pasajera en la superficie.',
    scientificExplanation: 'Una mascarilla casera de arroz recién preparada y usada una vez no suele quemar ni dañar la piel, pero sus promesas virales son exageradas. Las moléculas grandes de almidón no penetran la piel ni eliminan arrugas; el único riesgo real ocurre si la mezcla húmeda sin conservantes se guarda varios días fuera o dentro de un frasco y cría microbios.',
    historicalOrigin: {
      era: 'Antiguo Egipto y Asia antigua',
      summary: 'Esto ya lo hacían en la antigüedad con harinas y aguas de cereales: se usaban para suavizar temporalmente y matizar brillos, pero hoy las redes lo venden como "borrador mágico de arrugas".',
    },
    investigationSteps: [
      'Pista 1 · Verdad honesta: si usas arroz limpio recién cocido una sola vez, no hace un daño grave como el limón o el ajo, así que tampoco hay que exagerar el peligro.',
      'Pista 2 · Por qué no cumple lo que promete: las moléculas del almidón son demasiado grandes para entrar en la piel y borrar arrugas; el "efecto porcelana" desaparece al lavarte.',
      'Pista 3 · El único riesgo real: como la comida cocida no lleva conservantes, guardarla en un tarro varios días llena la mezcla de bacterias y hongos.',
    ],
    curiousFact: 'Los cosméticos serios con arroz no usan puré de cocina: filtran extractos purificados y añaden conservantes seguros para que duren meses sin estropearse.',
    safeReplacement: {
      ingredient: 'Extracto fermentado de arroz purificado o Ácido Fítico suave',
      why: 'Fórmulas estables e higiénicas que aportan humectación ligera y antioxidantes sin riesgo de echarse a perder.',
      step: 'Esencia o sérum hidratante tras la limpieza diaria.',
      recoveryDelta: { blemishes: -4, hydration: 14, barrierHealth: 8 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_arroz_bad1',
        label: 'Guardar el puré de arroz dos semanas en el baño sin frío',
        isCorrect: false,
        feedback: 'La comida húmeda sin conservantes se contamina rápido con bacterias y hongos si se guarda días.',
      },
      {
        id: 'opt_arroz_ok',
        label: 'Esencia cosmética purificada con extracto de arroz o hidratante',
        isCorrect: true,
        feedback: '¡Exacto! Aprovecha los compuestos beneficiosos de forma filtrada, estable, segura e higiénica.',
      },
      {
        id: 'opt_arroz_bad2',
        label: 'Añadir jugo de limón al arroz para "potenciar las arrugas"',
        isCorrect: false,
        feedback: 'Eso convertiría una pasta casi inofensiva en una mezcla ácida irritante y peligrosa al sol.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Academia Española de Dermatología y Venereología (AEDV)', url: 'https://aedv.es' },
    ],
  },
  {
    id: 'mito_azucar_friccion',
    title: 'Exfoliante casero de azúcar y café para el rostro',
    ingredient: 'Granos de azúcar morena y café molido',
    creatorHandle: '@azucar.glow.tips',
    creatorName: 'Café y Miel',
    viralTitle: 'EXFOLIANTE CASERO DE CAFÉ = PIEL DE TERCIOPELO',
    likesCount: '334K me gusta',
    viewsCount: '2.0M vistas',
    videoTag: '#PielNueva',
    claim: 'Promete dejar el rostro suave como terciopelo quitando toda la piel muerta a pura fuerza con cristales de cocina.',
    isReal: false,
    deltaState: { irritation: 40, barrierHealth: -35, hyperpigmentation: 20 },
    reactionDescription: 'Micro-rasguños en la capa protectora externa, enrojecimiento por roce y mayor sequedad horas después.',
    scientificExplanation: 'Vistos al microscopio, los cristales de azúcar y el café molido tienen puntas duras y afiladas que arañan de manera desigual el estrato córneo del rostro, aumentando la pérdida de agua y sensibilizando la piel.',
    historicalOrigin: {
      era: 'Roma Antigua',
      summary: 'Esto ya lo hacían en la Roma Antigua: en las termas usaban arenas, piedra pómez y sales ásperas en el cuerpo, pero frotar partículas angulosas en la cara fina irrita la barrera.',
    },
    investigationSteps: [
      'Pista 1 · Vista de lupa: aunque parezcan dulces y naturales, los granos de azúcar y café tienen bordes duros con forma de sierra.',
      'Pista 2 · Diferencia cuerpo vs. cara: la piel de los talones es mucho más gruesa que la de las mejillas; lo que raspa fuerte en la cara hace microheridas.',
      'Pista 3 · Resultado real: tras el roce intenso se pierde hidratación y aparece rojez, justo lo contrario de una piel calmada.',
    ],
    curiousFact: 'En cosmética facial se prefieren ácidos suaves medidos (como el láctico o PHA) que sueltan células muertas sin raspar.',
    safeReplacement: {
      ingredient: 'Ácido Láctico al 5% o Gluconolactona (PHA)',
      why: 'Renuevan la superficie de forma pareja y retienen humedad sin necesidad de frotar con granos duros.',
      step: 'Tratamiento exfoliante suave 1 o 2 noches por semana.',
      recoveryDelta: { irritation: -18, barrierHealth: 16, hyperpigmentation: -8, hydration: 10 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_azucar_ok',
        label: 'Ácido Láctico al 5% o Gluconolactona (PHA)',
        isCorrect: true,
        feedback: '¡Correcto! Renuevan suavemente y aportan hidratación sin arañar la delicada piel facial.',
      },
      {
        id: 'opt_azucar_bad1',
        label: 'Cambiar el azúcar por sal gruesa marina bien frotada',
        isCorrect: false,
        feedback: 'La sal tiene cristales igual de cortantes e irrita todavía más las microheridas.',
      },
      {
        id: 'opt_azucar_bad2',
        label: 'Exfoliar con café cada mañana y cada noche',
        isCorrect: false,
        feedback: 'Frotar todos los días destruye el escudo de lípidos y deja la cara roja y tirante.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_ajo_granos',
    title: 'Diente o mascarilla de ajo crudo sobre granos',
    ingredient: 'Ajo crudo machacado',
    creatorHandle: '@remedios.rayo.ok',
    creatorName: 'Trucos Naturales 100%',
    viralTitle: '¡FROTA AJO CRUDO Y ADIÓS GRANOS EN 1 HORA!',
    likesCount: '512K me gusta',
    viewsCount: '3.2M vistas',
    videoTag: '#NaturalSinQuimica',
    claim: 'Asegura que como el ajo tiene poder antibacteriano en laboratorio, frotarlo crudo sobre un grano lo desinflama en una hora.',
    isReal: false,
    deltaState: { irritation: 58, barrierHealth: -32, hyperpigmentation: 26 },
    reactionDescription: 'Ardor intenso casi inmediato, dermatitis irritativa por contacto e incluso ampollas o manchas oscuras.',
    scientificExplanation: 'Al machacar ajo crudo se libera alicina y compuestos azufrados muy reactivos. Aunque en platos de cocina sea seguro comerlo, en contacto directo con la piel del rostro puede causar quemaduras químicas reales (dermatitis por ajo) y dejar marcas peores que el propio grano.',
    historicalOrigin: {
      era: 'Roma Antigua y Edad Media',
      summary: 'Esto ya lo hacían en la Roma Antigua y en antiguos recetarios: aplicaban cataplasmas picantes de ajo y mostaza para "sacar humores", sin saber que causaban ampollas y quemaduras.',
    },
    investigationSteps: [
      'Pista 1 · Trampa de "lo natural": que un alimento combata microbios en un tubo de ensayo no significa que sea seguro untado directamente en tu rostro.',
      'Pista 2 · Sustancias picantes: al cortar o aplastar ajo crudo se liberan compuestos de azufre muy irritantes capaces de provocar una quemadura química.',
      'Pista 3 · Veredicto del Maestro: nunca pongas ajo crudo en la cara; en dermatología existen activos probados que calman el grano sin quemar la piel sana.',
    ],
    curiousFact: 'Existen casos médicos reales llamados "quemaduras por cataplasma de ajo" en personas que siguieron retos virales durante apenas 30 minutos.',
    safeReplacement: {
      ingredient: 'Ácido Azelaico al 10% o Limpiador con Ácido Salicílico suave',
      why: 'Ayudan a controlar bacterias e inflamación del grano con dosis seguras y probadas para la epidermis.',
      step: 'Aplicación suave tras lavar el rostro, sin frotar alimentos picantes.',
      recoveryDelta: { irritation: -24, barrierHealth: 18, hyperpigmentation: -10, blemishes: -12 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_ajo_bad1',
        label: 'Mezclar ajo crudo con pasta dental para no notar el olor',
        isCorrect: false,
        feedback: 'Juntar dos sustancias muy irritantes multiplica el riesgo de quemadura química en la cara.',
      },
      {
        id: 'opt_ajo_ok',
        label: 'Ácido Azelaico al 10% o Parche hidrocoloide protector',
        isCorrect: true,
        feedback: '¡Muy bien! Calman y cuidan la zona del grano de forma segura sin provocar quemaduras por contacto.',
      },
      {
        id: 'opt_ajo_bad2',
        label: 'Frotar cebolla cruda en vez de ajo todas las noches',
        isCorrect: false,
        feedback: 'La cebolla también libera compuestos azufrados irritantes que hacen llorar y arder la piel facial.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_vinagre_tonico',
    title: 'Vinagre de manzana puro como tónico facial diario',
    ingredient: 'Vinagre de manzana sin diluir',
    creatorHandle: '@rutina.cero.euros',
    creatorName: 'Alacena Glow',
    viralTitle: 'TÓNICO MILAGRO CON VINAGRE: PIEL NUEVA HOY 🍎',
    likesCount: '384K me gusta',
    viewsCount: '1.9M vistas',
    videoTag: '#TonicoCasero',
    claim: 'Dice que empapar un algodón en vinagre de manzana puro equilibra el rostro, quita manchas y sustituye a cualquier tónico de farmacia.',
    isReal: false,
    deltaState: { irritation: 48, barrierHealth: -34, hydration: -24 },
    reactionDescription: 'Ardor inmediato, enrojecimiento difuso y riesgo de quemadura ácida superficial si se repite a diario.',
    scientificExplanation: 'El vinagre de cocina contiene ácido acético sin tampón cosmético (pH ~2.4–3.0) en concentraciones pensadas para ensaladas. Aplicado directamente altera la barrera lipídica, deshidrata el estrato córneo y causa irritación severa, especialmente en pieles sensibles o con granos.',
    historicalOrigin: {
      era: 'Renacimiento',
      summary: 'Esto ya lo hacían en el Renacimiento: muchas recetas de belleza mezclaban vinagre fuerte en la cara buscando aclarar el rostro, dañando la barrera protectora.',
    },
    investigationSteps: [
      'Pista 1 · Mito del "pH": aunque la piel sea suavemente ácida (~5.0), el vinagre puro tiene pH ~2.5: es cien veces más ácido y no está amortiguado.',
      'Pista 2 · Diferencia clave: los tónicos modernos con ácidos (como ácido láctico o PHA) tienen porcentaje exacto y pH controlado para no quemar.',
      'Pista 3 · Veredicto: el vinagre pertenece a la cocina; usarlo como tónico diario irrita y debilita la defensa natural del rostro.',
    ],
    curiousFact: 'A diferencia del ácido acético del vinagre, los tónicos calmantes modernos suelen usar glicerina, pantenol o PHA para hidratar sin picar.',
    safeReplacement: {
      ingredient: 'Tónico calmante con Pantenol B5 o Gluconolactona (PHA) suave',
      why: 'Mantiene el pH saludable alrededor de 5.0 mientras calma, hidrata y respeta la barrera.',
      step: 'Aplicar con las manos limpias después de lavar el rostro.',
      recoveryDelta: { irritation: -20, barrierHealth: 18, hydration: 16 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_vinagre_ok',
        label: 'Tónico suave con Pantenol B5 o PHA a pH controlado',
        isCorrect: true,
        feedback: '¡Exacto! Hidrata y respeta el equilibrio ácido de la piel sin riesgo de quemadura por ácido acético.',
      },
      {
        id: 'opt_vinagre_bad1',
        label: 'Usar vinagre blanco de limpieza porque es transparente',
        isCorrect: false,
        feedback: 'El vinagre blanco o de limpieza suele ser todavía más fuerte y peligroso para la epidermis.',
      },
      {
        id: 'opt_vinagre_bad2',
        label: 'Aplicar vinagre de manzana y luego zumo de limón',
        isCorrect: false,
        feedback: 'Sumar dos ácidos de cocina sin control destruye la barrera cutánea y causa irritación grave.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org' },
    ],
  },
  {
    id: 'mito_pegamento_poros',
    title: 'Mascarilla peel-off con pegamento escolar y carbón',
    ingredient: 'Pegamento escolar líquido con carbón',
    creatorHandle: '@reto.poros.limpios',
    creatorName: 'DIY Viral Lab',
    viralTitle: 'ARRANCA TODOS TUS PUNTOS NEGROS CON PEGAMENTO 🔥',
    likesCount: '640K me gusta',
    viewsCount: '4.1M vistas',
    videoTag: '#RetoViral',
    claim: 'Muestra una tira negra arrancada de la nariz y afirma que el pegamento escolar saca todos los puntos negros de raíz sin gastar dinero.',
    isReal: false,
    deltaState: { irritation: 44, barrierHealth: -38, hydration: -18 },
    reactionDescription: 'Tirón doloroso que arranca células sanas y vello fino, dejando la nariz roja, sensible y con poros más irritados.',
    scientificExplanation: 'El pegamento escolar no está testado ni formulado para contacto facial prolongado y sus polímeros se adhieren por igual a las células sanas del estrato córneo. Lo que se ve pegado en la tira suelen ser filamentos sebáceos normales y capas superficiales arrancadas a la fuerza, no una limpieza duradera.',
    historicalOrigin: {
      era: 'Antiguo Egipto y Roma',
      summary: 'Esto ya lo hacían en la antigüedad con pastas pegajosas de ceras y resinas calientes: arrancaban la capa superficial creyendo purificar la piel, pero dejaban rojeces.',
    },
    investigationSteps: [
      'Pista 1 · Seguridad del material: el pegamento escolar está fabricado para papel y cartulina, no cumple pruebas dermatológicas ni higiene cosmética.',
      'Pista 2 · Truco visual de cámara: los "puntitos" que ves en la tira negra suelen ser filamentos sebáceos normales que vuelven a llenarse en pocos días.',
      'Pista 3 · Daño oculto: el tirón arranca capas protectoras de piel sana, rompe capilares finos y deja la nariz irritada.',
    ],
    curiousFact: 'Los filamentos sebáceos en la nariz son parte normal de cualquier piel y ayudan a lubricar el poro; intentar arrancarlos con tiras solo los irrita.',
    safeReplacement: {
      ingredient: 'Limpiador suave + Ácido Salicílico (BHA) al 1% - 2% o Aceite limpiador',
      why: 'Disuelve la grasa acumulada dentro del poro poco a poco sin tirones ni pegamentos industriales.',
      step: 'Masaje suave al limpiar y BHA 2 noches por semana en la zona T.',
      recoveryDelta: { irritation: -18, barrierHealth: 20, hydration: 10 },
    },
    safeReplacementOptions: [
      {
        id: 'opt_pegamento_bad1',
        label: 'Usar cinta adhesiva fuerte de embalar sobre la nariz',
        isCorrect: false,
        feedback: 'El adhesivo industrial es todavía más agresivo y arranca capas protectoras de la piel.',
      },
      {
        id: 'opt_pegamento_bad2',
        label: 'Pegamento escolar mezclado con bicarbonato de sodio',
        isCorrect: false,
        feedback: 'Combina un adhesivo no cosmético con un polvo alcalino que irrita y daña la barrera.',
      },
      {
        id: 'opt_pegamento_ok',
        label: 'Limpieza oleosa suave o Ácido Salicílico (BHA) 1% - 2%',
        isCorrect: true,
        feedback: '¡Excelente! Disuelve el sebo oxidado sin tirones dolorosos ni pegamentos hechos para papel.',
      },
    ],
    sources: [
      { name: 'American Academy of Dermatology (AAD)', url: 'https://www.aad.org' },
      { name: 'Academia Española de Dermatología y Venereología (AEDV)', url: 'https://aedv.es' },
    ],
  },
];

export const MYTHS_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    type: 'comprension',
    question:
      '¿Por qué el jugo de limón puro en la cara es peligroso cuando te da el sol?',
    options: [
      'Porque su acidez irrita la piel y causa quemaduras con luz UV',
      'Porque sus azúcares fermentan al calor y alimentan bacterias',
      'Porque su vitamina C sin estabilizar tapona los poros grasos',
      'Porque deshidrata el sudor y neutraliza cualquier filtro UV',
    ],
    correctIndex: 0,
    explanation:
      'El limón es demasiado ácido y tiene sustancias que reaccionan con los rayos del sol. Esa mezcla puede provocar quemaduras y manchas oscuras duraderas.',
  },
  {
    type: 'comprension',
    question:
      '¿Qué le ocurre a la piel si te frotas bicarbonato de sodio con agua?',
    options: [
      'Equilibra su manto lipídico gracias a sus sales minerales',
      'Pierde su acidez protectora y sus granos rasgan la barrera',
      'Disuelve el exceso de sebo cerrando los poros de la nariz',
      'Elimina las manchas oscuras al oxigenar la capa epidérmica',
    ],
    correctIndex: 1,
    explanation:
      'El bicarbonato es muy alcalino y rompe el equilibrio ácido natural de la piel. Además, sus cristales raspan la superficie y causan sequedad y escozor.',
  },
  {
    type: 'comprension',
    question:
      '¿Por qué no conviene poner pasta de dientes sobre un grano para secarlo?',
    options: [
      'Porque su flúor activo alimenta a las bacterias inflamatorias',
      'Porque sella la humedad interna e impide la exfoliación sana',
      'Porque tiene mentol, espuma y abrasivos que irritan la piel',
      'Porque neutraliza las defensas y reseca los lípidos del poro',
    ],
    correctIndex: 2,
    explanation:
      'La pasta dental está hecha para el esmalte duro de los dientes, no para la piel fina de la cara. Sus ingredientes queman la zona y suelen dejar una mancha oscura.',
  },
  {
    type: 'comprension',
    question:
      '¿Qué alternativa moderna sustituye con seguridad a los exfoliantes caseros de azúcar y café?',
    options: [
      'Masajear cáscara de nuez molida con aceite de coco virgen',
      'Aplicar alcohol desnaturalizado con aceite de árbol de té',
      'Frotar bicarbonato disuelto en infusión de té verde tibio',
      'Usar exfoliantes suaves testados como Ácido Láctico o PHA',
    ],
    correctIndex: 3,
    explanation:
      'Los exfoliantes líquidos suaves renuevan la piel de forma pareja sin rasgarla. En cambio, los granos de azúcar o café tienen bordes irregulares que hacen microcortes.',
  },
  {
    type: 'comprension',
    question:
      '¿Cuál es la verdad honesta sobre la mascarilla casera de arroz hervido?',
    options: [
      'No daña si es fresca, pero tampoco borra arrugas como prometen',
      'Elimina las líneas de expresión al tensar la piel con almidón',
      'Es sumamente tóxica porque sus almidones queman la piel facial',
      'Aclara manchas profundas para siempre si se deja toda la noche',
    ],
    correctIndex: 0,
    explanation:
      'El arroz cocido recién hecho casi no irrita, pero sus partículas son muy grandes y no borran arrugas; solo hay riesgo de microbios si se guarda varios días.',
  },
  {
    type: 'comprension',
    question:
      '¿Qué pasa si pones ajo crudo machacado directamente sobre un grano en el rostro?',
    options: [
      'Seca el grano de forma segura gracias a su antibiótico vegetal',
      'Sus compuestos picantes pueden causar ardor y quemadura química',
      'Absorbe todo el exceso de sebo sin alterar la barrera cutánea',
      'Previene marcas oscuras al estimular la producción de colágeno',
    ],
    correctIndex: 1,
    explanation:
      'El ajo crudo libera sustancias azufradas muy reactivas que pueden provocar dermatitis y quemaduras reales sobre la piel fina de la cara.',
  },
  {
    type: 'comprension',
    question:
      'Si quieres bajar la rojez y el brillo de la cara en lugar de frotarte tomate crudo, ¿qué ingrediente funciona mejor?',
    options: [
      'Tónico con alcohol astringente y cristales de mentol fuerte',
      'Niacinamida al 5% formulada para respetar la barrera cutánea',
      'Mascarilla secante de arcilla con unas gotas de limón puro',
      'Loción de hamamelis puro sin diluir aplicada cada tres horas',
    ],
    correctIndex: 1,
    explanation:
      'La niacinamida al 5% está estudiada para equilibrar la grasa y calmar la piel sin irritarla. El tomate crudo puede picar por su acidez y no sustituye un sérum.',
  },
  {
    type: 'comprension',
    question:
      '¿Qué cuatro señales ayudan a reconocer un consejo falso en redes sociales?',
    options: [
      'Tiene pocos comentarios, dura más de un minuto y no lleva música',
      'Usa términos en latín, viene en frasco de vidrio y no tiene olor',
      'Promete milagro en un día, usa cocina, sin fuentes y vende algo',
      'Muestra fotos borrosas, habla con calma y no muestra el producto',
    ],
    correctIndex: 2,
    explanation:
      'Los bulos suelen prometer cambios en un día, usar comida de cocina como milagro, ocultar fuentes científicas reales y vender un producto con prisa.',
  },
  {
    type: 'situacion',
    question:
      'Un vídeo dice que te frotes limón en la cara y luego salgas al sol, ¿qué pasa?',
    options: [
      'Tu piel se aclara rápido y queda protegida durante todo el día',
      'El zumo cítrico bloquea los rayos UV igual que un filtro solar',
      'Sufres irritación, quemaduras y manchas oscuras al recibir sol',
      'Se secan los granos de raíz sin dejar ninguna molestia visible',
    ],
    correctIndex: 2,
    explanation:
      'El jugo de limón irrita por su acidez y hace que la piel reaccione muy mal con el sol. Esto puede dejar quemaduras dolorosas y manchas que tardan meses en irse.',
  },
  {
    type: 'situacion',
    question:
      'Un amigo tiene un grano antes de una fiesta y quiere taparlo toda la noche con pasta de dientes. ¿Qué le recomiendas?',
    options: [
      'Que use un parche hidrocoloide o ácido salicílico suave',
      'Que lo desinfecte con alcohol puro antes de ir a dormir',
      'Que frote hielo directo durante quince minutos seguidos',
      'Que apriete la lesión y ponga loción secante con perfume',
    ],
    correctIndex: 0,
    explanation:
      'Un parche limpio o un producto suave con ácido salicílico protege el grano sin quemar la piel de alrededor. La pasta dental solo irrita y empeora la marca.',
  },
  {
    type: 'situacion',
    question:
      'Un vídeo promete eliminar puntos negros de raíz frotando bicarbonato en la nariz. Si lo pruebas, ¿qué notarás?',
    options: [
      'Suavidad momentánea, pero poros más obstruidos horas después',
      'Tirantez, escozor, descamación y la piel notablemente irritada',
      'Menos brillo graso durante días sin alterar el manto lipídico',
      'Limpieza total del poro sin ninguna pérdida de humedad natural',
    ],
    correctIndex: 1,
    explanation:
      'El bicarbonato quita la acidez protectora de la nariz y sus granos raspan la piel. En vez de limpiar sano, deja la zona roja, seca y sensible.',
  },
  {
    type: 'situacion',
    question:
      'Tu prima prepara un tarro de crema de arroz hervido y quiere guardarlo dos semanas en el baño. ¿Qué peligro corre?',
    options: [
      'Que el almidón fermente en ácidos exfoliantes demasiado potentes',
      'Que pierda sus vitaminas activas pero siga estéril en el cuarto',
      'Que solo se espese por evaporación y baste con añadir agua tibia',
      'Que proliferen hongos o bacterias y causen infecciones o brotes',
    ],
    correctIndex: 3,
    explanation:
      'Aunque el arroz fresco no sea peligroso, la comida húmeda sin conservantes se contamina muy rápido si la guardas varios días en un baño tibio.',
  },
  {
    type: 'situacion',
    question:
      'Ves un reto viral que usa pegamento escolar negro para arrancar puntos negros de la nariz. ¿Qué ocurre realmente?',
    options: [
      'Extrae toxinas acumuladas y contrae el poro de forma definitiva',
      'Arranca células sanas, irrita la piel y no desobstruye de verdad',
      'Desinfecta los poros gracias a los polímeros activos del frasco',
      'Emula un peeling químico suave retirando solo la grasa excesiva',
    ],
    correctIndex: 1,
    explanation:
      'El pegamento escolar no es un producto cosmético: arranca capas protectoras de la piel sana y deja la nariz roja sin resolver el exceso de grasa.',
  },
  {
    type: 'situacion',
    question:
      'Alguien publica: "¡Tónico de vinagre puro = piel nueva mañana, compra mi enlace antes de que se agote!". ¿Cuántas señales de alerta ves?',
    options: [
      'Ninguna: el vinagre es un fermento orgánico natural y económico',
      'Solo una: la prisa de venta, ya que el truco casero está probado',
      'Varias: promete un día, usa comida, no cita fuentes y vende algo',
      'Dos señales: que huele muy ácido y que no tiene registro europeo',
    ],
    correctIndex: 2,
    explanation:
      'Reúne las cuatro señales de un consejo falso: milagro en un día, ingrediente de cocina, cero fuentes científicas y venta urgente.',
  },
  {
    type: 'verdadero_falso',
    question:
      'El tomate crudo sobre la cara sustituye al protector solar si te lo pones quince minutos antes de salir.',
    options: [
      'Verdadero: sus antioxidantes rojos actúan como filtro UV natural',
      'Falso: su acidez puede irritar y no aporta protección solar real',
    ],
    correctIndex: 1,
    explanation:
      'Comer tomate es saludable, pero frotarlo en la cara no crea un escudo contra el sol y su acidez puede picar en pieles sensibles.',
  },
  {
    type: 'verdadero_falso',
    question:
      'El vinagre de manzana sin diluir es un buen tónico diario porque la piel sana también es ligeramente ácida.',
    options: [
      'Verdadero: iguala el pH de la piel y frena bacterias infecciosas',
      'Falso: su pH es demasiado bajo y puede quemar e irritar el rostro',
    ],
    correctIndex: 1,
    explanation:
      'La piel sana prefiere un pH suave cercano a 5.0; el vinagre puro ronda pH 2.5 y carece de control cosmético, por lo que daña la barrera.',
  },
  {
    type: 'verdadero_falso',
    question:
      'Muchos retos virales de comida en la cara repiten ideas antiguas de Egipto, Roma o el Renacimiento cuando no había ciencia dermatológica.',
    options: [
      'Verdadero: la desinformación actual recicla recetas del pasado',
      'Falso: en la antigüedad solo usaban bálsamos botánicos seguros',
    ],
    correctIndex: 0,
    explanation:
      'Desde ácidos para manchas en el Renacimiento hasta pastas pegajosas antiguas, muchos mitos virales modernos repiten errores históricos sin evidencia.',
  },
  {
    type: 'verdadero_falso',
    question:
      'El ácido salicílico al 1–2% bien formulado limpia el poro mejor y con más seguridad que frotar bicarbonato.',
    options: [
      'Verdadero: penetra en el poro graso sin alterar el manto ácido',
      'Falso: cualquier activo sintético daña más que una sal casera',
    ],
    correctIndex: 0,
    explanation:
      'El ácido salicílico se disuelve en grasa y ayuda a limpiar el poro de forma controlada sin destruir el manto ácido de la piel.',
  },
  {
    type: 'situacion',
    question:
      'Viste un vídeo donde mezclan vinagre, bicarbonato y limón para una mascarilla milagrosa. ¿Qué haces primero al ver esto?',
    options: [
      'Hacer una prueba en la mano creyendo que el test casero la valida',
      'Descartarla al identificar ingredientes de cocina sin pH regulado',
      'Añadir aceite de oliva para calmar la efervescencia del preparado',
      'Colar la mezcla tibia para reducir la potencia de los componentes',
    ],
    correctIndex: 1,
    explanation:
      'Mezclar ácidos fuertes y bases alcalinas caseras destruye la protección natural de la piel y causa quemaduras graves.',
  },
  {
    type: 'comprension',
    question:
      'Un reto viral aconseja frotar ajo crudo contra el acné, igual que hacían en boticas antiguas. ¿Por qué es un error hoy?',
    options: [
      'Porque el ajo crudo libera sustancias azufradas que queman la epidermis',
      'Porque la alicina vegetal produce resistencia microbiana en pocas horas',
      'Porque tapona el canal sebáceo impidiendo la oxigenación de los tejidos',
      'Porque altera las ceramidas protectoras al reaccionar con el sebo facial',
    ],
    correctIndex: 0,
    explanation:
      'El ajo crudo contiene compuestos azufrados muy fuertes que provocan dermatitis y quemaduras químicas en la cara.',
  },
  {
    type: 'comprension',
    question:
      'Por qué combinar zumo de limón con vinagre puro y salir al sol quema la piel con tanta severidad?',
    options: [
      'Porque el calor solar concentra los azúcares cítricos en la piel',
      'Porque se suman dos ácidos agresivos que potencian el daño solar',
      'Porque el vinagre oxida la melanina dejando la cara desprotegida',
      'Porque la mezcla sella los poros impidiendo la sudoración normal',
    ],
    correctIndex: 1,
    explanation:
      'Juntar ácidos concentrados sin control destruye la barrera cutánea y sensibiliza la piel de forma extrema ante la radiación UV.',
  },
  {
    type: 'situacion',
    question:
      'Una influencer con miles de likes asegura que la pasta dental seca los granos porque mata microbios. ¿Cómo evalúas su consejo?',
    options: [
      'Un truco casero válido si se usa pasta blanca sin blanqueadores',
      'Un método inofensivo que solo seca la capa externa de la lesión',
      'Un error dañino que irrita con abrasivos y deja manchas oscuras',
      'Un recurso seguro si la pasta dental contiene extracto de menta',
    ],
    correctIndex: 2,
    explanation:
      'La pasta dental está diseñada para dientes duros; en la cara causa quemaduras químicas leves y manchas post-inflamatorias.',
  },
  {
    type: 'verdadero_falso',
    question:
      '¿Los retos de belleza actuales en redes sociales suelen reciclar mitos muy antiguos sin base científica?',
    options: [
      'Verdadero: muchos trucos virales repiten recetas de épocas pasadas',
      'Falso: los trucos caseros con comida nacieron solo en redes de hoy',
    ],
    correctIndex: 0,
    explanation:
      'Desde lociones ácidas del Renacimiento hasta pastas minerales en Egipto, muchos bulos actuales repiten errores del pasado.',
  },
];

export const ROUTINE_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    type: 'comprension',
    question:
      '¿Cómo conviene usar Vitamina C y Peróxido de Benzoilo dentro de una rutina?',
    options: [
      'Separarlos: Vitamina C de mañana y Peróxido de noche',
      'Mezclarlos juntos en el mismo bote antes de aplicar',
      'Ponerlos uno encima del otro cada noche sin pausa',
      'Usarlos solo una vez al mes junto con limón fresco',
    ],
    correctIndex: 0,
    explanation:
      'El peróxido de benzoilo oxida a la vitamina C si se juntan en el mismo paso y ambos pierden fuerza. Usarlos en horarios distintos mantiene su efecto.',
  },
  {
    type: 'comprension',
    question:
      '¿Qué paso no puede faltar ninguna mañana si usas retinoides o ácidos por la noche?',
    options: [
      'Exfoliar otra vez con granos de azúcar en la ducha',
      'Aplicar protector solar de amplio espectro SPF 50+',
      'Lavar el rostro con bicarbonato y agua muy caliente',
      'Dormir con pasta dental encima de las mejillas',
    ],
    correctIndex: 1,
    explanation:
      'Los renovadores nocturnos dejan la piel nueva más sensible al sol. El protector solar diario evita manchas, quemaduras e irritación.',
  },
  {
    type: 'comprension',
    question:
      '¿Por qué no debes combinar dos retinoides fuertes (como Retinol y Adapaleno) en la misma noche?',
    options: [
      'Porque anulan el efecto hidratante de beber agua',
      'Porque cambian el color de la piel a tono amarillento',
      'Porque suman demasiada irritación y dañan la barrera',
      'Porque hacen que el protector solar dure un minuto',
    ],
    correctIndex: 2,
    explanation:
      'Duplicar activos con la misma función fuerte irrita mucho sin dar mejores resultados. Con un solo retinoide adecuado es suficiente.',
  },
  {
    type: 'comprension',
    question:
      '¿En qué momento del día suele aprovecharse mejor una crema con ceramidas?',
    options: [
      'Solo antes de entrar al agua fría de una piscina cubierta',
      'Mezclada con vinagre fuerte dentro de un algodón bien seco',
      'Antes de lavarse la cara con un limpiador muy espumoso',
      'Después de limpiar o tras activos para cuidar la barrera',
    ],
    correctIndex: 3,
    explanation:
      'Las ceramidas sellan suavemente la hidratación y reparan el escudo de la piel tras la limpieza o junto a tratamientos nocturnos.',
  },
  {
    type: 'situacion',
    question:
      'Tienes la piel seca y algo irritada y quieres empezar a cuidar tu rostro. ¿Qué rutina AM/PM es más sensata?',
    options: [
      'Limpiador suave, crema de ceramidas y protector SPF 50+',
      'Tres ácidos exfoliantes de noche y cero crema hidratante',
      'Limón en la mañana y pasta dental cada noche al dormir',
      'Exfoliante de café y azúcar dos veces cada mañana',
    ],
    correctIndex: 0,
    explanation:
      'Una piel irritada se recupera con limpieza gentil, hidratación reparadora con ceramidas y sol protegido, evitando exfoliantes agresivos.',
  },
  {
    type: 'situacion',
    question:
      'Un amigo usa Ácido Glicólico al 10%, Retinol y Ácido Salicílico juntos cada noche, y su cara está roja y arde. ¿Qué falló?',
    options: [
      'Le faltó frotar bicarbonato para equilibrar los tres sueros',
      'Juntó demasiados renovadores y ácidos sin descanso alguno',
      'Debió aplicarlos por la mañana antes de ir a la playa',
      'Tendría que haber usado el doble de cantidad por paso',
    ],
    correctIndex: 1,
    explanation:
      'Mezclar varios ácidos con retinol en la misma noche sobrepasa lo que la piel tolera y rompe su barrera protectora.',
  },
  {
    type: 'situacion',
    question:
      'Quieres hidratar con Ácido Hialurónico y luego sellar con crema. ¿En qué orden los aplicas después de lavar la cara?',
    options: [
      'Primero el protector solar, luego crema y al final hialurónico',
      'Primero la crema espesa y al final unas gotas de sérum',
      'Primero el sérum acuoso y encima la crema hidratante',
      'Da igual el orden si los frotas con una toalla seca',
    ],
    correctIndex: 2,
    explanation:
      'Los sérums ligeros a base de agua van primero sobre la piel limpia o algo húmeda, y después la crema ayuda a retener esa hidratación.',
  },
  {
    type: 'situacion',
    question:
      'Te pones protector solar SPF 50+ a las 8:00 y vas a estar toda la tarde jugando al sol. ¿Qué debes hacer al mediodía?',
    options: [
      'Nada, porque un SPF 50+ dura intacto cuarenta horas seguidas',
      'Lavar el rostro con vinagre diluido para activar bien el filtro',
      'Aplicar una capa gruesa de aceite de coco encima del protector',
      'Reaplicar el protector solar cada dos horas aproximadamente',
    ],
    correctIndex: 3,
    explanation:
      'El sudor, el roce y el tiempo van reduciendo la película del protector. Reaplicarlo cada dos horas al aire libre mantiene la defensa activa.',
  },
  {
    type: 'verdadero_falso',
    question:
      'Usar más de cinco activos fuertes al mismo tiempo garantiza una piel sana el doble de rápido.',
    options: [
      'Verdadero: cuantos más frascos apliques, mejor responde la piel',
      'Falso: sobrecargar la rutina suele irritar y dañar la barrera',
    ],
    correctIndex: 1,
    explanation:
      'Una rutina sencilla, constante y bien combinada funciona mucho mejor que mezclar muchos productos potentes que pueden chocar entre sí.',
  },
  {
    type: 'verdadero_falso',
    question:
      'Separar la Vitamina C para la mañana y un retinoide para la noche ayuda a evitar irritación y aprovecha mejor ambos.',
    options: [
      'Verdadero: cada horario saca partido sin sobrecargar la piel',
      'Falso: los retinoides solo funcionan bajo el sol del mediodía',
    ],
    correctIndex: 0,
    explanation:
      'De día la vitamina C apoya la defensa frente al ambiente junto al protector solar, y de noche el retinoide trabaja sin degradarse con el sol.',
  },
  {
    type: 'verdadero_falso',
    question:
      'Si tu rutina no arde ni pica en absoluto, significa que los ingredientes no están haciendo ningún efecto.',
    options: [
      'Verdadero: una crema buena siempre tiene que picar unos minutos',
      'Falso: el cuidado eficaz respeta la piel sin causar escozor',
    ],
    correctIndex: 1,
    explanation:
      'La mayoría de los ingredientes útiles, como ceramidas, hialurónico o niacinamida suave, cuidan la piel sin provocar dolor ni rojez.',
  },
  {
    type: 'verdadero_falso',
    question:
      'En una rutina básica, la limpieza suave, la hidratación y el protector solar cubren los pilares principales.',
    options: [
      'Verdadero: limpiar, hidratar y proteger sostienen la salud cutánea',
      'Falso: sin al menos dos ácidos diarios la piel no se cuida bien',
    ],
    correctIndex: 0,
    explanation:
      'Los tres pilares básicos mantienen la piel limpia, equilibrada y protegida del sol; otros activos solo se añaden si hay una necesidad concreta.',
  },
  {
    type: 'situacion',
    question:
      'Quieres incorporar retinol y ácido glicólico en tu semana sin irritar. ¿Cómo los organizas?',
    options: [
      'Mezclarlos juntos en la palma de la mano todas las noches',
      'Alternar noches distintas y usar protector solar cada mañana',
      'Aplicarlos de día bajo el sol del mediodía sin crema',
      'Usar ambos tres veces al día hasta que la piel se acostumbre',
    ],
    correctIndex: 1,
    explanation:
      'Alternar los activos renovadores en noches diferentes respeta la tolerancia de la piel y previene la sobreexfoliación.',
  },
  {
    type: 'comprension',
    question:
      'Por qué la regla moderna de separar activos incompatibles ya la intuían los boticarios al separar metales y ácidos?',
    options: [
      'Porque sabían que las sustancias fuertes reaccionaban y destruían la piel',
      'Porque las leyes reales prohibían mezclar más de dos botes en casa',
      'Porque el precio del cobre en los alambiques era demasiado elevado',
      'Porque creían que los espíritus oscuros arruinaban las mezclas',
    ],
    correctIndex: 0,
    explanation:
      'La experiencia empírica demostraba que ciertas combinaciones causaban llagas y ardor intenso en los pacientes.',
  },
  {
    type: 'comprension',
    question:
      'Por qué mezclar Vitamina C pura y Peróxido de Benzoilo en el mismo paso reduce la eficacia y daña la piel?',
    options: [
      'Porque la mezcla produce radiación ionizante peligrosa',
      'Porque el antioxidante y el oxidante reaccionan y se inactivan',
      'Porque el líquido se congela al entrar en contacto con el aire',
      'Porque el color blanco se vuelve completamente negro',
    ],
    correctIndex: 1,
    explanation:
      'El agente reductor (Vitamina C) y el agente oxidante (Peróxido) se anulan mutuamente y generan irritación adicional.',
  },
  {
    type: 'situacion',
    question:
      'Tienes la piel mixta y te recomiendan usar sérum de niacinamida de día bajo protector solar. ¿Es correcto?',
    options: [
      'No, porque la niacinamida reacciona con la luz y quema la cara',
      'Sí, porque calma, regula brillos y complementa al protector solar',
      'No, porque impide que el protector solar actúe en la superficie',
      'Sí, siempre que se mezcle antes con zumo de limón fresco',
    ],
    correctIndex: 1,
    explanation:
      'La niacinamida es muy estable de día, ayuda a calmar la piel y equilibra el sebo junto a una buena fotoprotección.',
  },
  {
    type: 'situacion',
    question:
      'Un amigo usa un sérum de ácido hialurónico sobre la piel totalmente seca en un desierto y nota tirantez. ¿Por qué ocurre?',
    options: [
      'Porque el producto caducó y se volvió una sal mineral',
      'Porque al faltar humedad ambiental, atrae el agua interna de la piel',
      'Porque el ácido hialurónico es en realidad un exfoliante fuerte',
      'Porque la piel seca rechaza cualquier tipo de molécula acuosa',
    ],
    correctIndex: 1,
    explanation:
      'El ácido hialurónico es un gran humectante que busca agua; si el aire está muy seco y no hay humedad externa, puede deshidratar si no se sella.',
  },
  {
    type: 'verdadero_falso',
    question:
      '¿El orden correcto de aplicación nocturna va desde los productos más ligeros de base acuosa hasta las cremas más densas?',
    options: [
      'Verdadero: los sérums ligeros van primero y las cremas densas sellan al final',
      'Falso: las cremas espesas deben ir siempre debajo de los líquidos acuosos',
    ],
    correctIndex: 0,
    explanation:
      'Aplicar de menor a mayor densidad permite que los ingredientes penetren bien antes de sellar la hidratación con la crema.',
  },
];
