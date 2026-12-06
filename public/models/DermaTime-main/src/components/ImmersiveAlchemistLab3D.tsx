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
} from '../data/skincareData';
import { soundFx } from '../utils/audio';

export type CameraViewZone = 'laboratorio' | 'mesa' | 'estantes' | 'rostro';
export type GraphicsQuality = 'baja' | 'media' | 'alta';

interface ImmersiveAlchemistLab3DProps {
  skinState: SkinState;
  currentEra: HistoricalEra;
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  activeViewZone: CameraViewZone;
  graphicsQuality: GraphicsQuality;
  onZoneChange: (zone: CameraViewZone) => void;
  onInspectIngredient: (ingredient: RoutineIngredient) => void;
  onInspectMyth: (myth: ModernMyth) => void;
  className?: string;
}

export const ImmersiveAlchemistLab3D: React.FC<ImmersiveAlchemistLab3DProps> = ({
  skinState,
  currentEra,
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  activeViewZone,
  graphicsQuality,
  onZoneChange,
  onInspectIngredient,
  onInspectMyth,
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
  const shelfObjectsRef = useRef<{ mesh: THREE.Mesh; ingredient: RoutineIngredient; basePos: THREE.Vector3 }[]>([]);
  const tableMythObjectsRef = useRef<{ mesh: THREE.Mesh; myth: ModernMyth; basePos: THREE.Vector3 }[]>([]);
  const interactivePropsRef = useRef<{ mesh: THREE.Mesh; type: string }[]>([]);

  // Mixing Flask & Liquid
  const flaskGroupRef = useRef<THREE.Group | null>(null);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskPointLightRef = useRef<THREE.PointLight | null>(null);

  // Lighting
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
      targetCamPosRef.current.set(0, 1.45, 3.3);
      targetLookAtRef.current.set(0, 1.1, 0);
    } else if (activeViewZone === 'mesa') {
      targetCamPosRef.current.set(0, 1.15, 1.7);
      targetLookAtRef.current.set(0, 1.0, 0);
    } else if (activeViewZone === 'estantes') {
      targetCamPosRef.current.set(-1.0, 1.55, 2.0);
      targetLookAtRef.current.set(-0.75, 1.4, 0);
    } else if (activeViewZone === 'rostro') {
      targetCamPosRef.current.set(0.65, 1.35, 1.55);
      targetLookAtRef.current.set(0.55, 1.28, 0);
    }
  }, [activeViewZone]);

  // Draw procedural skin texture on canvas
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
    blushGrad.addColorStop(0.7, 'rgba(235, 120, 115, 0.1)');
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

  // Update procedural era environment
  const applyEraEnvironment = useCallback((era: HistoricalEra) => {
    const scene = sceneRef.current;
    const wallsGroup = roomWallsGroupRef.current;
    const eraProps = eraPropsGroupRef.current;
    if (!scene || !wallsGroup || !eraProps) return;

    while (eraProps.children.length > 0) {
      eraProps.remove(eraProps.children[0]);
    }

    let wallColor = 0x5a4632;
    let floorColor = 0x3d2c1d;
    let fogColor = 0x1f140a;
    let fogDensity = 0.07;
    let candleColor = 0xffaa44;

    if (era.id === 'egipto') {
      wallColor = 0xd4a373;
      floorColor = 0xbc6c25;
      fogColor = 0x4a2e12;
      candleColor = 0xff8811;

      const clayMat = new THREE.MeshStandardMaterial({ color: 0xb85d34, roughness: 0.85 });
      const amphora = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.6, 16), clayMat);
      amphora.position.set(-1.1, 1.15, -0.2);
      eraProps.add(amphora);
    } else if (era.id === 'roma') {
      wallColor = 0xe2d4c0;
      floorColor = 0xa39281;
      fogColor = 0x2d241e;
      candleColor = 0xffa033;

      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.4 });
      [-1.8, 1.8].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.8, 20), marbleMat);
        col.position.set(cx, 1.4, -0.6);
        eraProps.add(col);
      });
    } else if (era.id === 'renacimiento') {
      wallColor = 0x473c35;
      floorColor = 0x2b2118;
      fogColor = 0x140d08;
      candleColor = 0xff9922;

      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
      const alembic = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), brassMat);
      alembic.position.set(-0.65, 1.15, -0.2);
      eraProps.add(alembic);
    } else if (era.id === 'siglo20') {
      wallColor = 0x334155;
      floorColor = 0x1e293b;
      fogColor = 0x0f172a;
      candleColor = 0xfef08a;
    } else {
      wallColor = 0xf8fafc;
      floorColor = 0xe2e8f0;
      fogColor = 0x0f172a;
      candleColor = 0x38bdf8;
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

    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    if (candleLightRef.current) {
      candleLightRef.current.color.set(candleColor);
    }
  }, []);

  useEffect(() => {
    applyEraEnvironment(currentEra);
  }, [currentEra, applyEraEnvironment]);

  // Main Scene Initialization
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

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 60);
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

    // Lighting Rig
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

    // Room Enclosure
    const roomWallsGroup = new THREE.Group();
    roomWallsGroupRef.current = roomWallsGroup;
    scene.add(roomWallsGroup);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshStandardMaterial({ color: 0x3d2c1d, roughness: 0.8 })
    );
    floor.name = 'floor';
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = graphicsQuality === 'alta';
    roomWallsGroup.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 5),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 })
    );
    backWall.position.set(0, 2.5, -2.5);
    roomWallsGroup.add(backWall);

    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 5),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 })
    );
    leftWall.position.set(-3.8, 2.5, 0);
    leftWall.rotation.y = Math.PI / 2;
    roomWallsGroup.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 5),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.85 })
    );
    rightWall.position.set(3.8, 2.5, 0);
    rightWall.rotation.y = -Math.PI / 2;
    roomWallsGroup.add(rightWall);

    // Workbench Table
    const tableGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.6 });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.4), woodMat);
    tabletop.position.set(0, 0.9, 0);
    tabletop.receiveShadow = graphicsQuality === 'alta';
    tableGroup.add(tabletop);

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

    // Shelves with Ingredient Bottles (Mode 1 & 3)
    shelfObjectsRef.current = [];
    const shelfGroup = new THREE.Group();
    for (let sy = 1.35; sy <= 2.05; sy += 0.35) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.3), woodMat);
      plank.position.set(-0.9, sy, -0.6);
      shelfGroup.add(plank);
    }

    const sampleIngredients = DETAILED_INGREDIENTS.slice(0, 6);
    sampleIngredients.forEach((ing, idx) => {
      const row = idx < 3 ? 0 : 1;
      const col = idx % 3;
      const bMat = new THREE.MeshPhysicalMaterial({
        color: ing.liquidColor,
        transmission: 0.8,
        roughness: 0.15,
        transparent: true,
      });
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 16), bMat);
      const bx = -1.2 + col * 0.32;
      const by = 1.48 + row * 0.35;
      const bz = -0.6;
      bottle.position.set(bx, by, bz);
      bottle.castShadow = graphicsQuality === 'alta';

      shelfObjectsRef.current.push({
        mesh: bottle,
        ingredient: ing,
        basePos: new THREE.Vector3(bx, by, bz),
      });
      shelfGroup.add(bottle);
    });
    scene.add(shelfGroup);

    // Table Physical Objects for Myths (Mode 2)
    tableMythObjectsRef.current = [];
    const mythsSample = MODERN_MYTHS.slice(0, 3);
    mythsSample.forEach((myth, idx) => {
      const jarMat = new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xfacc15 : idx === 1 ? 0xf87171 : 0xa78bfa,
        roughness: 0.3,
      });
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 16), jarMat);
      const jx = -0.7 + idx * 0.28;
      const jy = 1.02;
      const jz = 0.35;
      jar.position.set(jx, jy, jz);
      jar.castShadow = graphicsQuality === 'alta';

      tableMythObjectsRef.current.push({
        mesh: jar,
        myth: myth,
        basePos: new THREE.Vector3(jx, jy, jz),
      });
      scene.add(jar);
    });

    // Era-Specific Props Group
    const eraPropsGroup = new THREE.Group();
    eraPropsGroupRef.current = eraPropsGroup;
    scene.add(eraPropsGroup);

    // Central Mixing Flask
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

    // Pedestal & Hero Head Character
    const headPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.32, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b2b4a, roughness: 0.4 })
    );
    headPedestal.position.set(0.65, 1.05, 0.15);
    scene.add(headPedestal);

    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;
    headGroup.position.set(0.65, 1.45, 0.15);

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

    const headGeom = new THREE.SphereGeometry(0.38, 48, 48);
    const headMesh = new THREE.Mesh(headGeom, faceMaterial);
    headMesh.castShadow = graphicsQuality === 'alta';
    headGroup.add(headMesh);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 24), faceMaterial);
    neck.position.y = -0.32;
    headGroup.add(neck);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.04, 16, 40),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 })
    );
    band.position.y = 0.18;
    headGroup.add(band);

    eyelidsRef.current = [];
    [-0.14, 0.14].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      sclera.position.set(ex, 0.08, 0.34);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
      iris.rotateX(Math.PI / 2);
      iris.position.set(ex, 0.08, 0.38);

      const eyelid = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xe5b89a })
      );
      eyelid.position.set(ex, 0.08, 0.34);
      eyelid.rotation.x = -Math.PI / 2;
      eyelidsRef.current.push(eyelid);

      headGroup.add(sclera, iris, eyelid);
    });

    pimpleMeshesRef.current = [];
    const pimpleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    [
      [-0.12, -0.05, 0.35],
      [0.14, -0.08, 0.34],
    ].forEach(([px, py, pz]) => {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), pimpleMat);
      pMesh.position.set(px, py, pz);
      pMesh.scale.set(0.001, 0.001, 0.001);
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    scene.add(headGroup);

    // Soft round dust particles
    const dustCount = 40;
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
      size: 0.03,
      transparent: true,
      opacity: 0.45,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    scene.add(dustPoints);
    dustPointsRef.current = dustPoints;

    // Sparks system
    const sparkCount = 35;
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
          flaskGroupRef.current.position.set(shakeX, 0.95, 0.05);
        } else {
          flaskGroupRef.current.position.set(0, 0.95, 0.05);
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

      orbitOffsetRef.current.x = Math.max(-0.6, Math.min(0.6, orbitOffsetRef.current.x - dx * 0.0035));
      orbitOffsetRef.current.y = Math.max(-0.35, Math.min(0.35, orbitOffsetRef.current.y + dy * 0.003));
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

    // 1. Check shelf bottles (Mode 1 / 3)
    const bottleMeshes = shelfObjectsRef.current.map((s) => s.mesh);
    const hits1 = raycasterRef.current.intersectObjects(bottleMeshes, false);
    if (hits1.length > 0) {
      const hit = hits1[0].object as THREE.Mesh;
      const entry = shelfObjectsRef.current.find((s) => s.mesh === hit);
      if (entry) {
        soundFx.playGlassChime();
        hit.position.y = entry.basePos.y + 0.12;
        setTimeout(() => (hit.position.y = entry.basePos.y), 500);
        onInspectIngredient(entry.ingredient);
        return;
      }
    }

    // 2. Check table myth objects (Mode 2)
    const mythMeshes = tableMythObjectsRef.current.map((m) => m.mesh);
    const hits2 = raycasterRef.current.intersectObjects(mythMeshes, false);
    if (hits2.length > 0) {
      const hit = hits2[0].object as THREE.Mesh;
      const entry = tableMythObjectsRef.current.find((m) => m.mesh === hit);
      if (entry) {
        soundFx.playClick();
        hit.position.y = entry.basePos.y + 0.1;
        setTimeout(() => (hit.position.y = entry.basePos.y), 400);
        onInspectMyth(entry.myth);
        return;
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
