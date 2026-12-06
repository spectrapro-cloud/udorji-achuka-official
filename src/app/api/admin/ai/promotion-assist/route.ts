import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ProviderResult = { caption: string; provider: 'gemini' | 'groq'; model: string };

function extractGemini(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const steps = (data as { steps?: unknown[] }).steps;
  if (!Array.isArray(steps)) return '';
  return steps
    .filter((step): step is { type?: string; content?: unknown[] } => Boolean(step) && typeof step === 'object')
    .filter(step => step.type === 'model_output' && Array.isArray(step.content))
    .flatMap(step => step.content || [])
    .filter((part): part is { type?: string; text?: string } => Boolean(part) && typeof part === 'object')
    .filter(part => part.type === 'text' && typeof part.text === 'string')
    .map(part => part.text || '')
    .join('\n')
    .trim();
}

async function askGemini(prompt: string): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  if (!key) throw new Error('Gemini is not configured.');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ model, input: prompt, store: false, generation_config: { thinking_level: 'low', max_output_tokens: 700 } }),
    cache: 'no-store',
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error('Gemini request failed.');
  const caption = extractGemini(await response.json());
  if (!caption) throw new Error('Gemini returned an empty response.');
  return { caption, provider: 'gemini', model };
}

async function askGroq(prompt: string): Promise<ProviderResult> {
  const key = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  if (!key) throw new Error('Groq is not configured.');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.65,
      max_completion_tokens: 700,
      messages: [
        { role: 'system', content: 'You are the editorial assistant for an artist promotion studio. Follow the user-provided facts exactly. Never invent release dates, venues, prices, links, credits, awards, collaborations, availability, endorsements, or promises. Return only the requested post copy, without commentary.' },
        { role: 'user', content: prompt },
      ],
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error('Groq request failed.');
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  const caption = data.choices?.[0]?.message?.content?.trim() || '';
  if (!caption) throw new Error('Groq returned an empty response.');
  return { caption, provider: 'groq', model };
}

export async function POST(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
  const kind = body.kind;
  const targets = body.targets;
  const validTargets = ['facebook', 'instagram', 'youtube', 'tiktok'];
  if (!title || title.length > 160 || caption.length > 4000 || !['music', 'video', 'photo', 'announcement'].includes(String(kind)) || !Array.isArray(targets) || targets.length > 4 || !targets.every(item => typeof item === 'string' && validTargets.includes(item))) {
    return NextResponse.json({ error: 'Provide a valid title, content type and target channels.' }, { status: 400 });
  }

  const prompt = [
    'Prepare one polished, engaging social-media campaign caption for the artist Udorji Achuka.',
    'Adapt wording for these selected channels: ' + (targets.length ? targets.join(', ') : 'general social media') + '.',
    'Content type: ' + String(kind) + '.',
    'Campaign title: ' + title,
    'Existing user-provided copy and facts (may be empty): ' + (caption || '[No additional facts supplied]'),
    'Rules: preserve names and facts exactly; do not invent release dates, links, locations, prices, credits, streaming availability, collaborations, achievements, or calls to action that require unknown details. Use concise platform-friendly wording and relevant hashtags only when appropriate. If important information is missing, use neutral wording rather than making it up. Return only the finished caption.',
  ].join('\n\n');

  const errors: string[] = [];
  if (process.env.GEMINI_API_KEY) {
    try {
      const result = await askGemini(prompt);
      return NextResponse.json({ caption: result.caption, provider: result.provider, model: result.model }, { headers: { 'Cache-Control': 'no-store' } });
    } catch { errors.push('Gemini unavailable'); }
  }
  if (process.env.GROQ_API_KEY) {
    try {
      const result = await askGroq(prompt);
      return NextResponse.json({ caption: result.caption, provider: result.provider, model: result.model }, { headers: { 'Cache-Control': 'no-store' } });
    } catch { errors.push('Groq unavailable'); }
  }
  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
    return NextResponse.json({ error: 'AI is not configured yet. Add GEMINI_API_KEY or GROQ_API_KEY in Render to enable AI caption preparation.' }, { status: 503 });
  }
  return NextResponse.json({ error: 'AI providers could not complete this request. ' + errors.join('; ') + '. Please try again later.' }, { status: 502 });
}
