import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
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
app.post('/api/engineer-advice', async (req, res) => {
  try {
    const { ingredients = [], skinType = 'Mixta', concern = 'Mantenimiento', userContext = '' } = req.body;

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
- Ingredientes seleccionados: ${ingredients.join(', ') || 'Ninguno especificado'}
- Tipo de piel objetivo: ${skinType}
- Necesidad o preocupación: ${concern}
${userContext ? `- Contexto de la rutina: ${userContext}` : ''}

Por favor, actúa como el Maestro Alquimio: analiza esta pócima/rutina con tu sabiduría, explica el porqué químico y da tu bendición o consejo seguro en español.`;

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
      } catch (err: any) {
        if (attempts >= 2) throw err;
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    const advice = response?.text || '';
    return res.json({ advice, success: true });
  } catch (error: any) {
    console.error('Error in /api/engineer-advice:', error);
    return res.status(500).json({
      error: 'GENERATION_ERROR',
      message: error?.message || 'Error al consultar al Maestro Alquimio.',
    });
  }
});

// Interactive Q&A with Maestro Alquimio
app.post('/api/ask-mentor', async (req, res) => {
  try {
    const { question = '', context = '' } = req.body;

    if (!question.trim()) {
      return res.status(400).json({ error: 'EMPTY_QUESTION', message: 'Por favor escribe una pregunta.' });
    }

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

    const prompt = `Pregunta del aprendiz: "${question}"
${context ? `Contexto del laboratorio: ${context}` : ''}

Por favor responde como el Maestro Alquimio en español.`;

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
      } catch (err: any) {
        if (attempts >= 2) throw err;
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    const answer = response?.text || '';
    return res.json({ answer, success: true });
  } catch (error: any) {
    console.error('Error in /api/ask-mentor, providing local alchemical fallback:', error);
    const qLower = (req.body.question || '').toLowerCase();

    // Check if question is outside skincare scope
    const isSkincareRelated =
      /piel|sol|crema|grano|acn|mancha|arruga|poro|ácido|acido|retinol|vitamina|hidrat|barrera|ceramid|limon|tomate|bicarbonato|exfoli|solar|spf|fps|oleo|sebo|rojez|rosácea|alquimi|dermat|miel/i.test(
        qLower
      );

    if (!isSkincareRelated) {
      return res.json({
        answer:
          '¡Ah, noble aprendiz! Aunque el cosmos guarda infinitas maravillas, mis frascos y grimorios están consagrados exclusivamente a los misterios de la piel humana y sus moléculas protectoras. ¡Pregúntame sobre cualquier activo (ácidos, retinoides, ceramidas), rojeces o mitos caseros, y con alegría te responderé!',
        success: true,
      });
    }

    let fallbackText =
      '📜 Consejo del Maestro Alquimio: La salud dérmica es un balance alquímico sagrado. Prioriza siempre una barrera lipídica fuerte con ceramidas, respeta el pH ácido de tu manto (~5.0) y jamás olvides el escudo de fotoprotección solar diurno.';

    if (qLower.includes('limon') || qLower.includes('limón')) {
      fallbackText =
        '⚗️ ¡Cuidado con el limón directo!: Contiene psoralenos que, al tocar los rayos del sol, provocan fitofotodermatitis con quemaduras y manchas severas. Si buscas luminosidad, recurre a la Vitamina C bufferizada o al Ácido Azelaico.';
    } else if (qLower.includes('retinol')) {
      fallbackText =
        '⚗️ Para iniciar con Retinol: Hazlo despacio, 2 noches por semana, siempre con la piel bien seca y sellando con una crema de ceramidas. ¡Nunca lo mezcles en la misma noche con ácido glicólico o salicílico!';
    } else if (qLower.includes('barrera')) {
      fallbackText =
        '⚗️ La barrera cutánea es el escudo de tu templo facial: una matriz de ceramidas, colesterol y ácidos grasos. Cuando se altera por exceso de fricción o jabones fuertes, la piel se enrojece y deshidrata.';
    }

    return res.json({ answer: fallbackText, success: true });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DermaTime server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
