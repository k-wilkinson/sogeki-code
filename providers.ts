/**
 * providers.ts — LLM Provider Adapters
 *
 * Abstracts LLM backends behind a common interface.
 * Anthropic is primary; any OpenAI-compatible server is the fallback.
 *
 * Local options: Ollama (http://localhost:11434/v1),
 *                LM Studio (http://localhost:1234/v1),
 *                llama.cpp server, LocalAI, etc.
 */

import Anthropic from '@anthropic-ai/sdk';

export interface LLMProvider {
  name: string;
  complete(params: {
    system: string;
    user: string;
    model: string;
    maxTokens?: number;
  }): Promise<string>;
}

// ── Anthropic ────────────────────────────────────────────────────────────────

export class AnthropicProvider implements LLMProvider {
  readonly name = 'anthropic';
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async complete({ system, user, model, maxTokens = 8096 }: Parameters<LLMProvider['complete']>[0]): Promise<string> {
    const response = await this.client.messages.create({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    });
    return response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map(b => b.text)
      .join('');
  }
}

// ── OpenAI-compatible (local) ─────────────────────────────────────────────────

export class LocalProvider implements LLMProvider {
  readonly name: string;
  private baseUrl: string;
  private apiKey: string;

  constructor(
    baseUrl = process.env.SOGEKI_LOCAL_URL ?? 'http://localhost:11434/v1',
    apiKey = process.env.SOGEKI_LOCAL_API_KEY ?? 'local',
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
    // Derive a friendly name from the URL
    const host = new URL(this.baseUrl).port;
    this.name = host === '11434' ? 'ollama' : host === '1234' ? 'lm-studio' : 'local';
  }

  async complete({ system, user, model, maxTokens = 8096 }: Parameters<LLMProvider['complete']>[0]): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`${res.status} ${body}`);
    }

    const data = await res.json() as {
      choices: { message: { content: string } }[];
    };
    return data.choices[0]?.message?.content ?? '';
  }
}

// ── Provider chain ────────────────────────────────────────────────────────────

/**
 * Returns ordered list of providers to try.
 * Anthropic is first if ANTHROPIC_API_KEY is set.
 * Local is always appended if SOGEKI_LOCAL_URL or a local server
 * is likely reachable (Ollama default port).
 */
export function buildProviderChain(options: {
  model: string;
  localModel?: string;
}): { providers: { provider: LLMProvider; model: string }[] } {
  const chain: { provider: LLMProvider; model: string }[] = [];

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    chain.push({ provider: new AnthropicProvider(apiKey), model: options.model });
  }

  const localUrl = process.env.SOGEKI_LOCAL_URL ?? 'http://localhost:11434/v1';
  const localModel = options.localModel
    ?? process.env.SOGEKI_LOCAL_MODEL
    ?? 'llama3.2';
  chain.push({ provider: new LocalProvider(localUrl), model: localModel });

  return { providers: chain };
}

/** Errors that should trigger fallback to next provider (not retryable). */
export function isFallbackError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('401') ||        // auth failure
    msg.includes('403') ||        // permission denied
    msg.includes('ECONNREFUSED') ||
    msg.includes('fetch failed') ||
    msg.includes('authentication_error')
  );
}
