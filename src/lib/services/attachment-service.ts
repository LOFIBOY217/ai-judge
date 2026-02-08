import { supabase } from '../supabase'
import type { Attachment } from '../../types'
import { ATTACHMENTS_KEY } from '../../types'

const BUCKET = 'attachments'

// Upload a file to Supabase Storage and return attachment metadata
export async function uploadAttachment(
  file: File,
  submissionId: string,
  questionId: string
): Promise<Attachment> {
  const storagePath = `${submissionId}/${questionId}/${Date.now()}_${file.name}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, { upsert: false })

  if (error) throw new Error(`Upload failed: ${error.message}`)

  return {
    fileName: file.name,
    fileType: file.type,
    storagePath,
    size: file.size
  }
}

// Save attachment metadata into the submission's answers field
export async function saveAttachmentMetadata(
  submissionId: string,
  questionId: string,
  attachment: Attachment
): Promise<void> {
  // Fetch the current submission
  const { data, error: fetchError } = await supabase
    .from('submissions')
    .select('answers')
    .eq('id', submissionId)
    .single()

  if (fetchError) throw fetchError

  const answers = data.answers || {}
  const existing: Attachment[] = answers[`${ATTACHMENTS_KEY}${questionId}`] || []
  existing.push(attachment)
  answers[`${ATTACHMENTS_KEY}${questionId}`] = existing

  const { error: updateError } = await supabase
    .from('submissions')
    .update({ answers })
    .eq('id', submissionId)

  if (updateError) throw updateError
}

// Fetch attachments for a submission + question from the answers field
export function getAttachmentsFromAnswers(
  answers: Record<string, any>,
  questionId: string
): Attachment[] {
  return answers[`${ATTACHMENTS_KEY}${questionId}`] || []
}

// Delete an attachment from storage and remove metadata
export async function deleteAttachment(
  submissionId: string,
  questionId: string,
  storagePath: string
): Promise<void> {
  // Remove from storage
  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath])

  if (storageError) throw new Error(`Delete failed: ${storageError.message}`)

  // Remove from metadata
  const { data, error: fetchError } = await supabase
    .from('submissions')
    .select('answers')
    .eq('id', submissionId)
    .single()

  if (fetchError) throw fetchError

  const answers = data.answers || {}
  const key = `${ATTACHMENTS_KEY}${questionId}`
  const existing: Attachment[] = answers[key] || []
  answers[key] = existing.filter(a => a.storagePath !== storagePath)

  const { error: updateError } = await supabase
    .from('submissions')
    .update({ answers })
    .eq('id', submissionId)

  if (updateError) throw updateError
}

// Get a public URL for a stored attachment
export function getAttachmentPublicUrl(storagePath: string): string {
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(storagePath)

  return data.publicUrl
}

// Fetch file content as base64 for sending to AI APIs
export async function fetchAttachmentAsBase64(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .download(storagePath)

  if (error) throw new Error(`Download failed: ${error.message}`)

  const buffer = await data.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}
