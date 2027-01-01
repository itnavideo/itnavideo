import { callVertexGemini } from '@/services/ai/googleCloudService';

/**
 * Internal Model Router for the AI Workforce.
 * Abstracts underlying model calls so internal AI provider names are never
 * leaked in user-facing responses, logs, or UI artifacts.
 */

export interface WorkforceTextRequest {
  systemInstruction: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface WorkforceVisionImage {
  mimeType: 'image/jpeg' | 'image/png';
  base64Data: string;
  label: string;
}

export interface WorkforceVisionRequest {
  systemInstruction: string;
  prompt: string;
  images: WorkforceVisionImage[];
  temperature?: number;
}

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

export async function callWorkforceJson<T>(req: WorkforceTextRequest): Promise<T | null> {
  try {
    const raw = await callVertexGemini({
      systemPrompt: req.systemInstruction,
      prompt: req.prompt,
      temperature: req.temperature ?? 0.35,
    });

    if (!raw) return null;
    const cleaned = stripMarkdownJsonFence(raw);
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.warn('[WORKFORCE_MODEL_ROUTER] Structured text call failed:', err instanceof Error ? err.message : 'unknown');
    return null;
  }
}

export async function callWorkforceVisionJson<T>(req: WorkforceVisionRequest): Promise<T | null> {
  try {
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey || req.images.length === 0) return null;

    const parts: Array<Record<string, unknown>> = [
      { text: `${req.systemInstruction}\n\n${req.prompt}` },
    ];
    for (const img of req.images) {
      parts.push({ text: `Frame label: ${img.label}` });
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64Data,
        },
      });
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: req.temperature ?? 0.2,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) return null;
    return JSON.parse(stripMarkdownJsonFence(text)) as T;
  } catch (err) {
    console.warn('[WORKFORCE_MODEL_ROUTER] Vision inspection call failed:', err instanceof Error ? err.message : 'unknown');
    return null;
  }
}
