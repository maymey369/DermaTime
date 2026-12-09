/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
  DETAILED_INGREDIENTS,
  HistoricalEra,
  HistoricalTreatment,
  RoutineIngredient,
} from '../data/skincareData';
import {
  disposeObjectResources,
  loadModelWithDiagnostics,
  ModelKey,
  normalizeAndPlaceModel,
} from '../utils/modelLoader';
import { BLOOM_LAYER } from './SkinSpirit3D';

export type VesselShapeType =
  | 'narrow_dropper'
  | 'rounded_flask'
  | 'square_apothecary'
  | 'ceramic_jar'
  | 'long_neck_bottle'
  | 'cork_phial'
  | 'alabaster_vase'
  | 'clay_amphora';

export interface DragIngredientHook {
  dragReady: boolean;
  dragState: 'idle' | 'ready' | 'dragging';
  ingredientId?: string;
  familyId?: ChemicalFamilyId;
  slotId: string;
  worldHomePos: THREE.Vector3;
  cauldronTargetWorldPos: THREE.Vector3;
}

export interface ShelfInteractivePayload {
  kind: 'ingredient' | 'historical_extract' | 'shelf_prop' | 'family_plaque';
  slotId: string;
  ingredient?: RoutineIngredient;
  treatment?: HistoricalTreatment;
  eraName?: string;
  eraPeriod?: string;
  family?: ChemicalFamilyId;
  propTitle?: string;
  propDescription?: string;
  dragHook?: DragIngredientHook;
}

export interface ShelfAnchorRecord {
  slotId: string;
  rootGroup: THREE.Group;
  visualGroup: THREE.Group;
  baseY: number;
  basePos: THREE.Vector3;
  topOffsetY?: number;
  liquidMesh?: THREE.Mesh;
  liquidBaseScaleY?: number;
  glowRing: THREE.Mesh;
  sparklePoints?: THREE.Points;
  sparkleSeeds?: Float32Array;
  payload: ShelfInteractivePayload;
  isSelected: boolean;
  selectAnim: number;
}

export interface ShelfLabelTarget {
  slotId: string;
  kind: ShelfInteractivePayload['kind'];
  visualGroup: THREE.Group;
  topOffsetY: number;
  title: string;
  subtitle: string;
  accentHex: string;
  badgeHex: string;
  family?: ChemicalFamilyId;
  isHarmful?: boolean;
  payload: ShelfInteractivePayload;
}

export type ShelfDisplayMode = 'historia' | 'alquimia' | 'mitos';

export type ShelfModelOutcome = 'loaded' | 'fallback' | 'error';

export interface ShelfModelReport {
  key: ModelKey;
  outcome: ShelfModelOutcome;
  scope: 'era' | 'modern_shelf';
  errorMessage?: string;
}

export interface AlchemistShelvesRig {
  rootGroup: THREE.Group;
  interactiveEntries: {
    mesh: THREE.Object3D;
    payload: ShelfInteractivePayload;
    anchor?: ShelfAnchorRecord;
  }[];
  getAnchorBySlotId: (slotId: string) => ShelfAnchorRecord | undefined;
  getLabelTargets: () => ShelfLabelTarget[];
  selectSlot: (slotId: string | null) => void;
  setActiveFamily: (family: ChemicalFamilyId) => void;
  setEra: (era: HistoricalEra, mode?: ShelfDisplayMode) => void;
  setMode: (mode: ShelfDisplayMode, era: HistoricalEra) => void;
  getActiveModelReports: () => ShelfModelReport[];
  update: (timeSec: number, deltaSec: number, reducedMotion?: boolean) => void;
  dispose: () => void;
}

interface BuildShelvesOptions {
  castShadow: boolean;
  isSoftwareGl: boolean;
  isLowQuality: boolean;
  maxAnisotropy: number;
  woodGrainTex: THREE.Texture;
  stoneSurfaceTex: THREE.Texture;
  glowSpriteTex: THREE.Texture;
  initialFamily: ChemicalFamilyId;
  initialEra: HistoricalEra;
  initialMode: ShelfDisplayMode;
  onDiagnosticsChange?: () => void;
}

const FAMILY_ORDER: ChemicalFamilyId[] = [
  'acidos',
  'retinoides',
  'antioxidantes',
  'hidratantes',
  'barrera',
  'filtros',
  'antiacne',
];

const SHORT_FAMILY_LABEL: Record<ChemicalFamilyId, string> = {
  acidos: 'Ácidos',
  retinoides: 'Retinoides',
  antioxidantes: 'Antioxid.',
  hidratantes: 'Hidrat.',
  barrera: 'Barrera',
  filtros: 'Filtros UV',
  antiacne: 'Antiacné',
};

interface IngredientVesselConfig {
  shape: VesselShapeType;
  height: number;
  labelCode?: string;
  glbKey?: ModelKey;
  glassTint?: number;
  ceramicColor?: number;
  stopperKind?: 'cork' | 'dropper' | 'brass' | 'lid';
}

// Each of the 20 existing ingredients gets a distinct vessel silhouette, comfortable scale, label, and finish
const INGREDIENT_VESSEL_MAP: Record<string, IngredientVesselConfig> = {
  // 1. Ácidos
  acido_glicolico: { shape: 'narrow_dropper', height: 0.195, labelCode: 'AHA 7%', glassTint: 0xffedd5, stopperKind: 'dropper' },
  acido_salicilico: { shape: 'rounded_flask', height: 0.215, labelCode: 'BHA 2%', glbKey: 'potionRed' },
  acido_lactico: { shape: 'long_neck_bottle', height: 0.205, labelCode: 'LÁC 5%', glassTint: 0xfef3c7, stopperKind: 'cork' },
  acido_azelaico: { shape: 'ceramic_jar', height: 0.155, labelCode: 'AZE 10%', ceramicColor: 0xe6dcd0, stopperKind: 'lid' },
  // 2. Retinoides
  retinol: { shape: 'square_apothecary', height: 0.178, labelCode: 'RET 0.3', glassTint: 0xddd6fe, stopperKind: 'brass' },
  retinal: { shape: 'rounded_flask', height: 0.215, labelCode: 'RTN .05', glbKey: 'flaskRound' },
  adapaleno: { shape: 'cork_phial', height: 0.16, labelCode: 'ADP 0.1', glassTint: 0xc4b5fd, stopperKind: 'cork' },
  // 3. Antioxidantes
  vitamina_c: { shape: 'narrow_dropper', height: 0.192, labelCode: 'VIT C', glassTint: 0xfde68a, stopperKind: 'dropper' },
  vitamina_e: { shape: 'rounded_flask', height: 0.182, labelCode: 'VIT E', glassTint: 0xfef08a, stopperKind: 'cork' },
  acido_ferulico: { shape: 'long_neck_bottle', height: 0.208, labelCode: 'FER 0.5', glassTint: 0xd97706, stopperKind: 'cork' },
  // 4. Hidratantes
  acido_hialuronico: { shape: 'rounded_flask', height: 0.218, labelCode: 'HIALU', glbKey: 'potionBlue' },
  glicerina_pura: { shape: 'square_apothecary', height: 0.175, labelCode: 'GLIC 5', glassTint: 0xe0f2fe, stopperKind: 'cork' },
  urea_purificada: { shape: 'cork_phial', height: 0.155, labelCode: 'UREA 5', glassTint: 0xbae6fd, stopperKind: 'cork' },
  // 5. Barrera
  ceramidas_complejo: { shape: 'ceramic_jar', height: 0.16, labelCode: 'CER 3:1', ceramicColor: 0xcfe2d8, stopperKind: 'lid' },
  niacinamida_5: { shape: 'rounded_flask', height: 0.215, labelCode: 'B3 5%', glbKey: 'potionGreen' },
  pantenol_b5: { shape: 'long_neck_bottle', height: 0.198, labelCode: 'B5 5%', glassTint: 0xd1fae5, stopperKind: 'dropper' },
  // 6. Filtros solares
  filtro_uv_amplio: { shape: 'square_apothecary', height: 0.188, labelCode: 'SPF 50+', glassTint: 0xfef3c7, stopperKind: 'brass' },
  filtro_mineral_zinc: { shape: 'ceramic_jar', height: 0.165, labelCode: 'ZnO 50', ceramicColor: 0xe8e0d2, stopperKind: 'lid' },
  // 7. Antiacné
  peroxido_benzoilo: { shape: 'rounded_flask', height: 0.212, labelCode: 'BPO 2.5', glbKey: 'poisonSkullBottle' },
  azufre_coloidal: { shape: 'ceramic_jar', height: 0.16, labelCode: 'AZUF 3%', ceramicColor: 0xd8c39b, stopperKind: 'lid' },
};

const CAULDRON_WORLD_TARGET = new THREE.Vector3(-0.55, 1.18, 0.04);

export type ShelfEraVisualStyle = 'egipto' | 'roma' | 'renacimiento' | 'siglo20' | 'actualidad';

function createPlaqueCanvasTexture(
  title: string,
  icon: string,
  accentHex: string,
  maxAnisotropy: number,
  subtitle?: string,
  eraStyle: ShelfEraVisualStyle = 'renacimiento'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (eraStyle === 'actualidad') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 256);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 1008, 240);
      ctx.fillStyle = accentHex;
      ctx.fillRect(24, 24, 28, 208);
      ctx.font = 'bold 76px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(icon, 72, subtitle ? 96 : 128);
      ctx.font = subtitle ? 'bold 64px sans-serif' : 'bold 72px sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(title, 192, subtitle ? 84 : 128, 790);
      if (subtitle) {
        ctx.font = '500 42px sans-serif';
        ctx.fillStyle = '#1e293b';
        ctx.fillText(subtitle, 192, 184, 790);
      }
    } else if (eraStyle === 'siglo20') {
      grad.addColorStop(0, '#fbf8ee');
      grad.addColorStop(1, '#eee6d0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 256);
      ctx.strokeStyle = '#0e4a5e';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 1008, 240);
      ctx.fillStyle = '#0e4a5e';
      ctx.fillRect(24, 24, 28, 208);
      ctx.font = 'bold 76px Georgia, serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0b3540';
      ctx.fillText(icon, 72, subtitle ? 96 : 128);
      ctx.font = subtitle ? 'bold 64px Georgia, serif' : 'bold 72px Georgia, serif';
      ctx.fillStyle = '#072228';
      ctx.fillText(title, 192, subtitle ? 84 : 128, 790);
      if (subtitle) {
        ctx.font = '700 42px "JetBrains Mono", monospace';
        ctx.fillStyle = '#1e4e5f';
        ctx.fillText(subtitle, 192, 184, 790);
      }
    } else {
      grad.addColorStop(0, eraStyle === 'roma' ? '#4a221c' : '#332014');
      grad.addColorStop(1, eraStyle === 'roma' ? '#26100d' : '#1a1009');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 256);

      ctx.strokeStyle = eraStyle === 'egipto' ? '#f59e0b' : '#d4af37';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 1008, 240);

      ctx.fillStyle = accentHex;
      ctx.fillRect(24, 24, 28, 208);

      ctx.font = 'bold 82px Georgia, serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffbeb';
      ctx.fillText(icon, 76, subtitle ? 98 : 128);

      ctx.font = subtitle ? 'bold 66px Georgia, serif' : 'bold 76px Georgia, serif';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(title, 196, subtitle ? 86 : 128, 785);

      if (subtitle) {
        ctx.font = '500 44px sans-serif';
        ctx.fillStyle = '#fde68a';
        ctx.fillText(subtitle, 196, 186, 785);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function splitLabelLines(rawText: string, maxCharsPerLine: number = 14): string[] {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxCharsPerLine) return [clean];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === 1) {
        // Keep max 2 lines clean on small physical bottle surface
        const rest = words.slice(words.indexOf(w)).join(' ');
        if (rest.length > maxCharsPerLine + 2) {
          lines.push(`${rest.slice(0, maxCharsPerLine + 1).trim()}…`);
        } else {
          lines.push(rest);
        }
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

function createBottleLabelTexture(
  labelTitle: string,
  familyColorHex: string,
  liquidColorHex: string,
  maxAnisotropy: number,
  eraStyle: ShelfEraVisualStyle = 'renacimiento',
  subCode?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const lines = splitLabelLines(labelTitle, 14);
    const hasSub = Boolean(subCode);

    const bgTop =
      eraStyle === 'actualidad' ? '#ffffff' : eraStyle === 'siglo20' ? '#f6efe0' : '#f8efdc';
    const bgBottom =
      eraStyle === 'actualidad' ? '#f1f5f9' : eraStyle === 'siglo20' ? '#e9dfc4' : '#ede0c4';
    const borderCol =
      eraStyle === 'actualidad' ? '#64748b' : eraStyle === 'siglo20' ? '#1e4e5f' : '#7c532c';
    const textCol =
      eraStyle === 'actualidad' ? '#0f172a' : eraStyle === 'siglo20' ? '#102a33' : '#261409';
    const subCol =
      eraStyle === 'actualidad' ? '#334155' : eraStyle === 'siglo20' ? '#2c5360' : '#5e3c1e';
    const fontStack =
      eraStyle === 'actualidad'
        ? '700 44px "Plus Jakarta Sans", sans-serif'
        : eraStyle === 'siglo20'
          ? '700 42px "JetBrains Mono", monospace'
          : '700 44px Georgia, serif';

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 244);

    // Family accent bar on left
    ctx.fillStyle = familyColorHex;
    ctx.fillRect(16, 16, 26, 224);

    // Liquid indicator drop dot top-right
    ctx.fillStyle = liquidColorHex;
    ctx.beginPath();
    ctx.arc(466, 44, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.stroke();

    ctx.fillStyle = textCol;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = lines.length === 1 && labelTitle.length > 10 ? fontStack.replace('44px', '38px').replace('42px', '36px') : fontStack;

    const centerX = 266;
    if (lines.length === 1) {
      ctx.fillText(lines[0], centerX, hasSub ? 108 : 128, 392);
    } else {
      ctx.fillText(lines[0], centerX, hasSub ? 82 : 98, 392);
      ctx.fillText(lines[1], centerX, hasSub ? 136 : 158, 392);
    }

    if (subCode) {
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillStyle = subCol;
      ctx.fillText(subCode, centerX, 206, 380);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createExtrudedMouldedShelf(lengthZ: number, depthX: number, thickness: number): THREE.ExtrudeGeometry {
  // Profile in XY (X = depth from back wall, Y = thickness), extruded along Z then centered
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(depthX - 0.03, 0);
  shape.lineTo(depthX - 0.012, thickness * 0.42);
  shape.lineTo(depthX, thickness * 0.65);
  shape.lineTo(depthX, thickness);
  shape.lineTo(0, thickness);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: lengthZ,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  // Rotate so profile X stays +X (out from wall), Y stays +Y (up), extrusion Z becomes centered along Z
  geom.translate(0, 0, -lengthZ * 0.5);
  geom.computeVertexNormals();
  return geom;
}

function createCorbelBracketGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.055, 0);
  shape.quadraticCurveTo(0.11, 0.09, 0.24, 0.14);
  shape.lineTo(0.32, 0.14);
  shape.lineTo(0.32, 0.175);
  shape.lineTo(0, 0.175);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geom.translate(0, -0.175, -0.016);
  geom.computeVertexNormals();
  return geom;
}

function createLotusReliefGeometry(): THREE.ExtrudeGeometry {
  // Low-poly Egyptian stepped lotus/sun-disc decorative arch crest
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0);
  shape.lineTo(-0.14, 0.045);
  shape.lineTo(-0.06, 0.055);
  shape.lineTo(0, 0.11);
  shape.lineTo(0.06, 0.055);
  shape.lineTo(0.14, 0.045);
  shape.lineTo(0.22, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  geom.rotateY(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds sculpted low-poly stylized vessels with authentic silhouettes (lathe, beveled prisms,
 * cork/dropper stoppers, and internal colored liquid) so no 20 bottles ever look like clones.
 */
function buildProceduralVessel(
  config: IngredientVesselConfig,
  liquidColorHex: string,
  isSoftwareGl: boolean,
  castShadow: boolean,
  labelTexture?: THREE.CanvasTexture
): { group: THREE.Group; liquidMesh?: THREE.Mesh } {
  const group = new THREE.Group();
  const h = config.height;
  const liqColor = new THREE.Color(liquidColorHex);

  const corkMat = new THREE.MeshStandardMaterial({
    color: 0xa67c52,
    roughness: 0.88,
    metalness: 0.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99a3b,
    roughness: 0.25,
    metalness: 0.85,
  });

  const makeGlassMat = (tint = 0xeaf6ff) =>
    new THREE.MeshPhysicalMaterial({
      color: tint,
      roughness: 0.08,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.94,
      ior: 1.5,
      thickness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: isSoftwareGl ? false : true,
    });

  const makeLiquidMat = () =>
    new THREE.MeshStandardMaterial({
      color: liqColor,
      emissive: liqColor,
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.05,
    });

  let liquidMesh: THREE.Mesh | undefined;

  if (config.shape === 'narrow_dropper') {
    const bodyH = h * 0.72;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.025, 0),
      new THREE.Vector2(0.027, bodyH * 0.72),
      new THREE.Vector2(0.013, bodyH * 0.9),
      new THREE.Vector2(0.013, bodyH),
      new THREE.Vector2(0.016, bodyH * 1.02),
    ];
    const bottle = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), makeGlassMat(config.glassTint));
    bottle.castShadow = castShadow;
    bottle.renderOrder = 2;
    group.add(bottle);

    liquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.021, bodyH * 0.56, 10),
      makeLiquidMat()
    );
    liquidMesh.position.y = bodyH * 0.31;
    group.add(liquidMesh);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, h * 0.11, 10), brassMat);
    collar.position.y = bodyH + h * 0.05;
    const bulb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, h * 0.11, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.55 })
    );
    bulb.position.y = bodyH + h * 0.15;
    group.add(collar, bulb);
  } else if (config.shape === 'rounded_flask') {
    const r = h * 0.27;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.65, 0),
      new THREE.Vector2(r, r * 0.75),
      new THREE.Vector2(r * 0.92, r * 1.38),
      new THREE.Vector2(r * 0.34, r * 1.85),
      new THREE.Vector2(r * 0.34, h * 0.84),
      new THREE.Vector2(r * 0.44, h * 0.86),
    ];
    const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), makeGlassMat(config.glassTint));
    glass.castShadow = castShadow;
    glass.renderOrder = 2;
    group.add(glass);

    liquidMesh = new THREE.Mesh(new THREE.SphereGeometry(r * 0.82, 12, 10), makeLiquidMat());
    liquidMesh.scale.set(1, 0.78, 1);
    liquidMesh.position.y = r * 0.82;
    group.add(liquidMesh);

    const capMat = config.stopperKind === 'brass' ? brassMat : corkMat;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.27, h * 0.16, 10), capMat);
    cork.position.y = h * 0.9;
    group.add(cork);
  } else if (config.shape === 'square_apothecary') {
    const w = h * 0.23;
    const sq = new THREE.Shape();
    sq.moveTo(-w, -w * 0.7);
    sq.lineTo(-w * 0.7, -w);
    sq.lineTo(w * 0.7, -w);
    sq.lineTo(w, -w * 0.7);
    sq.lineTo(w, w * 0.7);
    sq.lineTo(w * 0.7, w);
    sq.lineTo(-w * 0.7, w);
    sq.lineTo(-w, w * 0.7);
    sq.closePath();

    const bodyH = h * 0.68;
    const bodyGeom = new THREE.ExtrudeGeometry(sq, {
      depth: bodyH,
      steps: 1,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1,
    });
    bodyGeom.rotateX(-Math.PI / 2);
    const body = new THREE.Mesh(bodyGeom, makeGlassMat(config.glassTint));
    body.position.y = 0.005;
    body.castShadow = castShadow;
    body.renderOrder = 2;
    group.add(body);

    liquidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.45, bodyH * 0.62, w * 1.45),
      makeLiquidMat()
    );
    liquidMesh.position.y = bodyH * 0.36;
    group.add(liquidMesh);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.48, w * 0.56, h * 0.14, 8),
      makeGlassMat(config.glassTint)
    );
    neck.position.y = bodyH + h * 0.07;
    const capMat = config.stopperKind === 'brass' ? brassMat : corkMat;
    const stopper = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.52, w * 0.44, h * 0.16, 8), capMat);
    stopper.position.y = bodyH + h * 0.18;
    group.add(neck, stopper);
  } else if (config.shape === 'ceramic_jar') {
    const r = h * 0.3;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.74, 0),
      new THREE.Vector2(r, h * 0.36),
      new THREE.Vector2(r * 0.94, h * 0.66),
      new THREE.Vector2(r * 0.72, h * 0.76),
      new THREE.Vector2(r * 0.82, h * 0.82),
    ];
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: config.ceramicColor ?? 0xd8cfc2,
      roughness: 0.64,
      metalness: 0.04,
    });
    const jar = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), ceramicMat);
    jar.castShadow = castShadow;
    group.add(jar);

    // Colored ceramic glaze collar band identifying ingredient color subtly
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.96, 0.0045, 8, 16),
      new THREE.MeshStandardMaterial({ color: liqColor, roughness: 0.35 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = h * 0.54;
    group.add(band);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.76, r * 0.8, h * 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.55 })
    );
    lid.position.y = h * 0.86;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 8), brassMat);
    knob.position.y = h * 0.96;
    group.add(lid, knob);
  } else if (config.shape === 'long_neck_bottle') {
    const r = h * 0.21;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.9, 0),
      new THREE.Vector2(r, h * 0.32),
      new THREE.Vector2(r * 0.68, h * 0.48),
      new THREE.Vector2(r * 0.3, h * 0.58),
      new THREE.Vector2(r * 0.26, h * 0.88),
      new THREE.Vector2(r * 0.36, h * 0.91),
    ];
    const bottle = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), makeGlassMat(config.glassTint));
    bottle.castShadow = castShadow;
    bottle.renderOrder = 2;
    group.add(bottle);

    liquidMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.78, h * 0.34, 10), makeLiquidMat());
    liquidMesh.position.y = h * 0.2;
    group.add(liquidMesh);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.32, r * 0.24, h * 0.12, 10),
      config.stopperKind === 'dropper' ? brassMat : corkMat
    );
    cap.position.y = h * 0.94;
    group.add(cap);
  } else if (config.shape === 'cork_phial') {
    const r = h * 0.26;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 1.04, h * 0.72, 10),
      makeGlassMat(config.glassTint)
    );
    body.position.y = h * 0.36;
    body.castShadow = castShadow;
    body.renderOrder = 2;
    group.add(body);

    liquidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.82, r * 0.84, h * 0.48, 10),
      makeLiquidMat()
    );
    liquidMesh.position.y = h * 0.28;
    group.add(liquidMesh);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.0045, 6, 12), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = h * 0.71;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.62, h * 0.26, 10), corkMat);
    cork.position.y = h * 0.84;
    group.add(rim, cork);
  } else if (config.shape === 'alabaster_vase') {
    const r = h * 0.26;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.58, 0),
      new THREE.Vector2(r * 0.52, h * 0.12),
      new THREE.Vector2(r, h * 0.48),
      new THREE.Vector2(r * 0.84, h * 0.74),
      new THREE.Vector2(r * 0.46, h * 0.84),
      new THREE.Vector2(r * 0.62, h * 0.92),
    ];
    const alabasterMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4ebd9,
      roughness: 0.36,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.18,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xfef3c7),
    });
    const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), alabasterMat);
    vase.castShadow = castShadow;
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.88, 0.004, 6, 16),
      new THREE.MeshStandardMaterial({ color: liqColor, roughness: 0.42 })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = h * 0.68;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.48, h * 0.12, 12), alabasterMat);
    lid.position.y = h * 0.95;
    group.add(vase, trim, lid);
  } else {
    // clay_amphora
    const r = h * 0.25;
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.44, 0),
      new THREE.Vector2(r, h * 0.46),
      new THREE.Vector2(r * 0.82, h * 0.72),
      new THREE.Vector2(r * 0.38, h * 0.85),
      new THREE.Vector2(r * 0.48, h * 0.96),
    ];
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xb9683c,
      roughness: 0.84,
      metalness: 0.02,
    });
    const amphora = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), clayMat);
    amphora.castShadow = castShadow;
    group.add(amphora);

    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h * 0.84, side * r * 0.38),
        new THREE.Vector3(0, h * 0.78, side * r * 0.92),
        new THREE.Vector3(0, h * 0.56, side * r * 0.92),
      ]);
      const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0055, 6, false), clayMat);
      group.add(handle);
    });
    const waxSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.36, r * 0.34, h * 0.08, 10),
      new THREE.MeshStandardMaterial({ color: liqColor, roughness: 0.55 })
    );
    waxSeal.position.y = h * 0.96;
    group.add(waxSeal);
  }

  // Attach small crisp apothecary parchment label facing +X (player side)
  if (labelTexture) {
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTexture,
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    if (config.shape === 'square_apothecary') {
      const w = h * 0.23;
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.48, h * 0.24), labelMat);
      lbl.rotation.y = Math.PI / 2;
      lbl.position.set(w + 0.0055, h * 0.36, 0);
      lbl.renderOrder = 3;
      group.add(lbl);
    } else {
      const labelR =
        config.shape === 'narrow_dropper'
          ? 0.0275
          : config.shape === 'cork_phial'
            ? h * 0.268
            : config.shape === 'ceramic_jar'
              ? h * 0.295
              : config.shape === 'long_neck_bottle'
                ? h * 0.205
                : h * 0.26;
      const labelY =
        config.shape === 'long_neck_bottle'
          ? h * 0.22
          : config.shape === 'ceramic_jar'
            ? h * 0.36
            : h * 0.34;
      const labelH = Math.min(0.036, h * 0.22);
      const lblGeom = new THREE.CylinderGeometry(
        labelR,
        labelR,
        labelH,
        12,
        1,
        true,
        Math.PI * 0.5 - 0.52,
        1.04
      );
      const lbl = new THREE.Mesh(lblGeom, labelMat);
      lbl.position.y = labelY;
      lbl.renderOrder = 3;
      group.add(lbl);
    }
  }

  return { group, liquidMesh };
}

function createBowlWithPowder(colorHex: number, radius = 0.068, castShadow = false): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.48, 0),
    new THREE.Vector2(radius * 0.92, radius * 0.42),
    new THREE.Vector2(radius, radius * 0.65),
  ];
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0x9c5b37,
    roughness: 0.74,
    metalness: 0.04,
  });
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), bowlMat);
  bowl.castShadow = castShadow;
  const powder = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.78, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 })
  );
  powder.scale.set(1, 0.45, 1);
  powder.position.y = radius * 0.28;
  g.add(bowl, powder);
  return g;
}

export function buildAlchemistShelvesRig(options: BuildShelvesOptions): AlchemistShelvesRig {
  const {
    castShadow,
    isSoftwareGl,
    isLowQuality,
    maxAnisotropy,
    woodGrainTex,
    stoneSurfaceTex,
    glowSpriteTex,
    initialFamily,
    initialEra,
    initialMode,
    onDiagnosticsChange,
  } = options;

  const rootGroup = new THREE.Group();
  const interactiveEntries: AlchemistShelvesRig['interactiveEntries'] = [];
  const modernEntries: AlchemistShelvesRig['interactiveEntries'] = [];
  const anchors: ShelfAnchorRecord[] = [];
  const modernAnchors: ShelfAnchorRecord[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const eraModelReports = new Map<ModelKey, ShelfModelReport>();
  const modernModelReports = new Map<ModelKey, ShelfModelReport>();
  let currentMode: ShelfDisplayMode = initialMode;
  let isDisposed = false;

  const reportEraModel = (key: ModelKey, outcome: ShelfModelOutcome, errorMessage?: string) => {
    eraModelReports.set(key, { key, outcome, scope: 'era', errorMessage });
    onDiagnosticsChange?.();
  };

  const reportModernModel = (key: ModelKey, outcome: ShelfModelOutcome, errorMessage?: string) => {
    modernModelReports.set(key, { key, outcome, scope: 'modern_shelf', errorMessage });
    onDiagnosticsChange?.();
  };

  // Shared architectural materials that adapt progressively with the selected era
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    map: woodGrainTex,
    roughness: 0.64,
    metalness: 0.04,
    envMapIntensity: 0.55,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2010,
    map: woodGrainTex,
    roughness: 0.58,
    metalness: 0.05,
    envMapIntensity: 0.52,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc99c68,
    map: stoneSurfaceTex,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc48b43,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 0.95,
  });
  const trayWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452512,
    map: woodGrainTex,
    roughness: 0.52,
    metalness: 0.08,
    envMapIntensity: 0.58,
  });
  const retroSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2c5666,
    roughness: 0.34,
    metalness: 0.48,
    envMapIntensity: 0.78,
  });
  const retroCreamMat = new THREE.MeshStandardMaterial({
    color: 0xebe3cc,
    roughness: 0.42,
    metalness: 0.2,
    envMapIntensity: 0.65,
  });
  const modernQuartzMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.06,
    envMapIntensity: 0.82,
  });
  const modernSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.18,
    metalness: 0.85,
    envMapIntensity: 0.95,
  });
  const temperedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.76,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.52,
  });

  // --- 1. ARCHITECTURAL SHELF CARCASS (Era-adaptive pilasters, trims, brackets & decks) ---
  const wallX = -3.37;
  const centerZ = -0.2;
  const shelfWidthZ = 2.24;
  const shelfDepthX = 0.52;
  const shelfYLevels = {
    lower: 0.84,
    central: 1.3,
    upper: 1.78,
  };

  // Adaptive back dado & slab (becomes glazed tile in XX & clean quartz backsplash in Actualidad)
  const stoneWainscot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.78, shelfWidthZ + 0.34),
    stoneMat
  );
  stoneWainscot.position.set(wallX + 0.05, 0.39, centerZ);
  stoneWainscot.receiveShadow = true;
  rootGroup.add(stoneWainscot);

  const stoneBackSlab = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.56, shelfWidthZ + 0.08),
    stoneMat
  );
  stoneBackSlab.position.set(wallX + 0.01, 1.52, centerZ);
  stoneBackSlab.receiveShadow = true;
  rootGroup.add(stoneBackSlab);

  // A1. Egyptian battered sandstone temple pilasters
  const egyptPilastersGroup = new THREE.Group();
  [-1.36, 0.96].forEach((pz) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.24), stoneMat);
    plinth.position.set(wallX + 0.15, 0.12, pz);
    plinth.castShadow = castShadow;
    plinth.receiveShadow = true;

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 1.92, 4), stoneMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.set(wallX + 0.1, 1.2, pz);
    shaft.castShadow = castShadow;
    shaft.receiveShadow = true;

    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), stoneMat);
    capital.position.set(wallX + 0.14, 2.2, pz);

    const copperRing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.18), copperMat);
    copperRing.position.set(wallX + 0.11, 2.12, pz);

    egyptPilastersGroup.add(plinth, shaft, capital, copperRing);
  });
  rootGroup.add(egyptPilastersGroup);

  // A2. Roman fluted marble pilasters with Pompeian dado plinths & bronze collars
  const romaPilastersGroup = new THREE.Group();
  const romaPlinthMat = new THREE.MeshStandardMaterial({ color: 0x7c231b, roughness: 0.56 });
  [-1.36, 0.96].forEach((pz) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.22), romaPlinthMat);
    plinth.position.set(wallX + 0.13, 0.11, pz);
    const torusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.07, 16), stoneMat);
    torusBase.position.set(wallX + 0.11, 0.255, pz);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 1.84, 14), stoneMat);
    colShaft.position.set(wallX + 0.11, 1.2, pz);
    colShaft.castShadow = castShadow;
    const bronzeNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.04, 16), copperMat);
    bronzeNeck.position.set(wallX + 0.11, 2.13, pz);
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.24), stoneMat);
    capital.position.set(wallX + 0.13, 2.2, pz);
    romaPilastersGroup.add(plinth, torusBase, colShaft, bronzeNeck, capital);
  });
  rootGroup.add(romaPilastersGroup);

  // B. Renaissance carved walnut pilasters (replaces temple columns in Renacimiento)
  const renPilastersGroup = new THREE.Group();
  [-1.34, 0.94].forEach((pz) => {
    const oakBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.18), darkWoodMat);
    oakBase.position.set(wallX + 0.11, 0.11, pz);
    const oakPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.94, 0.12), darkWoodMat);
    oakPost.position.set(wallX + 0.09, 1.18, pz);
    oakPost.castShadow = castShadow;
    const oakCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.16), woodMat);
    oakCap.position.set(wallX + 0.11, 2.18, pz);
    renPilastersGroup.add(oakBase, oakPost, oakCap);
  });
  rootGroup.add(renPilastersGroup);

  // C. Carved wooden side cheeks, moulded cornice & scroll corbels (Egipto, Roma, Renacimiento)
  const classicalWoodFrameGroup = new THREE.Group();
  const sideCheekGeom = new THREE.BoxGeometry(shelfDepthX - 0.04, 1.38, 0.045);
  [-1.26, 0.86].forEach((cz) => {
    const cheek = new THREE.Mesh(sideCheekGeom, darkWoodMat);
    cheek.position.set(wallX + (shelfDepthX - 0.04) * 0.5 + 0.02, 1.48, cz);
    cheek.castShadow = castShadow;
    cheek.receiveShadow = true;
    classicalWoodFrameGroup.add(cheek);
  });

  const corniceGeom = createExtrudedMouldedShelf(shelfWidthZ + 0.18, shelfDepthX + 0.06, 0.075);
  const topCornice = new THREE.Mesh(corniceGeom, darkWoodMat);
  topCornice.position.set(wallX, 2.16, centerZ);
  topCornice.castShadow = castShadow;
  classicalWoodFrameGroup.add(topCornice);

  const egyptReliefMesh = new THREE.Mesh(createLotusReliefGeometry(), copperMat);
  egyptReliefMesh.position.set(wallX + shelfDepthX + 0.05, 2.23, centerZ);
  classicalWoodFrameGroup.add(egyptReliefMesh);

  // Roman Pompeian frieze crest bar (visible ONLY in Roma)
  const romaCrestGroup = new THREE.Group();
  const romaFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, shelfWidthZ + 0.14), stoneMat);
  romaFrieze.position.set(wallX + shelfDepthX + 0.01, 2.25, centerZ);
  const romaBronzeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, shelfWidthZ + 0.16), copperMat);
  romaBronzeStrip.position.set(wallX + shelfDepthX + 0.015, 2.22, centerZ);
  romaCrestGroup.add(romaFrieze, romaBronzeStrip);
  classicalWoodFrameGroup.add(romaCrestGroup);

  const corbelGeom = createCorbelBracketGeometry();
  const corbelZs = [-1.22, -0.52, 0.14, 0.82];
  [shelfYLevels.lower, shelfYLevels.central, shelfYLevels.upper].forEach((sy) => {
    corbelZs.forEach((bz) => {
      const bracket = new THREE.Mesh(corbelGeom, copperMat);
      bracket.position.set(wallX + 0.02, sy - 0.052, bz);
      bracket.castShadow = castShadow;
      classicalWoodFrameGroup.add(bracket);
    });
  });
  rootGroup.add(classicalWoodFrameGroup);

  // D1. Siglo XX retro laboratory vitrine uprights, tubular chrome brackets & cream header
  const retroFrameGroup = new THREE.Group();
  [-1.3, 0.9].forEach((mz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.2, 12), retroSteelMat);
    post.position.set(wallX + 0.05, 1.1, mz);
    post.castShadow = castShadow;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), copperMat);
    cap.position.set(wallX + 0.05, 2.21, mz);
    retroFrameGroup.add(post, cap);
  });
  const retroHeader = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX + 0.02, 0.045, shelfWidthZ + 0.1), retroSteelMat);
  retroHeader.position.set(wallX + shelfDepthX * 0.5, 2.2, centerZ);
  const retroCreamTrim = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, shelfWidthZ + 0.12), retroCreamMat);
  retroCreamTrim.position.set(wallX + shelfDepthX + 0.01, 2.2, centerZ);
  retroFrameGroup.add(retroHeader, retroCreamTrim);
  [shelfYLevels.lower, shelfYLevels.central, shelfYLevels.upper].forEach((sy) => {
    [-1.2, -0.2, 0.8].forEach((bz) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX - 0.06, 0.02, 0.024), copperMat);
      arm.position.set(wallX + (shelfDepthX - 0.06) * 0.5 + 0.04, sy - 0.048, bz);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), copperMat);
      strut.position.set(wallX + 0.14, sy - 0.09, bz);
      strut.rotation.z = -0.65;
      retroFrameGroup.add(arm, strut);
    });
  });
  rootGroup.add(retroFrameGroup);

  // D2. Actualidad minimalist cantilevered anodized steel & backlit header
  const modernFrameGroup = new THREE.Group();
  [-1.3, 0.9].forEach((mz) => {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.18, 0.036), modernSteelMat);
    channel.position.set(wallX + 0.03, 1.12, mz);
    channel.castShadow = castShadow;
    modernFrameGroup.add(channel);
  });
  const modernHeader = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX, 0.028, shelfWidthZ + 0.06), modernQuartzMat);
  modernHeader.position.set(wallX + shelfDepthX * 0.5, 2.18, centerZ);
  const modernLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.01, shelfWidthZ),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    })
  );
  modernLedStrip.position.set(wallX + 0.2, 2.162, centerZ);
  modernLedStrip.layers.enable(BLOOM_LAYER);
  modernFrameGroup.add(modernHeader, modernLedStrip);
  rootGroup.add(modernFrameGroup);

  // Era-distinct shelf decks & central family dividers (no shared carved wood moulding in 20th/21st C)
  const bayWidthZ = 2.08 / FAMILY_ORDER.length; // ~0.297m per family bay
  const bayStartZ = -1.24;

  // 1) Classical beveled wood decks & wood dividers (Egipto, Roma, Renacimiento)
  const classicalDecksGroup = new THREE.Group();
  const deckGeom = createExtrudedMouldedShelf(shelfWidthZ, shelfDepthX, 0.052);
  [shelfYLevels.lower, shelfYLevels.central, shelfYLevels.upper].forEach((sy) => {
    const deck = new THREE.Mesh(deckGeom, woodMat);
    deck.position.set(wallX, sy - 0.052, centerZ);
    deck.castShadow = castShadow;
    deck.receiveShadow = true;
    classicalDecksGroup.add(deck);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, shelfWidthZ - 0.02), copperMat);
    trim.position.set(wallX + shelfDepthX + 0.005, sy - 0.015, centerZ);
    classicalDecksGroup.add(trim);
  });
  for (let i = 1; i < FAMILY_ORDER.length; i++) {
    const divZ = bayStartZ + i * bayWidthZ;
    const divider = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX - 0.14, 0.24, 0.018), darkWoodMat);
    divider.position.set(wallX + (shelfDepthX - 0.14) * 0.5 + 0.02, shelfYLevels.central + 0.12, divZ);
    divider.castShadow = castShadow;
    classicalDecksGroup.add(divider);
  }
  rootGroup.add(classicalDecksGroup);

  // 2) Siglo XX enameled flat lab decks with front brass/nickel guard rails & glass dividers
  const retroDecksGroup = new THREE.Group();
  [shelfYLevels.lower, shelfYLevels.central, shelfYLevels.upper].forEach((sy) => {
    const flatDeck = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX, 0.036, shelfWidthZ), retroCreamMat);
    flatDeck.position.set(wallX + shelfDepthX * 0.5, sy - 0.022, centerZ);
    flatDeck.castShadow = castShadow;
    flatDeck.receiveShadow = true;
    const metalEdge = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.038, shelfWidthZ), retroSteelMat);
    metalEdge.position.set(wallX + shelfDepthX + 0.004, sy - 0.022, centerZ);
    const guardRail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, shelfWidthZ - 0.04, 8), copperMat);
    guardRail.rotation.x = Math.PI / 2;
    guardRail.position.set(wallX + shelfDepthX - 0.018, sy + 0.022, centerZ);
    retroDecksGroup.add(flatDeck, metalEdge, guardRail);
  });
  for (let i = 1; i < FAMILY_ORDER.length; i++) {
    const divZ = bayStartZ + i * bayWidthZ;
    const glassDiv = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX - 0.14, 0.22, 0.01), temperedGlassMat);
    glassDiv.position.set(wallX + (shelfDepthX - 0.14) * 0.5 + 0.02, shelfYLevels.central + 0.11, divZ);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX - 0.14, 0.014, 0.018), copperMat);
    clip.position.set(wallX + (shelfDepthX - 0.14) * 0.5 + 0.02, shelfYLevels.central + 0.007, divZ);
    retroDecksGroup.add(glassDiv, clip);
  }
  rootGroup.add(retroDecksGroup);

  // 3) Actualidad slim quartz cantilevered decks, tempered glass dividers & stainless lips
  const modernDecksGroup = new THREE.Group();
  [shelfYLevels.lower, shelfYLevels.central, shelfYLevels.upper].forEach((sy) => {
    const quartzDeck = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX, 0.026, shelfWidthZ), modernQuartzMat);
    quartzDeck.position.set(wallX + shelfDepthX * 0.5, sy - 0.016, centerZ);
    quartzDeck.castShadow = castShadow;
    quartzDeck.receiveShadow = true;
    const steelLip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.028, shelfWidthZ), modernSteelMat);
    steelLip.position.set(wallX + shelfDepthX + 0.003, sy - 0.016, centerZ);
    modernDecksGroup.add(quartzDeck, steelLip);
  });
  for (let i = 1; i < FAMILY_ORDER.length; i++) {
    const divZ = bayStartZ + i * bayWidthZ;
    const glassDiv = new THREE.Mesh(new THREE.BoxGeometry(shelfDepthX - 0.16, 0.21, 0.008), temperedGlassMat);
    glassDiv.position.set(wallX + (shelfDepthX - 0.16) * 0.5 + 0.02, shelfYLevels.central + 0.105, divZ);
    modernDecksGroup.add(glassDiv);
  }
  rootGroup.add(modernDecksGroup);

  // Decorative wall_shelf GLB loaded lazily ONLY in Renacimiento (never polluting other eras)
  let wallShelfObj: THREE.Object3D | null = null;
  let wallShelfLoading = false;
  let wallShelfState: { status: ShelfModelOutcome; err?: string } | null = null;
  const ensureRenWallShelf = (eraId: string) => {
    if (eraId !== 'renacimiento') {
      if (wallShelfObj) wallShelfObj.visible = false;
      return;
    }
    if (wallShelfObj) {
      wallShelfObj.visible = true;
      if (wallShelfState) {
        reportEraModel('wallShelf', wallShelfState.status, wallShelfState.err);
      }
      return;
    }
    if (wallShelfLoading) return;
    wallShelfLoading = true;
    loadModelWithDiagnostics('wallShelf').then((res) => {
      wallShelfLoading = false;
      if (isDisposed) return;
      if (res.status === 'SUCCESS' && res.scene) {
        normalizeAndPlaceModel(res.scene, {
          targetHeight: 0.34,
          position: [wallX + 0.16, 2.24, -0.2],
          rotationY: Math.PI / 2,
          castShadow,
          receiveShadow: true,
        });
        wallShelfObj = res.scene;
        rootGroup.add(res.scene);
        wallShelfState = { status: 'loaded' };
      } else {
        wallShelfState = { status: 'error', err: res.errorMessage };
      }
      if (upperEraReqId > 0) {
        // Only surface in diagnostics when Renacimiento is currently active
        if (currentEraId === 'renacimiento' && wallShelfState) {
          reportEraModel('wallShelf', wallShelfState.status, wallShelfState.err);
        }
        if (wallShelfObj) wallShelfObj.visible = currentEraId === 'renacimiento';
      }
    });
  };
  let currentEraId = initialEra.id;

  // Helper to create an interactive anchor with glow halo & discrete selection particles
  const registerInteractiveAnchor = (
    slotId: string,
    parent: THREE.Group,
    pos: [number, number, number],
    accentHex: string,
    payload: ShelfInteractivePayload,
    initialVisual?: { group: THREE.Group; liquidMesh?: THREE.Mesh }
  ): ShelfAnchorRecord => {
    const anchorRoot = new THREE.Group();
    anchorRoot.position.set(pos[0], pos[1], pos[2]);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.044, 0.068, 22),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.003;
    glowRing.layers.enable(BLOOM_LAYER);
    glowRing.raycast = () => {};
    anchorRoot.add(glowRing);

    const visualGroup = new THREE.Group();
    anchorRoot.add(visualGroup);

    if (initialVisual) {
      visualGroup.add(initialVisual.group);
    }

    // Discrete rising micro-sparkles visible ONLY while selected (very subtle, selective bloom)
    let sparklePoints: THREE.Points | undefined;
    let sparkleSeeds: Float32Array | undefined;
    if (!isLowQuality) {
      const pCount = 5;
      const pPos = new Float32Array(pCount * 3);
      sparkleSeeds = new Float32Array(pCount);
      for (let i = 0; i < pCount; i++) {
        sparkleSeeds[i] = i / pCount;
        pPos[i * 3] = Math.cos(i * 1.3) * 0.05;
        pPos[i * 3 + 1] = 0.04 + (i / pCount) * 0.18;
        pPos[i * 3 + 2] = Math.sin(i * 1.3) * 0.05;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        color: accentHex,
        size: 0.024,
        map: glowSpriteTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      sparklePoints = new THREE.Points(pGeo, pMat);
      sparklePoints.visible = false;
      sparklePoints.layers.enable(BLOOM_LAYER);
      sparklePoints.raycast = () => {};
      anchorRoot.add(sparklePoints);
    }

    // Calibrated invisible hit proxy matching bottle silhouette so adjacent vessels don't steal rays
    const hitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.19, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 0.095;
    hitProxy.userData = {
      interactionType: payload.kind,
      slotId,
      ingredientId: payload.ingredient?.id,
      familyId: payload.family,
    };
    visualGroup.add(hitProxy);

    anchorRoot.userData = {
      interactionType: payload.kind,
      slotId,
      ingredientId: payload.ingredient?.id,
      familyId: payload.family,
      dragHook: payload.dragHook,
    };

    parent.add(anchorRoot);

    const record: ShelfAnchorRecord = {
      slotId,
      rootGroup: anchorRoot,
      visualGroup,
      baseY: pos[1],
      basePos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      liquidMesh: initialVisual?.liquidMesh,
      liquidBaseScaleY: initialVisual?.liquidMesh ? initialVisual.liquidMesh.scale.y : 1,
      glowRing,
      sparklePoints,
      sparkleSeeds,
      payload,
      isSelected: false,
      selectAnim: 0,
    };

    anchors.push(record);
    interactiveEntries.push({
      mesh: anchorRoot,
      payload,
      anchor: record,
    });

    return record;
  };

  // --- 2. CENTRAL SHELF (y = 1.30): SEPARATED STRICTLY BY MODE ---
  // In 'alquimia' / 'mitos': shows the 7 Chemical Families & 20 DETAILED_INGREDIENTS.
  // In 'historia': hides modern cosmetic bottles and shows ONLY historical era preparations.
  const centralShelfGroup = new THREE.Group();
  centralShelfGroup.visible = initialMode !== 'historia';
  rootGroup.add(centralShelfGroup);

  const historicalCentralGroup = new THREE.Group();
  historicalCentralGroup.visible = initialMode === 'historia';
  rootGroup.add(historicalCentralGroup);

  const familyHighlightFrames: Map<ChemicalFamilyId, THREE.Mesh> = new Map();
  const modernPlaqueSlots: {
    famId: ChemicalFamilyId;
    backing: THREE.Mesh;
    face: THREE.Mesh;
    tex: THREE.CanvasTexture;
  }[] = [];
  const pendingModernGlbs: {
    glbKey: ModelKey;
    height: number;
    record: ShelfAnchorRecord;
    labelTex: THREE.CanvasTexture;
    tagBacking: THREE.Mesh;
    loaded: boolean;
  }[] = [];
  const modernTagBackings: THREE.Mesh[] = [];

  FAMILY_ORDER.forEach((famId, famIdx) => {
    const famMeta = CHEMICAL_FAMILIES[famId];
    const bayCenterZ = bayStartZ + (famIdx + 0.5) * bayWidthZ;

    // Recessed tray in bay
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.014, bayWidthZ - 0.04), trayWoodMat);
    tray.position.set(wallX + 0.27, shelfYLevels.central + 0.007, bayCenterZ);
    tray.receiveShadow = true;
    centralShelfGroup.add(tray);

    // Subtle colored inlay strip along tray front to identify family at a glance
    const inlayMat = new THREE.MeshStandardMaterial({
      color: famMeta.colorHex,
      emissive: famMeta.colorHex,
      emissiveIntensity: famId === initialFamily ? 0.45 : 0.08,
      roughness: 0.4,
    });
    const inlayStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, bayWidthZ - 0.07), inlayMat);
    inlayStrip.position.set(wallX + 0.46, shelfYLevels.central + 0.016, bayCenterZ);
    centralShelfGroup.add(inlayStrip);
    familyHighlightFrames.set(famId, inlayStrip);

    // Era-adaptive interactive nameplate on shelf front edge
    const initStyle: ShelfEraVisualStyle =
      initialEra.id === 'egipto' ||
      initialEra.id === 'roma' ||
      initialEra.id === 'renacimiento' ||
      initialEra.id === 'siglo20' ||
      initialEra.id === 'actualidad'
        ? initialEra.id
        : 'renacimiento';
    const plaqueTex = createPlaqueCanvasTexture(
      SHORT_FAMILY_LABEL[famId],
      famMeta.icon,
      famMeta.colorHex,
      maxAnisotropy,
      undefined,
      initStyle
    );
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(wallX + shelfDepthX + 0.008, shelfYLevels.central - 0.024, bayCenterZ);
    plaqueGroup.rotation.z = 0.18;

    const plaqueBacking = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.052, bayWidthZ - 0.055),
      darkWoodMat
    );
    const plaqueFace = new THREE.Mesh(
      new THREE.PlaneGeometry(bayWidthZ - 0.062, 0.046),
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.38,
        metalness: 0.08,
      })
    );
    plaqueFace.rotation.y = Math.PI / 2;
    plaqueFace.position.x = 0.005;
    plaqueGroup.add(plaqueBacking, plaqueFace);
    centralShelfGroup.add(plaqueGroup);
    modernPlaqueSlots.push({ famId, backing: plaqueBacking, face: plaqueFace, tex: plaqueTex });

    interactiveEntries.push({
      mesh: plaqueGroup,
      payload: {
        kind: 'family_plaque',
        slotId: `family_${famId}`,
        family: famId,
      },
    });

    // Ingredients in this family (never invented, 100% from DETAILED_INGREDIENTS)
    const famIngredients = DETAILED_INGREDIENTS.filter((ing) => ing.family === famId);
    const needsRiser = famIngredients.length >= 3;
    if (needsRiser) {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, bayWidthZ - 0.07), woodMat);
      riser.position.set(wallX + 0.16, shelfYLevels.central + 0.03, bayCenterZ);
      riser.receiveShadow = true;
      centralShelfGroup.add(riser);
    }

    famIngredients.forEach((ing, idx) => {
      const cfg = INGREDIENT_VESSEL_MAP[ing.id] ?? {
        shape: 'rounded_flask',
        height: 0.15,
      };

      // Position cleanly in front/back staggered grid within the bay
      let localX = wallX + 0.34;
      let localZ = bayCenterZ;
      let localY = shelfYLevels.central + 0.015;

      if (famIngredients.length === 2) {
        localX = wallX + (idx === 0 ? 0.34 : 0.21);
        localZ = bayCenterZ + (idx === 0 ? -0.055 : 0.055);
      } else if (famIngredients.length === 3) {
        if (idx < 2) {
          localX = wallX + 0.35;
          localZ = bayCenterZ + (idx === 0 ? -0.068 : 0.068);
        } else {
          localX = wallX + 0.17;
          localZ = bayCenterZ;
          localY = shelfYLevels.central + 0.047;
        }
      } else if (famIngredients.length >= 4) {
        const isFront = idx < 2;
        localX = wallX + (isFront ? 0.35 : 0.17);
        localZ = bayCenterZ + (idx % 2 === 0 ? -0.068 : 0.068);
        localY = isFront ? shelfYLevels.central + 0.015 : shelfYLevels.central + 0.047;
      }

      const slotId = `ing_${ing.id}`;
      const cleanBottleTitle = ing.name.split('(')[0].trim();
      const labelTex = createBottleLabelTexture(
        cleanBottleTitle,
        famMeta.colorHex,
        ing.liquidColor,
        maxAnisotropy,
        initStyle,
        `${SHORT_FAMILY_LABEL[ing.family]} · ${ing.timing === 'AM_PM' ? 'AM/PM' : ing.timing}`
      );
      disposableTextures.push(labelTex);

      const payload: ShelfInteractivePayload = {
        kind: 'ingredient',
        slotId,
        ingredient: ing,
        family: ing.family,
        dragHook: {
          dragReady: true,
          dragState: 'ready',
          ingredientId: ing.id,
          familyId: ing.family,
          slotId,
          worldHomePos: new THREE.Vector3(localX, localY, localZ),
          cauldronTargetWorldPos: CAULDRON_WORLD_TARGET.clone(),
        },
      };

      const builtVessel = buildProceduralVessel(cfg, ing.liquidColor, isSoftwareGl, castShadow, labelTex);
      const record = registerInteractiveAnchor(
        slotId,
        centralShelfGroup,
        [localX, localY, localZ],
        ing.liquidColor,
        payload,
        builtVessel
      );
      record.topOffsetY = cfg.height + 0.032;
      modernAnchors.push(record);
      modernEntries.push({ mesh: record.rootGroup, payload, anchor: record });

      if (cfg.glbKey) {
        const tagBacking = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.025, 0.052), darkWoodMat);
        modernTagBackings.push(tagBacking);
        pendingModernGlbs.push({
          glbKey: cfg.glbKey,
          height: cfg.height,
          record,
          labelTex,
          tagBacking,
          loaded: false,
        });
      }
    });
  });

  // Lazy-load modern 7-family GLB signature bottles ONLY when entering alquimia/mitos (never in Historia mode)
  let modernGlbsStarted = false;
  const ensureModernShelfGlbs = () => {
    if (modernGlbsStarted || currentMode === 'historia') return;
    modernGlbsStarted = true;
    pendingModernGlbs.forEach((entry) => {
      loadModelWithDiagnostics(entry.glbKey).then((res) => {
        if (isDisposed) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: entry.height,
            position: [0, 0, 0],
            rotationY: Math.PI / 2,
            castShadow,
            receiveShadow: true,
          });
          const toRemove = entry.record.visualGroup.children.filter(
            (c) => !(c instanceof THREE.Mesh && !c.material.visible)
          );
          toRemove.forEach((c) => {
            entry.record.visualGroup.remove(c);
            disposeObjectResources(c);
          });
          entry.record.visualGroup.add(res.scene);

          const glbTagGroup = new THREE.Group();
          glbTagGroup.position.set(0.056, 0.032, 0);
          glbTagGroup.rotation.z = 0.24;
          const tagFace = new THREE.Mesh(
            new THREE.PlaneGeometry(0.048, 0.022),
            new THREE.MeshStandardMaterial({
              map: entry.labelTex,
              roughness: 0.65,
              metalness: 0.04,
            })
          );
          tagFace.rotation.y = Math.PI / 2;
          tagFace.position.x = 0.003;
          glbTagGroup.add(entry.tagBacking, tagFace);
          entry.record.visualGroup.add(glbTagGroup);

          entry.record.liquidMesh = undefined;
          entry.loaded = true;
          reportModernModel(entry.glbKey, 'loaded');
        } else {
          // Procedural vessel stays intact as honest fallback; report actual load status
          const outcome: ShelfModelOutcome =
            res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error';
          reportModernModel(entry.glbKey, outcome, res.errorMessage);
        }
      });
    });
  };

  // Snapshot all modern entries (plaques + 20 modern ingredient vessels) so we can isolate modes cleanly
  const allModernInteractiveEntries = [...interactiveEntries];

  // --- 3. UPPER SHELF (y = 1.78): HISTORICAL EXTRACTS & COMPONENTS (ADAPTED TO ERA) ---
  const upperEraGroup = new THREE.Group();
  rootGroup.add(upperEraGroup);

  // Subtle era nameplate on the upper shelf lip
  const upperPlaqueGroup = new THREE.Group();
  upperPlaqueGroup.position.set(wallX + shelfDepthX + 0.01, shelfYLevels.upper - 0.022, centerZ);
  upperPlaqueGroup.rotation.z = 0.18;
  const upperPlaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.048, 0.56), darkWoodMat);
  const upperPlaqueFaceMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 });
  const upperPlaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.044), upperPlaqueFaceMat);
  upperPlaqueMesh.rotation.y = Math.PI / 2;
  upperPlaqueMesh.position.x = 0.006;
  upperPlaqueGroup.add(upperPlaqueBacking, upperPlaqueMesh);
  rootGroup.add(upperPlaqueGroup);

  let currentUpperEraTex: THREE.CanvasTexture | null = null;
  let upperEraReqId = 0;

  // --- 4. LOWER SHELF (y = 0.84): PREPARATION & STORAGE (PURPOSEFUL EQUIPMENT + ERA RESERVES) ---
  const lowerEraGroup = new THREE.Group();
  rootGroup.add(lowerEraGroup);

  const buildUpperAndLowerForEra = (era: HistoricalEra, modeOverride?: ShelfDisplayMode) => {
    const reqId = ++upperEraReqId;
    currentEraId = era.id;
    if (modeOverride) {
      currentMode = modeOverride;
    }

    const isHistoryMode = currentMode === 'historia';
    centralShelfGroup.visible = !isHistoryMode;
    historicalCentralGroup.visible = isHistoryMode;

    // Reset per-era model report map cleanly so only current-era shelf GLBs are counted
    eraModelReports.clear();

    // Clear previous era anchors from anchors[] & interactiveEntries[]
    for (let i = anchors.length - 1; i >= 0; i--) {
      if (!modernAnchors.includes(anchors[i])) {
        anchors.splice(i, 1);
      }
    }
    interactiveEntries.length = 0;
    if (!isHistoryMode) {
      interactiveEntries.push(...allModernInteractiveEntries);
      ensureModernShelfGlbs();
    }

    while (historicalCentralGroup.children.length > 0) {
      const c = historicalCentralGroup.children[0];
      historicalCentralGroup.remove(c);
      disposeObjectResources(c);
    }
    while (upperEraGroup.children.length > 0) {
      const c = upperEraGroup.children[0];
      upperEraGroup.remove(c);
      disposeObjectResources(c);
    }
    while (lowerEraGroup.children.length > 0) {
      const c = lowerEraGroup.children[0];
      lowerEraGroup.remove(c);
      disposeObjectResources(c);
    }

    // Update upper plaque with era-faithful typography and frame style
    const eraVisualStyle: ShelfEraVisualStyle =
      era.id === 'egipto' ||
      era.id === 'roma' ||
      era.id === 'renacimiento' ||
      era.id === 'siglo20' ||
      era.id === 'actualidad'
        ? era.id
        : 'renacimiento';
    const plaqueAccent =
      era.id === 'egipto'
        ? '#d97706'
        : era.id === 'roma'
          ? '#9b2c2c'
          : era.id === 'renacimiento'
            ? '#b45309'
            : era.id === 'siglo20'
              ? '#0e7490'
              : '#0284c7';

    if (currentUpperEraTex) currentUpperEraTex.dispose();
    currentUpperEraTex = createPlaqueCanvasTexture(
      era.name,
      era.badgeIcon,
      plaqueAccent,
      maxAnisotropy,
      `Extractos · ${era.period}`,
      eraVisualStyle
    );
    (upperPlaqueMesh.material as THREE.MeshStandardMaterial).map = currentUpperEraTex;
    (upperPlaqueMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    // Restyle modern 7-family plaques & backings so 21st/20th C shelves never show dark medieval wood plaques
    const targetPlaqueMat =
      era.id === 'actualidad' ? modernSteelMat : era.id === 'siglo20' ? retroSteelMat : darkWoodMat;
    upperPlaqueBacking.material = targetPlaqueMat;
    modernTagBackings.forEach((tb) => {
      tb.material = targetPlaqueMat;
    });
    modernPlaqueSlots.forEach((slot) => {
      const famMeta = CHEMICAL_FAMILIES[slot.famId];
      slot.tex.dispose();
      slot.tex = createPlaqueCanvasTexture(
        SHORT_FAMILY_LABEL[slot.famId],
        famMeta.icon,
        famMeta.colorHex,
        maxAnisotropy,
        undefined,
        eraVisualStyle
      );
      slot.backing.material = targetPlaqueMat;
      const fMat = slot.face.material as THREE.MeshStandardMaterial;
      fMat.map = slot.tex;
      fMat.needsUpdate = true;
    });

    // Progressive era material & architectural frame/deck transformation
    if (era.id === 'egipto') {
      stoneMat.color.set(0xcfa46e);
      stoneMat.roughness = 0.86;
      stoneMat.map = stoneSurfaceTex;
      woodMat.color.set(0x6b3a1c);
      woodMat.roughness = 0.64;
      woodMat.map = woodGrainTex;
      darkWoodMat.color.set(0x422311);
      darkWoodMat.map = woodGrainTex;
      trayWoodMat.color.set(0x4b2914);
      copperMat.color.set(0xd4af37);
      copperMat.metalness = 0.84;
      copperMat.roughness = 0.28;
      egyptPilastersGroup.visible = true;
      romaPilastersGroup.visible = false;
      renPilastersGroup.visible = false;
      classicalWoodFrameGroup.visible = true;
      retroFrameGroup.visible = false;
      modernFrameGroup.visible = false;
      classicalDecksGroup.visible = true;
      retroDecksGroup.visible = false;
      modernDecksGroup.visible = false;
      egyptReliefMesh.visible = true;
      romaCrestGroup.visible = false;
    } else if (era.id === 'roma') {
      stoneMat.color.set(0xefe7da);
      stoneMat.roughness = 0.36;
      stoneMat.map = stoneSurfaceTex;
      woodMat.color.set(0x6e4326);
      woodMat.roughness = 0.5;
      woodMat.map = woodGrainTex;
      darkWoodMat.color.set(0x521d18); // Pompeian crimson-walnut accent
      darkWoodMat.map = woodGrainTex;
      trayWoodMat.color.set(0x5b281d);
      copperMat.color.set(0xc89b3c);
      copperMat.metalness = 0.82;
      copperMat.roughness = 0.26;
      egyptPilastersGroup.visible = false;
      romaPilastersGroup.visible = true;
      renPilastersGroup.visible = false;
      classicalWoodFrameGroup.visible = true;
      retroFrameGroup.visible = false;
      modernFrameGroup.visible = false;
      classicalDecksGroup.visible = true;
      retroDecksGroup.visible = false;
      modernDecksGroup.visible = false;
      egyptReliefMesh.visible = false;
      romaCrestGroup.visible = true;
    } else if (era.id === 'renacimiento') {
      stoneMat.color.set(0x5c4c42);
      stoneMat.roughness = 0.82;
      stoneMat.map = stoneSurfaceTex;
      woodMat.color.set(0x4a2a18);
      woodMat.roughness = 0.54;
      woodMat.map = woodGrainTex;
      darkWoodMat.color.set(0x2d180e);
      darkWoodMat.map = woodGrainTex;
      trayWoodMat.color.set(0x3a2012);
      copperMat.color.set(0xb8683c);
      copperMat.metalness = 0.85;
      copperMat.roughness = 0.28;
      egyptPilastersGroup.visible = false;
      romaPilastersGroup.visible = false;
      renPilastersGroup.visible = true;
      classicalWoodFrameGroup.visible = true;
      retroFrameGroup.visible = false;
      modernFrameGroup.visible = false;
      classicalDecksGroup.visible = true;
      retroDecksGroup.visible = false;
      modernDecksGroup.visible = false;
      egyptReliefMesh.visible = false;
      romaCrestGroup.visible = false;
    } else if (era.id === 'siglo20') {
      stoneMat.color.set(0xebe3cc); // Retro laboratory cream plaster
      stoneMat.roughness = 0.52;
      stoneMat.map = null;
      woodMat.color.set(0x28536b); // Petrol-blue vintage lab cabinetry
      woodMat.roughness = 0.4;
      woodMat.map = null;
      darkWoodMat.color.set(0x3b5954); // Sage green enamel trim
      darkWoodMat.map = null;
      trayWoodMat.color.set(0x334e58);
      copperMat.color.set(0x94a3b8); // Brushed nickel/steel brackets
      copperMat.metalness = 0.78;
      copperMat.roughness = 0.26;
      egyptPilastersGroup.visible = false;
      romaPilastersGroup.visible = false;
      renPilastersGroup.visible = false;
      classicalWoodFrameGroup.visible = false;
      retroFrameGroup.visible = true;
      modernFrameGroup.visible = false;
      classicalDecksGroup.visible = false;
      retroDecksGroup.visible = true;
      modernDecksGroup.visible = false;
      egyptReliefMesh.visible = false;
      romaCrestGroup.visible = false;
    } else {
      stoneMat.color.set(0xf1f5f9); // Clean clinical matte white wall dado
      stoneMat.roughness = 0.28;
      stoneMat.map = null;
      woodMat.color.set(0xe2e8f0); // White/cool-gray laboratory shelf deck
      woodMat.roughness = 0.22;
      woodMat.map = null;
      darkWoodMat.color.set(0x94a3b8); // Anodized aluminum trim
      darkWoodMat.map = null;
      trayWoodMat.color.set(0xdbe4ee);
      copperMat.color.set(0xdbe4ee); // Polished stainless steel hardware
      copperMat.metalness = 0.88;
      copperMat.roughness = 0.16;
      egyptPilastersGroup.visible = false;
      romaPilastersGroup.visible = false;
      renPilastersGroup.visible = false;
      classicalWoodFrameGroup.visible = false;
      retroFrameGroup.visible = false;
      modernFrameGroup.visible = true;
      classicalDecksGroup.visible = false;
      retroDecksGroup.visible = false;
      modernDecksGroup.visible = true;
      egyptReliefMesh.visible = false;
      romaCrestGroup.visible = false;
    }
    stoneMat.needsUpdate = true;
    woodMat.needsUpdate = true;
    darkWoodMat.needsUpdate = true;

    ensureRenWallShelf(era.id);
    onDiagnosticsChange?.();

    // CENTRAL SHELF IN HISTORY MODE: Dedicated display of ONLY the selected era's documented practices
    const buildCentralHistoricalTray = () => {
      if (!isHistoryMode) return;
      const histSlotZs = [-0.95, -0.45, 0.05, 0.55];
      era.treatments.slice(0, 4).forEach((tr, idx) => {
        const slotZ = histSlotZs[idx];
        const slotX = wallX + (idx % 2 === 0 ? 0.34 : 0.24);
        const slotY = shelfYLevels.central + 0.018;

        // Tray beneath each documented historical vessel
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.016, 0.38), trayWoodMat);
        tray.position.set(wallX + 0.28, shelfYLevels.central + 0.008, slotZ);
        tray.receiveShadow = true;
        historicalCentralGroup.add(tray);

        // Front nameplate plaque on central shelf lip for the historical preparation
        const plaqueTex = createPlaqueCanvasTexture(
          tr.name.slice(0, 18),
          tr.isHarmful ? '⚠️' : era.badgeIcon,
          tr.isHarmful ? '#EF4444' : '#10B981',
          maxAnisotropy,
          tr.isHarmful ? 'Práctica riesgosa' : 'Práctica histórica',
          eraVisualStyle
        );
        disposableTextures.push(plaqueTex);
        const pGroup = new THREE.Group();
        pGroup.position.set(wallX + shelfDepthX + 0.008, shelfYLevels.central - 0.024, slotZ);
        pGroup.rotation.z = 0.18;
        const plaqueBackingMat =
          era.id === 'actualidad' ? modernSteelMat : era.id === 'siglo20' ? retroSteelMat : darkWoodMat;
        const pBack = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.052, 0.36), plaqueBackingMat);
        const pFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.34, 0.046),
          new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.38, metalness: 0.06 })
        );
        pFace.rotation.y = Math.PI / 2;
        pFace.position.x = 0.005;
        pGroup.add(pBack, pFace);
        historicalCentralGroup.add(pGroup);

        let vCfg: IngredientVesselConfig;
        if (era.id === 'egipto') {
          const cfgs: IngredientVesselConfig[] = [
            { shape: 'clay_amphora', height: 0.21, glbKey: 'egyptClayAmphora' },
            { shape: 'alabaster_vase', height: 0.2, glbKey: 'egyptCanopicJar' },
            { shape: 'alabaster_vase', height: 0.185 },
            { shape: 'ceramic_jar', height: 0.165, ceramicColor: 0x3b3532 },
          ];
          vCfg = cfgs[idx];
        } else if (era.id === 'roma') {
          const cfgs: IngredientVesselConfig[] = [
            { shape: 'clay_amphora', height: 0.205 },
            { shape: 'ceramic_jar', height: 0.165, ceramicColor: 0x8f3a2e },
            { shape: 'alabaster_vase', height: 0.195 },
            { shape: 'long_neck_bottle', height: 0.205, glassTint: 0xd1fae5 },
          ];
          vCfg = cfgs[idx];
        } else if (era.id === 'renacimiento') {
          const cfgs: IngredientVesselConfig[] = [
            { shape: 'ceramic_jar', height: 0.175, ceramicColor: 0xe6dfd3 },
            { shape: 'cork_phial', height: 0.17, glassTint: 0xfde68a },
            { shape: 'rounded_flask', height: 0.19, glassTint: 0xfef9c3 },
            { shape: 'long_neck_bottle', height: 0.21, glassTint: 0xfbcfe8 },
          ];
          vCfg = cfgs[idx];
        } else if (era.id === 'siglo20') {
          const cfgs: IngredientVesselConfig[] = [
            { shape: 'square_apothecary', height: 0.185, glassTint: 0xd9f99d },
            { shape: 'long_neck_bottle', height: 0.205, glassTint: 0xf59e0b },
            { shape: 'ceramic_jar', height: 0.16, ceramicColor: 0xdbeafe },
            { shape: 'narrow_dropper', height: 0.195, glassTint: 0xddd6fe },
          ];
          vCfg = cfgs[idx];
        } else {
          const cfgs: IngredientVesselConfig[] = [
            { shape: 'square_apothecary', height: 0.185, glassTint: 0xfef3c7, stopperKind: 'brass' },
            { shape: 'ceramic_jar', height: 0.165, ceramicColor: 0xd1fae5, stopperKind: 'lid' },
            { shape: 'narrow_dropper', height: 0.195, glassTint: 0xbae6fd, stopperKind: 'dropper' },
            { shape: 'rounded_flask', height: 0.18, glassTint: 0xe0f2fe, stopperKind: 'brass' },
          ];
          vCfg = cfgs[idx];
        }

        const cleanHistTitle = tr.name.split('(')[0].trim();
        const labelTex = createBottleLabelTexture(
          cleanHistTitle,
          tr.isHarmful ? '#EF4444' : '#10B981',
          tr.liquidColor,
          maxAnisotropy,
          eraVisualStyle,
          tr.isHarmful ? 'Riesgo histórico' : era.name
        );
        disposableTextures.push(labelTex);

        const slotId = `hist_central_${era.id}_${tr.id}`;
        const built = buildProceduralVessel(vCfg, tr.liquidColor, isSoftwareGl, castShadow, labelTex);
        const rec = registerInteractiveAnchor(
          slotId,
          historicalCentralGroup,
          [slotX, slotY, slotZ],
          tr.liquidColor,
          {
            kind: 'historical_extract',
            slotId,
            treatment: tr,
            eraName: era.name,
            eraPeriod: era.period,
          },
          built
        );
        rec.topOffsetY = vCfg.height + 0.032;

        if (vCfg.glbKey) {
          const gKey = vCfg.glbKey;
          loadModelWithDiagnostics(gKey).then((res) => {
            if (isDisposed || upperEraReqId !== reqId) return;
            if (res.status === 'SUCCESS' && res.scene) {
              normalizeAndPlaceModel(res.scene, {
                targetHeight: vCfg.height,
                position: [0, 0, 0],
                rotationY: Math.PI / 2,
                castShadow,
                receiveShadow: true,
              });
              const toRemove = rec.visualGroup.children.filter(
                (c) => !(c instanceof THREE.Mesh && !c.material.visible)
              );
              toRemove.forEach((c) => {
                rec.visualGroup.remove(c);
                disposeObjectResources(c);
              });
              rec.visualGroup.add(res.scene);
              rec.liquidMesh = undefined;
              reportEraModel(gKey, 'loaded');
            } else {
              reportEraModel(
                gKey,
                res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error',
                res.errorMessage
              );
            }
          });
        }
      });
    };
    buildCentralHistoricalTray();

    // UPPER SHELF: Trays + 4 Historical Era Extracts (shown cleanly on upper deck in both modes without modern actives)
    const upperTrayZs = [-0.82, 0.42];
    upperTrayZs.forEach((tz) => {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.014, 0.92), trayWoodMat);
      tray.position.set(wallX + 0.27, shelfYLevels.upper + 0.007, tz);
      tray.receiveShadow = true;
      upperEraGroup.add(tray);
    });

    const upperSlotZs = [-1.04, -0.58, 0.18, 0.64];
    era.treatments.slice(0, 4).forEach((tr, idx) => {
      const slotZ = upperSlotZs[idx];
      const slotX = wallX + (idx % 2 === 0 ? 0.31 : 0.22);
      const slotY = shelfYLevels.upper + 0.015;

      // Choose historically faithful vessel shapes + GLB per era
      let vesselCfg: IngredientVesselConfig;
      if (era.id === 'egipto') {
        const egyptShapes: IngredientVesselConfig[] = [
          { shape: 'clay_amphora', height: 0.19, glbKey: 'egyptClayAmphora' },
          { shape: 'alabaster_vase', height: 0.175, glbKey: 'egyptCanopicJar' },
          { shape: 'alabaster_vase', height: 0.155 },
          { shape: 'ceramic_jar', height: 0.135, ceramicColor: 0x3b3532 },
        ];
        vesselCfg = egyptShapes[idx];
      } else if (era.id === 'roma') {
        const romaShapes: IngredientVesselConfig[] = [
          { shape: 'clay_amphora', height: 0.185 },
          { shape: 'ceramic_jar', height: 0.135, ceramicColor: 0x8f3a2e },
          { shape: 'alabaster_vase', height: 0.165 },
          { shape: 'long_neck_bottle', height: 0.175, glassTint: 0xd1fae5 },
        ];
        vesselCfg = romaShapes[idx];
      } else if (era.id === 'renacimiento') {
        const renShapes: IngredientVesselConfig[] = [
          { shape: 'ceramic_jar', height: 0.14, ceramicColor: 0xe6dfd3 },
          { shape: 'cork_phial', height: 0.14, glassTint: 0xfde68a },
          { shape: 'rounded_flask', height: 0.16, glassTint: 0xfef9c3 },
          { shape: 'long_neck_bottle', height: 0.18, glassTint: 0xfbcfe8 },
        ];
        vesselCfg = renShapes[idx];
      } else if (era.id === 'siglo20') {
        const s20Shapes: IngredientVesselConfig[] = [
          { shape: 'square_apothecary', height: 0.15, glassTint: 0xd9f99d },
          { shape: 'long_neck_bottle', height: 0.175, glassTint: 0xf59e0b },
          { shape: 'ceramic_jar', height: 0.13, ceramicColor: 0xdbeafe },
          { shape: 'narrow_dropper', height: 0.165, glassTint: 0xddd6fe },
        ];
        vesselCfg = s20Shapes[idx];
      } else {
        const actShapes: IngredientVesselConfig[] = [
          { shape: 'square_apothecary', height: 0.155, glassTint: 0xfef3c7, stopperKind: 'brass' },
          { shape: 'ceramic_jar', height: 0.135, ceramicColor: 0xd1fae5, stopperKind: 'lid' },
          { shape: 'narrow_dropper', height: 0.165, glassTint: 0xbae6fd, stopperKind: 'dropper' },
          { shape: 'rounded_flask', height: 0.15, glassTint: 0xe0f2fe, stopperKind: 'brass' },
        ];
        vesselCfg = actShapes[idx];
      }

      const slotId = `era_${era.id}_${tr.id}`;
      const built = buildProceduralVessel(vesselCfg, tr.liquidColor, isSoftwareGl, castShadow);
      const record = registerInteractiveAnchor(
        slotId,
        upperEraGroup,
        [slotX, slotY, slotZ],
        tr.liquidColor,
        {
          kind: 'historical_extract',
          slotId,
          treatment: tr,
          eraName: era.name,
          eraPeriod: era.period,
        },
        built
      );

      if (vesselCfg.glbKey) {
        const gKey = vesselCfg.glbKey;
        loadModelWithDiagnostics(gKey).then((res) => {
          if (isDisposed || upperEraReqId !== reqId) return;
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: vesselCfg.height,
              position: [0, 0, 0],
              rotationY: Math.PI / 2,
              castShadow,
              receiveShadow: true,
            });
            const toRemove = record.visualGroup.children.filter(
              (c) => !(c instanceof THREE.Mesh && !c.material.visible)
            );
            toRemove.forEach((c) => {
              record.visualGroup.remove(c);
              disposeObjectResources(c);
            });
            record.visualGroup.add(res.scene);
            record.liquidMesh = undefined;
            reportEraModel(gKey, 'loaded');
          } else {
            reportEraModel(
              gKey,
              res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error',
              res.errorMessage
            );
          }
        });
      }
    });

    // Era-specific center shelf decorative accents (strictly compatible & differentiated per period)
    if (era.id === 'egipto') {
      loadModelWithDiagnostics('herbBundle').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.15,
            position: [wallX + 0.24, shelfYLevels.upper + 0.004, -0.2],
            rotationY: 0.4,
            castShadow,
          });
          upperEraGroup.add(res.scene);
          reportEraModel('herbBundle', 'loaded');
        } else {
          reportEraModel('herbBundle', 'error', res.errorMessage);
        }
      });
      loadModelWithDiagnostics('scroll').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.065,
            position: [wallX + 0.34, shelfYLevels.upper + 0.004, -0.2],
            rotationY: Math.PI / 2 + 0.2,
            castShadow,
          });
          upperEraGroup.add(res.scene);
          reportEraModel('scroll', 'loaded');
        } else {
          reportEraModel('scroll', 'error', res.errorMessage);
        }
      });
    } else if (era.id === 'roma') {
      // Roman marble bath tray with curved bronze strigil & blown glass unguentarium (distinct from Egypt)
      const romaCenterTray = new THREE.Group();
      romaCenterTray.position.set(wallX + 0.29, shelfYLevels.upper + 0.004, -0.2);
      const travTray = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.22), stoneMat);
      travTray.position.y = 0.007;
      const bronzeStrigil = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0065, 8, 16, Math.PI * 0.85), copperMat);
      bronzeStrigil.rotation.x = Math.PI / 2;
      bronzeStrigil.position.set(0.02, 0.02, -0.04);
      const unguentarium = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.032, 0.12, 12),
        temperedGlassMat
      );
      unguentarium.position.set(-0.02, 0.072, 0.05);
      romaCenterTray.add(travTray, bronzeStrigil, unguentarium);
      upperEraGroup.add(romaCenterTray);
    } else if (era.id === 'renacimiento') {
      loadModelWithDiagnostics('herbBundle').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.14,
            position: [wallX + 0.23, shelfYLevels.upper + 0.004, -0.2],
            rotationY: 0.4,
            castShadow,
          });
          upperEraGroup.add(res.scene);
          reportEraModel('herbBundle', 'loaded');
        } else {
          reportEraModel('herbBundle', 'error', res.errorMessage);
        }
      });
      loadModelWithDiagnostics('spellBook').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.075,
            position: [wallX + 0.34, shelfYLevels.upper + 0.004, -0.2],
            rotationY: Math.PI / 2,
            castShadow,
          });
          upperEraGroup.add(res.scene);
          reportEraModel('spellBook', 'loaded');
        } else {
          reportEraModel('spellBook', 'error', res.errorMessage);
        }
      });
    } else if (era.id === 'siglo20') {
      loadModelWithDiagnostics('flaskRound').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.16,
            position: [wallX + 0.28, shelfYLevels.upper + 0.004, -0.2],
            rotationY: 0,
            castShadow,
          });
          upperEraGroup.add(res.scene);
          reportEraModel('flaskRound', 'loaded');
        } else {
          reportEraModel('flaskRound', 'error', res.errorMessage);
        }
      });
    } else {
      // Actualidad: clean clinical sample stand (stainless steel + glass tubes, zero ancient props)
      const standGroup = new THREE.Group();
      standGroup.position.set(wallX + 0.28, shelfYLevels.upper + 0.004, -0.2);
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.18), copperMat);
      standBase.position.y = 0.007;
      standGroup.add(standBase);
      const tubeGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: 0.48,
      });
      [-0.045, 0, 0.045].forEach((tz, ti) => {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 12), tubeGlassMat);
        tube.position.set(0, 0.074, tz);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.018, 12),
          new THREE.MeshStandardMaterial({ color: ti === 0 ? 0x0ea5e9 : ti === 1 ? 0x10b981 : 0xf59e0b, roughness: 0.35 })
        );
        cap.position.set(0, 0.14, tz);
        standGroup.add(tube, cap);
      });
      upperEraGroup.add(standGroup);
    }

    // LOWER SHELF: Era-authentic laboratory instruments, trays & reserve storage
    const lowerBaseY = shelfYLevels.lower + 0.004;
    const isModernPeriod = era.id === 'actualidad';
    const isRetroPeriod = era.id === 'siglo20';

    // 1. Left Lower Instrument Station (distinct silhouette per era!)
    if (isModernPeriod) {
      // Modern composite micropipette carousel (zero ancient mortar in 21st century)
      const pipetteGroup = new THREE.Group();
      const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.02, 20), copperMat);
      baseDisc.position.y = 0.01;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 14), copperMat);
      column.position.y = 0.12;
      const topHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.016, 18), darkWoodMat);
      topHolder.position.y = 0.22;
      pipetteGroup.add(baseDisc, column, topHolder);
      [-0.045, 0.045].forEach((pz, idx) => {
        const pipBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.009, 0.005, 0.18, 10),
          new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x0284c7 : 0x0f172a, roughness: 0.3 })
        );
        pipBody.position.set(0.03, 0.14, pz);
        pipetteGroup.add(pipBody);
      });
      registerInteractiveAnchor(
        'prop_mortar',
        lowerEraGroup,
        [wallX + 0.29, lowerBaseY, -0.96],
        '#0ea5e9',
        {
          kind: 'shelf_prop',
          slotId: 'prop_mortar',
          propTitle: 'Micropipetas de precisión',
          propDescription: 'Dosificadores volumétricos modernos para formular sérums y emulsiones a pH exacto.',
        },
        { group: pipetteGroup }
      );
    } else if (isRetroPeriod) {
      // Retro analytical balance (scales GLB)
      const balanceAnchor = registerInteractiveAnchor(
        'prop_mortar',
        lowerEraGroup,
        [wallX + 0.29, lowerBaseY, -0.96],
        '#0e7490',
        {
          kind: 'shelf_prop',
          slotId: 'prop_mortar',
          propTitle: 'Balanza analítica de época',
          propDescription: 'Balanza metálica clásica del siglo XX para pesar principios activos purificados.',
        }
      );
      loadModelWithDiagnostics('scales').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.22,
            position: [0, 0, 0],
            rotationY: Math.PI / 2,
            castShadow,
          });
          balanceAnchor.visualGroup.add(res.scene);
          reportEraModel('scales', 'loaded');
        } else {
          reportEraModel('scales', 'error', res.errorMessage);
        }
      });
    } else if (era.id === 'egipto') {
      // Sculpted Egyptian basalt/sandstone grinding palette & limestone pestle
      const egyptGrinder = new THREE.Group();
      const stoneMatEg = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
      const sandRim = new THREE.MeshStandardMaterial({ color: 0xd1a068, roughness: 0.76 });
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.022, 16), sandRim);
      baseRing.position.y = 0.011;
      const mortarBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.056, 0.078, 16), stoneMatEg);
      mortarBowl.position.y = 0.055;
      mortarBowl.castShadow = castShadow;
      const pestle = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.09, 6, 10), sandRim);
      pestle.position.set(0.015, 0.095, 0.01);
      pestle.rotation.z = -0.52;
      egyptGrinder.add(baseRing, mortarBowl, pestle);
      registerInteractiveAnchor(
        'prop_mortar',
        lowerEraGroup,
        [wallX + 0.29, lowerBaseY, -0.96],
        '#d97706',
        {
          kind: 'shelf_prop',
          slotId: 'prop_mortar',
          propTitle: 'Mortero egipcio de basalto y piedra',
          propDescription: 'Mortero ritual de piedra para pulverizar resinas, miel y pigmentos minerales en el Antiguo Egipto.',
        },
        { group: egyptGrinder }
      );
    } else if (era.id === 'roma') {
      // Sculpted Roman travertine marble mortar with bronze pestle
      const romaMortar = new THREE.Group();
      const travMat = new THREE.MeshStandardMaterial({ color: 0xf1eae0, roughness: 0.34 });
      const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb8862d, roughness: 0.28, metalness: 0.8 });
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.024, 18), travMat);
      foot.position.y = 0.012;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.052, 0.084, 18), travMat);
      bowl.position.y = 0.064;
      bowl.castShadow = castShadow;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 8, 18), bronzeMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.105;
      const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.125, 10), bronzeMat);
      pestle.position.set(-0.018, 0.1, 0.01);
      pestle.rotation.z = 0.48;
      romaMortar.add(foot, bowl, lip, pestle);
      registerInteractiveAnchor(
        'prop_mortar',
        lowerEraGroup,
        [wallX + 0.29, lowerBaseY, -0.96],
        '#b8862d',
        {
          kind: 'shelf_prop',
          slotId: 'prop_mortar',
          propTitle: 'Mortero de mármol travertino romano',
          propDescription: 'Mortero termal clásico con mano de bronce para triturar pulpas vegetales, aceites y sales.',
        },
        { group: romaMortar }
      );
    } else {
      // Renacimiento: authentic apothecary mortarPestle GLB
      const mortarAnchor = registerInteractiveAnchor(
        'prop_mortar',
        lowerEraGroup,
        [wallX + 0.29, lowerBaseY, -0.96],
        '#d97706',
        {
          kind: 'shelf_prop',
          slotId: 'prop_mortar',
          propTitle: 'Mortero de boticario',
          propDescription: 'Mortero renacentista destinado a macerar flores, azufre y ungüentos de botica.',
        }
      );
      loadModelWithDiagnostics('mortarPestle').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.17,
            position: [0, 0, 0],
            rotationY: 0.6,
            castShadow,
          });
          mortarAnchor.visualGroup.add(res.scene);
          reportEraModel('mortarPestle', 'loaded');
        } else {
          reportEraModel('mortarPestle', 'error', res.errorMessage);
        }
      });
    }

    // 2. Center-Left Lower Preparation Station
    const bowlTray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.42), trayWoodMat);
    bowlTray.position.set(wallX + 0.28, lowerBaseY + 0.006, -0.44);
    bowlTray.receiveShadow = true;
    lowerEraGroup.add(bowlTray);

    if (isModernPeriod || isRetroPeriod) {
      // Graduated laboratory beakers / Erlenmeyer glass cylinders (zero clay powder bowls in 20th/21st C)
      const beakerGroup = new THREE.Group();
      const glassBeakerMat = new THREE.MeshPhysicalMaterial({
        color: isModernPeriod ? 0xe0f2fe : 0xfef3c7,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: 0.48,
      });
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 16), glassBeakerMat);
      b1.position.set(0, 0.07, -0.09);
      const b1Liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.046, 0.08, 14),
        new THREE.MeshStandardMaterial({ color: isModernPeriod ? 0x38bdf8 : 0xf59e0b, roughness: 0.2 })
      );
      b1Liq.position.set(0, 0.042, -0.09);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.11, 16), glassBeakerMat);
      b2.position.set(0.03, 0.055, 0.08);
      const b2Liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.2 })
      );
      b2Liq.position.set(0.03, 0.032, 0.08);
      const stirRod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 8), glassBeakerMat);
      stirRod.position.set(-0.01, 0.09, -0.09);
      stirRod.rotation.z = 0.25;
      beakerGroup.add(b1, b1Liq, b2, b2Liq, stirRod);

      registerInteractiveAnchor(
        'prop_bowls',
        lowerEraGroup,
        [wallX + 0.28, lowerBaseY + 0.012, -0.44],
        isModernPeriod ? '#38bdf8' : '#0e7490',
        {
          kind: 'shelf_prop',
          slotId: 'prop_bowls',
          propTitle: isModernPeriod ? 'Vasos de precipitado clínicos' : 'Probetas y matraces graduados',
          propDescription: isModernPeriod
            ? 'Material de borosilicato calibrado para medir fases acuosa y lipídica sin contaminación.'
            : 'Cristalería graduada de mediados del siglo XX para ensayar emulsiones estables.',
        },
        { group: beakerGroup }
      );
    } else {
      const bowlsGroup = new THREE.Group();
      const bowl1 = createBowlWithPowder(
        era.id === 'egipto' ? 0xd9a05b : era.id === 'roma' ? 0xe7dfd1 : 0xb45309,
        0.068,
        castShadow
      );
      bowl1.position.set(0, 0, -0.09);
      const bowl2 = createBowlWithPowder(
        era.id === 'egipto' ? 0x6b8e4e : era.id === 'roma' ? 0xc26e37 : 0xfde047,
        0.056,
        castShadow
      );
      bowl2.position.set(0.04, 0, 0.09);
      const copperSpoon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.005, 0.14), copperMat);
      copperSpoon.position.set(-0.06, 0.015, 0.02);
      copperSpoon.rotation.y = 0.35;
      bowlsGroup.add(bowl1, bowl2, copperSpoon);

      registerInteractiveAnchor(
        'prop_bowls',
        lowerEraGroup,
        [wallX + 0.28, lowerBaseY + 0.012, -0.44],
        '#f59e0b',
        {
          kind: 'shelf_prop',
          slotId: 'prop_bowls',
          propTitle: era.id === 'roma' ? 'Cuencos de ungüentos y estrígil' : 'Cuencos de dosificación',
          propDescription:
            era.id === 'roma'
              ? 'Recipientes romanos para mezclar aceites aromáticos, arcillas y pastas termales.'
              : 'Cuencos cerámicos y espátula de cobre para medir bases emulsionables y polvos minerales.',
        },
        { group: bowlsGroup }
      );
    }

    // 3. Center-Right Lower Rack (Vial Rack in modern/20thC/Renaissance, Bronze Dish/Amphora in Egypt/Rome)
    if (era.id === 'egipto' || era.id === 'roma') {
      const ewerCfg: IngredientVesselConfig =
        era.id === 'egipto'
          ? { shape: 'clay_amphora', height: 0.21, glbKey: 'egyptClayAmphora' }
          : { shape: 'alabaster_vase', height: 0.19 };
      const ewerVisual = buildProceduralVessel(ewerCfg, '#d97706', isSoftwareGl, castShadow);
      const ewerAnchor = registerInteractiveAnchor(
        'prop_vials',
        lowerEraGroup,
        [wallX + 0.28, lowerBaseY, 0.12],
        '#d97706',
        {
          kind: 'shelf_prop',
          slotId: 'prop_vials',
          propTitle: era.id === 'egipto' ? 'Ánfora de aceites prensados' : 'Frasco de aceite de termas',
          propDescription:
            era.id === 'egipto'
              ? 'Ánfora de arcilla del Nilo para resguardar aceite de moringa y ricino del calor.'
              : 'Recipiente romano de aceite de oliva purificado para limpieza lipídica antes del baño de vapor.',
        },
        ewerVisual
      );
      if (ewerCfg.glbKey) {
        const eKey = ewerCfg.glbKey;
        loadModelWithDiagnostics(eKey).then((res) => {
          if (isDisposed || upperEraReqId !== reqId) return;
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: ewerCfg.height,
              position: [0, 0, 0],
              rotationY: Math.PI / 2,
              castShadow,
            });
            const toRemove = ewerAnchor.visualGroup.children.filter(
              (c) => !(c instanceof THREE.Mesh && !c.material.visible)
            );
            toRemove.forEach((c) => {
              ewerAnchor.visualGroup.remove(c);
              disposeObjectResources(c);
            });
            ewerAnchor.visualGroup.add(res.scene);
            reportEraModel(eKey, 'loaded');
          } else {
            reportEraModel(
              eKey,
              res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error',
              res.errorMessage
            );
          }
        });
      }
    } else {
      const rackAnchor = registerInteractiveAnchor(
        'prop_vials',
        lowerEraGroup,
        [wallX + 0.28, lowerBaseY, 0.12],
        '#38bdf8',
        {
          kind: 'shelf_prop',
          slotId: 'prop_vials',
          propTitle: isModernPeriod ? 'Gradilla de muestras clínicas' : 'Gradilla de reserva',
          propDescription: isModernPeriod
            ? 'Viales estériles calibrados para pruebas de estabilidad y pH dermatológico.'
            : 'Viales de muestreo calibrados listos para ensayos de formulación.',
        }
      );
      loadModelWithDiagnostics('vialRack').then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: 0.22,
            position: [0, 0, 0],
            rotationY: Math.PI / 2,
            castShadow,
          });
          rackAnchor.visualGroup.add(res.scene);
          reportEraModel('vialRack', 'loaded');
        } else {
          reportEraModel('vialRack', 'error', res.errorMessage);
        }
      });
    }

    // 4. Right Lower Reserve Storage (Era-authentic container — NO Egyptian GLB overlap in Roma/modern eras)
    const reserveCfg: IngredientVesselConfig =
      era.id === 'egipto'
        ? { shape: 'alabaster_vase', height: 0.2, glbKey: 'egyptCanopicJar' }
        : era.id === 'roma'
          ? { shape: 'clay_amphora', height: 0.2 }
          : era.id === 'renacimiento'
            ? { shape: 'square_apothecary', height: 0.17, glassTint: 0xfde68a, stopperKind: 'brass' }
            : era.id === 'siglo20'
              ? { shape: 'square_apothecary', height: 0.17, glassTint: 0xd97706, stopperKind: 'brass' }
              : { shape: 'narrow_dropper', height: 0.18, glassTint: 0xbae6fd, stopperKind: 'dropper' };
    const reserveVisual = buildProceduralVessel(
      reserveCfg,
      isModernPeriod ? '#0ea5e9' : isRetroPeriod ? '#d97706' : '#b45309',
      isSoftwareGl,
      castShadow
    );
    const reserveAnchor = registerInteractiveAnchor(
      'prop_reserve',
      lowerEraGroup,
      [wallX + 0.28, lowerBaseY, 0.64],
      isModernPeriod ? '#0ea5e9' : '#d97706',
      {
        kind: 'shelf_prop',
        slotId: 'prop_reserve',
        propTitle:
          era.id === 'egipto'
            ? 'Vaso canopo de ungüentos'
            : era.id === 'roma'
              ? 'Ánfora de reserva termal'
              : era.id === 'renacimiento'
                ? 'Tarro de botica sellado'
                : era.id === 'siglo20'
                  ? 'Frasco ámbar de reactivos'
                  : 'Gotero opaco fotoestable',
        propDescription:
          era.id === 'egipto'
            ? 'Recipiente sellado para conservar aceites de moringa, ricino y bálsamos del Nilo.'
            : era.id === 'roma'
              ? 'Ánfora sellada de terracota para preservar aceites y aguas calmantes.'
              : era.id === 'renacimiento'
                ? 'Frasco de vidrio grueso protegido para hidrolatos florales destilados.'
                : era.id === 'siglo20'
                  ? 'Vidrio ámbar fotoprotector del siglo XX para frenar la oxidación de retinoides.'
                  : 'Envase cosmético contemporáneo hermético diseñado para proteger activos antioxidantes de la luz UV.',
      },
      reserveVisual
    );
    if (reserveCfg.glbKey) {
      const rKey = reserveCfg.glbKey;
      loadModelWithDiagnostics(rKey).then((res) => {
        if (isDisposed || upperEraReqId !== reqId) return;
        if (res.status === 'SUCCESS' && res.scene) {
          normalizeAndPlaceModel(res.scene, {
            targetHeight: reserveCfg.height,
            position: [0, 0, 0],
            rotationY: Math.PI / 2,
            castShadow,
          });
          const toRemove = reserveAnchor.visualGroup.children.filter(
            (c) => !(c instanceof THREE.Mesh && !c.material.visible)
          );
          toRemove.forEach((c) => {
            reserveAnchor.visualGroup.remove(c);
            disposeObjectResources(c);
          });
          reserveAnchor.visualGroup.add(res.scene);
          reportEraModel(rKey, 'loaded');
        } else {
          reportEraModel(
            rKey,
            res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error',
            res.errorMessage
          );
        }
      });
    }
  };

  buildUpperAndLowerForEra(initialEra, initialMode);

  const getAnchorBySlotId = (slotId: string) => anchors.find((a) => a.slotId === slotId);

  const selectSlot = (slotId: string | null) => {
    for (let i = 0; i < anchors.length; i++) {
      anchors[i].isSelected = anchors[i].slotId === slotId;
    }
  };

  const setActiveFamily = (family: ChemicalFamilyId) => {
    familyHighlightFrames.forEach((mesh, famId) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = famId === family ? 0.62 : 0.08;
      mesh.scale.set(famId === family ? 1.35 : 1.0, famId === family ? 1.4 : 1.0, 1.0);
    });
  };

  const update = (timeSec: number, deltaSec: number, reducedMotion = false) => {
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const target = a.isSelected ? 1 : 0;
      a.selectAnim = reducedMotion ? target : THREE.MathUtils.damp(a.selectAnim, target, 8.5, deltaSec);

      if (a.selectAnim > 0.002 || a.isSelected) {
        const hoverBob = reducedMotion ? 0 : Math.sin(timeSec * 2.8) * 0.004 * a.selectAnim;
        a.visualGroup.position.x = a.selectAnim * 0.062;
        a.visualGroup.position.y = a.selectAnim * 0.072 + hoverBob;
        // Orient smoothly toward the player (+X/+Z) with gentle presentation tilt
        a.visualGroup.rotation.z = -a.selectAnim * 0.14;
        a.visualGroup.rotation.y = a.selectAnim * 0.24;

        const ringMat = a.glowRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = a.selectAnim * (reducedMotion ? 0.48 : 0.48 + Math.sin(timeSec * 3.6) * 0.08);
        const ringScale = 1 + a.selectAnim * 0.22;
        a.glowRing.scale.set(ringScale, ringScale, 1);

        if (a.liquidMesh) {
          const lMat = a.liquidMesh.material as THREE.MeshStandardMaterial;
          lMat.emissiveIntensity =
            0.22 + a.selectAnim * (reducedMotion ? 0.36 : 0.36 + Math.sin(timeSec * 5.0) * 0.08);
          a.liquidMesh.rotation.z = reducedMotion ? 0 : Math.sin(timeSec * 4.2) * 0.06 * a.selectAnim;
        }

        if (a.sparklePoints && a.sparkleSeeds) {
          if (reducedMotion) {
            a.sparklePoints.visible = false;
          } else {
            a.sparklePoints.visible = a.selectAnim > 0.08;
            const pMat = a.sparklePoints.material as THREE.PointsMaterial;
            pMat.opacity = a.selectAnim * 0.65;
            const posAttr = a.sparklePoints.geometry.attributes.position as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            for (let j = 0; j < a.sparkleSeeds.length; j++) {
              a.sparkleSeeds[j] = (a.sparkleSeeds[j] + deltaSec * 0.45) % 1;
              const life = a.sparkleSeeds[j];
              const ang = timeSec * 1.4 + j * 1.35;
              const rad = 0.048 + Math.sin(life * Math.PI) * 0.018;
              arr[j * 3] = Math.cos(ang) * rad;
              arr[j * 3 + 1] = 0.05 + life * 0.2;
              arr[j * 3 + 2] = Math.sin(ang) * rad;
            }
            posAttr.needsUpdate = true;
          }
        }
      } else {
        a.visualGroup.position.x = 0;
        a.visualGroup.position.y = 0;
        a.visualGroup.rotation.z = 0;
        a.visualGroup.rotation.y = 0;
        (a.glowRing.material as THREE.MeshBasicMaterial).opacity = 0;
        if (a.sparklePoints) a.sparklePoints.visible = false;
      }
    }
  };

  const getLabelTargets = (): ShelfLabelTarget[] => {
    const out: ShelfLabelTarget[] = [];
    if (currentMode === 'historia') {
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        if (
          a.payload.kind === 'historical_extract' &&
          a.slotId.startsWith('hist_central_') &&
          a.payload.treatment
        ) {
          const tr = a.payload.treatment;
          out.push({
            slotId: a.slotId,
            kind: a.payload.kind,
            visualGroup: a.visualGroup,
            topOffsetY: a.topOffsetY ?? 0.21,
            title: tr.name,
            subtitle: tr.isHarmful ? 'Riesgo histórico' : a.payload.eraName || 'Práctica histórica',
            accentHex: tr.isHarmful ? '#D98583' : '#6BBF9B',
            badgeHex: tr.liquidColor,
            isHarmful: tr.isHarmful,
            payload: a.payload,
          });
        }
      }
      return out;
    }

    for (let i = 0; i < modernAnchors.length; i++) {
      const a = modernAnchors[i];
      if (a.payload.kind === 'ingredient' && a.payload.ingredient) {
        const ing = a.payload.ingredient;
        const famMeta = CHEMICAL_FAMILIES[ing.family];
        out.push({
          slotId: a.slotId,
          kind: a.payload.kind,
          visualGroup: a.visualGroup,
          topOffsetY: a.topOffsetY ?? 0.22,
          title: ing.name,
          subtitle: `${famMeta.name} · ${ing.timing === 'AM_PM' ? 'AM/PM' : ing.timing}`,
          accentHex: famMeta.colorHex,
          badgeHex: ing.liquidColor,
          family: ing.family,
          payload: a.payload,
        });
      }
    }
    return out;
  };

  const getActiveModelReports = (): ShelfModelReport[] => {
    const out: ShelfModelReport[] = Array.from(eraModelReports.values());
    if (currentMode !== 'historia') {
      out.push(...Array.from(modernModelReports.values()));
    }
    return out;
  };

  const dispose = () => {
    isDisposed = true;
    disposableTextures.forEach((t) => t.dispose());
    disposableTextures.length = 0;
    modernPlaqueSlots.forEach((s) => s.tex.dispose());
    if (currentUpperEraTex) {
      currentUpperEraTex.dispose();
      currentUpperEraTex = null;
    }
    disposeObjectResources(rootGroup);
  };

  return {
    rootGroup,
    interactiveEntries,
    getAnchorBySlotId,
    getLabelTargets,
    selectSlot,
    setActiveFamily,
    setEra: (era: HistoricalEra, mode?: ShelfDisplayMode) => buildUpperAndLowerForEra(era, mode),
    setMode: (mode: ShelfDisplayMode, era: HistoricalEra) => buildUpperAndLowerForEra(era, mode),
    getActiveModelReports,
    update,
    dispose,
  };
}
