import Anthropic from '@anthropic-ai/sdk'
import { anthropic, openai, checkAPIAvailability } from '../api-clients'
import { getProvider } from '../model-config'
import {
  parseEvaluationResponse,
  handleAPIError,
  retryWithBackoff,
  buildSystemPrompt,
  buildUserPrompt
} from './evaluation-utils'
import {
  buildAnthropicAttachmentBlocks,
  buildOpenAIAttachmentBlocks
} from './message-builder'
import type { EvaluationResponse } from './evaluation-utils'
import type { Attachment } from '../../types'

export interface EvaluationRequest {
  judgePrompt: string
  modelName: string
  questionText: string
  questionType: string
  userAnswer: string
  promptFields?: { questionText: boolean; questionType: boolean; userAnswer: boolean }
  attachments?: Attachment[]
}

export type { EvaluationResponse }

export async function evaluateAnswer(
  request: EvaluationRequest
): Promise<EvaluationResponse> {
  const provider = getProvider(request.modelName)

  switch (provider) {
    case 'anthropic':
      return evaluateWithAnthropic(request)
    case 'openai':
      return evaluateWithOpenAI(request)
    case 'gemini':
      throw new Error('Gemini provider not implemented yet')
    default:
      throw new Error(`Unknown provider for model: ${request.modelName}`)
  }
}

async function evaluateWithAnthropic(
  request: EvaluationRequest
): Promise<EvaluationResponse> {
  checkAPIAvailability('anthropic')

  try {
    const systemPrompt = buildSystemPrompt(request.judgePrompt)
    const userPrompt = buildUserPrompt(
      request.questionType,
      request.questionText,
      request.userAnswer,
      request.promptFields
    )

    // Build message content — text only or multimodal with attachments
    let userContent: any
    if (request.attachments && request.attachments.length > 0) {
      const attachmentBlocks = await buildAnthropicAttachmentBlocks(request.attachments)
      userContent = [
        { type: 'text', text: userPrompt },
        ...attachmentBlocks
      ]
    } else {
      userContent = userPrompt
    }

    const message = await anthropic!.messages.create({
      model: request.modelName,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userContent
        }
      ]
    })

    const content = message.content[0]
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude')
    }

    return parseEvaluationResponse(content.text)
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      throw handleAPIError('Anthropic', error.status || 500, error.message)
    }
    throw error
  }
}

// OpenAI GPT
async function evaluateWithOpenAI(
  request: EvaluationRequest
): Promise<EvaluationResponse> {
  checkAPIAvailability('openai')

  const systemPrompt = buildSystemPrompt(request.judgePrompt)
  const userPrompt = buildUserPrompt(
    request.questionType,
    request.questionText,
    request.userAnswer,
    request.promptFields
  )

  // Build message content — text only or multimodal with attachments
  let userContent: any
  if (request.attachments && request.attachments.length > 0) {
    const attachmentBlocks = await buildOpenAIAttachmentBlocks(request.attachments)
    userContent = [
      { type: 'text', text: userPrompt },
      ...attachmentBlocks
    ]
  } else {
    userContent = userPrompt
  }

  return retryWithBackoff(async () => {
    const completion = await openai!.chat.completions.create({
      model: request.modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      temperature: 0.3,
      max_tokens: 512,
      response_format: { type: 'json_object' }
    })

    return parseEvaluationResponse(
      completion.choices[0].message!.content!
    )
  })
}

export { getProvider, getAvailableModels, getModelDisplayName } from '../model-config'
