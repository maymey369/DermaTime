/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { SkinState } from '../data/skincareData';
import { SkinEvolutionState } from '../utils/skinEvolution';
import { createGlowSpriteTexture } from '../utils/proceduralTextures';

export type SpiritMood = 'neutral' | 'happy' | 'worried' | 'surprised';

export const BLOOM_LAYER = 1;

const _spiritWorldPos = new THREE.Vector3();

export interface SkinSpiritRig {
  rootGroup: THREE.Group;
  loupeGroup: THREE.Group;
  hitTargetMesh: THREE.Mesh;
  updateSkinState: (state: SkinState, evolution?: SkinEvolutionState) => void;
  setMood: (mood: SpiritMood, durationSec?: number) => void;
  triggerSparkleBurst: () => void;
  setAnalysisMode: (enabled: boolean) => void;
  setLoupePointer: (ndcX: number, ndcY: number) => void;
  setLookTarget: (worldPos: THREE.Vector3 | null) => void;
  setEraLighting: (eraId: string) => void;
  update: (timeSec: number, deltaSec: number, reducedMotion?: boolean) => void;
  dispose: () => void;
}

interface SpiritRigOptions {
  castShadow: boolean;
  maxAnisotropy: number;
  isSoftwareGl?: boolean;
  isLowQuality?: boolean;
  isMobile?: boolean;
  sharedGlowTexture?: THREE.Texture;
}

/**
 * Builds the floating Dermatological Skin Spirit with a pearlescent aquatic-gel
 * MeshPhysicalMaterial, custom view-dependent Fresnel + surface sparkle shader,
 * soft inner luminous core, organic ascending magical particles, and a 3D loupe.
 */
export function createSkinSpiritRig(options: SpiritRigOptions): SkinSpiritRig {
  const {
    castShadow,
    maxAnisotropy,
    isSoftwareGl = false,
    isLowQuality = false,
    isMobile = false,
    sharedGlowTexture,
  } = options;

  const rootGroup = new THREE.Group();
  const bodyPivot = new THREE.Group();
  rootGroup.add(bodyPivot);

  const ownsGlowTex = !sharedGlowTexture;
  const glowTex = sharedGlowTexture ?? createGlowSpriteTexture(128);

  // Soft hover shadow & magical reflection pool projected on the pedestal
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.18, 32), shadowDiscMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, -0.255, 0);
  shadowDisc.raycast = () => {};
  rootGroup.add(shadowDisc);

  const causticPoolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const causticPool = new THREE.Mesh(new THREE.CircleGeometry(0.23, 32), causticPoolMat);
  causticPool.rotation.x = -Math.PI / 2;
  causticPool.position.set(0, -0.253, 0);
  causticPool.raycast = () => {};
  rootGroup.add(causticPool);

  // Subtle local spirit aura light aimed onto the pedestal below (never washing out the face)
  const spiritPointLight = new THREE.PointLight(0x8be4ff, isLowQuality ? 0.16 : 0.24, 1.25, 2);
  spiritPointLight.position.set(0, -0.1, 0.08);
  rootGroup.add(spiritPointLight);

  // --- 1. DYNAMIC DERMATOLOGICAL SKIN TEXTURE (1024x1024 CanvasTexture) ---
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 1024;
  skinCanvas.height = 1024;

  const skinTexture = new THREE.CanvasTexture(skinCanvas);
  skinTexture.colorSpace = THREE.SRGBColorSpace;
  skinTexture.anisotropy = maxAnisotropy;
  skinTexture.wrapS = THREE.ClampToEdgeWrapping;
  skinTexture.wrapT = THREE.ClampToEdgeWrapping;

  const spiritShaderUniforms = {
    uTime: { value: 0 },
    uGlowBoost: { value: 1.0 },
    uIceColor: { value: new THREE.Color(0x67d4ff) },
    uLavenderColor: { value: new THREE.Color(0xb79cff) },
  };

  const canUseTransmission = !isSoftwareGl && !isLowQuality;

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    map: skinTexture,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    transmission: canUseTransmission ? 0.22 : 0.0,
    transparent: true,
    opacity: canUseTransmission ? 0.96 : 0.94,
    thickness: 0.45,
    ior: 1.36,
    attenuationColor: new THREE.Color(0x7dd3fc),
    attenuationDistance: 0.85,
    sheen: 0.55,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color(0xcbe8ff),
    iridescence: 0.58,
    iridescenceIOR: 1.33,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 500,
    envMapIntensity: 0.62,
  });

  // Custom view-dependent Fresnel + subtle surface micro-sparkles via onBeforeCompile
  bodyMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = spiritShaderUniforms.uTime;
    shader.uniforms.uGlowBoost = spiritShaderUniforms.uGlowBoost;
    shader.uniforms.uIceColor = spiritShaderUniforms.uIceColor;
    shader.uniforms.uLavenderColor = spiritShaderUniforms.uLavenderColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSpiritLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSpiritLocalPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uGlowBoost;
        uniform vec3 uIceColor;
        uniform vec3 uLavenderColor;
        varying vec3 vSpiritLocalPos;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 spiritViewDir = normalize( vViewPosition );
        float ndotv = clamp( abs( dot( normal, spiritViewDir ) ), 0.0, 1.0 );
        float fresnel = pow( 1.0 - ndotv, 2.7 );
        float tintMix = 0.5 + 0.5 * sin( vSpiritLocalPos.y * 10.0 + uTime * 1.1 + vSpiritLocalPos.x * 5.0 );
        vec3 rimHue = mix( uIceColor, uLavenderColor, tintMix * 0.55 );

        // Keep center face 100% sharp and legible while giving outer rim a crisp aquatic glow
        float centerClearMask = smoothstep( 0.26, 0.82, 1.0 - ndotv );
        totalEmissiveRadiance += rimHue * fresnel * ( 0.38 * uGlowBoost ) * centerClearMask;

        // Delicate crystalline surface micro-sparkles along grazing angles
        vec3 sparkleCell = floor( vSpiritLocalPos * 40.0 );
        float sparkleSeed = fract( sin( dot( sparkleCell, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );
        float twinkle = pow( max( 0.0, sin( uTime * 2.5 + sparkleSeed * 25.0 ) ), 9.0 );
        float sparkleMask = step( 0.945, sparkleSeed ) * twinkle * ( 0.25 + 0.75 * fresnel );
        totalEmissiveRadiance += vec3( 0.85, 0.96, 1.0 ) * sparkleMask * 0.72 * uGlowBoost;`
      );
  };

  // --- 2. SCULPTED ORGANIC CLOUD-DROPLET BODY ---
  // phiStart = -Math.PI / 2 aligns +Z (front face) directly to texture u = 0.5
  const baseRadius = 0.22;
  const bodyGeom = new THREE.SphereGeometry(baseRadius, 52, 42, -Math.PI / 2, Math.PI * 2);
  const posAttr = bodyGeom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const nx = v.x / baseRadius;
    const ny = v.y / baseRadius;
    const nz = v.z / baseRadius;

    // Pear/droplet silhouette: cozy plump lower cheeks, soft tapered crown
    const taperXZ = ny > 0 ? 1.0 - Math.pow(ny, 1.45) * 0.24 : 1.0 + Math.pow(-ny, 0.9) * 0.14;
    let x = v.x * taperXZ * 1.06;
    let z = v.z * taperXZ * 0.94;
    let y = v.y * 1.08;

    // Soft flattened cushion base
    if (ny < -0.58) {
      const flat = (ny + 0.58) / -0.42;
      y += flat * 0.032;
      x *= 1 + flat * 0.04;
      z *= 1 + flat * 0.04;
    }

    // Gentle cheek plumpness on lower front sides
    if (nz > 0.15 && ny < 0.18 && ny > -0.62) {
      const cheekFactor = Math.sin(Math.abs(nx) * Math.PI) * Math.max(0, nz) * (1 - Math.abs(ny + 0.16));
      z += cheekFactor * 0.014;
      x += Math.sign(nx) * cheekFactor * 0.01;
    }

    // Subtle organic cloud-like crown curl & gentle asymmetrical softness
    if (ny > 0.65) {
      const crown = (ny - 0.65) / 0.35;
      const curl = Math.pow(crown, 1.6);
      y += curl * 0.036;
      x += curl * 0.018;
      z -= curl * 0.014;
    }

    // Subtle organic surface undulation away from front face center
    const frontMask = 1 - Math.max(0, nz) * Math.exp(-(nx * nx + ny * ny) * 3.5);
    const ripple =
      (Math.sin(nx * 4.2 + ny * 3.1) * 0.004 + Math.cos(nz * 4.5 - ny * 2.8) * 0.003) * frontMask;
    x += nx * ripple;
    y += ny * ripple;
    z += nz * ripple;

    posAttr.setXYZ(i, x, y, z);
  }
  bodyGeom.computeVertexNormals();

  const bodyMesh = new THREE.Mesh(bodyGeom, bodyMaterial);
  bodyMesh.castShadow = castShadow;
  bodyMesh.receiveShadow = true;
  bodyPivot.add(bodyMesh);

  // Soft interior luminous pearl-aqua core (visible subtly through transmissive gel exterior)
  const innerCoreMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: spiritShaderUniforms.uTime,
      uGlowBoost: spiritShaderUniforms.uGlowBoost,
      uColorCore: { value: new THREE.Color(0x9be7ff) },
      uColorRim: { value: new THREE.Color(0xb79cff) },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vNormalView = normalize( normalMatrix * normal );
        vec4 mvPos = modelViewMatrix * vec4( position, 1.0 );
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGlowBoost;
      uniform vec3 uColorCore;
      uniform vec3 uColorRim;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float facing = clamp( dot( normalize( vNormalView ), normalize( vViewPos ) ), 0.0, 1.0 );
        float pulse = 0.88 + 0.12 * sin( uTime * 2.1 );
        vec3 col = mix( uColorRim, uColorCore, facing );
        float alpha = pow( facing, 1.45 ) * 0.22 * uGlowBoost * pulse;
        gl_FragColor = vec4( col * ( 0.72 * uGlowBoost ), alpha );
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerCoreMesh = new THREE.Mesh(bodyGeom, innerCoreMat);
  innerCoreMesh.scale.setScalar(0.64);
  innerCoreMesh.position.y = -0.01;
  bodyPivot.add(innerCoreMesh);

  // Concentric soft Fresnel aura veil hugging the sculpted 3D silhouette (selective bloom edge only)
  const auraShellMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: spiritShaderUniforms.uTime,
      uGlowBoost: spiritShaderUniforms.uGlowBoost,
      uIceColor: { value: new THREE.Color(0x7dd3fc) },
      uLavenderColor: { value: new THREE.Color(0xc4b5fd) },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormalView = normalize( normalMatrix * normal );
        vec4 mvPos = modelViewMatrix * vec4( position, 1.0 );
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGlowBoost;
      uniform vec3 uIceColor;
      uniform vec3 uLavenderColor;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        float ndotv = clamp( dot( normalize( vNormalView ), normalize( vViewPos ) ), 0.0, 1.0 );
        float edgeGlow = pow( 1.0 - ndotv, 2.9 ) * smoothstep( 0.04, 0.34, ndotv );
        float centerClear = smoothstep( 0.24, 0.75, 1.0 - ndotv );
        float wave = 0.5 + 0.5 * sin( vLocalPos.y * 8.0 - uTime * 1.4 );
        vec3 col = mix( uIceColor, uLavenderColor, wave * 0.45 );
        float pulse = 0.9 + 0.1 * sin( uTime * 2.2 );
        float alpha = edgeGlow * centerClear * 0.34 * uGlowBoost * pulse;
        gl_FragColor = vec4( col * ( 0.85 * uGlowBoost ), alpha );
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const auraShellMesh = new THREE.Mesh(bodyGeom, auraShellMat);
  auraShellMesh.scale.setScalar(1.045);
  auraShellMesh.layers.enable(BLOOM_LAYER);
  auraShellMesh.raycast = () => {};
  bodyPivot.add(auraShellMesh);

  // Integrated soft side droplet nubs (tucked organically like tiny soft fins, zero rigid limbs)
  const nubGeom = new THREE.SphereGeometry(0.048, 20, 16);
  nubGeom.scale(0.75, 1.1, 0.85);
  const sideNubs: { mesh: THREE.Mesh; side: number }[] = [];
  [-1, 1].forEach((side) => {
    const nub = new THREE.Mesh(nubGeom, bodyMaterial);
    nub.position.set(side * 0.215, -0.055, -0.01);
    nub.rotation.z = side * -0.45;
    nub.rotation.y = side * 0.2;
    nub.castShadow = castShadow;
    bodyPivot.add(nub);
    sideNubs.push({ mesh: nub, side });
  });

  // Soft crown dewdrop curl tip (adds unmistakable cute spirit charm)
  const crownTipGeom = new THREE.SphereGeometry(0.055, 22, 18);
  crownTipGeom.scale(0.95, 1.25, 0.9);
  const crownTip = new THREE.Mesh(crownTipGeom, bodyMaterial);
  crownTip.position.set(0.022, 0.255, -0.018);
  crownTip.rotation.z = -0.32;
  crownTip.castShadow = castShadow;
  bodyPivot.add(crownTip);

  // --- 3. EXPRESSIVE EYES, CATCHLIGHTS, EYELIDS & MOUTH ---
  const faceGroup = new THREE.Group();
  bodyPivot.add(faceGroup);

  const eyeDarkMat = new THREE.MeshPhysicalMaterial({
    color: 0x22162e,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4ff,
    roughness: 0.35,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xdbeafe),
    clearcoat: 0.45,
  });

  interface EyeRig {
    eyeGroup: THREE.Group;
    irisOrb: THREE.Mesh;
    pupilAnchor: THREE.Group;
    upperLid: THREE.Mesh;
    happyArc: THREE.Mesh;
    side: number;
  }

  const eyes: EyeRig[] = [];
  const eyeY = 0.025;
  const eyeZ = 0.194;
  const eyeXOffset = 0.072;

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeXOffset, eyeY, eyeZ);
    eyeGroup.rotation.y = side * 0.22;
    eyeGroup.rotation.x = -0.04;

    const irisGeom = new THREE.SphereGeometry(0.036, 24, 20);
    irisGeom.scale(0.86, 1.12, 0.45);
    const irisOrb = new THREE.Mesh(irisGeom, eyeDarkMat);
    eyeGroup.add(irisOrb);

    const pupilAnchor = new THREE.Group();
    const bigSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 12, 10), catchlightMat);
    bigSparkle.scale.set(1, 1.05, 0.45);
    bigSparkle.position.set(-0.01, 0.013, 0.0155);

    const miniSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 8), catchlightMat);
    miniSparkle.scale.set(1, 1, 0.45);
    miniSparkle.position.set(0.011, -0.012, 0.015);

    pupilAnchor.add(bigSparkle, miniSparkle);
    eyeGroup.add(pupilAnchor);

    const lidGeom = new THREE.SphereGeometry(0.0385, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
    lidGeom.scale(0.92, 1.15, 0.52);
    const upperLid = new THREE.Mesh(lidGeom, eyelidMat);
    upperLid.rotation.x = -Math.PI * 0.62;
    eyeGroup.add(upperLid);

    const happyArcGeom = new THREE.TorusGeometry(0.024, 0.0058, 10, 20, Math.PI * 0.85);
    const happyArc = new THREE.Mesh(happyArcGeom, eyeDarkMat);
    happyArc.rotation.z = Math.PI * 0.075;
    happyArc.position.set(0, -0.004, 0.014);
    happyArc.visible = false;
    eyeGroup.add(happyArc);

    faceGroup.add(eyeGroup);
    eyes.push({ eyeGroup, irisOrb, pupilAnchor, upperLid, happyArc, side });
  });

  // Cute small sculpted mouth variants
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0xbf5572,
    roughness: 0.3,
  });

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.036, 0.214);
  faceGroup.add(mouthGroup);

  const neutralMouthGeom = new THREE.TorusGeometry(0.016, 0.004, 10, 18, Math.PI * 0.78);
  const neutralMouth = new THREE.Mesh(neutralMouthGeom, mouthMat);
  neutralMouth.rotation.z = Math.PI + Math.PI * 0.11;
  mouthGroup.add(neutralMouth);

  const happyMouth = new THREE.Group();
  const happyMouthGeom = new THREE.SphereGeometry(0.018, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  happyMouthGeom.scale(1.15, 0.95, 0.55);
  const happyMouthMesh = new THREE.Mesh(happyMouthGeom, mouthMat);
  happyMouth.add(happyMouthMesh);
  happyMouth.visible = false;
  mouthGroup.add(happyMouth);

  const worriedMouthGeom = new THREE.TorusGeometry(0.014, 0.0038, 10, 18, Math.PI * 0.75);
  const worriedMouth = new THREE.Mesh(worriedMouthGeom, mouthMat);
  worriedMouth.rotation.z = Math.PI * 0.125;
  worriedMouth.position.y = -0.01;
  worriedMouth.visible = false;
  mouthGroup.add(worriedMouth);

  const surprisedMouthGeom = new THREE.TorusGeometry(0.0095, 0.0036, 10, 18);
  const surprisedMouth = new THREE.Mesh(surprisedMouthGeom, mouthMat);
  surprisedMouth.position.y = -0.004;
  surprisedMouth.visible = false;
  mouthGroup.add(surprisedMouth);

  // --- 4. STYLIZED MICRO-DOT BLEMISHES (Gentle & Non-Gross) ---
  const blemishDots: THREE.Mesh[] = [];
  const blemishMat = new THREE.MeshStandardMaterial({
    color: 0xf47280,
    roughness: 0.44,
  });
  const blemishCoords: [number, number, number][] = [
    [-0.105, -0.025, 0.184],
    [0.112, -0.032, 0.18],
    [0.055, 0.092, 0.184],
    [-0.042, -0.088, 0.198],
  ];
  blemishCoords.forEach(([bx, by, bz]) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 12, 10), blemishMat);
    dot.scale.set(1, 1, 0.55);
    dot.position.set(bx, by, bz);
    dot.visible = false;
    bodyPivot.add(dot);
    blemishDots.push(dot);
  });

  // --- 5. SOFT FLOATING MAGICAL DEWDROP MOTES & RISING SPARKLE PARTICLES ---
  interface MoteData {
    mesh: THREE.Mesh;
    radius: number;
    speed: number;
    phase: number;
    baseY: number;
    bobAmp: number;
  }
  const motes: MoteData[] = [];
  const moteColors = [0x93e5ff, 0xd8b4fe, 0xf8fafc, 0xbae6fd];
  const moteGeom = new THREE.SphereGeometry(0.013, 12, 10);
  moteColors.forEach((col, idx) => {
    const mMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.82,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    });
    const mMesh = new THREE.Mesh(moteGeom, mMat);
    mMesh.scale.setScalar(0.68 + (idx % 2) * 0.3);
    mMesh.layers.enable(BLOOM_LAYER);
    mMesh.raycast = () => {};
    rootGroup.add(mMesh);
    motes.push({
      mesh: mMesh,
      radius: 0.31 + idx * 0.035,
      speed: 0.62 + idx * 0.14,
      phase: idx * (Math.PI * 0.5),
      baseY: -0.04 + idx * 0.055,
      bobAmp: 0.035 + idx * 0.008,
    });
  });

  // Ambient rising ice-blue, lavender, and pearlescent white sparkle motes
  const sparkleCount = isLowQuality ? 10 : isMobile ? 16 : 24;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleColors = new Float32Array(sparkleCount * 3);
  const sparkleMeta: {
    angle: number;
    radius: number;
    speedY: number;
    speedOrbit: number;
    life: number;
    burstOffset: number;
  }[] = [];

  const palette = [
    new THREE.Color(0x7dd3fc), // Ice blue
    new THREE.Color(0xc4b5fd), // Soft lavender
    new THREE.Color(0xeef6ff), // Pearlescent white
  ];

  for (let i = 0; i < sparkleCount; i++) {
    const ang = (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.4;
    const rad = 0.26 + Math.random() * 0.21;
    const life = Math.random();
    sparkleMeta.push({
      angle: ang,
      radius: rad,
      speedY: 0.16 + Math.random() * 0.15,
      speedOrbit: (0.28 + Math.random() * 0.3) * (i % 2 === 0 ? 1 : -1),
      life,
      burstOffset: 0.5 + Math.random() * 0.85,
    });

    const c = palette[i % palette.length];
    sparkleColors[i * 3] = c.r;
    sparkleColors[i * 3 + 1] = c.g;
    sparkleColors[i * 3 + 2] = c.b;

    sparklePositions[i * 3] = Math.cos(ang) * rad;
    sparklePositions[i * 3 + 1] = -0.18 + life * 0.54;
    sparklePositions[i * 3 + 2] = Math.sin(ang) * rad;
  }

  const sparkleGeom = new THREE.BufferGeometry();
  sparkleGeom.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  sparkleGeom.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));

  const sparkleMat = new THREE.PointsMaterial({
    size: isLowQuality ? 0.026 : 0.032,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sparklePoints = new THREE.Points(sparkleGeom, sparkleMat);
  sparklePoints.layers.enable(BLOOM_LAYER);
  sparklePoints.raycast = () => {};
  rootGroup.add(sparklePoints);

  // --- 6. SLEEK 3D SCIENTIFIC MAGNIFYING GLASS (LUPA) FOR ANALYSIS MODE ---
  const loupeGroup = new THREE.Group();
  loupeGroup.scale.setScalar(0.0001);
  loupeGroup.visible = false;

  const brassFrameMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.88,
    roughness: 0.2,
  });
  const handleWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c2d16,
    roughness: 0.45,
    metalness: 0.08,
  });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f7ff,
    transmission: isSoftwareGl ? 0 : 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 0.96,
    roughness: 0.04,
    ior: 1.48,
    thickness: 0.035,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const reticleMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });

  const rimRadius = 0.098;
  const loupeRim = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, 0.011, 16, 40), brassFrameMat);
  loupeRim.castShadow = castShadow;

  const innerBezel = new THREE.Mesh(new THREE.TorusGeometry(rimRadius - 0.009, 0.004, 12, 36), brassFrameMat);
  const glassLens = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius - 0.006, rimRadius - 0.006, 0.01, 32),
    lensGlassMat
  );
  glassLens.rotation.x = Math.PI / 2;

  const reticleRing = new THREE.Mesh(new THREE.RingGeometry(rimRadius - 0.022, rimRadius - 0.018, 32), reticleMat);
  reticleRing.position.z = 0.007;

  const handleAnchor = new THREE.Group();
  handleAnchor.rotation.z = -Math.PI * 0.22;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.032, 16), brassFrameMat);
  ferrule.position.y = -(rimRadius + 0.018);
  const woodGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.11, 8, 16), handleWoodMat);
  woodGrip.position.y = -(rimRadius + 0.09);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), brassFrameMat);
  pommel.position.y = -(rimRadius + 0.155);
  handleAnchor.add(ferrule, woodGrip, pommel);

  loupeGroup.add(loupeRim, innerBezel, glassLens, reticleRing, handleAnchor);
  rootGroup.add(loupeGroup);

  // --- 7. REACTIVE STATE & ANIMATION CONTROLLERS ---
  let currentSkinState: SkinState = {
    hydration: 65,
    irritation: 15,
    blemishes: 20,
    hyperpigmentation: 15,
    oiliness: 35,
    barrierHealth: 70,
  };

  let activeMood: SpiritMood = 'neutral';
  let moodOverrideTimer = 0;
  let isAnalysisMode = false;
  let analysisFactor = 0;

  let loupeTargetX = 0.05;
  let loupeTargetY = 0.02;
  let loupeCurrentX = 0.05;
  let loupeCurrentY = 0.02;

  let blinkTimer = 1.6;
  let nextBlinkDelay = 3.8;
  let blinkProgress = -1;

  let bounceImpulse = 0;
  let burstIntensity = 0;
  let currentGlowFactor = 1.0;
  let eraGlowScale = 1.0;
  let targetEraGlowScale = 1.0;

  const lookTargetWorld = new THREE.Vector3();
  let hasLookTarget = false;
  let lookTargetBlend = 0;
  let currentHeadYaw = 0;
  let currentHeadPitch = 0;
  let currentEyeTargetX = 0;
  let currentEyeTargetY = 0;

  const updateSkinState = (state: SkinState, evolution?: SkinEvolutionState) => {
    currentSkinState = { ...state };
    const ctx = skinCanvas.getContext('2d');
    if (!ctx) return;

    const w = skinCanvas.width;
    const h = skinCanvas.height;

    const hydNorm = THREE.MathUtils.clamp(state.hydration / 100, 0, 1);
    const irrNorm = THREE.MathUtils.clamp(state.irritation / 100, 0, 1);
    const oilNorm = THREE.MathUtils.clamp(state.oiliness / 100, 0, 1);
    const spotNorm = THREE.MathUtils.clamp(state.hyperpigmentation / 100, 0, 1);
    const blemishNorm = THREE.MathUtils.clamp(state.blemishes / 100, 0, 1);
    const barNorm = THREE.MathUtils.clamp(state.barrierHealth / 100, 0, 1);

    // Cumulative evolution normalized factors (persistent vs partially recoverable)
    const exp = evolution?.exposure;
    const uvNorm = THREE.MathUtils.clamp((exp?.cumulativeUV ?? 0) / 100, 0, 1);
    const oxNorm = THREE.MathUtils.clamp((exp?.oxidativeStress ?? 0) / 100, 0, 1);
    const toxNorm = THREE.MathUtils.clamp((exp?.toxicExposure ?? 0) / 100, 0, 1);
    const recIrrNorm = THREE.MathUtils.clamp((exp?.recurrentIrritation ?? 0) / 100, 0, 1);
    const barDmgNorm = THREE.MathUtils.clamp((exp?.barrierDamage ?? 0) / 100, 0, 1);
    const careNorm = THREE.MathUtils.clamp((exp?.protectiveCare ?? 0) / 100, 0, 1);

    const photoagingNorm = THREE.MathUtils.clamp(uvNorm * 0.65 + oxNorm * 0.35, 0, 1);
    const textureAlterNorm = THREE.MathUtils.clamp(
      barDmgNorm * 0.55 + photoagingNorm * 0.45 - careNorm * 0.18,
      0,
      1
    );
    const combinedIrrNorm = THREE.MathUtils.clamp(irrNorm * 0.72 + recIrrNorm * 0.45, 0, 1);

    // Balanced pearlescent cool-aqua-porcelain base + subtle photoaging/toxic undertone evolution
    const dryness = 1 - hydNorm;
    const dulling = Math.max(0, photoagingNorm * 0.65 + toxNorm * 0.5 - careNorm * 0.14);
    const rBase = Math.round(220 - dryness * 10 - dulling * 14);
    const gBase = Math.round(234 - dryness * 14 - dulling * 20);
    const bBase = Math.round(246 - dryness * 18 - dulling * 26);

    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.08, w * 0.5, h * 0.52, w * 0.65);
    bgGrad.addColorStop(0, `rgb(${Math.min(242, rBase + 10)}, ${Math.min(248, gBase + 8)}, ${Math.min(254, bBase + 6)})`);
    bgGrad.addColorStop(
      0.65,
      `rgb(${Math.max(162, rBase - 18)}, ${Math.max(178, gBase - 12)}, ${Math.max(196, bBase - 4)})`
    );
    bgGrad.addColorStop(
      1,
      `rgb(${Math.max(142, rBase - 36)}, ${Math.max(164, gBase - 22)}, ${Math.max(188, bBase - 10)})`
    );
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle ashy/devitalized pallor cue if repeated heavy-metal/radiation toxic exposure occurred
    if (toxNorm > 0.12) {
      const toxAlpha = Math.min(0.28, (toxNorm - 0.12) * 0.34);
      const toxVeil = ctx.createRadialGradient(w * 0.5, h * 0.54, w * 0.06, w * 0.5, h * 0.54, w * 0.24);
      toxVeil.addColorStop(0, `rgba(138, 146, 152, ${toxAlpha})`);
      toxVeil.addColorStop(1, 'rgba(138, 146, 152, 0)');
      ctx.fillStyle = toxVeil;
      ctx.fillRect(0, 0, w, h);
    }

    // Delicate pastel rose-pink cheek blush (deepens with acute + recurrent irritation)
    const blushBaseAlpha = 0.25 + combinedIrrNorm * 0.38;
    [
      { x: w * 0.415, y: h * 0.545 },
      { x: w * 0.585, y: h * 0.545 },
    ].forEach(({ x, y }) => {
      const blush = ctx.createRadialGradient(x, y, 6, x, y, w * 0.058);
      blush.addColorStop(0, `rgba(244, 128, 154, ${Math.min(0.76, blushBaseAlpha)})`);
      blush.addColorStop(0.6, `rgba(244, 152, 174, ${Math.min(0.38, blushBaseAlpha * 0.5)})`);
      blush.addColorStop(1, 'rgba(244, 152, 174, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(x, y, w * 0.058, 0, Math.PI * 2);
      ctx.fill();
    });

    // Rosy sensitivity flush when acute or recurrent irritation is elevated
    if (combinedIrrNorm > 0.12) {
      const flush = ctx.createRadialGradient(w * 0.5, h * 0.51, 14, w * 0.5, h * 0.52, w * 0.155);
      flush.addColorStop(0, `rgba(244, 96, 118, ${combinedIrrNorm * 0.36})`);
      flush.addColorStop(1, 'rgba(244, 96, 118, 0)');
      ctx.fillStyle = flush;
      ctx.fillRect(0, 0, w, h);
    }

    // Dryness & barrier deterioration cues
    if (hydNorm < 0.55 || barDmgNorm > 0.22) {
      const dryAlpha = Math.max(
        hydNorm < 0.55 ? ((0.55 - hydNorm) / 0.55) * 0.38 : 0,
        barDmgNorm > 0.22 ? (barDmgNorm - 0.22) * 0.34 : 0
      );
      ctx.fillStyle = `rgba(206, 198, 208, ${Math.min(0.42, dryAlpha)})`;
      const dryPatches = [
        [0.41, 0.59],
        [0.425, 0.605],
        [0.395, 0.575],
        [0.59, 0.59],
        [0.575, 0.605],
        [0.605, 0.575],
        [0.485, 0.37],
        [0.515, 0.365],
        [0.5, 0.39],
      ];
      dryPatches.forEach(([px, py], i) => {
        ctx.beginPath();
        ctx.ellipse(w * px, h * py, 7 + (i % 3) * 3, 3.5, (i * 0.7) % Math.PI, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Subtle surface texture alteration speckles from barrier/oxidative stress
    if (textureAlterNorm > 0.16) {
      const texAlpha = Math.min(0.28, (textureAlterNorm - 0.16) * 0.34);
      ctx.fillStyle = `rgba(148, 134, 152, ${texAlpha})`;
      const textureNodes: [number, number, number][] = [
        [0.435, 0.555, 2.2], [0.448, 0.572, 1.8], [0.418, 0.568, 2.0],
        [0.565, 0.555, 2.2], [0.552, 0.572, 1.8], [0.582, 0.568, 2.0],
        [0.482, 0.425, 2.1], [0.518, 0.425, 2.1], [0.502, 0.448, 1.9],
        [0.465, 0.582, 1.7], [0.535, 0.582, 1.7],
      ];
      textureNodes.forEach(([tx, ty, tr]) => {
        ctx.beginPath();
        ctx.arc(w * tx, h * ty, tr, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Delicate photoaging expression micro-lines (forehead + outer eye contour) when cumulative UV/oxidative stress builds
    if (photoagingNorm > 0.16) {
      const lineAlpha = Math.min(0.4, (photoagingNorm - 0.16) * 0.48);
      ctx.strokeStyle = `rgba(128, 108, 126, ${lineAlpha})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      // Fine forehead curves
      [0.395, 0.412].forEach((ly, idx) => {
        ctx.beginPath();
        ctx.moveTo(w * (0.455 + idx * 0.01), h * ly);
        ctx.quadraticCurveTo(w * 0.5, h * (ly - 0.008), w * (0.545 - idx * 0.01), h * ly);
        ctx.stroke();
      });
      // Soft outer corner expression arcs
      [-1, 1].forEach((side) => {
        const cx = w * (0.5 + side * 0.106);
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.485);
        ctx.quadraticCurveTo(cx + side * 12, h * 0.492, cx + side * 18, h * 0.478);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.502);
        ctx.quadraticCurveTo(cx + side * 11, h * 0.508, cx + side * 16, h * 0.504);
        ctx.stroke();
      });
    }

    // Oiliness T-zone specular cue
    if (oilNorm > 0.25) {
      const oilAlpha = ((oilNorm - 0.25) / 0.75) * 0.45;
      const tForehead = ctx.createRadialGradient(w * 0.5, h * 0.38, 6, w * 0.5, h * 0.38, w * 0.085);
      tForehead.addColorStop(0, `rgba(255, 255, 255, ${oilAlpha})`);
      tForehead.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = tForehead;
      ctx.fillRect(0, 0, w, h);

      const tBridge = ctx.createRadialGradient(w * 0.5, h * 0.485, 4, w * 0.5, h * 0.485, w * 0.042);
      tBridge.addColorStop(0, `rgba(255, 255, 255, ${oilAlpha * 0.92})`);
      tBridge.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = tBridge;
      ctx.fillRect(0, 0, w, h);
    }

    // Hyperpigmentation + persistent cumulative UV spots
    const combinedSpotIntensity = THREE.MathUtils.clamp(Math.max(spotNorm, uvNorm * 0.9), 0, 1);
    if (combinedSpotIntensity > 0.08) {
      const spotAlpha = Math.min(0.76, combinedSpotIntensity * 0.72);
      const freckles = [
        { x: 0.415, y: 0.495, r: 9 },
        { x: 0.43, y: 0.51, r: 7 },
        { x: 0.585, y: 0.495, r: 9 },
        { x: 0.57, y: 0.512, r: 6.5 },
        { x: 0.475, y: 0.375, r: 13 },
        { x: 0.525, y: 0.388, r: 10 },
      ];
      freckles.forEach((f) => {
        const g = ctx.createRadialGradient(w * f.x, h * f.y, 1, w * f.x, h * f.y, f.r);
        g.addColorStop(0, `rgba(156, 108, 86, ${spotAlpha})`);
        g.addColorStop(1, 'rgba(156, 108, 86, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * f.x, h * f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Persistent solar lentigines appear progressively with cumulative UV exposure
      if (uvNorm > 0.14) {
        const uvSpotAlpha = Math.min(0.62, (uvNorm - 0.14) * 0.72);
        const uvMarks = [
          { x: 0.402, y: 0.524, r: 8.5 },
          { x: 0.598, y: 0.524, r: 8.5 },
          { x: 0.494, y: 0.478, r: 6.2 },
          { x: 0.509, y: 0.483, r: 5.8 },
          { x: 0.448, y: 0.398, r: 7.5 },
          { x: 0.552, y: 0.402, r: 7.5 },
        ];
        uvMarks.forEach((m) => {
          const ug = ctx.createRadialGradient(w * m.x, h * m.y, 1, w * m.x, h * m.y, m.r);
          ug.addColorStop(0, `rgba(140, 92, 68, ${uvSpotAlpha})`);
          ug.addColorStop(1, 'rgba(140, 92, 68, 0)');
          ctx.fillStyle = ug;
          ctx.beginPath();
          ctx.arc(w * m.x, h * m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // Soft pastel halos behind micro-dot blemishes
    if (blemishNorm > 0.14) {
      const haloAlpha = Math.min(0.48, ((blemishNorm - 0.14) / 0.86) * 0.5);
      [
        [0.422, 0.528],
        [0.582, 0.534],
        [0.542, 0.422],
        [0.468, 0.585],
      ].forEach(([hx, hy]) => {
        const hg = ctx.createRadialGradient(w * hx, h * hy, 1, w * hx, h * hy, 14);
        hg.addColorStop(0, `rgba(244, 108, 134, ${haloAlpha})`);
        hg.addColorStop(1, 'rgba(244, 108, 134, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(w * hx, h * hy, 14, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    skinTexture.needsUpdate = true;

    // Pearlescent aquatic-gel physical response: healthy/hydrated barrier is smooth & luminous;
    // cumulative texture damage & barrier loss raise surface roughness and dull sheen/iridescence.
    const careSmoothBoost = careNorm * 0.08 + barNorm * 0.06;
    const damageRoughPenalty = textureAlterNorm * 0.24 + photoagingNorm * 0.12;

    bodyMaterial.roughness = THREE.MathUtils.clamp(
      0.52 - oilNorm * 0.28 - hydNorm * 0.2 - careSmoothBoost + damageRoughPenalty,
      0.12,
      0.72
    );
    bodyMaterial.clearcoat = THREE.MathUtils.clamp(
      0.28 + oilNorm * 0.42 + hydNorm * 0.2 + careNorm * 0.12 - textureAlterNorm * 0.2,
      0.16,
      0.92
    );
    bodyMaterial.clearcoatRoughness = THREE.MathUtils.clamp(
      0.22 - hydNorm * 0.1 - oilNorm * 0.06 + textureAlterNorm * 0.18,
      0.05,
      0.38
    );
    bodyMaterial.iridescence = THREE.MathUtils.clamp(
      0.32 + hydNorm * 0.4 + careNorm * 0.1 - photoagingNorm * 0.24,
      0.16,
      0.78
    );
    bodyMaterial.sheen = THREE.MathUtils.clamp(
      0.55 + careNorm * 0.12 - textureAlterNorm * 0.22,
      0.25,
      0.72
    );

    eyelidMat.color.setRGB(rBase / 255, gBase / 255, bBase / 255);

    const bScale = Math.max(0, (state.blemishes - 14) / 86);
    blemishDots.forEach((dot, idx) => {
      if (bScale <= 0.03) {
        dot.visible = false;
      } else {
        dot.visible = true;
        const threshold = idx * 0.12;
        const localScale = THREE.MathUtils.clamp((bScale - threshold) * 1.35, 0.001, 1.15);
        dot.scale.set(localScale, localScale, localScale * 0.55);
      }
    });
  };

  const applyMouthAndEyeExpression = (mood: SpiritMood) => {
    neutralMouth.visible = mood === 'neutral';
    happyMouth.visible = mood === 'happy';
    worriedMouth.visible = mood === 'worried';
    surprisedMouth.visible = mood === 'surprised';

    eyes.forEach(({ irisOrb, pupilAnchor, upperLid, happyArc, side }) => {
      const isHappy = mood === 'happy';
      irisOrb.visible = !isHappy;
      pupilAnchor.visible = !isHappy;
      upperLid.visible = !isHappy;
      happyArc.visible = isHappy;

      if (mood === 'surprised') {
        irisOrb.scale.set(1.14, 1.14, 1);
        upperLid.rotation.x = -Math.PI * 0.72;
        upperLid.rotation.z = 0;
      } else if (mood === 'worried') {
        irisOrb.scale.set(0.94, 0.94, 1);
        upperLid.rotation.z = side * 0.28;
      } else {
        irisOrb.scale.set(1, 1, 1);
        upperLid.rotation.z = 0;
      }
    });
  };

  const triggerSparkleBurst = () => {
    bounceImpulse = 1.0;
    burstIntensity = 1.0;
  };

  const setMood = (mood: SpiritMood, durationSec = 2.6) => {
    activeMood = mood;
    moodOverrideTimer = durationSec;
    if (mood === 'happy') {
      triggerSparkleBurst();
    } else if (mood === 'surprised') {
      bounceImpulse = 0.8;
    }
    applyMouthAndEyeExpression(mood);
  };

  const setAnalysisMode = (enabled: boolean) => {
    isAnalysisMode = enabled;
  };

  const setLoupePointer = (ndcX: number, ndcY: number) => {
    loupeTargetX = THREE.MathUtils.clamp(ndcX * 0.19, -0.17, 0.17);
    loupeTargetY = THREE.MathUtils.clamp(ndcY * 0.16, -0.14, 0.16);
  };

  const setLookTarget = (worldPos: THREE.Vector3 | null) => {
    if (worldPos) {
      lookTargetWorld.copy(worldPos);
      hasLookTarget = true;
    } else {
      hasLookTarget = false;
    }
  };

  const setEraLighting = (eraId: string) => {
    if (eraId === 'actualidad') {
      bodyMaterial.envMapIntensity = 0.44;
      bodyMaterial.sheen = 0.45;
      spiritShaderUniforms.uIceColor.value.setHex(0x38bdf8);
      spiritShaderUniforms.uLavenderColor.value.setHex(0xa78bfa);
      targetEraGlowScale = 0.84;
    } else if (eraId === 'roma') {
      bodyMaterial.envMapIntensity = 0.5;
      bodyMaterial.sheen = 0.5;
      spiritShaderUniforms.uIceColor.value.setHex(0x56ccf2);
      spiritShaderUniforms.uLavenderColor.value.setHex(0xb79cff);
      targetEraGlowScale = 0.9;
    } else if (eraId === 'siglo20') {
      bodyMaterial.envMapIntensity = 0.54;
      bodyMaterial.sheen = 0.52;
      spiritShaderUniforms.uIceColor.value.setHex(0x60d0f8);
      spiritShaderUniforms.uLavenderColor.value.setHex(0xb49cff);
      targetEraGlowScale = 0.94;
    } else if (eraId === 'renacimiento') {
      bodyMaterial.envMapIntensity = 0.68;
      bodyMaterial.sheen = 0.6;
      spiritShaderUniforms.uIceColor.value.setHex(0x7dd3fc);
      spiritShaderUniforms.uLavenderColor.value.setHex(0xc4b5fd);
      targetEraGlowScale = 1.06;
    } else {
      // Antiguo Egipto
      bodyMaterial.envMapIntensity = 0.58;
      bodyMaterial.sheen = 0.55;
      spiritShaderUniforms.uIceColor.value.setHex(0x67d4ff);
      spiritShaderUniforms.uLavenderColor.value.setHex(0xb79cff);
      targetEraGlowScale = 0.98;
    }
    bodyMaterial.needsUpdate = true;
  };

  const update = (timeSec: number, deltaSec: number, reducedMotion = false) => {
    const animTime = reducedMotion ? 0 : timeSec;
    spiritShaderUniforms.uTime.value = animTime;

    if (moodOverrideTimer > 0) {
      moodOverrideTimer -= deltaSec;
      if (moodOverrideTimer <= 0) {
        const restingMood: SpiritMood = currentSkinState.irritation >= 55 ? 'worried' : 'neutral';
        activeMood = restingMood;
        applyMouthAndEyeExpression(restingMood);
      }
    } else {
      const desiredResting: SpiritMood = currentSkinState.irritation >= 55 ? 'worried' : 'neutral';
      if (activeMood !== desiredResting) {
        activeMood = desiredResting;
        applyMouthAndEyeExpression(desiredResting);
      }
    }

    bounceImpulse = reducedMotion ? 0 : Math.max(0, bounceImpulse - deltaSec * 1.7);
    burstIntensity = reducedMotion ? 0 : Math.max(0, burstIntensity - deltaSec * 0.75);

    eraGlowScale = reducedMotion
      ? targetEraGlowScale
      : THREE.MathUtils.damp(eraGlowScale, targetEraGlowScale, 4.0, deltaSec);
    // Glow intensity gently dims when worried and shimmers brighter on celebration
    const moodGlowTarget =
      (activeMood === 'worried'
        ? 0.52
        : activeMood === 'happy'
          ? 1.38 + burstIntensity * 0.45
          : 0.95 + Math.sin(animTime * 1.8) * 0.1) * eraGlowScale;
    currentGlowFactor = reducedMotion
      ? moodGlowTarget
      : THREE.MathUtils.damp(currentGlowFactor, moodGlowTarget, 4.2, deltaSec);
    spiritShaderUniforms.uGlowBoost.value = currentGlowFactor;

    spiritPointLight.intensity = (isLowQuality ? 0.15 : 0.22) * currentGlowFactor;
    causticPoolMat.opacity = THREE.MathUtils.clamp(0.2 * currentGlowFactor, 0.06, 0.36);

    // Analysis scale transition
    analysisFactor = reducedMotion
      ? isAnalysisMode
        ? 1
        : 0
      : THREE.MathUtils.damp(analysisFactor, isAnalysisMode ? 1 : 0, 5.5, deltaSec);
    const modeScale = 1.0 + analysisFactor * 0.14;

    // Gentle floating hover & soft squash-stretch breathing
    const floatY = reducedMotion
      ? 0
      : Math.sin(animTime * 1.85) * 0.025 + Math.sin(bounceImpulse * Math.PI) * 0.048;
    const breathe = reducedMotion ? 0 : Math.sin(animTime * 2.35) * 0.024;
    const happySquash = reducedMotion ? 0 : Math.sin(bounceImpulse * Math.PI * 2) * 0.042;

    bodyPivot.position.y = floatY;
    const sy = modeScale * (1 + breathe + happySquash);
    const sxz = modeScale * (1 - (breathe + happySquash) * 0.45);
    bodyPivot.scale.set(sxz, sy, sxz);

    // Soft playful head-tilt & smooth attentive gaze toward selected shelf ingredient
    const desiredLookBlend = hasLookTarget && !isAnalysisMode ? 1 : 0;
    lookTargetBlend = reducedMotion
      ? desiredLookBlend
      : THREE.MathUtils.damp(lookTargetBlend, desiredLookBlend, 5.5, deltaSec);

    const idleYaw = reducedMotion ? 0 : Math.sin(animTime * 0.7) * 0.12;
    const idlePitch = reducedMotion ? 0 : Math.cos(animTime * 1.3) * 0.036;
    let desiredYaw = idleYaw;
    let desiredPitch = idlePitch;
    let targetEyeOffsetX = reducedMotion ? 0 : Math.sin(animTime * 0.85) * 0.0045;
    let targetEyeOffsetY = reducedMotion ? 0 : Math.cos(animTime * 1.15) * 0.0025;

    if (lookTargetBlend > 0.005) {
      rootGroup.getWorldPosition(_spiritWorldPos);
      const dx = lookTargetWorld.x - _spiritWorldPos.x;
      const dy = lookTargetWorld.y - _spiritWorldPos.y;
      const dz = lookTargetWorld.z - _spiritWorldPos.z;
      const horizDist = Math.max(0.25, Math.hypot(dx, dz));
      const lookYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.88, 0.88);
      const lookPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horizDist), -0.28, 0.28);

      desiredYaw = THREE.MathUtils.lerp(idleYaw, lookYaw, lookTargetBlend);
      desiredPitch = THREE.MathUtils.lerp(idlePitch, lookPitch, lookTargetBlend);

      const gazeEyeX = THREE.MathUtils.clamp(dx * 0.0038, -0.011, 0.011);
      const gazeEyeY = THREE.MathUtils.clamp(dy * 0.0085, -0.006, 0.006);
      targetEyeOffsetX = THREE.MathUtils.lerp(targetEyeOffsetX, gazeEyeX, lookTargetBlend);
      targetEyeOffsetY = THREE.MathUtils.lerp(targetEyeOffsetY, gazeEyeY, lookTargetBlend);
    }

    if (reducedMotion) {
      currentHeadYaw = desiredYaw;
      currentHeadPitch = desiredPitch;
      currentEyeTargetX = targetEyeOffsetX;
      currentEyeTargetY = targetEyeOffsetY;
    } else {
      currentHeadYaw = THREE.MathUtils.damp(currentHeadYaw, desiredYaw, 6.5, deltaSec);
      currentHeadPitch = THREE.MathUtils.damp(currentHeadPitch, desiredPitch, 6.5, deltaSec);
      currentEyeTargetX = THREE.MathUtils.damp(currentEyeTargetX, targetEyeOffsetX, 7.5, deltaSec);
      currentEyeTargetY = THREE.MathUtils.damp(currentEyeTargetY, targetEyeOffsetY, 7.5, deltaSec);
    }

    const tiltZ = (reducedMotion ? 0 : Math.sin(animTime * 1.05) * 0.048) + currentHeadYaw * 0.06;
    bodyPivot.rotation.z = tiltZ;
    bodyPivot.rotation.y = currentHeadYaw;
    bodyPivot.rotation.x = currentHeadPitch;

    // Subtle organic secondary motion on crown tip and side nubs
    crownTip.rotation.z = -0.32 - tiltZ * 1.4 + (reducedMotion ? 0 : Math.sin(animTime * 2.35 - 0.5) * 0.06);
    sideNubs.forEach(({ mesh, side }) => {
      mesh.rotation.z = side * -0.45 + (reducedMotion ? 0 : Math.sin(animTime * 2.35 - 0.4) * 0.08 * side);
    });

    shadowDiscMat.opacity = THREE.MathUtils.clamp(0.26 - floatY * 1.5, 0.12, 0.34);
    shadowDisc.scale.setScalar(1.0 - floatY * 2.0);
    causticPool.scale.setScalar(1.0 + (reducedMotion ? 0 : Math.sin(animTime * 1.85) * 0.06) + burstIntensity * 0.18);

    // Natural blinking & idle/attentive eye tracking
    if (!reducedMotion) {
      blinkTimer += deltaSec;
      if (blinkProgress < 0 && blinkTimer >= nextBlinkDelay) {
        blinkProgress = 0;
        blinkTimer = 0;
        nextBlinkDelay = 3.2 + Math.random() * 2.2;
      }
    } else {
      blinkProgress = -1;
    }

    let lidCloseAmount = 0;
    if (blinkProgress >= 0 && !reducedMotion) {
      blinkProgress += deltaSec / 0.17;
      if (blinkProgress >= 1) {
        blinkProgress = -1;
      } else {
        lidCloseAmount = Math.sin(blinkProgress * Math.PI);
      }
    }

    const eyeLookX = isAnalysisMode ? loupeCurrentX * 0.028 : currentEyeTargetX;
    const eyeLookY = isAnalysisMode ? loupeCurrentY * 0.025 : currentEyeTargetY;

    eyes.forEach(({ pupilAnchor, upperLid }) => {
      pupilAnchor.position.x = eyeLookX;
      pupilAnchor.position.y = eyeLookY;

      if (activeMood === 'surprised') {
        upperLid.rotation.x = -Math.PI * 0.72 + lidCloseAmount * 0.95;
      } else if (activeMood === 'worried') {
        upperLid.rotation.x = -Math.PI * 0.46 + lidCloseAmount * 0.65;
      } else {
        upperLid.rotation.x = -Math.PI * 0.62 + lidCloseAmount * 0.88;
      }
    });

    // Orbiting magical dewdrop motes
    motes.forEach((m) => {
      const ang = animTime * m.speed + m.phase;
      const rad = m.radius + burstIntensity * 0.08;
      m.mesh.position.set(
        Math.cos(ang) * rad,
        m.baseY + (reducedMotion ? 0 : Math.sin(animTime * 2.0 + m.phase) * m.bobAmp) + burstIntensity * 0.04,
        Math.sin(ang) * rad * 0.88
      );
      const mMat = m.mesh.material as THREE.MeshStandardMaterial;
      mMat.emissiveIntensity = (0.72 + (reducedMotion ? 0 : Math.sin(animTime * 3.0 + m.phase) * 0.18)) * currentGlowFactor;
    });

    // Rising ice-blue / lavender / pearlescent sparkle particles
    sparklePoints.visible = !reducedMotion;
    if (!reducedMotion) {
      const posArray = sparkleGeom.attributes.position.array as Float32Array;
      for (let i = 0; i < sparkleCount; i++) {
        const meta = sparkleMeta[i];
        meta.life += deltaSec * (meta.speedY + burstIntensity * 0.55);
        if (meta.life > 1.0) meta.life -= 1.0;

        meta.angle += deltaSec * (meta.speedOrbit + burstIntensity * 0.9);
        const radialExpand = meta.radius + Math.sin(meta.life * Math.PI) * 0.06 + burstIntensity * 0.14 * meta.burstOffset;
        posArray[i * 3] = Math.cos(meta.angle) * radialExpand;
        posArray[i * 3 + 1] = -0.2 + meta.life * 0.62;
        posArray[i * 3 + 2] = Math.sin(meta.angle) * radialExpand * 0.9;
      }
      sparkleGeom.attributes.position.needsUpdate = true;
      sparkleMat.opacity = THREE.MathUtils.clamp(0.62 * currentGlowFactor, 0.22, 0.88);
      sparkleMat.size = (isLowQuality ? 0.026 : 0.032) * (1 + burstIntensity * 0.3);
    }

    // 3D Magnifying Glass (Lupa) in Analysis Perspective
    if (analysisFactor > 0.02) {
      loupeGroup.visible = true;
      loupeGroup.scale.setScalar(analysisFactor);

      const idleSweepX = reducedMotion ? 0 : Math.sin(animTime * 0.75) * 0.025;
      const idleSweepY = reducedMotion ? 0 : Math.cos(animTime * 1.05) * 0.018;

      if (reducedMotion) {
        loupeCurrentX = loupeTargetX;
        loupeCurrentY = loupeTargetY;
      } else {
        loupeCurrentX = THREE.MathUtils.damp(loupeCurrentX, loupeTargetX + idleSweepX, 6.0, deltaSec);
        loupeCurrentY = THREE.MathUtils.damp(loupeCurrentY, loupeTargetY + idleSweepY, 6.0, deltaSec);
      }

      const curveZ = 0.305 - (loupeCurrentX * loupeCurrentX + loupeCurrentY * loupeCurrentY) * 0.45;
      loupeGroup.position.set(loupeCurrentX, loupeCurrentY + floatY * 0.5, curveZ);
      loupeGroup.rotation.y = loupeCurrentX * 1.35;
      loupeGroup.rotation.x = -loupeCurrentY * 1.1;
      reticleRing.rotation.z = animTime * 0.5;
    } else {
      loupeGroup.visible = false;
      loupeGroup.scale.setScalar(0.0001);
    }
  };

  const dispose = () => {
    skinTexture.dispose();
    if (ownsGlowTex) glowTex.dispose();
    bodyGeom.dispose();
    bodyMaterial.dispose();
    innerCoreMat.dispose();
    auraShellMat.dispose();
    nubGeom.dispose();
    crownTipGeom.dispose();
    eyeDarkMat.dispose();
    catchlightMat.dispose();
    eyelidMat.dispose();
    mouthMat.dispose();
    neutralMouthGeom.dispose();
    happyMouthGeom.dispose();
    worriedMouthGeom.dispose();
    surprisedMouthGeom.dispose();
    blemishMat.dispose();
    moteGeom.dispose();
    motes.forEach((m) => (m.mesh.material as THREE.Material).dispose());
    sparkleGeom.dispose();
    sparkleMat.dispose();
    shadowDiscMat.dispose();
    causticPoolMat.dispose();
    brassFrameMat.dispose();
    handleWoodMat.dispose();
    lensGlassMat.dispose();
    reticleMat.dispose();
  };

  updateSkinState(currentSkinState);
  applyMouthAndEyeExpression('neutral');

  return {
    rootGroup,
    loupeGroup,
    hitTargetMesh: bodyMesh,
    updateSkinState,
    setMood,
    triggerSparkleBurst,
    setAnalysisMode,
    setLoupePointer,
    setLookTarget,
    setEraLighting,
    update,
    dispose,
  };
}
