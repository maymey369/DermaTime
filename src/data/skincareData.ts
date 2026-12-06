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
    description: 'Moléculas queratolíticas (AHA, BHA, Dicarboxílicos) que disuelven células muertas y destapan poros.',
  },
  retinoides: {
    id: 'retinoides',
    name: 'Retinoides',
    icon: '🌙',
    colorHex: '#8B5CF6',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-300',
    badgeText: 'text-purple-600',
    description: 'Derivados de la vitamina A que aceleran la regeneración celular y estimulan colágeno.',
  },
  antioxidantes: {
    id: 'antioxidantes',
    name: 'Antioxidantes',
    icon: '☀️',
    colorHex: '#F59E0B',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
    badgeText: 'text-amber-600',
    description: 'Donadores de electrones que neutralizan radicales libres provocados por sol y polución.',
  },
  hidratantes: {
    id: 'hidratantes',
    name: 'Hidratantes y Humectantes',
    icon: '💧',
    colorHex: '#0EA5E9',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-300',
    badgeText: 'text-sky-600',
    description: 'Moléculas hidrófilas capaces de atraer y fijar agua en el estrato córneo.',
  },
  barrera: {
    id: 'barrera',
    name: 'Reparadores de Barrera',
    icon: '🛡️',
    colorHex: '#10B981',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    badgeText: 'text-emerald-600',
    description: 'Lípidos biomiméticos y vitaminas reparadoras que refuerzan el manto protector.',
  },
  filtros: {
    id: 'filtros',
    name: 'Filtros Solares UV',
    icon: '⛱️',
    colorHex: '#D97706',
    badgeBg: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    badgeText: 'text-yellow-600',
    description: 'Filtros orgánicos y minerales que absorben o reflejan la radiación ultravioleta UVA y UVB.',
  },
  antiacne: {
    id: 'antiacne',
    name: 'Antiacné y Antimicrobianos',
    icon: '🔬',
    colorHex: '#EF4444',
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-300',
    badgeText: 'text-rose-600',
    description: 'Principios activos dirigidos a frenar Cutibacterium acnes y regular la hiperqueratosis folicular.',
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
    whatItDoes: 'Exfolia la superficie de la piel disolviendo el "cemento" entre células muertas, aportando luminosidad inmediata y reduciendo manchas.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Normal', 'Fotoenvejecida'],
    incompatibleWith: 'Retinol, Retinal, Peróxido de Benzoilo en la misma sesión.',
    incompatibilityReason: 'Al tener un peso molecular diminuto penetra rápido; sumado a otro renovador fuerte causa descamación dolorosa y quemadura química.',
    curiousFact: 'Se extrae naturalmente de la caña de azúcar y es el alfahidroxiácido con la molécula más pequeña que existe en cosmética (76 Daltons).',
    chemicalRole: 'Debilita los desmosomas entre corneocitos envejecidos a pH 3.5.',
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
    whatItDoes: 'Penetra dentro de los poros llenos de grasa, disuelve los tapones de sebo y queratina y tiene acción antiinflamatoria.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Propensa a Acné'],
    incompatibleWith: 'Retinol clásico y otros ácidos fuertes en la misma aplicación.',
    incompatibilityReason: 'La exfoliación profunda combinada agota el sebo esencial y produce sequedad reactiva con efecto rebote.',
    curiousFact: 'Proviene históricamente de la corteza del sauce blanco (Salix alba); es pariente directo de la aspirina.',
    chemicalRole: 'Betahidroxiácido liposoluble queratolítico que licúa los comedones.',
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
    whatItDoes: 'Exfolia con extrema suavidad mientras atrae humedad a la piel, ideal para pieles que no toleran el glicólico.',
    recommendedSkinTypes: ['Seca', 'Sensible', 'Deshidratada'],
    incompatibleWith: 'Peelings concentrados simultáneos.',
    incompatibilityReason: 'Innecesaria sobre-exfoliación que anula su ventaja humectante.',
    curiousFact: 'Era el activo secreto de los famosos baños de leche de burra de Cleopatra en el Nilo.',
    chemicalRole: 'AHA hidrófilo de molécula intermedia con propiedades del Factor Natural de Hidratación (NMF).',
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
    whatItDoes: 'Aclara marcas oscuras post-acné, reduce rojeces difusas de la rosácea y calma la bacteria del acné.',
    recommendedSkinTypes: ['Sensible', 'Grasa', 'Con Rosácea', 'Con Manchas'],
    incompatibleWith: 'Muy compatible; evitar únicamente con alcoholes desnaturalizados puros.',
    incompatibilityReason: 'Es uno de los ácidos más biocompatibles y gentiles de la dermatología moderna.',
    curiousFact: 'Es sintetizado naturalmente por la levadura Malassezia furfur que vive en nuestro propio microbioma de la piel.',
    chemicalRole: 'Ácido dicarboxílico inhibidor de la tirosinasa y mediador antiinflamatorio.',
    deltaBenefit: { irritation: -25, hyperpigmentation: -30, blemishes: -20, barrierHealth: 15 },
    liquidColor: '#F472B6',
  },

  // 2. RETINOIDES
  {
    id: 'retinol',
    name: 'Retinol Puro Encapsulado (0.3%)',
    family: 'retinoides',
    stepOrder: 2,
    timing: 'PM',
    level: 'avanzada',
    whatItDoes: 'Reprograma la renovación epidérmica, reduce arrugas finas, unifica el tono y estimula colágeno dérmico.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Madura', 'Con Manchas'],
    incompatibleWith: 'Ácido Glicólico, Ácido Salicílico, Peróxido de Benzoilo en el mismo paso.',
    incompatibilityReason: 'El peróxido oxida el retinol; los ácidos combinados causan descamación severa y dermatitis de contacto.',
    curiousFact: 'Debe convertirse en la piel primero en retinal y luego en ácido retinoico para que las células lo lean.',
    chemicalRole: 'Modulador de transcripción celular a través de receptores nucleares RAR/RXR.',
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
    whatItDoes: 'Actúa hasta 11 veces más rápido que el retinol y tiene propiedades antibacterianas directas contra el acné.',
    recommendedSkinTypes: ['Grasa con acné adulto', 'Fotoenvejecida'],
    incompatibleWith: 'Exfoliantes químicos fuertes en la misma noche.',
    incompatibilityReason: 'Potente recambio queratinocítico que requiere adaptación gradual (skin cycling).',
    curiousFact: 'Tiene un característico color amarillo vibrante natural que no mancha la piel una vez absorbido.',
    chemicalRole: 'Precursor directo a solo un paso metabólico del ácido retinoico activo.',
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
    whatItDoes: 'Retinoide sintético de tercera generación especialmente formulado para desinflamar y prevenir comedones.',
    recommendedSkinTypes: ['Grasa', 'Propensa a Acné Severo'],
    incompatibleWith: 'Ácidos exfoliantes fuertes en la misma noche sin prescripción.',
    incompatibilityReason: 'Puede producir quemadura por retinización si la barrera no está previamente acondicionada.',
    curiousFact: 'A diferencia del retinol, es mucho más estable ante la luz y no se degrada tan rápidamente al contacto con el aire.',
    chemicalRole: 'Retinoide sintético selectivo para receptores RAR-beta y gamma foliculares.',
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
    whatItDoes: 'Neutraliza los radicales libres causados por el sol, estimula la síntesis de colágeno y aporta luminosidad.',
    recommendedSkinTypes: ['Normal', 'Seca', 'Mixta', 'Con manchas'],
    incompatibleWith: 'Peróxido de benzoilo y ácidos a pH muy alcalino.',
    incompatibilityReason: 'El peróxido de benzoilo oxida el ácido ascórbico a color anaranjado inútil perdiendo su valor antioxidante.',
    curiousFact: 'Los seres humanos perdimos la capacidad genética de producir nuestra propia vitamina C hace 60 millones de años.',
    chemicalRole: 'Potente antioxidante donador de electrones cofactor de la prolil-hidroxilasa de colágeno.',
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
    whatItDoes: 'Protege las membranas celulares lipídicas de la oxidación y potencia al doble la eficacia de la vitamina C.',
    recommendedSkinTypes: ['Seca', 'Muy seca', 'Sensible'],
    incompatibleWith: 'Muy compatible con toda la rutina.',
    incompatibilityReason: 'Es un lípido protector universal biocompatible.',
    curiousFact: 'Cuando la vitamina C se agota donando electrones, la vitamina E la "recarga" para que siga protegiendo la piel.',
    chemicalRole: 'Antioxidante lipofílico que frena la peroxidación de lípidos de membrana.',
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
    whatItDoes: 'Multiplica por ocho la estabilidad fotoquímica de las vitaminas C y E contra la radiación UV.',
    recommendedSkinTypes: ['Todas las pieles bajo protector solar'],
    incompatibleWith: 'Vehículos con pH mayor a 5.0.',
    incompatibilityReason: 'Se hidroliza y precipita si el pH del frasco no se mantiene ácido.',
    curiousFact: 'Se encuentra en las paredes celulares de plantas como el salvado de arroz y las semillas de manzana.',
    chemicalRole: 'Estabilizador fenólico de radicales libres que dobla la fotoprotección celular.',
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
    whatItDoes: 'Atrae y retiene agua en superficie y profundidad, rellenando líneas finas de deshidratación.',
    recommendedSkinTypes: ['Todas las pieles sin excepción'],
    incompatibleWith: 'Totalmente compatible con cualquier principio activo.',
    incompatibilityReason: 'Es una molécula endógena idéntica a la que produce nuestro cuerpo.',
    curiousFact: 'Un solo gramo de ácido hialurónico puede almacenar hasta seis litros enteros de agua líquida.',
    chemicalRole: 'Glicosaminoglicano con enorme capacidad osmótica en la matriz extracelular.',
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
    whatItDoes: 'Humectante tradicional insuperable que activa los canales de acuaporinas de la piel para transportar agua.',
    recommendedSkinTypes: ['Seca', 'Agredida', 'Sensible'],
    incompatibleWith: 'Compatible con el 100% de los cosméticos.',
    incompatibilityReason: 'Es un metabolito natural biocompatible fundamental.',
    curiousFact: 'Múltiples ensayos clínicos han demostrado que supera al ácido hialurónico en hidratación duradera profunda.',
    chemicalRole: 'Trihidroxi alcohol de bajo peso molecular que penetra los canales celulares de acuaporina-3.',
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
    whatItDoes: 'Forma parte natural del factor de hidratación (NMF); flexibiliza la piel seca y alivia la tirantez.',
    recommendedSkinTypes: ['Seca', 'Aspera', 'Con descamación'],
    incompatibleWith: 'Ácidos exfoliantes a pH extremo en piel agrietada.',
    incompatibilityReason: 'Puede producir picor transitorio si hay heridas abiertas en el estrato córneo.',
    curiousFact: 'A concentraciones bajas (5%) es un humectante extraordinario; a concentraciones altas (>20%) disuelve callosidades.',
    chemicalRole: 'Molécula osmótica natural que descompone enlaces de hidrógeno en queratinas rígidas.',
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
    whatItDoes: 'Reconstruye el "cemento" entre las células del estrato córneo evitando la pérdida de agua y la entrada de bacterias.',
    recommendedSkinTypes: ['Todas las pieles, imprescindible en piel sensible o irritada'],
    incompatibleWith: 'Totalmente compatible: es el mejor "amortiguador" para calmar cualquier activo fuerte.',
    incompatibilityReason: 'Es el componente mayoritario de la piel sana humana (50% de los lípidos).',
    curiousFact: 'Con la edad y el abuso de jabones agresivos, la piel pierde hasta el 40% de sus ceramidas naturales.',
    chemicalRole: 'Esfingolípidos intercelulares que ensamblan la arquitectura laminar del estrato córneo.',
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
    whatItDoes: 'Estimula la producción de ceramidas propias, regula el sebo, minimiza rojeces y unifica el tono.',
    recommendedSkinTypes: ['Grasa', 'Mixta', 'Sensible', 'Con manchas'],
    incompatibleWith: 'Compatible con casi todo; evitar concentraciones mayores al 10% que irritan.',
    incompatibilityReason: 'Es hidrosoluble, estable a amplio rango de pH y altamente tolerada.',
    curiousFact: 'Fue descubierta al investigar la pelagra en el siglo XX; hoy es la "reina de la versatilidad" dermatológica.',
    chemicalRole: 'Precursor de coenzimas NAD+ y NADH fundamentales para el metabolismo energético celular.',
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
    whatItDoes: 'Alivia quemaduras leves, acelera la cicatrización y desinflama rojeces de forma casi instantánea.',
    recommendedSkinTypes: ['Sensible', 'Irritada', 'Quemada por el sol'],
    incompatibleWith: 'Completamente compatible con todos los ingredientes.',
    incompatibilityReason: 'No interactúa negativamente con ningún activo dermatológico.',
    curiousFact: 'Se convierte en ácido pantoténico al penetrar la piel viva, combustible directo de la proliferación de fibroblastos.',
    chemicalRole: 'Análogo alcohólico del ácido pantoténico, acelerador del recambio epitelial.',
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
    whatItDoes: 'Absorbe los fotones UVA (envejecimiento/manchas) y UVB (quemaduras) antes de que alcancen el ADN celular.',
    recommendedSkinTypes: ['Obligatorio para el 100% de seres humanos'],
    incompatibleWith: 'No mezclar con la crema hidratante en la mano (aplica en capas separadas).',
    incompatibilityReason: 'Mezclarlo altera la formación del film protector homogéneo y reduce el factor SPF real a la mitad.',
    curiousFact: 'Es el cosmético antiedad número 1 del planeta: previene hasta el 80% de las arrugas y manchas futuras.',
    chemicalRole: 'Moléculas con anillos aromáticos que disipan la energía ultravioleta en calor inocuo.',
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
    whatItDoes: 'Filtro inorgánico físico que refleja la radiación y tiene efecto calmante y astringente sobre piel reactiva.',
    recommendedSkinTypes: ['Sensible', 'Piel con Rosácea', 'Bebés y embarazadas'],
    incompatibleWith: 'Compatible en la rutina de día como paso final.',
    incompatibilityReason: 'Es químicamente inerte sobre la superficie dérmica.',
    curiousFact: 'El zinc es también un potente mineral cicatrizante utilizado desde la antigüedad para curar heridas.',
    chemicalRole: 'Semiconductor inorgánico que crea una pantalla reflectante física de amplio espectro.',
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
    whatItDoes: 'Libera oxígeno dentro del poro destruyendo a la bacteria anaerobia Cutibacterium acnes sin crear resistencia bacteriana.',
    recommendedSkinTypes: ['Grasa con Acné Inflamatorio Activo'],
    incompatibleWith: 'Retinol clásico y Vitamina C pura en el mismo momento.',
    incompatibilityReason: 'Es un agente oxidante potente; oxida e inactiva al retinol y al ácido ascórbico mientras irrita la epidermis.',
    curiousFact: 'Las bacterias del acné no pueden desarrollar resistencia al peróxido porque las destruye por estrés oxidativo físico.',
    chemicalRole: 'Generador de radicales libres de oxígeno bactericidas de acción rápida en el canal folicular.',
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
    whatItDoes: 'Seca el exceso de grasa, disminuye la queratinización anormal y reduce la proliferación de microbios y ácaros Demodex.',
    recommendedSkinTypes: ['Grasa con acné o dermatitis seborreica'],
    incompatibleWith: 'Retinoides de alta potencia simultáneos.',
    incompatibilityReason: 'El efecto secante acumulativo produce fisuras en el estrato córneo.',
    curiousFact: 'Se utilizaba en los manantiales termales desde la época de los etruscos y griegos para curar afecciones de la piel.',
    chemicalRole: 'Queratolítico suave y antimicrobiano que reacciona con cisteína para formar sulfuro de hidrógeno.',
    deltaBenefit: { blemishes: -35, oiliness: -35, irritation: 10 },
    liquidColor: '#F87171',
  },
];

// Compatibility rules matrix
export interface IncompatibilityRule {
  ingredients: [string, string];
  conflictType: 'ph_mismatch' | 'over_exfoliation' | 'chemical_oxidation' | 'severe_irritation';
  severity: 'moderada' | 'severa';
  reason: string;
  alternativeSolution: string;
}

export const INCOMPATIBILITY_RULES: IncompatibilityRule[] = [
  {
    ingredients: ['retinol', 'acido_glicolico'],
    conflictType: 'over_exfoliation',
    severity: 'severa',
    reason: 'El ácido glicólico (AHA de molécula pequeña y bajo pH) y el retinol estimulan intensamente la descamación. Usarlos al mismo tiempo rompe el estrato córneo y causa quemaduras por sobre-exfoliación.',
    alternativeSolution: 'Aplica el Ácido Glicólico una noche y el Retinol otra noche diferente (método skin cycling), o usa glicólico solo 1-2 veces por semana.',
  },
  {
    ingredients: ['retinal', 'acido_glicolico'],
    conflictType: 'over_exfoliation',
    severity: 'severa',
    reason: 'El retinaldehído es 11 veces más rápido que el retinol; combinado con ácido glicólico genera dermatitis descamativa aguda.',
    alternativeSolution: 'Separa sus noches de uso: una noche para renovación química y otra para estimulación celular.',
  },
  {
    ingredients: ['retinol', 'acido_salicilico'],
    conflictType: 'severe_irritation',
    severity: 'severa',
    reason: 'Tanto el BHA como el retinol secan y deslipidizan temporalmente la piel. Juntos producen tirantez dolorosa, enrojecimiento y daño a la barrera.',
    alternativeSolution: 'Usa el Ácido Salicílico en la mañana (bajo protector solar) o en días alternos a la noche de retinol.',
  },
  {
    ingredients: ['retinol', 'peroxido_benzoilo'],
    conflictType: 'chemical_oxidation',
    severity: 'severa',
    reason: 'El peróxido de benzoilo oxida el retinol estándar en pocos minutos, neutralizando su beneficio y multiplicando la irritación.',
    alternativeSolution: 'Aplica el Peróxido de Benzoilo por la mañana puntualmente sobre las lesiones y el Retinol por la noche.',
  },
  {
    ingredients: ['retinal', 'peroxido_benzoilo'],
    conflictType: 'chemical_oxidation',
    severity: 'severa',
    reason: 'Oxidación mutua: el peróxido destruye la molécula de retinaldehído antes de que penetre en los queratinocitos.',
    alternativeSolution: 'Alterna mañana y noche o usa fórmulas formuladas específicamente en microesferas según dermatólogo.',
  },
  {
    ingredients: ['vitamina_c', 'peroxido_benzoilo'],
    conflictType: 'chemical_oxidation',
    severity: 'severa',
    reason: 'El peróxido de benzoilo oxida inmediatamente el ácido L-ascórbico transformándolo en ácido deshidroascórbico inactivo.',
    alternativeSolution: 'Usa Vitamina C por la mañana como escudo antioxidante y el Peróxido de Benzoilo en la noche.',
  },
  {
    ingredients: ['vitamina_c', 'acido_glicolico'],
    conflictType: 'ph_mismatch',
    severity: 'moderada',
    reason: 'Ambos requieren un pH fuertemente ácido (< 3.5) para penetrar. Juntos en la misma aplicación provocan un choque ácido que enrojece la piel.',
    alternativeSolution: 'Usa la Vitamina C en la mañana para proteger del sol y el Ácido Glicólico en la noche.',
  },
];

export function evaluateRoutineCompatibility(selectedIds: string[], timing: 'AM' | 'PM'): {
  conflicts: IncompatibilityRule[];
  warnings: string[];
  scoreAdjustment: number;
} {
  const conflicts: IncompatibilityRule[] = [];
  const warnings: string[] = [];
  let scoreAdjustment = 0;

  // Check pairwise incompatibilities
  for (const rule of INCOMPATIBILITY_RULES) {
    const [a, b] = rule.ingredients;
    if (selectedIds.includes(a) && selectedIds.includes(b)) {
      conflicts.push(rule);
      scoreAdjustment -= rule.severity === 'severa' ? 45 : 25;
    }
  }

  // Check timing suitability
  for (const id of selectedIds) {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    if (!ing) continue;

    if (timing === 'AM' && ing.timing === 'PM') {
      warnings.push(`El ingrediente ${ing.name} es fotosensible o exfoliante profundo; su uso óptimo es nocturno (PM).`);
      scoreAdjustment -= 15;
    }
    if (timing === 'PM' && ing.family === 'filtros') {
      warnings.push(`El protector solar no es necesario durante el descanso nocturno (PM); resérvalo para la mañana.`);
    }
  }

  // Check missing sunscreen in AM
  const hasSunscreen = selectedIds.some((id) => {
    const ing = DETAILED_INGREDIENTS.find((i) => i.id === id);
    return ing?.family === 'filtros';
  });

  if (timing === 'AM' && !hasSunscreen) {
    warnings.push('¡Peligro solar!: Falta el protector solar SPF 50+ en tu rutina de día. Los activos aplicados quedan vulnerables al daño UV.');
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
    warnings.push('Alerta de barrera: estás aplicando tratamientos fuertes sin un soporte hidratante o reparador (ceramidas, pantenol o ácido hialurónico).');
    scoreAdjustment -= 20;
  }

  return { conflicts, warnings, scoreAdjustment };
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
      educationalNote: 'Simulación histórica educativa: nunca repliques polvos minerales abrasivos ni preparados con plomo sobre piel real.',
      rewardTitle: 'Sello del Papiro de Ebers',
      bonusPoints: 60,
    },
    treatments: [
      {
        id: 'egipto_miel',
        name: 'Miel silvestre y leche fermentada',
        materialsUsed: ['Miel cruda del valle del Nilo', 'Leche ácida fermentada'],
        historicalPreparation: 'Mezcla tibia en cuenco cerámico aplicada en cataplasmas faciales y baños rituales.',
        attributedUse: 'Creencia de la época: preservar la suavidad juvenil y purificar la piel tras la exposición al viento del desierto.',
        historicalContext: 'Cataplasmas de miel virgen y leche ácida aplicadas en tocadores faraónicos para suavizar la piel reseca.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 20, irritation: -15 },
        explanation: 'Evidencia actual: la miel actúa como humectante osmótico con enzimas suaves; la leche fermentada aporta ácido láctico suave que hidrata y renueva sin agredir.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'egipto_aceites',
        name: 'Ungüento de moringa y aceite de ricino',
        materialsUsed: ['Aceite prensado de semillas de moringa', 'Aceite de ricino vegetal'],
        historicalPreparation: 'Prensado en frío de semillas y maceración suave en ánforas de arcilla protegidas del calor.',
        attributedUse: 'Creencia de la época: formar una película divina que impedía que el viento del desierto agrietara el rostro.',
        historicalContext: 'Fórmula clásica para proteger a trabajadores y nobles de la sequedad extrema del desierto.',
        isHarmful: false,
        deltaState: { barrierHealth: 25, hydration: 15, oiliness: 10 },
        explanation: 'Evidencia actual: los ácidos grasos vegetales forman una barrera oclusiva lipídica natural que reduce la pérdida transepidérmica de agua (TEWL), aunque no sustituyen a un filtro UV.',
        liquidColor: '#D97706',
      },
      {
        id: 'egipto_alabastro',
        name: 'Exfoliante de polvo de alabastro y natrón',
        materialsUsed: ['Polvo molido de alabastro (yeso)', 'Sales alcalinas de natrón', 'Miel o aceite como base'],
        historicalPreparation: 'Triturado de mineral de alabastro en mortero de piedra mezclado con sal de natrón hasta formar pasta granulosa.',
        attributedUse: 'Creencia de la época: pulir arrugas superficiales y borrar manchas oscuras antes de ceremonias.',
        historicalContext: 'Se utilizaba para pulir arrugas y suavizar la textura de la piel antes de ceremonias faraónicas.',
        isHarmful: true,
        deltaState: { irritation: 35, barrierHealth: -25, hyperpigmentation: 10 },
        dangerDetail: 'Los cristales afilados de alabastro y la alcalinidad del natrón causaban micro-desgarros epidérmicos y ruptura de capilares.',
        explanation: 'Evidencia actual: la fricción abrasiva con minerales duros y sales alcalinas destruye el estrato córneo e induce hiperpigmentación post-inflamatoria.',
        liquidColor: '#EF4444',
      },
      {
        id: 'egipto_kohl_plomo',
        name: 'Kohl con galena (sulfuro de plomo)',
        materialsUsed: ['Galena mineral pulverizada (sulfuro de plomo)', 'Hollín o aceite vegetal aglutinante'],
        historicalPreparation: 'Molienda fina de galena negra en paleta de pizarra mezclada con grasa animal o aceite para delinear párpados.',
        attributedUse: 'Creencia de la época: proteger los ojos del resplandor solar del desierto, ahuyentar insectos y recibir protección espiritual.',
        historicalContext: 'Pintura ceremonial negra en párpados para rechazar insectos y honrar a los dioses.',
        isHarmful: true,
        deltaState: { irritation: 25, barrierHealth: -15 },
        dangerDetail: 'El plomo contenido en la galena es un metal pesado tóxico que se absorbe crónicamente a través de mucosas y piel fina.',
        explanation: 'Evidencia actual: aunque los antiguos apreciaban el contraste visual y cierta acción antimicrobiana local, el plomo es bioacumulable y neurotóxico; su uso cosmético está prohibido.',
        liquidColor: '#7F1D1D',
      },
    ],
    summary: {
      helped: 'La miel virgen (humectante antibacteriano) y aceites vegetales como barrera física contra el aire seco del desierto.',
      harmed: 'La exfoliación agresiva con polvos de roca dura y el uso continuado de sulfuro de plomo.',
      scientificLesson: 'La hidratación oclusiva previene la deshidratación, pero la fricción mecánica irregular siempre daña la barrera.',
    },
    quiz: [
      {
        question: '¿Por qué la miel aplicada por los antiguos egipcios funcionaba químicamente en la piel?',
        options: [
          'Porque contiene humectantes naturales que atraen agua y enzimas antimicrobianas suaves',
          'Porque blanqueaba la melanina con calor',
          'Porque destruía todas las bacterias con ácido clorhídrico',
          'Porque sustituía al protector solar de amplio espectro',
        ],
        correctIndex: 0,
        explanation: 'La miel es hidrófila (retiene humedad en la piel) y genera peróxido de hidrógeno natural a dosis fisiológicas suaves.',
      },
      {
        question: '¿Qué daño dermatológico causaba frotar la piel con polvo de alabastro y natrón?',
        options: [
          'Micro-desgarros en el estrato córneo y ruptura de la barrera cutánea',
          'Exfoliaba de forma invisible y perfecta',
          'Cierre permanente de todos los poros',
          'Congelamiento de los lípidos celulares',
        ],
        correctIndex: 0,
        explanation: 'Los minerales molidos a mano tienen bordes afilados que lesionan la piel y causan manchas por fricción.',
      },
      {
        question: '¿Cuál era el mayor riesgo a largo plazo del kohl ceremonial egipcio con galena?',
        options: [
          'La absorción transdérmica acumulativa de metales pesados como el plomo',
          'Ninguno, era 100% inocuo',
          'Causar exceso de colágeno',
          'Aclarar demasiado el tono de la piel',
        ],
        correctIndex: 0,
        explanation: 'La galena contiene sulfuro de plomo, un tóxico celular que el organismo humano no puede metabolizar fácilmente.',
      },
    ],
  },
  {
    id: 'roma',
    name: 'Roma Antigua',
    period: 'Siglo I d. C.',
    visualIdentity: 'Mármol travertino, columnas clásicas, mosaicos geométricos y vapor termal.',
    badgeId: 'erudito_termas',
    badgeName: 'Erudito de las Termas',
    badgeIcon: '🏛️',
    description: 'En el Imperio Romano, las termas eran templos de higiene y descanso. Sin embargo, la obsesión patricia por la tez pálida introdujo pastas abrasivas.',
    environmentChallenge: 'Humo de braseros urbanos, contrastes térmicos extremos en las termas y búsqueda obsesiva de blancura.',
    labTheme: 'egipto_roma',
    mission: {
      id: 'mission_roma',
      title: 'Higiene termal frente al blanqueo tóxico',
      objective: 'Analiza los 4 rituales romanos para separar la limpieza lipídica beneficiosa de las modas abrasivas o tóxicas con plomo.',
      educationalNote: 'Simulación histórica educativa: la cerussa romana contenía carbonato de plomo venenoso.',
      rewardTitle: 'Laurel de las Termas de Caracalla',
      bonusPoints: 60,
    },
    treatments: [
      {
        id: 'roma_caldarium',
        name: 'Baño de vapor en Caldarium y unción de aceite',
        materialsUsed: ['Aceite de oliva prensado', 'Vapor de agua caliente termal'],
        historicalPreparation: 'Unción corporal completa con aceite antes de ingresar en la sala de vapor del Caldarium para reblandecer impurezas.',
        attributedUse: 'Creencia de la época: purificar los poros mediante sudoración ritual y mantener la flexibilidad atlética.',
        historicalContext: 'Los romanos cubrían su cuerpo con aceite de oliva, sudaban en el vapor para emulsionar suciedad y la retiraban.',
        isHarmful: false,
        deltaState: { hydration: 20, barrierHealth: 15, irritation: -10 },
        explanation: 'Evidencia actual: la limpieza por afinidad lipídica disuelve el sebo oxidado superficial sin arrancar los lípidos fisiológicos como haría un jabón muy alcalino.',
        liquidColor: '#10B981',
      },
      {
        id: 'roma_estrigil_fuerte',
        name: 'Raspado vigoroso con estrígil de hierro',
        materialsUsed: ['Lámina metálica curvada (estrígil de bronce o hierro)', 'Restos de aceite y arena'],
        historicalPreparation: 'Arrastre mecánico directo sobre la piel aceitada usando el filo romo del estrígil tras el ejercicio.',
        attributedUse: 'Creencia de la época: retirar de inmediato el sudor, la arena de la palestra y los humores impuros.',
        historicalContext: 'La herramienta metálica curvada raspaba el aceite y las células muertas.',
        isHarmful: true,
        deltaState: { irritation: 30, barrierHealth: -20 },
        dangerDetail: 'Si se presionaba con demasiada fuerza o con bordes metálicos irregulares, causaba excoriaciones mecánicas y dermatitis.',
        explanation: 'Evidencia actual: la fricción mecánica excesiva con metal erosiona la capa córnea protectora y sensibiliza la epidermis.',
        liquidColor: '#B45309',
      },
      {
        id: 'roma_cerussa',
        name: 'Pasta facial de Cerussa (albayalde de plomo)',
        materialsUsed: ['Láminas de plomo corroídas con vinagre (carbonato básico de plomo)', 'Grasa o miel'],
        historicalPreparation: 'Maceración de tiras de plomo sobre vapores de vinagre durante semanas para raspar el polvo blanco y mezclarlo en pasta.',
        attributedUse: 'Creencia de la época: lograr la palidez marmórea asociada al estatus patricio y disimular imperfecciones.',
        historicalContext: 'Las matronas patricias buscaban una tez pálida como el mármol untando carbonato básico de plomo.',
        isHarmful: true,
        deltaState: { irritation: 45, barrierHealth: -35, hyperpigmentation: 25 },
        dangerDetail: 'Provocaba dermatitis tóxica, ulceración, caída capilar, daño renal y saturnismo crónico severo.',
        explanation: 'Evidencia actual: la cerussa es carbonato de plomo altamente tóxico; lejos de embellecer, destruía el tejido cutáneo y envenenaba el organismo.',
        liquidColor: '#DC2626',
      },
      {
        id: 'roma_pepino_leche',
        name: 'Cataplasma de pulpa de pepino y leche de cabra',
        materialsUsed: ['Pulpa triturada de pepino fresco', 'Leche de cabra'],
        historicalPreparation: 'Machacado frío en mortero de mármol aplicado como mascarilla calmante tras la exposición al calor.',
        attributedUse: 'Creencia de la época: enfriar los "humores ardientes" del rostro y devolver luminosidad tras el solarium.',
        historicalContext: 'Remedio refrescante para calmar la cara tras el solarium del mediodía.',
        isHarmful: false,
        deltaState: { hydration: 25, irritation: -20, barrierHealth: 10 },
        explanation: 'Evidencia actual: el alto contenido acuoso y compuestos vegetales calmantes alivian el eritema superficial, aunque su efecto es pasajero.',
        liquidColor: '#34D399',
      },
    ],
    summary: {
      helped: 'El ritual termal de limpieza con aceites y vapor suave por afinidad lipídica.',
      harmed: 'El uso de cerussa de plomo para blanquear y el raspado mecánico abrasivo.',
      scientificLesson: 'El principio de que "lo similar disuelve a lo similar" ya funcionaba en Roma, pero los metales pesados envenenaron la vanidad estética.',
    },
    quiz: [
      {
        question: '¿Por qué la limpieza en las termas romanas con aceite de oliva disolvía la suciedad?',
        options: [
          'Porque "lo similar disuelve a lo similar": los lípidos disuelven el sebo oxidado',
          'Porque el aceite de oliva contiene cloro blanqueador',
          'Porque hervía la epidermis al instante',
          'Porque destruía el 100% de la piel para que naciera otra',
        ],
        correctIndex: 0,
        explanation: 'Principio químico de afinidad lipídica: las grasas vegetales disuelven las impurezas liposolubles sin resecar.',
      },
      {
        question: '¿Qué contenía la peligrosa "Cerussa" romana?',
        options: [
          'Carbonato de plomo altamente tóxico',
          'Talco mineral esterilizado',
          'Almidón de maíz fermentado',
          'Extracto puro de rosa mosqueta',
        ],
        correctIndex: 0,
        explanation: 'La cerussa era carbonato básico de plomo, un veneno citotóxico devastador.',
      },
      {
        question: '¿Qué beneficio aportaba la cataplasma de pepino y leche fresca?',
        options: [
          'Calmar la inflamación y reponer la hidratación superficial',
          'Causar quemaduras de tercer grado',
          'Bloquear totalmente la radiación nuclear',
          'Aumentar la formación de grasa al 100%',
        ],
        correctIndex: 0,
        explanation: 'Las cucurbitacinas del pepino y los péptidos de la leche calman los capilares dilatados.',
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
    description: 'En las cortes europeas, la reina Isabel I impuso la blancura marmórea y frentes despejadas. Se evitaba el agua por miedo a las pestes, originando la era más tóxica.',
    environmentChallenge: 'Falta total de higiene con agua, capas gruesas de maquillaje no retiradas durante días y pestilencias urbanas.',
    labTheme: 'renacimiento',
    mission: {
      id: 'mission_renacimiento',
      title: 'Botica entre venenos cortesanos e hidrolatos',
      objective: 'Evalúa los 4 preparados renacentistas para comprender por qué la destilación floral ayudaba mientras los metales pesados y ácidos sin control destruían la piel.',
      educationalNote: 'Simulación histórica educativa: el acetato/carbonato de plomo veneciano causaba intoxicación grave.',
      rewardTitle: 'Códice de la Botica Veneciana',
      bonusPoints: 70,
    },
    treatments: [
      {
        id: 'ren_cerusa_veneciana',
        name: 'Cerusa veneciana (Albayalde con vinagre destilado)',
        materialsUsed: ['Carbonato básico de plomo (albayalde)', 'Vinagre destilado', 'Clara de huevo o aceite'],
        historicalPreparation: 'Pasta espesa molida en piedra y aplicada en capas superpuestas sobre rostro y escote sin lavar la capa previa.',
        attributedUse: 'Creencia de la época: obtener la "máscara de la juventud" blanca e inalterable exigida en la corte.',
        historicalContext: 'La máscara de la juventud: pasta blanca aplicada en capas sucesivas que nunca se lavaba.',
        isHarmful: true,
        deltaState: { irritation: 60, barrierHealth: -50, hyperpigmentation: 35 },
        dangerDetail: 'Corroía la epidermis viva, provocando llagas purulentas que las damas cubrían con más plomo.',
        explanation: 'Evidencia actual: los compuestos de plomo reaccionan con proteínas celulares necrosando el tejido y provocando saturnismo sistémico.',
        liquidColor: '#991B1B',
      },
      {
        id: 'ren_vinagre_azufre',
        name: 'Loción de vinagre fuerte y flor de azufre',
        materialsUsed: ['Vinagre fuerte de vino', 'Flor de azufre sublimada'],
        historicalPreparation: 'Disolución directa en frasco de botica aplicada con paño sobre manchas y pústulas.',
        attributedUse: 'Creencia de la época: "quemar" pecas y secar granos mediante astringencia extrema.',
        historicalContext: 'Usado para "secar pecas" y matar espinillas.',
        isHarmful: true,
        deltaState: { irritation: 40, barrierHealth: -30, blemishes: -15 },
        dangerDetail: 'La extrema acidez sin control de pH quemaba el estrato córneo con ardor intenso y descamación.',
        explanation: 'Evidencia actual: el ácido acético no amortiguado (pH < 2.5) desnaturaliza el manto ácido e irrita severamente la epidermis.',
        liquidColor: '#D97706',
      },
      {
        id: 'ren_clara_huevo',
        name: 'Glaseado facial de clara de huevo batida',
        materialsUsed: ['Clara de huevo fresca batida'],
        historicalPreparation: 'Batido ligero aplicado con brocha fina sobre las líneas de expresión hasta secarse.',
        attributedUse: 'Creencia de la época: borrar arrugas creando un barniz brillante y terso en la corte.',
        historicalContext: 'Se dejaba secar para crear una película transparente que tensaba las arrugas.',
        isHarmful: false,
        deltaState: { oiliness: -15, hydration: -5 },
        explanation: 'Evidencia actual: la albúmina forma un film tensor temporal al evaporarse el agua, pero no regenera colágeno ni trata arrugas reales.',
        liquidColor: '#FEF08A',
      },
      {
        id: 'ren_agua_rosas',
        name: 'Destilado botánico de agua de rosas y saúco',
        materialsUsed: ['Pétalos de rosa', 'Flores de saúco', 'Agua pura destilada al vapor'],
        historicalPreparation: 'Destilación lenta en alambique de cobre para recoger el hidrolato aromático limpio.',
        attributedUse: 'Creencia de la época: refrescar el cutis de forma segura sin recurrir al agua de pozos urbanos.',
        historicalContext: 'Tónico calmante de boticarios para refrescar el rostro sin agua de río contaminada.',
        isHarmful: false,
        deltaState: { hydration: 20, irritation: -15, barrierHealth: 10 },
        explanation: 'Evidencia actual: el hidrolato obtenido por destilación resultaba estéril y ligeramente calmante frente al agua estancada contaminada de la época.',
        liquidColor: '#F472B6',
      },
    ],
    summary: {
      helped: 'La destilación alambique de hidrolatos florales (agua de rosas y saúco) como tónicos calmantes.',
      harmed: 'La cerusa veneciana provocó saturnismo, llagas dérmicas y envejecimiento prematuro masivo.',
      scientificLesson: 'Tapar el daño celular con más capas de toxinas oclusivas agrava exponencialmente la necrosis.',
    },
    quiz: [
      {
        question: '¿Por qué las damas renacentistas nunca se lavaban la cerusa veneciana?',
        options: [
          'Porque creían que el agua transmitía la peste y el plomo corroía su piel, obligándolas a tapar las llagas con más plomo',
          'Porque el agua estaba prohibida por ley real',
          'Porque la cerusa era en realidad vitamina C pura',
          'Porque la piel se volvía inmortal',
        ],
        correctIndex: 0,
        explanation: 'Al retirar el plomo veían su piel carcomida, por lo que entraban en pánico de repintarse.',
      },
      {
        question: '¿Qué efecto real producía el glaseado de clara de huevo?',
        options: [
          'Un efecto tensor puramente físico y momentáneo al secarse la albúmina',
          'Sintetizaba nuevo colágeno profundo',
          'Eliminaba el ADN dañado',
          'Causaba parálisis muscular permanente',
        ],
        correctIndex: 0,
        explanation: 'Al evaporarse el agua, la albúmina se tensa en superficie como un film adhesivo.',
      },
      {
        question: '¿Qué le ocurría al pH de la piel con la loción de vinagre no diluido?',
        options: [
          'Caía a niveles extremadamente ácidos, destruyendo las enzimas de la barrera cutánea',
          'Se volvía perfectamente alcalino a pH 14',
          'Se mantenía en el equilibrio fisiológico perfecto',
          'Convertía el sebo en perfume',
        ],
        correctIndex: 0,
        explanation: 'El vinagre puro tiene un pH excesivamente ácido que quema las células del estrato córneo.',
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
      educationalNote: 'Simulación histórica educativa: la radiación ionizante y la exposición solar sin filtro provocan daño celular acumulativo.',
      rewardTitle: 'Archivo Clínico del Siglo XX',
      bonusPoints: 75,
    },
    treatments: [
      {
        id: 's20_crema_radio',
        name: 'Crema Tho-Radia con Radio y Torio (1930s)',
        materialsUsed: ['Bromuro de radio', 'Cloruro de torio', 'Base grasa cosmética'],
        historicalPreparation: 'Fabricación industrial en laboratorio farmacéutico comercializada en tarros de botica como crema de lujo.',
        attributedUse: 'Creencia de la época: aprovechar la "energía vital radiactiva" para estimular la circulación y dar luminosidad.',
        historicalContext: 'Publicitada en París como la fórmula milagrosa para dar brillo radioactivo al rostro.',
        isHarmful: true,
        deltaState: { irritation: 70, barrierHealth: -60, hyperpigmentation: 40 },
        dangerDetail: 'La radiación alfa y gamma ionizante destruía el ADN celular y provocaba necrosis dérmica y cáncer.',
        explanation: 'Evidencia actual: las sustancias radiactivas rompen el ADN celular mediante radiación ionizante; fueron prohibidas en cosmética.',
        liquidColor: '#84CC16',
      },
      {
        id: 's20_aceite_bronceador',
        name: 'Aceite de coco con yodo sin SPF (1970s)',
        materialsUsed: ['Aceite mineral o de coco', 'Gotas de tintura de yodo', 'Sin filtros UV'],
        historicalPreparation: 'Mezcla líquida en botella transparente aplicada directamente en la playa bajo sol intenso.',
        attributedUse: 'Creencia de la época: lograr un bronceado rápido e intenso como símbolo de salud y vacaciones.',
        historicalContext: 'En las playas se freía la piel al sol sin ningún filtro UV para lograr bronceado acelerado.',
        isHarmful: true,
        deltaState: { hyperpigmentation: 50, irritation: 40, barrierHealth: -30, hydration: -30 },
        dangerDetail: 'Provocaba quemaduras solares agudas, degradación del colágeno y mutaciones celulares acumulativas.',
        explanation: 'Evidencia actual: el aceite facilita la penetración UV sin bloquear UVA/UVB, disparando el fotoenvejecimiento y el riesgo de melanoma.',
        liquidColor: '#B45309',
      },
      {
        id: 's20_cold_cream',
        name: 'Cold Cream clásica de hidrocarburos purificados (1950s)',
        materialsUsed: ['Petrolato purificado grado USP', 'Cera de abejas', 'Agua purificada y bórax'],
        historicalPreparation: 'Emulsión estable de agua en aceite batida industrialmente para textura homogénea y larga duración.',
        attributedUse: 'Creencia de la época: limpiar el maquillaje espeso y proteger del frío invernal.',
        historicalContext: 'Emulsión de agua en aceite con petrolato y ceras que dominó los tocadores del siglo XX.',
        isHarmful: false,
        deltaState: { hydration: 25, barrierHealth: 25, oiliness: 20 },
        explanation: 'Evidencia actual: el petrolato altamente refinado es un oclusivo seguro y no reactivo que reduce de forma muy eficaz la evaporación de agua.',
        liquidColor: '#38BDF8',
      },
      {
        id: 's20_retinoides_inicial',
        name: 'Primeros tratamientos con Ácido Retinoico (Tretinoína, 1970s)',
        materialsUsed: ['Ácido retinoico (tretinoína) formulado médicamente', 'Vehículo crema o gel estabilizado'],
        historicalPreparation: 'Síntesis química controlada y dosificación precisa bajo estudio dermatológico clínico.',
        attributedUse: 'Indicación médica pionera: tratar el acné vulgar regulando la renovación folicular.',
        historicalContext: 'El Dr. Albert Kligman demuestra que los derivados de la vitamina A reprograman la queratinización del acné.',
        isHarmful: false,
        deltaState: { blemishes: -40, hyperpigmentation: -25, irritation: 20, barrierHealth: -10 },
        explanation: 'Evidencia actual: actúa sobre receptores nucleares RAR normalizando la renovación celular; requiere adaptación gradual y protector solar.',
        liquidColor: '#8B5CF6',
      },
    ],
    summary: {
      helped: 'La síntesis de moléculas dermatológicas purificadas como el ácido retinoico y las emulsiones oclusivas estables.',
      harmed: 'La moda de cosméticos radiactivos y décadas de culto al bronceado sin protección solar.',
      scientificLesson: 'El sol desprotegido es el principal agente de envejecimiento prematuro, y la radiación jamás es un cosmético.',
    },
    quiz: [
      {
        question: '¿Qué le ocurría realmente a quienes usaban cremas con radio en los años 30?',
        options: [
          'Sufrían daño genético y necrosis por radiación ionizante destructiva de células',
          'Adquirían una piel luminosa que nunca envejecía',
          'Quedaban inmunizadas contra el cáncer',
          'Eliminaban todas las bacterias sin efectos secundarios',
        ],
        correctIndex: 0,
        explanation: 'El radio emitía radiación ionizante que mutaba el ADN de los tejidos vivos.',
      },
      {
        question: '¿Por qué tomar sol con aceites minerales sin SPF en los años 70 dañaba tanto la piel?',
        options: [
          'Porque la radiación UV penetraba sin freno destruyendo el colágeno y mutando melanocitos',
          'Porque el agua del mar no tenía sal',
          'Porque el aceite enfriaba la piel en exceso',
          'Porque el sol de los años 70 era diferente al actual',
        ],
        correctIndex: 0,
        explanation: 'Los rayos UV provocan radicales libres y mutaciones acumulativas que causan fotoenvejecimiento.',
      },
      {
        question: '¿Cuál fue la revolución del Dr. Albert Kligman con el ácido retinoico?',
        options: [
          'Demostró que una molécula pura podía interactuar con receptores celulares para renovar la epidermis',
          'Inventó el jabón alcalino',
          'Descubrió el bicarbonato de sodio',
          'Demostró que el maquillaje con plomo era inofensivo',
        ],
        correctIndex: 0,
        explanation: 'La tretinoína demostró científicamente la capacidad de reprogramar la renovación celular.',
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
    description: 'La era de la dermo-cosmética basada en la evidencia, formulaciones biocompatibles, preservación del microbioma y fotoprotección diaria de amplio espectro.',
    environmentChallenge: 'Luz azul de pantallas, polución de micropartículas urbanas (PM 2.5) y sobreinformación viral.',
    labTheme: 'moderno',
    mission: {
      id: 'mission_actualidad',
      title: 'Evidencia científica frente a modas virales',
      objective: 'Compara los pilares de la dermatología moderna (SPF 50+, ceramidas y niacinamida) contra los riesgos actuales de la sobre-exfoliación viral.',
      educationalNote: 'Simulación educativa: combina ciencia y criterio crítico para pasar luego al Modo Alquimia y diseñar rutinas.',
      rewardTitle: 'Credencial de Evidencia Dermatológica',
      bonusPoints: 80,
    },
    treatments: [
      {
        id: 'act_protector_spf50',
        name: 'Fotoprotector solar SPF 50+ de amplio espectro (UVA/UVB)',
        materialsUsed: ['Filtros UV fotoestables UVA/UVB', 'Emulsión filmógena resistente'],
        historicalPreparation: 'Formulación testada in vivo (norma ISO) para formar una película protectora uniforme a dosis adecuada.',
        attributedUse: 'Uso clínico actual: prevenir fotodaño, manchas solares, envejecimiento prematuro y cáncer cutáneo.',
        historicalContext: 'La piedra angular de la dermatología preventiva moderna.',
        isHarmful: false,
        deltaState: { hyperpigmentation: -30, barrierHealth: 30, irritation: -15 },
        explanation: 'Evidencia actual: absorbe y dispersa radiación UVA/UVB antes de que dañe el ADN o degrade el colágeno dérmico.',
        liquidColor: '#F59E0B',
      },
      {
        id: 'act_ceramidas_lipidos',
        name: 'Emulsión biomimética de Ceramidas (Ratio 3:1:1)',
        materialsUsed: ['Ceramidas NP/AP/EOP', 'Colesterol', 'Ácidos grasos libres'],
        historicalPreparation: 'Emulsión laminar formulada en proporción fisiológica para imitar el cemento intercelular humano.',
        attributedUse: 'Uso clínico actual: restaurar barrera cutánea alterada y reducir sensibilidad o sequedad.',
        historicalContext: 'Formulada en la proporción fisiológica que reproduce el cemento intercelular del estrato córneo.',
        isHarmful: false,
        deltaState: { barrierHealth: 45, hydration: 35, irritation: -25 },
        explanation: 'Evidencia actual: se integra en la bicapa lipídica del estrato córneo, disminuyendo la pérdida de agua y la reactividad.',
        liquidColor: '#10B981',
      },
      {
        id: 'act_niacinamida_ha',
        name: 'Sérum de Niacinamida al 5% con Ácido Hialurónico',
        materialsUsed: ['Niacinamida (Vitamina B3) 5%', 'Ácido Hialurónico multimolecular', 'Vehículo pH 5.5'],
        historicalPreparation: 'Sérum hidrosoluble estabilizado a pH fisiológico compatible con la microbiota cutánea.',
        attributedUse: 'Uso clínico actual: hidratar, reforzar barrera y regular suavemente la producción de sebo.',
        historicalContext: 'Sinergia estrella para seborregulación, luminosidad e hidratación dérmica.',
        isHarmful: false,
        deltaState: { hydration: 40, blemishes: -25, oiliness: -20, barrierHealth: 20 },
        explanation: 'Evidencia actual: la niacinamida al 2–5% estimula ceramidas endógenas con alta tolerancia y el ácido hialurónico retiene agua en superficie.',
        liquidColor: '#0EA5E9',
      },
      {
        id: 'act_sobreexfoliacion_viral',
        name: 'Cóctel viral casero de 3 ácidos exfoliantes diarios sin SPF',
        materialsUsed: ['Múltiples peelings ácidos AHA/BHA superpuestos a diario', 'Ausencia de protección solar'],
        historicalPreparation: 'Uso empírico sin pauta médica combinando ácidos concentrados cada noche por tendencia viral.',
        attributedUse: 'Creencia viral actual: pensar que "si arde es que funciona" y que más exfoliación acelera la piel perfecta.',
        historicalContext: 'La trampa de las redes sociales: mezclar peelings al 30% creyendo que más es mejor.',
        isHarmful: true,
        deltaState: { irritation: 65, barrierHealth: -55, hyperpigmentation: 30 },
        dangerDetail: 'La eliminación forzada de capas vivas genera quemaduras químicas, eritema persistente y efecto rebote de acné.',
        explanation: 'Evidencia actual: el exceso de exfoliación rompe la función barrera y deja el tejido indefenso ante radiación UV y microorganismos.',
        liquidColor: '#EF4444',
      },
    ],
    summary: {
      helped: 'La fotoprotección diaria no negociable, las ceramidas idénticas a las humanas y el pH fisiológico (~5.0).',
      harmed: 'La sobre-exfoliación impulsada por modas de internet sin supervisión médica.',
      scientificLesson: 'Una piel sana no está desinfectada ni pulida como un espejo, sino que tiene su barrera íntegra y protegida del sol.',
    },
    quiz: [
      {
        question: '¿Por qué el protector solar diario es el cosmético antiedad más avalado?',
        options: [
          'Porque previene hasta el 80% de los signos de fotoenvejecimiento y reduce el riesgo de mutaciones malignas',
          'Porque cambia el color de los ojos',
          'Porque reemplaza a la comida',
          'Porque sella los poros con cemento',
        ],
        correctIndex: 0,
        explanation: 'La radiación UV descompone el colágeno diariamente; frenarla es el método preventivo más probado.',
      },
      {
        question: '¿Qué función cumplen las Ceramidas en la piel?',
        options: [
          'Son los lípidos que actúan como "cemento" entre las células del estrato córneo para retener agua y bloquear toxinas',
          'Son ácidos que queman los poros',
          'Son pigmentos que dan color rojo',
          'Son bacterias que comen grasa',
        ],
        correctIndex: 0,
        explanation: 'Las ceramidas constituyen más del 50% de los lípidos intercelulares de la capa córnea.',
      },
      {
        question: '¿Cuál es el peligro de la tendencia viral de aplicar múltiples ácidos exfoliantes a diario?',
        options: [
          'Despojar la barrera cutánea, provocando dermatitis química, enrojecimiento crónico y deshidratación',
          'Que la piel se vuelva inmune a los golpes',
          'Que el pelo crezca más rápido',
          'Ninguno, cuanto más exfolies mejor',
        ],
        correctIndex: 0,
        explanation: 'Exfoliar en exceso elimina las células antes de que cumplan su ciclo protector, exponiendo terminaciones nerviosas.',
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
    reactionDescription: 'Quemadura ácida inmediata, eritema vascular agudo y fitofotodermatitis grave ante la luz del sol.',
    scientificExplanation: 'El limón tiene un pH aproximado de 2.0 (1000 veces más ácido que el pH de la piel ~5.0) y contiene psoralenos (furocumarinas). Al exponerse a la luz UV, reaccionan químicamente dañando el ADN celular y provocando quemaduras y manchas marrones indelebles.',
    curiousFact: 'La "dermatitis del margarita" es un diagnóstico médico real que sufren bartenders y bañistas al manipular limones bajo el sol.',
    safeReplacement: {
      ingredient: 'Vitamina C estabilizada o Ácido Azelaico al 10%',
      why: 'Formulados a un pH seguro, inhiben la tirosinasa de forma controlada sin sensibilizar al sol ni provocar quemaduras químicas.',
      step: 'Sérum en la mañana antes de la hidratante y el protector solar.',
    },
  },
  {
    id: 'mito_tomate',
    title: 'Tomate en la cara para "cerrar los poros"',
    ingredient: 'Pulpa de tomate crudo',
    claim: 'Asegura que frotar medio tomate fresco encoge los poros y elimina el exceso de grasa por completo.',
    isReal: false,
    deltaState: { irritation: 45, barrierHealth: -25, blemishes: 15 },
    reactionDescription: 'Ardor punzante, enrojecimiento por vasodilatación histamínica y tirantez deshidratante.',
    scientificExplanation: 'Los poros NO son músculos: no tienen fibras contráctiles y por ende no "se abren ni se cierran" mágicamente. El tomate crudo contiene solanina, histamina y ácidos no amortiguados que provocan dermatitis por contacto y alteran el manto lipídico protector.',
    curiousFact: 'Los poros solo parecen más pequeños cuando están limpios de sebo oxidado y rodeados de colágeno elástico hidratado.',
    safeReplacement: {
      ingredient: 'Niacinamida (Vitamina B3) al 5%',
      why: 'Regula fisiológicamente la producción sebácea de las glándulas y mejora la elasticidad de las paredes foliculares.',
      step: 'Sérum ligero en rutina AM o PM.',
    },
  },
  {
    id: 'mito_pasta_dental',
    title: 'Pasta de dientes sobre la espinilla para "secarla mientras duermes"',
    ingredient: 'Pasta dental convencional',
    claim: 'El clásico truco casero que promete desaparecer un barro inflamado en una sola noche.',
    isReal: false,
    deltaState: { irritation: 55, barrierHealth: -35, hyperpigmentation: 35 },
    reactionDescription: 'Quemadura química perilesional, descamación crujiente y mancha oscura post-inflamatoria (HPI).',
    scientificExplanation: 'La pasta dental contiene abrasivos duros (sílice, carbonato cálcico), mentol y laurilsulfato de sodio (SLS) diseñados para el esmalte dental (el tejido más duro del cuerpo), no para la epidermis. Provoca quemaduras que dejan manchas durante meses.',
    curiousFact: 'El secado aparente del barro es en realidad necrosis superficial de la epidermis con una cicatriz pigmentaria reactiva.',
    safeReplacement: {
      ingredient: 'Peróxido de Benzoilo al 2.5% o Parches hidrocoloides con cica',
      why: 'El peróxido oxigena el folículo eliminando C. acnes sin quemar la dermis; el parche hidrocoloide absorbe el exudado y aísla la lesión.',
      step: 'Tratamiento puntual nocturno solo sobre la lesión.',
    },
  },
  {
    id: 'mito_bicarbonato',
    title: 'Bicarbonato de sodio como exfoliante "purificante"',
    ingredient: 'Polvo de bicarbonato de sodio',
    claim: 'Promueve frotar bicarbonato mezclado con agua para "desincrustar impurezas y puntos negros de raíz".',
    isReal: false,
    deltaState: { irritation: 50, barrierHealth: -50, hydration: -35, blemishes: 20 },
    reactionDescription: 'Destrucción inmediata del manto ácido, ardor al contacto con agua y resequedad con grietas.',
    scientificExplanation: 'El bicarbonato tiene un pH de 9.0 a 9.5 (alcalino). La piel sana requiere un pH ácido de 4.7 a 5.5 para que las enzimas que ensamblan ceramidas funcionen y para frenar patógenos. El bicarbonato alcaliniza el tejido y rompe los lípidos protectores.',
    curiousFact: 'Bañarse con agua o jabones fuertemente alcalinos multiplica por tres la proliferación de bacterias del acné en 24 horas.',
    safeReplacement: {
      ingredient: 'Ácido Salicílico (BHA) al 1% - 2%',
      why: 'Es liposoluble y penetra dentro del poro con sebo, disolviendo el tapón a un pH biocompatible de 3.5 a 4.0.',
      step: 'Exfoliante químico líquido 2 a 3 veces por semana en la noche.',
    },
  },
  {
    id: 'mito_arroz_casero',
    title: 'Crema casera de arroz hervido como "máscara de porcelana"',
    ingredient: 'Puré de arroz casero con leche',
    claim: 'Se viralizó como receta milenaria capaz de borrar arrugas y dar piel de porcelana en 3 días.',
    isReal: false,
    deltaState: { blemishes: 25, irritation: 15, barrierHealth: -10 },
    reactionDescription: 'Película pegajosa en superficie, oclusión de poros y brote de comedones por proliferación de microbios.',
    scientificExplanation: 'Las macromoléculas de almidón del arroz hervido en casa son gigantescas: superan ampliamente el límite de absorción dérmica (regla de los 500 Daltons). Sin conservantes, el puré se contamina en pocas horas con bacterias que empeoran el acné.',
    curiousFact: 'El cosmético de arroz real utiliza fermentos filtrados de Galactomyces o ácido ferúlico purificado en laboratorio estéril.',
    safeReplacement: {
      ingredient: 'Extracto fermentado de arroz purificado o Ácido Fítico',
      why: 'Biológicamente purificados y estériles, aportan péptidos que sí son asimilables por la piel.',
      step: 'Esencia o tónico hidratante tras la limpieza.',
    },
  },
  {
    id: 'mito_azucar_friccion',
    title: 'Exfoliante casero de azúcar y café para el rostro',
    ingredient: 'Granos de azúcar morena y café molido',
    claim: 'Promete dejar la piel suave como terciopelo retirando toda la piel muerta a pura fricción.',
    isReal: false,
    deltaState: { irritation: 40, barrierHealth: -35, hyperpigmentation: 20 },
    reactionDescription: 'Micro-fisuras microscópicas en el estrato córneo, sensibilidad al roce y deshidratación.',
    scientificExplanation: 'Bajo el microscopio, los cristales de azúcar y café presentan bordes afilados e irregulares que desgarran físicamente los corneocitos, lesionan capilares y aceleran la pérdida transepidérmica de agua.',
    curiousFact: 'Los exfoliantes mecánicos seguros para el cuerpo usan microesferas de jojoba suaves y esféricas, nunca bordes afilados en el rostro.',
    safeReplacement: {
      ingredient: 'Ácido Láctico al 5% o Gluconolactona (PHA)',
      why: 'Disuelven las uniones entre células muertas de forma química y suave sin raspar la epidermis jamás.',
      step: 'Tratamiento exfoliante suave 1 o 2 noches por semana.',
    },
  },
];
