// src/lib/api-clients.ts

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

// Anthropic
const anthropicKey = import.meta.env.VITE_ANTHROPIC_API_KEY
export const anthropic = anthropicKey
  ? new Anthropic({
      apiKey: anthropicKey,
      dangerouslyAllowBrowser: true
    })
  : null

// OpenAI
const openaiKey = import.meta.env.VITE_OPENAI_API_KEY
export const openai = openaiKey
  ? new OpenAI({
      apiKey: openaiKey,
      dangerouslyAllowBrowser: true
    })
  : null

export function isAnthropicAvailable(): boolean {
  return anthropic !== null
}

export function isOpenAIAvailable(): boolean {
  return openai !== null
}

export function checkAPIAvailability(provider: 'anthropic' | 'openai'): void {
  if (provider === 'anthropic' && !anthropic) {
    throw new Error('Anthropic API key not configured')
  }
  if (provider === 'openai' && !openai) {
    throw new Error('OpenAI API key not configured')
  }
}