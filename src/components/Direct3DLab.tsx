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
  ModernMyth,
  MODERN_MYTHS,
  CHEMICAL_FAMILIES,
  ChemicalFamilyId,
} from '../data/skincareData';
import { soundFx } from '../utils/audio';

export type GameMode = 'historia' | 'alquimia' | 'mitos';
export type GraphicsQuality = 'baja' | 'media' | 'alta';

interface Direct3DLabProps {
  skinState: SkinState;
  currentEra: HistoricalEra;
  activeMode: GameMode;
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  graphicsQuality: GraphicsQuality;
  onSelectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectMyth: (myth: ModernMyth) => void;
  onApplyMythToHead: (myth: ModernMyth) => void;
  onRotateEra: () => void;
  className?: string;
}

export const Direct3DLab: React.FC<Direct3DLabProps> = ({
  skinState,
  currentEra,
  activeMode,
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  graphicsQuality,
  onSelectIngredient,
  onInspectIngredient,
  onInspectMyth,
  onApplyMythToHead,
  onRotateEra,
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

  // Mixing Flask & Liquid
  const flaskGroupRef = useRef<THREE.Group | null>(null);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskPointLightRef = useRef<THREE.PointLight | null>(null);

  // Lighting
  const candleLightRef = useRef<THREE.PointLight | null>(null);

  // Hero Head & Pedestal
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
  const sparkPointsRef = useRef<THREE.Points | null>(null);
  const sparkPositionsRef = useRef<Float32Array | null>(null);
  const sparkVelocitiesRef = useRef<Float32Array | null>(null);
  const sparkAlphasRef = useRef<Float32Array | null>(null);

  // Camera targets for modes
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 2.8));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, 0));
  const currentCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 2.8));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.05, 0));

  // Dragging / Orbiting
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const orbitOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Update target liquid color
  useEffect(() => {
    liquidTargetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  // Adjust camera based on active mode
  useEffect(() => {
    orbitOffsetRef.current = { x: 0, y: 0 };
    if (activeMode === 'historia') {
      targetCamPosRef.current.set(-0.3, 1.35, 2.6);
      targetLookAtRef.current.set(-0.2, 1.1, 0);
    } else if (activeMode === 'alquimia') {
      targetCamPosRef.current.set(0, 1.25, 2.2);
      targetLookAtRef.current.set(0, 1.02, 0);
    } else if (activeMode === 'mitos') {
      targetCamPosRef.current.set(0.3, 1.35, 2.5);
      targetLookAtRef.current.set(0.2, 1.05, 0);
    }
  }, [activeMode]);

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

    let wallColor = 0x4a3b2c;
    let floorColor = 0x3d2c1d;
    let fogColor = 0x160e08;

    if (era.id === 'egipto') {
      wallColor = 0xd4a373;
      floorColor = 0xbc6c25;
      fogColor = 0x3a220c;
    } else if (era.id === 'roma') {
      wallColor = 0xe2d4c0;
      floorColor = 0xa39281;
      fogColor = 0x251d18;
    } else if (era.id === 'renacimiento') {
      wallColor = 0x473c35;
      floorColor = 0x2b2118;
      fogColor = 0x140d08;
    } else if (era.id === 'siglo20') {
      wallColor = 0x334155;
      floorColor = 0x1e293b;
      fogColor = 0x0f172a;
    } else {
      wallColor = 0xf8fafc;
      floorColor = 0xe2e8f0;
      fogColor = 0x0f172a;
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

    scene.fog = new THREE.FogExp2(fogColor, 0.065);
  }, []);

  useEffect(() => {
    applyEraEnvironment(currentEra);
  }, [currentEra, applyEraEnvironment]);

  // Main Initialization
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

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 50);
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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = graphicsQuality === 'alta' && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Lighting
    const candleLight = new THREE.PointLight(0xff9922, 2.4, 4.5);
    candleLight.position.set(0.25, 1.35, 0.2);
    candleLight.castShadow = graphicsQuality === 'alta' && !isSoftwareGl;
    scene.add(candleLight);
    candleLightRef.current = candleLight;

    const flaskPointLight = new THREE.PointLight(0x0ea5e9, 2.0, 2.5);
    flaskPointLight.position.set(-0.35, 1.05, 0.1);
    scene.add(flaskPointLight);
    flaskPointLightRef.current = flaskPointLight;

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x29180f, 0.9);
    scene.add(hemiLight);

    // Room Walls & Floor
    const roomWallsGroup = new THREE.Group();
    roomWallsGroupRef.current = roomWallsGroup;
    scene.add(roomWallsGroup);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshStandardMaterial({ color: 0x3d2c1d, roughness: 0.8 })
    );
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    roomWallsGroup.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 5),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 })
    );
    backWall.position.set(0, 2.5, -2.5);
    roomWallsGroup.add(backWall);

    // Workbench Table
    const tableGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.6 });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 1.3), woodMat);
    tabletop.position.set(0, 0.86, 0);
    tabletop.receiveShadow = graphicsQuality === 'alta';
    tableGroup.add(tabletop);

    const legGeom = new THREE.CylinderGeometry(0.055, 0.055, 0.86, 12);
    [
      [-1.25, -0.5],
      [1.25, -0.5],
      [-1.25, 0.5],
      [1.25, 0.5],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeom, woodMat);
      leg.position.set(lx, 0.43, lz);
      tableGroup.add(leg);
    });
    scene.add(tableGroup);

    // Era Changer Astrolabe / Clock on Wall
    const astrolabeGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
    const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 16, 32), brassMat);
    astrolabeGroup.add(astrolabeRing);
    astrolabeGroup.position.set(-1.2, 1.85, -2.44);
    scene.add(astrolabeGroup);
    interactiveObjectsRef.current.push({ mesh: astrolabeGroup, type: 'astrolabe' });

    // Table Myth Physical Objects (Lemon, Tomato, Rice jar, Toothpaste, Bicarbonate)
    tablePropsGroupRef.current = new THREE.Group();
    scene.add(tablePropsGroupRef.current);

    MODERN_MYTHS.forEach((myth, idx) => {
      const angle = (idx / MODERN_MYTHS.length) * Math.PI * 0.8 - Math.PI * 0.4;
      const mx = Math.sin(angle) * 0.85;
      const mz = 0.35 + Math.cos(angle) * 0.25;

      const mMat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xfacc15 : idx === 1 ? 0xf87171 : idx === 2 ? 0xfef08a : 0x38bdf8,
        roughness: 0.35,
      });
      const mMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), mMat);
      mMesh.position.set(mx, 0.95, mz);
      mMesh.castShadow = graphicsQuality === 'alta';

      tablePropsGroupRef.current?.add(mMesh);
      interactiveObjectsRef.current.push({ mesh: mMesh, type: 'myth', data: myth });
    });

    // Central Mixing Caldero / Matraz
    const flaskGroup = new THREE.Group();
    flaskGroupRef.current = flaskGroup;
    flaskGroup.position.set(-0.35, 0.91, 0.05);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      roughness: 0.08,
      ior: 1.5,
      transparent: true,
      clearcoat: 1.0,
    });
    const flaskBody = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 32), glassMat);
    flaskBody.position.y = 0.17;
    const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 24), glassMat);
    flaskNeck.position.y = 0.38;
    flaskGroup.add(flaskBody, flaskNeck);

    const liquidMat = new THREE.MeshStandardMaterial({
      color: liquidCurrentColorRef.current,
      roughness: 0.2,
      emissive: liquidCurrentColorRef.current,
      emissiveIntensity: 0.4,
    });
    const liquidMesh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 28), liquidMat);
    liquidMesh.position.y = 0.12;
    liquidMeshRef.current = liquidMesh;
    flaskGroup.add(liquidMesh);
    scene.add(flaskGroup);
    interactiveObjectsRef.current.push({ mesh: flaskBody, type: 'caldero' });

    // Hero Head Character on Pedestal
    const headPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.3, 0.32, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b2b4a, roughness: 0.4 })
    );
    headPedestal.position.set(0.45, 1.02, 0.05);
    scene.add(headPedestal);

    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;
    headGroup.position.set(0.45, 1.42, 0.05);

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

    const headGeom = new THREE.SphereGeometry(0.36, 48, 48);
    const headMesh = new THREE.Mesh(headGeom, faceMaterial);
    headMesh.castShadow = graphicsQuality === 'alta';
    headGroup.add(headMesh);
    interactiveObjectsRef.current.push({ mesh: headMesh, type: 'head' });

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.28, 24), faceMaterial);
    neck.position.y = -0.3;
    headGroup.add(neck);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.035, 16, 40),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 })
    );
    band.position.y = 0.16;
    headGroup.add(band);

    eyelidsRef.current = [];
    [-0.13, 0.13].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      sclera.position.set(ex, 0.07, 0.32);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
      iris.rotateX(Math.PI / 2);
      iris.position.set(ex, 0.07, 0.36);

      const eyelid = new THREE.Mesh(
        new THREE.SphereGeometry(0.053, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xe5b89a })
      );
      eyelid.position.set(ex, 0.07, 0.32);
      eyelid.rotation.x = -Math.PI / 2;
      eyelidsRef.current.push(eyelid);

      headGroup.add(sclera, iris, eyelid);
    });

    pimpleMeshesRef.current = [];
    const pimpleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    [
      [-0.1, -0.05, 0.33],
      [0.12, -0.07, 0.32],
    ].forEach(([px, py, pz]) => {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), pimpleMat);
      pMesh.position.set(px, py, pz);
      pMesh.scale.set(0.001, 0.001, 0.001);
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    scene.add(headGroup);

    // Soft round dust particles
    const dustCount = 35;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 3.5;
      dPos[i * 3 + 1] = 0.5 + Math.random() * 2.5;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffddaa,
      size: 0.03,
      transparent: true,
      opacity: 0.45,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    scene.add(dustPoints);
    dustPointsRef.current = dustPoints;

    // Sparks system
    const sparkCount = 30;
    const sGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(sparkCount * 3);
    const sVel = new Float32Array(sparkCount * 3);
    const sAlp = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) sPos[i * 3 + 1] = -10;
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
        headGroupRef.current.position.y = 1.42 + Math.sin(t * 1.6) * 0.012;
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

      if (candleLightRef.current) {
        candleLightRef.current.intensity = 2.4 + Math.sin(t * 14) * 0.3;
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
          const shakeX = Math.sin(t * 50) * 0.02;
          flaskGroupRef.current.position.set(-0.35 + shakeX, 0.91, 0.05);
        } else {
          flaskGroupRef.current.position.set(-0.35, 0.91, 0.05);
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
  }, [applyEraEnvironment, currentEra, graphicsQuality, isMixingDanger, skinState, updateSkinCanvas]);

  useEffect(() => {
    updateSkinCanvas(skinState);
    const blemishScale = Math.max(0, (skinState.blemishes - 15) / 85);
    pimpleMeshesRef.current.forEach((m) => m.scale.setScalar(Math.max(0.001, blemishScale)));
  }, [skinState, updateSkinCanvas]);

  // Raycasting on Click / Touch
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      orbitOffsetRef.current.x = Math.max(-0.5, Math.min(0.5, orbitOffsetRef.current.x - dx * 0.003));
      orbitOffsetRef.current.y = Math.max(-0.25, Math.min(0.25, orbitOffsetRef.current.y + dy * 0.0025));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;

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
          onApplyMythToHead(entry.data);
        } else if (entry.type === 'caldero') {
          soundFx.playLiquidPour();
        }
      }
    }
  };

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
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
