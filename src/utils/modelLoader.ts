/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ModelRegistryEntry {
  path: string;
  category: 'characters' | 'architecture' | 'furniture' | 'alchemy' | 'ingredients' | 'historical';
  description: string;
  expectedMeshName?: string;
}

export const MODEL_REGISTRY: Record<string, ModelRegistryEntry> = {
  humanBust: {
    path: '/models/characters/human_bust.glb',
    category: 'characters',
    description: 'Stylized human head & bust with anatomical facial features and UV mapping for CanvasTexture skin state',
    expectedMeshName: 'Head_Mesh',
  },
  egyptianHall: {
    path: '/models/architecture/egyptian_stone_hall.glb',
    category: 'architecture',
    description: 'Ancient Egyptian sandstone architecture with pillars, arches, and hieroglyphic reliefs',
  },
  alchemistWorkbench: {
    path: '/models/furniture/alchemist_workbench.glb',
    category: 'furniture',
    description: 'Carved wooden alchemist workbench with drawers and supports',
  },
  copperCaldron: {
    path: '/models/alchemy/copper_caldron.glb',
    category: 'alchemy',
    description: 'Copper mixing caldron with glass flask and emissive liquid chamber',
  },
};

const gltfLoader = new GLTFLoader();
const modelCache = new Map<string, THREE.Group>();

export interface LoadModelResult {
  scene: THREE.Group | null;
  status: 'SUCCESS' | 'NOT_FOUND' | 'PARSE_ERROR' | 'FALLBACK_ACTIVATED';
  errorMessage?: string;
}

export async function loadModelWithDiagnostics(key: keyof typeof MODEL_REGISTRY): Promise<LoadModelResult> {
  const entry = MODEL_REGISTRY[key];
  if (!entry) {
    return { scene: null, status: 'PARSE_ERROR', errorMessage: `Registry key '${String(key)}' not found.` };
  }

  if (modelCache.has(key)) {
    console.info(`[ModelLoader] SUCCESS (Cached): Loaded '${key}' from cache.`);
    return { scene: modelCache.get(key)!.clone(), status: 'SUCCESS' };
  }

  try {
    // Check with fetch first to ensure we don't try to parse an HTML 404 SPA fallback page as GLTF
    const headRes = await fetch(entry.path, { method: 'GET' });
    if (!headRes.ok) {
      console.info(`[ModelLoader] NOT_FOUND: External GLB file for '${key}' returned status ${headRes.status}. Activating procedural fallback.`);
      return { scene: null, status: 'NOT_FOUND', errorMessage: `HTTP ${headRes.status} at ${entry.path}` };
    }
    const contentType = headRes.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      console.info(`[ModelLoader] NOT_FOUND: External GLB file for '${key}' returned HTML (SPA fallback). Activating procedural fallback.`);
      return { scene: null, status: 'NOT_FOUND', errorMessage: `Returned HTML instead of GLTF at ${entry.path}` };
    }

    const gltf = await new Promise<any>((resolve, reject) => {
      gltfLoader.load(
        entry.path,
        (gltf) => resolve(gltf),
        undefined,
        (error) => reject(error)
      );
    });

    if (gltf && gltf.scene) {
      modelCache.set(key, gltf.scene);
      console.info(`[ModelLoader] SUCCESS: Loaded external GLB model '${key}' from ${entry.path}`);
      return { scene: gltf.scene.clone(), status: 'SUCCESS' };
    } else {
      console.warn(`[ModelLoader] PARSE_ERROR: GLB loaded for '${key}' but scene is missing or invalid.`);
      return { scene: null, status: 'PARSE_ERROR', errorMessage: 'Invalid GLTF scene structure.' };
    }
  } catch (error: any) {
    console.info(`[ModelLoader] NOT_FOUND / FALLBACK: External GLB for '${key}' not available. Using procedural fallback.`);
    return { scene: null, status: 'NOT_FOUND', errorMessage: error?.message || 'File not found' };
  }
}
