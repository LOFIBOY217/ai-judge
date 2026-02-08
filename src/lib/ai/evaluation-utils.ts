export interface EvaluationResponse {
    verdict: 'pass' | 'fail' | 'inconclusive'
    reasoning: string
  }

  // Parse evaluation response (shared)
  export function parseEvaluationResponse(text: string): EvaluationResponse {
    try {
      // Strip potential markdown code block wrappers
      const cleanedText = text
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim()

      const result = JSON.parse(cleanedText)

      // Validate response format
      if (!result.verdict || !result.reasoning) {
        throw new Error('Invalid response format: missing verdict or reasoning')
      }

      // Validate verdict value
      const validVerdicts = ['pass', 'fail', 'inconclusive']
      if (!validVerdicts.includes(result.verdict)) {
        throw new Error(`Invalid verdict: ${result.verdict}`)
      }

      return {
        verdict: result.verdict as 'pass' | 'fail' | 'inconclusive',
        reasoning: result.reasoning
      }
    } catch (error) {
      console.error('Failed to parse evaluation response:', text)
      throw new Error(`Failed to parse response: ${(error as Error).message}`)
    }
  }

  // Unified error handling
  export function handleAPIError(provider: string, status: number, message: string): Error {
    if (status === 429) {
      return new Error(`${provider}: Rate limit exceeded. Please try again later.`)
    }
    if (status === 401 || status === 403) {
      return new Error(`${provider}: Invalid or missing API key.`)
    }
    if (status === 400) {
      return new Error(`${provider}: Bad request - ${message}`)
    }
    if (status >= 500) {
      return new Error(`${provider}: Server error. Please try again later.`)
    }
    return new Error(`${provider} API error (${status}): ${message}`)
  }

  // Retry utilities
  export async function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  export async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 5,
    initialDelay: number = 1000
  ): Promise<T> {
    let attempt = 0

    while (true) {
      try {
        return await fn()
      } catch (err: any) {
        if (err.status === 429 && attempt < maxRetries) {
          attempt++
          const backoff = initialDelay * Math.pow(2, attempt) // 2s, 4s, 8s...
          console.warn(`429 hit, retrying in ${backoff}ms (attempt ${attempt}/${maxRetries})`)
          await sleep(backoff)
          continue
        }
        throw err
      }
    }
  }

  // Build system prompt
  export function buildSystemPrompt(judgePrompt: string): string {
    return `${judgePrompt}

  You are evaluating user answers to questions. You must respond in the following JSON format ONLY:
  {
    "verdict": "pass" | "fail" | "inconclusive",
    "reasoning": "brief explanation of your judgment"
  }

  Rules:
  - "pass" means the answer is correct and meets the criteria
  - "fail" means the answer is incorrect or does not meet the criteria
  - "inconclusive" means you cannot make a definitive judgment

  Be concise and objective.`
  }

  // Build user prompt
  export function buildUserPrompt(
    questionType: string,
    questionText: string,
    userAnswer: string,
    fields?: { questionText: boolean; questionType: boolean; userAnswer: boolean }
  ): string {
    const parts: string[] = []

    if (!fields || fields.questionType) {
      parts.push(`Question Type: ${questionType}`)
    }
    if (!fields || fields.questionText) {
      parts.push(`Question: ${questionText}`)
    }
    if (!fields || fields.userAnswer) {
      parts.push(`User's Answer: ${JSON.stringify(userAnswer)}`)
    }

    parts.push('')
    parts.push('Evaluate this answer and respond in JSON format.')

    return parts.join('\n')
  }
