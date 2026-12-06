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

export const MODEL_REGISTRY = {
  humanBust: {
    path: '/models/characters/human_bust.glb',
    category: 'characters',
    description: 'Human bust required for dermatological skin rendering; NOT included in the two supplied packs.',
    expectedMeshName: 'Head_Mesh',
  },
  alchemistWorkbench: {
    path: '/models/furniture/alchemy_table.glb',
    category: 'furniture',
    description: 'Low-poly alchemy workbench/table from Low Poly Alchemy Market Pack.',
  },
  apothecaryCabinet: {
    path: '/models/furniture/apothecary_cabinet.glb',
    category: 'furniture',
    description: 'Low-poly apothecary cabinet.',
  },
  bookshelf: {
    path: '/models/furniture/bookshelf.glb',
    category: 'furniture',
    description: 'Low-poly bookshelf.',
  },
  wallShelf: {
    path: '/models/furniture/wall_shelf.glb',
    category: 'furniture',
    description: 'Low-poly wall shelf.',
  },
  stool: {
    path: '/models/furniture/stool.glb',
    category: 'furniture',
    description: 'Low-poly stool.',
  },
  alchemyMarketStall: {
    path: '/models/furniture/market_stall.glb',
    category: 'furniture',
    description: 'Low-poly fantasy alchemy market stall.',
  },
  barrel: {
    path: '/models/furniture/barrel.glb',
    category: 'furniture',
    description: 'Low-poly wooden barrel.',
  },
  hangingSign: {
    path: '/models/furniture/hanging_sign.glb',
    category: 'furniture',
    description: 'Low-poly hanging sign.',
  },
  cauldron: {
    path: '/models/alchemy/cauldron.glb',
    category: 'alchemy',
    description: 'Low-poly cauldron; replacement for the planned copper cauldron asset.',
  },
  distiller: {
    path: '/models/alchemy/distiller.glb',
    category: 'alchemy',
    description: 'Low-poly distillation apparatus.',
  },
  roundFlask: {
    path: '/models/alchemy/flask_round.glb',
    category: 'alchemy',
    description: 'Low-poly round flask.',
  },
  mortarPestle: {
    path: '/models/alchemy/mortar_pestle.glb',
    category: 'alchemy',
    description: 'Low-poly mortar and pestle.',
  },
  scales: {
    path: '/models/alchemy/scales.glb',
    category: 'alchemy',
    description: 'Low-poly balance scales.',
  },
  hourglass: {
    path: '/models/alchemy/hourglass.glb',
    category: 'alchemy',
    description: 'Low-poly hourglass.',
  },
  crystalBall: {
    path: '/models/alchemy/crystal_ball.glb',
    category: 'alchemy',
    description: 'Low-poly crystal ball.',
  },
  vialRack: {
    path: '/models/alchemy/vial_rack.glb',
    category: 'alchemy',
    description: 'Low-poly vial rack.',
  },
  egyptArchway: {
    path: '/models/architecture/archway.glb',
    category: 'architecture',
    description: 'Ancient Egyptian-style archway.',
  },
  egyptTempleGate: {
    path: '/models/architecture/temple_gate_pylon.glb',
    category: 'architecture',
    description: 'Ancient Egyptian temple gate pylon.',
  },
  egyptPapyrusColumn: {
    path: '/models/architecture/column_papyrus.glb',
    category: 'architecture',
    description: 'Papyrus-style Egyptian column.',
  },
  egyptBrokenColumn: {
    path: '/models/architecture/column_broken.glb',
    category: 'architecture',
    description: 'Broken stone column.',
  },
  egyptHieroglyphSlab: {
    path: '/models/architecture/hieroglyph_slab.glb',
    category: 'architecture',
    description: 'Stone slab with hieroglyphic relief.',
  },
  egyptMudbrickHouse: {
    path: '/models/architecture/mudbrick_house.glb',
    category: 'architecture',
    description: 'Ancient Egyptian mudbrick house.',
  },
  egyptStoneStairs: {
    path: '/models/architecture/stairs_stone.glb',
    category: 'architecture',
    description: 'Stone stairs.',
  },
  egyptSmallShrine: {
    path: '/models/architecture/small_shrine.glb',
    category: 'architecture',
    description: 'Small Egyptian shrine.',
  },
  egyptPyramid: {
    path: '/models/architecture/pyramid.glb',
    category: 'architecture',
    description: 'Pyramid landmark model.',
  },
  egyptAnubisStatue: {
    path: '/models/historical/egypt/anubis_statue.glb',
    category: 'historical',
    description: 'Anubis statue.',
  },
  egyptBrazier: {
    path: '/models/historical/egypt/brazier.glb',
    category: 'historical',
    description: 'Egyptian brazier.',
  },
  egyptCanopicJar: {
    path: '/models/historical/egypt/canopic_jar.glb',
    category: 'historical',
    description: 'Canopic jar.',
  },
  egyptCatStatue: {
    path: '/models/historical/egypt/cat_statue.glb',
    category: 'historical',
    description: 'Cat statue.',
  },
  egyptClayAmphora: {
    path: '/models/historical/egypt/clay_amphora.glb',
    category: 'historical',
    description: 'Clay amphora.',
  },
  egyptDesertCactus: {
    path: '/models/historical/egypt/desert_cactus.glb',
    category: 'historical',
    description: 'Desert cactus.',
  },
  egyptDesertRock: {
    path: '/models/historical/egypt/desert_rock.glb',
    category: 'historical',
    description: 'Desert rock.',
  },
  egyptGoldenThrone: {
    path: '/models/historical/egypt/golden_throne.glb',
    category: 'historical',
    description: 'Golden throne.',
  },
  egyptMarketStall: {
    path: '/models/historical/egypt/market_stall.glb',
    category: 'historical',
    description: 'Egyptian market stall.',
  },
  egyptObelisk: {
    path: '/models/historical/egypt/obelisk.glb',
    category: 'historical',
    description: 'Obelisk.',
  },
  egyptPalmTree: {
    path: '/models/historical/egypt/palm_tree.glb',
    category: 'historical',
    description: 'Palm tree.',
  },
  egyptPapyrusReeds: {
    path: '/models/historical/egypt/papyrus_reeds.glb',
    category: 'historical',
    description: 'Papyrus reeds.',
  },
  egyptPharaohStatue: {
    path: '/models/historical/egypt/pharaoh_statue.glb',
    category: 'historical',
    description: 'Pharaoh statue.',
  },
  egyptReedBoat: {
    path: '/models/historical/egypt/reed_boat.glb',
    category: 'historical',
    description: 'Reed boat.',
  },
  egyptSandDune: {
    path: '/models/historical/egypt/sand_dune.glb',
    category: 'historical',
    description: 'Sand dune.',
  },
  egyptSarcophagus: {
    path: '/models/historical/egypt/sarcophagus.glb',
    category: 'historical',
    description: 'Sarcophagus.',
  },
  egyptScarabIdol: {
    path: '/models/historical/egypt/scarab_idol.glb',
    category: 'historical',
    description: 'Scarab idol.',
  },
  egyptSphinx: {
    path: '/models/historical/egypt/sphinx.glb',
    category: 'historical',
    description: 'Sphinx statue.',
  },
  egyptTreasureChest: {
    path: '/models/historical/egypt/treasure_chest.glb',
    category: 'historical',
    description: 'Treasure chest.',
  },
  potionBlue: {
    path: '/models/ingredients/potion_blue.glb',
    category: 'ingredients',
    description: 'Blue potion bottle.',
  },
  potionGreen: {
    path: '/models/ingredients/potion_green.glb',
    category: 'ingredients',
    description: 'Green potion bottle.',
  },
  potionRed: {
    path: '/models/ingredients/potion_red.glb',
    category: 'ingredients',
    description: 'Red potion bottle.',
  },
  poisonSkullBottle: {
    path: '/models/ingredients/poison_skull_bottle.glb',
    category: 'ingredients',
    description: 'Skull-shaped bottle prop.',
  },
  crateHerbs: {
    path: '/models/ingredients/crate_herbs.glb',
    category: 'ingredients',
    description: 'Crate of herbs.',
  },
  herbBundle: {
    path: '/models/ingredients/herb_bundle.glb',
    category: 'ingredients',
    description: 'Bundle of dried herbs.',
  },
  magicCrystal: {
    path: '/models/ingredients/magic_crystal.glb',
    category: 'ingredients',
    description: 'Decorative crystal prop.',
  },
  mushroomRed: {
    path: '/models/ingredients/mushroom_red.glb',
    category: 'ingredients',
    description: 'Red mushroom prop.',
  },
  spellBook: {
    path: '/models/ingredients/spell_book.glb',
    category: 'ingredients',
    description: 'Spell book prop.',
  },
  scroll: {
    path: '/models/ingredients/scroll.glb',
    category: 'ingredients',
    description: 'Scroll prop.',
  },
  candleSkull: {
    path: '/models/ingredients/candle_skull.glb',
    category: 'ingredients',
    description: 'Skull candle prop.',
  },
} satisfies Record<string, ModelRegistryEntry>;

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
