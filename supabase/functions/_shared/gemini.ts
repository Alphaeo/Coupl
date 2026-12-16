// Google AI Studio (Gemini API). The key lives only in the GEMINI_API_KEY secret.
// Tries each model in turn while the previous one is overloaded (503) or rate-limited (429).
export async function generate(models: string[], body: unknown, tag: string): Promise<string | null> {
  const payload = JSON.stringify(body);
  let res!: Response;
  for (const model of models) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') ?? '', 'Content-Type': 'application/json' },
      body: payload,
    });
    if (res.status !== 503 && res.status !== 429) break;
    console.error(tag, model, res.status, await res.text());
  }
  if (!res.ok) {
    if (!res.bodyUsed) console.error(tag, res.status, await res.text());
    return null;
  }
  const data = await res.json();
  const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
  if (!text) console.error(tag, 'vide', data.modelVersion, data.candidates?.[0]?.finishReason, JSON.stringify(data.promptFeedback ?? {}));
  return text;
}
