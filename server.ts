import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '100kb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isTransient = status === 500 || status === 502 || status === 503 || status === 504;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

app.post('/api/parse-log', async (req: Request, res: Response) => {
  try {
    const body = req.body as { text?: unknown; defaultDate?: unknown };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const defaultDate =
      typeof body.defaultDate === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(body.defaultDate)
        ? body.defaultDate
        : new Date().toISOString().slice(0, 10);

    if (!text) {
      res.status(400).json({ error: 'Please enter a sentence describing your day to parse.' });
      return;
    }

    if (text.length > 1500) {
      res.status(400).json({ error: 'Input is too long. Please keep your daily summary under 1,500 characters.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Current default log date: ${defaultDate}\nUser check-in text: "${text}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a precise data parser for a Daily Habit & Fitness Tracker. Extract structured daily log fields from the user\'s natural-language sentence. ' +
            'Rules: ' +
            '1) date: Use YYYY-MM-DD format. If the user mentions a specific date or relative day like "yesterday", compute it relative to the provided default date; otherwise use the provided default date. ' +
            '2) proteinIntake: Numeric grams of protein (0 to 1000). Use 0 if not mentioned. ' +
            '3) gymAttended: true if the user went to the gym, lifted weights, or trained a muscle group (e.g., legs, push, pull, upper, chest, back, workout); false if rest day, skipped, sick, or not mentioned. ' +
            '4) cardioCompleted: true if the user did cardio, treadmill, running, cycling, incline walk, etc.; false otherwise. ' +
            '5) gymNotes: Short clean summary of the workout or rest/reason (max 280 chars). Empty string if none. ' +
            '6) typingClass: true if the user practiced or attended typing class or took a typing test; false otherwise. ' +
            '7) typingNotes: Recorded WPM, accuracy, or drill notes (max 280 chars). Empty string if none. ' +
            '8) impulseControl: true if impulse control was maintained ("yes", "good", "clean", "controlled", "full impulse control"); false if slipped/no/not mentioned. ' +
            '9) sleepHours: Numeric hours of sleep (0 to 24, decimals allowed like 8.5). Use 0 if not mentioned. ' +
            '10) bodyWeight: Numeric kilograms (20 to 350, decimals allowed like 95.5) if weighed, or null if not mentioned. Convert lbs to kg (divide by 2.20462, round to 1 decimal) if user writes lbs. ' +
            '11) generalNotes: Any extra habits, travel, workshops, health status, or reflections (max 480 chars). Empty string if none.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING, description: 'Log date in YYYY-MM-DD format' },
              proteinIntake: { type: Type.NUMBER, description: 'Protein intake in grams' },
              gymAttended: { type: Type.BOOLEAN, description: 'Whether gym workout was done' },
              cardioCompleted: { type: Type.BOOLEAN, description: 'Whether 20-30m cardio was completed' },
              gymNotes: { type: Type.STRING, description: 'Workout notes or rest notes' },
              typingClass: { type: Type.BOOLEAN, description: 'Whether typing class was attended' },
              typingNotes: { type: Type.STRING, description: 'Typing speed WPM or notes' },
              impulseControl: { type: Type.BOOLEAN, description: 'Whether impulse control was maintained' },
              sleepHours: { type: Type.NUMBER, description: 'Hours of sleep' },
              bodyWeight: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Body weight in kg or null if not mentioned',
              },
              generalNotes: { type: Type.STRING, description: 'Other habits or general notes' },
            },
            required: [
              'date',
              'proteinIntake',
              'gymAttended',
              'cardioCompleted',
              'gymNotes',
              'typingClass',
              'typingNotes',
              'impulseControl',
              'sleepHours',
              'generalNotes',
            ],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;

    const safeDate =
      typeof parsed.date === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(parsed.date)
        ? parsed.date
        : defaultDate;

    const safeProtein =
      typeof parsed.proteinIntake === 'number' && Number.isFinite(parsed.proteinIntake)
        ? Math.min(1000, Math.max(0, Math.round(parsed.proteinIntake * 10) / 10))
        : 0;

    const safeSleep =
      typeof parsed.sleepHours === 'number' && Number.isFinite(parsed.sleepHours)
        ? Math.min(24, Math.max(0, Math.round(parsed.sleepHours * 10) / 10))
        : 0;

    const safeWeight =
      typeof parsed.bodyWeight === 'number' &&
      Number.isFinite(parsed.bodyWeight) &&
      parsed.bodyWeight >= 20 &&
      parsed.bodyWeight <= 350
        ? Math.round(parsed.bodyWeight * 10) / 10
        : null;

    res.json({
      parsed: {
        date: safeDate,
        proteinIntake: safeProtein,
        gymAttended: Boolean(parsed.gymAttended),
        cardioCompleted: Boolean(parsed.cardioCompleted),
        gymNotes: typeof parsed.gymNotes === 'string' ? parsed.gymNotes.slice(0, 300) : '',
        typingClass: Boolean(parsed.typingClass),
        typingNotes: typeof parsed.typingNotes === 'string' ? parsed.typingNotes.slice(0, 300) : '',
        impulseControl: Boolean(parsed.impulseControl),
        sleepHours: safeSleep,
        bodyWeight: safeWeight,
        generalNotes: typeof parsed.generalNotes === 'string' ? parsed.generalNotes.slice(0, 500) : '',
      },
    });
  } catch (err: unknown) {
    console.error('Error in /api/parse-log:', err);
    const message = err instanceof Error ? err.message : String(err);

    if (message === 'GEMINI_API_KEY_MISSING' || message.includes('API_KEY_INVALID') || message.includes('403') || message.includes('PERMISSION_DENIED')) {
      res.status(503).json({
        error: 'Gemini API key is not configured or invalid. Please check your key in Settings > Secrets.',
      });
      return;
    }

    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Gemini rate limit reached. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.',
      });
      return;
    }

    res.status(500).json({
      error: 'Unable to parse your entry with Gemini right now. Please try again or use the manual tap buttons below.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
