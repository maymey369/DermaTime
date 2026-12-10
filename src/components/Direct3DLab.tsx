/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useCallback, useState, useId } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  SkinState,
  RoutineIngredient,
  DETAILED_INGREDIENTS,
  HistoricalEra,
  HistoricalTreatment,
  MODERN_MYTHS,
  ModernMyth,
  ChemicalFamilyId,
  CHEMICAL_FAMILIES,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import {
  MODEL_REGISTRY,
  ModelKey,
  loadModelWithDiagnostics,
  normalizeAndPlaceModel,
  disposeObjectResources,
} from '../utils/modelLoader';
import { createSkinSpiritRig, SkinSpiritRig, BLOOM_LAYER } from './SkinSpirit3D';
import { SkinEvolutionState } from '../utils/skinEvolution';
import {
  AlchemistShelvesRig,
  buildAlchemistShelvesRig,
  ShelfInteractivePayload,
  ShelfLabelTarget,
  ShelfModelOutcome,
} from './AlchemistShelves3D';
import {
  createGlowSpriteTexture,
  createStoneSurfaceTexture,
  createWoodGrainTexture,
} from '../utils/proceduralTextures';
import { getEraVisualTheme } from '../utils/eraTheme';
import { EraMedallion } from './ui/EraMedallion';
import {
  HistoricalSpecimenIllustration,
  SkinImpactDiagram,
  EraArchiveSeal,
  FormulationArchitectureDiagram,
} from './ui/EditorialIllustrations';
import { AlquimioAvatar } from './AlquimioAvatar';
import { usePrefersReducedMotion } from '../utils/usePrefersReducedMotion';
import { useAccessibleModal } from '../utils/useAccessibleModal';
import {
  Atom,
  BookOpen,
  Compass,
  FlaskConical,
  HelpCircle,
  Settings,
  ShieldCheck,
  AlertTriangle,
  Smartphone,
} from 'lucide-react';

const _destCamPos = new THREE.Vector3();
const _prevClearColor = new THREE.Color();
const _labelProjPos = new THREE.Vector3();
const _labelWorldPos = new THREE.Vector3();
const _spiritProjPos = new THREE.Vector3();
const _bottleLookPos = new THREE.Vector3();
const _bloomLayerMask = (() => {
  const layers = new THREE.Layers();
  layers.set(BLOOM_LAYER);
  return layers;
})();

const SHOW_MODEL_DIAGNOSTICS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');

function computeResponsiveCameraFraming(
  perspective: CameraPerspective,
  width: number,
  height: number
): { fov: number; pos: [number, number, number]; look: [number, number, number] } {
  const aspect = Math.max(0.38, width / Math.max(1, height));
  let fov = 45;
  if (aspect < 1.2) {
    const refAspect = 1.12;
    const baseHalfTan = Math.tan(THREE.MathUtils.degToRad(45) * 0.5);
    const adaptiveHalfRad = Math.atan(baseHalfTan * (refAspect / aspect));
    fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(adaptiveHalfRad) * 2, 45, 65);
  }
  const portraitFactor = THREE.MathUtils.clamp((0.92 - aspect) / 0.48, 0, 1);

  if (perspective === 'ingredientes') {
    return {
      fov: fov - 4,
      pos: [-0.62 + 0.32 * portraitFactor, 1.38, 0.52],
      look: [-3.18, 1.3, -0.2],
    };
  }
  if (perspective === 'experimentacion') {
    return {
      fov,
      pos: [-0.5, 1.42 + 0.08 * portraitFactor, 1.55 + 0.35 * portraitFactor],
      look: [-0.55, 1.08, 0.02],
    };
  }
  if (perspective === 'analisis') {
    return {
      fov,
      pos: [0.48, 1.38 + 0.04 * portraitFactor, 1.18 + 0.28 * portraitFactor],
      look: [0.48, 1.32, -0.02],
    };
  }
  return {
    fov,
    pos: [0, 1.85 + 0.14 * portraitFactor, 3.65 + 0.55 * portraitFactor],
    look: [0, 1.05 - 0.04 * portraitFactor, -0.15],
  };
}

export type GameMode = 'historia' | 'alquimia' | 'mitos';
export type CameraPerspective = 'panoramica' | 'ingredientes' | 'experimentacion' | 'analisis';
export type GraphicsQuality = 'baja' | 'media' | 'alta';

interface Direct3DLabProps {
  skinState: SkinState;
  evolutionState?: SkinEvolutionState;
  currentEra: HistoricalEra;
  activeMode: GameMode;
  activePerspective: CameraPerspective;
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  graphicsQuality: GraphicsQuality;
  selectedFamily: ChemicalFamilyId;
  selectedIngredientId?: string | null;
  selectedTreatmentId?: string | null;
  testedTreatmentIds?: string[];
  onSelectIngredient?: (ingredient: RoutineIngredient) => void;
  onSelectIngredientId?: (ingredientId: string | null) => void;
  onSelectTreatmentId?: (treatmentId: string | null) => void;
  onApplyHistoricalTreatment?: (treatment: HistoricalTreatment) => void;
  onExplainIngredient?: (ingredient: RoutineIngredient) => void;
  onInspectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectMyth: (myth: ModernMyth) => void;
  onApplyMythToHead: (myth: ModernMyth) => void;
  onRotateEra: () => void;
  onPerspectiveChange: (p: CameraPerspective) => void;
  onFamilyChange?: (family: ChemicalFamilyId) => void;
  onTapCauldron?: () => void;
  onAddIngredientToCauldron?: (ingredient: RoutineIngredient) => void;
  onRemoveIngredientFromCauldron?: (ingredientId: string) => void;
  cauldronIngredientIds?: string[];
  onOpenGrimoire?: () => void;
  onOpenTimeline?: () => void;
  onOpenEraQuiz?: () => void;
  onOpenRoutineBuilder?: () => void;
  onOpenRoutineQuiz?: () => void;
  onOpenTrendDetector?: () => void;
  onOpenSettings?: () => void;
  onWebGLUnavailableChange?: (unavailable: boolean) => void;
  className?: string;
}

interface InteractiveEntry {
  mesh: THREE.Object3D;
  type: 'astrolabe' | 'myth' | 'caldero' | 'head';
  data?: any;
  baseY?: number;
}

const MYTH_TO_MODEL: ModelKey[] = [
  'potionGreen',       // Jugo de limón
  'potionRed',         // Tomate
  'poisonSkullBottle', // Pasta dental
  'magicCrystal',      // Bicarbonato
  'herbBundle',        // Crema de arroz
  'crateHerbs',        // Exfoliante azúcar y café
  'mushroomRed',       // Ajo crudo
  'potionBlue',        // Vinagre de manzana
  'flaskRound',        // Pegamento peel-off
];

const TOTAL_CATALOG_MODELS = Object.keys(MODEL_REGISTRY).length;

interface ModelDiagnosticsSummary {
  catalogTotal: number;
  loadedCount: number;
  fallbackCount: number;
  errorCount: number;
  loadedKeys: string[];
  fallbackKeys: string[];
  errorDetails: string[];
}

export const Direct3DLab: React.FC<Direct3DLabProps> = ({
  skinState,
  evolutionState,
  currentEra,
  activeMode,
  activePerspective,
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  graphicsQuality,
  selectedFamily,
  selectedIngredientId = null,
  selectedTreatmentId = null,
  testedTreatmentIds = [],
  onSelectIngredient,
  onSelectIngredientId,
  onSelectTreatmentId,
  onApplyHistoricalTreatment,
  onExplainIngredient,
  onInspectIngredient,
  onInspectMyth,
  onApplyMythToHead,
  onRotateEra,
  onPerspectiveChange,
  onFamilyChange,
  onTapCauldron,
  onAddIngredientToCauldron,
  onRemoveIngredientFromCauldron,
  cauldronIngredientIds = [],
  onOpenGrimoire,
  onOpenTimeline,
  onOpenEraQuiz,
  onOpenRoutineBuilder,
  onOpenRoutineQuiz,
  onOpenTrendDetector,
  onOpenSettings,
  onWebGLUnavailableChange,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const floatingLabelRef = useRef<HTMLDivElement | null>(null);
  const hoveredSlotIdRef = useRef<string | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);
  const [sceneRebuildKey, setSceneRebuildKey] = useState<number>(0);
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  // Latest props stored in refs so Three.js scene is NEVER rebuilt on state changes
  const callbacksRef = useRef({
    onSelectIngredient,
    onSelectIngredientId,
    onSelectTreatmentId,
    onApplyHistoricalTreatment,
    onExplainIngredient,
    onInspectIngredient,
    onInspectMyth,
    onApplyMythToHead,
    onRotateEra,
    onPerspectiveChange,
    onFamilyChange,
    onTapCauldron,
    onWebGLUnavailableChange,
  });
  callbacksRef.current = {
    onSelectIngredient,
    onSelectIngredientId,
    onSelectTreatmentId,
    onApplyHistoricalTreatment,
    onExplainIngredient,
    onInspectIngredient,
    onInspectMyth,
    onApplyMythToHead,
    onRotateEra,
    onPerspectiveChange,
    onFamilyChange,
    onTapCauldron,
    onWebGLUnavailableChange,
  };

  const skinStateRef = useRef<SkinState>(skinState);
  skinStateRef.current = skinState;

  const evolutionStateRef = useRef<SkinEvolutionState | undefined>(evolutionState);
  evolutionStateRef.current = evolutionState;

  const currentEraRef = useRef<HistoricalEra>(currentEra);
  currentEraRef.current = currentEra;

  const activeModeRef = useRef<GameMode>(activeMode);
  activeModeRef.current = activeMode;

  const isMixingDangerRef = useRef<boolean>(isMixingDanger);
  isMixingDangerRef.current = isMixingDanger;

  const isMixingSuccessRef = useRef<boolean>(isMixingSuccess);
  isMixingSuccessRef.current = isMixingSuccess;

  const selectedFamilyRef = useRef<ChemicalFamilyId>(selectedFamily);
  selectedFamilyRef.current = selectedFamily;

  // Three.js Core References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const isSoftwareGlRef = useRef<boolean>(false);

  // Dynamic Scene Groups & Era-Swappable Material Refs
  const roomWallsGroupRef = useRef<THREE.Group | null>(null);
  const eraPropsGroupRef = useRef<THREE.Group | null>(null);
  const tableGroupRef = useRef<THREE.Group | null>(null);
  const alchemyTableObjRef = useRef<THREE.Object3D | null>(null);
  const fallbackTableRef = useRef<THREE.Group | null>(null);
  const renTableTopYRef = useRef<number>(0.91);
  const tableTopItemsGroupRef = useRef<THREE.Group | null>(null);
  const tableTopEraPropsRef = useRef<THREE.Group | null>(null);
  const mythAnchorsGroupRef = useRef<THREE.Group | null>(null);
  const shelvesGroupRef = useRef<THREE.Group | null>(null);
  const astrolabeGroupRef = useRef<THREE.Group | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wallMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const beamMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const beamMeshesRef = useRef<THREE.Mesh[]>([]);
  const headPedestalGroupRef = useRef<THREE.Group | null>(null);
  const candleFlameRef = useRef<THREE.Mesh | null>(null);

  // Mixing Cauldron / Era Vessel & Liquid
  const cauldronGroupRef = useRef<THREE.Group | null>(null);
  const cauldronVesselGroupRef = useRef<THREE.Group | null>(null);
  const cauldronBubbleBaseYRef = useRef<number>(0.25);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskPointLightRef = useRef<THREE.PointLight | null>(null);

  // Lighting & Atmosphere
  const torchLightRef = useRef<THREE.PointLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const shelfAccentLightRef = useRef<THREE.PointLight | null>(null);
  const lightShaftMaterialsRef = useRef<THREE.ShaderMaterial[]>([]);

  // Active perspective ref for animation/pointer handlers
  const activePerspectiveRef = useRef<CameraPerspective>(activePerspective);
  activePerspectiveRef.current = activePerspective;

  // Hero Dermatological Skin Spirit Rig & Interactive Alchemist Shelves Rig
  const skinSpiritRigRef = useRef<SkinSpiritRig | null>(null);
  const shelvesRigRef = useRef<AlchemistShelvesRig | null>(null);

  // Interactive Meshes & Selected Shelf Item State
  const interactiveObjectsRef = useRef<InteractiveEntry[]>([]);
  const [selectedShelfItem, setSelectedShelfItem] = useState<ShelfInteractivePayload | null>(null);
  const selectedShelfItemRef = useRef<ShelfInteractivePayload | null>(null);
  selectedShelfItemRef.current = selectedShelfItem;
  const [briefHistoricalCard, setBriefHistoricalCard] = useState<ShelfInteractivePayload | null>(null);
  const briefHistoricalCardRef = useRef<ShelfInteractivePayload | null>(null);
  briefHistoricalCardRef.current = briefHistoricalCard;
  const historicalDossierPanelRef = useRef<HTMLDivElement | null>(null);
  const historicalDossierTitleId = useId();
  useAccessibleModal({
    isOpen: Boolean(briefHistoricalCard && briefHistoricalCard.treatment),
    onClose: () => {
      soundFx.playClick();
      setBriefHistoricalCard(null);
    },
    containerRef: historicalDossierPanelRef,
  });
  const prevSyncedIngredientIdRef = useRef<string | null>(selectedIngredientId);
  const prevSyncedTreatmentIdRef = useRef<string | null>(selectedTreatmentId);
  const lastDirectShelfTapIdRef = useRef<string | null>(null);

  const aimSpiritAtAnchor = useCallback((slotId: string | null) => {
    if (!skinSpiritRigRef.current) return;
    if (!slotId || !shelvesRigRef.current) {
      skinSpiritRigRef.current.setLookTarget(null);
      return;
    }
    const anchor = shelvesRigRef.current.getAnchorBySlotId(slotId);
    if (anchor) {
      anchor.rootGroup.getWorldPosition(_bottleLookPos);
      _bottleLookPos.y += 0.1;
      skinSpiritRigRef.current.setLookTarget(_bottleLookPos);
    } else {
      skinSpiritRigRef.current.setLookTarget(null);
    }
  }, []);

  // Particles
  const dustPointsRef = useRef<THREE.Points | null>(null);
  const cauldronSparklesRef = useRef<THREE.Points | null>(null);
  const sharedTexturesRef = useRef<{
    glowSprite?: THREE.CanvasTexture;
    woodGrain?: THREE.CanvasTexture;
    stoneSurface?: THREE.CanvasTexture;
  }>({});

  // Camera targets for the 4 perspectives
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.85, 3.65));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, -0.15));
  const currentCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.85, 3.65));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, -0.15));

  // Dragging / Orbiting / Long-press & Click threshold
  const isDraggingRef = useRef<boolean>(false);
  const pointerStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerMovedRef = useRef<boolean>(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);
  const lastHoverRaycastRef = useRef<number>(0);
  const orbitOffsetRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });

  // Async guards so stale era/scene loads never attach after unmount or era switch
  const eraRequestIdRef = useRef<number>(0);

  // Honest per-scenario GLB telemetry (catalog vs current scenario loaded vs fallback vs errors)
  const [modelDiag, setModelDiag] = useState<ModelDiagnosticsSummary>({
    catalogTotal: TOTAL_CATALOG_MODELS,
    loadedCount: 0,
    fallbackCount: 0,
    errorCount: 0,
    loadedKeys: [],
    fallbackKeys: [],
    errorDetails: [],
  });
  const [showDiagDetails, setShowDiagDetails] = useState<boolean>(false);
  const eraModelReportsRef = useRef<Map<ModelKey, { outcome: ShelfModelOutcome; errorMessage?: string }>>(new Map());
  const mythModelReportsRef = useRef<Map<ModelKey, { outcome: ShelfModelOutcome; errorMessage?: string }>>(new Map());
  const alchemyTableReportRef = useRef<{ outcome: ShelfModelOutcome; errorMessage?: string } | null>(null);
  const ensureRenAlchemyTableRef = useRef<() => void>(() => {});
  const ensureMythModelsRef = useRef<() => void>(() => {});

  const recomputeModelDiagnostics = useCallback(() => {
    const merged = new Map<ModelKey, { outcome: ShelfModelOutcome; errorMessage?: string }>();
    const mergeOne = (key: ModelKey, outcome: ShelfModelOutcome, errorMessage?: string) => {
      const prev = merged.get(key);
      if (!prev) {
        merged.set(key, { outcome, errorMessage });
      } else if (prev.outcome !== 'loaded' && outcome === 'loaded') {
        merged.set(key, { outcome, errorMessage });
      } else if (prev.outcome === 'loaded' && outcome === 'error') {
        // Keep loaded if another instance succeeded, but preserve warning if needed
      } else if (outcome === 'error' && prev.outcome !== 'loaded') {
        merged.set(key, { outcome, errorMessage: errorMessage ?? prev.errorMessage });
      }
    };

    eraModelReportsRef.current.forEach((v, k) => mergeOne(k, v.outcome, v.errorMessage));
    if (currentEraRef.current.id === 'renacimiento' && alchemyTableReportRef.current) {
      mergeOne('alchemyTable', alchemyTableReportRef.current.outcome, alchemyTableReportRef.current.errorMessage);
    }
    if (activeModeRef.current !== 'historia') {
      mythModelReportsRef.current.forEach((v, k) => mergeOne(k, v.outcome, v.errorMessage));
    }
    if (shelvesRigRef.current) {
      shelvesRigRef.current.getActiveModelReports().forEach((r) => {
        mergeOne(r.key, r.outcome, r.errorMessage);
      });
    }

    const loadedKeys: string[] = [];
    const fallbackKeys: string[] = [];
    const errorDetails: string[] = [];
    merged.forEach((val, key) => {
      if (val.outcome === 'loaded') {
        loadedKeys.push(String(key));
      } else if (val.outcome === 'fallback') {
        fallbackKeys.push(String(key));
      } else {
        errorDetails.push(`${String(key)}: ${val.errorMessage || 'Error de carga'}`);
      }
    });

    setModelDiag({
      catalogTotal: TOTAL_CATALOG_MODELS,
      loadedCount: loadedKeys.length,
      fallbackCount: fallbackKeys.length,
      errorCount: errorDetails.length,
      loadedKeys,
      fallbackKeys,
      errorDetails,
    });
  }, []);

  const reportEraModel = useCallback(
    (key: ModelKey, outcome: ShelfModelOutcome, errorMessage?: string) => {
      eraModelReportsRef.current.set(key, { outcome, errorMessage });
      recomputeModelDiagnostics();
    },
    [recomputeModelDiagnostics]
  );

  // Update target liquid color
  useEffect(() => {
    liquidTargetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  // Adjust camera based on active perspective & current viewport aspect ratio
  const applyPerspectiveFraming = useCallback((perspective: CameraPerspective) => {
    const container = mountRef.current;
    const w = container?.clientWidth || window.innerWidth;
    const h = container?.clientHeight || window.innerHeight;
    const framing = computeResponsiveCameraFraming(perspective, w, h);
    targetCamPosRef.current.set(...framing.pos);
    targetLookAtRef.current.set(...framing.look);
    if (cameraRef.current) {
      cameraRef.current.fov = framing.fov;
      cameraRef.current.aspect = w / Math.max(1, h);
      cameraRef.current.updateProjectionMatrix();
    }
  }, []);

  useEffect(() => {
    orbitOffsetRef.current = { x: 0, y: 0, z: 0 };
    applyPerspectiveFraming(activePerspective);
    skinSpiritRigRef.current?.setAnalysisMode(activePerspective === 'analisis');
    if (activePerspective === 'experimentacion' && selectedShelfItemRef.current) {
      shelvesRigRef.current?.selectSlot(null);
      setSelectedShelfItem(null);
      aimSpiritAtAnchor(null);
    }
  }, [activePerspective, applyPerspectiveFraming, aimSpiritAtAnchor]);

  // Apply Authentic Historical Era Environment: Architecture, Furniture, Workbench, Mixing Vessel, Tabletop Props & Lighting
  const applyEraEnvironment = useCallback(
    async (era: HistoricalEra) => {
      const scene = sceneRef.current;
      const wallsGroup = roomWallsGroupRef.current;
      const eraProps = eraPropsGroupRef.current;
      const tableTopEraProps = tableTopEraPropsRef.current;
      const cauldronVesselGroup = cauldronVesselGroupRef.current;
      if (!scene || !wallsGroup || !eraProps) return;

      const reqId = ++eraRequestIdRef.current;

      const clearGroupChildren = (grp: THREE.Group | null) => {
        if (!grp) return;
        while (grp.children.length > 0) {
          const child = grp.children[0];
          grp.remove(child);
          disposeObjectResources(child);
        }
      };

      clearGroupChildren(eraProps);
      clearGroupChildren(tableTopEraProps);
      clearGroupChildren(cauldronVesselGroup);
      clearGroupChildren(headPedestalGroupRef.current);
      eraModelReportsRef.current.clear();
      recomputeModelDiagnostics();
      candleFlameRef.current = null;

      let wallColor = 0xc99361;
      let floorColor = 0x8f511c;
      let skyColor = 0xd97706;
      let fogColor = 0x2b1808;
      let fogDensity = 0.04;
      let lightColor = 0xfbbf24;
      let lightIntensity = 1.25;
      let hemiSky = 0x93c5fd;
      let hemiGround = 0x5c3412;
      let hemiIntensity = 0.46;
      let shaftColor = 0xfde68a;
      let shaftOpScale = 1.0;
      let torchColor = 0xffa94d;
      let exposure = 0.91;
      let useStoneTextures = true;
      let wallRoughness = 0.88;
      let floorRoughness = 0.82;
      let beamColor = 0x5c3018;
      let beamUseWood = true;
      let beamRoughness = 0.8;
      let showCeilingBeams = true;

      if (era.id === 'egipto') {
        wallColor = 0xc99361;
        floorColor = 0x8f511c;
        skyColor = 0xd97706;
        fogColor = 0x2b1808;
        fogDensity = 0.038;
        lightColor = 0xfbbf24;
        lightIntensity = 1.32;
        hemiSky = 0x93c5fd;
        hemiGround = 0x5c3412;
        hemiIntensity = 0.48;
        shaftColor = 0xfde68a;
        shaftOpScale = 1.05;
        torchColor = 0xffa94d;
        exposure = 0.91;
        useStoneTextures = true;
        beamColor = 0x6b3e1e;
        beamUseWood = true;
      } else if (era.id === 'roma') {
        wallColor = 0xdad0c0;
        floorColor = 0x9b8875;
        skyColor = 0x7ab4f5;
        fogColor = 0x241b15;
        fogDensity = 0.032;
        lightColor = 0xfef08a;
        lightIntensity = 1.3;
        hemiSky = 0xe0f2fe;
        hemiGround = 0x6b5642;
        hemiIntensity = 0.52;
        shaftColor = 0xfef9c3;
        shaftOpScale = 0.95;
        torchColor = 0xffbd66;
        exposure = 0.92;
        useStoneTextures = true;
        wallRoughness = 0.68;
        floorRoughness = 0.62;
        beamColor = 0xd6cab8;
        beamUseWood = false;
        beamRoughness = 0.46;
      } else if (era.id === 'renacimiento') {
        wallColor = 0x57463c;
        floorColor = 0x33251c;
        skyColor = 0x7c2d12;
        fogColor = 0x191016;
        fogDensity = 0.044;
        lightColor = 0xfb923c;
        lightIntensity = 1.15;
        hemiSky = 0xc4b5fd;
        hemiGround = 0x2b1b12;
        hemiIntensity = 0.42;
        shaftColor = 0xd8b4fe;
        shaftOpScale = 0.85;
        torchColor = 0xff8c3b;
        exposure = 0.9;
        useStoneTextures = true;
        beamColor = 0x3b2112;
        beamUseWood = true;
      } else if (era.id === 'siglo20') {
        wallColor = 0xdad7cd; // Cream clinical plaster upper walls
        floorColor = 0x7a8580; // Sage-slate lab floor
        skyColor = 0x93c5fd;
        fogColor = 0x222c30;
        fogDensity = 0.026;
        lightColor = 0xfef3c7; // Warm-white electric lab bulbs
        lightIntensity = 1.18;
        hemiSky = 0xf1f5f9;
        hemiGround = 0x475569;
        hemiIntensity = 0.62;
        shaftColor = 0xfef9c3;
        shaftOpScale = 0.45;
        torchColor = 0xfff3d6;
        exposure = 0.9;
        useStoneTextures = false;
        wallRoughness = 0.72;
        floorRoughness = 0.45;
        beamColor = 0xc9c6bc;
        beamUseWood = false;
        beamRoughness = 0.55;
      } else {
        // Actualidad — Bright 21st-century dermatology & cosmetic studio
        wallColor = 0xe8edf3;
        floorColor = 0xc7d2de;
        skyColor = 0xbfe3ff;
        fogColor = 0x1e293b;
        fogDensity = 0.018;
        lightColor = 0xf8fafc;
        lightIntensity = 1.25;
        hemiSky = 0xffffff;
        hemiGround = 0x94a3b8;
        hemiIntensity = 0.74;
        shaftColor = 0xe0f2fe;
        shaftOpScale = 0.32;
        torchColor = 0xf1f5f9;
        exposure = 0.88;
        useStoneTextures = false;
        wallRoughness = 0.46;
        floorRoughness = 0.3;
        beamColor = 0xe2e8f0;
        beamUseWood = false;
        beamRoughness = 0.32;
        showCeilingBeams = false; // Replaced by contemporary architectural soffit rails
      }

      const stoneTex = sharedTexturesRef.current.stoneSurface ?? null;
      const woodTex = sharedTexturesRef.current.woodGrain ?? null;

      if (floorMatRef.current) {
        floorMatRef.current.color.set(floorColor);
        floorMatRef.current.map = useStoneTextures ? stoneTex : null;
        floorMatRef.current.roughness = floorRoughness;
        floorMatRef.current.needsUpdate = true;
      }
      wallMatsRef.current.forEach((m) => {
        m.color.set(wallColor);
        m.map = useStoneTextures ? stoneTex : null;
        m.roughness = wallRoughness;
        m.needsUpdate = true;
      });
      if (beamMatRef.current) {
        beamMatRef.current.color.set(beamColor);
        beamMatRef.current.map = beamUseWood ? woodTex : null;
        beamMatRef.current.roughness = beamRoughness;
        beamMatRef.current.needsUpdate = true;
      }
      beamMeshesRef.current.forEach((bm) => {
        bm.visible = showCeilingBeams;
      });

      wallsGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (child.name === 'sky_backdrop') {
            child.material.color.set(skyColor);
            child.material.emissive.set(skyColor);
          }
        }
      });

      if (sunLightRef.current) {
        sunLightRef.current.color.set(lightColor);
        sunLightRef.current.intensity = lightIntensity;
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.color.set(hemiSky);
        hemiLightRef.current.groundColor.set(hemiGround);
        hemiLightRef.current.intensity = hemiIntensity;
      }
      if (torchLightRef.current) torchLightRef.current.color.set(torchColor);
      if (rendererRef.current) rendererRef.current.toneMappingExposure = exposure;
      lightShaftMaterialsRef.current.forEach((mat, idx) => {
        mat.uniforms.uColor.value.set(shaftColor);
        mat.uniforms.uOpacity.value = (idx === 0 ? 0.048 : 0.036) * shaftOpScale;
      });
      scene.fog = new THREE.FogExp2(fogColor, fogDensity);

      skinSpiritRigRef.current?.setEraLighting(era.id);

      // Toggle Renaissance GLB workbench visibility cleanly and align tabletop Y height across all eras
      const isRen = era.id === 'renacimiento';
      if (isRen) {
        ensureRenAlchemyTableRef.current();
      }
      if (alchemyTableObjRef.current) {
        alchemyTableObjRef.current.visible = isRen;
      }
      if (fallbackTableRef.current) {
        fallbackTableRef.current.visible = isRen && !alchemyTableObjRef.current;
      }
      if (tableTopItemsGroupRef.current) {
        tableTopItemsGroupRef.current.position.y =
          isRen && alchemyTableObjRef.current ? renTableTopYRef.current : 0.91;
      }

      const castShadow = graphicsQuality === 'alta' && !isSoftwareGlRef.current;

      const polishModelMaterials = (root: THREE.Object3D) => {
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.envMapIntensity = 0.72;
              }
            });
          }
        });
      };

      // Era-distinct composite pedestal for the constant Skin Spirit (top always at y = 0.14)
      const buildEraPedestal = (eraId: string) => {
        const pedGroup = headPedestalGroupRef.current;
        if (!pedGroup) return;
        if (eraId === 'egipto') {
          const sandMat = new THREE.MeshStandardMaterial({ color: 0xd1a068, map: stoneTex, roughness: 0.74 });
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9962d, roughness: 0.26, metalness: 0.82 });
          const lapisMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.42 });
          const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.52), sandMat);
          step1.position.y = 0.0225;
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.075, 4), sandMat);
          drum.rotation.y = Math.PI / 4;
          drum.position.y = 0.0825;
          const lapisBand = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.235, 0.018, 20), lapisMat);
          lapisBand.position.y = 0.118;
          const topRing = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.018, 22), goldMat);
          topRing.position.y = 0.131;
          pedGroup.add(step1, drum, lapisBand, topRing);
        } else if (eraId === 'roma') {
          const travMat = new THREE.MeshStandardMaterial({ color: 0xf1eae0, map: stoneTex, roughness: 0.3 });
          const porphMat = new THREE.MeshStandardMaterial({ color: 0x7c231b, roughness: 0.44 });
          const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb8862d, roughness: 0.28, metalness: 0.82 });
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.54), porphMat);
          plinth.position.y = 0.02;
          const torus = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 10, 24), bronzeMat);
          torus.rotation.x = Math.PI / 2;
          torus.position.y = 0.05;
          const marbleDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.235, 0.075, 16), travMat);
          marbleDrum.position.y = 0.095;
          const capDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.22, 0.016, 22), bronzeMat);
          capDisc.position.y = 0.132;
          pedGroup.add(plinth, torus, marbleDrum, capDisc);
        } else if (eraId === 'renacimiento') {
          const walMat = new THREE.MeshStandardMaterial({ color: 0x452412, map: woodTex, roughness: 0.52 });
          const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a3b, roughness: 0.26, metalness: 0.85 });
          const octBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.045, 8), walMat);
          octBase.position.y = 0.0225;
          const turnedWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16), walMat);
          turnedWaist.position.y = 0.072;
          const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.036, 8), walMat);
          topPlate.position.y = 0.12;
          const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.008, 8, 22), brassMat);
          brassRing.rotation.x = Math.PI / 2;
          brassRing.position.y = 0.136;
          pedGroup.add(octBase, turnedWaist, topPlate, brassRing);
        } else if (eraId === 'siglo20') {
          const petrolMat = new THREE.MeshStandardMaterial({ color: 0x2c5666, roughness: 0.34, metalness: 0.45 });
          const creamMat = new THREE.MeshStandardMaterial({ color: 0xebe3cc, roughness: 0.36, metalness: 0.12 });
          const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.18, metalness: 0.88 });
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.055, 22), petrolMat);
          base.position.y = 0.0275;
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.23, 0.048, 22), chromeMat);
          collar.position.y = 0.078;
          const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.036, 24), creamMat);
          topPlate.position.y = 0.12;
          pedGroup.add(base, collar, topPlate);
        } else {
          const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.85 });
          const quartzMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.06 });
          const ledRingMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.65,
            roughness: 0.2,
          });
          const steelRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.08, 28), steelMat);
          steelRing.position.y = 0.04;
          const ledHalo = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.008, 8, 28), ledRingMat);
          ledHalo.rotation.x = Math.PI / 2;
          ledHalo.position.y = 0.088;
          ledHalo.layers.enable(BLOOM_LAYER);
          const quartzPad = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.046, 28), quartzMat);
          quartzPad.position.y = 0.115;
          pedGroup.add(steelRing, ledHalo, quartzPad);
        }
        pedGroup.traverse((c) => {
          if (c instanceof THREE.Mesh) {
            c.castShadow = castShadow;
            c.receiveShadow = true;
          }
        });
      };

      // Era-distinct composite workbenches (replacing single shared BoxGeometry slab)
      const buildEraWorkbench = (eraId: string) => {
        const bench = new THREE.Group();
        if (eraId === 'egipto') {
          const sandMat = new THREE.MeshStandardMaterial({ color: 0xd8b07a, map: stoneTex, roughness: 0.68 });
          const cedarMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, map: woodTex, roughness: 0.56 });
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9962d, roughness: 0.26, metalness: 0.8 });
          // Stepped sandstone frame + recessed cedar inlay top
          const topStone = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.085, 1.2), sandMat);
          topStone.position.set(0, 0.865, 0);
          const cedarInlay = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.02, 0.94), cedarMat);
          cedarInlay.position.set(0, 0.902, 0);
          const friezeBand = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.036, 1.24), goldMat);
          friezeBand.position.set(0, 0.81, 0);
          // Battered temple pylon piers
          [-0.88, 0.88].forEach((px) => {
            const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.76, 4), sandMat);
            pier.rotation.y = Math.PI / 4;
            pier.scale.set(0.95, 1, 2.1);
            pier.position.set(px, 0.41, 0);
            const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 1.04), cedarMat);
            plinth.position.set(px, 0.035, 0);
            bench.add(pier, plinth);
          });
          const stretcher = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.22), cedarMat);
          stretcher.position.set(0, 0.26, -0.18);
          bench.add(topStone, cedarInlay, friezeBand, stretcher);
        } else if (eraId === 'roma') {
          const marbleMat = new THREE.MeshStandardMaterial({ color: 0xefe8dc, map: stoneTex, roughness: 0.28 });
          const pompeiiMat = new THREE.MeshStandardMaterial({ color: 0x8b2e24, roughness: 0.58 });
          const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb8862d, roughness: 0.28, metalness: 0.82 });
          const topMarble = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.095, 1.2), marbleMat);
          topMarble.position.set(0, 0.862, 0);
          const apron = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.075, 1.12), pompeiiMat);
          apron.position.set(0, 0.785, 0);
          const bronzeTrim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.018, 1.16), bronzeMat);
          bronzeTrim.position.set(0, 0.742, 0);
          // 4 Fluted Roman travertine columns with bronze collars & plinths
          [
            [-1.04, -0.44],
            [1.04, -0.44],
            [-1.04, 0.44],
            [1.04, 0.44],
          ].forEach(([lx, lz]) => {
            const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), pompeiiMat);
            foot.position.set(lx, 0.03, lz);
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.66, 14), marbleMat);
            col.position.set(lx, 0.39, lz);
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.04, 14), bronzeMat);
            collar.position.set(lx, 0.72, lz);
            bench.add(foot, col, collar);
          });
          bench.add(topMarble, apron, bronzeTrim);
        } else if (eraId === 'siglo20') {
          const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.36, metalness: 0.14 });
          const creamMat = new THREE.MeshStandardMaterial({ color: 0xdad5c7, roughness: 0.42, metalness: 0.22 });
          const petrolMat = new THREE.MeshStandardMaterial({ color: 0x2c5666, roughness: 0.34, metalness: 0.48 });
          const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.2, metalness: 0.88 });
          const topLab = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.075, 1.2), bakeliteMat);
          topLab.position.set(0, 0.872, 0);
          const lipTrim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.024, 1.22), chromeMat);
          lipTrim.position.set(0, 0.835, 0);
          // Left & right enameled steel drawer pedestals
          [-0.86, 0.86].forEach((px) => {
            const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.74, 0.96), creamMat);
            cabinet.position.set(px, 0.46, 0);
            const kick = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.9), petrolMat);
            kick.position.set(px, 0.045, 0);
            bench.add(cabinet, kick);
            [0.24, 0.46, 0.68].forEach((dy) => {
              const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.17, 0.024), petrolMat);
              drawer.position.set(px, dy, 0.49);
              const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.026), chromeMat);
              handle.position.set(px, dy, 0.51);
              bench.add(drawer, handle);
            });
          });
          const kneeRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 10), chromeMat);
          kneeRail.rotation.z = Math.PI / 2;
          kneeRail.position.set(0, 0.16, 0.3);
          bench.add(topLab, lipTrim, kneeRail);
        } else if (eraId === 'actualidad') {
          const quartzMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.05 });
          const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1dae6, roughness: 0.2, metalness: 0.84 });
          const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.38 });
          const cyanLedMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.62,
            roughness: 0.2,
          });
          // Cantilevered white quartz waterfall island
          const topQuartz = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.068, 1.22), quartzMat);
          topQuartz.position.set(0, 0.876, 0);
          [-1.21, 1.21].forEach((wx) => {
            const waterfall = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.88, 1.2), quartzMat);
            waterfall.position.set(wx, 0.44, 0);
            bench.add(waterfall);
          });
          const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.02), darkSlateMat);
          chassis.position.set(0, 0.78, 0);
          const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.012, 0.018), cyanLedMat);
          ledStrip.position.set(0, 0.725, 0.515);
          ledStrip.layers.enable(BLOOM_LAYER);
          const centerPed = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.64), steelMat);
          centerPed.position.set(0, 0.36, -0.06);
          bench.add(topQuartz, chassis, ledStrip, centerPed);
        }
        bench.traverse((c) => {
          if (c instanceof THREE.Mesh) {
            c.castShadow = castShadow;
            c.receiveShadow = true;
          }
        });
        eraProps.add(bench);
      };

      // Helper: create a crisp vintage or clinical reagent bottle with CanvasTexture label
      const createLabeledLabBottle = (
        labelText: string,
        bgHex: string,
        textHex: string,
        bottleColor: number,
        radius = 0.046,
        height = 0.16,
        isAmberGlass = true
      ) => {
        const g = new THREE.Group();
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: bottleColor,
          roughness: 0.16,
          transmission: isSoftwareGlRef.current ? 0 : isAmberGlass ? 0.45 : 0.12,
          transparent: isAmberGlass,
          opacity: isAmberGlass ? 0.88 : 1,
          clearcoat: 0.8,
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height * 0.72, 16), bodyMat);
        body.position.y = height * 0.36;
        const shoulder = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.42, radius, height * 0.16, 16),
          bodyMat
        );
        shoulder.position.y = height * 0.8;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, height * 0.14, 14),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 })
        );
        cap.position.y = height * 0.94;

        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = bgHex;
          ctx.fillRect(0, 0, 256, 128);
          ctx.strokeStyle = textHex;
          ctx.lineWidth = 6;
          ctx.strokeRect(8, 8, 240, 112);
          ctx.fillStyle = textHex;
          ctx.font = 'bold 30px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, 128, 64);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, height * 0.44, 16, 1, true, -0.7, 1.4),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
        );
        label.position.y = height * 0.36;
        g.add(body, shoulder, cap, label);
        return g;
      };

      // Helper: warm flame tip placed ONLY on eras with lamps/candles (never 20th/21st century)
      const attachWarmFlame = (x: number, y: number, z: number) => {
        if (!tableTopEraProps) return;
        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.015, 10, 10),
          new THREE.MeshStandardMaterial({
            color: 0xffe4a0,
            emissive: 0xff9f33,
            emissiveIntensity: 1.05,
            roughness: 0.2,
          })
        );
        flame.scale.set(0.75, 1.45, 0.75);
        flame.position.set(x, y, z);
        flame.layers.enable(BLOOM_LAYER);
        flame.raycast = () => {};
        tableTopEraProps.add(flame);
        candleFlameRef.current = flame;
      };

      if (era.id === 'egipto') {
        // --- ANTIGUO EGIPTO: Piedra arenisca dorada, papiro médico, alabastro, bandejas, cofre y espejo de bronce ---
        buildEraWorkbench('egipto');
        buildEraPedestal('egipto');

        // 1) ESTACIÓN EXPERIMENTACIÓN: Cuenco ancho de alabastro con incrustación de lapislázuli y oro
        if (cauldronVesselGroup) {
          const alabasterMat = new THREE.MeshStandardMaterial({
            color: 0xf4e8d1,
            roughness: 0.36,
            metalness: 0.05,
          });
          const lapisGoldMat = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.28,
            metalness: 0.78,
          });
          const lapisBandMat = new THREE.MeshStandardMaterial({
            color: 0x1d4ed8,
            roughness: 0.4,
            metalness: 0.18,
          });
          const ringStand = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.055, 20), lapisGoldMat);
          ringStand.position.y = 0.0275;
          const bowlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.15, 22), alabasterMat);
          bowlOuter.position.y = 0.125;
          const bowlLip = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 10, 24), lapisGoldMat);
          bowlLip.rotation.x = Math.PI / 2;
          bowlLip.position.y = 0.195;
          const lapisInlay = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.01, 8, 22), lapisBandMat);
          lapisInlay.rotation.x = Math.PI / 2;
          lapisInlay.position.y = 0.145;
          cauldronVesselGroup.add(ringStand, bowlOuter, bowlLip, lapisInlay);
        }
        if (liquidMeshRef.current) {
          liquidMeshRef.current.scale.set(1.26, 0.36, 1.26);
          liquidMeshRef.current.position.y = 0.15;
          cauldronBubbleBaseYRef.current = 0.17;
        }

        // Materiales egipcios compartidos por las estaciones
        const egyptSandstoneMat = new THREE.MeshStandardMaterial({ color: 0xd1a068, map: stoneTex, roughness: 0.78 });
        const cedarMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, map: woodTex, roughness: 0.62 });
        const alabasterMat = new THREE.MeshStandardMaterial({ color: 0xf3e5ce, roughness: 0.36 });
        const copperGoldMat = new THREE.MeshStandardMaterial({ color: 0xc9962d, roughness: 0.26, metalness: 0.82 });
        const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });

        // 2) ESTACIÓN PREPARACIÓN (zona trasera izquierda): Mesa baja de piedra arenisca con bandejas y pigmentos
        const egyptPrepBench = new THREE.Group();
        egyptPrepBench.position.set(-1.96, 0, -2.14);
        const epTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.56), egyptSandstoneMat);
        epTop.position.y = 0.68;
        epTop.castShadow = castShadow;
        epTop.receiveShadow = true;
        [-0.38, 0.38].forEach((lx) => {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.64, 0.46), egyptSandstoneMat);
          pier.position.set(lx, 0.32, 0);
          pier.castShadow = castShadow;
          pier.receiveShadow = true;
          egyptPrepBench.add(pier);
        });
        // Bandeja de cedro y cobre con cuencos de kohl, miel y resina
        const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.28), cedarMat);
        trayBase.position.set(-0.22, 0.737, 0.02);
        const trayRim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.3), copperGoldMat);
        trayRim.position.set(-0.22, 0.728, 0.02);
        [
          [-0.32, 0.02, 0x059669], // malaquita
          [-0.22, -0.04, 0xf59e0b], // miel y mirra
          [-0.12, 0.04, 0x1e293b], // kohl galena
        ].forEach(([bx, bz, pCol]) => {
          const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.036, 12), alabasterMat);
          dish.position.set(bx, 0.766, bz);
          const pig = new THREE.Mesh(
            new THREE.SphereGeometry(0.032, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
            new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.85 })
          );
          pig.scale.set(1, 0.5, 1);
          pig.position.set(bx, 0.778, bz);
          egyptPrepBench.add(dish, pig);
        });
        // Jarra de barro sellada sobre la mesa de preparación
        const prepJar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.064, 0.16, 14),
          new THREE.MeshStandardMaterial({ color: 0xb9683c, roughness: 0.8 })
        );
        prepJar.position.set(0.26, 0.805, -0.06);
        egyptPrepBench.add(epTop, trayBase, trayRim, prepJar);
        eraProps.add(egyptPrepBench);

        // 3) ESTACIÓN OBSERVACIÓN Y CONSULTA (zona trasera derecha): Atril de papiro médico + espejo de bronce pulido
        const papyrusCanvas = document.createElement('canvas');
        papyrusCanvas.width = 320;
        papyrusCanvas.height = 240;
        const pCtx = papyrusCanvas.getContext('2d');
        if (pCtx) {
          pCtx.fillStyle = '#e6cf9e';
          pCtx.fillRect(0, 0, 320, 240);
          pCtx.strokeStyle = '#8b5a2b';
          pCtx.lineWidth = 8;
          pCtx.strokeRect(8, 8, 304, 224);
          pCtx.fillStyle = '#7c2d12';
          pCtx.font = 'bold 20px Georgia, serif';
          pCtx.fillText('PAPIRO EBERS · PIEL', 36, 44);
          pCtx.fillStyle = '#3f2814';
          pCtx.font = '15px Georgia, serif';
          pCtx.fillText('• Aceite de moringa y ricino', 32, 86);
          pCtx.fillText('• Miel pura y leche hidratante', 32, 118);
          pCtx.fillText('• Alerta: galena/kohl mineral', 32, 150);
          pCtx.strokeStyle = '#b45309';
          pCtx.lineWidth = 3;
          pCtx.beginPath();
          pCtx.arc(245, 178, 28, 0, Math.PI * 2);
          pCtx.stroke();
        }
        const papyrusTex = new THREE.CanvasTexture(papyrusCanvas);
        papyrusTex.colorSpace = THREE.SRGBColorSpace;

        const egyptObsStation = new THREE.Group();
        egyptObsStation.position.set(1.94, 0, -2.02);
        egyptObsStation.rotation.y = -0.35;
        const lecternBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.38), egyptSandstoneMat);
        lecternBase.position.y = 0.04;
        const lecternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.86, 10), cedarMat);
        lecternPost.position.y = 0.5;
        const lecternBoard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.42), cedarMat);
        lecternBoard.position.set(0, 0.95, 0);
        lecternBoard.rotation.x = 0.42;
        const papyrusSheet = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.35),
          new THREE.MeshStandardMaterial({ map: papyrusTex, roughness: 0.82 })
        );
        papyrusSheet.rotation.x = -Math.PI / 2 + 0.42;
        papyrusSheet.position.set(0, 0.968, 0.01);

        // Espejo egipcio de bronce pulido sobre pedestal junto al atril
        const mirrorPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 14), egyptSandstoneMat);
        mirrorPlinth.position.set(-0.42, 0.36, 0.14);
        const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.24, 10), cedarMat);
        mirrorStem.position.set(-0.42, 0.84, 0.14);
        const mirrorDisc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.018, 20),
          new THREE.MeshStandardMaterial({ color: 0xe7c268, roughness: 0.16, metalness: 0.92 })
        );
        mirrorDisc.rotation.x = Math.PI / 2 - 0.15;
        mirrorDisc.position.set(-0.42, 1.02, 0.14);
        egyptObsStation.add(lecternBase, lecternPost, lecternBoard, papyrusSheet, mirrorPlinth, mirrorStem, mirrorDisc);
        eraProps.add(egyptObsStation);

        // Mesa principal: paleta cosmética egipcia, vasijas de alabastro y lámpara de aceite
        if (tableTopEraProps) {
          const palette = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.12), slateMat);
          palette.position.set(-0.22, 0.009, 0.22);
          const malachiteWell = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, 0.01, 14),
            new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 })
          );
          malachiteWell.position.set(-0.22, 0.02, 0.22);

          [
            [-0.95, -0.18, 0.09],
            [-0.12, -0.22, 0.13],
          ].forEach(([vx, vz, vh]) => {
            const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, vh, 16), alabasterMat);
            jar.position.set(vx, vh * 0.5, vz);
            const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 14), copperGoldMat);
            lid.position.set(vx, vh + 0.009, vz);
            tableTopEraProps.add(jar, lid);
          });

          const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.065, 0.045, 16), copperGoldMat);
          lampBase.position.set(0.9, 0.0225, 0.22);
          const lampSpout = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.026), copperGoldMat);
          lampSpout.position.set(0.94, 0.036, 0.22);
          // Esculpido mortero egipcio de basalto & piedra (evita reutilizar el mortero medieval)
          const egMortar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.072, 16), slateMat);
          egMortar.position.set(-0.92, 0.036, 0.2);
          const egPestle = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.08, 6, 10), egyptSandstoneMat);
          egPestle.position.set(-0.9, 0.085, 0.21);
          egPestle.rotation.z = -0.5;
          tableTopEraProps.add(palette, malachiteWell, lampBase, lampSpout, egMortar, egPestle);
          attachWarmFlame(0.96, 0.065, 0.22);
        }

        const egyptTableGlbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'scroll', h: 0.07, pos: [0.92, 0, -0.12], rotY: 0.38 },
        ];
        // 4) ESTACIÓN ALMACENAMIENTO & ARQUITECTURA DE TEMPLO EGIPCIO
        const egyptPlacements: {
          key: ModelKey;
          targetHeight: number;
          position: [number, number, number];
          rotationY?: number;
        }[] = [
          { key: 'egyptArchway', targetHeight: 3.3, position: [0, 0, -3.35], rotationY: 0 },
          { key: 'egyptColumnPapyrus', targetHeight: 3.6, position: [-2.85, 0, -2.95], rotationY: 0 },
          { key: 'egyptColumnPapyrus', targetHeight: 3.6, position: [2.85, 0, -2.95], rotationY: 0 },
          { key: 'egyptColumnBroken', targetHeight: 1.5, position: [3.15, 0, -0.5], rotationY: -0.4 },
          { key: 'egyptHieroglyphSlab', targetHeight: 2.0, position: [-1.75, 0, -3.55], rotationY: 0 },
          { key: 'egyptHieroglyphSlab', targetHeight: 2.0, position: [1.75, 0, -3.55], rotationY: 0 },
          { key: 'egyptBrazier', targetHeight: 1.05, position: [-1.82, 0, -1.55], rotationY: 0 },
          { key: 'egyptBrazier', targetHeight: 1.05, position: [1.82, 0, -1.55], rotationY: 0 },
          { key: 'egyptSmallShrine', targetHeight: 1.45, position: [2.42, 0, -2.52], rotationY: -0.45 },
          { key: 'egyptTreasureChest', targetHeight: 0.56, position: [2.52, 0, -1.22], rotationY: -0.55 },
          { key: 'egyptCanopicJar', targetHeight: 0.62, position: [-2.18, 0, -2.65], rotationY: 0.3 },
          { key: 'egyptCanopicJar', targetHeight: 0.62, position: [-1.85, 0, -2.72], rotationY: -0.1 },
          { key: 'egyptClayAmphora', targetHeight: 0.88, position: [2.55, 0, -0.58], rotationY: -0.5 },
          { key: 'egyptAnubisStatue', targetHeight: 1.9, position: [-1.25, 0, -2.95], rotationY: 0.25 },
          { key: 'egyptCatStatue', targetHeight: 1.35, position: [1.25, 0, -2.95], rotationY: -0.25 },
          { key: 'egyptPapyrusReeds', targetHeight: 1.65, position: [3.05, 0, 0.35], rotationY: -0.4 },
          { key: 'egyptObelisk', targetHeight: 3.8, position: [-0.85, 0, -5.8], rotationY: 0.2 },
          { key: 'egyptPyramid', targetHeight: 3.2, position: [1.6, 0, -7.2], rotationY: -0.35 },
        ];

        const [roomResults, tableResults] = await Promise.all([
          Promise.all(egyptPlacements.map(async (item) => ({ item, res: await loadModelWithDiagnostics(item.key) }))),
          Promise.all(egyptTableGlbs.map(async (item) => ({ item, res: await loadModelWithDiagnostics(item.key) }))),
        ]);

        if (eraRequestIdRef.current !== reqId) {
          roomResults.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          tableResults.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          return;
        }

        roomResults.forEach(({ item, res }) => {
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: item.targetHeight,
              position: item.position,
              rotationY: item.rotationY || 0,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            eraProps.add(res.scene);
            reportEraModel(item.key, 'loaded');
          } else {
            reportEraModel(item.key, 'error', res.errorMessage);
          }
        });
        tableResults.forEach(({ item, res }) => {
          if (tableTopEraProps && res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: item.h,
              position: item.pos,
              rotationY: item.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            tableTopEraProps.add(res.scene);
            reportEraModel(item.key, 'loaded');
          } else {
            reportEraModel(item.key, 'error', res.errorMessage);
          }
        });

        [-1.82, 1.82].forEach((bx) => {
          const emberOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 14, 12),
            new THREE.MeshStandardMaterial({
              color: 0xffb347,
              emissive: 0xff7b29,
              emissiveIntensity: 0.95,
              roughness: 0.4,
            })
          );
          emberOrb.scale.set(1.2, 0.55, 1.2);
          emberOrb.position.set(bx, 0.96, -1.55);
          emberOrb.layers.enable(BLOOM_LAYER);
          eraProps.add(emberOrb);
        });
      } else if (era.id === 'roma') {
        // --- ROMA ANTIGUA: Mármol travertino, rojo pompeyano, mosaico romano, Caldarium termal, estrígilos y ánforas ---
        buildEraWorkbench('roma');
        buildEraPedestal('roma');

        // 1) ESTACIÓN EXPERIMENTACIÓN: Cuenco termal de mármol travertino y bronce dorado
        if (cauldronVesselGroup) {
          const marbleVesselMat = new THREE.MeshStandardMaterial({ color: 0xf2ebe0, roughness: 0.28 });
          const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xa87634, roughness: 0.32, metalness: 0.78 });
          const pedestalFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.06, 20), bronzeMat);
          pedestalFoot.position.y = 0.03;
          const marbleBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.14, 24), marbleVesselMat);
          marbleBasin.position.y = 0.13;
          const bronzeRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.015, 10, 24), bronzeMat);
          bronzeRim.rotation.x = Math.PI / 2;
          bronzeRim.position.y = 0.2;
          cauldronVesselGroup.add(pedestalFoot, marbleBasin, bronzeRim);
        }
        if (liquidMeshRef.current) {
          liquidMeshRef.current.scale.set(1.24, 0.38, 1.24);
          liquidMeshRef.current.position.y = 0.165;
          cauldronBubbleBaseYRef.current = 0.185;
        }

        const marbleMat = new THREE.MeshStandardMaterial({
          color: 0xf1eae0,
          map: stoneTex,
          roughness: 0.28,
          metalness: 0.04,
          envMapIntensity: 0.78,
        });
        const pompeiiRedMat = new THREE.MeshStandardMaterial({
          color: 0x8b2e24,
          roughness: 0.62,
        });
        const trimGoldMat = new THREE.MeshStandardMaterial({
          color: 0xc99a3a,
          roughness: 0.3,
          metalness: 0.78,
          envMapIntensity: 0.9,
        });
        const terraMat = new THREE.MeshStandardMaterial({ color: 0xb85b3b, roughness: 0.74 });
        const linenMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9 });
        const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c341e, map: woodTex, roughness: 0.58 });

        // Helper: Ánfora romana auténtica de doble asa (reemplaza las ánforas egipcias heredadas)
        const createRomanAmphora = (height = 0.68, bandColor = 0x8b2e24) => {
          const g = new THREE.Group();
          const r = height * 0.24;
          const pts = [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(r * 0.38, 0),
            new THREE.Vector2(r * 0.55, height * 0.12),
            new THREE.Vector2(r, height * 0.48),
            new THREE.Vector2(r * 0.72, height * 0.74),
            new THREE.Vector2(r * 0.32, height * 0.86),
            new THREE.Vector2(r * 0.44, height * 0.98),
          ];
          const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), terraMat);
          body.castShadow = castShadow;
          const band = new THREE.Mesh(
            new THREE.TorusGeometry(r * 0.94, 0.01, 6, 18),
            new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.65 })
          );
          band.rotation.x = Math.PI / 2;
          band.position.y = height * 0.55;
          g.add(body, band);
          [-1, 1].forEach((side) => {
            const curve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(side * r * 0.34, height * 0.85, 0),
              new THREE.Vector3(side * r * 0.95, height * 0.78, 0),
              new THREE.Vector3(side * r * 0.84, height * 0.54, 0),
            ]);
            g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, r * 0.09, 6, false), terraMat));
          });
          return g;
        };

        // Mesa principal: jarra de aceite romano, estrígilo curvo, tarro de terracota, mortero de mármol y lucerna
        if (tableTopEraProps) {
          const oilEwer = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.058, 0.18, 16), trimGoldMat);
          oilEwer.position.set(-0.95, 0.09, -0.18);
          const romaTableMortar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.048, 0.072, 18), marbleMat);
          romaTableMortar.position.set(-0.92, 0.036, 0.22);
          const romaTablePestle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.11, 10), trimGoldMat);
          romaTablePestle.position.set(-0.9, 0.085, 0.22);
          romaTablePestle.rotation.z = -0.45;
          const strigil = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 8, 16, Math.PI * 0.8), trimGoldMat);
          strigil.rotation.x = Math.PI / 2;
          strigil.position.set(-0.14, 0.014, 0.22);
          const terraJar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.1, 14), terraMat);
          terraJar.position.set(-0.18, 0.05, -0.2);
          const lucerna = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.036, 16), trimGoldMat);
          lucerna.position.set(0.9, 0.018, 0.22);
          tableTopEraProps.add(oilEwer, romaTableMortar, romaTablePestle, strigil, terraJar, lucerna);
          attachWarmFlame(0.93, 0.05, 0.22);
        }

        // Zócalos en rojo pompeyano en muros laterales
        const leftPompeiiDado = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.35, 7.2), pompeiiRedMat);
        leftPompeiiDado.position.set(-3.36, 0.675, -0.2);
        const rightPompeiiDado = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.35, 7.2), pompeiiRedMat);
        rightPompeiiDado.position.set(3.76, 0.675, -0.2);
        eraProps.add(leftPompeiiDado, rightPompeiiDado);

        // Dos columnas clásicas compuestas (plinto + toro + fuste + capitel)
        [-2.75, 2.75].forEach((cx) => {
          const colGroup = new THREE.Group();
          colGroup.position.set(cx, 0, -2.95);
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), marbleMat);
          plinth.position.y = 0.11;
          const torus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 20), marbleMat);
          torus.rotation.x = Math.PI / 2;
          torus.position.y = 0.24;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 3.05, 20), marbleMat);
          shaft.position.y = 1.76;
          const capital = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.64), marbleMat);
          capital.position.y = 3.38;
          const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.05, 20), trimGoldMat);
          goldBand.position.y = 3.24;
          [plinth, shaft, capital].forEach((m) => {
            m.castShadow = castShadow;
            m.receiveShadow = true;
          });
          colGroup.add(plinth, torus, shaft, goldBand, capital);
          eraProps.add(colGroup);
        });

        // Arco y entablamento clásico romano en mármol
        const archLintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.42), marbleMat);
        archLintel.position.set(0, 3.35, -3.28);
        const archFrieze = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.45), trimGoldMat);
        archFrieze.position.set(0, 3.18, -3.28);
        [-1.35, 1.35].forEach((px) => {
          const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.36), marbleMat);
          pilaster.position.set(px, 1.6, -3.28);
          pilaster.castShadow = castShadow;
          pilaster.receiveShadow = true;
          eraProps.add(pilaster);
        });
        eraProps.add(archLintel, archFrieze);

        // Mosaico geométrico romano procedural en el suelo
        const mosaicCanvas = document.createElement('canvas');
        mosaicCanvas.width = 512;
        mosaicCanvas.height = 512;
        const mCtx = mosaicCanvas.getContext('2d');
        if (mCtx) {
          mCtx.fillStyle = '#e7dfd1';
          mCtx.fillRect(0, 0, 512, 512);
          mCtx.strokeStyle = '#9a3412';
          mCtx.lineWidth = 14;
          mCtx.strokeRect(14, 14, 484, 484);
          mCtx.strokeStyle = '#1e3a8a';
          mCtx.lineWidth = 6;
          mCtx.strokeRect(32, 32, 448, 448);
          for (let gx = 0; gx < 8; gx++) {
            for (let gy = 0; gy < 8; gy++) {
              mCtx.fillStyle = (gx + gy) % 2 === 0 ? '#d6c6ad' : '#b45309';
              mCtx.fillRect(48 + gx * 52, 48 + gy * 52, 48, 48);
            }
          }
          mCtx.fillStyle = '#e7dfd1';
          mCtx.beginPath();
          mCtx.arc(256, 256, 118, 0, Math.PI * 2);
          mCtx.fill();
          mCtx.strokeStyle = '#1d4ed8';
          mCtx.lineWidth = 10;
          mCtx.stroke();
        }
        const mosaicTex = new THREE.CanvasTexture(mosaicCanvas);
        mosaicTex.colorSpace = THREE.SRGBColorSpace;
        const mosaicTile = new THREE.Mesh(
          new THREE.PlaneGeometry(3.8, 3.0),
          new THREE.MeshStandardMaterial({
            map: mosaicTex,
            roughness: 0.45,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        mosaicTile.rotation.x = -Math.PI / 2;
        mosaicTile.position.set(0, 0.008, -0.35);
        mosaicTile.receiveShadow = true;
        eraProps.add(mosaicTile);

        // 2) ESTACIÓN PREPARACIÓN (izquierda trasera): Banco de baño romano en mármol con aceites, esponjas, toallas y estrígilos
        const romaPrepBench = new THREE.Group();
        romaPrepBench.position.set(-1.95, 0, -2.14);
        const rpSlab = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.56), marbleMat);
        rpSlab.position.y = 0.7;
        rpSlab.castShadow = castShadow;
        [-0.4, 0.4].forEach((lx) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.44), pompeiiRedMat);
          leg.position.set(lx, 0.33, 0);
          leg.castShadow = castShadow;
          romaPrepBench.add(leg);
        });
        // Toallas dobladas de lino blanco + esponja marina + estrígilos de bronce + ánfora pequeña de aceite
        [0, 1, 2].forEach((ti) => {
          const towel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.18), linenMat);
          towel.position.set(-0.34, 0.758 + ti * 0.038, 0.02);
          towel.rotation.y = ti * 0.06;
          romaPrepBench.add(towel);
        });
        const seaSponge = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.055, 1),
          new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.96 })
        );
        seaSponge.scale.set(1.1, 0.75, 0.95);
        seaSponge.position.set(-0.08, 0.77, 0.1);
        const benchAmphora = createRomanAmphora(0.32, 0xc99a3a);
        benchAmphora.position.set(0.28, 0.74, -0.06);
        const bathStrigil1 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 8, 16, Math.PI * 0.85), trimGoldMat);
        bathStrigil1.rotation.x = Math.PI / 2;
        bathStrigil1.position.set(0.08, 0.75, -0.08);
        romaPrepBench.add(rpSlab, seaSponge, benchAmphora, bathStrigil1);
        eraProps.add(romaPrepBench);

        // Brasero trípode romano de bronce (reemplaza al brasero egipcio)
        const tripodGroup = new THREE.Group();
        tripodGroup.position.set(-1.82, 0, -1.52);
        [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.84, 8), trimGoldMat);
          leg.position.set(Math.cos(ang) * 0.18, 0.42, Math.sin(ang) * 0.18);
          leg.rotation.z = Math.cos(ang) * 0.12;
          leg.rotation.x = -Math.sin(ang) * 0.12;
          tripodGroup.add(leg);
        });
        const tripodRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 20), trimGoldMat);
        tripodRing.rotation.x = Math.PI / 2;
        tripodRing.position.y = 0.76;
        const tripodBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.14, 18), trimGoldMat);
        tripodBowl.position.y = 0.82;
        const tripodEmber = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff7b29, emissiveIntensity: 0.9, roughness: 0.4 })
        );
        tripodEmber.scale.set(1.15, 0.45, 1.15);
        tripodEmber.position.y = 0.9;
        tripodEmber.layers.enable(BLOOM_LAYER);
        tripodGroup.add(tripodRing, tripodBowl, tripodEmber);
        eraProps.add(tripodGroup);

        // 3) ESTACIÓN OBSERVACIÓN Y TERMAL (derecha trasera): Caldarium escalonado de mármol + espejo romano
        const bathGroup = new THREE.Group();
        bathGroup.position.set(2.15, 0, -2.02);
        const stepOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.12, 22), marbleMat);
        stepOuter.position.y = 0.06;
        const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.44, 22), marbleMat);
        basinRim.position.y = 0.24;
        basinRim.castShadow = castShadow;
        basinRim.receiveShadow = true;
        const bronzeBand = new THREE.Mesh(new THREE.TorusGeometry(0.685, 0.016, 8, 24), trimGoldMat);
        bronzeBand.rotation.x = Math.PI / 2;
        bronzeBand.position.y = 0.45;
        const thermalWater = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.56, 0.06, 20),
          new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            roughness: 0.12,
            transmission: isSoftwareGlRef.current ? 0 : 0.65,
            transparent: true,
            opacity: 0.85,
          })
        );
        thermalWater.position.y = 0.42;
        bathGroup.add(stepOuter, basinRim, bronzeBand, thermalWater);
        eraProps.add(bathGroup);

        // Espejo romano de pie junto al Caldarium para inspección dermatológica termal
        const romanMirror = new THREE.Group();
        romanMirror.position.set(1.36, 0, -1.78);
        romanMirror.rotation.y = -0.5;
        const rmBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 16), marbleMat);
        rmBase.position.y = 0.03;
        const rmPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 1.05, 10), trimGoldMat);
        rmPole.position.y = 0.56;
        const rmFrame = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.016, 8, 22),
          trimGoldMat
        );
        rmFrame.position.y = 1.18;
        const rmPlate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.014, 20),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.08, metalness: 0.94 })
        );
        rmPlate.rotation.x = Math.PI / 2;
        rmPlate.position.y = 1.18;
        romanMirror.add(rmBase, rmPole, rmFrame, rmPlate);
        eraProps.add(romanMirror);

        // 4) ESTACIÓN ALMACENAMIENTO ROMANO: Estante de ánforas de terracota + arca clásica
        const amphoraRack = new THREE.Group();
        amphoraRack.position.set(2.45, 0, -0.78);
        amphoraRack.rotation.y = -0.52;
        const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.42), walnutMat);
        rackBase.position.y = 0.07;
        const rackRail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.36), walnutMat);
        rackRail.position.y = 0.38;
        amphoraRack.add(rackBase, rackRail);
        [-0.28, 0, 0.28].forEach((ax, idx) => {
          const amp = createRomanAmphora(idx === 1 ? 0.82 : 0.72, idx === 1 ? 0xc99a3a : 0x8b2e24);
          amp.position.set(ax, 0.14, 0);
          amphoraRack.add(amp);
        });
        eraProps.add(amphoraRack);

        const romaChest = new THREE.Group();
        romaChest.position.set(-2.22, 0, -2.72);
        romaChest.rotation.y = 0.35;
        const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.42), walnutMat);
        chestBox.position.y = 0.21;
        chestBox.castShadow = castShadow;
        const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.46), trimGoldMat);
        chestLid.position.y = 0.44;
        const chestAmphora = createRomanAmphora(0.62, 0x8b2e24);
        chestAmphora.position.set(0.55, 0, 0.12);
        romaChest.add(chestBox, chestLid, chestAmphora);
        eraProps.add(romaChest);

        const romaTableGlbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'scroll', h: 0.07, pos: [0.92, 0, -0.14], rotY: 0.42 },
        ];
        const rTableRes = await Promise.all(
          romaTableGlbs.map(async (g) => ({ g, res: await loadModelWithDiagnostics(g.key) }))
        );
        if (eraRequestIdRef.current !== reqId) {
          rTableRes.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          return;
        }
        rTableRes.forEach(({ g, res }) => {
          if (tableTopEraProps && res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: g.h,
              position: g.pos,
              rotationY: g.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            tableTopEraProps.add(res.scene);
            reportEraModel(g.key, 'loaded');
          } else {
            reportEraModel(g.key, 'error', res.errorMessage);
          }
        });
      } else if (era.id === 'renacimiento') {
        // --- RENACIMIENTO: Botica erudita de nogal, terciopelo burdeos, cobre, alambiques, albarelos y atril botánico ---
        buildEraPedestal('renacimiento');
        const darkOakMat = new THREE.MeshStandardMaterial({
          color: 0x3b2112,
          map: woodTex,
          roughness: 0.56,
          envMapIntensity: 0.65,
        });
        const copperMat = new THREE.MeshStandardMaterial({
          color: 0xc26e37,
          roughness: 0.28,
          metalness: 0.82,
          envMapIntensity: 0.9,
        });
        const brassMat = new THREE.MeshStandardMaterial({
          color: 0xd4af37,
          roughness: 0.24,
          metalness: 0.86,
        });
        const velvetMat = new THREE.MeshStandardMaterial({
          color: 0x6b1d28,
          roughness: 0.88,
        });
        const majolicaMat = new THREE.MeshStandardMaterial({
          color: 0xebe4d4,
          roughness: 0.34,
        });
        const cobaltTrimMat = new THREE.MeshStandardMaterial({
          color: 0x1e40af,
          roughness: 0.38,
        });

        // 1) ESTACIÓN EXPERIMENTACIÓN: Caldero de hierro y cobre + alambique sobre mesa principal
        if (cauldronVesselGroup) {
          const fallbackCauldron = new THREE.Group();
          const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.45, metalness: 0.65 });
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.24, 18), ironMat);
          body.position.y = 0.15;
          fallbackCauldron.add(body);
          cauldronVesselGroup.add(fallbackCauldron);

          loadModelWithDiagnostics('cauldron').then((res) => {
            if (eraRequestIdRef.current !== reqId) {
              if (res.scene) disposeObjectResources(res.scene);
              return;
            }
            if (res.status !== 'SUCCESS' || !res.scene) {
              reportEraModel('cauldron', 'fallback', res.errorMessage);
              return;
            }
            const box = normalizeAndPlaceModel(res.scene, {
              targetHeight: 0.38,
              position: [0, 0, 0],
              castShadow,
              receiveShadow: true,
            });
            cauldronVesselGroup.remove(fallbackCauldron);
            disposeObjectResources(fallbackCauldron);
            cauldronVesselGroup.add(res.scene);
            if (liquidMeshRef.current) {
              liquidMeshRef.current.position.y = box.max.y * 0.72;
              cauldronBubbleBaseYRef.current = liquidMeshRef.current.position.y + 0.02;
            }
            reportEraModel('cauldron', 'loaded');
          });
        }
        if (liquidMeshRef.current) {
          liquidMeshRef.current.scale.set(1.1, 0.45, 1.1);
          liquidMeshRef.current.position.y = 0.25;
          cauldronBubbleBaseYRef.current = 0.27;
        }

        // Candelabro de latón auténtico sobre mesa principal
        if (tableTopEraProps) {
          const candBase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.062, 0.032, 16), brassMat);
          candBase.position.set(0.9, 0.016, 0.24);
          const candStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.11, 14), brassMat);
          candStem.position.set(0.9, 0.085, 0.24);
          const wax = new THREE.Mesh(
            new THREE.CylinderGeometry(0.016, 0.017, 0.075, 12),
            new THREE.MeshStandardMaterial({ color: 0xf4ebd0, roughness: 0.72 })
          );
          wax.position.set(0.9, 0.175, 0.24);
          tableTopEraProps.add(candBase, candStem, wax);
          attachWarmFlame(0.9, 0.222, 0.24);
        }

        // Cortinajes de terciopelo burdeos y arcos de madera tallada
        [-1.35, 1.35].forEach((px) => {
          const timberPillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.25, 0.32), darkOakMat);
          timberPillar.position.set(px, 1.625, -3.28);
          timberPillar.castShadow = castShadow;
          const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.0, 12), velvetMat);
          drape.position.set(px + (px < 0 ? 0.22 : -0.22), 1.5, -3.2);
          eraProps.add(timberPillar, drape);
        });
        const timberArchBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.36), darkOakMat);
        timberArchBeam.position.set(0, 3.28, -3.28);
        eraProps.add(timberArchBeam);

        const tapestryRug = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 2.2),
          new THREE.MeshStandardMaterial({
            color: 0x6b2229,
            roughness: 0.92,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        tapestryRug.rotation.x = -Math.PI / 2;
        tapestryRug.position.set(0, 0.008, -0.2);
        eraProps.add(tapestryRug);

        // 2) ESTACIÓN PREPARACIÓN (izquierda trasera): Banco de maceración en nogal con albarelos de mayólica, cobre y alambique
        const sideBench = new THREE.Group();
        sideBench.position.set(-1.95, 0, -2.06);
        const sbTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.58), darkOakMat);
        sbTop.position.y = 0.68;
        sbTop.castShadow = castShadow;
        sbTop.receiveShadow = true;
        [-0.42, 0.42].forEach((lx) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.66, 0.48), darkOakMat);
          leg.position.set(lx, 0.33, 0);
          leg.castShadow = castShadow;
          sideBench.add(leg);
        });
        const copperTray = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.025, 16), copperMat);
        copperTray.position.set(0.02, 0.732, 0.02);
        // Dos albarelos cerámicos de botica renacentista con franja cobalto
        [-0.12, 0.16].forEach((ax) => {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.14, 14), majolicaMat);
          jar.position.set(ax, 0.79, 0.12);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.032, 14), cobaltTrimMat);
          band.position.set(ax, 0.8, 0.12);
          sideBench.add(jar, band);
        });
        // Balón condensador de vidrio sobre trípode de latón (reemplaza orbe morado fantástico)
        const condenserRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 8, 16), brassMat);
        condenserRing.rotation.x = Math.PI / 2;
        condenserRing.position.set(0.32, 0.81, -0.04);
        const condenserBulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.088, 16, 14),
          new THREE.MeshPhysicalMaterial({
            color: 0xfef9c3,
            roughness: 0.08,
            transmission: isSoftwareGlRef.current ? 0 : 0.82,
            transparent: true,
            opacity: 0.88,
          })
        );
        condenserBulb.position.set(0.32, 0.88, -0.04);
        sideBench.add(sbTop, copperTray, condenserRing, condenserBulb);
        eraProps.add(sideBench);

        // 3) ESTACIÓN OBSERVACIÓN Y ESTUDIO BOTÁNICO (derecha trasera): Atril de madera con lámina botánica e instrumental de lectura
        const herbalCanvas = document.createElement('canvas');
        herbalCanvas.width = 360;
        herbalCanvas.height = 280;
        const hCtx = herbalCanvas.getContext('2d');
        if (hCtx) {
          hCtx.fillStyle = '#f3e7cb';
          hCtx.fillRect(0, 0, 360, 280);
          hCtx.strokeStyle = '#6b3a1e';
          hCtx.lineWidth = 10;
          hCtx.strokeRect(8, 8, 344, 264);
          hCtx.fillStyle = '#7c2d12';
          hCtx.font = 'bold 20px Georgia, serif';
          hCtx.fillText('TRATADO DE BOTICA · S. XVI', 34, 42);
          hCtx.fillStyle = '#2d1a0d';
          hCtx.font = '15px Georgia, serif';
          hCtx.fillText('• Agua de rosas destilada', 28, 84);
          hCtx.fillText('• Azufre coloidal purificado', 28, 114);
          hCtx.fillText('• Riesgo: albayalde de plomo', 28, 144);
          // Esquema de alambique / flor
          hCtx.strokeStyle = '#b45309';
          hCtx.lineWidth = 3;
          hCtx.beginPath();
          hCtx.arc(280, 195, 36, 0, Math.PI * 2);
          hCtx.stroke();
          hCtx.beginPath();
          hCtx.moveTo(280, 159);
          hCtx.lineTo(318, 130);
          hCtx.stroke();
        }
        const herbalTex = new THREE.CanvasTexture(herbalCanvas);
        herbalTex.colorSpace = THREE.SRGBColorSpace;

        const renStudyEasel = new THREE.Group();
        renStudyEasel.position.set(1.86, 0, -1.85);
        renStudyEasel.rotation.y = -0.45;
        const easelBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.36), darkOakMat);
        easelBase.position.y = 0.03;
        const easelPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.94, 10), darkOakMat);
        easelPillar.position.y = 0.5;
        const easelTray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.44), darkOakMat);
        easelTray.position.y = 1.0;
        easelTray.rotation.x = 0.44;
        const folioPage = new THREE.Mesh(
          new THREE.PlaneGeometry(0.54, 0.38),
          new THREE.MeshStandardMaterial({ map: herbalTex, roughness: 0.78 })
        );
        folioPage.rotation.x = -Math.PI / 2 + 0.44;
        folioPage.position.set(0, 1.022, 0.01);
        renStudyEasel.add(easelBase, easelPillar, easelTray, folioPage);
        eraProps.add(renStudyEasel);

        // 4) ESTACIÓN ALMACENAMIENTO Y MOBILIARIO RENACENTISTA
        const renRoomGlbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'apothecaryCabinet', h: 2.15, pos: [2.38, 0, -2.52], rotY: -0.45 },
          { key: 'bookshelf', h: 2.25, pos: [-2.25, 0, -2.88], rotY: 0.35 },
          { key: 'barrel', h: 0.85, pos: [2.25, 0, 0.35], rotY: 0 },
          { key: 'crateHerbs', h: 0.55, pos: [1.85, 0, 0.78], rotY: -0.35 },
          { key: 'stool', h: 0.54, pos: [-1.42, 0, 0.85], rotY: 0 },
          { key: 'distiller', h: 0.46, pos: [-2.18, 0.72, -2.04], rotY: 0.4 },
          { key: 'scales', h: 0.34, pos: [-1.92, 0.72, -1.94], rotY: 0.2 },
          { key: 'spellBook', h: 0.12, pos: [2.25, 0, -1.45], rotY: -0.3 },
          { key: 'marketStall', h: 2.15, pos: [0, 0, -3.55], rotY: 0 },
        ];
        const renTableGlbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'distiller', h: 0.38, pos: [-0.96, 0, -0.18], rotY: 0.3 },
          { key: 'flaskRound', h: 0.25, pos: [-0.24, 0, -0.22], rotY: 0 },
          { key: 'mortarPestle', h: 0.18, pos: [-0.9, 0, 0.22], rotY: 0.5 },
          { key: 'scales', h: 0.28, pos: [-0.04, 0, -0.22], rotY: 0.1 },
          { key: 'hourglass', h: 0.2, pos: [-0.14, 0, 0.24], rotY: 0 },
          { key: 'spellBook', h: 0.08, pos: [0.92, 0, -0.22], rotY: -0.35 },
          { key: 'scroll', h: 0.07, pos: [0.95, 0, 0.04], rotY: 0.45 },
        ];

        const [renRoomRes, renTableRes] = await Promise.all([
          Promise.all(renRoomGlbs.map(async (g) => ({ g, res: await loadModelWithDiagnostics(g.key) }))),
          Promise.all(renTableGlbs.map(async (g) => ({ g, res: await loadModelWithDiagnostics(g.key) }))),
        ]);
        if (eraRequestIdRef.current !== reqId) {
          renRoomRes.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          renTableRes.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          return;
        }
        renRoomRes.forEach(({ g, res }) => {
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: g.h,
              position: g.pos,
              rotationY: g.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            eraProps.add(res.scene);
            reportEraModel(g.key, 'loaded');
          } else {
            reportEraModel(g.key, 'error', res.errorMessage);
          }
        });
        renTableRes.forEach(({ g, res }) => {
          if (tableTopEraProps && res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: g.h,
              position: g.pos,
              rotationY: g.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            tableTopEraProps.add(res.scene);
            reportEraModel(g.key, 'loaded');
          } else {
            reportEraModel(g.key, 'error', res.errorMessage);
          }
        });
      } else if (era.id === 'siglo20') {
        // --- SIGLO XX: Laboratorio farmacéutico y cosmético retro (1920-1980): crema, verde salvia, baquelita y diales analógicos ---
        buildEraWorkbench('siglo20');
        buildEraPedestal('siglo20');

        // 1) ESTACIÓN EXPERIMENTACIÓN: Matraz de borosilicato sobre soporte universal de hierro y mechero Bunsen
        if (cauldronVesselGroup) {
          const ironMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.42, metalness: 0.72 });
          const brassClampMat = new THREE.MeshStandardMaterial({ color: 0xc29b38, roughness: 0.3, metalness: 0.8 });
          const labGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0xecfeff,
            roughness: 0.08,
            transmission: isSoftwareGlRef.current ? 0 : 0.86,
            transparent: true,
            opacity: isSoftwareGlRef.current ? 0.42 : 0.95,
          });
          const standPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.24), ironMat);
          standPlate.position.y = 0.012;
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 10), brassClampMat);
          rod.position.set(-0.11, 0.19, -0.06);
          const ringSupport = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.009, 8, 20), ironMat);
          ringSupport.rotation.x = Math.PI / 2;
          ringSupport.position.set(0, 0.14, 0);
          const roundFlask = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), labGlassMat);
          roundFlask.position.set(0, 0.19, 0);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 16), labGlassMat);
          neck.position.set(0, 0.35, 0);
          cauldronVesselGroup.add(standPlate, rod, ringSupport, roundFlask, neck);
        }
        if (liquidMeshRef.current) {
          liquidMeshRef.current.scale.set(0.95, 0.52, 0.95);
          liquidMeshRef.current.position.y = 0.19;
          cauldronBubbleBaseYRef.current = 0.21;
        }

        const creamSteelMat = new THREE.MeshStandardMaterial({
          color: 0xd6d3c8,
          roughness: 0.38,
          metalness: 0.35,
          envMapIntensity: 0.78,
        });
        const sageWainscotMat = new THREE.MeshStandardMaterial({
          color: 0x5c7d72,
          roughness: 0.52,
          metalness: 0.08,
        });
        const petrolSteelMat = new THREE.MeshStandardMaterial({
          color: 0x2c5666,
          roughness: 0.32,
          metalness: 0.52,
        });
        const brassVintageMat = new THREE.MeshStandardMaterial({
          color: 0xc29a3b,
          roughness: 0.26,
          metalness: 0.82,
        });
        const vitrineGlassMat = new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          roughness: 0.08,
          transmission: isSoftwareGlRef.current ? 0 : 0.78,
          transparent: true,
          opacity: 0.34,
        });

        // Zócalos verde salvia en paredes del laboratorio de mediados de siglo
        const leftDado = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.45, 7.2), sageWainscotMat);
        leftDado.position.set(-3.36, 0.725, -0.2);
        const rightDado = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.45, 7.2), sageWainscotMat);
        rightDado.position.set(3.76, 0.725, -0.2);
        eraProps.add(leftDado, rightDado);

        // Suelo cuadriculado cerámico crema y gris salvia
        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = 256;
        tileCanvas.height = 256;
        const tCtx = tileCanvas.getContext('2d');
        if (tCtx) {
          tCtx.fillStyle = '#c9c6b9';
          tCtx.fillRect(0, 0, 256, 256);
          tCtx.fillStyle = '#5a726c';
          tCtx.fillRect(0, 0, 128, 128);
          tCtx.fillRect(128, 128, 128, 128);
        }
        const tileTex = new THREE.CanvasTexture(tileCanvas);
        tileTex.colorSpace = THREE.SRGBColorSpace;
        tileTex.wrapS = THREE.RepeatWrapping;
        tileTex.wrapT = THREE.RepeatWrapping;
        tileTex.repeat.set(8, 8);
        const labFloorOverlay = new THREE.Mesh(
          new THREE.PlaneGeometry(8.5, 8.5),
          new THREE.MeshStandardMaterial({
            map: tileTex,
            roughness: 0.44,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        labFloorOverlay.rotation.x = -Math.PI / 2;
        labFloorOverlay.position.y = 0.008;
        labFloorOverlay.receiveShadow = true;
        eraProps.add(labFloorOverlay);

        // Lámparas colgantes esmaltadas vintage (luz eléctrica cálida)
        [-0.75, 0.85].forEach((lx) => {
          const cord = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 1.75, 8),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
          );
          cord.position.set(lx, 4.15, -0.15);
          const shade = new THREE.Mesh(
            new THREE.ConeGeometry(0.24, 0.14, 18, 1, true),
            new THREE.MeshStandardMaterial({ color: 0x2c5a4f, roughness: 0.28, metalness: 0.35, side: THREE.DoubleSide })
          );
          shade.position.set(lx, 3.24, -0.15);
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 12, 10),
            new THREE.MeshStandardMaterial({
              color: 0xfff7d6,
              emissive: 0xfde68a,
              emissiveIntensity: 0.9,
              roughness: 0.2,
            })
          );
          bulb.position.set(lx, 3.18, -0.15);
          bulb.layers.enable(BLOOM_LAYER);
          eraProps.add(cord, shade, bulb);
        });

        // 2) ESTACIÓN ALMACENAMIENTO: Vitrina acristalada de farmacia del siglo XX poblada interiormente
        const cabinetGroup = new THREE.Group();
        cabinetGroup.position.set(2.3, 0, -2.55);
        cabinetGroup.rotation.y = -0.35;
        const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 0.48), petrolSteelMat);
        cabBase.position.y = 0.39;
        const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.38, 0.04), creamSteelMat);
        cabBack.position.set(0, 1.47, -0.21);
        const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.5), petrolSteelMat);
        cabTop.position.y = 2.18;
        const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.34, 0.42), vitrineGlassMat);
        cabGlass.position.y = 1.46;
        cabinetGroup.add(cabBase, cabBack, cabTop, cabGlass);
        [1.12, 1.48, 1.82].forEach((sy, sIdx) => {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.02, 0.4), creamSteelMat);
          shelf.position.y = sy;
          cabinetGroup.add(shelf);
          // Frascos farmacéuticos vintage dentro de la vitrine
          [-0.36, -0.18, 0, 0.18, 0.36].forEach((bx, bIdx) => {
            const bCol = (sIdx + bIdx) % 3 === 0 ? 0x78350f : (sIdx + bIdx) % 3 === 1 ? 0x1e40af : 0x065f46;
            const medBottle = new THREE.Mesh(
              new THREE.CylinderGeometry(0.036, 0.04, 0.14, 10),
              new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.25 })
            );
            medBottle.position.set(bx, sy + 0.08, 0.02);
            cabinetGroup.add(medBottle);
          });
        });
        eraProps.add(cabinetGroup);

        // Cartel clínico histórico del siglo XX en la pared trasera + panel de diales analógicos
        const boardCanvas = document.createElement('canvas');
        boardCanvas.width = 512;
        boardCanvas.height = 256;
        const bCtx = boardCanvas.getContext('2d');
        if (bCtx) {
          bCtx.fillStyle = '#f5f1e4';
          bCtx.fillRect(0, 0, 512, 256);
          bCtx.strokeStyle = '#2c5666';
          bCtx.lineWidth = 10;
          bCtx.strokeRect(8, 8, 496, 240);
          bCtx.fillStyle = '#1e3a4c';
          bCtx.font = 'bold 25px monospace';
          bCtx.fillText('LABORATORIO FARMACÉUTICO XX', 40, 58);
          bCtx.fillStyle = '#334155';
          bCtx.font = '19px monospace';
          bCtx.fillText('• 1930s: Alerta radio/torio (tóxico)', 40, 112);
          bCtx.fillText('• 1950s: Emulsiones frías estables', 40, 152);
          bCtx.fillText('• 1970s: Tretinoína tópica (Kligman)', 40, 192);
        }
        const boardTex = new THREE.CanvasTexture(boardCanvas);
        boardTex.colorSpace = THREE.SRGBColorSpace;
        const chartBoard = new THREE.Mesh(
          new THREE.BoxGeometry(1.65, 0.85, 0.05),
          new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 })
        );
        chartBoard.position.set(0.15, 2.25, -3.35);
        eraProps.add(chartBoard);

        // Panel analógico de latón (termómetro e higrómetro de aguja de 1950)
        const gaugeCanvas = document.createElement('canvas');
        gaugeCanvas.width = 256;
        gaugeCanvas.height = 128;
        const gCtx = gaugeCanvas.getContext('2d');
        if (gCtx) {
          gCtx.fillStyle = '#2c5666';
          gCtx.fillRect(0, 0, 256, 128);
          [68, 188].forEach((cx, gi) => {
            gCtx.fillStyle = '#faf6ea';
            gCtx.beginPath();
            gCtx.arc(cx, 64, 48, 0, Math.PI * 2);
            gCtx.fill();
            gCtx.strokeStyle = '#b48a34';
            gCtx.lineWidth = 6;
            gCtx.stroke();
            gCtx.strokeStyle = '#dc2626';
            gCtx.lineWidth = 4;
            gCtx.beginPath();
            gCtx.moveTo(cx, 64);
            gCtx.lineTo(cx + (gi === 0 ? 26 : -20), 34);
            gCtx.stroke();
          });
        }
        const gaugeTex = new THREE.CanvasTexture(gaugeCanvas);
        gaugeTex.colorSpace = THREE.SRGBColorSpace;
        const gaugePanel = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.38, 0.045),
          new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.35 })
        );
        gaugePanel.position.set(-1.35, 2.25, -3.35);
        eraProps.add(gaugePanel);

        // 3) ESTACIÓN PREPARACIÓN Y OBSERVACIÓN (izquierda trasera): Mesa con balanza, matraces y microscopio monocular de latón (1950s)
        const bench20 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.74, 0.58), creamSteelMat);
        bench20.position.set(-1.95, 0.37, -2.02);
        bench20.castShadow = castShadow;
        bench20.receiveShadow = true;
        eraProps.add(bench20);

        const monoScope = new THREE.Group();
        monoScope.position.set(-1.66, 0.74, -1.96);
        monoScope.rotation.y = 0.35;
        const mFoot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 0.03, 14),
          new THREE.MeshStandardMaterial({ color: 0x1e2428, roughness: 0.4, metalness: 0.6 })
        );
        mFoot.position.y = 0.015;
        const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.035), brassVintageMat);
        mArm.position.set(0, 0.11, -0.04);
        const mStage = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.014, 0.11),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
        );
        mStage.position.set(0, 0.11, 0.01);
        const mTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 12), brassVintageMat);
        mTube.position.set(0, 0.22, 0.01);
        mTube.rotation.x = -0.25;
        monoScope.add(mFoot, mArm, mStage, mTube);
        eraProps.add(monoScope);

        const prepBottle20 = createLabeledLabBottle('LANOLINA', '#f5f0e1', '#1e3a4c', 0x5c3a21, 0.044, 0.15, true);
        prepBottle20.position.set(-2.3, 0.74, -1.98);
        eraProps.add(prepBottle20);

        // Mesa principal: frascos ámbar con tipografía de época, cuaderno clínico y mechero Bunsen
        if (tableTopEraProps) {
          const b1 = createLabeledLabBottle('COLD CREAM', '#f5f0e1', '#1e3a4c', 0x5c3a21, 0.048, 0.16, true);
          b1.position.set(-0.92, 0, 0.2);
          const b2 = createLabeledLabBottle('RETINOICO', '#f5f0e1', '#7c2d12', 0x4a2c18, 0.044, 0.15, true);
          b2.position.set(0.92, 0, -0.18);
          const ledger = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.024, 0.24),
            new THREE.MeshStandardMaterial({ color: 0x2c5666, roughness: 0.65 })
          );
          ledger.position.set(0.92, 0.012, 0.14);
          ledger.rotation.y = -0.22;
          const bunsenBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.05, 0.025, 14),
            brassVintageMat
          );
          bunsenBase.position.set(-0.2, 0.0125, 0.22);
          const bunsenPipe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.01, 0.012, 0.11, 10),
            brassVintageMat
          );
          bunsenPipe.position.set(-0.2, 0.075, 0.22);
          tableTopEraProps.add(b1, b2, ledger, bunsenBase, bunsenPipe);
        }

        const s20Glbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'flaskRound', h: 0.28, pos: [-2.12, 0.74, -1.94], rotY: 0 },
          { key: 'vialRack', h: 0.24, pos: [2.2, 0.78, -1.78], rotY: -0.25 },
          { key: 'scales', h: 0.3, pos: [-1.92, 0.74, -1.84], rotY: 0.2 },
        ];
        const s20TableGlbs: { key: ModelKey; h: number; pos: [number, number, number]; rotY: number }[] = [
          { key: 'flaskRound', h: 0.24, pos: [-0.24, 0, -0.22], rotY: 0 },
          { key: 'scales', h: 0.26, pos: [-0.02, 0, -0.22], rotY: 0.1 },
        ];
        const [s20Res, s20TableRes] = await Promise.all([
          Promise.all(s20Glbs.map(async (g) => ({ g, res: await loadModelWithDiagnostics(g.key) }))),
          Promise.all(s20TableGlbs.map(async (g) => ({ g, res: await loadModelWithDiagnostics(g.key) }))),
        ]);
        if (eraRequestIdRef.current !== reqId) {
          s20Res.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          s20TableRes.forEach(({ res }) => res.scene && disposeObjectResources(res.scene));
          return;
        }
        s20Res.forEach(({ g, res }) => {
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: g.h,
              position: g.pos,
              rotationY: g.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            eraProps.add(res.scene);
            reportEraModel(g.key, 'loaded');
          } else {
            reportEraModel(g.key, 'error', res.errorMessage);
          }
        });
        s20TableRes.forEach(({ g, res }) => {
          if (tableTopEraProps && res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: g.h,
              position: g.pos,
              rotationY: g.rotY,
              castShadow,
              receiveShadow: true,
            });
            polishModelMaterials(res.scene);
            tableTopEraProps.add(res.scene);
            reportEraModel(g.key, 'loaded');
          } else {
            reportEraModel(g.key, 'error', res.errorMessage);
          }
        });
      } else {
        // --- ACTUALIDAD: Estudio dermatológico del siglo XXI (blanco cuarzo, acero inoxidable, homogeneizador, dos vitrinas y diagnóstico óptico) ---
        buildEraWorkbench('actualidad');
        buildEraPedestal('actualidad');

        const steelMat = new THREE.MeshStandardMaterial({
          color: 0xdbe4ee,
          metalness: 0.72,
          roughness: 0.2,
          envMapIntensity: 0.94,
        });
        const whiteQuartzMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.22,
          metalness: 0.05,
        });
        const darkTrimMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.45,
          roughness: 0.35,
        });
        const cyanAccentMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.72,
          roughness: 0.25,
        });
        const labGlassMat = new THREE.MeshPhysicalMaterial({
          color: 0xf8fafc,
          roughness: 0.06,
          transmission: isSoftwareGlRef.current ? 0 : 0.88,
          transparent: true,
          opacity: isSoftwareGlRef.current ? 0.38 : 0.96,
          clearcoat: 1.0,
        });

        // 1) ESTACIÓN EXPERIMENTACIÓN: Vaso de borosilicato sobre agitador magnético + brazo homogeneizador superior
        if (cauldronVesselGroup) {
          const stirBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.3), whiteQuartzMat);
          stirBase.position.y = 0.0275;
          const stirPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.012, 24), steelMat);
          stirPlate.position.y = 0.061;
          const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.008), cyanAccentMat);
          statusLed.position.set(0.08, 0.028, 0.151);
          statusLed.layers.enable(BLOOM_LAYER);
          const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.22, 24, 1, true), labGlassMat);
          beaker.position.y = 0.175;
          const beakerBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.01, 24), labGlassMat);
          beakerBottom.position.y = 0.072;
          const beakerRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.007, 8, 24), labGlassMat);
          beakerRim.rotation.x = Math.PI / 2;
          beakerRim.position.y = 0.285;
          // Columna y brazo homogeneizador clínico lateral
          const homPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 12), steelMat);
          homPost.position.set(-0.18, 0.21, -0.1);
          const homHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.07), whiteQuartzMat);
          homHead.position.set(-0.08, 0.4, -0.05);
          const homShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8), steelMat);
          homShaft.position.set(0, 0.29, 0);
          cauldronVesselGroup.add(stirBase, stirPlate, statusLed, beaker, beakerBottom, beakerRim, homPost, homHead, homShaft);
        }
        if (liquidMeshRef.current) {
          liquidMeshRef.current.scale.set(1.02, 0.44, 1.02);
          liquidMeshRef.current.position.y = 0.155;
          cauldronBubbleBaseYRef.current = 0.175;
        }

        // Instrumental de mesa contemporáneo (sin objetos medievales ni antiguos)
        if (tableTopEraProps) {
          const gradCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 16), labGlassMat);
          gradCyl.position.set(-0.24, 0.11, -0.22);
          const gradBase = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 6), whiteQuartzMat);
          gradBase.position.set(-0.24, 0.007, -0.22);

          const pipStandBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.018, 16), steelMat);
          pipStandBase.position.set(-0.94, 0.009, 0.18);
          const pipPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 10), steelMat);
          pipPole.position.set(-0.94, 0.12, 0.18);
          const pipArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14), whiteQuartzMat);
          pipArm.position.set(-0.94, 0.22, 0.18);
          [-0.032, 0.032].forEach((px) => {
            const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.17, 10), cyanAccentMat);
            pip.position.set(-0.94 + px, 0.145, 0.18);
            tableTopEraProps.add(pip);
          });

          const pumpBottle = createLabeledLabBottle('SPF 50+', '#ffffff', '#0369a1', 0xf8fafc, 0.042, 0.15, false);
          pumpBottle.position.set(-0.92, 0, -0.18);
          const serumDropper = createLabeledLabBottle('NIACIN. 5%', '#f8fafc', '#0f172a', 0xe2e8f0, 0.036, 0.135, false);
          serumDropper.position.set(0.92, 0, -0.18);

          const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.24), darkTrimMat);
          tablet.position.set(0.92, 0.007, 0.16);
          tablet.rotation.y = -0.25;
          const tabScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.21), cyanAccentMat);
          tabScreen.rotation.x = -Math.PI / 2;
          tabScreen.rotation.z = -0.25;
          tabScreen.position.set(0.92, 0.015, 0.16);

          const dermBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.12, 12), steelMat);
          dermBody.rotation.z = Math.PI / 2;
          dermBody.rotation.y = 0.4;
          dermBody.position.set(-0.14, 0.02, 0.23);

          tableTopEraProps.add(gradCyl, gradBase, pipStandBase, pipPole, pipArm, pumpBottle, serumDropper, tablet, tabScreen, dermBody);
        }

        // Suelo clínico contemporáneo luminoso
        const modernFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(8.5, 8.5),
          new THREE.MeshStandardMaterial({
            color: 0xdbe4ee,
            roughness: 0.28,
            metalness: 0.06,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        modernFloor.rotation.x = -Math.PI / 2;
        modernFloor.position.y = 0.008;
        modernFloor.receiveShadow = true;
        eraProps.add(modernFloor);

        // Paneles de techo modernos y perfiles acústicos de aluminio (reemplazan vigas rústicas)
        const soffitFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 4.4), whiteQuartzMat);
        soffitFrame.position.set(0.2, 5.05, -0.35);
        eraProps.add(soffitFrame);
        [-1.8, 0, 1.8].forEach((bz) => {
          const aluBaffle = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 0.09), steelMat);
          aluBaffle.position.set(0.2, 4.96, bz);
          eraProps.add(aluBaffle);
        });
        [-0.9, 0.9].forEach((lx) => {
          const ledPanel = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.04, 1.8),
            new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: 0xf8fafc,
              emissiveIntensity: 0.8,
              roughness: 0.2,
            })
          );
          ledPanel.position.set(lx, 4.92, -0.35);
          eraProps.add(ledPanel);
        });

        // 2) ESTACIÓN PREPARACIÓN (izquierda trasera): Mesada de cuarzo y acero con báscula digital analítica y dosificadores
        const prepStation21 = new THREE.Group();
        prepStation21.position.set(-1.98, 0, -1.98);
        const prepDesk = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.78, 0.56), steelMat);
        prepDesk.position.y = 0.39;
        prepDesk.castShadow = castShadow;
        const prepTop = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.6), whiteQuartzMat);
        prepTop.position.y = 0.78;
        // Báscula analítica digital de precisión
        const scaleBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.24), whiteQuartzMat);
        scaleBody.position.set(0.16, 0.82, 0.04);
        const scalePan = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 18), steelMat);
        scalePan.position.set(0.16, 0.85, 0.01);
        const scaleLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.025), cyanAccentMat);
        scaleLcd.position.set(0.16, 0.822, 0.162);
        const airless1 = createLabeledLabBottle('CERAMIDAS', '#ffffff', '#0f766e', 0xf1f5f9, 0.04, 0.16, false);
        airless1.position.set(-0.24, 0.8, 0.02);
        const airless2 = createLabeledLabBottle('Á. HIALUR.', '#ffffff', '#0284c7', 0xe0f2fe, 0.036, 0.145, false);
        airless2.position.set(-0.08, 0.8, -0.06);
        prepStation21.add(prepDesk, prepTop, scaleBody, scalePan, scaleLcd, airless1, airless2);
        eraProps.add(prepStation21);

        // 3) ESTACIÓN ALMACENAMIENTO: Dos vitrinas clínicas de vidrio y acero pobladas interiormente
        const buildModernVitrine = (vx: number, vz: number, rotY: number) => {
          const cab = new THREE.Group();
          cab.position.set(vx, 0, vz);
          cab.rotation.y = rotY;
          const mCabBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.78, 0.44), whiteQuartzMat);
          mCabBase.position.y = 0.39;
          const mCabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.38, 0.42), steelMat);
          mCabFrame.position.y = 1.48;
          const mCabFront = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.3, 0.44), labGlassMat);
          mCabFront.position.y = 1.48;
          cab.add(mCabBase, mCabFrame, mCabFront);
          [1.12, 1.48, 1.84].forEach((sy, sIdx) => {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.018, 0.38), whiteQuartzMat);
            shelf.position.y = sy;
            cab.add(shelf);
            [-0.28, -0.09, 0.09, 0.28].forEach((bx, bIdx) => {
              const col = (sIdx + bIdx) % 2 === 0 ? 0x0ea5e9 : 0xf8fafc;
              const pod = new THREE.Mesh(
                new THREE.CylinderGeometry(0.032, 0.032, 0.13, 12),
                new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 })
              );
              pod.position.set(bx, sy + 0.075, 0.04);
              cab.add(pod);
            });
          });
          eraProps.add(cab);
        };
        buildModernVitrine(-2.18, -2.62, 0.35);
        buildModernVitrine(2.38, -2.62, -0.35);

        // 4) ESTACIÓN OBSERVACIÓN Y DIAGNÓSTICO (derecha trasera): Microscopio binocular + dermatoscopio + monitor clínico
        const stationDesk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 0.56), steelMat);
        stationDesk.position.set(2.12, 0.39, -1.98);
        stationDesk.castShadow = castShadow;
        stationDesk.receiveShadow = true;
        eraProps.add(stationDesk);

        const scopeGroup = new THREE.Group();
        scopeGroup.position.set(1.98, 0.78, -1.96);
        scopeGroup.rotation.y = -0.35;
        const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.28), darkTrimMat);
        scopeBase.position.y = 0.0225;
        const scopeArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.06), steelMat);
        scopeArm.position.set(0, 0.16, -0.08);
        scopeArm.rotation.x = 0.15;
        const scopeStage = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.18), darkTrimMat);
        scopeStage.position.set(0, 0.14, 0.02);
        const scopeHead = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 14), steelMat);
        scopeHead.position.set(0, 0.3, -0.02);
        [-0.024, 0.024].forEach((ex) => {
          const scopeEyepiece = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.12, 12), darkTrimMat);
          scopeEyepiece.position.set(ex, 0.38, 0.04);
          scopeEyepiece.rotation.x = -0.55;
          scopeGroup.add(scopeEyepiece);
        });
        const scopeRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 20), cyanAccentMat);
        scopeRing.rotation.x = Math.PI / 2;
        scopeRing.position.set(0, 0.155, 0.02);
        scopeRing.layers.enable(BLOOM_LAYER);
        scopeGroup.add(scopeBase, scopeArm, scopeStage, scopeHead, scopeRing);
        eraProps.add(scopeGroup);

        // Monitor clínico de barrera cutánea & fotoprotección
        const screenCanvas = document.createElement('canvas');
        screenCanvas.width = 512;
        screenCanvas.height = 280;
        const sCtx = screenCanvas.getContext('2d');
        if (sCtx) {
          sCtx.fillStyle = '#09111f';
          sCtx.fillRect(0, 0, 512, 280);
          sCtx.strokeStyle = '#38bdf8';
          sCtx.lineWidth = 6;
          sCtx.strokeRect(6, 6, 500, 268);
          sCtx.fillStyle = '#38bdf8';
          sCtx.font = 'bold 24px sans-serif';
          sCtx.fillText('ANÁLISIS DERMATOLÓGICO SIGLO XXI', 28, 48);
          sCtx.fillStyle = '#10b981';
          sCtx.fillRect(28, 86, 320, 24);
          sCtx.fillStyle = '#e2e8f0';
          sCtx.font = '18px sans-serif';
          sCtx.fillText('Integridad de Barrera (Ceramidas 3:1:1)', 28, 78);
          sCtx.fillStyle = '#f59e0b';
          sCtx.fillRect(28, 152, 370, 24);
          sCtx.fillStyle = '#e2e8f0';
          sCtx.fillText('Fotoprotección UVA/UVB (SPF 50+)', 28, 144);
          sCtx.fillStyle = '#94a3b8';
          sCtx.font = '16px monospace';
          sCtx.fillText('pH fisiológico objetivo: 4.7 - 5.5 · Sin metales pesados', 28, 232);
        }
        const screenTex = new THREE.CanvasTexture(screenCanvas);
        screenTex.colorSpace = THREE.SRGBColorSpace;
        const monitorGroup = new THREE.Group();
        monitorGroup.position.set(0, 2.25, -3.32);
        const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.96, 0.05), darkTrimMat);
        const monitorFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.66, 0.88),
          new THREE.MeshBasicMaterial({ map: screenTex })
        );
        monitorFace.position.z = 0.028;
        monitorGroup.add(monitorFrame, monitorFace);
        eraProps.add(monitorGroup);

        // Paneles iluminados laterales
        [-1.35, 1.35].forEach((px) => {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), steelMat);
          panel.position.set(px, 1.6, -3.28);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.8, 0.03), cyanAccentMat);
          strip.position.set(px, 1.6, -3.18);
          strip.layers.enable(BLOOM_LAYER);
          eraProps.add(panel, strip);
        });

        const vialRes = await loadModelWithDiagnostics('vialRack');
        if (eraRequestIdRef.current === reqId) {
          if (vialRes.status === 'SUCCESS' && vialRes.scene) {
            normalizeAndPlaceModel(vialRes.scene, {
              targetHeight: 0.24,
              position: [2.35, 0.78, -1.96],
              rotationY: -0.4,
              castShadow,
            });
            polishModelMaterials(vialRes.scene);
            eraProps.add(vialRes.scene);
            reportEraModel('vialRack', 'loaded');
          } else {
            reportEraModel('vialRack', 'error', vialRes.errorMessage);
          }
        }
      }
    },
    [graphicsQuality, recomputeModelDiagnostics, reportEraModel]
  );

  // Build Architectural Interactive Shelves (era-specific room furniture now lives strictly in applyEraEnvironment)
  const buildShelvesAndBottles = useCallback(
    (scene: THREE.Scene, quality: GraphicsQuality, isSoftwareGl: boolean, maxAnisotropy: number) => {
      const shelvesGroup = new THREE.Group();
      shelvesGroupRef.current = shelvesGroup;
      scene.add(shelvesGroup);

      const castShadow = quality === 'alta' && !isSoftwareGl;

      const shelvesRig = buildAlchemistShelvesRig({
        castShadow,
        isSoftwareGl,
        isLowQuality: quality === 'baja',
        maxAnisotropy,
        woodGrainTex: sharedTexturesRef.current.woodGrain!,
        stoneSurfaceTex: sharedTexturesRef.current.stoneSurface!,
        glowSpriteTex: sharedTexturesRef.current.glowSprite!,
        initialFamily: selectedFamilyRef.current,
        initialEra: currentEraRef.current,
        initialMode: activeModeRef.current,
        onDiagnosticsChange: recomputeModelDiagnostics,
      });
      shelvesRigRef.current = shelvesRig;
      shelvesGroup.add(shelvesRig.rootGroup);
    },
    [recomputeModelDiagnostics]
  );

  // Main Initialization — runs ONLY on mount or graphicsQuality change
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    interactiveObjectsRef.current = [];
    eraModelReportsRef.current.clear();
    mythModelReportsRef.current.clear();
    alchemyTableReportRef.current = null;
    setModelDiag({
      catalogTotal: TOTAL_CATALOG_MODELS,
      loadedCount: 0,
      fallbackCount: 0,
      errorCount: 0,
      loadedKeys: [],
      fallbackKeys: [],
      errorDetails: [],
    });

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile =
      window.innerWidth < 768 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: graphicsQuality !== 'baja',
        powerPreference: 'high-performance',
        alpha: false,
      });
      if (!renderer.getContext()) {
        renderer.dispose();
        throw new Error('WebGL context unavailable');
      }
    } catch {
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      setWebglUnavailable(true);
      callbacksRef.current.onWebGLUnavailableChange?.(true);
      return;
    }

    setWebglUnavailable(false);
    callbacksRef.current.onWebGLUnavailableChange?.(false);

    const glContext = renderer.getContext();
    const isSoftwareGl = (() => {
      try {
        const ext = glContext.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glContext.RENDERER;
        const gpu = String(glContext.getParameter(param) ?? '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const initFraming = computeResponsiveCameraFraming(activePerspectiveRef.current, width, height);
    targetCamPosRef.current.set(...initFraming.pos);
    targetLookAtRef.current.set(...initFraming.look);
    currentCamPosRef.current.set(...initFraming.pos);
    currentLookAtRef.current.set(...initFraming.look);

    const camera = new THREE.PerspectiveCamera(initFraming.fov, width / Math.max(1, height), 0.1, 60);
    camera.position.copy(currentCamPosRef.current);
    cameraRef.current = camera;

    renderer.setSize(width, height);
    const targetPixelRatio =
      graphicsQuality === 'baja' || isSoftwareGl
        ? 1
        : isMobile
          ? Math.min(window.devicePixelRatio, 1.5)
          : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(targetPixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.91;
    isSoftwareGlRef.current = isSoftwareGl;
    renderer.shadowMap.enabled = graphicsQuality === 'alta' && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const glowSpriteTex = createGlowSpriteTexture(128);
    const woodGrainTex = createWoodGrainTexture(maxAnisotropy, 512);
    const stoneSurfaceTex = createStoneSurfaceTexture(maxAnisotropy, 3, 2, 512);
    glowSpriteTex.userData.isSharedTexture = true;
    woodGrainTex.userData.isSharedTexture = true;
    stoneSurfaceTex.userData.isSharedTexture = true;
    sharedTexturesRef.current = {
      glowSprite: glowSpriteTex,
      woodGrain: woodGrainTex,
      stoneSurface: stoneSurfaceTex,
    };

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmremGenerator.dispose();

    const castShadow = graphicsQuality === 'alta' && !isSoftwareGl;

    // --- LIGHTING RIG (Balanced Warm Alchemy Ambience + Cool Sky Contrast + Station Accents) ---
    const torchLight = new THREE.PointLight(0xffaa44, 1.05, 5.2, 2);
    torchLight.position.set(0.88, 1.48, 0.25);
    scene.add(torchLight);
    torchLightRef.current = torchLight;

    const flaskPointLight = new THREE.PointLight(0x0ea5e9, 0.72, 2.8, 2);
    flaskPointLight.position.set(-0.55, 1.32, 0.08);
    scene.add(flaskPointLight);
    flaskPointLightRef.current = flaskPointLight;

    const shelfAccentLight = new THREE.PointLight(0xfcd34d, 0.62, 3.4, 2);
    shelfAccentLight.position.set(-2.05, 1.68, -0.15);
    scene.add(shelfAccentLight);
    shelfAccentLightRef.current = shelfAccentLight;

    const sunLight = new THREE.DirectionalLight(0xfbbf24, 1.25);
    sunLight.position.set(-3.2, 6.2, -4.2);
    sunLight.castShadow = castShadow;
    sunLight.shadow.mapSize.width = isMobile ? 512 : 1024;
    sunLight.shadow.mapSize.height = isMobile ? 512 : 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 16;
    sunLight.shadow.camera.left = -4.5;
    sunLight.shadow.camera.right = 4.5;
    sunLight.shadow.camera.top = 4.5;
    sunLight.shadow.camera.bottom = -4.5;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x452812, 0.46);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    // Architecture Shell (Split back walls leaving open central vista through archway)
    const roomWallsGroup = new THREE.Group();
    roomWallsGroupRef.current = roomWallsGroup;
    scene.add(roomWallsGroup);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x8f511c,
      map: stoneSurfaceTex,
      roughness: 0.82,
      envMapIntensity: 0.55,
    });
    floorMatRef.current = floorMat;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomWallsGroup.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xc99361,
      map: stoneSurfaceTex,
      roughness: 0.88,
      envMapIntensity: 0.45,
    });
    wallMatsRef.current = [wallMat];

    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.2, 8.5, 0.3), wallMat);
    backWallLeft.name = 'wall';
    backWallLeft.position.set(-4.3, 4.25, -3.7);
    backWallLeft.receiveShadow = true;
    roomWallsGroup.add(backWallLeft);

    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(6.2, 8.5, 0.3), wallMat);
    backWallRight.name = 'wall';
    backWallRight.position.set(4.3, 4.25, -3.7);
    backWallRight.receiveShadow = true;
    roomWallsGroup.add(backWallRight);

    const backWallLintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 0.3), wallMat);
    backWallLintel.name = 'wall';
    backWallLintel.position.set(0, 5.9, -3.7);
    roomWallsGroup.add(backWallLintel);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), wallMat);
    leftWall.name = 'wall';
    leftWall.position.set(-3.4, 4.5, 0);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    roomWallsGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), wallMat);
    rightWall.name = 'wall';
    rightWall.position.set(3.8, 4.5, 0);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    roomWallsGroup.add(rightWall);

    // Exterior horizon plane behind archway
    const skyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 9),
      new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xd97706, emissiveIntensity: 0.14, roughness: 1 })
    );
    skyBackdrop.name = 'sky_backdrop';
    skyBackdrop.position.set(0, 4.0, -9.5);
    roomWallsGroup.add(skyBackdrop);

    // Ceiling Beams (era-adaptive wood, travertine lintel, or hidden in Actualidad soffit)
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0x5c3018,
      map: woodGrainTex,
      roughness: 0.8,
    });
    beamMatRef.current = beamMat;
    beamMeshesRef.current = [];
    [-2.2, 0, 2.2].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.32, 0.38), beamMat);
      beam.position.set(0, 5.1, bz);
      roomWallsGroup.add(beam);
      beamMeshesRef.current.push(beam);
    });

    // Simulated Volumetric Light Shafts through the archway (skipped on low quality or software GL)
    lightShaftMaterialsRef.current = [];
    if (graphicsQuality !== 'baja' && !isSoftwareGl) {
      const shaftConfigs = [
        { pos: [-0.35, 2.45, -1.95] as [number, number, number], rotZ: -0.26, rotY: 0.14, w: 1.55, h: 4.4, op: 0.048 },
        { pos: [0.42, 2.35, -1.75] as [number, number, number], rotZ: -0.22, rotY: -0.18, w: 1.35, h: 4.2, op: 0.036 },
      ];
      shaftConfigs.forEach((cfg) => {
        const shaftMat = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(0xfde68a) },
            uOpacity: { value: cfg.op },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              float edgeX = smoothstep( 0.0, 0.42, vUv.x ) * smoothstep( 1.0, 0.58, vUv.x );
              float fadeY = smoothstep( 0.0, 0.35, vUv.y ) * smoothstep( 1.0, 0.65, vUv.y );
              float alpha = edgeX * fadeY * uOpacity;
              gl_FragColor = vec4( uColor, alpha );
            }
          `,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const shaftMesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), shaftMat);
        shaftMesh.position.set(...cfg.pos);
        shaftMesh.rotation.set(0.28, cfg.rotY, cfg.rotZ);
        scene.add(shaftMesh);
        lightShaftMaterialsRef.current.push(shaftMat);
      });
    }

    // Era Props Group (populated dynamically by applyEraEnvironment)
    const eraPropsGroup = new THREE.Group();
    eraPropsGroupRef.current = eraPropsGroup;
    scene.add(eraPropsGroup);

    // --- WORKBENCH TABLE & TABLETOP ITEMS GROUP ---
    const tableGroup = new THREE.Group();
    tableGroupRef.current = tableGroup;
    scene.add(tableGroup);

    // Procedural fallback workbench shown ONLY in Renacimiento until alchemy_table.glb resolves
    const fallbackTable = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x6b3516,
      map: woodGrainTex,
      roughness: 0.62,
    });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.15), woodMat);
    tabletop.position.set(0, 0.86, 0);
    tabletop.receiveShadow = castShadow;
    fallbackTable.add(tabletop);
    const legGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.84, 12);
    [
      [-1.05, -0.45],
      [1.05, -0.45],
      [-1.05, 0.45],
      [1.05, 0.45],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeom, woodMat);
      leg.position.set(lx, 0.42, lz);
      fallbackTable.add(leg);
    });
    fallbackTable.visible = currentEraRef.current.id === 'renacimiento';
    fallbackTableRef.current = fallbackTable;
    tableGroup.add(fallbackTable);

    // All tabletop objects live in tableTopItemsGroupRef so their Y aligns cleanly with the active era workbench
    const tableTopItemsGroup = new THREE.Group();
    tableTopItemsGroup.position.set(0, 0.91, 0);
    tableTopItemsGroupRef.current = tableTopItemsGroup;
    scene.add(tableTopItemsGroup);

    // Sub-group rebuilt cleanly per era with authentic era tabletop tools (scrolls, lamps, balances, micropipettes...)
    const tableTopEraProps = new THREE.Group();
    tableTopEraPropsRef.current = tableTopEraProps;
    tableTopItemsGroup.add(tableTopEraProps);

    // Lazy-load Renacimiento workbench GLB ONLY when entering Renacimiento (no mount pollution)
    let alchemyTableLoading = false;
    ensureRenAlchemyTableRef.current = () => {
      if (alchemyTableObjRef.current || alchemyTableLoading) return;
      alchemyTableLoading = true;
      loadModelWithDiagnostics('alchemyTable').then((res) => {
        alchemyTableLoading = false;
        if (!sceneRef.current) return;
        if (res.status !== 'SUCCESS' || !res.scene) {
          alchemyTableReportRef.current = { outcome: 'fallback', errorMessage: res.errorMessage };
          recomputeModelDiagnostics();
          return;
        }
        res.scene.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(res.scene);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);
        const rotY = rawSize.z > rawSize.x ? Math.PI / 2 : 0;

        const placedBox = normalizeAndPlaceModel(res.scene, {
          targetHeight: 0.92,
          position: [0, 0, 0],
          rotationY: rotY,
          castShadow,
          receiveShadow: true,
        });

        renTableTopYRef.current = placedBox.max.y - 0.01;
        alchemyTableObjRef.current = res.scene;
        const isRenNow = currentEraRef.current.id === 'renacimiento';
        res.scene.visible = isRenNow;
        tableGroup.add(res.scene);
        fallbackTable.visible = false;
        if (isRenNow) {
          tableTopItemsGroup.position.y = renTableTopYRef.current;
        }
        alchemyTableReportRef.current = { outcome: 'loaded' };
        recomputeModelDiagnostics();
      });
    };

    // --- ASTROLABE (ERA CHANGER) ---
    const astrolabeGroup = new THREE.Group();
    astrolabeGroupRef.current = astrolabeGroup;
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 0.95,
    });
    const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 16, 32), brassMat);
    const astrolabeInner = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 12, 24), brassMat);
    const astrolabeCore = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), brassMat);
    astrolabeGroup.add(astrolabeRing, astrolabeInner, astrolabeCore);
    astrolabeGroup.position.set(-2.15, 2.05, -3.42);
    scene.add(astrolabeGroup);
    interactiveObjectsRef.current.push({ mesh: astrolabeGroup, type: 'astrolabe' });

    // --- SHELVES & INTERACTIVE APOTHECARY COMPARTMENTS ---
    buildShelvesAndBottles(scene, graphicsQuality, isSoftwareGl, maxAnisotropy);

    // --- MIXING STATION ON TABLETOP (Left Side: era-authentic vessel container + reactive liquid) ---
    const cauldronGroup = new THREE.Group();
    cauldronGroupRef.current = cauldronGroup;
    cauldronGroup.position.set(-0.55, 0, 0.04);

    // Era-specific mixing vessel geometry (alabaster bowl / marble basin / iron cauldron / round flask / lab beaker+stirrer)
    const cauldronVesselGroup = new THREE.Group();
    cauldronVesselGroupRef.current = cauldronVesselGroup;
    cauldronGroup.add(cauldronVesselGroup);

    // Dynamic glowing liquid inside active mixing vessel (selective bloom target)
    const liquidMat = new THREE.MeshStandardMaterial({
      color: liquidCurrentColorRef.current,
      roughness: 0.14,
      metalness: 0.05,
      emissive: liquidCurrentColorRef.current,
      emissiveIntensity: 0.52,
    });
    const liquidMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), liquidMat);
    liquidMesh.scale.set(1.1, 0.45, 1.1);
    liquidMesh.position.y = 0.2;
    liquidMesh.layers.enable(BLOOM_LAYER);
    liquidMeshRef.current = liquidMesh;
    cauldronGroup.add(liquidMesh);

    // Gentle magical bubbles/motes rising out of the active mixing vessel (selective bloom target)
    const cauldronBubbleCount = graphicsQuality === 'baja' ? 8 : 14;
    const cBubblePos = new Float32Array(cauldronBubbleCount * 3);
    const cBubbleSeeds = new Float32Array(cauldronBubbleCount);
    for (let i = 0; i < cauldronBubbleCount; i++) {
      cBubbleSeeds[i] = Math.random();
      cBubblePos[i * 3] = (Math.random() - 0.5) * 0.14;
      cBubblePos[i * 3 + 1] = 0.24 + Math.random() * 0.24;
      cBubblePos[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
    }
    const cBubbleGeom = new THREE.BufferGeometry();
    cBubbleGeom.setAttribute('position', new THREE.BufferAttribute(cBubblePos, 3));
    const cBubbleMat = new THREE.PointsMaterial({
      color: liquidCurrentColorRef.current,
      size: 0.025,
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const cauldronSparkles = new THREE.Points(cBubbleGeom, cBubbleMat);
    cauldronSparkles.layers.enable(BLOOM_LAYER);
    cauldronSparkles.raycast = () => {};
    cauldronGroup.add(cauldronSparkles);
    cauldronSparklesRef.current = cauldronSparkles;

    tableTopItemsGroup.add(cauldronGroup);
    interactiveObjectsRef.current.push({ mesh: cauldronGroup, type: 'caldero' });

    // --- MYTH OBJECTS ON FRONT-RIGHT TABLETOP (Strictly hidden in Historia mode so historical benches stay clean) ---
    const mythAnchorsGroup = new THREE.Group();
    mythAnchorsGroup.visible = activeModeRef.current !== 'historia';
    mythAnchorsGroupRef.current = mythAnchorsGroup;
    tableTopItemsGroup.add(mythAnchorsGroup);

    const mythColors = [
      0xfacc15, 0xf87171, 0xfef08a, 0x38bdf8, 0xe2e8f0,
      0xc084fc, 0xfb923c, 0x4ade80, 0x94a3b8,
    ];
    const mythAnchorsToLoad: { anchor: THREE.Group; fallbackProp: THREE.Mesh; key: ModelKey }[] = [];
    MODERN_MYTHS.forEach((myth, idx) => {
      const isSecondRow = idx >= 5;
      const col = isSecondRow ? idx - 5 : idx;
      const mx = isSecondRow ? 0.075 + col * 0.23 : -0.04 + col * 0.23;
      const mz = isSecondRow ? 0.43 : 0.29;

      const mythAnchor = new THREE.Group();
      mythAnchor.position.set(mx, 0, mz);

      const fallbackProp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.038, 0.1, 12),
        new THREE.MeshStandardMaterial({
          color: mythColors[idx % mythColors.length],
          roughness: 0.35,
        })
      );
      fallbackProp.position.y = 0.05;
      mythAnchor.add(fallbackProp);
      mythAnchorsGroup.add(mythAnchor);
      interactiveObjectsRef.current.push({ mesh: mythAnchor, type: 'myth', data: myth });

      const mKey = MYTH_TO_MODEL[idx % MYTH_TO_MODEL.length];
      mythAnchorsToLoad.push({ anchor: mythAnchor, fallbackProp, key: mKey });
    });

    let mythModelsStarted = false;
    ensureMythModelsRef.current = () => {
      if (mythModelsStarted || activeModeRef.current === 'historia') return;
      mythModelsStarted = true;
      mythAnchorsToLoad.forEach(({ anchor, fallbackProp, key }) => {
        loadModelWithDiagnostics(key).then((res) => {
          if (!sceneRef.current) return;
          if (res.status === 'SUCCESS' && res.scene) {
            normalizeAndPlaceModel(res.scene, {
              targetHeight: 0.14,
              position: [0, 0, 0],
              castShadow,
            });
            anchor.remove(fallbackProp);
            disposeObjectResources(fallbackProp);
            anchor.add(res.scene);
            mythModelReportsRef.current.set(key, { outcome: 'loaded' });
          } else {
            mythModelReportsRef.current.set(key, {
              outcome: res.status === 'FALLBACK_ACTIVATED' ? 'fallback' : 'error',
              errorMessage: res.errorMessage,
            });
          }
          recomputeModelDiagnostics();
        });
      });
    };
    if (activeModeRef.current !== 'historia') {
      ensureMythModelsRef.current();
    }

    // --- HERO DERMATOLOGICAL SKIN SPIRIT & ERA-ADAPTIVE COMPOSITE PEDESTAL ---
    const headPedestalGroup = new THREE.Group();
    headPedestalGroup.position.set(0.48, 0, -0.02);
    headPedestalGroupRef.current = headPedestalGroup;
    tableTopItemsGroup.add(headPedestalGroup);

    const spiritRig = createSkinSpiritRig({
      castShadow,
      maxAnisotropy,
      isSoftwareGl,
      isLowQuality: graphicsQuality === 'baja',
      isMobile,
      sharedGlowTexture: glowSpriteTex,
    });
    spiritRig.rootGroup.position.set(0.48, 0.4, -0.02);
    spiritRig.updateSkinState(skinStateRef.current, evolutionStateRef.current);
    spiritRig.setAnalysisMode(activePerspectiveRef.current === 'analisis');
    skinSpiritRigRef.current = spiritRig;

    tableTopItemsGroup.add(spiritRig.rootGroup);
    interactiveObjectsRef.current.push({ mesh: spiritRig.rootGroup, type: 'head' });

    // Ambient floating dust & delicate luminous motes across the room
    const dustCount = graphicsQuality === 'baja' ? 18 : isMobile || graphicsQuality === 'media' ? 36 : 64;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount * 3);
    const dColors = new Float32Array(dustCount * 3);
    const dustPalette = [
      new THREE.Color(0xfde68a), // Warm amber dust
      new THREE.Color(0xbae6fd), // Ice-blue magic mote
      new THREE.Color(0xddd6fe), // Soft lavender mote
    ];
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 5.6;
      dPos[i * 3 + 1] = 0.45 + Math.random() * 3.8;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 5.4;
      const c = dustPalette[i % 4 === 0 ? 1 : i % 5 === 0 ? 2 : 0];
      dColors[i * 3] = c.r;
      dColors[i * 3 + 1] = c.g;
      dColors[i * 3 + 2] = c.b;
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dGeo.setAttribute('color', new THREE.BufferAttribute(dColors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: graphicsQuality === 'baja' ? 0.028 : 0.038,
      map: glowSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    dustPoints.raycast = () => {};
    scene.add(dustPoints);
    dustPointsRef.current = dustPoints;

    // --- POST-PROCESSING PIPELINE (Selective Bloom on BLOOM_LAYER + ACES OutputPass) ---
    const useBloom = !isSoftwareGl && graphicsQuality !== 'baja';
    let bloomComposer: EffectComposer | null = null;
    let finalComposer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let mixBloomPass: ShaderPass | null = null;
    let mixBloomMaterial: THREE.ShaderMaterial | null = null;
    let outputPass: OutputPass | null = null;

    const darkMeshMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const darkenedMaterials = new Map<THREE.Object3D, THREE.Material | THREE.Material[]>();
    const hiddenForBloomPass: THREE.Object3D[] = [];

    const darkenNonBloomed = (obj: THREE.Object3D) => {
      if (!obj.visible) return;
      if (obj instanceof THREE.Mesh) {
        if (!_bloomLayerMask.test(obj.layers)) {
          const firstMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          const isTransparentOverlay =
            firstMat &&
            (!firstMat.visible ||
              firstMat.depthWrite === false ||
              firstMat.blending === THREE.AdditiveBlending ||
              ('transmission' in firstMat && (firstMat as THREE.MeshPhysicalMaterial).transmission > 0.4) ||
              (firstMat.transparent && firstMat.opacity < 0.7));
          if (isTransparentOverlay) {
            hiddenForBloomPass.push(obj);
            obj.visible = false;
          } else {
            darkenedMaterials.set(obj, obj.material);
            obj.material = darkMeshMaterial;
          }
        }
      } else if (obj instanceof THREE.Points) {
        if (!_bloomLayerMask.test(obj.layers)) {
          hiddenForBloomPass.push(obj);
          obj.visible = false;
        }
      }
    };

    const restoreMaterials = (obj: THREE.Object3D) => {
      const saved = darkenedMaterials.get(obj);
      if (saved && obj instanceof THREE.Mesh) {
        obj.material = saved;
        darkenedMaterials.delete(obj);
      }
    };

    if (useBloom) {
      const bloomScale = isMobile || graphicsQuality === 'media' ? 0.5 : 0.75;
      bloomComposer = new EffectComposer(renderer);
      bloomComposer.renderToScreen = false;
      bloomComposer.addPass(new RenderPass(scene, camera));

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width * bloomScale)), Math.max(1, Math.floor(height * bloomScale))),
        graphicsQuality === 'alta' && !isMobile ? 0.36 : 0.28,
        0.26,
        0.18
      );
      bloomComposer.addPass(bloomPass);

      mixBloomMaterial = new THREE.ShaderMaterial({
        uniforms: {
          baseTexture: { value: null },
          bloomTexture: { value: bloomComposer.readBuffer.texture },
          bloomStrength: { value: graphicsQuality === 'alta' && !isMobile ? 0.92 : 0.78 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
          }
        `,
        fragmentShader: `
          uniform sampler2D baseTexture;
          uniform sampler2D bloomTexture;
          uniform float bloomStrength;
          varying vec2 vUv;
          void main() {
            vec4 baseCol = texture2D( baseTexture, vUv );
            vec4 bloomCol = texture2D( bloomTexture, vUv );
            gl_FragColor = vec4( baseCol.rgb + bloomCol.rgb * bloomStrength, baseCol.a );
          }
        `,
        defines: {},
      });

      finalComposer = new EffectComposer(renderer);
      finalComposer.addPass(new RenderPass(scene, camera));
      mixBloomPass = new ShaderPass(mixBloomMaterial, 'baseTexture');
      mixBloomPass.needsSwap = true;
      finalComposer.addPass(mixBloomPass);

      outputPass = new OutputPass();
      finalComposer.addPass(outputPass);
    }

    applyEraEnvironment(currentEraRef.current);

    // Pre-warm shaders once on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation Loop (paced via afterDraw on software WebGL; pauses on webglcontextlost or document.hidden)
    let animationFrameId = 0;
    let timeoutId = 0;
    let isDisposed = false;
    let isContextLost = false;
    let isFrameScheduled = false;
    let lastTime = performance.now();

    const pauseRenderLoop = () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = 0;
      }
      isFrameScheduled = false;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timeoutId = window.setTimeout(() => {
          timeoutId = 0;
          cb();
        }, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (isDisposed || isContextLost || document.hidden) {
          try {
            gl.deleteSync(sync);
          } catch {
            // ignore sync deletion errors after context loss
          }
          isFrameScheduled = false;
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(() => {
            timeoutId = 0;
            cb();
          }, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    const scheduleNextFrame = () => {
      if (isDisposed || isContextLost || document.hidden || isFrameScheduled) return;
      isFrameScheduled = true;
      if (isSoftwareGl) {
        afterDraw(() => {
          isFrameScheduled = false;
          if (!isDisposed && !isContextLost && !document.hidden) {
            isFrameScheduled = true;
            animationFrameId = requestAnimationFrame(renderLoop);
          }
        });
      } else {
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };

    const resumeRenderLoop = () => {
      if (isDisposed || isContextLost || document.hidden || isFrameScheduled) return;
      lastTime = performance.now();
      isFrameScheduled = true;
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    const renderLoop = () => {
      isFrameScheduled = false;
      if (isDisposed || isContextLost || document.hidden) return;

      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const isReduced = reducedMotionRef.current;

      if (skinSpiritRigRef.current) {
        skinSpiritRigRef.current.update(t, delta, isReduced);
      }

      if (shelvesRigRef.current) {
        shelvesRigRef.current.update(t, delta, isReduced);
      }

      if (astrolabeGroupRef.current && !isReduced) {
        astrolabeGroupRef.current.rotation.z = t * 0.25;
      }

      const activeEraId = currentEraRef.current.id;
      const isElectricEra = activeEraId === 'siglo20' || activeEraId === 'actualidad';
      if (torchLightRef.current) {
        torchLightRef.current.intensity = isElectricEra
          ? 0.96
          : isReduced
            ? 1.05
            : 1.05 + Math.sin(t * 11.5) * 0.1 + Math.cos(t * 7.2) * 0.06;
      }
      if (candleFlameRef.current) {
        if (isReduced) {
          candleFlameRef.current.scale.set(0.75, 1.45, 0.75);
        } else {
          candleFlameRef.current.scale.set(
            0.75 + Math.sin(t * 13) * 0.06,
            1.45 + Math.cos(t * 17) * 0.14,
            0.75 + Math.sin(t * 13) * 0.06
          );
        }
      }

      if (shelfAccentLightRef.current) {
        const shelfTarget = activePerspectiveRef.current === 'ingredientes' ? 1.05 : 0.58;
        shelfAccentLightRef.current.intensity = isReduced
          ? shelfTarget
          : THREE.MathUtils.damp(shelfAccentLightRef.current.intensity, shelfTarget, 4.0, delta);
      }

      if (dustPointsRef.current) {
        dustPointsRef.current.visible = !isReduced;
        if (!isReduced) {
          dustPointsRef.current.rotation.y = t * 0.016;
          dustPointsRef.current.position.y = Math.sin(t * 0.45) * 0.08;
        }
      }

      const cam = cameraRef.current;
      if (cam) {
        _destCamPos.copy(targetCamPosRef.current);
        _destCamPos.x = THREE.MathUtils.clamp(_destCamPos.x + orbitOffsetRef.current.x, -2.9, 3.1);
        _destCamPos.y = THREE.MathUtils.clamp(_destCamPos.y + orbitOffsetRef.current.y, 0.75, 3.4);
        const minZ = activePerspectiveRef.current === 'ingredientes' ? -0.25 : 0.8;
        _destCamPos.z = THREE.MathUtils.clamp(_destCamPos.z + orbitOffsetRef.current.z, minZ, 4.6);

        if (isReduced) {
          currentCamPosRef.current.copy(_destCamPos);
          currentLookAtRef.current.copy(targetLookAtRef.current);
        } else {
          currentCamPosRef.current.x = THREE.MathUtils.damp(currentCamPosRef.current.x, _destCamPos.x, 5.2, delta);
          currentCamPosRef.current.y = THREE.MathUtils.damp(currentCamPosRef.current.y, _destCamPos.y, 5.2, delta);
          currentCamPosRef.current.z = THREE.MathUtils.damp(currentCamPosRef.current.z, _destCamPos.z, 5.2, delta);
          currentLookAtRef.current.x = THREE.MathUtils.damp(currentLookAtRef.current.x, targetLookAtRef.current.x, 5.2, delta);
          currentLookAtRef.current.y = THREE.MathUtils.damp(currentLookAtRef.current.y, targetLookAtRef.current.y, 5.2, delta);
          currentLookAtRef.current.z = THREE.MathUtils.damp(currentLookAtRef.current.z, targetLookAtRef.current.z, 5.2, delta);
        }
        cam.position.copy(currentCamPosRef.current);
        cam.lookAt(currentLookAtRef.current);
      }

      if (isReduced) {
        liquidCurrentColorRef.current.copy(liquidTargetColorRef.current);
      } else {
        liquidCurrentColorRef.current.lerp(liquidTargetColorRef.current, delta * 3.5);
      }
      const isMixingActive = isMixingDangerRef.current || isMixingSuccessRef.current;
      if (liquidMeshRef.current) {
        const mat = liquidMeshRef.current.material as THREE.MeshStandardMaterial;
        mat.color.copy(liquidCurrentColorRef.current);
        mat.emissive.copy(liquidCurrentColorRef.current);
        mat.emissiveIntensity = isMixingDangerRef.current
          ? isReduced
            ? 1.05
            : 1.05 + Math.sin(t * 24) * 0.25
          : isMixingSuccessRef.current
            ? 0.95
            : activePerspectiveRef.current === 'experimentacion'
              ? 0.72
              : 0.52;
      }

      if (cauldronSparklesRef.current) {
        cauldronSparklesRef.current.visible = !isReduced;
        if (!isReduced) {
          const arr = cauldronSparklesRef.current.geometry.attributes.position.array as Float32Array;
          const speedMult = isMixingActive ? 1.85 : 0.65;
          const baseY = cauldronBubbleBaseYRef.current;
          for (let i = 0; i < cauldronBubbleCount; i++) {
            cBubbleSeeds[i] = (cBubbleSeeds[i] + delta * 0.42 * speedMult) % 1;
            const life = cBubbleSeeds[i];
            const ang = t * 1.1 + i * 1.7;
            const spread = 0.03 + life * 0.075;
            arr[i * 3] = Math.cos(ang) * spread;
            arr[i * 3 + 1] = baseY + life * (isMixingActive ? 0.36 : 0.22);
            arr[i * 3 + 2] = Math.sin(ang) * spread;
          }
          cauldronSparklesRef.current.geometry.attributes.position.needsUpdate = true;
          const cbMat = cauldronSparklesRef.current.material as THREE.PointsMaterial;
          cbMat.color.copy(liquidCurrentColorRef.current);
          cbMat.opacity = isMixingActive ? 0.78 : 0.45;
        }
      }

      if (flaskPointLightRef.current) {
        flaskPointLightRef.current.color.copy(liquidCurrentColorRef.current);
        const flaskTargetIntensity = isMixingActive
          ? 1.35
          : activePerspectiveRef.current === 'experimentacion'
            ? 0.95
            : 0.68;
        flaskPointLightRef.current.intensity = isReduced
          ? flaskTargetIntensity
          : THREE.MathUtils.damp(
              flaskPointLightRef.current.intensity,
              flaskTargetIntensity,
              4.5,
              delta
            );
      }

      if (cauldronGroupRef.current) {
        if (isMixingDangerRef.current && !isReduced) {
          const shakeX = Math.sin(t * 50) * 0.022;
          cauldronGroupRef.current.position.set(-0.55 + shakeX, 0, 0.04);
        } else {
          cauldronGroupRef.current.position.set(-0.55, 0, 0.04);
        }
      }

      if (bloomComposer && finalComposer && useBloom) {
        const prevFog = scene.fog;
        scene.fog = null;
        renderer.getClearColor(_prevClearColor);
        const prevClearAlpha = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0);

        scene.traverse(darkenNonBloomed);
        bloomComposer.render();
        for (let i = 0; i < hiddenForBloomPass.length; i++) {
          hiddenForBloomPass[i].visible = true;
        }
        hiddenForBloomPass.length = 0;
        scene.traverse(restoreMaterials);

        scene.fog = prevFog;
        renderer.setClearColor(_prevClearColor, prevClearAlpha);
        finalComposer.render();
      } else if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      // Project selected shelf bottle position and clamp within HUD safe-zone
      const selPayload = selectedShelfItemRef.current;
      const labelEl = floatingLabelRef.current;
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const isNarrow = cw < 640;
      const safeLeft = 10;
      const safeRightBase = Math.max(180, cw - (isNarrow ? 64 : 76));
      const safeTop = isNarrow ? 116 : 104;
      const bottomReserved =
        activePerspectiveRef.current === 'ingredientes'
          ? isNarrow
            ? 132
            : 114
          : isNarrow
            ? 186
            : 166;
      const safeBottom = Math.max(safeTop + 80, ch - bottomReserved);

      let spiritExclusionBox: { x: number; y: number; w: number; h: number } | null = null;
      if (cam && skinSpiritRigRef.current) {
        skinSpiritRigRef.current.rootGroup.getWorldPosition(_spiritProjPos);
        _spiritProjPos.project(cam);
        if (_spiritProjPos.z < 1 && _spiritProjPos.z > -1) {
          const spiritSx = (_spiritProjPos.x * 0.5 + 0.5) * cw;
          const spiritSy = (-_spiritProjPos.y * 0.5 + 0.5) * ch;
          if (spiritSx > 60 && spiritSx < cw - 20 && spiritSy > 40 && spiritSy < ch - 40) {
            const halfW = isNarrow ? 68 : 90;
            const halfH = isNarrow ? 88 : 112;
            spiritExclusionBox = {
              x: spiritSx - halfW,
              y: spiritSy - halfH,
              w: halfW * 2,
              h: halfH * 2,
            };
          }
        }
      }

      let selectedCardBox: { x: number; y: number; w: number; h: number } | null = null;
      if (selPayload && labelEl && cam && shelvesRigRef.current) {
        const anchor = shelvesRigRef.current.getAnchorBySlotId(selPayload.slotId);
        if (anchor) {
          anchor.visualGroup.getWorldPosition(_labelProjPos);
          _labelProjPos.y += 0.16;
          _labelProjPos.project(cam);
          if (_labelProjPos.z < 1) {
            const cardW = labelEl.offsetWidth || Math.min(264, cw - 84);
            const cardH = labelEl.offsetHeight || 178;
            const projX = (_labelProjPos.x * 0.5 + 0.5) * cw;
            const projY = (-_labelProjPos.y * 0.5 + 0.5) * ch;

            const safeRightCard = Math.max(safeLeft + cardW, cw - (isNarrow ? 66 : 74));
            let leftPx = THREE.MathUtils.clamp(projX - cardW * 0.5, safeLeft, safeRightCard - cardW);
            let topPx = projY - cardH - 18;
            if (topPx < safeTop) {
              topPx = projY + 28;
            }
            topPx = THREE.MathUtils.clamp(topPx, safeTop, Math.max(safeTop, safeBottom - cardH));

            if (
              spiritExclusionBox &&
              topPx + cardH > spiritExclusionBox.y &&
              topPx < spiritExclusionBox.y + spiritExclusionBox.h &&
              leftPx + cardW > spiritExclusionBox.x
            ) {
              leftPx = Math.max(safeLeft, spiritExclusionBox.x - cardW - 8);
            }

            labelEl.style.transform = `translate3d(${Math.round(leftPx)}px, ${Math.round(topPx)}px, 0)`;
            labelEl.style.opacity = '1';
            selectedCardBox = { x: leftPx - 6, y: topPx - 6, w: cardW + 12, h: cardH + 12 };
          } else {
            labelEl.style.opacity = '0';
          }
        }
      }

      scheduleNextFrame();
    };

    resumeRenderLoop();

    const canvasEl = renderer.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      pauseRenderLoop();
    };
    const handleContextRestored = () => {
      if (isDisposed) return;
      isContextLost = false;
      setSceneRebuildKey((prev) => prev + 1);
    };
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseRenderLoop();
      } else {
        resumeRenderLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      const mobileNow =
        w < 768 ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
      const pixelRatio =
        graphicsQuality === 'baja' || isSoftwareGl
          ? 1
          : mobileNow
            ? Math.min(window.devicePixelRatio, 1.5)
            : Math.min(window.devicePixelRatio, 2);

      const framing = computeResponsiveCameraFraming(activePerspectiveRef.current, w, h);
      targetCamPosRef.current.set(...framing.pos);
      targetLookAtRef.current.set(...framing.look);
      cameraRef.current.fov = framing.fov;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();

      rendererRef.current.setPixelRatio(pixelRatio);
      rendererRef.current.setSize(w, h);
      if (bloomComposer) {
        bloomComposer.setPixelRatio(pixelRatio);
        bloomComposer.setSize(w, h);
      }
      if (finalComposer) {
        finalComposer.setPixelRatio(pixelRatio);
        finalComposer.setSize(w, h);
      }
      if (bloomPass) {
        const scale = mobileNow || graphicsQuality === 'media' ? 0.5 : 0.75;
        bloomPass.resolution.set(Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale)));
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    if (resizeObserver) {
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      isDisposed = true;
      pauseRenderLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      skinSpiritRigRef.current?.dispose();
      skinSpiritRigRef.current = null;
      shelvesRigRef.current?.dispose();
      shelvesRigRef.current = null;
      glowSpriteTex.dispose();
      woodGrainTex.dispose();
      stoneSurfaceTex.dispose();
      sharedTexturesRef.current = {};
      lightShaftMaterialsRef.current.forEach((m) => m.dispose());
      lightShaftMaterialsRef.current = [];
      wallMatsRef.current = [];
      beamMeshesRef.current = [];
      beamMatRef.current = null;
      floorMatRef.current = null;
      alchemyTableObjRef.current = null;
      fallbackTableRef.current = null;
      mythAnchorsGroupRef.current = null;
      cauldronGroupRef.current = null;
      cauldronVesselGroupRef.current = null;
      liquidMeshRef.current = null;
      flaskPointLightRef.current = null;
      torchLightRef.current = null;
      sunLightRef.current = null;
      hemiLightRef.current = null;
      shelfAccentLightRef.current = null;
      dustPointsRef.current = null;
      cauldronSparklesRef.current = null;
      candleFlameRef.current = null;
      headPedestalGroupRef.current = null;
      tableTopItemsGroupRef.current = null;
      tableTopEraPropsRef.current = null;
      eraPropsGroupRef.current = null;
      roomWallsGroupRef.current = null;
      tableGroupRef.current = null;
      shelvesGroupRef.current = null;
      astrolabeGroupRef.current = null;
      interactiveObjectsRef.current = [];
      darkMeshMaterial.dispose();
      darkenedMaterials.clear();
      hiddenForBloomPass.length = 0;
      if (bloomPass) bloomPass.dispose();
      if (mixBloomPass) mixBloomPass.dispose();
      if (mixBloomMaterial) mixBloomMaterial.dispose();
      if (outputPass) outputPass.dispose();
      if (bloomComposer) bloomComposer.dispose();
      if (finalComposer) finalComposer.dispose();
      disposeObjectResources(scene);
      if (rendererRef.current) rendererRef.current.dispose();
      rendererRef.current = null;
      cameraRef.current = null;
      sceneRef.current = null;
    };
  }, [applyEraEnvironment, buildShelvesAndBottles, graphicsQuality, recomputeModelDiagnostics, sceneRebuildKey]);

  // Reactive Skin State & Evolution Updates (NO scene rebuild)
  useEffect(() => {
    skinSpiritRigRef.current?.updateSkinState(skinState, evolutionState);
  }, [skinState, evolutionState]);

  // Reactive Spirit Mood Expressions
  useEffect(() => {
    if (isMixingDanger) {
      skinSpiritRigRef.current?.setMood('worried', 2.8);
    } else if (isMixingSuccess) {
      skinSpiritRigRef.current?.setMood('happy', 2.6);
    }
  }, [isMixingDanger, isMixingSuccess]);

  // Reactive Era Updates (NO full scene rebuild; adapts shelf extracts, storage & materials too)
  useEffect(() => {
    applyEraEnvironment(currentEra);
    shelvesRigRef.current?.setEra(currentEra, activeModeRef.current);
    if (
      selectedShelfItemRef.current &&
      (selectedShelfItemRef.current.kind === 'historical_extract' ||
        selectedShelfItemRef.current.kind === 'shelf_prop')
    ) {
      shelvesRigRef.current?.selectSlot(null);
      setSelectedShelfItem(null);
      setBriefHistoricalCard(null);
      aimSpiritAtAnchor(null);
    }
  }, [currentEra, applyEraEnvironment, aimSpiritAtAnchor]);

  // Strict Mode Separation: Historia shows only historical practices; Alquimia/Mitos preserves modern 7-family shelf & myth props
  useEffect(() => {
    if (mythAnchorsGroupRef.current) {
      mythAnchorsGroupRef.current.visible = activeMode !== 'historia';
    }
    if (activeMode !== 'historia') {
      ensureMythModelsRef.current();
    }
    if (shelvesRigRef.current) {
      shelvesRigRef.current.setMode(activeMode, currentEraRef.current);
      shelvesRigRef.current.selectSlot(null);
    }
    setSelectedShelfItem(null);
    setBriefHistoricalCard(null);
    aimSpiritAtAnchor(null);
    recomputeModelDiagnostics();
  }, [activeMode, aimSpiritAtAnchor, recomputeModelDiagnostics]);

  // Reactive Family Highlight on 3D Shelves
  useEffect(() => {
    shelvesRigRef.current?.setActiveFamily(selectedFamily);
  }, [selectedFamily]);

  // Shared Inventory <-> 3D Shelf Synchronization (single source of truth; NEVER switches perspective)
  useEffect(() => {
    const prevId = prevSyncedIngredientIdRef.current;
    prevSyncedIngredientIdRef.current = selectedIngredientId;

    if (!shelvesRigRef.current || activeModeRef.current === 'historia') return;

    if (selectedIngredientId) {
      const wasDirectShelfTap = lastDirectShelfTapIdRef.current === selectedIngredientId;
      lastDirectShelfTapIdRef.current = null;
      const slotId = `ing_${selectedIngredientId}`;
      const anchor = shelvesRigRef.current.getAnchorBySlotId(slotId);
      if (anchor) {
        shelvesRigRef.current.selectSlot(slotId);
        if (
          activePerspectiveRef.current !== 'experimentacion' &&
          activePerspectiveRef.current !== 'analisis'
        ) {
          setSelectedShelfItem(anchor.payload);
        }
        aimSpiritAtAnchor(slotId);

        if (prevId !== selectedIngredientId && !wasDirectShelfTap) {
          if (activePerspectiveRef.current === 'ingredientes') {
            orbitOffsetRef.current.z = THREE.MathUtils.clamp((anchor.basePos.z + 0.2) * 0.28, -0.4, 0.4);
          } else if (activePerspectiveRef.current === 'panoramica') {
            orbitOffsetRef.current.x = THREE.MathUtils.clamp(-0.24, -1.1, 1.1);
          }
        }
      }
    } else if (prevId !== null) {
      lastDirectShelfTapIdRef.current = null;
      if (!selectedShelfItemRef.current || selectedShelfItemRef.current.kind === 'ingredient') {
        shelvesRigRef.current.selectSlot(null);
        setSelectedShelfItem(null);
        aimSpiritAtAnchor(null);
      }
    }
  }, [selectedIngredientId, aimSpiritAtAnchor]);

  // Historical Treatment <-> 3D Shelf Synchronization in History Mode
  useEffect(() => {
    const prevTrId = prevSyncedTreatmentIdRef.current;
    prevSyncedTreatmentIdRef.current = selectedTreatmentId;

    if (!shelvesRigRef.current || activeModeRef.current !== 'historia') return;

    if (selectedTreatmentId) {
      const wasDirect = lastDirectShelfTapIdRef.current === selectedTreatmentId;
      lastDirectShelfTapIdRef.current = null;
      const centralSlotId = `hist_central_${currentEraRef.current.id}_${selectedTreatmentId}`;
      const upperSlotId = `era_${currentEraRef.current.id}_${selectedTreatmentId}`;
      const anchor =
        shelvesRigRef.current.getAnchorBySlotId(centralSlotId) ??
        shelvesRigRef.current.getAnchorBySlotId(upperSlotId);
      if (anchor) {
        shelvesRigRef.current.selectSlot(anchor.slotId);
        setSelectedShelfItem(anchor.payload);
        aimSpiritAtAnchor(anchor.slotId);
        if (prevTrId !== selectedTreatmentId && !wasDirect && activePerspectiveRef.current === 'ingredientes') {
          orbitOffsetRef.current.z = THREE.MathUtils.clamp((anchor.basePos.z + 0.2) * 0.28, -0.4, 0.4);
        }
      }
    } else if (prevTrId !== null) {
      lastDirectShelfTapIdRef.current = null;
      if (selectedShelfItemRef.current?.kind === 'historical_extract') {
        shelvesRigRef.current.selectSlot(null);
        setSelectedShelfItem(null);
        aimSpiritAtAnchor(null);
      }
    }
  }, [selectedTreatmentId, currentEra, activeMode, aimSpiritAtAnchor]);

  const findHitAtClientPos = (clientX: number, clientY: number) => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return null;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    raycasterRef.current.params.Points.threshold = 0.02;
    raycasterRef.current.setFromCamera(mouse, camera);

    const shelfEntries = shelvesRigRef.current?.interactiveEntries ?? [];
    const shelfMeshes = shelfEntries.map((s) => s.mesh);
    const isShelfPerspective = activePerspectiveRef.current === 'ingredientes';
    const visibleLabEntries = interactiveObjectsRef.current.filter(
      (o) => o.type !== 'myth' || activeModeRef.current !== 'historia'
    );
    const labMeshes = isShelfPerspective ? [] : visibleLabEntries.map((o) => o.mesh);

    const hits = raycasterRef.current.intersectObjects([...shelfMeshes, ...labMeshes], true);
    if (hits.length === 0) return null;

    for (let i = 0; i < hits.length; i++) {
      if (hits[i].object instanceof THREE.Points) continue;
      let cur: THREE.Object3D | null = hits[i].object;
      while (cur) {
        const shelfMatch = shelfEntries.find((s) => s.mesh === cur);
        if (shelfMatch) return { shelfEntry: shelfMatch, labEntry: undefined };
        if (!isShelfPerspective) {
          const labMatch = visibleLabEntries.find((o) => o.mesh === cur);
          if (labMatch) return { labEntry: labMatch, shelfEntry: undefined };
        }
        cur = cur.parent;
      }
    }
    return null;
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    clearLongPressTimer();
    pointerMovedRef.current = false;
    longPressTriggeredRef.current = false;
    isDraggingRef.current = true;
    pointerStartPosRef.current = { x: e.clientX, y: e.clientY };
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const hit = findHitAtClientPos(e.clientX, e.clientY);
    if (hit?.shelfEntry && hit.shelfEntry.payload.kind !== 'family_plaque') {
      const payload = hit.shelfEntry.payload;
      longPressTimerRef.current = window.setTimeout(() => {
        if (pointerMovedRef.current) return;
        longPressTriggeredRef.current = true;
        isDraggingRef.current = false;
        soundFx.playGlassChime();
        shelvesRigRef.current?.selectSlot(payload.slotId);
        setSelectedShelfItem(payload);
        aimSpiritAtAnchor(payload.slotId);
        if (payload.kind === 'ingredient' && payload.ingredient) {
          callbacksRef.current.onFamilyChange?.(payload.ingredient.family);
          callbacksRef.current.onSelectIngredientId?.(payload.ingredient.id);
          callbacksRef.current.onInspectIngredient(payload.ingredient);
        } else {
          callbacksRef.current.onSelectIngredientId?.(null);
          setBriefHistoricalCard(payload);
        }
      }, 420);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      const distFromStart = Math.hypot(
        e.clientX - pointerStartPosRef.current.x,
        e.clientY - pointerStartPosRef.current.y
      );
      if (distFromStart > 7) {
        pointerMovedRef.current = true;
        clearLongPressTimer();
      }
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      orbitOffsetRef.current.x = Math.max(-1.1, Math.min(1.1, orbitOffsetRef.current.x - dx * 0.0032));
      orbitOffsetRef.current.y = Math.max(-0.45, Math.min(0.45, orbitOffsetRef.current.y + dy * 0.0026));
    } else {
      if (activePerspectiveRef.current === 'analisis' && mountRef.current && skinSpiritRigRef.current) {
        const rect = mountRef.current.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        skinSpiritRigRef.current.setLoupePointer(ndcX, ndcY);
      }
      const now = performance.now();
      if (now - lastHoverRaycastRef.current > 65 && mountRef.current) {
        lastHoverRaycastRef.current = now;
        const hit = findHitAtClientPos(e.clientX, e.clientY);
        mountRef.current.style.cursor = hit ? 'pointer' : 'grab';
        if (hit?.shelfEntry && hit.shelfEntry.payload.kind !== 'family_plaque') {
          hoveredSlotIdRef.current = hit.shelfEntry.payload.slotId;
        } else if (hit?.labEntry?.type === 'myth' && hit.labEntry.data?.id) {
          hoveredSlotIdRef.current = `myth_${hit.labEntry.data.id as string}`;
        } else {
          hoveredSlotIdRef.current = null;
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    clearLongPressTimer();

    const distMoved = Math.hypot(
      e.clientX - pointerStartPosRef.current.x,
      e.clientY - pointerStartPosRef.current.y
    );
    if (pointerMovedRef.current || distMoved > 7 || longPressTriggeredRef.current) return;

    const hit = findHitAtClientPos(e.clientX, e.clientY);
    const cb = callbacksRef.current;

    if (hit?.shelfEntry) {
      const payload = hit.shelfEntry.payload;
      if (payload.kind === 'family_plaque' && payload.family) {
        soundFx.playClick();
        cb.onFamilyChange?.(payload.family);
        cb.onSelectIngredientId?.(null);
        shelvesRigRef.current?.selectSlot(null);
        setSelectedShelfItem(null);
        aimSpiritAtAnchor(null);
      } else if (selectedShelfItemRef.current?.slotId === payload.slotId) {
        // Re-tapping the currently selected vessel deselects it and returns it smoothly to the shelf
        soundFx.playClick();
        shelvesRigRef.current?.selectSlot(null);
        setSelectedShelfItem(null);
        aimSpiritAtAnchor(null);
        cb.onSelectIngredientId?.(null);
        cb.onSelectTreatmentId?.(null);
      } else {
        soundFx.playGlassChime();
        shelvesRigRef.current?.selectSlot(payload.slotId);
        setSelectedShelfItem(payload);
        aimSpiritAtAnchor(payload.slotId);
        if (payload.kind === 'ingredient' && payload.ingredient) {
          lastDirectShelfTapIdRef.current = payload.ingredient.id;
          cb.onFamilyChange?.(payload.ingredient.family);
          cb.onSelectIngredientId?.(payload.ingredient.id);
        } else if (payload.kind === 'historical_extract' && payload.treatment) {
          lastDirectShelfTapIdRef.current = payload.treatment.id;
          cb.onSelectTreatmentId?.(payload.treatment.id);
          cb.onSelectIngredientId?.(null);
        } else {
          cb.onSelectIngredientId?.(null);
          cb.onSelectTreatmentId?.(null);
        }
      }
      return;
    }

    if (hit?.labEntry && activePerspectiveRef.current !== 'ingredientes') {
      const entry = hit.labEntry;
      if (entry.type === 'astrolabe') {
        soundFx.playBellChime();
        cb.onRotateEra();
      } else if (entry.type === 'myth') {
        soundFx.playClick();
        cb.onInspectMyth(entry.data);
      } else if (entry.type === 'caldero') {
        soundFx.playLiquidPour();
        if (activePerspectiveRef.current !== 'experimentacion') {
          cb.onPerspectiveChange('experimentacion');
        }
        cb.onTapCauldron?.();
      } else if (entry.type === 'head') {
        soundFx.playClick();
        aimSpiritAtAnchor(null);
        skinSpiritRigRef.current?.setMood('surprised', 1.4);
        cb.onPerspectiveChange('analisis');
      }
      return;
    }

    // Clicked empty background: gracefully return selected bottle back onto its shelf tray
    if (selectedShelfItemRef.current) {
      shelvesRigRef.current?.selectSlot(null);
      setSelectedShelfItem(null);
      aimSpiritAtAnchor(null);
      cb.onSelectIngredientId?.(null);
      cb.onSelectTreatmentId?.(null);
    }
  };

  const handlePointerCancel = () => {
    isDraggingRef.current = false;
    clearLongPressTimer();
  };

  const handleWheel = (e: React.WheelEvent) => {
    orbitOffsetRef.current.z = Math.max(-1.0, Math.min(1.0, orbitOffsetRef.current.z + e.deltaY * 0.0012));
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const stepXY = 0.14;
    const stepZ = 0.18;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      orbitOffsetRef.current.x = Math.max(-1.1, orbitOffsetRef.current.x - stepXY);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      orbitOffsetRef.current.x = Math.min(1.1, orbitOffsetRef.current.x + stepXY);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      orbitOffsetRef.current.y = Math.min(0.45, orbitOffsetRef.current.y + stepXY);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      orbitOffsetRef.current.y = Math.max(-0.45, orbitOffsetRef.current.y - stepXY);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      orbitOffsetRef.current.z = Math.max(-1.0, orbitOffsetRef.current.z - stepZ);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      orbitOffsetRef.current.z = Math.min(1.0, orbitOffsetRef.current.z + stepZ);
    } else if (e.key === '0' || e.key === 'Home') {
      e.preventDefault();
      orbitOffsetRef.current = { x: 0, y: 0, z: 0 };
    }
  };

  const selectedIng = selectedShelfItem?.ingredient;
  const selectedFamMeta = selectedIng ? CHEMICAL_FAMILIES[selectedIng.family] : null;
  const selectedTr = selectedShelfItem?.treatment;

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      <div
        ref={mountRef}
        tabIndex={webglUnavailable ? -1 : 0}
        role="region"
        aria-label="Laboratorio 3D interactivo. Usa las flechas para orbitar, más o menos para acercar o alejar y 0 para centrar."
        className={
          webglUnavailable
            ? 'hidden'
            : 'w-full h-full touch-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#83D9D1]'
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        onWheel={handleWheel}
        onKeyDown={handleCanvasKeyDown}
      />

      {webglUnavailable && (
        <div
          data-testid="webgl-fallback-screen"
          className="w-full h-full bg-[#0B1424] dt-night-surface text-[#F2EADB] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <section className="w-full max-w-lg rounded-2xl dt-apothecary-wood border border-[#D4AC62]/55 shadow-[0_28px_75px_rgba(4,9,20,0.85)] p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <AlquimioAvatar mood="friendly" size="lg" />
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs font-serif uppercase tracking-[0.18em] text-[#EBD08F]">
                  Modo 2D de Respaldo · {currentEra.name}
                </p>
                <h2 className="font-serif font-bold text-lg sm:text-xl text-[#FAF3E3] leading-snug">
                  Tu dispositivo no puede mostrar el laboratorio 3D
                </h2>
                <p className="text-xs sm:text-sm text-[#D1DCEB] leading-relaxed">
                  Tu navegador o GPU no admite gráficos WebGL en este momento, pero puedes seguir aprendiendo y avanzando en los modos 2D del laboratorio.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onOpenGrimoire && (
                <button
                  type="button"
                  data-testid="fallback-open-grimoire"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenGrimoire();
                  }}
                  className="dt-btn-primary py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Grimorio</span>
                </button>
              )}

              {onOpenRoutineBuilder && (
                <button
                  type="button"
                  data-testid="fallback-open-routine-builder"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenRoutineBuilder();
                  }}
                  className="dt-btn-secondary-dark py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <FlaskConical className="w-4 h-4 text-[#83D9D1]" aria-hidden="true" />
                  <span>Constructor AM/PM</span>
                </button>
              )}

              {onOpenTimeline && (
                <button
                  type="button"
                  data-testid="fallback-open-timeline"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenTimeline();
                  }}
                  className="dt-btn-secondary-dark py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Compass className="w-4 h-4 text-[#83D9D1]" aria-hidden="true" />
                  <span>Línea de tiempo</span>
                </button>
              )}

              {onOpenEraQuiz && (
                <button
                  type="button"
                  data-testid="fallback-open-era-quiz"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenEraQuiz();
                  }}
                  className="dt-btn-secondary-dark py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <HelpCircle className="w-4 h-4 text-[#EBD08F]" aria-hidden="true" />
                  <span>Quiz: {currentEra.name}</span>
                </button>
              )}

              {onOpenRoutineQuiz && (
                <button
                  type="button"
                  data-testid="fallback-open-routine-quiz"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenRoutineQuiz();
                  }}
                  className="dt-btn-secondary-dark py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <HelpCircle className="w-4 h-4 text-[#6BBF9B]" aria-hidden="true" />
                  <span>Quiz de Formulación</span>
                </button>
              )}

              {onOpenTrendDetector && (
                <button
                  type="button"
                  data-testid="fallback-open-trend-detector"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenTrendDetector();
                  }}
                  className="dt-btn-secondary-dark py-3 px-4 rounded-xl text-xs sm:text-sm font-serif font-bold flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Smartphone className="w-4 h-4 text-[#83D9D1]" aria-hidden="true" />
                  <span>Detector de Tendencias</span>
                </button>
              )}
            </div>

            {onOpenSettings && (
              <div className="pt-2 border-t border-[#83D9D1]/20 flex items-center justify-between gap-2 text-xs text-[#A9BCD4]">
                <span>Progreso guardado en este dispositivo.</span>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onOpenSettings();
                  }}
                  className="dt-btn-secondary-dark py-1.5 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 min-h-[34px]"
                >
                  <Settings className="w-3.5 h-3.5 text-[#EBD08F]" aria-hidden="true" />
                  <span>Menú</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Compact Contextual Educational Card clamped inside safe viewport zone (only in shelf/panoramic views) */}
      {!webglUnavailable &&
        selectedShelfItem &&
        activePerspective !== 'experimentacion' &&
        activePerspective !== 'analisis' && (
        <div
          ref={floatingLabelRef}
          className="absolute top-0 left-0 z-20 pointer-events-auto w-[276px] max-w-[calc(100vw-88px)] rounded-xl dt-hud-glass border border-[#83D9D1]/50 ring-1 ring-inset ring-[#B9ACDF]/20 px-3 py-2.5 shadow-[0_16px_38px_rgba(4,9,20,0.65)] text-[#F2EADB]"
          style={{ willChange: 'transform' }}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {selectedIng && selectedFamMeta && (
                <>
                  <div className="flex items-center justify-between gap-1.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[#83D9D1] leading-tight min-w-0">
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: selectedFamMeta.colorHex }}
                      />
                      <span className="truncate">
                        {selectedFamMeta.icon} {selectedFamMeta.name}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        selectedIng.level === 'leve'
                          ? 'text-[#6BBF9B]'
                          : selectedIng.level === 'moderada'
                            ? 'text-[#83D9D1]'
                            : 'text-[#B9ACDF]'
                      }`}
                    >
                      {selectedIng.level === 'leve'
                        ? 'Nivel básico'
                        : selectedIng.level === 'moderada'
                          ? 'Nivel moderado'
                          : 'Nivel avanzado'}
                    </span>
                  </div>
                  <p className="text-[13px] font-serif font-bold text-[#F2EADB] leading-snug mt-1 break-words">
                    {selectedIng.name}
                  </p>
                </>
              )}

              {selectedTr && (
                <>
                  <div className="flex items-center justify-between gap-1.5 text-xs">
                    <div className="font-semibold text-[#EBD08F] leading-tight truncate">
                      {selectedShelfItem.eraName} · {selectedShelfItem.eraPeriod}
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        selectedTr.isHarmful ? 'text-[#E39C9A]' : 'text-[#6BBF9B]'
                      }`}
                    >
                      {selectedTr.isHarmful ? 'Riesgo histórico' : 'Uso compatible'}
                    </span>
                  </div>
                  <p className="text-[13px] font-serif font-bold text-[#F2EADB] leading-snug mt-1 break-words">
                    {selectedTr.name}
                  </p>
                </>
              )}

              {selectedShelfItem.kind === 'shelf_prop' && (
                <>
                  <div className="text-xs font-semibold text-[#83D9D1] leading-tight">
                    Utensilio de laboratorio
                  </div>
                  <p className="text-[13px] font-serif font-bold text-[#F2EADB] leading-snug mt-1 break-words">
                    {selectedShelfItem.propTitle}
                  </p>
                  <p className="text-xs text-[#C6D4E3] leading-snug mt-1 break-words">
                    {selectedShelfItem.propDescription}
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                shelvesRigRef.current?.selectSlot(null);
                setSelectedShelfItem(null);
                aimSpiritAtAnchor(null);
                callbacksRef.current.onSelectIngredientId?.(null);
                callbacksRef.current.onSelectTreatmentId?.(null);
              }}
              className="text-[#C8BFE6] hover:text-[#F2EADB] text-xs font-bold leading-none p-1 shrink-0"
              title="Deseleccionar"
              aria-label="Cerrar tarjeta rápida"
            >
              ✕
            </button>
          </div>

          {selectedIng && (
            <div className="mt-2 pt-2 border-t border-[#83D9D1]/25 space-y-1.5 text-xs leading-snug">
              <p className="text-[#E8EEF5] line-clamp-2">
                <strong className="text-[#EBD08F]">Función:</strong> {selectedIng.whatItDoes}
              </p>
              <p className="text-[#BBE9E4] truncate">
                <strong className="text-[#83D9D1]">Piel ideal:</strong> {selectedIng.recommendedSkinTypes.join(' · ')}
              </p>
              <p className="text-[#F0B8B6] line-clamp-2">
                <strong className="text-[#E39C9A]">Precaución ({selectedIng.timing === 'AM_PM' ? 'AM/PM' : selectedIng.timing}):</strong>{' '}
                {selectedIng.incompatibleWith}
                {selectedIng.requiresSunscreenNextDay ? ' · Requiere SPF de día.' : ''}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                {activeMode === 'alquimia' && onAddIngredientToCauldron && (() => {
                  const inCauldron = cauldronIngredientIds.includes(selectedIng.id);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (inCauldron) {
                          onRemoveIngredientFromCauldron?.(selectedIng.id);
                        } else {
                          onAddIngredientToCauldron(selectedIng);
                        }
                      }}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-serif font-bold min-h-[34px] transition-colors ${
                        inCauldron
                          ? 'bg-[#175B49]/90 hover:bg-[#8C3736] text-[#F2EADB] border border-[#6BBF9B]/55'
                          : 'dt-btn-primary'
                      }`}
                    >
                      {inCauldron ? '✓ En el caldero · Quitar' : '+ Incorporar al caldero'}
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    callbacksRef.current.onExplainIngredient?.(selectedIng);
                  }}
                  className="dt-btn-secondary-dark flex-1 py-1.5 px-2.5 rounded-lg text-xs font-serif font-bold min-h-[34px]"
                >
                  Alquimio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    callbacksRef.current.onInspectIngredient(selectedIng);
                  }}
                  className="dt-btn-secondary-dark py-1.5 px-3 rounded-lg text-xs font-semibold min-h-[34px]"
                >
                  Ficha
                </button>
              </div>
            </div>
          )}

          {selectedTr && (
            <div className="mt-2 pt-2 border-t border-[#83D9D1]/25 space-y-1.5 text-xs leading-snug">
              <p className="text-[#E8EEF5] line-clamp-2">
                <strong className="text-[#EBD08F]">Materiales:</strong> {selectedTr.materialsUsed.join(', ')}
              </p>
              <p className="text-[#BBE9E4] line-clamp-3">
                <strong className="text-[#83D9D1]">En la época:</strong> {selectedTr.attributedUse}
              </p>
              {testedTreatmentIds.includes(selectedTr.id) && (
                <div className="mt-1 pt-1.5 border-t border-[#83D9D1]/20 text-[#E5F4F8] leading-snug">
                  <strong className="text-[#83D9D1] font-serif block mb-0.5">
                    El Maestro Alquimio te explica
                  </strong>
                  <p className="line-clamp-4">{selectedTr.maestroNote}</p>
                </div>
              )}
              <div className="flex items-center gap-2 pt-1">
                {callbacksRef.current.onApplyHistoricalTreatment && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playGlassChime();
                      callbacksRef.current.onApplyHistoricalTreatment?.(selectedTr);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-serif font-bold min-h-[34px] transition-colors dt-btn-primary"
                  >
                    {testedTreatmentIds.includes(selectedTr.id) ? 'Simular otra vez' : 'Simular en piel'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setBriefHistoricalCard(selectedShelfItem);
                  }}
                  className="dt-btn-secondary-dark py-1.5 px-3 rounded-lg text-xs font-semibold min-h-[34px]"
                >
                  Ficha
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full Editorial Educational Dossier (Illuminated Codex vs Retro Archive vs Modern Clinical Report) */}
      {briefHistoricalCard && briefHistoricalCard.treatment && (() => {
        const tr = briefHistoricalCard.treatment;
        const eraTheme = getEraVisualTheme(currentEra.id);
        const isModernDossier =
          currentEra.id === 'actualidad' || briefHistoricalCard.eraName === 'Actualidad';
        const isSiglo20 =
          currentEra.id === 'siglo20' || briefHistoricalCard.eraName === 'Siglo XX';
        const usesModernFormulation =
          isModernDossier || tr.id === 's20_cold_cream' || tr.id === 's20_retinoides_inicial';

        let useHeading = 'Uso atribuido en la época';
        if (isSiglo20) {
          useHeading = 'Uso documentado en el período';
        } else if (isModernDossier) {
          if (tr.isHarmful) {
            useHeading = 'Uso atribuido en tendencia viral actual';
          } else if (tr.id === 'act_niacinamida_ha') {
            useHeading = 'Función cosmética actual';
          } else {
            useHeading = 'Uso clínico actual';
          }
        }

        const footerClass = isModernDossier
          ? 'border-[#5E8299]/24 bg-[#EDF3F7]/95'
          : isSiglo20
            ? 'border-[#3E6A75]/24 bg-[#ECECE2]/95'
            : 'border-[#C89B3C]/24 bg-[#EFE6D4]/95';

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#08101E]/68 backdrop-blur-sm animate-backdropIn"
            onClick={() => {
              soundFx.playClick();
              setBriefHistoricalCard(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={historicalDossierTitleId}
          >
            <div
              ref={historicalDossierPanelRef}
              tabIndex={-1}
              className={`relative w-full max-w-2xl max-h-[89vh] max-h-[89dvh] flex flex-col overflow-hidden rounded-2xl border border-[#83D9D1]/30 shadow-[0_30px_80px_rgba(4,9,20,0.78)] animate-fadeIn focus:outline-none ${eraTheme.sheetClass} ${eraTheme.bodyColorClass}`}
              onClick={(e) => e.stopPropagation()}
            >
              <header className="relative z-20 shrink-0 flex items-center justify-between gap-3 px-5 sm:px-7 py-3.5 bg-gradient-to-r from-[#111B2E]/96 via-[#17243A]/96 to-[#1F374C]/96 border-b border-[#83D9D1]/22 text-[#F2EADB]">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {isModernDossier ? (
                    <div className="w-9 h-9 rounded-full bg-[#1C2E49]/85 border border-[#83D9D1]/40 flex items-center justify-center text-[#83D9D1] shrink-0">
                      <Atom className="w-5 h-5" aria-hidden="true" />
                    </div>
                  ) : (
                    <EraMedallion eraId={currentEra.id} size={36} visited active className="shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-mono text-[#83D9D1] truncate">
                      {eraTheme.eraTag} · {isModernDossier ? 'Actualidad' : briefHistoricalCard.eraName} ({briefHistoricalCard.eraPeriod})
                    </p>
                    <h4
                      id={historicalDossierTitleId}
                      className="font-serif font-bold text-base sm:text-lg text-[#F7F0DF] leading-snug mt-0.5 truncate"
                    >
                      Expediente · {tr.name}
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setBriefHistoricalCard(null);
                  }}
                  className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full bg-[#192840]/80 hover:bg-[#29475A] border border-[#B9ACDF]/28 hover:border-[#83D9D1]/70 text-[#DCE4EE] hover:text-white flex items-center justify-center text-xs font-bold shrink-0 transition-colors"
                  title="Cerrar ficha"
                  aria-label="Cerrar ficha"
                >
                  ✕
                </button>
              </header>

              <div className="relative z-0 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scroll-pt-6 px-5 sm:px-8 pt-6 pb-7 text-[13px] sm:text-sm leading-relaxed">
                {/* Editorial Title & Illustrated Specimen */}
                <div className={`pb-5 border-b ${eraTheme.headerStripClass} flex items-start justify-between gap-4`}>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono opacity-90">
                      <EraArchiveSeal eraId={currentEra.id} isHarmful={tr.isHarmful} />
                      <span aria-hidden="true" className="opacity-65">·</span>
                      <span className="tabular-nums">{briefHistoricalCard.eraPeriod}</span>
                    </div>

                    <h3 className={`font-serif font-bold text-xl sm:text-2xl leading-tight break-words ${eraTheme.titleColorClass}`}>
                      {tr.name}
                    </h3>

                    <div className="pt-0.5 text-xs font-semibold">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          tr.isHarmful ? 'text-[#8A2626]' : 'text-[#1E543E]'
                        }`}
                      >
                        {tr.isHarmful ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        <span>{tr.isHarmful ? 'Práctica nociva documentada' : 'Uso compatible'}</span>
                      </span>
                    </div>
                  </div>

                  <HistoricalSpecimenIllustration
                    eraId={currentEra.id}
                    liquidColor={tr.liquidColor}
                    isHarmful={tr.isHarmful}
                    size={72}
                    className="shrink-0"
                  />
                </div>

                {/* Flowing Editorial Sections (Negative-space rhythm — minimal lines) */}
                <div className="space-y-6 mt-6">
                  {testedTreatmentIds.includes(tr.id) && Object.keys(tr.deltaState).length > 0 && (
                    <section className="space-y-2.5">
                      <h5 className={eraTheme.labelClass}>
                        Impacto fisiológico observado
                      </h5>
                      <SkinImpactDiagram delta={tr.deltaState} />
                    </section>
                  )}

                  {usesModernFormulation ? (
                    <section className="space-y-2.5">
                      <h5 className={eraTheme.labelClass}>Componentes y formulación</h5>
                      <FormulationArchitectureDiagram
                        materialsUsed={tr.materialsUsed}
                        isHarmful={tr.isHarmful}
                        eraId={currentEra.id}
                      />
                      <p className="opacity-95 leading-relaxed">
                        <strong className="font-semibold">Formulación: </strong>
                        {tr.historicalPreparation}
                      </p>
                    </section>
                  ) : (
                    <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7">
                      <div>
                        <h5 className={`${eraTheme.labelClass} mb-1.5`}>Materiales</h5>
                        <p className="font-medium leading-relaxed">{tr.materialsUsed.join(' · ')}</p>
                      </div>
                      <div>
                        <h5 className={`${eraTheme.labelClass} mb-1.5`}>Preparación</h5>
                        <p className="opacity-95 leading-relaxed">{tr.historicalPreparation}</p>
                      </div>
                    </section>
                  )}

                  <section>
                    <h5 className={`${eraTheme.labelClass} mb-1.5`}>{useHeading}</h5>
                    <blockquote className="pl-1 font-serif italic text-[14px] sm:text-[15px] leading-relaxed opacity-95">
                      <span aria-hidden="true" className="text-[#C89B3C] mr-1.5 font-sans not-italic">✦</span>
                      {tr.attributedUse}
                    </blockquote>
                  </section>

                  {testedTreatmentIds.includes(tr.id) ? (
                    <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7">
                      <div>
                        <h5 className={`${eraTheme.labelClass} mb-1.5`}>
                          El Maestro Alquimio te explica
                        </h5>
                        <p className="text-[#163242] leading-relaxed font-medium">
                          {tr.maestroNote}
                        </p>
                      </div>
                      <div className="sm:border-l sm:border-current/12 sm:pl-6">
                        <h5 className={`${eraTheme.labelClass} mb-1.5`}>Qué nota la piel</h5>
                        {tr.dangerDetail ? (
                          <p className="text-[#782424] font-medium leading-relaxed">{tr.dangerDetail}</p>
                        ) : (
                          <p className="text-[#1E4D39] leading-relaxed">
                            No provoca daños graves si se aplica como se indica; observa siempre cómo responde tu piel.
                          </p>
                        )}
                      </div>
                    </section>
                  ) : (
                    <section className="border-l-2 border-[#83D9D1]/60 pl-3.5 py-1">
                      <h5 className={`${eraTheme.labelClass} mb-1`}>El Maestro Alquimio te explica</h5>
                      <p className="text-xs sm:text-[13px] opacity-85 leading-relaxed">
                        Simula primero esta práctica en la piel para descubrir qué le ocurre realmente y recibir la explicación guiada del Maestro Alquimio.
                      </p>
                    </section>
                  )}

                  <section className="border-l-2 border-[#D4AC62]/50 pl-3.5 py-0.5">
                    <h5 className={`${eraTheme.labelClass} mb-1`}>Marginalia · Precauciones de archivo</h5>
                    <p className="text-xs sm:text-[13px] opacity-85 italic leading-relaxed">
                      {currentEra.mission.educationalNote}
                    </p>
                  </section>
                </div>
              </div>

              <footer
                className={`relative z-20 shrink-0 px-5 sm:px-7 py-3 border-t flex items-center justify-between gap-2.5 ${footerClass}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setBriefHistoricalCard(null);
                  }}
                  className="dt-btn-secondary-parchment py-2 px-4 rounded-full text-xs font-serif font-bold min-h-[42px]"
                >
                  Cerrar
                </button>
                {callbacksRef.current.onApplyHistoricalTreatment && (
                  <button
                    type="button"
                    onClick={() => {
                      setBriefHistoricalCard(null);
                      callbacksRef.current.onApplyHistoricalTreatment?.(tr);
                    }}
                    className={`py-2 px-5 rounded-full text-xs font-serif font-bold min-h-[42px] ${
                      tr.isHarmful ? 'dt-btn-danger-soft' : 'dt-btn-primary'
                    }`}
                  >
                    Simular efecto educativo
                  </button>
                )}
              </footer>
            </div>
          </div>
        );
      })()}

      {/* Scenario-accurate GLB diagnostic badge (desktop lg+ only so tablet/mobile bottom HUD stays clear) */}
      {!webglUnavailable && SHOW_MODEL_DIAGNOSTICS && (
      <div className="hidden lg:flex flex-col items-end gap-1 absolute bottom-2 right-2 z-20 pointer-events-auto">
        {showDiagDetails && (
          <div className="w-72 rounded-xl dt-hud-glass border border-[#83D9D1]/40 p-3 text-xs text-[#E8EEF5] shadow-2xl space-y-1">
            <div className="flex items-center justify-between font-serif font-bold text-[#83D9D1] border-b border-[#83D9D1]/25 pb-1">
              <span>Diagnóstico GLB · {currentEra.name}</span>
              <button
                type="button"
                onClick={() => setShowDiagDetails(false)}
                aria-label="Cerrar diagnóstico de modelos 3D"
                className="text-[#C8D4E3] hover:text-white px-1"
              >
                ✕
              </button>
            </div>
            <p className="font-mono tabular-nums">
              <strong>Catálogo:</strong> {modelDiag.catalogTotal} modelos GLB
            </p>
            <p className="font-mono tabular-nums">
              <strong>Escena ({activeMode}):</strong> {modelDiag.loadedCount}
            </p>
            <p className="font-mono tabular-nums">
              <strong>Fallback:</strong> {modelDiag.fallbackCount}
              {modelDiag.fallbackKeys.length > 0 ? ` (${modelDiag.fallbackKeys.join(', ')})` : ''}
            </p>
            <p className={`font-mono tabular-nums ${modelDiag.errorCount > 0 ? 'text-[#E39C9A]' : 'text-[#6BBF9B]'}`}>
              <strong>Errores:</strong> {modelDiag.errorCount}
            </p>
            {modelDiag.errorDetails.length > 0 && (
              <p className="text-xs text-[#E39C9A] break-words">{modelDiag.errorDetails.join(' · ')}</p>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowDiagDetails((prev) => !prev)}
          aria-expanded={showDiagDetails}
          className="px-2.5 py-1 rounded-lg dt-hud-glass border border-[#83D9D1]/35 hover:border-[#D4AC62]/65 text-xs text-[#D2DCE8] font-mono tabular-nums transition-colors"
          title="Ver detalle de catálogo, carga en escena, fallbacks y errores"
        >
          Catálogo: {modelDiag.catalogTotal} · Escena: {modelDiag.loadedCount} · Fallback: {modelDiag.fallbackCount} · Errores: {modelDiag.errorCount}
        </button>
      </div>
      )}
    </div>
  );
};
