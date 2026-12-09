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
  const positive = state.hydration * 0.3 + state.barrierHealth * 0.4;
  const negative = (state.irritation * 0.4) + (state.blemishes * 0.3) + (state.hyperpigmentation * 0.3);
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
];

export function evaluateRoutineCompatibility(selectedIds: string[], timing: 'AM' | 'PM'): {
  conflicts: IncompatibilityRule[];
  moderateCautions: IncompatibilityRule[];
  warnings: string[];
  scoreAdjustment: number;
} {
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
export interface QuizQuestion {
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
        name: 'Miel silvestre y leche fermentada',
        materialsUsed: ['Miel cruda del valle del Nilo', 'Leche ácida fermentada'],
        historicalPreparation: 'Reconstrucción educativa inspirada en el uso documentado de la miel en cuencos de ungüento egipcios, combinada en el juego con leche fermentada según tradiciones posteriores.',
        attributedUse: 'Ingrediente documentado y reconstrucción histórica: la miel está bien documentada en papiros médicos egipcios (como el de Ebers) en apósitos y ungüentos cutáneos; unirla exactamente con leche fermentada en mascarilla facial es una reconstrucción educativa basada en relatos clásicos y populares.',
        historicalContext: 'Los papiros egipcios atestiguan ampliamente el uso tópico de la miel, pero no existe evidencia suficiente de que la combinación exacta de miel y leche fermentada fuera una receta facial egipcia comprobada; esa asociación procede de interpretaciones y leyendas posteriores.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 20, irritation: -15 },
        explanation: 'Evidencia actual: la miel aporta azúcares humectantes y genera bajas cantidades de peróxido de hidrógeno por vía enzimática; si la leche fermentaba, aportaba ácido láctico suave.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'egipto_aceites',
        name: 'Ungüento de moringa y aceite de ricino',
        materialsUsed: ['Aceite prensado de semillas de moringa', 'Aceite de ricino vegetal'],
        historicalPreparation: 'Formulación recreada para el juego a partir de aceites vegetales conocidos en la Antigüedad (moringa y ricino) prensados y macerados en vasijas cerámicas.',
        attributedUse: 'Uso atribuido e interpretación histórica: proteger la piel del viento seco y la aridez ambiental mediante aceites y ungüentos vegetales.',
        historicalContext: 'El uso de aceites vegetales (como sésamo, moringa o ricino) en el cuidado corporal está atestiguado en el Antiguo Egipto, aunque esta mezcla exacta de moringa y ricino es una recreación educativa del juego y no una fórmula arqueológica única demostrada.',
        isHarmful: false,
        deltaState: { barrierHealth: 25, hydration: 15, oiliness: 10 },
        explanation: 'Evidencia actual: los ácidos grasos de los aceites vegetales forman una película emoliente y oclusiva que ayuda a reducir la pérdida transepidérmica de agua (TEWL), aunque no sustituyen a un filtro UV.',
        liquidColor: '#D97706',
      },
      {
        id: 'egipto_alabastro',
        name: 'Preparado corporal de calcita-alabastro, natrón, sal y miel (Ebers 715)',
        materialsUsed: [
          'Polvo de calcita-alabastro',
          'Polvo de natrón',
          'Sal egipcia inferior',
          'Miel',
        ],
        historicalPreparation: 'Receta registrada en el Papiro Ebers (núm. 715): combinación de polvo de calcita-alabastro, polvo de natrón, sal egipcia inferior y miel hasta formar una pasta corporal.',
        attributedUse: 'Contenido documentado y lectura educativa: el papiro indica su aplicación sobre el cuerpo para embellecer la piel, sin formular literalmente una indicación exfoliante; la valoración sobre su posible abrasividad corresponde a la interpretación educativa moderna.',
        historicalContext: 'En el Antiguo Egipto el término alabastro designaba habitualmente piedra de calcita (carbonato cálcico), distinta del yeso. El texto médico recoge este preparado con fines embellecedores corporales; la química cosmética actual analiza de forma educativa cómo sus partículas minerales y sales alcalinas podían resultar abrasivas si se frotaban.',
        isHarmful: true,
        deltaState: { irritation: 35, barrierHealth: -25, hyperpigmentation: 10 },
        dangerDetail: 'Interpretación educativa: aplicada con fricción, la combinación de polvo mineral de calcita-alabastro, sal y natrón alcalino podía causar micro-abrasiones e irritación cutánea.',
        explanation: 'Evidencia actual: aunque la receta antigua buscaba embellecer el cuerpo, la fricción mecánica con partículas minerales duras y sales fuertemente alcalinas altera el manto ácido, daña el estrato córneo y puede inducir hiperpigmentación post-inflamatoria.',
        liquidColor: '#EF4444',
      },
      {
        id: 'egipto_kohl_plomo',
        name: 'Kohl con galena (sulfuro de plomo)',
        materialsUsed: ['Galena mineral pulverizada (sulfuro de plomo)', 'Hollín o aceite vegetal aglutinante'],
        historicalPreparation: 'Molienda fina de galena negra en paleta de pizarra mezclada con grasa animal o aceite para delinear párpados.',
        attributedUse: 'Creencia y uso documentado: reducir el deslumbramiento solar en los ojos, ahuyentar insectos y simbolizar protección ritual.',
        historicalContext: 'Cosmético ocular profusamente documentado en el Antiguo Egipto para enmarcar los ojos, atenuar el reflejo solar y fines rituales.',
        isHarmful: true,
        deltaState: { irritation: 25, barrierHealth: -15 },
        dangerDetail: 'El plomo presente en la galena es un metal pesado tóxico con riesgo de acumulación orgánica por exposición repetida.',
        explanation: 'Evidencia actual: aunque investigaciones arqueoquímicas señalan motivaciones antimicrobianas locales en la Antigüedad, el plomo es bioacumulable y neurotóxico; su uso cosmético está prohibido hoy.',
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
        question: '¿Por qué la miel aplicada en preparados del Antiguo Egipto aportaba beneficios reales en la piel?',
        options: [
          'Porque bloqueaba por completo la radiación ultravioleta UVA y UVB',
          'Porque alcalinizaba la epidermis hasta pH 10 para esterilizarla',
          'Porque contiene azúcares humectantes que atraen agua y genera trazas suaves de peróxido de hidrógeno',
          'Porque blanqueaba la melanina dérmica de forma permanente',
        ],
        correctIndex: 2,
        explanation: 'La miel es higroscópica (ayuda a retener hidratación) y su enzima glucosa oxidasa libera cantidades muy suaves de peróxido de hidrógeno.',
      },
      {
        question: '¿Qué daño cutáneo podía producir frotar la piel con polvo de calcita-alabastro y natrón?',
        options: [
          'Una exfoliación uniforme y selectiva sin alterar la barrera',
          'Micro-abrasiones en el estrato córneo y alteración del manto ácido protector',
          'Un sellado definitivo e impermeable de los folículos',
          'La estimulación inmediata de filtros solares naturales',
        ],
        correctIndex: 1,
        explanation: 'Los granos minerales de bordes irregulares y el natrón alcalino dañan físicamente los corneocitos y desequilibran el pH superficial.',
      },
      {
        question: '¿Cuál era el principal riesgo toxicológico del kohl tradicional elaborado con galena?',
        options: [
          'Que no resistía la humedad ambiental del río Nilo',
          'Que provocaba un engrosamiento excesivo de la melanina ocular',
          'Ninguno, pues el sulfuro mineral era completamente inerte e inocuo',
          'La exposición acumulativa al plomo, un metal pesado tóxico para el organismo',
        ],
        correctIndex: 3,
        explanation: 'La galena es sulfuro de plomo; la exposición repetida a compuestos de plomo supone un riesgo toxicológico sistémico conocido.',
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
        name: 'Baño en Caldarium, unción de aceite y estrígil suave',
        materialsUsed: ['Aceite de oliva prensado', 'Vapor termal', 'Estrígil de borde romo usado suavemente'],
        historicalPreparation: 'Unción corporal con aceite en la sala templada o de vapor para emulsionar sudor y polvo antes de retirarlos con suavidad con estrígil romo y paño.',
        attributedUse: 'Práctica higiénica documentada en Roma: limpiar la piel tras el ejercicio sin jabones agresivos y conservar la flexibilidad.',
        historicalContext: 'En las termas y palestras, el estrígil (strigilis) era un útil higiénico habitual de borde romo diseñado para deslizarse suavemente sobre la piel previamente aceitada.',
        isHarmful: false,
        deltaState: { hydration: 20, barrierHealth: 15, irritation: -10 },
        explanation: 'Evidencia actual: usado con suavidad sobre piel bien lubricada con aceite, el estrígil no resultaba dañino y la limpieza lipídica retiraba suciedad respetando la barrera.',
        liquidColor: '#10B981',
      },
      {
        id: 'roma_estrigil_fuerte',
        name: 'Raspado excesivo o en seco con estrígil metálico',
        materialsUsed: ['Lámina metálica curvada (estrígil) presionada con exceso', 'Piel insuficientemente lubricada con arena'],
        historicalPreparation: 'Variante abusiva: arrastre vigoroso con demasiada presión o sin suficiente aceite cuando quedaba arena de la palestra sobre la piel.',
        attributedUse: 'Práctica errónea: creer que raspar con mayor fuerza limpiaba más profundamente sudor y polvo.',
        historicalContext: 'El estrígil romano no era perjudicial por naturaleza; el problema surgía únicamente al frotar en seco, con bordes mellados o ejerciendo presión excesiva.',
        isHarmful: true,
        deltaState: { irritation: 30, barrierHealth: -20 },
        dangerDetail: 'La presión excesiva sobre arena o piel poco aceitada provocaba rozaduras, excoriaciones mecánicas e irritación.',
        explanation: 'Evidencia actual: aunque el estrígil bien lubricado y suave era higiénico, la fricción mecánica excesiva o abrasiva erosiona el estrato córneo y sensibiliza la piel.',
        liquidColor: '#B45309',
      },
      {
        id: 'roma_cerussa',
        name: 'Pasta facial de Cerussa (albayalde de plomo)',
        materialsUsed: ['Láminas de plomo corroídas con vinagre (carbonato básico de plomo)', 'Grasa o miel'],
        historicalPreparation: 'Maceración de tiras de plomo sobre vapores de vinagre durante semanas para raspar el polvo blanco y mezclarlo en pasta.',
        attributedUse: 'Creencia y moda documentada: lograr la palidez asociada al estatus social en sectores patricios y disimular imperfecciones.',
        historicalContext: 'Textos clásicos como los de Plinio el Viejo y Marcial mencionan el uso de cerussa (carbonato básico de plomo) como cosmético blanqueador pese a conocerse su toxicidad.',
        isHarmful: true,
        deltaState: { irritation: 45, barrierHealth: -35, hyperpigmentation: 25 },
        dangerDetail: 'Provocaba dermatitis de contacto tóxica, ulceración cutánea y riesgo de saturnismo crónico.',
        explanation: 'Evidencia actual: la cerussa es carbonato básico de plomo, un compuesto altamente tóxico que lesiona el tejido cutáneo y envenena el organismo.',
        liquidColor: '#DC2626',
      },
      {
        id: 'roma_pepino_leche',
        name: 'Cataplasma de pulpa de pepino y leche fresca',
        materialsUsed: ['Pulpa triturada de pepino fresco', 'Leche de cabra u oveja'],
        historicalPreparation: 'Machacado frío en mortero de piedra aplicado sobre el rostro tras la exposición al calor.',
        attributedUse: 'Uso atribuido en la época: refrescar la piel acalorada y devolver suavidad tras el baño o el sol.',
        historicalContext: 'Las mascarillas con ingredientes vegetales frescos, harina de legumbres y leche (como las descritas por Ovidio o en relatos sobre baños de leche atribuidos a Popea) buscaban refrescar y suavizar.',
        isHarmful: false,
        deltaState: { hydration: 25, irritation: -20, barrierHealth: 10 },
        explanation: 'Evidencia actual: la alta proporción de agua del pepino proporciona un alivio refrescante pasajero y los lípidos lácteos suavizan superficialmente, sin efectos terapéuticos profundos.',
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
        question: '¿Cómo funcionaba correctamente la limpieza en las termas romanas con aceite de oliva y estrígil?',
        options: [
          'El estrígil debía usarse en seco sobre la arena para raspar toda la epidermis',
          'El aceite quemaba químicamente las glándulas sebáceas',
          'Solo servía para abrir los poros permanentemente con hierro afilado',
          'Los lípidos del aceite disolvían sudor y sebo oxidado, y el estrígil romo los retiraba con suavidad sin dañar la piel',
        ],
        correctIndex: 3,
        explanation: 'Por afinidad lipídica, el aceite emulsionaba la suciedad liposoluble y el estrígil de borde romo, usado suavemente sobre piel aceitada, resultaba higiénico y no perjudicial.',
      },
      {
        question: '¿Qué compuesto tóxico contenía la "Cerussa" empleada como blanqueador en Roma?',
        options: [
          'Talco mineral calcinado y agua de manantial',
          'Carbonato básico de plomo (albayalde)',
          'Almidón de trigo fermentado con miel',
          'Óxido de zinc purificado de grado cosmético',
        ],
        correctIndex: 1,
        explanation: 'La cerussa era carbonato básico de plomo, una sustancia altamente tóxica responsable de lesiones cutáneas e intoxicación crónica (saturnismo).',
      },
      {
        question: '¿Qué efecto realista aportaba una cataplasma de pepino fresco y leche?',
        options: [
          'Bloquear por completo la radiación solar UVA y UVB',
          'Estimular la regeneración profunda de la dermis en una sola aplicación',
          'Alivio refrescante temporal gracias al agua del pepino y suavidad superficial por los lípidos lácteos',
          'Aumentar de forma permanente la producción sebácea',
        ],
        correctIndex: 2,
        explanation: 'El contenido acuoso del pepino ofrece enfriamiento evaporativo pasajero y los lípidos de la leche suavizan temporalmente la superficie del estrato córneo.',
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
        name: 'Cerusa veneciana (Albayalde con vinagre destilado)',
        materialsUsed: ['Carbonato básico de plomo (albayalde)', 'Vinagre destilado', 'Clara de huevo o aceite'],
        historicalPreparation: 'Pasta espesa molida en piedra y aplicada en capas sobre rostro y escote para lograr una palidez uniforme.',
        attributedUse: 'Creencia y moda cortesana: exhibir un rostro muy blanco como símbolo de estatus y disimular secuelas cutáneas.',
        historicalContext: 'El uso de albayalde o cerusa con plomo está documentado en cortes europeas del siglo XVI para blanquear el rostro, agravándose cuando se retocaba en capas frecuentes sobre la piel irritada. No obstante, la atribución popular del uso personal de maquillaje con cerusa por Isabel I es debatida por los historiadores y no está demostrada por evidencia directa concluyente: retratos estilizados y leyendas posteriores no constituyen prueba definitiva.',
        isHarmful: true,
        deltaState: { irritation: 60, barrierHealth: -50, hyperpigmentation: 35 },
        dangerDetail: 'Irritaba y erosionaba la epidermis, provocando lesiones que a menudo se cubrían con más pasta de plomo.',
        explanation: 'Evidencia actual: los compuestos de plomo resultan citotóxicos y neurotóxicos; el uso repetido lesionaba el tejido cutáneo y producía saturnismo sistémico.',
        liquidColor: '#991B1B',
      },
      {
        id: 'ren_vinagre_azufre',
        name: 'Loción de vinagre fuerte y flor de azufre',
        materialsUsed: ['Vinagre fuerte de vino', 'Flor de azufre sublimada'],
        historicalPreparation: 'Mezcla agitada en suspensión dentro de un frasco de botica (el azufre elemental no se disuelve directamente en vinagre ni agua), aplicada con paño sobre manchas y pústulas.',
        attributedUse: 'Creencia de la época: "quemar" pecas y secar granos mediante astringencia extrema.',
        historicalContext: 'Recetarios de botica y libros de secretos proponían mezclas o suspensiones ácidas fuertes con flor de azufre para atenuar pecas y granos.',
        isHarmful: true,
        deltaState: { irritation: 40, barrierHealth: -30, blemishes: -15 },
        dangerDetail: 'La acidez elevada sin tampón ni control de pH irritaba el estrato córneo con ardor y descamación.',
        explanation: 'Evidencia actual: el azufre elemental no es soluble en agua ni se disuelve en vinagre, por lo que forma una suspensión; además, el ácido acético fuerte sin amortiguar ni control de pH altera el manto ácido y puede provocar dermatitis irritativa o quemadura química superficial.',
        liquidColor: '#D97706',
      },
      {
        id: 'ren_clara_huevo',
        name: 'Glaseado facial de clara de huevo batida',
        materialsUsed: ['Clara de huevo fresca batida'],
        historicalPreparation: 'Batido ligero aplicado con brocha fina sobre el rostro hasta formar una película seca.',
        attributedUse: 'Creencia de la época: alisar arrugas y dar brillo terso como acabado cortesano.',
        historicalContext: 'Se dejaba secar en superficie para lograr un efecto tensor momentáneo antes de recepciones o sobre cosméticos.',
        isHarmful: false,
        deltaState: { oiliness: -15, hydration: -5 },
        explanation: 'Evidencia actual: la albúmina forma un film tensor físico y pasajero al evaporarse el agua, pero no regenera colágeno ni trata arrugas reales.',
        liquidColor: '#FEF08A',
      },
      {
        id: 'ren_agua_rosas',
        name: 'Destilado botánico de agua de rosas y saúco',
        materialsUsed: ['Pétalos de rosa', 'Flores de saúco', 'Agua aromática destilada al vapor'],
        historicalPreparation: 'Reconstrucción educativa inspirada en la botica renacentista: destilación al vapor en alambique de cobre para recoger un agua aromática floral destinada a refrescar el rostro.',
        attributedUse: 'Práctica de la época y reconstrucción educativa: usar aguas florales (como agua de rosas o de saúco) para uso cosmético refrescante y limpieza ligera con paños; esta combinación exacta recrea recetas boticarias.',
        historicalContext: 'Lejos de una ausencia total de higiene, en el Renacimiento eran habituales el aseo con paños de lino limpios y aguas aromáticas destiladas; no obstante, destilar en alambique no volvía estéril ni desinfectante al hidrolato sin conservación adecuada.',
        isHarmful: false,
        deltaState: { hydration: 20, irritation: -15, barrierHealth: 10 },
        explanation: 'Evidencia actual: un agua aromática destilada aporta uso cosmético refrescante suave, pero el simple hecho de destilarla no garantiza esterilidad microbiológica ni confiere actividad antimicrobiana o desinfectante demostrada.',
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
        question: '¿Qué práctica cortesana agravaba el daño cutáneo provocado por la cerusa veneciana en el siglo XVI?',
        options: [
          'Que las leyes reales prohibían destilar agua de rosas en boticas',
          'Reaplicar capas sucesivas de pasta con plomo sobre piel ya irritada, mientras la medicina humoral desaconsejaba baños calientes',
          'Que la cerusa contenía demasiada vitamina C estabilizada',
          'Que la clara de huevo neutralizaba el plomo convirtiéndolo en colágeno',
        ],
        correctIndex: 1,
        explanation: 'Aunque existían rutinas de limpieza con paños e hidrolatos, el uso continuado y superpuesto de albayalde de plomo sobre lesiones ocultaba y agravaba la toxicidad.',
      },
      {
        question: '¿Qué efecto real producía el glaseado facial de clara de huevo?',
        options: [
          'Estimulaba la síntesis profunda de elastina dérmica',
          'Protegía frente a los metales pesados absorbiendo el plomo',
          'Aclaraba permanentemente las manchas solares',
          'Un efecto tensor puramente físico y pasajero al secarse la albúmina en superficie',
        ],
        correctIndex: 3,
        explanation: 'Al evaporarse el agua, las proteínas de la clara se contraen levemente dando sensación de tersura temporal sin modificar la dermis.',
      },
      {
        question: '¿Qué ocurría con el manto protector de la piel al aplicar vinagre fuerte sin diluir ni amortiguar?',
        options: [
          'El pH caía en exceso, irritando el estrato córneo y dañando la función barrera',
          'El pH subía a un rango alcalino extremo superior a pH 12',
          'El manto ácido se reforzaba de manera inmediata e inocua',
          'El vinagre actuaba exactamente igual que una emulsión de ceramidas',
        ],
        correctIndex: 0,
        explanation: 'El ácido acético sin control de pH resulta demasiado ácido para el rostro y desestabiliza las proteínas y lípidos del estrato córneo.',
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
        name: 'Crema Tho-Radia con Radio y Torio (1930s)',
        materialsUsed: ['Bromuro de radio', 'Cloruro de torio', 'Base grasa cosmética'],
        historicalPreparation: 'Fabricación industrial en laboratorio farmacéutico comercializada en tarros de botica como crema de lujo.',
        attributedUse: 'Creencia comercial de la época: aprovechar la supuesta "energía radiactiva" para estimular y dar luminosidad.',
        historicalContext: 'Comercializada en Francia en los años 30 aprovechando la fascinación por el radio antes de consolidarse las prohibiciones regulatorias.',
        isHarmful: true,
        deltaState: { irritation: 70, barrierHealth: -60, hyperpigmentation: 40 },
        dangerDetail: 'La radiación ionizante dañaba el ADN celular, con riesgo de radiodermitis, necrosis tisular y cáncer.',
        explanation: 'Evidencia actual: las sustancias radiactivas rompen el ADN celular mediante radiación ionizante; su uso en cosmética está estrictamente prohibido.',
        liquidColor: '#84CC16',
      },
      {
        id: 's20_aceite_bronceador',
        name: 'Aceite de coco con yodo sin SPF (1970s)',
        materialsUsed: ['Aceite mineral o de coco', 'Gotas de tintura de yodo', 'Sin filtros UV'],
        historicalPreparation: 'Mezcla líquida en botella transparente aplicada directamente en la playa bajo sol intenso.',
        attributedUse: 'Moda y creencia de la época: acelerar un bronceado oscuro como símbolo estético veraniego.',
        historicalContext: 'Durante décadas se emplearon aceites bronceadores sin filtros UV efectivos, favoreciendo la exposición solar prolongada sin fotoprotección.',
        isHarmful: true,
        deltaState: { hyperpigmentation: 50, irritation: 40, barrierHealth: -30, hydration: -30 },
        dangerDetail: 'Favorecía quemaduras solares agudas, degradación del colágeno y daño genético acumulativo.',
        explanation: 'Evidencia actual: un aceite sin filtros UV no bloquea UVA ni UVB y puede agravar el daño solar, acelerando el fotoenvejecimiento y aumentando el riesgo de cáncer cutáneo.',
        liquidColor: '#B45309',
      },
      {
        id: 's20_cold_cream',
        name: 'Cold Cream clásica de hidrocarburos purificados (1950s)',
        materialsUsed: ['Petrolato purificado grado USP', 'Cera de abejas', 'Agua purificada y bórax'],
        historicalPreparation: 'Emulsión estable de agua en aceite batida industrialmente para textura homogénea y larga duración.',
        attributedUse: 'Uso documentado del período: retirar el maquillaje espeso y proteger del aire frío.',
        historicalContext: 'Emulsión de agua en aceite con petrolato purificado y ceras que dominó los tocadores del siglo XX.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 25, oiliness: 20 },
        explanation: 'Evidencia actual: el petrolato altamente refinado de grado cosmético/farmacéutico es un oclusivo estable que reduce eficazmente la pérdida transepidérmica de agua.',
        liquidColor: '#38BDF8',
      },
      {
        id: 's20_retinoides_inicial',
        name: 'Primeros tratamientos con Ácido Retinoico (Tretinoína, 1970s)',
        materialsUsed: ['Ácido retinoico (tretinoína) de prescripción médica', 'Vehículo crema o gel estabilizado'],
        historicalPreparation: 'Síntesis química controlada y dosificación clínica estudiada en ensayos dermatológicos.',
        attributedUse: 'Uso documentado del período: tratamiento médico pionero del acné vulgar regulando la queratinización folicular.',
        historicalContext: 'Investigadores como Albert Kligman y James Fulton demostraron en los años 60 y 70 la eficacia de la tretinoína tópica en el acné y posteriormente en el fotodaño.',
        isHarmful: false,
        deltaState: { blemishes: -40, hyperpigmentation: -25, irritation: 20, barrierHealth: -10 },
        explanation: 'Evidencia actual: actúa sobre receptores nucleares RAR normalizando la renovación celular; requiere prescripción o adaptación gradual y fotoprotección.',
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
        question: '¿Qué riesgo real implicaban las cremas comerciales con radio o torio en la década de 1930?',
        options: [
          'Solo producían una ligera sequedad superficial sin efectos profundos',
          'Aumentaban la protección frente al sol gracias a su luminiscencia',
          'Exponían a radiación ionizante capaz de dañar el ADN celular y provocar lesiones graves',
          'Inmunizaban permanentemente a los folículos frente al acné',
        ],
        correctIndex: 2,
        explanation: 'Las sales radiactivas emitían radiación ionizante capaz de provocar mutaciones en el ADN, radiodermitis y neoplasias.',
      },
      {
        question: '¿Por qué aplicar aceites sin filtros SPF para broncearse en los años 70 resultaba tan perjudicial?',
        options: [
          'Porque no bloqueaba los rayos UVA/UVB, favoreciendo quemaduras, degradación del colágeno y daño en el ADN',
          'Porque el aceite mineral contenía altos niveles de plomo tóxico',
          'Porque enfriaba la epidermis por debajo de su temperatura fisiológica',
          'Porque el yodo neutralizaba por completo la vitamina D',
        ],
        correctIndex: 0,
        explanation: 'La radiación UV no filtrada induce radicales libres y dímeros de timina en el ADN, acelerando el fotoenvejecimiento y el riesgo de melanoma.',
      },
      {
        question: '¿Cuál fue el hito científico de introducir la tretinoína (ácido retinoico) en dermatología?',
        options: [
          'Demostró que los metales pesados podían sustituirse por agua de rosas',
          'Sustituyó para siempre la necesidad de fotoprotección diurna',
          'Confirmó que los aceites oclusivos son tóxicos para cualquier piel',
          'Mostró mediante estudios clínicos que una molécula tópica actúa sobre receptores nucleares para modular el acné y la renovación epidérmica',
        ],
        correctIndex: 3,
        explanation: 'La tretinoína marcó el paso de remedios empíricos a moléculas con mecanismo receptorial demostrado en ensayos dermatológicos.',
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
        name: 'Fotoprotector solar SPF 50+ de amplio espectro (UVA/UVB)',
        materialsUsed: ['Filtros UV fotoestables UVA/UVB', 'Emulsión filmógena resistente'],
        historicalPreparation: 'Formulación testada in vivo (norma ISO) para formar una película protectora uniforme a dosis adecuada.',
        attributedUse: 'Uso clínico actual: ayudar a prevenir quemaduras, fotoenvejecimiento, manchas solares y daño celular por UV.',
        historicalContext: 'La piedra angular de la prevención dermatológica frente a la radiación solar.',
        isHarmful: false,
        deltaState: { hyperpigmentation: -30, barrierHealth: 30, irritation: -15 },
        explanation: 'Evidencia actual: absorbe y dispersa radiación UVA/UVB antes de que dañe el ADN o degrade el colágeno dérmico, complementando sombra y ropa.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'act_ceramidas_lipidos',
        name: 'Emulsión biomimética de Ceramidas (Ratio 3:1:1)',
        materialsUsed: ['Ceramidas NP/AP/EOP', 'Colesterol', 'Ácidos grasos libres'],
        historicalPreparation: 'Emulsión laminar formulada en proporción fisiológica para imitar el cemento intercelular del estrato córneo.',
        attributedUse: 'Uso clínico actual: apoyar la restauración de la barrera cutánea y aliviar sequedad o sensibilidad.',
        historicalContext: 'Formulada en proporciones fisiológicas que reproducen los lípidos intercelulares del estrato córneo.',
        isHarmful: false,
        deltaState: { barrierHealth: 45, hydration: 35, irritation: -25 },
        explanation: 'Evidencia actual: se integra en la organización lipídica del estrato córneo, disminuyendo la pérdida transepidérmica de agua y la reactividad.',
        liquidColor: '#10B981',
      },
      {
        id: 'act_niacinamida_ha',
        name: 'Sérum de Niacinamida al 5% con Ácido Hialurónico',
        materialsUsed: ['Niacinamida (Vitamina B3) 5%', 'Ácido Hialurónico multimolecular', 'Vehículo pH 5.5'],
        historicalPreparation: 'Sérum hidrosoluble estabilizado a pH fisiológico compatible con la barrera y el microbioma cutáneo.',
        attributedUse: 'Función cosmética actual: hidratar en superficie, apoyar la función barrera y moderar el exceso de brillo sebáceo.',
        historicalContext: 'Combinación ampliamente estudiada para hidratación superficial, soporte de barrera y regulación suave del sebo.',
        isHarmful: false,
        deltaState: { hydration: 40, blemishes: -25, oiliness: -20, barrierHealth: 20 },
        explanation: 'Evidencia actual: la niacinamida al 2–5 % favorece la síntesis de ceramidas con buena tolerancia y el ácido hialurónico retiene agua en el estrato córneo.',
        liquidColor: '#0EA5E9',
      },
      {
        id: 'act_sobreexfoliacion_viral',
        name: 'Cóctel viral casero de 3 ácidos exfoliantes diarios sin SPF',
        materialsUsed: ['Múltiples peelings ácidos AHA/BHA superpuestos a diario', 'Ausencia de protección solar'],
        historicalPreparation: 'Uso empírico sin pauta profesional combinando ácidos concentrados cada noche por tendencia viral.',
        attributedUse: 'Uso atribuido en tendencia viral actual: pensar que "si arde es que funciona" y que exfoliar a diario acelera los resultados.',
        historicalContext: 'Una de las causas frecuentes de consulta actual es la irritación por combinar peelings intensos sin descanso ni fotoprotección.',
        isHarmful: true,
        deltaState: { irritation: 65, barrierHealth: -55, hyperpigmentation: 30 },
        dangerDetail: 'La sobreexfoliación deteriora la función barrera, produciendo escozor, eritema persistente e hiperpigmentación post-inflamatoria.',
        explanation: 'Evidencia actual: exfoliar en exceso desestructura el estrato córneo y deja la piel más vulnerable ante la radiación UV, los irritantes y la deshidratación.',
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
        question: '¿Por qué la fotoprotección diaria es la medida preventiva más respaldada frente al fotoenvejecimiento?',
        options: [
          'Porque sella los poros permanentemente impidiendo la producción de sebo',
          'Porque reduce la dosis de radiación UV que llega a la piel, ayudando a prevenir la degradación del colágeno y el daño celular',
          'Porque sustituye por completo la necesidad de beber agua o hidratar la barrera',
          'Porque elimina todas las manchas dérmicas profundas en un solo día',
        ],
        correctIndex: 1,
        explanation: 'La exposición UV acumulada es el principal factor externo del fotoenvejecimiento; reducir esa dosis con SPF, sombra y ropa protege el colágeno y el ADN.',
      },
      {
        question: '¿Qué función cumplen las ceramidas en el estrato córneo?',
        options: [
          'Son ácidos exfoliantes que disuelven los corneocitos',
          'Son pigmentos antioxidantes producidos por los melanocitos',
          'Son lípidos clave que actúan como cemento intercelular para limitar la pérdida de agua y proteger frente a irritantes',
          'Son bacterias comensales encargadas de digerir el sebo',
        ],
        correctIndex: 2,
        explanation: 'Las ceramidas representan en torno al 50 % en peso de los lípidos del estrato córneo y son esenciales para la cohesión de la barrera cutánea.',
      },
      {
        question: '¿Cuál es el riesgo principal de superponer varios ácidos exfoliantes concentrados todos los días?',
        options: [
          'Deteriorar la barrera cutánea, favoreciendo dermatitis irritativa, deshidratación y mayor sensibilidad solar',
          'Volver la epidermis impermeable de por vida frente a cualquier cosmético',
          'Acelerar indefinidamente la síntesis saludable de colágeno sin irritación',
          'Neutralizar por completo las bacterias benéficas convirtiéndolas en ceramidas',
        ],
        correctIndex: 0,
        explanation: 'Exfoliar por encima de la capacidad de recuperación de la piel altera el estrato córneo e induce inflamación y mayor vulnerabilidad al sol.',
      },
    ],
  },
];

// ----------------- MODERN MYTHS -----------------
export interface ModernMyth {
  id: string;
  title: string;
  ingredient: string;
  claim: string;
  isReal: boolean;
  deltaState: Partial<SkinState>;
  reactionDescription: string;
  scientificExplanation: string;
  curiousFact: string;
  safeReplacement: {
    ingredient: string;
    why: string;
    step: string;
    recoveryDelta: Partial<SkinState>;
  };
}

export const MODERN_MYTHS: ModernMyth[] = [
  {
    id: 'mito_limon',
    title: 'Jugo de limón directo para "aclarar manchas y secar granos"',
    ingredient: 'Jugo de limón natural',
    claim: 'Afirma que el ácido cítrico aclara pecas al instante y seca cualquier imperfección de la noche a la mañana.',
    isReal: false,
    deltaState: { irritation: 60, barrierHealth: -40, hyperpigmentation: 45, hydration: -30 },
    reactionDescription: 'Irritación ácida inmediata, eritema y riesgo de fitofotodermatitis grave ante la luz del sol.',
    scientificExplanation: 'El limón tiene un pH cercano a 2.0 (aproximadamente 1000 veces más ácido en concentración de H+ que el pH cutáneo ~5.0) y contiene furocumarinas (psoralenos). Con la luz UV, estas moléculas reaccionan fotoquímicamente dañando células epidérmicas y causando inflamación y manchas oscuras persistentes.',
    curiousFact: 'La llamada "dermatitis del margarita" es una fitofotodermatitis descrita en la literatura médica cuando el jugo de cítricos entra en contacto con la piel bajo el sol.',
    safeReplacement: {
      ingredient: 'Vitamina C estabilizada o Ácido Azelaico al 10%',
      why: 'Formulados a un pH seguro y sin furocumarinas, ayudan a regular el tono sin provocar fotosensibilidad ni irritación ácida extrema.',
      step: 'Sérum en la mañana antes de la hidratante y el protector solar.',
      recoveryDelta: { irritation: -24, barrierHealth: 18, hyperpigmentation: -16, hydration: 14 },
    },
  },
  {
    id: 'mito_tomate',
    title: 'Tomate en la cara para "cerrar los poros"',
    ingredient: 'Pulpa de tomate crudo',
    claim: 'Asegura que frotar medio tomate fresco encoge los poros y elimina el exceso de grasa por completo.',
    isReal: false,
    deltaState: { irritation: 45, barrierHealth: -25, blemishes: 15 },
    reactionDescription: 'Escozor, enrojecimiento reactivo y sequedad irritativa en pieles sensibles.',
    scientificExplanation: 'Los poros no tienen fibras musculares para "abrirse o cerrarse". El tomate crudo aporta ácidos orgánicos (cítrico y málico) sin tampón cosmético y aminas biógenas que pueden irritar o sensibilizar la piel; además, dentro de las solanáceas sus glicoalcaloides propios son la alfa-tomatina y la alfa-dehidrotomatina (concentrados sobre todo en hojas, tallos y fruto verde inmaduro, muy escasos en el tomate rojo maduro), distintos de los de la papa (alfa-solanina y alfa-chaconina) y la berenjena (principalmente alfa-solamargina y alfa-solasonina).',
    curiousFact: 'El aspecto visual de los poros mejora cuando están libres de sebo oxidado y la piel mantiene buena hidratación y colágeno, no por "cerrarlos" con alimentos ácidos.',
    safeReplacement: {
      ingredient: 'Niacinamida (Vitamina B3) al 5%',
      why: 'Ayuda a moderar el sebo superficial y reforzar la barrera, mejorando el aspecto uniforme de la textura cutánea.',
      step: 'Sérum ligero en rutina AM o PM.',
      recoveryDelta: { irritation: -20, barrierHealth: 14, blemishes: -8, oiliness: -10 },
    },
  },
  {
    id: 'mito_pasta_dental',
    title: 'Pasta de dientes sobre la espinilla para "secarla mientras duermes"',
    ingredient: 'Pasta dental convencional',
    claim: 'El clásico truco casero que promete desaparecer un barro inflamado en una sola noche.',
    isReal: false,
    deltaState: { irritation: 55, barrierHealth: -35, hyperpigmentation: 35 },
    reactionDescription: 'Irritación perilesional intensa, descamación y riesgo de mancha oscura post-inflamatoria (HPI).',
    scientificExplanation: 'La pasta dental está formulada para el esmalte dental e incluye abrasivos (sílice, carbonato cálcico), mentol, aromas y tensioactivos como el laurilsulfato de sodio (SLS). Sobre la epidermis inflamada provoca irritación química que favorece manchas post-inflamatorias.',
    curiousFact: 'El aparente "secado" del grano suele ser deshidratación e inflamación superficial de la piel circundante, no resolución del acné.',
    safeReplacement: {
      ingredient: 'Peróxido de Benzoilo al 2.5% o Parches hidrocoloides',
      why: 'El peróxido reduce C. acnes en dosis formuladas para la piel y el parche hidrocoloide absorbe el exudado protegiendo la lesión del roce.',
      step: 'Tratamiento puntual nocturno solo sobre la lesión.',
      recoveryDelta: { irritation: -22, barrierHealth: 16, hyperpigmentation: -12, blemishes: -12 },
    },
  },
  {
    id: 'mito_bicarbonato',
    title: 'Bicarbonato de sodio como exfoliante "purificante"',
    ingredient: 'Polvo de bicarbonato de sodio',
    claim: 'Promueve frotar bicarbonato mezclado con agua para "desincrustar impurezas y puntos negros de raíz".',
    isReal: false,
    deltaState: { irritation: 50, barrierHealth: -50, hydration: -35, blemishes: 20 },
    reactionDescription: 'Alteración rápida del manto ácido, tirantez, escozor y sequedad con descamación.',
    scientificExplanation: 'El bicarbonato en solución tiene un pH alcalino cercano a 8.5–9.0. El estrato córneo necesita un pH ligeramente ácido (~4.7–5.5) para la actividad óptima de enzimas que procesan y organizan los lípidos de barrera; alcalinizarlo y frotar granos cristalinos daña esa organización protectora.',
    curiousFact: 'Un pH demasiado alcalino reduce la actividad de enzimas como la beta-glucocerebrosidasa, que hidroliza glucosilceramidas para formar ceramidas y participa en la organización de los lípidos de la barrera del estrato córneo.',
    safeReplacement: {
      ingredient: 'Ácido Salicílico (BHA) al 1% - 2%',
      why: 'Es liposoluble y ayuda a desobstruir el poro dentro de un vehículo formulado a pH biocompatible (~3.5–4.0).',
      step: 'Exfoliante químico líquido 2 a 3 veces por semana en la noche.',
      recoveryDelta: { irritation: -20, barrierHealth: 22, hydration: 14, blemishes: -10 },
    },
  },
  {
    id: 'mito_arroz_casero',
    title: 'Crema casera de arroz hervido como "máscara de porcelana"',
    ingredient: 'Puré de arroz casero con leche',
    claim: 'Se viralizó como receta milenaria capaz de borrar arrugas y dar piel de porcelana en 3 días.',
    isReal: false,
    deltaState: { blemishes: 25, irritation: 15, barrierHealth: -10 },
    reactionDescription: 'Película oclusiva pegajosa en superficie, pesadez y riesgo de brotes o irritación si fermenta sin control.',
    scientificExplanation: 'Los polímeros de almidón del arroz hervido tienen un peso molecular muy alto y quedan sobre la superficie sin penetrar la epidermis. Además, los preparados caseros acuosos sin conservantes ni higiene estéril pueden contaminarse microbianamente en poco tiempo.',
    curiousFact: 'La cosmética formulada con derivados de arroz emplea extractos filtrados, ácido ferúlico o fermentos purificados en condiciones estériles y con conservantes seguros.',
    safeReplacement: {
      ingredient: 'Extracto fermentado de arroz purificado o Ácido Fítico',
      why: 'Formulados de manera estable y microbiológicamente segura, aportan humectantes y antioxidantes ligeros de acción superficial.',
      step: 'Esencia o tónico hidratante tras la limpieza.',
      recoveryDelta: { blemishes: -12, irritation: -8, barrierHealth: 6, hydration: 12 },
    },
  },
  {
    id: 'mito_azucar_friccion',
    title: 'Exfoliante casero de azúcar y café para el rostro',
    ingredient: 'Granos de azúcar morena y café molido',
    claim: 'Promete dejar la piel suave como terciopelo retirando toda la piel muerta a pura fricción.',
    isReal: false,
    deltaState: { irritation: 40, barrierHealth: -35, hyperpigmentation: 20 },
    reactionDescription: 'Micro-abrasiones superficiales en el estrato córneo, enrojecimiento por roce y mayor sequedad.',
    scientificExplanation: 'Los cristales de azúcar y los restos de café molido tienen geometría irregular con aristas que friccionan de forma desigual los corneocitos del rostro, sensibilizando la piel y aumentando la pérdida transepidérmica de agua.',
    curiousFact: 'Incluso en formulaciones físicas comerciales se prefieren partículas esféricas suaves o alternativas químicas suaves (AHA/PHA) en lugar de granos angulosos en el rostro.',
    safeReplacement: {
      ingredient: 'Ácido Láctico al 5% o Gluconolactona (PHA)',
      why: 'Facilitan la renovación celular de forma uniforme y humectante sin fricción mecánica agresiva.',
      step: 'Tratamiento exfoliante suave 1 o 2 noches por semana.',
      recoveryDelta: { irritation: -18, barrierHealth: 16, hyperpigmentation: -8, hydration: 10 },
    },
  },
];

export const MYTHS_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question:
      '¿Por qué aplicar jugo de limón directo sobre el rostro antes de exponerse al sol resulta especialmente riesgoso?',
    options: [
      'Porque su pH alcalino obstruye las glándulas sebáceas de forma irreversible',
      'Porque el almidón cítrico impide la transpiración epidérmica durante días',
      'Porque su pH cercano a 2.0 irrita la barrera y sus furocumarinas reaccionan con la radiación UV causando fitofotodermatitis',
    ],
    correctIndex: 2,
    explanation:
      'El ácido cítrico sin tampón irrita la epidermis y las furocumarinas (psoralenos) del limón inducen reacciones fotoquímicas con luz UV que pueden dejar inflamación e hiperpigmentación persistente.',
  },
  {
    question:
      '¿Qué ocurre realmente en la piel cuando se aplica bicarbonato de sodio o pasta dental convencional como remedio casero?',
    options: [
      'Se altera el pH ácido fisiológico (~4.7–5.5) y la barrera sufre por alcalinidad, abrasivos, mentol o tensioactivos irritantes',
      'Se estimula la producción de ceramidas mediante enzimas activadas a pH 9.0',
      'Se cierran las fibras musculares del poro reduciendo definitivamente el sebo',
    ],
    correctIndex: 0,
    explanation:
      'El bicarbonato (pH ~8.5–9.0) afecta enzimas clave de los lípidos del estrato córneo como la beta-glucocerebrosidasa, mientras que la pasta dental aporta abrasivos, mentol y SLS que favorecen irritación y manchas post-inflamatorias.',
  },
  {
    question:
      '¿Qué reemplazo cosmético respaldado sustituye de forma segura a los exfoliantes de azúcar/café o a la pulpa de tomate crudo?',
    options: [
      'Frotar sal marina gruesa con leche fermentada sin conservantes',
      'Emplear activos formulados a pH biocompatible como Ácido Láctico al 5% (AHA/PHA) o Niacinamida al 5%',
      'Superponer tres ácidos exfoliantes diarios sin protector solar para acelerar resultados',
    ],
    correctIndex: 1,
    explanation:
      'El ácido láctico o los PHA renuevan de manera uniforme sin micro-abrasiones mecánicas, y la niacinamida al 5% ayuda a moderar el sebo superficial y reforzar la barrera con buena tolerancia.',
  },
];
