import { supabase } from '../supabase'
import type { Judge } from '../../types'

export async function fetchAssignmentsByQueue(queueId: string) {
  const { data, error } = await supabase
    .from('judge_assignments')
    .select('*')
    .eq('queue_id', queueId)

  if (error) throw error
  return data
}

export async function upsertAssignments(
  assignments: { queue_id: string; question_id: string; judge_ids: string[] }[]
) {
  const { error } = await supabase
    .from('judge_assignments')
    .upsert(assignments, { onConflict: 'queue_id,question_id' })

  if (error) throw error
}

export function buildAssignmentMap(
  data: any[] | null
): Record<string, string[]> {
  const map: Record<string, string[]> = {}
  data?.forEach((assignment) => {
    map[assignment.question_id] = assignment.judge_ids || []
  })
  return map
}

export function buildQuestionJudgesMap(
  assignmentsData: any[] | null,
  judgesMap: Map<string, Judge>
): { map: Map<string, string[]>; hasInvalidAssignments: boolean } {
  const questionJudgesMap = new Map<string, string[]>()
  let hasInvalidAssignments = false

  assignmentsData?.forEach((a: any) => {
    const rawIds: string[] = (a.judge_ids || []).map(String)
    const validIds = rawIds.filter((id) => judgesMap.has(id))
    if (validIds.length !== rawIds.length) hasInvalidAssignments = true
    questionJudgesMap.set(String(a.question_id), validIds)
  })

  return { map: questionJudgesMap, hasInvalidAssignments }
}

export async function fetchAllAssignments() {
  const { data, error } = await supabase
    .from('judge_assignments')
    .select('*')

  if (error) throw error
  return data || []
}

export async function removeJudgeFromAssignments(judgeId: string): Promise<void> {
  const assignments = await fetchAllAssignments()

  const affected = assignments.filter(a =>
    a.judge_ids?.includes(judgeId)
  )

  for (const assignment of affected) {
    const updatedIds = (assignment.judge_ids || []).filter(
      (id: string) => id !== judgeId
    )

    if (updatedIds.length === 0) {
      const { error } = await supabase
        .from('judge_assignments')
        .delete()
        .eq('id', assignment.id)
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('judge_assignments')
        .update({ judge_ids: updatedIds })
        .eq('id', assignment.id)
      if (error) throw error
    }
  }
}

export async function countAssignmentsForJudge(judgeId: string): Promise<number> {
  const assignments = await fetchAllAssignments()
  return assignments.filter(a => a.judge_ids?.includes(judgeId)).length
}
