import { useState, useEffect } from 'react'
import type { Submission, SubmissionRow, Attachment, Question } from '../types'
import { ATTACHMENTS_KEY } from '../types'
import {
  uploadAttachment,
  saveAttachmentMetadata,
  deleteAttachment
} from '../lib/services/attachment-service'
import {
  upsertSubmissions,
  fetchRecentSubmissionsWithDetails
} from '../lib/services/submission-service'
import PageContainer from '../components/PageContainer'

type UploadMode = 'file' | 'paste'

interface SubmissionSummary {
  id: string
  queueId: string
  questions: { id: string; text: string }[]
  attachments: Record<string, Attachment[]> // questionId -> attachments
}

export default function UploadPage() {
  const [mode, setMode] = useState<UploadMode>('file')
  const [uploading, setUploading] = useState(false)
  const [pasteValue, setPasteValue] = useState('')
  const [status, setStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })

  // Existing submissions for attachment management
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([])
  const [loadingSubmissions, setLoadingSubmissions] = useState(true)
  const [attachmentUploading, setAttachmentUploading] = useState<string | null>(null)

  useEffect(() => {
    loadSubmissions()
  }, [])

  const loadSubmissions = async () => {
    try {
      setLoadingSubmissions(true)
      const data = await fetchRecentSubmissionsWithDetails(50)

      const summaries: SubmissionSummary[] = data.map((sub: any) => {
        const questions = (sub.questions || []).map((q: Question) => ({
          id: q.data.id,
          text: q.data.questionText
        }))

        // Extract attachments from answers
        const attachments: Record<string, Attachment[]> = {}
        questions.forEach((q: { id: string }) => {
          attachments[q.id] = sub.answers?.[`${ATTACHMENTS_KEY}${q.id}`] || []
        })

        return {
          id: sub.id,
          queueId: sub.queue_id,
          questions,
          attachments
        }
      })

      setSubmissions(summaries)
    } catch (err) {
      console.error('Failed to load submissions:', err)
    } finally {
      setLoadingSubmissions(false)
    }
  }

  const processSubmissions = async (submissionsData: Submission[]) => {
    if (!Array.isArray(submissionsData) || submissionsData.length === 0) {
      throw new Error('Invalid JSON format: expected an array of submissions')
    }

    const rows: SubmissionRow[] = submissionsData.map(sub => ({
      id: sub.id,
      queue_id: sub.queueId,
      labeling_task_id: sub.labelingTaskId,
      created_at: sub.createdAt,
      questions: sub.questions,
      answers: sub.answers
    }))

    await upsertSubmissions(rows)

    return submissionsData.length
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setStatus({ type: null, message: '' })

    try {
      const text = await file.text()
      const submissionsData: Submission[] = JSON.parse(text)
      const count = await processSubmissions(submissionsData)

      setStatus({
        type: 'success',
        message: `Successfully imported ${count} submission(s).`
      })

      e.target.value = ''
      loadSubmissions()
    } catch (err) {
      console.error('Upload error:', err)
      setStatus({
        type: 'error',
        message: `Upload failed: ${(err as Error).message}`
      })
    } finally {
      setUploading(false)
    }
  }

  const handlePasteSubmit = async () => {
    if (!pasteValue.trim()) {
      setStatus({
        type: 'error',
        message: 'Please paste JSON content first.'
      })
      return
    }

    setUploading(true)
    setStatus({ type: null, message: '' })

    try {
      const submissionsData: Submission[] = JSON.parse(pasteValue)
      const count = await processSubmissions(submissionsData)

      setStatus({
        type: 'success',
        message: `Successfully imported ${count} submission(s).`
      })

      setPasteValue('')
      loadSubmissions()
    } catch (err) {
      console.error('Paste error:', err)
      setStatus({
        type: 'error',
        message: `Import failed: ${(err as Error).message}`
      })
    } finally {
      setUploading(false)
    }
  }

  const handleAttachmentUpload = async (
    submissionId: string,
    questionId: string,
    file: File
  ) => {
    const key = `${submissionId}_${questionId}`
    setAttachmentUploading(key)

    try {
      const attachment = await uploadAttachment(file, submissionId, questionId)
      await saveAttachmentMetadata(submissionId, questionId, attachment)
      await loadSubmissions()
    } catch (err) {
      console.error('Attachment upload failed:', err)
      alert(`Failed to upload attachment: ${(err as Error).message}`)
    } finally {
      setAttachmentUploading(null)
    }
  }

  const handleDeleteAttachment = async (
    submissionId: string,
    questionId: string,
    storagePath: string
  ) => {
    if (!window.confirm('Delete this attachment?')) return

    try {
      await deleteAttachment(submissionId, questionId, storagePath)
      await loadSubmissions()
    } catch (err) {
      console.error('Delete failed:', err)
      alert(`Failed to delete: ${(err as Error).message}`)
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <PageContainer>
      {/* Page Title */}
      <div style={{ marginBottom: '48px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 400,
          color: '#000000',
          marginBottom: '12px',
          letterSpacing: '-0.5px'
        }}>
          Import Submissions
        </h1>
        <p style={{
          fontSize: '16px',
          color: '#666666',
          lineHeight: '1.6'
        }}>
          Upload a JSON file or paste JSON content directly. You can also attach images or PDFs to individual questions.
        </p>
      </div>

      {/* Mode Tabs */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid #E0E0E0',
        marginBottom: '32px'
      }}>
        <button
          onClick={() => setMode('file')}
          style={{
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: 500,
            color: mode === 'file' ? '#000000' : '#999999',
            borderBottom: mode === 'file' ? '2px solid #000000' : 'none',
            marginBottom: '-1px',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => {
            if (mode !== 'file') e.currentTarget.style.color = '#666666'
          }}
          onMouseLeave={(e) => {
            if (mode !== 'file') e.currentTarget.style.color = '#999999'
          }}
        >
          Upload File
        </button>
        <button
          onClick={() => setMode('paste')}
          style={{
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: 500,
            color: mode === 'paste' ? '#000000' : '#999999',
            borderBottom: mode === 'paste' ? '2px solid #000000' : 'none',
            marginBottom: '-1px',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => {
            if (mode !== 'paste') e.currentTarget.style.color = '#666666'
          }}
          onMouseLeave={(e) => {
            if (mode !== 'paste') e.currentTarget.style.color = '#999999'
          }}
        >
          Paste JSON
        </button>
      </div>

      {/* Upload Section - File Mode */}
      {mode === 'file' && (
        <div style={{
          border: '1px solid #E0E0E0',
          padding: '48px',
          marginBottom: '32px'
        }}>
          <label
            htmlFor="file-upload"
            style={{
              display: 'block',
              cursor: uploading ? 'not-allowed' : 'pointer',
              opacity: uploading ? 0.5 : 1
            }}
          >
            <div style={{
              border: '2px dashed #CCCCCC',
              padding: '64px 32px',
              textAlign: 'center',
              transition: 'border-color 0.2s'
            }}
            onMouseEnter={(e) => {
              if (!uploading) e.currentTarget.style.borderColor = '#000000'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#CCCCCC'
            }}>
              <div style={{
                fontSize: '14px',
                color: '#666666',
                marginBottom: '8px'
              }}>
                {uploading ? 'Uploading...' : 'Click to select file or drag and drop'}
              </div>
              <div style={{
                fontSize: '12px',
                color: '#999999'
              }}>
                JSON files only
              </div>
            </div>
            <input
              id="file-upload"
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      )}

      {/* Upload Section - Paste Mode */}
      {mode === 'paste' && (
        <div style={{
          border: '1px solid #E0E0E0',
          padding: '24px',
          marginBottom: '32px'
        }}>
          <textarea
            value={pasteValue}
            onChange={(e) => setPasteValue(e.target.value)}
            placeholder="Paste your JSON here..."
            disabled={uploading}
            style={{
              width: '100%',
              minHeight: '300px',
              padding: '16px',
              fontSize: '13px',
              fontFamily: 'Courier, monospace',
              color: '#000000',
              backgroundColor: '#FAFAFA',
              border: '1px solid #E0E0E0',
              resize: 'vertical',
              outline: 'none',
              lineHeight: '1.6'
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#000000'
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#E0E0E0'
            }}
          />
          <div style={{
            marginTop: '16px',
            display: 'flex',
            justifyContent: 'flex-end'
          }}>
            <button
              onClick={handlePasteSubmit}
              disabled={uploading || !pasteValue.trim()}
              style={{
                padding: '10px 24px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#FFFFFF',
                backgroundColor: uploading || !pasteValue.trim() ? '#CCCCCC' : '#000000',
                cursor: uploading || !pasteValue.trim() ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => {
                if (!uploading && pasteValue.trim()) {
                  e.currentTarget.style.backgroundColor = '#333333'
                }
              }}
              onMouseLeave={(e) => {
                if (!uploading && pasteValue.trim()) {
                  e.currentTarget.style.backgroundColor = '#000000'
                }
              }}
            >
              {uploading ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      )}

      {/* Status Message */}
      {status.type && (
        <div style={{
          padding: '16px 24px',
          border: `1px solid ${status.type === 'success' ? '#000000' : '#666666'}`,
          backgroundColor: status.type === 'success' ? '#F5F5F5' : '#FFFFFF',
          marginBottom: '32px'
        }}>
          <p style={{
            fontSize: '14px',
            color: status.type === 'success' ? '#000000' : '#666666'
          }}>
            {status.message}
          </p>
        </div>
      )}

      {/* File Attachments Section */}
      <div style={{
        border: '1px solid #E0E0E0',
        padding: '24px',
        marginBottom: '32px'
      }}>
        <h3 style={{
          fontSize: '14px',
          fontWeight: 500,
          color: '#000000',
          marginBottom: '8px',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          File Attachments
        </h3>
        <p style={{
          fontSize: '13px',
          color: '#666666',
          marginBottom: '20px',
          lineHeight: '1.5'
        }}>
          Attach images (PNG, JPG, GIF, WebP) or PDFs to questions. These will be sent to AI judges via vision APIs during evaluation.
        </p>

        {loadingSubmissions ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#999999', fontSize: '14px' }}>
            Loading submissions...
          </div>
        ) : submissions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#999999', fontSize: '14px' }}>
            No submissions found. Import submissions first to attach files.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {submissions.map((sub) => (
              <div key={sub.id} style={{
                border: '1px solid #E0E0E0',
                padding: '16px'
              }}>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#000000',
                  marginBottom: '12px',
                  fontFamily: 'monospace'
                }}>
                  {sub.id}
                  <span style={{
                    fontFamily: 'Inter, sans-serif',
                    color: '#999999',
                    fontWeight: 400,
                    marginLeft: '8px'
                  }}>
                    ({sub.queueId})
                  </span>
                </div>

                {sub.questions.map((q) => {
                  const qAttachments = sub.attachments[q.id] || []
                  const uploadKey = `${sub.id}_${q.id}`
                  const isUploading = attachmentUploading === uploadKey

                  return (
                    <div key={q.id} style={{
                      padding: '12px',
                      marginBottom: '8px',
                      backgroundColor: '#FAFAFA',
                      borderLeft: '3px solid #E0E0E0'
                    }}>
                      <div style={{
                        fontSize: '13px',
                        color: '#000000',
                        marginBottom: '8px',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical'
                      }}>
                        {q.text}
                      </div>

                      {/* Existing attachments */}
                      {qAttachments.length > 0 && (
                        <div style={{ marginBottom: '8px' }}>
                          {qAttachments.map((att) => (
                            <div
                              key={att.storagePath}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '6px 8px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E0E0E0',
                                marginBottom: '4px',
                                fontSize: '12px'
                              }}
                            >
                              <span style={{ color: '#666666' }}>
                                {att.fileType.startsWith('image/') ? '🖼️' : '📄'}
                              </span>
                              <span style={{ flex: 1, color: '#000000' }}>
                                {att.fileName}
                              </span>
                              <span style={{ color: '#999999' }}>
                                {formatFileSize(att.size)}
                              </span>
                              <button
                                onClick={() => handleDeleteAttachment(sub.id, q.id, att.storagePath)}
                                style={{
                                  color: '#999999',
                                  cursor: 'pointer',
                                  fontSize: '14px',
                                  padding: '0 4px'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#EF4444'}
                                onMouseLeave={(e) => e.currentTarget.style.color = '#999999'}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Upload button */}
                      <label style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 12px',
                        fontSize: '12px',
                        color: isUploading ? '#999999' : '#666666',
                        border: '1px solid #E0E0E0',
                        cursor: isUploading ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s'
                      }}
                        onMouseEnter={(e) => {
                          if (!isUploading) {
                            e.currentTarget.style.borderColor = '#000000'
                            e.currentTarget.style.color = '#000000'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isUploading) {
                            e.currentTarget.style.borderColor = '#E0E0E0'
                            e.currentTarget.style.color = '#666666'
                          }
                        }}
                      >
                        {isUploading ? 'Uploading...' : '+ Attach File'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/gif,image/webp,application/pdf"
                          style={{ display: 'none' }}
                          disabled={isUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              handleAttachmentUpload(sub.id, q.id, file)
                              e.target.value = ''
                            }
                          }}
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Format Example */}
      <div style={{
        border: '1px solid #E0E0E0',
        padding: '24px'
      }}>
        <h3 style={{
          fontSize: '14px',
          fontWeight: 500,
          color: '#000000',
          marginBottom: '16px',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          Expected Format
        </h3>
        <pre style={{
          fontSize: '12px',
          color: '#666666',
          lineHeight: '1.8',
          overflow: 'auto',
          fontFamily: 'Courier, monospace'
        }}>
{`[
  {
    "id": "sub_1",
    "queueId": "queue_1",
    "labelingTaskId": "task_1",
    "createdAt": 1690000000000,
    "questions": [...],
    "answers": {...}
  }
]`}
        </pre>
      </div>
    </PageContainer>
  )
}
