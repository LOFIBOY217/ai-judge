import type { Attachment } from '../../types'
import { fetchAttachmentAsBase64 } from '../services/attachment-service'

// Supported image MIME types for vision APIs
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

function isImageType(fileType: string): boolean {
  return IMAGE_TYPES.includes(fileType)
}

function isPdfType(fileType: string): boolean {
  return fileType === 'application/pdf'
}

// Build Anthropic multimodal content blocks from attachments
export async function buildAnthropicAttachmentBlocks(
  attachments: Attachment[]
): Promise<any[]> {
  const blocks: any[] = []

  for (const attachment of attachments) {
    const base64 = await fetchAttachmentAsBase64(attachment.storagePath)

    if (isImageType(attachment.fileType)) {
      blocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: attachment.fileType,
          data: base64
        }
      })
    } else if (isPdfType(attachment.fileType)) {
      blocks.push({
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: base64
        }
      })
    }
    // Other file types are skipped
  }

  return blocks
}

// Build OpenAI multimodal content blocks from attachments
export async function buildOpenAIAttachmentBlocks(
  attachments: Attachment[]
): Promise<any[]> {
  const blocks: any[] = []

  for (const attachment of attachments) {
    if (isImageType(attachment.fileType)) {
      const base64 = await fetchAttachmentAsBase64(attachment.storagePath)
      blocks.push({
        type: 'image_url',
        image_url: {
          url: `data:${attachment.fileType};base64,${base64}`
        }
      })
    } else if (isPdfType(attachment.fileType)) {
      // OpenAI doesn't natively support PDF in vision — add a text note
      blocks.push({
        type: 'text',
        text: `[Attached PDF: ${attachment.fileName} — PDF content cannot be directly shown to this model. Please evaluate based on available text data.]`
      })
    }
  }

  return blocks
}
