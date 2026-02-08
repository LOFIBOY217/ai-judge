// src/lib/model-config.ts

export type Provider = 'anthropic' | 'openai' | 'gemini'

export interface ModelSpec {
  provider: Provider
  displayName: string
}

export const MODEL_REGISTRY: Record<string, ModelSpec> = {
  // ===== Anthropic =====
  'claude-sonnet-4-20250514': {
    provider: 'anthropic',
    displayName: 'Claude Sonnet 4'
  },

  // ===== OpenAI =====
  'gpt-4o-mini': {
    provider: 'openai',
    displayName: 'GPT-4o Mini'
  },
  'gpt-4o': {
    provider: 'openai',
    displayName: 'GPT-4o'
  },
  'gpt-4.1-mini': {
    provider: 'openai',
    displayName: 'GPT-4.1 Mini'
  },
  'gpt-4.1': {
    provider: 'openai',
    displayName: 'GPT-4.1'
  },

  // ===== Gemini =====
  'gemini-1.5-pro': {
    provider: 'gemini',
    displayName: 'Gemini 1.5 Pro'
  }
}

export function getProvider(modelName: string): Provider {
  const spec = MODEL_REGISTRY[modelName]
  if (!spec) {
    throw new Error(`Unsupported model: ${modelName}`)
  }
  return spec.provider
}

export function getModelDisplayName(modelName: string): string {
  return MODEL_REGISTRY[modelName]?.displayName || modelName
}

export function getAvailableModels(): Array<{ id: string; name: string; provider: Provider }> {
  return Object.entries(MODEL_REGISTRY).map(([id, spec]) => ({
    id,
    name: spec.displayName,
    provider: spec.provider
  }))
}

export function getModelsByProvider(provider: Provider): string[] {
  return Object.entries(MODEL_REGISTRY)
    .filter(([_, spec]) => spec.provider === provider)
    .map(([id]) => id)
}