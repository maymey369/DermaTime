/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type ModelCategory =
  | 'characters'
  | 'architecture'
  | 'furniture'
  | 'alchemy'
  | 'ingredients'
  | 'historical';

export interface ModelRegistryEntry {
  path: string;
  category: ModelCategory;
  pack: 'alchemy' | 'egypt';
  description: string;
  expectedMeshName?: string;
}

const BASE = '/models';

export const MODEL_REGISTRY = {
  // Furniture (Low Poly Alchemy Market Pack)
  alchemyTable: {
    path: `${BASE}/furniture/alchemy_table.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Mesa principal de alquimia en madera estilizada.',
  },
  apothecaryCabinet: {
    path: `${BASE}/furniture/apothecary_cabinet.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Armario de botica con cajones y compartimentos.',
  },
  bookshelf: {
    path: `${BASE}/furniture/bookshelf.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Estantería alta de madera con libros antiguos.',
  },
  wallShelf: {
    path: `${BASE}/furniture/wall_shelf.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Estante de pared para frascos de ingredientes.',
  },
  stool: {
    path: `${BASE}/furniture/stool.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Taburete de madera del laboratorio.',
  },
  barrel: {
    path: `${BASE}/furniture/barrel.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Barril de madera para almacenamiento.',
  },
  marketStall: {
    path: `${BASE}/furniture/market_stall.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Puesto de botica y exhibición.',
  },
  hangingSign: {
    path: `${BASE}/furniture/hanging_sign.glb`,
    category: 'furniture',
    pack: 'alchemy',
    description: 'Letrero colgante de botica.',
  },

  // Alchemy Equipment (Low Poly Alchemy Market Pack)
  cauldron: {
    path: `${BASE}/alchemy/cauldron.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Caldero principal para mezclas químicas.',
  },
  distiller: {
    path: `${BASE}/alchemy/distiller.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Alambique / destilador de vidrio y metal.',
  },
  flaskRound: {
    path: `${BASE}/alchemy/flask_round.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Matraz redondo de laboratorio.',
  },
  mortarPestle: {
    path: `${BASE}/alchemy/mortar_pestle.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Mortero y pistilo para triturar activos.',
  },
  scales: {
    path: `${BASE}/alchemy/scales.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Balanza de precisión alquímica.',
  },
  hourglass: {
    path: `${BASE}/alchemy/hourglass.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Reloj de arena.',
  },
  crystalBall: {
    path: `${BASE}/alchemy/crystal_ball.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Esfera de cristal sobre pedestal.',
  },
  vialRack: {
    path: `${BASE}/alchemy/vial_rack.glb`,
    category: 'alchemy',
    pack: 'alchemy',
    description: 'Gradilla con viales de ensayo.',
  },

  // Ingredients & Props (Low Poly Alchemy Market Pack)
  potionBlue: {
    path: `${BASE}/ingredients/potion_blue.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Frasco de poción azul (hidratantes).',
  },
  potionGreen: {
    path: `${BASE}/ingredients/potion_green.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Frasco de poción verde (reparadores de barrera).',
  },
  potionRed: {
    path: `${BASE}/ingredients/potion_red.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Frasco de poción roja (ácidos / antiacné).',
  },
  poisonSkullBottle: {
    path: `${BASE}/ingredients/poison_skull_bottle.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Frasco con calavera para sustancias peligrosas o mitos.',
  },
  crateHerbs: {
    path: `${BASE}/ingredients/crate_herbs.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Caja de madera con hierbas botánicas.',
  },
  herbBundle: {
    path: `${BASE}/ingredients/herb_bundle.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Manojo de hierbas secas medicinales.',
  },
  magicCrystal: {
    path: `${BASE}/ingredients/magic_crystal.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Cristal mineral de laboratorio.',
  },
  mushroomRed: {
    path: `${BASE}/ingredients/mushroom_red.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Hongo botánico.',
  },
  spellBook: {
    path: `${BASE}/ingredients/spell_book.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Grimorio / libro de fórmulas.',
  },
  scroll: {
    path: `${BASE}/ingredients/scroll.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Pergamino enrollado.',
  },
  candleSkull: {
    path: `${BASE}/ingredients/candle_skull.glb`,
    category: 'ingredients',
    pack: 'alchemy',
    description: 'Vela decorativa de mesa.',
  },

  // Egyptian Architecture (Low Poly Egypt Pack)
  egyptArchway: {
    path: `${BASE}/architecture/archway.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Arco arquitectónico de piedra arenisca egipcia.',
  },
  egyptTempleGate: {
    path: `${BASE}/architecture/temple_gate_pylon.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Pilono de templo egipcio.',
  },
  egyptColumnPapyrus: {
    path: `${BASE}/architecture/column_papyrus.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Columna egipcia con capitel de papiro.',
  },
  egyptColumnBroken: {
    path: `${BASE}/architecture/column_broken.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Columna de piedra fragmentada.',
  },
  egyptHieroglyphSlab: {
    path: `${BASE}/architecture/hieroglyph_slab.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Losa de piedra con relieves jeroglíficos.',
  },
  egyptMudbrickHouse: {
    path: `${BASE}/architecture/mudbrick_house.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Estructura egipcia de adobe.',
  },
  egyptStairsStone: {
    path: `${BASE}/architecture/stairs_stone.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Escalinata de piedra.',
  },
  egyptSmallShrine: {
    path: `${BASE}/architecture/small_shrine.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Pequeño santuario egipcio.',
  },
  egyptPyramid: {
    path: `${BASE}/architecture/pyramid.glb`,
    category: 'architecture',
    pack: 'egypt',
    description: 'Pirámide egipcia para vista exterior.',
  },

  // Egyptian Historical Props (Low Poly Egypt Pack)
  egyptAnubisStatue: {
    path: `${BASE}/historical/egypt/anubis_statue.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Estatua de Anubis.',
  },
  egyptBrazier: {
    path: `${BASE}/historical/egypt/brazier.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Brasero egipcio encendido.',
  },
  egyptCanopicJar: {
    path: `${BASE}/historical/egypt/canopic_jar.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Vaso canopo egipcio para ungüentos.',
  },
  egyptCatStatue: {
    path: `${BASE}/historical/egypt/cat_statue.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Estatua egipcia de gato (Bastet).',
  },
  egyptClayAmphora: {
    path: `${BASE}/historical/egypt/clay_amphora.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Ánfora de arcilla para aceites.',
  },
  egyptDesertCactus: {
    path: `${BASE}/historical/egypt/desert_cactus.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Vegetación desértica.',
  },
  egyptDesertRock: {
    path: `${BASE}/historical/egypt/desert_rock.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Roca del desierto.',
  },
  egyptGoldenThrone: {
    path: `${BASE}/historical/egypt/golden_throne.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Trono dorado egipcio.',
  },
  egyptMarketStall: {
    path: `${BASE}/historical/egypt/market_stall.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Puesto comercial egipcio.',
  },
  egyptObelisk: {
    path: `${BASE}/historical/egypt/obelisk.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Obelisco egipcio.',
  },
  egyptPalmTree: {
    path: `${BASE}/historical/egypt/palm_tree.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Palmera del Nilo.',
  },
  egyptPapyrusReeds: {
    path: `${BASE}/historical/egypt/papyrus_reeds.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Juncos de papiro.',
  },
  egyptPharaohStatue: {
    path: `${BASE}/historical/egypt/pharaoh_statue.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Estatua faraónica.',
  },
  egyptReedBoat: {
    path: `${BASE}/historical/egypt/reed_boat.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Barca de papiro.',
  },
  egyptSandDune: {
    path: `${BASE}/historical/egypt/sand_dune.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Duna de arena.',
  },
  egyptSarcophagus: {
    path: `${BASE}/historical/egypt/sarcophagus.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Sarcófago egipcio.',
  },
  egyptScarabIdol: {
    path: `${BASE}/historical/egypt/scarab_idol.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Ídolo escarabajo egipcio.',
  },
  egyptSphinx: {
    path: `${BASE}/historical/egypt/sphinx.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Esfinge egipcia.',
  },
  egyptTreasureChest: {
    path: `${BASE}/historical/egypt/treasure_chest.glb`,
    category: 'historical',
    pack: 'egypt',
    description: 'Cofre egipcio.',
  },
} satisfies Record<string, ModelRegistryEntry>;

export type ModelKey = keyof typeof MODEL_REGISTRY;

const gltfLoader = new GLTFLoader();
const modelCache = new Map<string, THREE.Group>();
const inFlightLoads = new Map<string, Promise<LoadModelResult>>();
const failedLoadCache = new Map<string, number>(); // key -> timestamp
const FAILURE_CACHE_DURATION_MS = 20000; // 20s cache for failures

let loadedModelsCount = 0;
const totalRegisteredModels = Object.keys(MODEL_REGISTRY).length;

export function getModelLoadingProgress(): { loaded: number; total: number; percent: number } {
  const loaded = modelCache.size + loadedModelsCount;
  const percent = Math.min(100, Math.round((loaded / Math.max(1, totalRegisteredModels)) * 100));
  return { loaded: Math.min(totalRegisteredModels, loaded), total: totalRegisteredModels, percent };
}

export interface LoadModelResult {
  scene: THREE.Group | null;
  status: 'SUCCESS' | 'NOT_FOUND' | 'PARSE_ERROR' | 'FALLBACK_ACTIVATED';
  errorMessage?: string;
}

export async function loadModelWithDiagnostics(key: ModelKey): Promise<LoadModelResult> {
  const entry = MODEL_REGISTRY[key];
  if (!entry) {
    return {
      scene: null,
      status: 'PARSE_ERROR',
      errorMessage: `Registry key '${String(key)}' not found.`,
    };
  }

  if (modelCache.has(key)) {
    return { scene: modelCache.get(key)!.clone(true), status: 'SUCCESS' };
  }

  const failTime = failedLoadCache.get(key);
  if (failTime && Date.now() - failTime < FAILURE_CACHE_DURATION_MS) {
    return { scene: null, status: 'NOT_FOUND', errorMessage: 'Cached recent load failure' };
  }

  const existingPromise = inFlightLoads.get(key);
  if (existingPromise) {
    const res = await existingPromise;
    return {
      ...res,
      scene: res.scene ? res.scene.clone(true) : null,
    };
  }

  const loadPromise = (async (): Promise<LoadModelResult> => {
    try {
      const headRes = await fetch(entry.path, { method: 'GET' });
      if (!headRes.ok) {
        failedLoadCache.set(key, Date.now());
        console.warn(
          `[ModelLoader] NOT_FOUND: '${key}' returned HTTP ${headRes.status} at ${entry.path}.`
        );
        return {
          scene: null,
          status: 'NOT_FOUND',
          errorMessage: `HTTP ${headRes.status} at ${entry.path}`,
        };
      }
      const contentType = headRes.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        failedLoadCache.set(key, Date.now());
        console.warn(
          `[ModelLoader] NOT_FOUND: '${key}' returned HTML fallback at ${entry.path}.`
        );
        return {
          scene: null,
          status: 'NOT_FOUND',
          errorMessage: `Returned HTML instead of GLB at ${entry.path}`,
        };
      }

      const buffer = await headRes.arrayBuffer();
      const gltf = await new Promise<any>((resolve, reject) => {
        gltfLoader.parse(buffer, entry.path.substring(0, entry.path.lastIndexOf('/') + 1), resolve, reject);
      });

      if (gltf && gltf.scene) {
        modelCache.set(key, gltf.scene);
        loadedModelsCount++;
        failedLoadCache.delete(key);
        console.info(`[ModelLoader] SUCCESS: '${key}' cargado desde ${entry.path}`);
        return { scene: gltf.scene.clone(true), status: 'SUCCESS' };
      }

      failedLoadCache.set(key, Date.now());
      console.warn(`[ModelLoader] PARSE_ERROR: '${key}' no contiene escena válida.`);
      return {
        scene: null,
        status: 'PARSE_ERROR',
        errorMessage: 'Invalid GLTF scene structure.',
      };
    } catch (error: any) {
      failedLoadCache.set(key, Date.now());
      console.error(`[ModelLoader] PARSE_ERROR al cargar '${key}' (${entry.path}):`, error);
      return {
        scene: null,
        status: 'PARSE_ERROR',
        errorMessage: error?.message || 'Unknown loading error',
      };
    } finally {
      inFlightLoads.delete(key);
    }
  })();

  inFlightLoads.set(key, loadPromise);
  return loadPromise;
}

export interface PlaceModelOptions {
  targetHeight?: number;
  targetWidth?: number;
  position?: [number, number, number];
  rotationY?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  alignBottomToY?: boolean;
}

/**
 * Scales a loaded GLB uniformly, aligns its base to target Y, configures shadows,
 * and returns its world-space bounding box after placement.
 */
export function normalizeAndPlaceModel(
  root: THREE.Object3D,
  options: PlaceModelOptions = {}
): THREE.Box3 {
  const {
    targetHeight,
    targetWidth,
    position = [0, 0, 0],
    rotationY = 0,
    castShadow = true,
    receiveShadow = true,
    alignBottomToY = true,
  } = options;

  root.rotation.set(0, rotationY, 0);
  root.scale.set(1, 1, 1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  initialBox.getSize(size);

  let scaleFactor = 1;
  if (targetHeight && size.y > 0.0001) {
    scaleFactor = targetHeight / size.y;
  } else if (targetWidth && size.x > 0.0001) {
    scaleFactor = targetWidth / size.x;
  }
  root.scale.setScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  const offsetX = position[0] - center.x;
  const offsetZ = position[2] - center.z;
  const offsetY = alignBottomToY ? position[1] - scaledBox.min.y : position[1];

  root.position.set(offsetX, offsetY, offsetZ);

  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    }
  });

  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

/**
 * Properly disposes geometries, materials, and textures on unmount/cleanup,
 * protecting shared resources (marked with .userData?.isShared).
 */
export function disposeObjectResources(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry && !child.geometry.userData?.isShared) {
        child.geometry.dispose();
      }
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat || mat.userData?.isShared) return;
        for (const key of Object.keys(mat)) {
          const val = (mat as any)[key];
          if (
            val &&
            typeof val === 'object' &&
            val.isTexture &&
            !val.userData?.isSharedTexture &&
            !val.userData?.isShared
          ) {
            val.dispose();
          }
        }
        mat.dispose();
      });
    }
  });
}
