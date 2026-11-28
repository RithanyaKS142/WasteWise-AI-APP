import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || status === 500 || status === 503 || status === undefined;
      if (!retryable || attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

const ALLOWED_LANGUAGES = new Set(['en', 'ta', 'hi']);
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  hi: 'Hindi (हिन्दी)',
};

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health and capability status (never leaks secrets)
app.get('/api/health', (_req, res) => {
  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() &&
      process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
  );
  res.json({
    ok: true,
    aiConfigured,
    translationConfigured: aiConfigured,
    ttsConfigured: aiConfigured,
  });
});

// Server-side Voice Command NLU via Gemini
app.post('/api/voice/parse', async (req, res) => {
  try {
    const { transcript, language, availableFoods, todayDate } = req.body ?? {};
    if (typeof transcript !== 'string' || transcript.trim().length === 0 || transcript.length > 1000) {
      return res.status(400).json({ error: 'Invalid transcript input.' });
    }
    const lang = typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'en';
    const foodsList = Array.isArray(availableFoods)
      ? availableFoods
          .slice(0, 120)
          .map((f: { id?: string; name?: string; defaultUnit?: string }) => ({
            id: String(f?.id ?? ''),
            name: String(f?.name ?? ''),
            defaultUnit: String(f?.defaultUnit ?? 'plates'),
          }))
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI voice service not configured. Please set GEMINI_API_KEY in Settings > Secrets.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const safeToday =
      typeof todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayDate)
        ? todayDate
        : new Date().toISOString().slice(0, 10);

    const prompt = `You are the kitchen command parser for WasteWise AI.
User language: ${LANGUAGE_NAMES[lang]} (${lang}).
Today's date: ${safeToday}.
Available foods in the kitchen catalog: ${JSON.stringify(foodsList)}

User command: "${transcript.trim()}"

Extract the structured kitchen action:
- intent:
  - "plan_meal": User wants to plan/cook a dish for an amount/headcount (e.g., "I need chicken biryani for 600 people", "Add 200 plates of dosa")
  - "record_prepared": User is reporting how much was prepared or available to cook (e.g., "I have 50 kilograms of rice", "We prepared 300 plates of idli")
  - "record_waste": User is reporting consumed, leftover, or discarded food (e.g., "Record 12 kilograms of discarded rice", "We discarded 5 plates of dosa")
  - "query_waste": User is asking how much food was wasted or prepared today/this week, or asking to show the waste report (e.g., "How much food was wasted today?", "Show today's waste report")
  - "get_recipe": User is asking for a recipe or cooking steps (e.g., "Give me the vegetable biryani recipe")
  - "clarify": The command is ambiguous or missing critical values (e.g. missing food name or quantity for a plan/waste action)
  - "unknown": Unrelated to kitchen operations
- Set openReports to true if the user explicitly asks to view/show the waste report, otherwise false.
- Match matchedFoodId to the closest id from availableFoods if present, otherwise empty string.
- Allowed units: "customers", "plates", "servings", "kilograms", "grams", "litres", "millilitres", "pieces". Normalize "people"/"guests"/"persons" to "customers", "kg" to "kilograms", "g" to "grams", "l" to "litres", "ml" to "millilitres".
- Allowed mealPeriod: "breakfast", "lunch", "dinner", "snacks", or "" if unspecified.
- Write followUpQuestion and confirmationSummary strictly in ${LANGUAGE_NAMES[lang]}.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: { type: Type.STRING },
              foodName: { type: Type.STRING },
              matchedFoodId: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              date: { type: Type.STRING },
              mealPeriod: { type: Type.STRING },
              wasteField: { type: Type.STRING },
              openReports: { type: Type.BOOLEAN },
              missingFields: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              followUpQuestion: { type: Type.STRING },
              confirmationSummary: { type: Type.STRING },
            },
            required: ['intent', 'foodName', 'missingFields', 'confirmationSummary'],
          },
        },
      })
    );

    const parsed = safeJsonParse<Record<string, unknown>>(response.text, {});
    return res.json(parsed);
  } catch (err) {
    console.error('Voice parse error:', err);
    return res.status(502).json({
      error: 'Failed to process voice command through AI service.',
      code: 'AI_UPSTREAM_ERROR',
    });
  }
});

// Server-side Dynamic Content Translation via Gemini
app.post('/api/translate', async (req, res) => {
  try {
    const { texts, targetLanguage } = req.body ?? {};
    if (!Array.isArray(texts) || texts.length === 0 || texts.length > 50) {
      return res.status(400).json({ error: 'Invalid texts array.' });
    }
    const lang =
      typeof targetLanguage === 'string' && ALLOWED_LANGUAGES.has(targetLanguage)
        ? targetLanguage
        : null;
    if (!lang) {
      return res.status(400).json({ error: 'Unsupported target language.' });
    }

    const sanitizedTexts = texts.map((t) => String(t ?? '').slice(0, 1500));
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Translation service not configured',
        code: 'TRANSLATION_NOT_CONFIGURED',
      });
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Translate each string in this JSON array into ${LANGUAGE_NAMES[lang]}. Preserve all numbers, units, and culinary precision. Return a JSON object with a "translations" array of the exact same length and order.\nInput: ${JSON.stringify(sanitizedTexts)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['translations'],
          },
        },
      })
    );

    const parsed = safeJsonParse<{ translations?: string[] }>(response.text, {});
    if (!Array.isArray(parsed.translations)) {
      return res.status(502).json({ error: 'Unexpected translation response.' });
    }
    return res.json({ translations: parsed.translations });
  } catch (err) {
    console.error('Translation error:', err);
    return res.status(502).json({
      error: 'Translation service error.',
      code: 'TRANSLATION_UPSTREAM_ERROR',
    });
  }
});

// Server-side Suggested Recipe Draft via Gemini (ALWAYS tagged status: 'suggested')
app.post('/api/recipes/suggest', async (req, res) => {
  try {
    const { dishName, servings, language } = req.body ?? {};
    if (typeof dishName !== 'string' || dishName.trim().length < 2 || dishName.length > 120) {
      return res.status(400).json({ error: 'Invalid dish name.' });
    }
    const desiredServings = Number(servings) > 0 && Number(servings) <= 50000 ? Number(servings) : 100;
    const lang = typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'en';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI recipe suggestion service not configured.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create a commercial institutional-kitchen draft recipe for "${dishName.trim()}" scaled for ${desiredServings} standard servings.
Write the recipe name, equipment, ingredient names, and step-by-step instructions in ${LANGUAGE_NAMES[lang]}.
Clearly classify each ingredient's weightType as either "raw" or "cooked".
Use allowed ingredient units: "kilograms", "grams", "litres", "millilitres", "pieces".
Keep steps practical for canteen cooks.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              standardServings: { type: Type.NUMBER },
              prepMinutes: { type: Type.NUMBER },
              cookMinutes: { type: Type.NUMBER },
              equipment: { type: Type.STRING },
              equipmentCapacity: { type: Type.NUMBER },
              equipmentCapacityUnit: { type: Type.STRING },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    standardQuantity: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    weightType: { type: Type.STRING },
                  },
                  required: ['name', 'standardQuantity', 'unit', 'weightType'],
                },
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'name',
              'standardServings',
              'prepMinutes',
              'cookMinutes',
              'equipment',
              'equipmentCapacity',
              'ingredients',
              'steps',
            ],
          },
        },
      })
    );

    const parsed = safeJsonParse<Record<string, unknown>>(response.text, {});
    return res.json({
      ...parsed,
      status: 'suggested',
    });
  } catch (err) {
    console.error('Recipe suggestion error:', err);
    return res.status(502).json({
      error: 'Failed to generate recipe draft.',
      code: 'AI_UPSTREAM_ERROR',
    });
  }
});

// Server-side Text-to-Speech via Gemini (ensures genuine Tamil/Hindi/English audio on browsers without OS voices)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, language } = req.body ?? {};
    if (typeof text !== 'string' || text.trim().length === 0 || text.length > 1500) {
      return res.status(400).json({ error: 'Invalid TTS text.' });
    }
    const lang = typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'en';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'TTS service not configured.',
        code: 'TTS_NOT_CONFIGURED',
      });
    }

    const styleHint =
      lang === 'ta'
        ? 'Speak clearly and naturally in Tamil for a commercial kitchen cook.'
        : lang === 'hi'
        ? 'Speak clearly and naturally in Hindi for a commercial kitchen cook.'
        : 'Speak clearly and naturally in English for a commercial kitchen cook.';

    const ttsPrompt =
      lang === 'ta'
        ? `Read aloud clearly and naturally in Tamil:\n${text.trim()}`
        : lang === 'hi'
        ? `Read aloud clearly and naturally in Hindi:\n${text.trim()}`
        : `Read aloud clearly and naturally in English:\n${text.trim()}`;

    const ttsClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY?.trim(),
      apiVersion: 'v1alpha',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let response;
    try {
      response = await withRetry(() =>
        ttsClient.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: text.trim(),
                  speechMetadata: {
                    style: styleHint,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        })
      );
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      if (msg.includes('Unknown name') || msg.includes('INVALID_ARGUMENT')) {
        response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: ttsPrompt,
            config: {
              responseModalities: ['AUDIO'],
            },
          })
        );
      } else {
        throw firstErr;
      }
    }

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No audio generated.' });
    }
    return res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err) {
    const errStatus = (err as { status?: number })?.status;
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error('TTS error:', errStatus, errMsg);
    return res.status(errStatus && errStatus >= 400 && errStatus < 600 ? errStatus : 502).json({
      error: 'Failed to generate speech audio.',
      code: 'TTS_UPSTREAM_ERROR',
      detail: errMsg.slice(0, 300),
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WasteWise AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
