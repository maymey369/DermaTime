/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SkinState } from '../data/skincareData';
import { Rotate3D, ZoomIn, ZoomOut, Eye, Sparkles } from 'lucide-react';

interface DermaFace3DProps {
  skinState: SkinState;
  activeParticleType?: 'water' | 'gold' | 'irritation' | 'bubbles' | null;
  className?: string;
}

// Pre-allocated math vectors for zero garbage collection
const _targetRot = new THREE.Vector2(0, 0);
const _currentRot = new THREE.Vector2(0, 0);

export const DermaFace3D: React.FC<DermaFace3DProps> = ({
  skinState,
  activeParticleType = null,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // References for Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const headGroupRef = useRef<THREE.Group | null>(null);
  const faceMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const pimpleMeshesRef = useRef<THREE.Mesh[]>([]);

  // Skin texture procedural canvas
  const skinCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skinTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Particle system
  const particlesRef = useRef<{
    points: THREE.Points;
    geometry: THREE.BufferGeometry;
    material: THREE.PointsMaterial;
    positions: Float32Array;
    velocities: Float32Array;
    alphas: Float32Array;
    active: boolean;
  } | null>(null);

  // Smoothly interpolated skin values
  const currentSkinRef = useRef<SkinState>({ ...skinState });

  // Camera zoom distance state
  const targetCamDistRef = useRef<number>(3.2);
  const currentCamDistRef = useRef<number>(3.2);

  // Drag interaction state
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchStartDistRef = useRef<number>(0);

  const [cameraPreset, setCameraPreset] = useState<'frente' | 'izq' | 'der' | 'zoom'>('frente');

  // Trigger procedural particle burst
  const triggerParticleBurst = useCallback((type: 'water' | 'gold' | 'irritation' | 'bubbles') => {
    const p = particlesRef.current;
    if (!p) return;

    p.active = true;
    const count = p.positions.length / 3;

    let color = new THREE.Color('#38BDF8'); // water
    if (type === 'gold') color = new THREE.Color('#FBBF24');
    if (type === 'irritation') color = new THREE.Color('#EF4444');
    if (type === 'bubbles') color = new THREE.Color('#E0F2FE');

    p.material.color = color;

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.85 + Math.random() * 0.35;

      p.positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      p.positions[i * 3 + 1] = 0.15 + r * Math.sin(phi) * Math.sin(theta) * 0.8;
      p.positions[i * 3 + 2] = r * Math.cos(phi) * 0.9;

      // Burst velocity outward
      const speed = 0.015 + Math.random() * 0.025;
      p.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      p.velocities[i * 3 + 1] = (Math.sin(phi) * Math.sin(theta) * speed) + (type === 'bubbles' ? 0.015 : -0.003);
      p.velocities[i * 3 + 2] = Math.cos(phi) * speed;

      p.alphas[i] = 1.0;
    }

    p.geometry.attributes.position.needsUpdate = true;
  }, []);

  // Watch activeParticleType prop
  useEffect(() => {
    if (activeParticleType) {
      triggerParticleBurst(activeParticleType);
    }
  }, [activeParticleType, triggerParticleBurst]);

  // Procedural skin canvas drawing function
  const updateSkinCanvas = useCallback((state: SkinState) => {
    const canvas = skinCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // 1. Base healthy skin tone (warm peachy tone, adapted if dry/pale)
    const paleFactor = Math.max(0, (100 - state.hydration) * 0.003);
    const rBase = Math.round(248 - paleFactor * 30);
    const gBase = Math.round(214 - paleFactor * 25);
    const bBase = Math.round(195 - paleFactor * 20);
    ctx.fillStyle = `rgb(${rBase}, ${gBase}, ${bBase})`;
    ctx.fillRect(0, 0, w, h);

    // 2. Natural subcutaneous blush (cheeks, bridge of nose)
    const blushGrad = ctx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.4);
    blushGrad.addColorStop(0, 'rgba(240, 140, 130, 0.28)');
    blushGrad.addColorStop(0.7, 'rgba(235, 120, 115, 0.12)');
    blushGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blushGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. Erythema / Irritation / Redness (vascular dilation on cheeks, nose, forehead)
    if (state.irritation > 5) {
      const redAlpha = Math.min(0.85, (state.irritation / 100) * 0.9);

      // Left cheek flush
      const leftCheekGrad = ctx.createRadialGradient(w * 0.32, h * 0.58, 10, w * 0.32, h * 0.58, w * 0.2);
      leftCheekGrad.addColorStop(0, `rgba(225, 35, 45, ${redAlpha})`);
      leftCheekGrad.addColorStop(0.6, `rgba(220, 60, 65, ${redAlpha * 0.5})`);
      leftCheekGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
      ctx.fillStyle = leftCheekGrad;
      ctx.fillRect(0, 0, w, h);

      // Right cheek flush
      const rightCheekGrad = ctx.createRadialGradient(w * 0.68, h * 0.58, 10, w * 0.68, h * 0.58, w * 0.2);
      rightCheekGrad.addColorStop(0, `rgba(225, 35, 45, ${redAlpha})`);
      rightCheekGrad.addColorStop(0.6, `rgba(220, 60, 65, ${redAlpha * 0.5})`);
      rightCheekGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
      ctx.fillStyle = rightCheekGrad;
      ctx.fillRect(0, 0, w, h);

      // Nose & forehead flush
      const noseGrad = ctx.createRadialGradient(w * 0.5, h * 0.54, 5, w * 0.5, h * 0.54, w * 0.12);
      noseGrad.addColorStop(0, `rgba(230, 40, 50, ${redAlpha * 0.85})`);
      noseGrad.addColorStop(1, 'rgba(220, 50, 50, 0)');
      ctx.fillStyle = noseGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Hyperpigmentation / Melasma / Sun spots (forehead, high cheekbones)
    if (state.hyperpigmentation > 5) {
      const spotAlpha = Math.min(0.85, (state.hyperpigmentation / 100) * 0.85);

      ctx.fillStyle = `rgba(135, 75, 45, ${spotAlpha * 0.6})`;
      // Forehead patches
      ctx.beginPath();
      ctx.ellipse(w * 0.52, h * 0.34, 45, 25, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Cheeks macules
      const spots = [
        { x: w * 0.35, y: h * 0.52, r: 12 },
        { x: w * 0.38, y: h * 0.55, r: 8 },
        { x: w * 0.65, y: h * 0.51, r: 14 },
        { x: w * 0.62, y: h * 0.56, r: 9 },
        { x: w * 0.48, y: h * 0.32, r: 10 },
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

    // 5. Dryness & flaking micro-stippling (when hydration < 45 or barrier < 40)
    if (state.hydration < 45 || state.barrierHealth < 40) {
      const drySeverity = (45 - Math.min(45, state.hydration)) / 45;
      ctx.fillStyle = `rgba(255, 255, 255, ${drySeverity * 0.35})`;

      // Chalky dry patches on temples and chin
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.72, 35, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stippling dots
      const flakeCount = Math.floor(drySeverity * 80);
      ctx.fillStyle = `rgba(255, 255, 255, ${drySeverity * 0.45})`;
      for (let i = 0; i < flakeCount; i++) {
        const fx = w * 0.28 + ((i * 37) % (w * 0.44));
        const fy = h * 0.45 + ((i * 47) % (h * 0.32));
        ctx.fillRect(fx, fy, 2, 2);
      }
    }

    if (skinTextureRef.current) {
      skinTextureRef.current.needsUpdate = true;
    }
  }, []);

  // Main Three.js Scene Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 420;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0.1, 3.2);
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

    // 3. Studio Environment Map (RoomEnvironment as per skill)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Procedural Canvas Texture for Skin
    const skinCanvas = document.createElement('canvas');
    skinCanvas.width = 1024;
    skinCanvas.height = 1024;
    skinCanvasRef.current = skinCanvas;

    const skinTexture = new THREE.CanvasTexture(skinCanvas);
    skinTexture.colorSpace = THREE.SRGBColorSpace;
    skinTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    skinTextureRef.current = skinTexture;

    // 5. Studio 3-Point Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.2);
    keyLight.position.set(2.5, 3.5, 3.0);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight(0xdff0fa, 0x334155, 1.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.5);
    rimLight.position.set(-2.8, 2.0, -2.5);
    scene.add(rimLight);

    // 6. Build Composite 3D Head Group (3-12 parts)
    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;
    scene.add(headGroup);

    // Face Material (PBR MeshPhysicalMaterial for biological skin with clearcoat & roughness)
    const faceMaterial = new THREE.MeshPhysicalMaterial({
      map: skinTexture,
      roughness: 0.52,
      metalness: 0.0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
      reflectivity: 0.45,
    });
    faceMaterialRef.current = faceMaterial;

    // (1) Main Head / Face Geometry (Primary silhouette)
    const headGeom = new THREE.SphereGeometry(0.85, 48, 48);
    // Sculpt sphere into a contoured facial shape
    const pos = headGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Jaw tapering towards chin
      if (y < 0) {
        const factor = 1.0 + y * 0.35;
        x *= factor;
        // Chin projection
        if (z > 0 && y < -0.45) {
          z += 0.08 * (1 + y);
        }
      }
      // Forehead roundness
      if (y > 0.3 && z > 0) {
        z += 0.05 * (y - 0.3);
      }
      // Cheekbone subtle definition
      if (y > -0.2 && y < 0.25 && z > 0.4) {
        x *= 1.06;
      }

      pos.setXYZ(i, x, y, z);
    }
    headGeom.computeVertexNormals();
    const headMesh = new THREE.Mesh(headGeom, faceMaterial);
    headMesh.castShadow = !isSoftwareGl;
    headMesh.receiveShadow = !isSoftwareGl;
    headMesh.position.set(0, 0.15, 0);
    headGroup.add(headMesh);

    // (2) Neck and Bust Pedestal (Secondary read)
    const neckGeom = new THREE.CylinderGeometry(0.38, 0.52, 0.8, 32);
    const neckMesh = new THREE.Mesh(neckGeom, faceMaterial);
    neckMesh.position.set(0, -0.65, -0.05);
    neckMesh.castShadow = !isSoftwareGl;
    headGroup.add(neckMesh);

    const bustGeom = new THREE.CylinderGeometry(0.55, 0.95, 0.45, 32);
    const bustMat = new THREE.MeshStandardMaterial({
      color: 0x0b2b4a, // Signature dark blue
      roughness: 0.4,
      metalness: 0.1,
    });
    const bustMesh = new THREE.Mesh(bustGeom, bustMat);
    bustMesh.position.set(0, -1.05, -0.05);
    bustMesh.castShadow = !isSoftwareGl;
    headGroup.add(bustMesh);

    // (3) Nose (Cartilage & rounded tip)
    const noseGeom = new THREE.ConeGeometry(0.12, 0.32, 16);
    noseGeom.rotateX(Math.PI * 0.42);
    const noseMesh = new THREE.Mesh(noseGeom, faceMaterial);
    noseMesh.position.set(0, 0.16, 0.82);
    headGroup.add(noseMesh);

    // (4) Eyes (Sclera, iris, pupils, eyelids)
    const eyeGeom = new THREE.SphereGeometry(0.11, 24, 24);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
    const irisGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20);
    irisGeom.rotateX(Math.PI / 2);
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.2 }); // Deep cosmetic blue iris
    const pupilGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.045, 16);
    pupilGeom.rotateX(Math.PI / 2);
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

    [-0.32, 0.32].forEach((xOffset) => {
      const eyeGroup = new THREE.Group();
      const sclera = new THREE.Mesh(eyeGeom, eyeMat);
      const iris = new THREE.Mesh(irisGeom, irisMat);
      iris.position.set(0, 0, 0.095);
      const pupil = new THREE.Mesh(pupilGeom, pupilMat);
      pupil.position.set(0, 0, 0.1);

      eyeGroup.add(sclera, iris, pupil);
      eyeGroup.position.set(xOffset, 0.26, 0.68);
      headGroup.add(eyeGroup);

      // Subtle stylish arched eyebrows
      const browGeom = new THREE.BoxGeometry(0.24, 0.035, 0.04);
      const browMat = new THREE.MeshStandardMaterial({ color: 0x3d271d, roughness: 0.8 });
      const browMesh = new THREE.Mesh(browGeom, browMat);
      browMesh.position.set(xOffset, 0.42, 0.74);
      browMesh.rotation.z = xOffset > 0 ? -0.12 : 0.12;
      browMesh.rotation.y = xOffset > 0 ? -0.15 : 0.15;
      headGroup.add(browMesh);
    });

    // (5) Defined Lips
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xd9777f,
      roughness: 0.35,
      metalness: 0.05,
    });
    const upperLipGeom = new THREE.CapsuleGeometry(0.05, 0.24, 8, 16);
    upperLipGeom.rotateZ(Math.PI / 2);
    const upperLip = new THREE.Mesh(upperLipGeom, lipMat);
    upperLip.position.set(0, -0.17, 0.76);
    upperLip.scale.set(1.0, 0.7, 0.7);

    const lowerLipGeom = new THREE.CapsuleGeometry(0.065, 0.22, 8, 16);
    lowerLipGeom.rotateZ(Math.PI / 2);
    const lowerLip = new THREE.Mesh(lowerLipGeom, lipMat);
    lowerLip.position.set(0, -0.25, 0.74);
    lowerLip.scale.set(1.0, 0.85, 0.7);

    headGroup.add(upperLip, lowerLip);

    // (6) Stylized Hair / Aesthetic Headband
    // Chic derm-spa headband that frames the face cleanly without covering skin
    const headbandGeom = new THREE.TorusGeometry(0.86, 0.09, 16, 48);
    headbandGeom.rotateX(Math.PI / 2.3);
    const headbandMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, // Signature sky blue
      roughness: 0.3,
      metalness: 0.2,
    });
    const headbandMesh = new THREE.Mesh(headbandGeom, headbandMat);
    headbandMesh.position.set(0, 0.42, 0.05);
    headGroup.add(headbandMesh);

    // Hair volume behind headband
    const hairGeom = new THREE.SphereGeometry(0.87, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x241813,
      roughness: 0.85,
    });
    const hairMesh = new THREE.Mesh(hairGeom, hairMat);
    hairMesh.position.set(0, 0.25, -0.05);
    hairMesh.rotation.x = -0.3;
    headGroup.add(hairMesh);

    // (7) Ears (Left & Right)
    [-0.85, 0.85].forEach((xSide) => {
      const earGeom = new THREE.CapsuleGeometry(0.09, 0.22, 8, 16);
      const earMesh = new THREE.Mesh(earGeom, faceMaterial);
      earMesh.position.set(xSide, 0.16, -0.05);
      earMesh.rotation.z = xSide > 0 ? -0.15 : 0.15;
      headGroup.add(earMesh);
    });

    // (8) 3D Acne Pimple Meshes (Scaled dynamically based on blemishes state)
    const pimpleMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.4,
    });
    const pimplePositions = [
      new THREE.Vector3(-0.25, -0.05, 0.76), // Left cheek
      new THREE.Vector3(-0.35, 0.02, 0.70),  // Mid left cheek
      new THREE.Vector3(0.28, -0.08, 0.75),  // Right cheek
      new THREE.Vector3(0.38, 0.05, 0.68),   // Mid right cheek
      new THREE.Vector3(0.0, -0.42, 0.68),   // Chin
      new THREE.Vector3(-0.12, -0.38, 0.65), // Chin side
      new THREE.Vector3(0.15, 0.52, 0.68),   // Forehead right
      new THREE.Vector3(-0.18, 0.48, 0.70),  // Forehead left
    ];

    pimpleMeshesRef.current = [];
    pimplePositions.forEach((posVec) => {
      const pGeom = new THREE.SphereGeometry(0.035, 12, 12);
      const pMesh = new THREE.Mesh(pGeom, pimpleMat);
      pMesh.position.copy(posVec);
      pMesh.scale.set(0.001, 0.001, 0.001); // starts invisible
      headGroup.add(pMesh);
      pimpleMeshesRef.current.push(pMesh);
    });

    // (9) Soft Contact Shadow Plane Grounding (as per skill)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const radGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
      radGrad.addColorStop(0, 'rgba(11, 43, 74, 0.45)');
      radGrad.addColorStop(0.5, 'rgba(11, 43, 74, 0.18)');
      radGrad.addColorStop(1, 'rgba(11, 43, 74, 0)');
      sCtx.fillStyle = radGrad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.28;
    scene.add(shadowPlane);

    // (10) Floating Particle System
    const particleCount = 45;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pVelocities = new Float32Array(particleCount * 3);
    const pAlphas = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = 0;
      pPositions[i * 3 + 1] = -10; // offscreen
      pPositions[i * 3 + 2] = 0;
      pVelocities[i * 3] = 0;
      pVelocities[i * 3 + 1] = 0;
      pVelocities[i * 3 + 2] = 0;
      pAlphas[i] = 0;
    }

    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));

    // Particle sprite texture (smooth circle)
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      const pGrad = pCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
      pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      pGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
      pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      pCtx.fillStyle = pGrad;
      pCtx.fillRect(0, 0, 64, 64);
    }
    const pTex = new THREE.CanvasTexture(pCanvas);

    const pMat = new THREE.PointsMaterial({
      size: 0.12,
      map: pTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const pPoints = new THREE.Points(pGeo, pMat);
    scene.add(pPoints);

    particlesRef.current = {
      points: pPoints,
      geometry: pGeo,
      material: pMat,
      positions: pPositions,
      velocities: pVelocities,
      alphas: pAlphas,
      active: false,
    };

    // Initial render & skin canvas draw
    updateSkinCanvas(skinState);

    // 7. Render Animation Loop (Paced for Software-WebGL as per skill)
    let animationFrameId = 0;
    let lastTime = performance.now();

    function renderLoop() {
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      // Smooth camera distance interpolation (exponential damping)
      currentCamDistRef.current = THREE.MathUtils.damp(
        currentCamDistRef.current,
        targetCamDistRef.current,
        8.0,
        delta
      );
      if (cameraRef.current) {
        cameraRef.current.position.z = currentCamDistRef.current;
      }

      // Smooth rotation interpolation
      _currentRot.x = THREE.MathUtils.damp(_currentRot.x, _targetRot.x, 8.0, delta);
      _currentRot.y = THREE.MathUtils.damp(_currentRot.y, _targetRot.y, 8.0, delta);

      if (headGroupRef.current) {
        headGroupRef.current.rotation.y = _currentRot.x;
        headGroupRef.current.rotation.x = _currentRot.y;
      }

      // Smooth skin state transition towards current targets
      const cur = currentSkinRef.current;
      const target = skinState;
      let stateChanged = false;

      const lerpSpeed = 4.0;
      const keys: (keyof SkinState)[] = ['hydration', 'irritation', 'blemishes', 'hyperpigmentation', 'oiliness', 'barrierHealth'];
      keys.forEach((k) => {
        const diff = target[k] - cur[k];
        if (Math.abs(diff) > 0.4) {
          cur[k] = THREE.MathUtils.damp(cur[k], target[k], lerpSpeed, delta);
          stateChanged = true;
        } else {
          cur[k] = target[k];
        }
      });

      if (stateChanged) {
        updateSkinCanvas(cur);

        // Update material PBR properties on the fly
        if (faceMaterialRef.current) {
          // High oiliness = lower roughness, higher clearcoat
          const oilRatio = cur.oiliness / 100;
          const dryRatio = Math.max(0, (40 - cur.hydration) / 40);

          faceMaterialRef.current.roughness = THREE.MathUtils.lerp(0.55, 0.18, oilRatio) + (dryRatio * 0.28);
          faceMaterialRef.current.clearcoat = THREE.MathUtils.lerp(0.15, 0.85, oilRatio);
          faceMaterialRef.current.clearcoatRoughness = THREE.MathUtils.lerp(0.4, 0.15, oilRatio);
        }

        // Scale acne bump meshes based on current blemishes
        const blemishScale = Math.max(0, (cur.blemishes - 15) / 85);
        pimpleMeshesRef.current.forEach((mesh, idx) => {
          const individualScale = Math.min(1.0, blemishScale * (0.8 + ((idx * 3) % 4) * 0.15));
          mesh.scale.setScalar(Math.max(0.001, individualScale));
        });
      }

      // Animate particles
      const p = particlesRef.current;
      if (p && p.active) {
        let hasActive = false;
        const count = p.positions.length / 3;

        for (let i = 0; i < count; i++) {
          if (p.alphas[i] > 0.02) {
            hasActive = true;
            p.positions[i * 3] += p.velocities[i * 3];
            p.positions[i * 3 + 1] += p.velocities[i * 3 + 1];
            p.positions[i * 3 + 2] += p.velocities[i * 3 + 2];
            p.alphas[i] -= delta * 0.9;
          } else {
            p.positions[i * 3 + 1] = -10; // offscreen
          }
        }

        p.geometry.attributes.position.needsUpdate = true;
        p.material.opacity = Math.max(0, THREE.MathUtils.lerp(0, 0.85, p.alphas[0]));
        if (!hasActive) p.active = false;
      }

      // Render
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    }

    animationFrameId = requestAnimationFrame(renderLoop);

    // 8. Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      headGeom.dispose();
      faceMaterial.dispose();
      skinTexture.dispose();
    };
  }, [updateSkinCanvas, skinState]);

  // Touch and Mouse Interaction Handlers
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

    // Update target rotation with smooth limits
    _targetRot.x += dx * 0.009;
    _targetRot.y = Math.max(-0.45, Math.min(0.45, _targetRot.y + dy * 0.007));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    targetCamDistRef.current = Math.max(2.1, Math.min(4.8, targetCamDistRef.current + e.deltaY * 0.0025));
  };

  // Touch pinch to zoom support
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchStartDistRef.current = Math.sqrt(dx * dx + dy * dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchStartDistRef.current > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.sqrt(dx * dx + dy * dy);
      const pinchDelta = (touchStartDistRef.current - currentDist) * 0.006;
      targetCamDistRef.current = Math.max(2.1, Math.min(4.8, targetCamDistRef.current + pinchDelta));
      touchStartDistRef.current = currentDist;
    }
  };

  // Camera presets
  const applyPreset = (preset: 'frente' | 'izq' | 'der' | 'zoom') => {
    setCameraPreset(preset);
    if (preset === 'frente') {
      _targetRot.set(0, 0);
      targetCamDistRef.current = 3.2;
    } else if (preset === 'izq') {
      _targetRot.set(-0.75, 0);
      targetCamDistRef.current = 3.0;
    } else if (preset === 'der') {
      _targetRot.set(0.75, 0);
      targetCamDistRef.current = 3.0;
    } else if (preset === 'zoom') {
      _targetRot.set(0, 0.05);
      targetCamDistRef.current = 2.25;
    }
  };

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${className}`}>
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      />

      {/* Floating 3D Interaction Hints & Presets Overlay */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10 pointer-events-auto">
        <button
          onClick={() => applyPreset('frente')}
          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all border ${
            cameraPreset === 'frente'
              ? 'bg-[#0B2B4A] text-white border-[#0B2B4A] shadow-sm'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-slate-200'
          }`}
          title="Vista frontal"
        >
          Frente
        </button>
        <button
          onClick={() => applyPreset('izq')}
          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all border ${
            cameraPreset === 'izq'
              ? 'bg-[#0B2B4A] text-white border-[#0B2B4A] shadow-sm'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-slate-200'
          }`}
          title="Perfil izquierdo"
        >
          Perfil Izq
        </button>
        <button
          onClick={() => applyPreset('der')}
          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all border ${
            cameraPreset === 'der'
              ? 'bg-[#0B2B4A] text-white border-[#0B2B4A] shadow-sm'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-slate-200'
          }`}
          title="Perfil derecho"
        >
          Perfil Der
        </button>
        <button
          onClick={() => applyPreset('zoom')}
          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all border flex items-center gap-1 ${
            cameraPreset === 'zoom'
              ? 'bg-[#0EA5E9] text-white border-[#0EA5E9] shadow-sm'
              : 'bg-white/90 text-slate-700 hover:bg-slate-100 border-slate-200'
          }`}
          title="Acercar piel"
        >
          <ZoomIn className="w-3.5 h-3.5" />
          Zoom
        </button>
      </div>

      {/* Manual Zoom Controls (Top right) */}
      <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/90 border border-slate-200 rounded-lg p-1 shadow-xs z-10 pointer-events-auto">
        <button
          onClick={() => {
            targetCamDistRef.current = Math.max(2.1, targetCamDistRef.current - 0.35);
          }}
          className="p-1 hover:bg-slate-100 rounded text-slate-700"
          title="Acercar (+)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            targetCamDistRef.current = Math.min(4.8, targetCamDistRef.current + 0.35);
          }}
          className="p-1 hover:bg-slate-100 rounded text-slate-700"
          title="Alejar (-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
      </div>

      {/* Tactile drag hint at bottom of viewport */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 bg-slate-900/60 text-white/90 rounded-full text-[11px] font-medium pointer-events-none backdrop-blur-xs">
        <Rotate3D className="w-3.5 h-3.5 text-[#0EA5E9]" />
        <span>Arrastra con dedo o ratón para rotar 360°</span>
      </div>
    </div>
  );
};
