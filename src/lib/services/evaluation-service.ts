import { supabase } from '../supabase'

export async function insertEvaluation(data: {
  submission_id: string
  question_id: string
  judge_id: string
  verdict: string
  reasoning: string
}) {
  const { error } = await supabase.from('evaluations').insert(data)
  if (error) throw error
}

export async function fetchAllEvaluations() {
  const { data, error } = await supabase
    .from('evaluations')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}
