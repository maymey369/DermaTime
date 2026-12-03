/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SkinState } from '../data/skincareData';
import { Rotate3D, ZoomIn, ZoomOut, FlaskConical, BookOpen, User, Sparkles } from 'lucide-react';

export type CameraZone = 'mesa' | 'estantes' | 'espejo';

interface AlchemistLab3DProps {
  skinState: SkinState;
  labTheme?: 'egipto_roma' | 'renacimiento' | 'moderno';
  liquidColor?: string;
  isMixingDanger?: boolean;
  isMixingSuccess?: boolean;
  className?: string;
}

export const AlchemistLab3D: React.FC<AlchemistLab3DProps> = ({
  skinState,
  labTheme = 'renacimiento',
  liquidColor = '#0EA5E9',
  isMixingDanger = false,
  isMixingSuccess = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Dynamic Scene Objects
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const liquidTargetColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const liquidCurrentColorRef = useRef<THREE.Color>(new THREE.Color(liquidColor));
  const flaskGroupRef = useRef<THREE.Group | null>(null);
  const flaskLightRef = useRef<THREE.PointLight | null>(null);
  const candleLightRef = useRef<THREE.PointLight | null>(null);

  // Era-specific prop groups
  const eraPropsGroupRef = useRef<THREE.Group | null>(null);

  // 3D Head Character (inside the mirror zone)
  const headGroupRef = useRef<THREE.Group | null>(null);
  const faceMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const skinCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skinTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const pimpleMeshesRef = useRef<THREE.Mesh[]>([]);

  // Particle systems (bubbles, sparks, ambient dust)
  const bubblePointsRef = useRef<THREE.Points | null>(null);
  const bubblePositionsRef = useRef<Float32Array | null>(null);
  const bubbleVelocitiesRef = useRef<Float32Array | null>(null);

  const sparkPointsRef = useRef<THREE.Points | null>(null);
  const sparkPositionsRef = useRef<Float32Array | null>(null);
  const sparkVelocitiesRef = useRef<Float32Array | null>(null);
  const sparkAlphasRef = useRef<Float32Array | null>(null);

  const ambientDustPointsRef = useRef<THREE.Points | null>(null);

  // Camera navigation states
  const [activeZone, setActiveZone] = useState<CameraZone>('mesa');
  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.55, 1.9));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.4, 0));
  const currentCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.55, 1.9));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.4, 0));

  // User manual drag/orbit offsets
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const orbitOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Update target liquid color when prop changes
  useEffect(() => {
    liquidTargetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  // Procedural skin canvas drawing function (same biological mapping as DermaFace)
  const updateSkinCanvas = useCallback((state: SkinState) => {
    const canvas = skinCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // 1. Base skin tone
    const paleFactor = Math.max(0, (100 - state.hydration) * 0.003);
    const rBase = Math.round(248 - paleFactor * 30);
    const gBase = Math.round(214 - paleFactor * 25);
    const bBase = Math.round(195 - paleFactor * 20);
    ctx.fillStyle = `rgb(${rBase}, ${gBase}, ${bBase})`;
    ctx.fillRect(0, 0, w, h);

    // 2. Subcutaneous blush
    const blushGrad = ctx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.4);
    blushGrad.addColorStop(0, 'rgba(240, 140, 130, 0.28)');
    blushGrad.addColorStop(0.7, 'rgba(235, 120, 115, 0.12)');
    blushGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blushGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Redness / Irritation
    if (state.irritation > 5) {
      const redAlpha = Math.min(0.85, (state.irritation / 100) * 0.9);
      [-0.18, 0.18].forEach((offset) => {
        const cheekGrad = ctx.createRadialGradient(
          w * (0.5 + offset),
          h * 0.58,
          10,
          w * (0.5 + offset),
          h * 0.58,
          w * 0.2
        );
        cheekGrad.addColorStop(0, `rgba(225, 35, 45, ${redAlpha})`);
        cheekGrad.addColorStop(0.6, `rgba(220, 60, 65, ${redAlpha * 0.5})`);
        cheekGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
        ctx.fillStyle = cheekGrad;
        ctx.fillRect(0, 0, w, h);
      });
    }

    // 4. Hyperpigmentation
    if (state.hyperpigmentation > 5) {
      const spotAlpha = Math.min(0.85, (state.hyperpigmentation / 100) * 0.85);
      const spots = [
        { x: w * 0.35, y: h * 0.52, r: 14 },
        { x: w * 0.65, y: h * 0.51, r: 16 },
        { x: w * 0.5, y: h * 0.35, r: 24 },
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

  // Camera Zone Switcher
  const switchZone = (zone: CameraZone) => {
    setActiveZone(zone);
    orbitOffsetRef.current = { x: 0, y: 0 };

    if (zone === 'mesa') {
      // Close-up on the mixing flask and mortar
      targetCamPosRef.current.set(0, 0.52, 1.85);
      targetLookAtRef.current.set(0, 0.42, 0);
    } else if (zone === 'estantes') {
      // Angled elevated view of the potion bottles and books
      targetCamPosRef.current.set(-0.85, 0.95, 2.3);
      targetLookAtRef.current.set(-0.3, 0.8, 0);
    } else if (zone === 'espejo') {
      // Focus on the inspection mirror and the 3D head character
      targetCamPosRef.current.set(1.15, 0.65, 1.8);
      targetLookAtRef.current.set(1.05, 0.6, 0);
    }
  };

  // Re-build era props whenever labTheme changes
  const buildEraProps = useCallback((theme: 'egipto_roma' | 'renacimiento' | 'moderno') => {
    const group = eraPropsGroupRef.current;
    if (!group) return;

    // Clear old props
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }

    if (theme === 'egipto_roma') {
      // 1. Terracotta Amphoras & Clay jars
      const clayMat = new THREE.MeshStandardMaterial({ color: 0xc2714f, roughness: 0.85 });
      const amphoraGeom = new THREE.CylinderGeometry(0.12, 0.22, 0.55, 16);
      const amphora = new THREE.Mesh(amphoraGeom, clayMat);
      amphora.position.set(-0.65, 0.55, -0.3);
      group.add(amphora);

      // 2. Rolled Papyrus Scrolls
      const papyrusMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.9 });
      for (let i = 0; i < 3; i++) {
        const scrollGeom = new THREE.CylinderGeometry(0.035, 0.035, 0.35, 12);
        scrollGeom.rotateZ(Math.PI / 2);
        const scroll = new THREE.Mesh(scrollGeom, papyrusMat);
        scroll.position.set(-0.45, 0.32 + i * 0.06, -0.15 + i * 0.04);
        scroll.rotation.y = 0.2 * i;
        group.add(scroll);
      }

      // 3. Ancient Stone Oil Lamp
      const lampMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
      const lampGeom = new THREE.BoxGeometry(0.18, 0.06, 0.12);
      const lamp = new THREE.Mesh(lampGeom, lampMat);
      lamp.position.set(0.48, 0.32, -0.15);
      group.add(lamp);
    } else if (theme === 'renacimiento') {
      // 1. Brass Alchemical Alembic distillation coil
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.85,
        roughness: 0.25,
      });
      const alembicBase = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), brassMat);
      alembicBase.position.set(-0.65, 0.45, -0.25);
      const alembicSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.35, 12), brassMat);
      alembicSpout.position.set(-0.65, 0.68, -0.25);
      group.add(alembicBase, alembicSpout);

      // 2. Antique Leather Books with golden spines
      const leatherColors = [0x5c2c16, 0x1e3f20, 0x3d1c02];
      leatherColors.forEach((col, idx) => {
        const bookMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.2), bookMat);
        book.position.set(-0.95 - idx * 0.1, 0.92, -0.5);
        group.add(book);
      });

      // 3. Brass Candelabra with 2 extra candle lights
      const candleMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
      [-0.45, 0.52].forEach((x) => {
        const cStick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 12), brassMat);
        cStick.position.set(x, 0.4, -0.35);
        const candleWax = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 12), candleMat);
        candleWax.position.set(x, 0.56, -0.35);
        group.add(cStick, candleWax);
      });
    } else {
      // Modern Century XX / Actualidad: Stainless steel microscope, beakers, digital pad
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.9,
        roughness: 0.15,
      });
      const darkLabMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });

      // Microscope
      const microBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), darkLabMat);
      microBase.position.set(-0.62, 0.31, -0.2);
      const microPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 16), chromeMat);
      microPillar.position.set(-0.62, 0.5, -0.2);
      const microHead = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.2, 16), chromeMat);
      microHead.position.set(-0.58, 0.62, -0.15);
      microHead.rotation.x = 0.4;
      group.add(microBase, microPillar, microHead);

      // Digital glow tablet
      const padMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.4,
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.16), padMat);
      pad.position.set(0.5, 0.3, -0.1);
      group.add(pad);
    }
  }, []);

  // Update theme props whenever labTheme changes
  useEffect(() => {
    buildEraProps(labTheme);
  }, [labTheme, buildEraProps]);

  // Main Three.js Scene Initialization
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 450;

    // Detect software WebGL as per skill directive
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

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.copy(currentCamPosRef.current);
    cameraRef.current = camera;

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Studio Room Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Warm Alchemist Lighting (Candlelight + Ambient Studio Rig)
    const candleLight = new THREE.PointLight(0xffaa44, 2.5, 4.0);
    candleLight.position.set(0.35, 0.85, 0.2);
    candleLight.castShadow = !isSoftwareGl;
    scene.add(candleLight);
    candleLightRef.current = candleLight;

    const flaskGlowLight = new THREE.PointLight(0x0ea5e9, 1.8, 2.5);
    flaskGlowLight.position.set(0, 0.45, 0);
    scene.add(flaskGlowLight);
    flaskLightRef.current = flaskGlowLight;

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 1.4);
    keyLight.position.set(2.0, 3.0, 2.0);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x271912, 0.9);
    scene.add(hemiLight);

    // 5. Wood Alchemist Workbench Table
    const tableGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4a2e1b, // Rich mahogany wood
      roughness: 0.65,
      metalness: 0.05,
    });
    // Tabletop
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.3), woodMat);
    tabletop.position.set(0, 0.26, 0);
    tabletop.receiveShadow = !isSoftwareGl;
    tableGroup.add(tabletop);

    // Table legs
    const legGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.85, 12);
    [
      [-1.15, -0.45],
      [1.15, -0.45],
      [-1.15, 0.45],
      [1.15, 0.45],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeom, woodMat);
      leg.position.set(x, -0.17, z);
      tableGroup.add(leg);
    });
    scene.add(tableGroup);

    // 6. Shelves on Back Wall with Bottles & Books
    const shelfGroup = new THREE.Group();
    const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.35), woodMat);
    shelfBoard.position.set(0, 0.8, -0.55);
    shelfGroup.add(shelfBoard);

    // Apothecary Glass Bottles on Shelves
    const bottleColors = [0x0ea5e9, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xef4444];
    bottleColors.forEach((col, idx) => {
      const bMat = new THREE.MeshPhysicalMaterial({
        color: col,
        transmission: 0.8,
        roughness: 0.15,
        transparent: true,
      });
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 16), bMat);
      bottle.position.set(-0.8 + idx * 0.28, 0.93, -0.55);
      shelfGroup.add(bottle);
    });
    scene.add(shelfGroup);

    // 7. Stone Mortar & Pestle on Workbench
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const mortarGeom = new THREE.CylinderGeometry(0.12, 0.08, 0.12, 16);
    const mortar = new THREE.Mesh(mortarGeom, stoneMat);
    mortar.position.set(-0.35, 0.35, 0.1);
    const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.2, 12), stoneMat);
    pestle.position.set(-0.33, 0.42, 0.12);
    pestle.rotation.z = -0.45;
    scene.add(mortar, pestle);

    // 8. Era-specific dynamic props group
    const eraPropsGroup = new THREE.Group();
    eraPropsGroupRef.current = eraPropsGroup;
    scene.add(eraPropsGroup);
    buildEraProps(labTheme);

    // 9. Central Mixing Flask (Matraz de Alquimia)
    const flaskGroup = new THREE.Group();
    flaskGroupRef.current = flaskGroup;
    flaskGroup.position.set(0, 0.3, 0.05);

    // Outer Glass (Erlenmeyer / Alembic shape)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      roughness: 0.08,
      ior: 1.5,
      transparent: true,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const flaskBodyGeom = new THREE.ConeGeometry(0.18, 0.34, 32);
    const flaskBody = new THREE.Mesh(flaskBodyGeom, glassMat);
    flaskBody.position.y = 0.17;
    const flaskNeckGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.18, 24);
    const flaskNeck = new THREE.Mesh(flaskNeckGeom, glassMat);
    flaskNeck.position.y = 0.38;
    flaskGroup.add(flaskBody, flaskNeck);

    // Inner Liquid Mesh (Animated level and color)
    const liquidMat = new THREE.MeshStandardMaterial({
      color: liquidCurrentColorRef.current,
      roughness: 0.2,
      emissive: liquidCurrentColorRef.current,
      emissiveIntensity: 0.35,
    });
    const liquidGeom = new THREE.ConeGeometry(0.16, 0.24, 28);
    const liquidMesh = new THREE.Mesh(liquidGeom, liquidMat);
    liquidMesh.position.y = 0.12;
    liquidMeshRef.current = liquidMesh;
    flaskGroup.add(liquidMesh);

    scene.add(flaskGroup);

    // 10. Bubbling Particles inside Flask
    const bubbleCount = 20;
    const bGeo = new THREE.BufferGeometry();
    const bPos = new Float32Array(bubbleCount * 3);
    const bVel = new Float32Array(bubbleCount * 3);
    for (let i = 0; i < bubbleCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 0.14;
      bPos[i * 3 + 1] = 0.04 + Math.random() * 0.2;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
      bVel[i * 3 + 1] = 0.008 + Math.random() * 0.015;
    }
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bubbleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.03,
      transparent: true,
      opacity: 0.75,
    });
    const bubblePoints = new THREE.Points(bGeo, bubbleMat);
    flaskGroup.add(bubblePoints);
    bubblePointsRef.current = bubblePoints;
    bubblePositionsRef.current = bPos;
    bubbleVelocitiesRef.current = bVel;

    // 11. Red Hazard Sparks / Green Corona Sparks
    const sparkCount = 35;
    const sGeo = new THREE.BufferGeometry();
    const sPos = new Float32Array(sparkCount * 3);
    const sVel = new Float32Array(sparkCount * 3);
    const sAlp = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sPos[i * 3 + 1] = -10; // offscreen
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xef4444,
      size: 0.06,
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

    // 12. Floating Ambient Dust Particles in Candlelight
    const dustCount = 45;
    const dGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 3.0;
      dPos[i * 3 + 1] = 0.2 + Math.random() * 1.5;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 2.0;
    }
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffddaa,
      size: 0.02,
      transparent: true,
      opacity: 0.45,
    });
    const dustPoints = new THREE.Points(dGeo, dustMat);
    scene.add(dustPoints);
    ambientDustPointsRef.current = dustPoints;

    // 13. Ornate Inspection Mirror & 3D Character Head
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(1.05, 0.55, 0.1);
    mirrorGroup.rotation.y = -0.35; // Angled towards user

    // Ornate Gold/Bronze Frame
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.75,
      roughness: 0.3,
    });
    const frameMesh = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 16, 36), frameMat);
    mirrorGroup.add(frameMesh);

    // Procedural Face Canvas Texture
    const skinCanvas = document.createElement('canvas');
    skinCanvas.width = 512;
    skinCanvas.height = 512;
    skinCanvasRef.current = skinCanvas;

    const skinTexture = new THREE.CanvasTexture(skinCanvas);
    skinTexture.colorSpace = THREE.SRGBColorSpace;
    skinTextureRef.current = skinTexture;

    // 3D Head Bust
    const faceMaterial = new THREE.MeshPhysicalMaterial({
      map: skinTexture,
      roughness: 0.52,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    });
    faceMaterialRef.current = faceMaterial;

    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;

    // Head Sphere
    const headGeom = new THREE.SphereGeometry(0.32, 32, 32);
    const headMesh = new THREE.Mesh(headGeom, faceMaterial);
    headGroup.add(headMesh);

    // Neck
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 20), faceMaterial);
    neckMesh.position.y = -0.25;
    headGroup.add(neckMesh);

    // Headband
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 });
    const bandMesh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 12, 32), bandMat);
    bandMesh.position.y = 0.14;
    headGroup.add(bandMesh);

    // Eyes
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });
    [-0.11, 0.11].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), eyeMat);
      eye.position.set(ex, 0.06, 0.28);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.015, 16), irisMat);
      iris.rotateX(Math.PI / 2);
      iris.position.set(ex, 0.06, 0.32);
      headGroup.add(eye, iris);
    });

    // 3D Acne Bumps on face
    pimpleMeshesRef.current = [];
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    [
      [0.0, -0.15, 0.28],
      [-0.12, -0.05, 0.28],
      [0.12, -0.04, 0.28],
    ].forEach(([px, py, pz]) => {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), pMat);
      pMesh.position.set(px, py, pz);
      pMesh.scale.set(0.001, 0.001, 0.001);
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    headGroup.position.set(0, 0, 0.1);
    mirrorGroup.add(headGroup);
    scene.add(mirrorGroup);

    // Initial skin update
    updateSkinCanvas(skinState);

    // 14. Main Animation Loop
    let animationFrameId = 0;
    let lastTime = performance.now();

    const renderLoop = () => {
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      // Candlelight subtle flicker
      if (candleLightRef.current) {
        candleLightRef.current.intensity = 2.4 + Math.sin(t * 12) * 0.25 + Math.cos(t * 19) * 0.15;
      }

      // Smooth camera interpolation towards target zone position + manual orbit offset
      const cam = cameraRef.current;
      if (cam) {
        const destPos = targetCamPosRef.current.clone();
        destPos.x += orbitOffsetRef.current.x;
        destPos.y += orbitOffsetRef.current.y;

        currentCamPosRef.current.x = THREE.MathUtils.damp(currentCamPosRef.current.x, destPos.x, 6.0, delta);
        currentCamPosRef.current.y = THREE.MathUtils.damp(currentCamPosRef.current.y, destPos.y, 6.0, delta);
        currentCamPosRef.current.z = THREE.MathUtils.damp(currentCamPosRef.current.z, destPos.z, 6.0, delta);
        cam.position.copy(currentCamPosRef.current);

        currentLookAtRef.current.x = THREE.MathUtils.damp(currentLookAtRef.current.x, targetLookAtRef.current.x, 6.0, delta);
        currentLookAtRef.current.y = THREE.MathUtils.damp(currentLookAtRef.current.y, targetLookAtRef.current.y, 6.0, delta);
        currentLookAtRef.current.z = THREE.MathUtils.damp(currentLookAtRef.current.z, targetLookAtRef.current.z, 6.0, delta);
        cam.lookAt(currentLookAtRef.current);
      }

      // Smooth Liquid Color Transition
      liquidCurrentColorRef.current.lerp(liquidTargetColorRef.current, delta * 3.5);
      if (liquidMeshRef.current) {
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).color.copy(liquidCurrentColorRef.current);
        (liquidMeshRef.current.material as THREE.MeshStandardMaterial).emissive.copy(liquidCurrentColorRef.current);
      }
      if (flaskLightRef.current) {
        flaskLightRef.current.color.copy(liquidCurrentColorRef.current);
      }

      // Mixing danger: flask shakes and spawns red sparks
      if (flaskGroupRef.current) {
        if (isMixingDanger) {
          const shakeX = Math.sin(t * 48) * 0.018;
          const shakeY = Math.cos(t * 42) * 0.008;
          flaskGroupRef.current.position.set(shakeX, 0.3 + shakeY, 0.05);
        } else {
          flaskGroupRef.current.position.set(0, 0.3, 0.05);
        }
      }

      // Animate bubbles inside liquid
      const bPosArr = bubblePositionsRef.current;
      const bVelArr = bubbleVelocitiesRef.current;
      if (bPosArr && bVelArr && bubblePointsRef.current) {
        for (let i = 0; i < bubbleCount; i++) {
          bPosArr[i * 3 + 1] += bVelArr[i * 3 + 1];
          if (bPosArr[i * 3 + 1] > 0.28) {
            bPosArr[i * 3 + 1] = 0.04;
            bPosArr[i * 3] = (Math.random() - 0.5) * 0.12;
            bPosArr[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
          }
        }
        bubblePointsRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Animate danger sparks or success sparkles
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
              sPosArr[i * 3] = (Math.random() - 0.5) * 0.15;
              sPosArr[i * 3 + 1] = 0.65;
              sPosArr[i * 3 + 2] = 0.05 + (Math.random() - 0.5) * 0.15;
              sVelArr[i * 3] = (Math.random() - 0.5) * 0.03;
              sVelArr[i * 3 + 1] = 0.02 + Math.random() * 0.04;
              sVelArr[i * 3 + 2] = (Math.random() - 0.5) * 0.03;
              sAlpArr[i] = 1.0;
            } else if (sAlpArr[i] > 0.05) {
              sPosArr[i * 3] += sVelArr[i * 3];
              sPosArr[i * 3 + 1] += sVelArr[i * 3 + 1];
              sPosArr[i * 3 + 2] += sVelArr[i * 3 + 2];
              sAlpArr[i] -= delta * 1.4;
            }
          }
          sparkPointsRef.current.geometry.attributes.position.needsUpdate = true;
        } else {
          sparkPointsRef.current.visible = false;
        }
      }

      // Animate ambient dust motes
      if (ambientDustPointsRef.current) {
        const dPosArr = ambientDustPointsRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < dustCount; i++) {
          dPosArr[i * 3 + 1] += Math.sin(t + i) * 0.0008;
          dPosArr[i * 3] += Math.cos(t * 0.7 + i) * 0.0006;
        }
        ambientDustPointsRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Subtle breath rotation of the 3D character in the mirror
      if (headGroupRef.current) {
        headGroupRef.current.rotation.y = Math.sin(t * 0.8) * 0.12;
      }

      // Render
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);

    // Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [buildEraProps, isMixingDanger, isMixingSuccess, labTheme, updateSkinCanvas, skinState]);

  // Update skin canvas whenever skinState changes
  useEffect(() => {
    updateSkinCanvas(skinState);

    // Update acne bumps scale
    const blemishScale = Math.max(0, (skinState.blemishes - 15) / 85);
    pimpleMeshesRef.current.forEach((m) => {
      m.scale.setScalar(Math.max(0.001, blemishScale));
    });
  }, [skinState, updateSkinCanvas]);

  // Touch & Pointer Drag for subtle camera orbit
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerPosRef.current.x;
    const dy = e.clientY - lastPointerPosRef.current.y;
    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };

    orbitOffsetRef.current.x = Math.max(-0.45, Math.min(0.45, orbitOffsetRef.current.x - dx * 0.004));
    orbitOffsetRef.current.y = Math.max(-0.25, Math.min(0.25, orbitOffsetRef.current.y + dy * 0.003));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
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

      {/* Camera Zone Navigation Pills (Pinned top-left) */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
        <button
          onClick={() => switchZone('mesa')}
          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
            activeZone === 'mesa'
              ? 'bg-[#0B2B4A] text-white border-[#0EA5E9] shadow-xs'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-amber-200'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5 text-[#0EA5E9]" />
          <span>Mesa de Mezclas</span>
        </button>

        <button
          onClick={() => switchZone('estantes')}
          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
            activeZone === 'estantes'
              ? 'bg-[#0B2B4A] text-white border-[#0EA5E9] shadow-xs'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-amber-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-500" />
          <span>Estantes</span>
        </button>

        <button
          onClick={() => switchZone('espejo')}
          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1 ${
            activeZone === 'espejo'
              ? 'bg-[#0B2B4A] text-white border-[#0EA5E9] shadow-xs'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-amber-200'
          }`}
        >
          <User className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Espejo de Piel</span>
        </button>
      </div>

      {/* Lab Era Badge (Top-right) */}
      <div className="absolute top-2.5 right-2.5 bg-[#0B2B4A]/90 border border-amber-300/40 text-amber-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs flex items-center gap-1">
        <Sparkles className="w-3 h-3 text-amber-400" />
        <span>
          {labTheme === 'egipto_roma'
            ? 'Lab: Rústico Ancestral'
            : labTheme === 'renacimiento'
            ? 'Lab: Alquimia Clásica'
            : 'Lab: Científico Moderno'}
        </span>
      </div>

      {/* Mixing Status Toast / Feedback */}
      {isMixingDanger && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-rose-600/95 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1.5 animate-bounce">
          <span>⚠️ ¡Frasco inestable! Reacción molecular incompatible</span>
        </div>
      )}

      {isMixingSuccess && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-emerald-600/95 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1.5 animate-pulse">
          <span>✨ ¡Sinergia perfecta! Mezcla pura y biocompatible</span>
        </div>
      )}
    </div>
  );
};
