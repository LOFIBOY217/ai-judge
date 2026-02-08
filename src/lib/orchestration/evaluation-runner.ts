import { decodePromptFields, ATTACHMENTS_KEY } from '../../types'
import type { Judge, Attachment } from '../../types'
import { fetchSubmissionsByQueue } from '../services/submission-service'
import {
  fetchAssignmentsByQueue,
  buildQuestionJudgesMap
} from '../services/assignment-service'
import { insertEvaluation } from '../services/evaluation-service'
import { evaluateAnswer } from '../ai/ai-evaluator'
import { getProvider } from '../model-config'
import { checkAPIAvailability } from '../api-clients'

export interface EvaluationProgress {
  planned: number
  completed: number
  failed: number
  current?: string
}

export interface RunEvaluationsParams {
  queueId: string
  judges: Judge[]
  onProgress: (progress: EvaluationProgress) => void
}

export interface RunEvaluationsResult {
  completed: number
  failed: number
  total: number
  hasInvalidAssignments: boolean
}

export async function runEvaluations(
  params: RunEvaluationsParams
): Promise<RunEvaluationsResult> {
  const { queueId, judges, onProgress } = params

  // 1) fetch submissions
  const submissions = await fetchSubmissionsByQueue(queueId)

  // 2) fetch assignments
  const assignmentsData = await fetchAssignmentsByQueue(queueId)

  // 3) build judges map
  const judgesMap = new Map<string, Judge>()
  judges.forEach((j) => judgesMap.set(String(j.id), j))

  // 4) build question->judgeIds map (filter inactive)
  const { map: questionJudgesMap, hasInvalidAssignments } =
    buildQuestionJudgesMap(assignmentsData, judgesMap)

  // 5) compute total tasks
  let totalTasks = 0
  for (const sub of submissions as any[]) {
    const qs = sub.questions || []
    for (const q of qs) {
      const qid = String(q.data.id)
      const judgeIds = questionJudgesMap.get(qid) || []
      totalTasks += judgeIds.length
    }
  }

  if (totalTasks === 0) {
    throw new Error(
      'No judges assigned to any questions. Please assign judges first.'
    )
  }

  onProgress({ planned: totalTasks, completed: 0, failed: 0 })

  // 6) validate provider API keys
  validateProviderKeys(questionJudgesMap, judgesMap)

  // 7) run evaluations
  let completed = 0
  let failed = 0

  for (const submission of submissions as any[]) {
    const questions = submission.questions || []
    const answers = submission.answers || {}

    for (const question of questions) {
      const q = question.data
      const qid = String(q.id)
      const judgeIds = questionJudgesMap.get(qid) || []

      for (const judgeId of judgeIds) {
        const judge = judgesMap.get(String(judgeId))
        if (!judge) {
          failed++
          onProgress({ planned: totalTasks, completed, failed })
          continue
        }

        try {
          onProgress({
            planned: totalTasks,
            completed,
            failed,
            current: `Evaluating: ${submission.id} / ${q.questionText.slice(0, 50)}...`
          })

          const { prompt: judgePrompt, fields: promptFields } = decodePromptFields(judge.system_prompt)

          // Collect attachments for this question if any
          const attachments: Attachment[] = answers[`${ATTACHMENTS_KEY}${qid}`] || []

          const result = await evaluateAnswer({
            judgePrompt,
            modelName: judge.model_name,
            questionText: q.questionText,
            questionType: q.questionType,
            userAnswer: JSON.stringify(answers[qid] ?? null),
            promptFields,
            attachments: attachments.length > 0 ? attachments : undefined
          })

          await insertEvaluation({
            submission_id: submission.id,
            question_id: qid,
            judge_id: judge.id,
            verdict: result.verdict,
            reasoning: result.reasoning
          })

          completed++
          onProgress({ planned: totalTasks, completed, failed })
        } catch (e) {
          console.error('Evaluation failed:', e)
          failed++
          onProgress({ planned: totalTasks, completed, failed })
        }

        await new Promise((r) => setTimeout(r, 300))
      }
    }
  }

  return { completed, failed, total: totalTasks, hasInvalidAssignments }
}

function validateProviderKeys(
  questionJudgesMap: Map<string, string[]>,
  judgesMap: Map<string, Judge>
): void {
  let needsOpenAI = false
  let needsAnthropic = false

  for (const judgeIds of questionJudgesMap.values()) {
    for (const jid of judgeIds) {
      const j = judgesMap.get(jid)
      if (!j) continue
      const provider = getProvider(j.model_name)
      if (provider === 'openai') needsOpenAI = true
      if (provider === 'anthropic') needsAnthropic = true
    }
  }

  if (needsOpenAI) checkAPIAvailability('openai')
  if (needsAnthropic) checkAPIAvailability('anthropic')
}
