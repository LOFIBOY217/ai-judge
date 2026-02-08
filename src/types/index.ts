export interface Submission {
  id: string
  queueId: string
  labelingTaskId: string
  createdAt: number
  questions: Question[]
  answers: Record<string, Answer>
}

export interface Question {
  rev: number
  data: QuestionData
}

export interface QuestionData {
  id: string
  questionType: 'single_choice_with_reasoning' | 'multiple_choice' | 'free_form'
  questionText: string
}

export interface Answer {
  choice?: string
  reasoning?: string
  text?: string
}

export interface SubmissionRow {
  id: string
  queue_id: string
  labeling_task_id: string
  created_at: number
  questions: Question[]
  answers: Record<string, Answer>
}

export interface Judge {
  id: string
  name: string
  system_prompt: string
  model_name: string
  active: boolean
  created_at: string
}

export interface PromptFields {
  questionText: boolean
  questionType: boolean
  userAnswer: boolean
}

export const DEFAULT_PROMPT_FIELDS: PromptFields = {
  questionText: true,
  questionType: true,
  userAnswer: true
}

export const FIELDS_CONFIG_SEPARATOR = '\n---FIELDS_CONFIG---\n'

export function encodePromptFields(prompt: string, fields: PromptFields): string {
  return prompt + FIELDS_CONFIG_SEPARATOR + JSON.stringify(fields)
}

export function decodePromptFields(raw: string): { prompt: string; fields: PromptFields } {
  const idx = raw.indexOf(FIELDS_CONFIG_SEPARATOR)
  if (idx === -1) {
    return { prompt: raw, fields: { ...DEFAULT_PROMPT_FIELDS } }
  }
  const prompt = raw.slice(0, idx)
  try {
    const fields = JSON.parse(raw.slice(idx + FIELDS_CONFIG_SEPARATOR.length))
    return { prompt, fields }
  } catch {
    return { prompt: raw, fields: { ...DEFAULT_PROMPT_FIELDS } }
  }
}

export interface JudgeFormData {
  name: string
  system_prompt: string
  model_name: string
  active: boolean
}

export interface JudgeAssignment {
  id: string
  queue_id: string
  question_id: string
  judge_ids: string[]
  created_at: string
}

export interface QueueInfo {
  queueId: string
  submissionCount: number
  questions: QuestionInfo[]
}

export interface QuestionInfo {
  id: string
  text: string
  type: string
}

export interface Attachment {
  fileName: string
  fileType: string
  storagePath: string
  size: number
}

// Key used to store attachments in the submission answers object
export const ATTACHMENTS_KEY = '__attachments__'