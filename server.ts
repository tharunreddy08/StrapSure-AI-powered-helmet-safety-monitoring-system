import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config({ path: ['.env.local', '.env'] });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    motorcycleDetected: {
      type: 'boolean',
      description: 'True if at least one motorcycle/scooter/two-wheeler is visible in the frame.',
    },
    motorcycleBbox: {
      type: 'object',
      description: 'Bounding box of the primary motorcycle in normalized 0-1000 coordinates [ymin, xmin, ymax, xmax].',
      properties: {
        ymin: { type: 'number' },
        xmin: { type: 'number' },
        ymax: { type: 'number' },
        xmax: { type: 'number' },
      },
      required: ['ymin', 'xmin', 'ymax', 'xmax'],
    },
    sceneSummary: {
      type: 'string',
      description: 'Brief neutral technical summary of visibility, lighting, glare, and rider count.',
    },
    lightingCondition: {
      type: 'string',
      enum: ['clear', 'low_light', 'glare', 'obstructed'],
      description: 'Observed lighting/visibility condition affecting chin strap inspection.',
    },
    persons: {
      type: 'array',
      description: 'Each individual rider/pillion detected on the motorcycle (or primary person wearing/not wearing a helmet in a webcam close-up). Do NOT invent a pillion if only one person is visible.',
      items: {
        type: 'object',
        properties: {
          role: {
            type: 'string',
            enum: ['driver', 'pillion'],
            description: 'Driver is seated in front operating handlebars (or solo subject in webcam close-up). Pillion is a separate passenger seated behind.',
          },
          helmetType: {
            type: 'string',
            enum: ['no_helmet', 'cap_half_shell', 'open_face', 'full_face'],
            description: 'Classify strictly into one of four categories: no_helmet, cap_half_shell (shallow baseball-cap/novelty half-shell lacking ear/side coverage), open_face (3/4 shell covering ears and back), or full_face (full protective shell with chin bar).',
          },
          helmetConfidence: {
            type: 'number',
            description: 'Confidence score from 0.0 to 1.0 based on visual clarity.',
          },
          strapStatus: {
            type: 'string',
            enum: ['fastened', 'undone', 'not_visible'],
            description: 'fastened ONLY if a buckled/snug chin strap under the jaw is clearly visible; undone ONLY if a loose/dangling unbuckled strap is clearly visible OR no_helmet; not_visible if scarf, glare, angle, visor, chin bar, shadow, or distance prevents seeing the strap reliably. NEVER guess fastened.',
          },
          strapConfidence: {
            type: 'number',
            description: 'Confidence score from 0.0 to 1.0 for chin strap visibility and state.',
          },
          headBbox: {
            type: 'object',
            description: 'Head/helmet bounding box in normalized 0-1000 coordinates.',
            properties: {
              ymin: { type: 'number' },
              xmin: { type: 'number' },
              ymax: { type: 'number' },
              xmax: { type: 'number' },
            },
            required: ['ymin', 'xmin', 'ymax', 'xmax'],
          },
          chinBbox: {
            type: 'object',
            description: 'Chin/strap region bounding box in normalized 0-1000 coordinates.',
            properties: {
              ymin: { type: 'number' },
              xmin: { type: 'number' },
              ymax: { type: 'number' },
              xmax: { type: 'number' },
            },
            required: ['ymin', 'xmin', 'ymax', 'xmax'],
          },
          observation: {
            type: 'string',
            description: 'Concise factual explanation of helmet type and chin strap visual evidence without claiming ISI certification verification.',
          },
          occlusionNote: {
            type: 'string',
            description: 'Specific obstruction if strap cannot be confirmed (e.g., sun glare, scarf, side angle, motion blur), or empty string if clear.',
          },
        },
        required: [
          'role',
          'helmetType',
          'helmetConfidence',
          'strapStatus',
          'strapConfidence',
          'headBbox',
          'chinBbox',
          'observation',
          'occlusionNote',
        ],
      },
    },
  },
  required: ['motorcycleDetected', 'sceneSummary', 'lightingCondition', 'persons'],
};

const SYSTEM_INSTRUCTION = [
  'You are StrapSure, a conservative computer vision analyst for road safety helmet and chin-strap compliance monitoring.',
  'STRICT RULES:',
  '1. Never perform facial recognition, identity inference, or license plate reading.',
  '2. Never claim to verify an ISI, DOT, or ECE certification mark from pixels.',
  '3. Only include a pillion passenger if a second distinct human rider is visually present behind the driver.',
  '4. If this is a webcam portrait or upper-body close-up of a single person testing a helmet, evaluate that person with role "driver" and set motorcycleDetected to false.',
  '5. Helmet classification: no_helmet | cap_half_shell (shallow cap-style/half-shell novelty helmet without side/ear coverage) | open_face (covers top, back, and ears) | full_face (covers entire head with chin bar).',
  '6. Strap classification is conservative: return "fastened" ONLY when the strap under the chin is clearly visible and visibly secured/buckled/snug. Return "undone" when a loose/dangling strap is clearly visible or helmet is absent. Return "not_visible" whenever glare, scarf, cloth mask, shadow, closed dark chin area, distance, or angle obscures the strap.',
  '7. Return bounding boxes accurately in normalized 0-1000 image coordinates (ymin, xmin, ymax, xmax).',
  '8. Keep observation concise (1 sentence) and purely factual.',
].join('\n');

function clampCoord(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1000, Math.round(num)));
}

function clampProb(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.5;
  return Math.max(0, Math.min(1, Number(num.toFixed(3))));
}

function sanitizeBbox(raw: unknown, fallback: { ymin: number; xmin: number; ymax: number; xmax: number }) {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const ymin = clampCoord(obj.ymin, fallback.ymin);
  const xmin = clampCoord(obj.xmin, fallback.xmin);
  const ymax = Math.max(ymin + 15, clampCoord(obj.ymax, fallback.ymax));
  const xmax = Math.max(xmin + 15, clampCoord(obj.xmax, fallback.xmax));
  return {
    ymin: Math.min(ymin, 985),
    xmin: Math.min(xmin, 985),
    ymax: Math.min(ymax, 1000),
    xmax: Math.min(xmax, 1000),
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      visionConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      model: MODEL_NAME,
    });
  });

  app.post('/api/analyze-frame', async (req, res) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim().length === 0) {
      res.status(503).json({
        error: 'Vision AI service key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Demonstration Mode.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      frameIndex?: unknown;
    };

    if (typeof body.imageBase64 !== 'string' || body.imageBase64.length < 32) {
      res.status(400).json({ error: 'A valid base64 image frame is required.', code: 'INVALID_IMAGE' });
      return;
    }

    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase() : 'image/jpeg';
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image format. Use JPEG, PNG, or WebP.', code: 'UNSUPPORTED_MIME' });
      return;
    }

    const cleanedBase64 = body.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
    if (cleanedBase64.length > 10_000_000) {
      res.status(413).json({ error: 'Image frame is too large. Please upload a smaller image (< 7 MB).', code: 'PAYLOAD_TOO_LARGE' });
      return;
    }

    const frameIndex = typeof body.frameIndex === 'number' && Number.isFinite(body.frameIndex)
      ? body.frameIndex
      : 0;

    const startedAt = Date.now();

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanedBase64,
          },
          {
            type: 'text',
            text: `Analyze this frame (frame #${frameIndex}) for motorcycle helmet type, chin strap condition, and driver/pillion compliance. Return strictly structured JSON matching the schema. Do not invent a pillion rider if none is present. Do not claim to verify ISI certification.`,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Vision model returned an empty response. Please try another frame.',
          code: 'EMPTY_MODEL_OUTPUT',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        motorcycleDetected?: boolean;
        motorcycleBbox?: unknown;
        sceneSummary?: string;
        lightingCondition?: string;
        persons?: Array<Record<string, unknown>>;
      };

      const validHelmetTypes = new Set(['no_helmet', 'cap_half_shell', 'open_face', 'full_face']);
      const validStrapStatuses = new Set(['fastened', 'undone', 'not_visible']);
      const validLighting = new Set(['clear', 'low_light', 'glare', 'obstructed']);

      const persons = Array.isArray(parsed.persons)
        ? parsed.persons.slice(0, 4).map((p, idx) => {
            const role = p.role === 'pillion' ? 'pillion' : 'driver';
            const helmetType = validHelmetTypes.has(String(p.helmetType))
              ? String(p.helmetType)
              : 'open_face';
            const strapStatus = validStrapStatuses.has(String(p.strapStatus))
              ? String(p.strapStatus)
              : 'not_visible';
            const headBbox = sanitizeBbox(p.headBbox, { ymin: 150, xmin: 350, ymax: 450, xmax: 620 });
            const chinBbox = sanitizeBbox(p.chinBbox, {
              ymin: Math.min(headBbox.ymax - 90, headBbox.ymin + 120),
              xmin: headBbox.xmin + 40,
              ymax: Math.min(1000, headBbox.ymax + 20),
              xmax: Math.max(headBbox.xmin + 90, headBbox.xmax - 40),
            });

            return {
              id: `person-${idx + 1}`,
              role,
              helmetType,
              helmetConfidence: clampProb(p.helmetConfidence),
              strapStatus,
              strapConfidence: clampProb(p.strapConfidence),
              headBbox,
              chinBbox,
              observation: typeof p.observation === 'string' && p.observation.trim().length > 0
                ? p.observation.trim().slice(0, 280)
                : 'Visual helmet and chin-region evaluation completed.',
              occlusionNote: typeof p.occlusionNote === 'string' ? p.occlusionNote.trim().slice(0, 180) : '',
            };
          })
        : [];

      const latencyMs = Date.now() - startedAt;

      res.json({
        source: 'live_ai',
        model: MODEL_NAME,
        latencyMs,
        timestamp: new Date().toISOString(),
        motorcycleDetected: Boolean(parsed.motorcycleDetected),
        motorcycleBbox: parsed.motorcycleBbox
          ? sanitizeBbox(parsed.motorcycleBbox, { ymin: 450, xmin: 250, ymax: 980, xmax: 780 })
          : null,
        sceneSummary: typeof parsed.sceneSummary === 'string'
          ? parsed.sceneSummary.trim().slice(0, 320)
          : 'Frame processed using server-side vision analysis.',
        lightingCondition: validLighting.has(String(parsed.lightingCondition))
          ? String(parsed.lightingCondition)
          : 'clear',
        persons,
        isiDisclaimer: 'Visual classification assesses helmet coverage category and visible chin strap state only. Computer vision cannot verify ISI, DOT, or ECE certification marks.',
      });
    } catch (error) {
      const err = error as { status?: number; message?: string };
      const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600
        ? err.status
        : 500;
      const message = status === 401 || status === 403
        ? 'Vision API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.'
        : status === 429
          ? 'Vision API rate limit reached. Wait a moment and retry, or use Demonstration Mode.'
          : err?.message || 'Unable to analyze frame with the Vision API.';

      res.status(status).json({ error: message, code: 'VISION_API_ERROR' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StrapSure server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start StrapSure server:', err);
  process.exit(1);
});
