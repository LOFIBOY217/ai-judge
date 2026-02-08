import { supabase } from '../supabase'
import type { Judge } from '../../types'

export async function fetchActiveJudges(): Promise<Judge[]> {
  const { data, error } = await supabase
    .from('judges')
    .select('*')
    .eq('active', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function fetchAllJudges(): Promise<Judge[]> {
  const { data, error } = await supabase
    .from('judges')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function updateJudge(
  id: string,
  data: Partial<Omit<Judge, 'id' | 'created_at'>>
): Promise<void> {
  const { error } = await supabase
    .from('judges')
    .update(data)
    .eq('id', id)

  if (error) throw error
}

export async function insertJudge(
  data: Omit<Judge, 'id' | 'created_at'>
): Promise<void> {
  const { error } = await supabase
    .from('judges')
    .insert([data])

  if (error) throw error
}
