import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const parsedPort = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 3000;
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;

const MAX_JSON_BODY = '16kb';
const MAX_INGREDIENTS = 12;
const MAX_INGREDIENT_LENGTH = 80;
const MAX_SKIN_TYPE_LENGTH = 40;
const MAX_CONCERN_LENGTH = 80;
const MAX_CONTEXT_LENGTH = 200;
const MAX_QUESTION_LENGTH = 300;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const RATE_LIMIT_MAX_KEYS = 2000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

function getClientKey(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return ip.trim() || 'unknown';
}

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const key = getClientKey(req);

  if (rateLimitStore.size > RATE_LIMIT_MAX_KEYS) {
    for (const [entryKey, bucket] of rateLimitStore.entries()) {
      if (bucket.resetAt <= now) {
        rateLimitStore.delete(entryKey);
      }
    }
    if (rateLimitStore.size > RATE_LIMIT_MAX_KEYS) {
      rateLimitStore.clear();
    }
  }

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      error: 'RATE_LIMITED',
      message: 'Demasiadas consultas al Maestro Alquimio. Espera unos segundos e inténtalo de nuevo.',
    });
  }

  existing.count += 1;
  return next();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function sanitizeOptionalText(
  value: unknown,
  fallback: string,
  maxLength: number,
  allowEmpty: boolean = false
): { ok: true; value: string } | { ok: false } {
  if (value === undefined) return { ok: true, value: fallback };
  if (typeof value !== 'string') return { ok: false };
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').trim();
  if (!allowEmpty && cleaned.length === 0) return { ok: false };
  if (cleaned.length > maxLength) return { ok: false };
  return { ok: true, value: cleaned };
}

function buildLocalMentorFallback(question: string): string {
  const qLower = question.toLowerCase();
  const isSkincareRelated =
    /piel|sol|crema|grano|acn|mancha|arruga|poro|ácido|acido|retinol|vitamina|hidrat|barrera|ceramid|limon|limón|tomate|bicarbonato|exfoli|solar|spf|fps|oleo|sebo|rojez|rosácea|alquimi|dermat|miel/i.test(
      qLower
    );

  if (!isSkincareRelated) {
    return '¡Ah, noble aprendiz! Aunque el cosmos guarda infinitas maravillas, mis frascos y grimorios están consagrados exclusivamente a los misterios de la piel humana y sus moléculas protectoras. ¡Pregúntame sobre cualquier activo (ácidos, retinoides, ceramidas), rojeces o mitos caseros, y con alegría te responderé!';
  }

  if (qLower.includes('limon') || qLower.includes('limón')) {
    return '⚗️ ¡Cuidado con el limón directo!: Contiene psoralenos que, al tocar los rayos del sol, provocan fitofotodermatitis con quemaduras y manchas severas. Si buscas luminosidad, recurre a la Vitamina C bufferizada o al Ácido Azelaico.';
  }
  if (qLower.includes('retinol')) {
    return '⚗️ Para iniciar con Retinol: Hazlo despacio, 2 noches por semana, siempre con la piel bien seca y sellando con una crema de ceramidas. ¡Nunca lo mezcles en la misma noche con ácido glicólico o salicílico!';
  }
  if (qLower.includes('barrera')) {
    return '⚗️ La barrera cutánea es el escudo de tu templo facial: una matriz de ceramidas, colesterol y ácidos grasos. Cuando se altera por exceso de fricción o jabones fuertes, la piel se enrojece y deshidrata.';
  }

  return '📜 Consejo del Maestro Alquimio: La salud dérmica es un balance alquímico sagrado. Prioriza siempre una barrera lipídica fuerte con ceramidas, respeta el pH ácido de tu manto (~5.0) y jamás olvides el escudo de fotoprotección solar diurno.';
}

app.use(express.json({ limit: MAX_JSON_BODY }));

// Handle malformed or oversized JSON request bodies cleanly
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (!err) return next();
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({
      error: 'PAYLOAD_TOO_LARGE',
      message: 'La solicitud excede el tamaño máximo permitido.',
    });
  }
  if (err instanceof SyntaxError || err.type === 'entity.parse.failed' || err.status === 400) {
    return res.status(400).json({
      error: 'INVALID_JSON',
      message: 'El formato JSON de la solicitud es inválido.',
    });
  }
  return next(err);
});

// Initialize Gemini SDK solely on the server with telemetry header
const rawApiKey = process.env.GEMINI_API_KEY?.trim();
const apiKey = rawApiKey && rawApiKey !== 'MY_GEMINI_API_KEY' ? rawApiKey : undefined;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Maestro Alquimio mixing advice endpoint
app.post('/api/engineer-advice', aiRateLimiter, async (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      error: 'INVALID_REQUEST',
      message: 'Se esperaba un objeto JSON válido.',
    });
  }

  const rawIngredients = req.body.ingredients;
  if (
    !Array.isArray(rawIngredients) ||
    rawIngredients.length === 0 ||
    rawIngredients.length > MAX_INGREDIENTS
  ) {
    return res.status(400).json({
      error: 'INVALID_INGREDIENTS',
      message: `Debes enviar entre 1 y ${MAX_INGREDIENTS} ingredientes válidos.`,
    });
  }

  const ingredients: string[] = [];
  for (const item of rawIngredients) {
    if (typeof item !== 'string') {
      return res.status(400).json({
        error: 'INVALID_INGREDIENTS',
        message: 'Todos los ingredientes deben ser cadenas de texto válidas.',
      });
    }
    const cleaned = item.replace(/[\r\n\t]+/g, ' ').trim();
    if (cleaned.length === 0 || cleaned.length > MAX_INGREDIENT_LENGTH) {
      return res.status(400).json({
        error: 'INVALID_INGREDIENTS',
        message: `Cada ingrediente debe tener entre 1 y ${MAX_INGREDIENT_LENGTH} caracteres.`,
      });
    }
    ingredients.push(cleaned);
  }

  const skinTypeCheck = sanitizeOptionalText(req.body.skinType, 'Mixta', MAX_SKIN_TYPE_LENGTH);
  if (!skinTypeCheck.ok) {
    return res.status(400).json({
      error: 'INVALID_SKIN_TYPE',
      message: `El tipo de piel debe ser un texto de hasta ${MAX_SKIN_TYPE_LENGTH} caracteres.`,
    });
  }

  const concernCheck = sanitizeOptionalText(
    req.body.concern,
    'Mantenimiento',
    MAX_CONCERN_LENGTH
  );
  if (!concernCheck.ok) {
    return res.status(400).json({
      error: 'INVALID_CONCERN',
      message: `La necesidad debe ser un texto de hasta ${MAX_CONCERN_LENGTH} caracteres.`,
    });
  }

  const contextCheck = sanitizeOptionalText(req.body.userContext, '', MAX_CONTEXT_LENGTH, true);
  if (!contextCheck.ok) {
    return res.status(400).json({
      error: 'INVALID_CONTEXT',
      message: `El contexto debe ser un texto de hasta ${MAX_CONTEXT_LENGTH} caracteres.`,
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'API_KEY_UNAVAILABLE',
      message: 'Servicio de IA temporalmente sin clave; se usará el catálogo local validado.',
    });
  }

  const systemInstruction = `Eres el "Maestro Alquimio", un entrañable, sabio y alentador mentor alquimista y formulador dermocosmético del juego "DermaTime".
Tu personalidad es cálida, amable, paternal y apasionada por la ciencia de la piel. NUNCA regañas al jugador; para ti, un error en el laboratorio es la chispa de un gran aprendizaje.
REGLAS OBLIGATORIAS:
1. NUNCA menciones marcas comerciales ni recomiendes productos específicos, solo ingredientes activos y vehículos.
2. NUNCA diagnostiques enfermedades ni prometas curas médicas. Siempre recuerda con sutileza que esto es educación y ante dudas se debe consultar a un dermatólogo.
3. Explica el porqué molecular/fisiológico en términos sencillos (pH, solubilidad, barrera lipídica, exfoliación excesiva, oxidación o fotosensibilidad).
4. Si la mezcla es riesgosa, explica con calma y cariño el choque químico y sugiere la alternativa segura (ej. alternar días o usar una crema de ceramidas). Si la mezcla es acertada, ¡felicítalo con entusiasmo!
5. Mantén la respuesta breve y estructurada (máximo 120 palabras): ⚗️ Visión del Alquimio, 🔬 ¿Qué ocurre en las moléculas?, 💡 Consejo de maestro.`;

  const prompt = `El jugador está en la mesa de mezclas del laboratorio con los siguientes ingredientes:
- Ingredientes seleccionados: ${ingredients.join(', ')}
- Tipo de piel objetivo: ${skinTypeCheck.value}
- Necesidad o preocupación: ${concernCheck.value}
${contextCheck.value ? `- Contexto de la rutina: ${contextCheck.value}` : ''}

Por favor, actúa como el Maestro Alquimio: analiza esta pócima/rutina con tu sabiduría, explica el porqué químico y da tu bendición o consejo seguro en español.`;

  try {
    let response = null;
    let attempts = 0;
    while (attempts < 2) {
      try {
        attempts++;
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
          },
        });
        break;
      } catch (err) {
        if (attempts >= 2) throw err;
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    const advice = typeof response?.text === 'string' ? response.text.trim() : '';
    if (!advice) {
      return res.status(502).json({
        error: 'GENERATION_ERROR',
        message: 'No se pudo obtener respuesta del servicio en este momento; se usará el catálogo local validado.',
      });
    }

    return res.json({ advice, success: true });
  } catch (error: any) {
    console.error('Error in /api/engineer-advice:', error?.name || 'UpstreamError');
    return res.status(502).json({
      error: 'GENERATION_ERROR',
      message: 'No se pudo consultar al Maestro Alquimio en este momento; se usará el catálogo local validado.',
    });
  }
});

// Interactive Q&A with Maestro Alquimio
app.post('/api/ask-mentor', aiRateLimiter, async (req: Request, res: Response) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      error: 'INVALID_REQUEST',
      message: 'Se esperaba un objeto JSON válido.',
    });
  }

  const questionCheck = sanitizeOptionalText(req.body.question, '', MAX_QUESTION_LENGTH, false);
  if (!questionCheck.ok || req.body.question === undefined) {
    return res.status(400).json({
      error: 'INVALID_QUESTION',
      message: `Por favor escribe una pregunta válida de hasta ${MAX_QUESTION_LENGTH} caracteres.`,
    });
  }

  const contextCheck = sanitizeOptionalText(req.body.context, '', MAX_CONTEXT_LENGTH, true);
  if (!contextCheck.ok) {
    return res.status(400).json({
      error: 'INVALID_CONTEXT',
      message: `El contexto debe ser un texto de hasta ${MAX_CONTEXT_LENGTH} caracteres.`,
    });
  }

  const cleanQuestion = questionCheck.value;

  if (!ai) {
    return res.status(503).json({
      error: 'API_KEY_UNAVAILABLE',
      message: 'El mentor no puede conectarse al oráculo de IA en este momento; consulta las tarjetas del grimorio.',
    });
  }

  const systemInstruction = `Eres el "Maestro Alquimio", el sabio y bondadoso guardián del laboratorio de la piel en "DermaTime".
Hablas siempre con tono cálido, alentador, entusiasta y cercano. Eres un mentor que inspira confianza y curiosidad.
REGLA FUNDAMENTAL DE ALCANCE:
- Tu sabiduría abarca ÚNICAMENTE el cuidado facial, la química de la piel, la historia de los cosméticos, los ingredientes activos, mitos dérmicos y la fisiología del estrato córneo.
- Si el usuario te pregunta sobre cualquier tema ajeno a la piel o la cosmética (ej. deportes, política, chismes, programación, finanzas, tareas escolares no de piel), NO respondas a esa pregunta. Redirígelo con amabilidad y gracia alquímica, por ejemplo:
  "¡Ah, curioso aprendiz! Aunque el cosmos es infinito, mis matraces y grimorios están consagrados exclusivamente a los secretos de la piel humana y sus moléculas protectoras. ¡Pregúntame sobre cualquier activo (ácidos, retinol, ceramidas), cómo tratar rojeces o sobre algún mito viral, y con gusto te iluminaré!".
REGLAS GENERALES:
1. NUNCA menciones marcas comerciales ni productos de tiendas.
2. NUNCA diagnostiques patologías ni sustituyas a un médico dermatólogo.
3. Respuestas concisas, amables y fáciles de entender (máximo 110 palabras).`;

  const prompt = `Pregunta del aprendiz: "${cleanQuestion}"
${contextCheck.value ? `Contexto del laboratorio: ${contextCheck.value}` : ''}

Por favor responde como el Maestro Alquimio en español.`;

  try {
    let response = null;
    let attempts = 0;
    while (attempts < 2) {
      try {
        attempts++;
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
          },
        });
        break;
      } catch (err) {
        if (attempts >= 2) throw err;
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    const answer = typeof response?.text === 'string' ? response.text.trim() : '';
    if (!answer) {
      return res.json({ answer: buildLocalMentorFallback(cleanQuestion), success: true });
    }

    return res.json({ answer, success: true });
  } catch (error: any) {
    console.error('Error in /api/ask-mentor, providing local alchemical fallback:', error?.name || 'UpstreamError');
    return res.json({ answer: buildLocalMentorFallback(cleanQuestion), success: true });
  }
});

// Reject unknown API routes with JSON instead of SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  return res.status(404).json({
    error: 'NOT_FOUND',
    message: 'Ruta de API no encontrada.',
  });
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const entryName = path.basename(__filename);
  const isCompiledProdEntry = entryName === 'server.mjs' || entryName === 'server.js';
  if (isCompiledProdEntry && !process.env.NODE_ENV) {
    process.env.NODE_ENV = 'production';
  }
  const isProd = process.env.NODE_ENV === 'production' || isCompiledProdEntry;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const candidateFromCwd = path.resolve(process.cwd(), 'dist');
    const distPath = fs.existsSync(path.resolve(__dirname, 'index.html'))
      ? __dirname
      : fs.existsSync(path.resolve(candidateFromCwd, 'index.html'))
        ? candidateFromCwd
        : path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (path.extname(req.path)) {
        return res.status(404).end();
      }
      return res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DermaTime server running on http://localhost:${PORT} (0.0.0.0:${PORT})`);
  });
}

startServer();
