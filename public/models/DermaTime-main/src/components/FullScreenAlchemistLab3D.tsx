/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  SkinState,
  RoutineIngredient,
  DETAILED_INGREDIENTS,
  HistoricalEra,
  CHEMICAL_FAMILIES,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';

export type CameraViewZone = 'laboratorio' | 'mesa' | 'estantes' | 'rostro';
export type GraphicsQuality = 'baja' | 'media' | 'alta';

interface FullScreenAlchemistLab3DProps {
  skinState: SkinState;
  currentEra: HistoricalEra;
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  activeViewZone: CameraViewZone;
  graphicsQuality: GraphicsQuality;
  onZoneChange: (zone: CameraViewZone) => void;
  onSelectIngredientFromShelf: (ingredient: RoutineIngredient) => void;
  onPourAnimationEnd?: () => void;
  className?: string;
}

export const FullScreenAlchemistLab3D: React.FC<FullScreenAlchemistLab3DProps> = ({
  skinState,
  currentEra,
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  activeViewZone,
  graphicsQuality,
  onZoneChange,
  onSelectIngredientFromShelf,
  onPourAnimationEnd,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2(-999, -999));

  // Dynamic Scene Elements
  const roomWallsGroupRef = useRef<THREE.Group | null>(null);
  const eraPropsGroupRef = useRef<THREE.Group | null>(null);
  const shelfBottlesRef = useRef<{ mesh: THREE.Mesh; ingredient: RoutineIngredient; basePos: THREE.Vector3 }[]>([]);
  const interactivePropsRef = useRef<{ mesh: THREE.Mesh; type: 'candle' | 'book' | 'bell' | 'flask' | 'head' }[]>([]);

  // Mixing Flask & Liquid
  const flaskGroupRef = useRef<THREE.Group | null>(null);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskPointLightRef = useRef<THREE.PointLight | null>(null);

  // Candles & Lights
  const candleLightRef = useRef<THREE.PointLight | null>(null);
  const windowLightRef = useRef<THREE.DirectionalLight | null>(null);

  // Hero Head & Pedestal
  const headGroupRef = useRef<THREE.Group | null>(null);
  const eyelidsRef = useRef<THREE.Mesh[]>([]);
  const faceMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const pimpleMeshesRef = useRef<THREE.Mesh[]>([]);
  const skinCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skinTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Particles
  const dustPointsRef = useRef<THREE.Points | null>(null);
  const sparkPointsRef = useRef<THREE.Points | null>(null);
  const sparkPositionsRef = useRef<Float32Array | null>(null);
  const sparkVelocitiesRef = useRef<Float32Array | null>(null);
  const sparkAlphasRef = useRef<Float32Array | null>(null);
  const pourPointsRef = useRef<THREE.Points | null>(null);
  const pourPositionsRef = useRef<Float32Array | null>(null);

  // Camera Interpolation Targets
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.45, 3.2));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.1, 0));
  const currentCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.45, 3.2));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.1, 0));

  // User Orbit / Pan offset
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const orbitOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Update target liquid color
  useEffect(() => {
    liquidTargetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  // Adjust camera position based on activeViewZone
  useEffect(() => {
    orbitOffsetRef.current = { x: 0, y: 0 };
    if (activeViewZone === 'laboratorio') {
      targetCamPosRef.current.set(0, 1.5, 3.3);
      targetLookAtRef.current.set(0, 1.15, 0);
    } else if (activeViewZone === 'mesa') {
      targetCamPosRef.current.set(0, 1.18, 1.75);
      targetLookAtRef.current.set(0, 1.05, 0);
    } else if (activeViewZone === 'estantes') {
      targetCamPosRef.current.set(-1.1, 1.6, 2.1);
      targetLookAtRef.current.set(-0.8, 1.45, 0);
    } else if (activeViewZone === 'rostro') {
      targetCamPosRef.current.set(0.65, 1.35, 1.6);
      targetLookAtRef.current.set(0.55, 1.3, 0);
    }
  }, [activeViewZone]);

  // Draw procedural skin texture on canvas (hydration, vascular erythema, hyperpigmentation, flaking)
  const updateSkinCanvas = useCallback((state: SkinState) => {
    const canvas = skinCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // 1. Base skin tone (warm, healthy, adjusted for pallor if dehydrated)
    const paleFactor = Math.max(0, (100 - state.hydration) * 0.0035);
    const rBase = Math.round(248 - paleFactor * 32);
    const gBase = Math.round(214 - paleFactor * 26);
    const bBase = Math.round(195 - paleFactor * 22);
    ctx.fillStyle = `rgb(${rBase}, ${gBase}, ${bBase})`;
    ctx.fillRect(0, 0, w, h);

    // 2. Subcutaneous blush
    const blushGrad = ctx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.42);
    blushGrad.addColorStop(0, 'rgba(242, 142, 132, 0.28)');
    blushGrad.addColorStop(0.7, 'rgba(235, 120, 115, 0.1)');
    blushGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blushGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Erythema / Irritation blotches on cheeks & nose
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
        cheekGrad.addColorStop(0.6, `rgba(220, 60, 65, ${redAlpha * 0.5})`);
        cheekGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
        ctx.fillStyle = cheekGrad;
        ctx.fillRect(0, 0, w, h);
      });

      // Nose bridge flush
      const noseGrad = ctx.createRadialGradient(w * 0.5, h * 0.52, 4, w * 0.5, h * 0.52, w * 0.12);
      noseGrad.addColorStop(0, `rgba(225, 40, 50, ${redAlpha * 0.75})`);
      noseGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
      ctx.fillStyle = noseGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Hyperpigmentation / Melasma
    if (state.hyperpigmentation > 5) {
      const spotAlpha = Math.min(0.85, (state.hyperpigmentation / 100) * 0.85);
      const spots = [
        { x: w * 0.35, y: h * 0.52, r: 15 },
        { x: w * 0.65, y: h * 0.51, r: 16 },
        { x: w * 0.5, y: h * 0.35, r: 26 },
        { x: w * 0.38, y: h * 0.48, r: 10 },
      ];
      spots.forEach((s) => {
        const spotGrad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r);
        spotGrad.addColorStop(0, `rgba(120, 65, 38, ${spotAlpha})`);
        spotGrad.addColorStop(0.7, `rgba(145, 80, 50, ${spotAlpha * 0.4})`);
        spotGrad.addColorStop(1, 'rgba(120, 65, 38, 0)');
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 5. Flaking & dryness micro-stippling
    if (state.hydration < 45 || state.barrierHealth < 40) {
      const drySeverity = (45 - Math.min(45, state.hydration)) / 45;
      ctx.fillStyle = `rgba(255, 255, 255, ${drySeverity * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.72, 38, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (skinTextureRef.current) {
      skinTextureRef.current.needsUpdate = true;
    }
  }, []);

  // Update procedural era environment (walls, lighting, materials, architecture)
  const applyEraEnvironment = useCallback((era: HistoricalEra) => {
    const scene = sceneRef.current;
    const wallsGroup = roomWallsGroupRef.current;
    const eraProps = eraPropsGroupRef.current;
    if (!scene || !wallsGroup || !eraProps) return;

    // Clear old era props
    while (eraProps.children.length > 0) {
      eraProps.remove(eraProps.children[0]);
    }

    // Colors and lighting per era
    let wallColor = 0x5a4632;
    let floorColor = 0x3d2c1d;
    let fogColor = 0x1f140a;
    let fogDensity = 0.08;
    let candleColor = 0xffaa44;
    let windowColor = 0xffeedd;
    let windowIntensity = 2.0;

    if (era.id === 'egipto') {
      // Ancient Egypt: Sandstone blocks, warm golden sunbeam, clay amphoras, torches
      wallColor = 0xd4a373;
      floorColor = 0xbc6c25;
      fogColor = 0x4a2e12;
      fogDensity = 0.06;
      candleColor = 0xff8811;
      windowColor = 0xffcc44;
      windowIntensity = 3.2;

      // Egyptian props: clay amphoras, papyri, stone oil lamp
      const clayMat = new THREE.MeshStandardMaterial({ color: 0xb85d34, roughness: 0.85 });
      const amphoraGeom = new THREE.CylinderGeometry(0.14, 0.24, 0.6, 16);
      const amphora = new THREE.Mesh(amphoraGeom, clayMat);
      amphora.position.set(-1.1, 1.15, -0.2);
      eraProps.add(amphora);

      // Papyri scrolls
      const papMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.9 });
      for (let i = 0; i < 3; i++) {
        const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 12), papMat);
        scr.rotateZ(Math.PI / 2);
        scr.position.set(-0.7, 0.95 + i * 0.05, 0.1 + i * 0.04);
        eraProps.add(scr);
      }
    } else if (era.id === 'roma') {
      // Ancient Rome: Travertine marble, columns, oil lamps
      wallColor = 0xe2d4c0;
      floorColor = 0xa39281;
      fogColor = 0x2d241e;
      fogDensity = 0.05;
      candleColor = 0xffa033;
      windowColor = 0xdbeafe;
      windowIntensity = 2.4;

      // Roman fluted columns
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.4 });
      [-1.8, 1.8].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.8, 20), marbleMat);
        col.position.set(cx, 1.4, -0.6);
        eraProps.add(col);
      });
    } else if (era.id === 'renacimiento') {
      // Renaissance: Stone masonry, brass distillation alembic, candelabras, grimoires
      wallColor = 0x473c35;
      floorColor = 0x2b2118;
      fogColor = 0x140d08;
      fogDensity = 0.07;
      candleColor = 0xff9922;
      windowColor = 0xbfdbfe;
      windowIntensity = 1.6;

      // Brass alembic coil
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
      const alembic = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), brassMat);
      alembic.position.set(-0.65, 1.15, -0.2);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.35, 12), brassMat);
      pipe.position.set(-0.65, 1.35, -0.2);
      eraProps.add(alembic, pipe);
    } else if (era.id === 'siglo20') {
      // 20th Century: Industrial apothecary, dark oak, vintage tungsten bulb
      wallColor = 0x334155;
      floorColor = 0x1e293b;
      fogColor = 0x0f172a;
      fogDensity = 0.06;
      candleColor = 0xfef08a;
      windowColor = 0xe2e8f0;
      windowIntensity = 1.8;
    } else {
      // Modern Day: Clean clinical white, cool cyan light, microscope, digital screen
      wallColor = 0xf8fafc;
      floorColor = 0xe2e8f0;
      fogColor = 0x0f172a;
      fogDensity = 0.04;
      candleColor = 0x38bdf8;
      windowColor = 0xffffff;
      windowIntensity = 2.8;

      // Modern microscope
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
      const micro = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 16), chromeMat);
      micro.position.set(-0.6, 1.15, -0.15);
      eraProps.add(micro);
    }

    // Apply colors to room walls
    wallsGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        if (child.name === 'floor') {
          child.material.color.set(floorColor);
        } else {
          child.material.color.set(wallColor);
        }
      }
    });

    // Update scene fog
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);

    // Update light colors
    if (candleLightRef.current) {
      candleLightRef.current.color.set(candleColor);
    }
    if (windowLightRef.current) {
      windowLightRef.current.color.set(windowColor);
      windowLightRef.current.intensity = windowIntensity;
    }
  }, []);

  // Sync era changes
  useEffect(() => {
    applyEraEnvironment(currentEra);
  }, [currentEra, applyEraEnvironment]);

  // Main Scene Initialization
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 60);
    camera.position.copy(currentCamPosRef.current);
    cameraRef.current = camera;

    // 2. Renderer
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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = graphicsQuality === 'alta' && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Lighting Rig
    const candleLight = new THREE.PointLight(0xff9922, 2.5, 5.0);
    candleLight.position.set(0.3, 1.45, 0.2);
    candleLight.castShadow = graphicsQuality === 'alta' && !isSoftwareGl;
    scene.add(candleLight);
    candleLightRef.current = candleLight;

    const flaskPointLight = new THREE.PointLight(0x0ea5e9, 2.0, 2.8);
    flaskPointLight.position.set(0, 1.1, 0.05);
    scene.add(flaskPointLight);
    flaskPointLightRef.current = flaskPointLight;

    const windowLight = new THREE.DirectionalLight(0xffeedd, 2.0);
    windowLight.position.set(-3.5, 4.0, 2.5);
    windowLight.castShadow = graphicsQuality === 'alta' && !isSoftwareGl;
    scene.add(windowLight);
    windowLightRef.current = windowLight;

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x29180f, 0.85);
    scene.add(hemiLight);

    // 5. Complete 3D Room Enclosure (Walls, Floor, Ceiling, Beams, Window)
    const roomWallsGroup = new THREE.Group();
    roomWallsGroupRef.current = roomWallsGroup;
    scene.add(roomWallsGroup);

    // Floor
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x3d2c1d, roughness: 0.8 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat);
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = graphicsQuality === 'alta';
    roomWallsGroup.add(floor);

    // Back wall
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
    backWall.position.set(0, 2.5, -2.5);
    backWall.receiveShadow = graphicsQuality === 'alta';
    roomWallsGroup.add(backWall);

    // Left wall with window opening
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
    leftWall.position.set(-3.8, 2.5, 0);
    leftWall.rotation.y = Math.PI / 2;
    roomWallsGroup.add(leftWall);

    // Right wall
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
    rightWall.position.set(3.8, 2.5, 0);
    rightWall.rotation.y = -Math.PI / 2;
    roomWallsGroup.add(rightWall);

    // Ceiling & Beams
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x2a190e, roughness: 0.7 });
    for (let bx = -3.0; bx <= 3.0; bx += 1.5) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 7.5), beamMat);
      beam.position.set(bx, 4.2, 0);
      roomWallsGroup.add(beam);
    }

    // 6. Alchemist Heavy Wood Workbench Table
    const tableGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2212,
      roughness: 0.6,
      metalness: 0.05,
    });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.4), woodMat);
    tabletop.position.set(0, 0.9, 0);
    tabletop.receiveShadow = graphicsQuality === 'alta';
    tabletop.castShadow = graphicsQuality === 'alta';
    tableGroup.add(tabletop);

    // Table legs
    const legGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 12);
    [
      [-1.35, -0.55],
      [1.35, -0.55],
      [-1.35, 0.55],
      [1.35, 0.55],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeom, woodMat);
      leg.position.set(lx, 0.45, lz);
      tableGroup.add(leg);
    });
    scene.add(tableGroup);

    // 7. Interactive Apothecary Shelves on Left Side of Table
    shelfBottlesRef.current = [];
    interactivePropsRef.current = [];

    const shelfGroup = new THREE.Group();
    for (let sy = 1.35; sy <= 2.05; sy += 0.35) {
      const shelfPlank = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.3), woodMat);
      shelfPlank.position.set(-0.9, sy, -0.6);
      shelfGroup.add(shelfPlank);
    }

    // Place labeled interactive apothecary bottles corresponding to chemical families
    const sampleIngredients: RoutineIngredient[] = [
      DETAILED_INGREDIENTS.find((i) => i.id === 'acido_salicilico')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'retinol')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'vitamina_c')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'acido_hialuronico')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'ceramidas_complejo')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'filtro_uv_amplio')!,
      DETAILED_INGREDIENTS.find((i) => i.id === 'peroxido_benzoilo')!,
    ].filter(Boolean);

    sampleIngredients.forEach((ing, idx) => {
      const row = idx < 4 ? 0 : 1;
      const col = idx % 4;
      const bMat = new THREE.MeshPhysicalMaterial({
        color: ing.liquidColor,
        transmission: 0.75,
        roughness: 0.15,
        transparent: true,
      });
      const bottleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.22, 16), bMat);
      const bx = -1.35 + col * 0.28;
      const by = 1.48 + row * 0.35;
      const bz = -0.6;
      bottleMesh.position.set(bx, by, bz);
      bottleMesh.castShadow = graphicsQuality === 'alta';

      // Store for raycasting
      shelfBottlesRef.current.push({
        mesh: bottleMesh,
        ingredient: ing,
        basePos: new THREE.Vector3(bx, by, bz),
      });

      shelfGroup.add(bottleMesh);
    });
    scene.add(shelfGroup);

    // 8. Era-Specific Dynamic Props Group
    const eraPropsGroup = new THREE.Group();
    eraPropsGroupRef.current = eraPropsGroup;
    scene.add(eraPropsGroup);

    // 9. Central Mixing Flask (Matraz de Alquimia) on Table
    const flaskGroup = new THREE.Group();
    flaskGroupRef.current = flaskGroup;
    flaskGroup.position.set(0, 0.95, 0.05);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      roughness: 0.08,
      ior: 1.5,
      transparent: true,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const flaskBody = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 32), glassMat);
    flaskBody.position.y = 0.19;
    const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 24), glassMat);
    flaskNeck.position.y = 0.42;
    flaskGroup.add(flaskBody, flaskNeck);

    const liquidMat = new THREE.MeshStandardMaterial({
      color: liquidCurrentColorRef.current,
      roughness: 0.2,
      emissive: liquidCurrentColorRef.current,
      emissiveIntensity: 0.4,
    });
    const liquidMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 28), liquidMat);
    liquidMesh.position.y = 0.13;
    liquidMeshRef.current = liquidMesh;
    flaskGroup.add(liquidMesh);

    scene.add(flaskGroup);
    interactivePropsRef.current.push({ mesh: flaskBody, type: 'flask' });

    // 10. Mortar & Pestle + Candle + Bell on Table
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 16), stoneMat);
    mortar.position.set(-0.45, 1.02, 0.2);
    const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 12), stoneMat);
    pestle.position.set(-0.43, 1.1, 0.22);
    pestle.rotation.z = -0.45;
    scene.add(mortar, pestle);

    // Candle
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 });
    const candelabra = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.25, 12), brassMat);
    candelabra.position.set(0.3, 1.05, 0.2);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    wax.position.set(0.3, 1.25, 0.2);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 8), new THREE.MeshBasicMaterial({ color: 0xff8800 }));
    flame.position.set(0.3, 1.36, 0.2);
    scene.add(candelabra, wax, flame);
    interactivePropsRef.current.push({ mesh: wax, type: 'candle' });

    // Brass Bell
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 16), brassMat);
    bell.position.set(0.48, 1.0, -0.2);
    scene.add(bell);
    interactivePropsRef.current.push({ mesh: bell, type: 'bell' });

    // Stacked Antique Grimoires
    const bookColors = [0x5c2c16, 0x1e3f20, 0x3d1c02];
    bookColors.forEach((col, idx) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.05, 0.32),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      book.position.set(0.7, 0.97 + idx * 0.055, -0.3);
      book.rotation.y = idx * 0.15;
      scene.add(book);
      interactivePropsRef.current.push({ mesh: book, type: 'book' });
    });

    // 11. Prominent Hero Head Character on Pedestal (Right Side of Workbench)
    const headPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.32, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b2b4a, roughness: 0.4 })
    );
    headPedestal.position.set(0.65, 1.05, 0.15);
    scene.add(headPedestal);

    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;
    headGroup.position.set(0.65, 1.45, 0.15);

    // Procedural Skin Canvas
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
      roughness: 0.52,
      clearcoat: 0.28,
      clearcoatRoughness: 0.3,
    });
    faceMaterialRef.current = faceMaterial;

    // Sculpted Head Geometry
    const headGeom = new THREE.SphereGeometry(0.38, 48, 48);
    const pos = headGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      if (y < 0) {
        x *= 1.0 + y * 0.35;
        if (z > 0 && y < -0.2) z += 0.06 * (1 + y);
      }
      if (y > 0.15 && z > 0) z += 0.03 * (y - 0.15);
      pos.setXYZ(i, x, y, z);
    }
    headGeom.computeVertexNormals();

    const headMesh = new THREE.Mesh(headGeom, faceMaterial);
    headMesh.castShadow = graphicsQuality === 'alta';
    headGroup.add(headMesh);
    interactivePropsRef.current.push({ mesh: headMesh, type: 'head' });

    // Sculpted Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 24), faceMaterial);
    neck.position.y = -0.32;
    headGroup.add(neck);

    // Headband
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.04, 16, 40), bandMat);
    band.position.y = 0.18;
    headGroup.add(band);

    // Sculpted Eyes & Animated Eyelids
    eyelidsRef.current = [];
    const eyeGeom = new THREE.SphereGeometry(0.055, 16, 16);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xe5b89a });

    [-0.14, 0.14].forEach((ex) => {
      const sclera = new THREE.Mesh(eyeGeom, eyeMat);
      sclera.position.set(ex, 0.08, 0.34);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), irisMat);
      iris.rotateX(Math.PI / 2);
      iris.position.set(ex, 0.08, 0.38);

      // Upper eyelid for blinking animation
      const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), lidMat);
      eyelid.position.set(ex, 0.08, 0.34);
      eyelid.rotation.x = -Math.PI / 2;
      eyelidsRef.current.push(eyelid);

      headGroup.add(sclera, iris, eyelid);
    });

    // 3D Acne Pimple Meshes
    pimpleMeshesRef.current = [];
    const pimpleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    [
      [-0.12, -0.05, 0.35],
      [0.14, -0.08, 0.34],
      [0.0, -0.22, 0.33],
      [-0.08, 0.18, 0.33],
    ].forEach(([px, py, pz]) => {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), pimpleMat);
      pMesh.position.set(px, py, pz);
      pMesh.scale.set(0.001, 0.001, 0.001);
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    scene.add(headGroup);

    // 12. Floating Ambient Dust Particles in Window Light Rays
    const dustCount = graphicsQuality === 'alta' ? 65 : 25;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 4.0;
      dPos[i * 3 + 1] = 0.5 + Math.random() * 2.8;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffddaa,
      size: 0.025,
      transparent: true,
      opacity: 0.5,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    scene.add(dustPoints);
    dustPointsRef.current = dustPoints;

    // 13. Red/Green Chemical Reaction Sparks System
    const sparkCount = 40;
    const sGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(sparkCount * 3);
    const sVel = new Float32Array(sparkCount * 3);
    const sAlp = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sPos[i * 3 + 1] = -10;
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xef4444,
      size: 0.07,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const sparkPoints = new THREE.Points(sGeo, sparkMat);
    scene.add(sparkPoints);
    sparkPointsRef.current = sparkPoints;
    sparkPositionsRef.current = sPos;
    sparkVelocitiesRef.current = sVel;
    sparkAlphasRef.current = sAlp;

    // Initial skin & era draw
    updateSkinCanvas(skinState);
    applyEraEnvironment(currentEra);

    // 14. Animation Render Loop
    let animationFrameId = 0;
    let lastTime = performance.now();
    let blinkTimer = 0;

    const renderLoop = () => {
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      // Soft natural breathing animation of hero head
      if (headGroupRef.current) {
        headGroupRef.current.position.y = 1.45 + Math.sin(t * 1.6) * 0.012;
        headGroupRef.current.rotation.x = Math.sin(t * 1.6) * 0.008;
      }

      // Natural eyelid blinking animation (blink every 4.2 seconds)
      blinkTimer += delta;
      if (blinkTimer > 4.2) {
        const blinkProgress = (blinkTimer - 4.2) / 0.18;
        if (blinkProgress < 1.0) {
          const lidClose = Math.sin(blinkProgress * Math.PI);
          eyelidsRef.current.forEach((lid) => {
            lid.scale.y = 1.0 + lidClose * 0.85;
          });
        } else {
          eyelidsRef.current.forEach((lid) => {
            lid.scale.y = 1.0;
          });
          blinkTimer = 0;
        }
      }

      // Candlelight subtle organic flicker
      if (candleLightRef.current) {
        candleLightRef.current.intensity = 2.4 + Math.sin(t * 14) * 0.3 + Math.cos(t * 22) * 0.15;
      }

      // Smooth camera interpolation towards target zone position + manual orbit offset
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

      // Smooth Liquid Color Transition
      liquidCurrentColorRef.current.lerp(liquidTargetColorRef.current, delta * 3.5);
      if (liquidMeshRef.current) {
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).color.copy(liquidCurrentColorRef.current);
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).emissive.copy(liquidCurrentColorRef.current);
      }
      if (flaskPointLightRef.current) {
        flaskPointLightRef.current.color.copy(liquidCurrentColorRef.current);
      }

      // Mixing danger: flask shakes rapidly
      if (flaskGroupRef.current) {
        if (isMixingDanger) {
          const shakeX = Math.sin(t * 50) * 0.02;
          const shakeY = Math.cos(t * 45) * 0.01;
          flaskGroupRef.current.position.set(shakeX, 0.95 + shakeY, 0.05);
        } else {
          flaskGroupRef.current.position.set(0, 0.95, 0.05);
        }
      }

      // Animate chemical sparks / sparkles
      const sPosArr = sparkPositionsRef.current;
      const sVelArr = sparkVelocitiesRef.current;
      const sAlpArr = sparkAlphasRef.current;
      if (sPosArr && sVelArr && sAlpArr && sparkPointsRef.current) {
        if (isMixingDanger || isMixingSuccess) {
          sparkPointsRef.current.visible = true;
          (sparkPointsRef.current.material as THREE.PointsMaterial).color.set(
            isMixingDanger ? 0xef4444 : 0x10b981
          );

          for (let i = 0; i < sparkCount; i++) {
            if (sAlpArr[i] <= 0.05 && Math.random() < 0.25) {
              sPosArr[i * 3] = (Math.random() - 0.5) * 0.18;
              sPosArr[i * 3 + 1] = 1.35;
              sPosArr[i * 3 + 2] = 0.05 + (Math.random() - 0.5) * 0.18;
              sVelArr[i * 3] = (Math.random() - 0.5) * 0.035;
              sVelArr[i * 3 + 1] = 0.02 + Math.random() * 0.045;
              sVelArr[i * 3 + 2] = (Math.random() - 0.5) * 0.035;
              sAlpArr[i] = 1.0;
            } else if (sAlpArr[i] > 0.05) {
              sPosArr[i * 3] += sVelArr[i * 3];
              sPosArr[i * 3 + 1] += sVelArr[i * 3 + 1];
              sPosArr[i * 3 + 2] += sVelArr[i * 3 + 2];
              sAlpArr[i] -= delta * 1.5;
            }
          }
          sparkPointsRef.current.geometry.attributes.position.needsUpdate = true;
        } else {
          sparkPointsRef.current.visible = false;
        }
      }

      // Animate ambient dust motes
      if (dustPointsRef.current) {
        const dPosArr = dustPointsRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < dustCount; i++) {
          dPosArr[i * 3 + 1] += Math.sin(t + i) * 0.001;
          dPosArr[i * 3] += Math.cos(t * 0.8 + i) * 0.0008;
        }
        dustPointsRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Render
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);

    // Resize Handler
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
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [applyEraEnvironment, currentEra, graphicsQuality, isMixingDanger, isMixingSuccess, skinState, updateSkinCanvas]);

  // Sync skin state changes to texture & bumps
  useEffect(() => {
    updateSkinCanvas(skinState);

    const blemishScale = Math.max(0, (skinState.blemishes - 15) / 85);
    pimpleMeshesRef.current.forEach((m) => {
      m.scale.setScalar(Math.max(0.001, blemishScale));
    });
  }, [skinState, updateSkinCanvas]);

  // Raycasting on Click / Touch
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const container = mountRef.current;
    if (!container) return;

    // Track mouse for raycasting hover
    const rect = container.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Orbit if dragging
    if (isDraggingRef.current) {
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      orbitOffsetRef.current.x = Math.max(-0.6, Math.min(0.6, orbitOffsetRef.current.x - dx * 0.0035));
      orbitOffsetRef.current.y = Math.max(-0.35, Math.min(0.35, orbitOffsetRef.current.y + dy * 0.003));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;

    // Check Raycast click if pointer didn't drag far
    const container = mountRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    raycasterRef.current.setFromCamera(mouse, camera);

    // 1. Check clicks on apothecary shelf bottles
    const bottleMeshes = shelfBottlesRef.current.map((b) => b.mesh);
    const bottleIntersects = raycasterRef.current.intersectObjects(bottleMeshes, false);
    if (bottleIntersects.length > 0) {
      const hitMesh = bottleIntersects[0].object as THREE.Mesh;
      const entry = shelfBottlesRef.current.find((b) => b.mesh === hitMesh);
      if (entry) {
        soundFx.playGlassChime();
        // Lift bottle animation momentarily
        hitMesh.position.y = entry.basePos.y + 0.12;
        setTimeout(() => {
          hitMesh.position.y = entry.basePos.y;
        }, 500);

        onSelectIngredientFromShelf(entry.ingredient);
        return;
      }
    }

    // 2. Check clicks on interactive props (candle, book, bell, flask, head)
    const propMeshes = interactivePropsRef.current.map((p) => p.mesh);
    const propIntersects = raycasterRef.current.intersectObjects(propMeshes, true);
    if (propIntersects.length > 0) {
      const hit = propIntersects[0].object;
      const entry = interactivePropsRef.current.find((p) => p.mesh === hit || p.mesh.children.includes(hit));
      if (entry) {
        if (entry.type === 'candle') {
          soundFx.playFlameCrackle();
        } else if (entry.type === 'book') {
          soundFx.playBookFlip();
        } else if (entry.type === 'bell') {
          soundFx.playBellChime();
        } else if (entry.type === 'flask') {
          soundFx.playLiquidPour();
          onZoneChange('mesa');
        } else if (entry.type === 'head') {
          onZoneChange('rostro');
        }
      }
    }
  };

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      {/* 3D WebGL Canvas */}
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
    </div>
  );
};
