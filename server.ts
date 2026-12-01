import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

interface AdvisePayload {
  sectionName: string;
  birdSpecies: string;
  birdCount: number;
  hoursSinceWaterChange: number;
  latestReading: {
    ph: number;
    tds: number;
    temperature: number;
    source: string;
  } | null;
  speciesRanges: {
    verified: boolean;
    idealPhMin: number | null;
    idealPhMax: number | null;
    idealTdsMin: number | null;
    idealTdsMax: number | null;
    idealTempMin: number | null;
    idealTempMax: number | null;
    notes: string;
  } | null;
  language: 'en' | 'hi' | 'kn';
  question?: string;
  mode: 'explain' | 'chat';
}

function getLanguageInstruction(lang: 'en' | 'hi' | 'kn'): string {
  if (lang === 'hi') {
    return 'Respond strictly in clear, simple Hindi (Devanagari script) suitable for a poultry/bird farmer.';
  }
  if (lang === 'kn') {
    return 'Respond strictly in clear, simple Kannada (Kannada script) suitable for a poultry/bird farmer in Karnataka.';
  }
  return 'Respond in clear, simple, plain English suitable for a bird farmer.';
}

function buildAdvisorSystemPrompt(language: 'en' | 'hi' | 'kn'): string {
  return [
    'You are AviAqua Advisor, a cautious water hygiene assistant for bird farmers (CMR Institute of Technology Bengaluru mini project).',
    getLanguageInstruction(language),
    'STRICT SAFETY AND HONESTY RULES:',
    '1. Give ONLY general water hygiene and farm management guidance.',
    '2. State clearly that pH, TDS, and temperature sensor readings are physical/chemical indicators ONLY and CANNOT confirm or detect bacteria, viruses, parasites, toxins, or disease.',
    '3. NEVER state a medical or disease diagnosis as fact.',
    '4. Explicitly say when you are unsure or when ideal species ranges have not been entered/verified yet.',
    '5. Keep answers short, practical, and formatted in clean bullet points.',
    '6. When asked to explain a section, always cover these four labeled bullet sections concisely:',
    '   (a) What the readings suggest',
    '   (b) What to do right now',
    '   (c) Possible risks if water is not changed',
    '   (d) When to call a veterinarian',
  ].join('\n');
}

function formatAdvisorContext(payload: AdvisePayload): string {
  const ranges = payload.speciesRanges;
  const rangeSummary =
    ranges && ranges.verified
      ? `Verified ranges — pH: ${ranges.idealPhMin}-${ranges.idealPhMax}, TDS: ${ranges.idealTdsMin}-${ranges.idealTdsMax} ppm, Temp: ${ranges.idealTempMin}-${ranges.idealTempMax} C (Source note: ${ranges.notes})`
      : 'Ideal species ranges are NOT YET SET / UNVERIFIED by the user. Do not invent ranges; remind the farmer to enter ranges from a trusted veterinary/extension source.';

  const readingSummary = payload.latestReading
    ? `Latest reading (${payload.latestReading.source} data) — pH: ${payload.latestReading.ph.toFixed(2)}, TDS: ${payload.latestReading.tds.toFixed(0)} ppm, Temperature: ${payload.latestReading.temperature.toFixed(1)} C`
    : 'No sensor readings recorded for this section yet.';

  return [
    `Section: ${payload.sectionName}`,
    `Bird Species: ${payload.birdSpecies} (${payload.birdCount} birds)`,
    `Hours since water last changed: ${payload.hoursSinceWaterChange.toFixed(1)} hours`,
    readingSummary,
    rangeSummary,
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'aviaqua' });
  });

  app.post('/api/ai/advise', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as Partial<AdvisePayload>;
      if (!body || typeof body.sectionName !== 'string' || typeof body.birdSpecies !== 'string') {
        res.status(400).json({ error: 'Invalid request payload: sectionName and birdSpecies are required.' });
        return;
      }

      const language: 'en' | 'hi' | 'kn' =
        body.language === 'hi' || body.language === 'kn' ? body.language : 'en';
      const mode: 'explain' | 'chat' = body.mode === 'chat' ? 'chat' : 'explain';

      const safePayload: AdvisePayload = {
        sectionName: body.sectionName.slice(0, 64),
        birdSpecies: body.birdSpecies.slice(0, 64),
        birdCount: typeof body.birdCount === 'number' && Number.isFinite(body.birdCount) ? body.birdCount : 1,
        hoursSinceWaterChange:
          typeof body.hoursSinceWaterChange === 'number' && Number.isFinite(body.hoursSinceWaterChange)
            ? body.hoursSinceWaterChange
            : 0,
        latestReading: body.latestReading ?? null,
        speciesRanges: body.speciesRanges ?? null,
        language,
        question: typeof body.question === 'string' ? body.question.slice(0, 500) : undefined,
        mode,
      };

      const contextBlock = formatAdvisorContext(safePayload);
      const userPrompt =
        mode === 'explain'
          ? `Please explain the current water status for this bird section:\n\n${contextBlock}`
          : `Farmer question: ${safePayload.question || 'What should I check about this water?'}\n\nSection Context:\n${contextBlock}`;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: buildAdvisorSystemPrompt(language),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'Empty response received from Gemini model.' });
        return;
      }

      res.json({ advice: replyText, language });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error while contacting Gemini.';
      console.error('Gemini advise error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AviAqua server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AviAqua server:', err);
  process.exit(1);
});
