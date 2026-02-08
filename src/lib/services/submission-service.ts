import { supabase } from '../supabase'
import type { QueueInfo, QuestionInfo, SubmissionRow } from '../../types'

export async function fetchSubmissionsForQueues() {
  const { data, error } = await supabase
    .from('submissions')
    .select('queue_id, questions')

  if (error) throw error
  return data
}

export async function fetchSubmissionsByQueue(queueId: string) {
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .eq('queue_id', queueId)

  if (error) throw error
  if (!data?.length) throw new Error('No submissions found in this queue')
  return data
}

export function buildQueueInfos(submissions: any[]): QueueInfo[] {
  const queueMap = new Map<string, QuestionInfo[]>()

  submissions.forEach((sub) => {
    const queueId = sub.queue_id
    const questions = sub.questions as any[]

    if (!queueMap.has(queueId)) {
      queueMap.set(queueId, [])
    }

    questions.forEach((q) => {
      const questionData = q.data
      const existingQuestions = queueMap.get(queueId)!

      const exists = existingQuestions.some(
        (eq) => eq.id === questionData.id
      )

      if (!exists) {
        existingQuestions.push({
          id: questionData.id,
          text: questionData.questionText,
          type: questionData.questionType
        })
      }
    })
  })

  return Array.from(queueMap.entries()).map(([queueId, questions]) => ({
    queueId,
    submissionCount: submissions.filter((s) => s.queue_id === queueId).length,
    questions
  }))
}

export async function upsertSubmissions(rows: SubmissionRow[]): Promise<void> {
  const { error } = await supabase
    .from('submissions')
    .upsert(rows, { onConflict: 'id' })

  if (error) throw error
}

export async function fetchSubmissionsWithQuestions(limit = 100) {
  const { data, error } = await supabase
    .from('submissions')
    .select('questions')
    .limit(limit)

  if (error) throw error
  return data || []
}

export async function fetchRecentSubmissionsWithDetails(limit = 50) {
  const { data, error } = await supabase
    .from('submissions')
    .select('id, queue_id, questions, answers')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data || []
}
