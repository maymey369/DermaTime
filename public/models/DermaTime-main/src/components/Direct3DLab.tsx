/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  SkinState,
  RoutineIngredient,
  DETAILED_INGREDIENTS,
  HistoricalEra,
  ModernMyth,
  MODERN_MYTHS,
  ChemicalFamilyId,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';
import { loadModelWithDiagnostics } from '../utils/modelLoader';

export type GameMode = 'historia' | 'alquimia' | 'mitos';
export type CameraPerspective = 'panoramica' | 'ingredientes' | 'experimentacion' | 'analisis';
export type GraphicsQuality = 'baja' | 'media' | 'alta';

interface Direct3DLabProps {
  skinState: SkinState;
  currentEra: HistoricalEra;
  activeMode: GameMode;
  activePerspective: CameraPerspective;
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  graphicsQuality: GraphicsQuality;
  selectedFamily: ChemicalFamilyId;
  onSelectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectMyth: (myth: ModernMyth) => void;
  onApplyMythToHead: (myth: ModernMyth) => void;
  onRotateEra: () => void;
  onPerspectiveChange: (p: CameraPerspective) => void;
  className?: string;
}

export const Direct3DLab: React.FC<Direct3DLabProps> = ({
  skinState,
  currentEra,
  activeMode,
  activePerspective,
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  graphicsQuality,
  selectedFamily,
  onSelectIngredient,
  onInspectIngredient,
  onInspectMyth,
  onApplyMythToHead,
  onRotateEra,
  onPerspectiveChange,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());

  // Dynamic Scene Elements
  const roomWallsGroupRef = useRef<THREE.Group | null>(null);
  const eraPropsGroupRef = useRef<THREE.Group | null>(null);
  const tablePropsGroupRef = useRef<THREE.Group | null>(null);
  const shelvesGroupRef = useRef<THREE.Group | null>(null);

  // Mixing Flask & Liquid
  const flaskGroupRef = useRef<THREE.Group | null>(null);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskPointLightRef = useRef<THREE.PointLight | null>(null);

  // Lighting
  const torchLightRef = useRef<THREE.PointLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);

  // Hero Head & Sculpted Bust Anatomy
  const headGroupRef = useRef<THREE.Group | null>(null);
  const eyelidsRef = useRef<THREE.Mesh[]>([]);
  const faceMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const pimpleMeshesRef = useRef<THREE.Mesh[]>([]);
  const skinCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skinTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Interactive Meshes
  const interactiveObjectsRef = useRef<{ mesh: THREE.Object3D; type: string; data?: any }[]>([]);

  // Particles
  const dustPointsRef = useRef<THREE.Points | null>(null);

  // Camera targets for perspectives
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.8, 3.6));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, 0));
  const currentCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.8, 3.6));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, 0));

  // Dragging / Orbiting & Click threshold
  const isDraggingRef = useRef<boolean>(false);
  const pointerStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const orbitOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [externalModelStatus, setExternalModelStatus] = useState<string>('CHECKING');

  // Update target liquid color
  useEffect(() => {
    liquidTargetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  // Adjust camera based on active perspective
  useEffect(() => {
    orbitOffsetRef.current = { x: 0, y: 0 };
    if (activePerspective === 'panoramica') {
      targetCamPosRef.current.set(0, 1.8, 3.6);
      targetLookAtRef.current.set(0, 1.05, 0);
    } else if (activePerspective === 'ingredientes') {
      targetCamPosRef.current.set(-1.6, 1.35, 1.8);
      targetLookAtRef.current.set(-1.5, 1.2, -0.4);
    } else if (activePerspective === 'experimentacion') {
      targetCamPosRef.current.set(-0.35, 1.25, 2.0);
      targetLookAtRef.current.set(-0.35, 1.02, 0.05);
    } else if (activePerspective === 'analisis') {
      targetCamPosRef.current.set(0.45, 1.42, 1.85);
      targetLookAtRef.current.set(0.45, 1.42, 0.05);
    }
  }, [activePerspective]);

  // Draw skin canvas texture
  const updateSkinCanvas = useCallback((state: SkinState) => {
    const canvas = skinCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    const paleFactor = Math.max(0, (100 - state.hydration) * 0.0035);
    const rBase = Math.round(248 - paleFactor * 32);
    const gBase = Math.round(214 - paleFactor * 26);
    const bBase = Math.round(195 - paleFactor * 22);
    ctx.fillStyle = `rgb(${rBase}, ${gBase}, ${bBase})`;
    ctx.fillRect(0, 0, w, h);

    const blushGrad = ctx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.42);
    blushGrad.addColorStop(0, 'rgba(242, 142, 132, 0.28)');
    blushGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blushGrad;
    ctx.fillRect(0, 0, w, h);

    if (state.irritation > 5) {
      const redAlpha = Math.min(0.85, (state.irritation / 100) * 0.9);
      [-0.18, 0.18].forEach((offset) => {
        const cheekGrad = ctx.createRadialGradient(
          w * (0.5 + offset),
          h * 0.58,
          10,
          w * (0.5 + offset),
          h * 0.58,
          w * 0.22
        );
        cheekGrad.addColorStop(0, `rgba(225, 35, 45, ${redAlpha})`);
        cheekGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
        ctx.fillStyle = cheekGrad;
        ctx.fillRect(0, 0, w, h);
      });
    }

    if (state.hyperpigmentation > 5) {
      const spotAlpha = Math.min(0.85, (state.hyperpigmentation / 100) * 0.85);
      const spots = [
        { x: w * 0.35, y: h * 0.52, r: 15 },
        { x: w * 0.65, y: h * 0.51, r: 16 },
        { x: w * 0.5, y: h * 0.35, r: 26 },
      ];
      spots.forEach((s) => {
        const spotGrad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r);
        spotGrad.addColorStop(0, `rgba(120, 65, 38, ${spotAlpha})`);
        spotGrad.addColorStop(1, 'rgba(120, 65, 38, 0)');
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (skinTextureRef.current) {
      skinTextureRef.current.needsUpdate = true;
    }
  }, []);

  // Apply Era Environment
  const applyEraEnvironment = useCallback((era: HistoricalEra) => {
    const scene = sceneRef.current;
    const wallsGroup = roomWallsGroupRef.current;
    const eraProps = eraPropsGroupRef.current;
    if (!scene || !wallsGroup || !eraProps) return;

    while (eraProps.children.length > 0) {
      eraProps.remove(eraProps.children[0]);
    }

    let wallColor = 0xd4a373;
    let floorColor = 0xb45309;
    let fogColor = 0x3a220c;
    let lightColor = 0xf59e0b;

    if (era.id === 'egipto') {
      wallColor = 0xd4a373;
      floorColor = 0xb45309;
      fogColor = 0x3a220c;
      lightColor = 0xf59e0b;

      const clayMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 });
      const amphora = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 16), clayMat);
      amphora.position.set(-2.6, 0.28, -2.4);
      eraProps.add(amphora);

      const steleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.08), steleMat);
      stele.position.set(-2.5, 2.4, -3.45);
      eraProps.add(stele);
    } else if (era.id === 'roma') {
      wallColor = 0xe2d4c0;
      floorColor = 0xa39281;
      fogColor = 0x251d18;
      lightColor = 0xfef08a;
    } else if (era.id === 'renacimiento') {
      wallColor = 0x473c35;
      floorColor = 0x2b2118;
      fogColor = 0x140d08;
      lightColor = 0xf97316;
    } else if (era.id === 'siglo20') {
      wallColor = 0x334155;
      floorColor = 0x1e293b;
      fogColor = 0x0f172a;
      lightColor = 0x38bdf8;
    } else {
      wallColor = 0xf8fafc;
      floorColor = 0xe2e8f0;
      fogColor = 0x0f172a;
      lightColor = 0xe0f2fe;
    }

    wallsGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        if (child.name === 'floor') {
          child.material.color.set(floorColor);
        } else {
          child.material.color.set(wallColor);
        }
      }
    });

    if (sunLightRef.current) {
      sunLightRef.current.color.set(lightColor);
    }

    scene.fog = new THREE.FogExp2(fogColor, 0.045);
  }, []);

  useEffect(() => {
    applyEraEnvironment(currentEra);
  }, [currentEra, applyEraEnvironment]);

  // Build 3D Shelves with Chemical Family Bottles
  const buildShelvesAndBottles = useCallback((scene: THREE.Scene, quality: GraphicsQuality) => {
    const shelvesGroup = new THREE.Group();
    shelvesGroupRef.current = shelvesGroup;
    scene.add(shelvesGroup);

    const woodShelfMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
    const glassBottleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.95,
      roughness: 0.06,
      ior: 1.5,
      transparent: true,
      clearcoat: 1.0,
    });

    [-0.9, 0.0, 0.9].forEach((zOffset, shelfIdx) => {
      const shelfY = 1.0 + shelfIdx * 0.55;
      const shelfMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 1.8), woodShelfMat);
      shelfMesh.position.set(-2.6, shelfY, zOffset);
      shelfMesh.receiveShadow = quality === 'alta';
      shelvesGroup.add(shelfMesh);

      const familySubset = DETAILED_INGREDIENTS.slice(shelfIdx * 4, shelfIdx * 4 + 4);
      familySubset.forEach((ing, bIdx) => {
        const bx = -2.65;
        const by = shelfY + 0.16;
        const bz = zOffset - 0.55 + bIdx * 0.35;

        const bottleGroup = new THREE.Group();
        bottleGroup.position.set(bx, by, bz);

        const bodyGeom = bIdx % 2 === 0 ? new THREE.CylinderGeometry(0.045, 0.05, 0.2, 16) : new THREE.SphereGeometry(0.055, 16, 16);
        const bottleBody = new THREE.Mesh(bodyGeom, glassBottleMat);
        bottleBody.castShadow = quality === 'alta';

        const liqMat = new THREE.MeshStandardMaterial({
          color: ing.liquidColor,
          roughness: 0.2,
          emissive: ing.liquidColor,
          emissiveIntensity: 0.35,
        });
        const liquid = new THREE.Mesh(bodyGeom, liqMat);
        liquid.scale.set(0.85, 0.85, 0.85);

        const cork = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.028, 0.045, 12),
          new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
        );
        cork.position.y = 0.12;

        bottleGroup.add(bottleBody, liquid, cork);
        shelvesGroup.add(bottleGroup);

        interactiveObjectsRef.current.push({
          mesh: bottleBody,
          type: 'ingredient_bottle',
          data: ing,
        });
      });
    });
  }, []);

  // Main Initialization with diagnostic model loading attempt
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.copy(currentCamPosRef.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: graphicsQuality !== 'baja' && !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      graphicsQuality === 'baja' || isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = graphicsQuality === 'alta' && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting
    const torchLight = new THREE.PointLight(0xffaa44, 3.2, 5.5);
    torchLight.position.set(0.25, 1.6, 0.2);
    torchLight.castShadow = graphicsQuality === 'alta' && !isSoftwareGl;
    scene.add(torchLight);
    torchLightRef.current = torchLight;

    const flaskPointLight = new THREE.PointLight(0x0ea5e9, 2.5, 3.2);
    flaskPointLight.position.set(-0.35, 1.15, 0.1);
    scene.add(flaskPointLight);
    flaskPointLightRef.current = flaskPointLight;

    const sunLight = new THREE.DirectionalLight(0xf59e0b, 2.2);
    sunLight.position.set(-5, 5, -2);
    sunLight.castShadow = graphicsQuality === 'alta' && !isSoftwareGl;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const hemiLight = new THREE.HemisphereLight(0xfde047, 0x3a220c, 0.95);
    scene.add(hemiLight);

    // Architecture
    const roomWallsGroup = new THREE.Group();
    roomWallsGroupRef.current = roomWallsGroup;
    scene.add(roomWallsGroup);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
    );
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomWallsGroup.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 9),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.9 })
    );
    backWall.position.set(0, 4.5, -3.8);
    roomWallsGroup.add(backWall);

    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 9),
      new THREE.MeshStandardMaterial({ color: 0xc27803, roughness: 0.9 })
    );
    leftWall.position.set(-3.8, 4.5, 0);
    leftWall.rotation.y = Math.PI / 2;
    roomWallsGroup.add(leftWall);

    const archMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const pillar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8, 16), archMat);
    pillar1.position.set(-3.6, 4, -2.2);
    roomWallsGroup.add(pillar1);

    const pillar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8, 16), archMat);
    pillar2.position.set(-3.6, 4, 2.2);
    roomWallsGroup.add(pillar2);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x291206, roughness: 0.85 });
    [-2, 0, 2].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.35, 0.4), beamMat);
      beam.position.set(0, 8.2, bz);
      roomWallsGroup.add(beam);
    });

    const eraPropsGroup = new THREE.Group();
    eraPropsGroupRef.current = eraPropsGroup;
    scene.add(eraPropsGroup);

    // Workbench Table
    const tableGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.6), woodMat);
    tabletop.position.set(0, 0.85, 0);
    tabletop.receiveShadow = graphicsQuality === 'alta';
    tableGroup.add(tabletop);

    const handleMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 });
    const drawerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.03), handleMat);
    drawerHandle.position.set(0, 0.8, 0.82);
    tableGroup.add(drawerHandle);

    const legGeom = new THREE.CylinderGeometry(0.08, 0.08, 0.85, 12);
    [
      [-1.7, -0.65],
      [1.7, -0.65],
      [-1.7, 0.65],
      [1.7, 0.65],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeom, woodMat);
      leg.position.set(lx, 0.425, lz);
      tableGroup.add(leg);
    });
    scene.add(tableGroup);

    // Astrolabe
    const astrolabeGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 16, 32), brassMat);
    const astrolabeCore = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), brassMat);
    astrolabeGroup.add(astrolabeRing, astrolabeCore);
    astrolabeGroup.position.set(-1.7, 2.2, -3.74);
    scene.add(astrolabeGroup);
    interactiveObjectsRef.current.push({ mesh: astrolabeGroup, type: 'astrolabe' });

    buildShelvesAndBottles(scene, graphicsQuality);

    tablePropsGroupRef.current = new THREE.Group();
    scene.add(tablePropsGroupRef.current);

    MODERN_MYTHS.forEach((myth, idx) => {
      const angle = (idx / MODERN_MYTHS.length) * Math.PI * 0.7 - Math.PI * 0.35;
      const mx = Math.sin(angle) * 1.2;
      const mz = 0.35 + Math.cos(angle) * 0.38;

      const mMat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xfacc15 : idx === 1 ? 0xf87171 : idx === 2 ? 0xfef08a : idx === 3 ? 0x38bdf8 : 0xc084fc,
        roughness: 0.35,
      });
      const mMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.13, 16), mMat);
      mMesh.position.set(mx, 0.95, mz);
      mMesh.castShadow = graphicsQuality === 'alta';

      tablePropsGroupRef.current?.add(mMesh);
      interactiveObjectsRef.current.push({ mesh: mMesh, type: 'myth', data: myth });
    });

    // Flask
    const flaskGroup = new THREE.Group();
    flaskGroupRef.current = flaskGroup;
    flaskGroup.position.set(-0.35, 0.92, 0.05);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.95,
      roughness: 0.06,
      ior: 1.5,
      transparent: true,
      clearcoat: 1.0,
    });
    const flaskBody = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 32), glassMat);
    flaskBody.position.y = 0.19;
    const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.19, 24), glassMat);
    flaskNeck.position.y = 0.41;
    flaskGroup.add(flaskBody, flaskNeck);

    const liquidMat = new THREE.MeshStandardMaterial({
      color: liquidCurrentColorRef.current,
      roughness: 0.2,
      emissive: liquidCurrentColorRef.current,
      emissiveIntensity: 0.5,
    });
    const liquidMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 28), liquidMat);
    liquidMesh.position.y = 0.14;
    liquidMeshRef.current = liquidMesh;
    flaskGroup.add(liquidMesh);
    scene.add(flaskGroup);
    interactiveObjectsRef.current.push({ mesh: flaskBody, type: 'caldero' });

    const headPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.35, 0.38, 24),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 })
    );
    headPedestal.position.set(0.45, 1.04, 0.05);
    scene.add(headPedestal);

    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;
    headGroup.position.set(0.45, 1.45, 0.05);

    const skinCanvas = document.createElement('canvas');
    skinCanvas.width = 1024;
    skinCanvas.height = 1024;
    skinCanvasRef.current = skinCanvas;

    const skinTexture = new THREE.CanvasTexture(skinCanvas);
    skinTexture.colorSpace = THREE.SRGBColorSpace;
    skinTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    skinTextureRef.current = skinTexture;

    const faceMaterial = new THREE.MeshPhysicalMaterial({
      map: skinTexture,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    });
    faceMaterialRef.current = faceMaterial;

    // Attempt diagnostic load of external human_bust.glb with fallback to procedural stylized bust
    loadModelWithDiagnostics('humanBust').then((result) => {
      setExternalModelStatus(result.status);
      if (result.status === 'SUCCESS' && result.scene) {
        console.info('[Direct3DLab] External human_bust.glb successfully mounted. Applying skinTexture to targeted face materials.');
        // Traverse and apply skinTexture specifically to materials matching 'face' or 'skin'
        result.scene.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material) {
            const matName = (child.material.name || '').toLowerCase();
            if (matName.includes('face') || matName.includes('skin') || matName.includes('head')) {
              child.material.map = skinTexture;
              child.material.needsUpdate = true;
            }
          }
        });
        result.scene.scale.set(0.38, 0.38, 0.38);
        result.scene.position.set(0, -0.2, 0);
        headGroup.add(result.scene);
        interactiveObjectsRef.current.push({ mesh: result.scene, type: 'head' });
      } else {
        console.info('[Direct3DLab] FALLBACK_ACTIVATED: Rendering stylized procedural human bust.');
        // Procedural Stylized Human Bust Fallback
        const craniumGeom = new THREE.SphereGeometry(0.36, 32, 32);
        craniumGeom.scale(1.0, 1.18, 1.05);
        const craniumMesh = new THREE.Mesh(craniumGeom, faceMaterial);
        craniumMesh.castShadow = graphicsQuality === 'alta';
        headGroup.add(craniumMesh);

        const jawGeom = new THREE.BoxGeometry(0.33, 0.32, 0.36);
        const jawMesh = new THREE.Mesh(jawGeom, faceMaterial);
        jawMesh.position.set(0, -0.19, 0.12);
        headGroup.add(jawMesh);

        const noseGeom = new THREE.BoxGeometry(0.075, 0.17, 0.13);
        const noseMesh = new THREE.Mesh(noseGeom, faceMaterial);
        noseMesh.position.set(0, -0.01, 0.39);
        headGroup.add(noseMesh);

        const lipMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });
        const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), lipMat);
        upperLip.position.set(0, -0.15, 0.36);
        const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.045), lipMat);
        lowerLip.position.set(0, -0.2, 0.355);
        headGroup.add(upperLip, lowerLip);

        const earGeom = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 16);
        earGeom.rotateZ(Math.PI / 2);
        const leftEar = new THREE.Mesh(earGeom, faceMaterial);
        leftEar.position.set(-0.36, 0.02, 0);
        const rightEar = new THREE.Mesh(earGeom, faceMaterial);
        rightEar.position.set(0.36, 0.02, 0);
        headGroup.add(leftEar, rightEar);

        interactiveObjectsRef.current.push({ mesh: craniumMesh, type: 'head' });

        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.36, 24), faceMaterial);
        neck.position.y = -0.4;
        headGroup.add(neck);

        const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
        shoulders.position.y = -0.6;
        headGroup.add(shoulders);
      }
    });

    eyelidsRef.current = [];
    [-0.135, 0.135].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      sclera.position.set(ex, 0.08, 0.35);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
      iris.rotateX(Math.PI / 2);
      iris.position.set(ex, 0.08, 0.39);

      const eyelid = new THREE.Mesh(
        new THREE.SphereGeometry(0.057, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xd4a373 })
      );
      eyelid.position.set(ex, 0.08, 0.35);
      eyelid.rotation.x = -Math.PI / 2;
      eyelidsRef.current.push(eyelid);

      headGroup.add(sclera, iris, eyelid);
    });

    pimpleMeshesRef.current = [];
    const pimpleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    [
      [-0.1, -0.05, 0.37],
      [0.12, -0.07, 0.36],
    ].forEach(([px, py, pz]) => {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), pimpleMat);
      pMesh.position.set(px, py, pz);
      pMesh.scale.set(0.001, 0.001, 0.001);
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    scene.add(headGroup);

    // Dust particles
    const dustCount = 50;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 5.5;
      dPos[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 5.5;
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.045,
      transparent: true,
      opacity: 0.7,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    scene.add(dustPoints);
    dustPointsRef.current = dustPoints;

    updateSkinCanvas(skinState);
    applyEraEnvironment(currentEra);

    // Animation Loop
    let animationFrameId = 0;
    let lastTime = performance.now();
    let blinkTimer = 0;

    const renderLoop = () => {
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (headGroupRef.current) {
        headGroupRef.current.position.y = 1.45 + Math.sin(t * 1.6) * 0.012;
      }

      blinkTimer += delta;
      if (blinkTimer > 4.2) {
        const bp = (blinkTimer - 4.2) / 0.18;
        if (bp < 1.0) {
          const lc = Math.sin(bp * Math.PI);
          eyelidsRef.current.forEach((l) => (l.scale.y = 1.0 + lc * 0.85));
        } else {
          eyelidsRef.current.forEach((l) => (l.scale.y = 1.0));
          blinkTimer = 0;
        }
      }

      if (torchLightRef.current) {
        torchLightRef.current.intensity = 3.2 + Math.sin(t * 14) * 0.45;
      }

      const cam = cameraRef.current;
      if (cam) {
        const destPos = targetCamPosRef.current.clone();
        destPos.x += orbitOffsetRef.current.x;
        destPos.y += orbitOffsetRef.current.y;

        currentCamPosRef.current.x = THREE.MathUtils.damp(currentCamPosRef.current.x, destPos.x, 5.0, delta);
        currentCamPosRef.current.y = THREE.MathUtils.damp(currentCamPosRef.current.y, destPos.y, 5.0, delta);
        currentCamPosRef.current.z = THREE.MathUtils.damp(currentCamPosRef.current.z, destPos.z, 5.0, delta);
        cam.position.copy(currentCamPosRef.current);

        currentLookAtRef.current.x = THREE.MathUtils.damp(currentLookAtRef.current.x, targetLookAtRef.current.x, 5.0, delta);
        currentLookAtRef.current.y = THREE.MathUtils.damp(currentLookAtRef.current.y, targetLookAtRef.current.y, 5.0, delta);
        currentLookAtRef.current.z = THREE.MathUtils.damp(currentLookAtRef.current.z, targetLookAtRef.current.z, 5.0, delta);
        cam.lookAt(currentLookAtRef.current);
      }

      liquidCurrentColorRef.current.lerp(liquidTargetColorRef.current, delta * 3.5);
      if (liquidMeshRef.current) {
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).color.copy(liquidCurrentColorRef.current);
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).emissive.copy(liquidCurrentColorRef.current);
      }

      if (flaskGroupRef.current) {
        if (isMixingDanger) {
          const shakeX = Math.sin(t * 50) * 0.024;
          flaskGroupRef.current.position.set(-0.35 + shakeX, 0.92, 0.05);
        } else {
          flaskGroupRef.current.position.set(-0.35, 0.92, 0.05);
        }
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current) rendererRef.current.dispose();
    };
  }, [applyEraEnvironment, buildShelvesAndBottles, currentEra, graphicsQuality, isMixingDanger, skinState, updateSkinCanvas]);

  useEffect(() => {
    updateSkinCanvas(skinState);
    const blemishScale = Math.max(0, (skinState.blemishes - 15) / 85);
    pimpleMeshesRef.current.forEach((m) => m.scale.setScalar(Math.max(0.001, blemishScale)));
  }, [skinState, updateSkinCanvas]);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    pointerStartPosRef.current = { x: e.clientX, y: e.clientY };
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      orbitOffsetRef.current.x = Math.max(-0.7, Math.min(0.7, orbitOffsetRef.current.x - dx * 0.0028));
      orbitOffsetRef.current.y = Math.max(-0.35, Math.min(0.35, orbitOffsetRef.current.y + dy * 0.0025));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;

    const distMoved = Math.hypot(e.clientX - pointerStartPosRef.current.x, e.clientY - pointerStartPosRef.current.y);
    if (distMoved > 6) return;

    const container = mountRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    raycasterRef.current.setFromCamera(mouse, camera);

    const objs = interactiveObjectsRef.current.map((o) => o.mesh);
    const hits = raycasterRef.current.intersectObjects(objs, true);
    if (hits.length > 0) {
      const hit = hits[0].object;
      const entry = interactiveObjectsRef.current.find(
        (o) => o.mesh === hit || o.mesh.children.includes(hit)
      );
      if (entry) {
        if (entry.type === 'astrolabe') {
          soundFx.playBellChime();
          onRotateEra();
        } else if (entry.type === 'myth') {
          soundFx.playClick();
          onInspectMyth(entry.data);
        } else if (entry.type === 'caldero') {
          soundFx.playLiquidPour();
          onPerspectiveChange('experimentacion');
        } else if (entry.type === 'head') {
          soundFx.playClick();
          onPerspectiveChange('analisis');
        } else if (entry.type === 'ingredient_bottle') {
          soundFx.playGlassChime();
          onInspectIngredient(entry.data);
          onSelectIngredient(entry.data);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    orbitOffsetRef.current.y = Math.max(-0.35, Math.min(0.35, orbitOffsetRef.current.y + e.deltaY * 0.0008));
  };

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
      />
      {/* Diagnostic Badge on screen bottom-right */}
      <div className="absolute bottom-2 right-2 z-20 pointer-events-none px-2 py-1 rounded bg-black/60 text-[10px] text-amber-300 font-mono">
        {externalModelStatus === 'SUCCESS'
          ? 'Modelo facial: GLB externo cargado'
          : externalModelStatus === 'NOT_FOUND'
            ? 'Modelo facial: human_bust.glb pendiente · fallback activo'
            : `Modelo facial: ${externalModelStatus}`}
      </div>
    </div>
  );
};
