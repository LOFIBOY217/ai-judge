import { useState, useEffect } from 'react'
import type { Judge, JudgeFormData, PromptFields } from '../types'
import { DEFAULT_PROMPT_FIELDS, encodePromptFields, decodePromptFields } from '../types'
import { fetchAllJudges, updateJudge, insertJudge } from '../lib/services/judge-service'
import {
  countAssignmentsForJudge,
  removeJudgeFromAssignments
} from '../lib/services/assignment-service'
import PageContainer from '../components/PageContainer'

export default function JudgesPage() {
  const [judges, setJudges] = useState<Judge[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingJudge, setEditingJudge] = useState<Judge | null>(null)

  // Load all judges
  const loadJudges = async () => {
    try {
      const data = await fetchAllJudges()
      setJudges(data)
    } catch (err) {
      console.error('Failed to load judges:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJudges()
  }, [])

  const handleCreateNew = () => {
    setEditingJudge(null)
    setShowForm(true)
  }

  const handleEdit = (judge: Judge) => {
    setEditingJudge(judge)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingJudge(null)
  }

  const handleSaved = () => {
    loadJudges()
    handleCloseForm()
  }

  const handleToggleActive = async (judge: Judge) => {
    // If deactivating, check for existing assignments first
    if (judge.active) {
      try {
        const assignmentCount = await countAssignmentsForJudge(judge.id)

        if (assignmentCount > 0) {
          // Show confirmation dialog
          const confirmed = window.confirm(
            `This judge is assigned to ${assignmentCount} question(s). ` +
            `Deactivating it will remove these assignments. Continue?`
          )

          if (!confirmed) {
            return // User cancelled
          }

          // Remove all related assignments
          await removeJudgeFromAssignments(judge.id)
        }
      } catch (err) {
        console.error('Failed to clean up assignments:', err)
        alert('Failed to clean up assignments: ' + (err as Error).message)
        return
      }
    }

    // Toggle active state
    try {
      await updateJudge(judge.id, { active: !judge.active })
      loadJudges()
    } catch (err) {
      console.error('Failed to toggle active:', err)
      alert('Failed to update judge: ' + (err as Error).message)
    }
  }

  if (loading) {
    return (
      <PageContainer>
        <div style={{ textAlign: 'center', padding: '64px 0', color: '#999999' }}>
          Loading...
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      {/* Page Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '48px'
      }}>
        <div>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 400,
            color: '#000000',
            marginBottom: '12px',
            letterSpacing: '-0.5px'
          }}>
            AI Judges
          </h1>
          <p style={{
            fontSize: '16px',
            color: '#666666',
            lineHeight: '1.6'
          }}>
            Configure AI models to evaluate submissions.
          </p>
        </div>
        
        <button
          onClick={handleCreateNew}
          style={{
            padding: '10px 24px',
            fontSize: '14px',
            fontWeight: 500,
            color: '#FFFFFF',
            backgroundColor: '#000000',
            cursor: 'pointer',
            transition: 'background-color 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#333333'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#000000'}
        >
          Create Judge
        </button>
      </div>

      {/* Judges List */}
      {judges.length === 0 ? (
        <div style={{
          border: '1px solid #E0E0E0',
          padding: '64px 24px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '14px', color: '#999999' }}>
            No judges configured yet. Create one to get started.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {judges.map((judge) => (
            <JudgeCard
              key={judge.id}
              judge={judge}
              onEdit={handleEdit}
              onToggleActive={handleToggleActive}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <JudgeFormModal
          judge={editingJudge}
          onClose={handleCloseForm}
          onSaved={handleSaved}
        />
      )}
    </PageContainer>
  )
}

// Judge Card Component
interface JudgeCardProps {
  judge: Judge
  onEdit: (judge: Judge) => void
  onToggleActive: (judge: Judge) => void
}

function JudgeCard({ judge, onEdit, onToggleActive }: JudgeCardProps) {
  return (
    <div style={{
      border: '1px solid #E0E0E0',
      padding: '24px',
      opacity: judge.active ? 1 : 0.5,
      transition: 'opacity 0.2s'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '16px'
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: 500,
            color: '#000000',
            marginBottom: '8px'
          }}>
            {judge.name}
          </h3>
          <p style={{
            fontSize: '13px',
            color: '#666666',
            fontFamily: 'Inter, sans-serif'
          }}>
            Model: {judge.model_name}
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{
            fontSize: '12px',
            color: judge.active ? '#000000' : '#999999',
            fontFamily: 'Inter, sans-serif',
            textTransform: 'uppercase',
            letterSpacing: '1px'
          }}>
            {judge.active ? 'Active' : 'Inactive'}
          </span>
          
          <button
            onClick={() => onToggleActive(judge)}
            style={{
              padding: '6px 16px',
              fontSize: '12px',
              color: '#666666',
              border: '1px solid #E0E0E0',
              cursor: 'pointer',
              fontFamily: 'Inter, sans-serif'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#000000'
              e.currentTarget.style.color = '#000000'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#E0E0E0'
              e.currentTarget.style.color = '#666666'
            }}
          >
            {judge.active ? 'Deactivate' : 'Activate'}
          </button>
          
          <button
            onClick={() => onEdit(judge)}
            style={{
              padding: '6px 16px',
              fontSize: '12px',
              color: '#FFFFFF',
              backgroundColor: '#000000',
              cursor: 'pointer',
              fontFamily: 'Inter, sans-serif'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#333333'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#000000'}
          >
            Edit
          </button>
        </div>
      </div>
      
      <div style={{
        fontSize: '13px',
        color: '#666666',
        lineHeight: '1.6',
        maxHeight: '80px',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}>
        {decodePromptFields(judge.system_prompt).prompt}
      </div>
    </div>
  )
}

// Judge Form Modal
interface JudgeFormModalProps {
  judge: Judge | null
  onClose: () => void
  onSaved: () => void
}

function JudgeFormModal({ judge, onClose, onSaved }: JudgeFormModalProps) {
  const [saving, setSaving] = useState(false)

  // Decode actual prompt and field config from system_prompt
  const decoded = judge ? decodePromptFields(judge.system_prompt) : null

  const [formData, setFormData] = useState<JudgeFormData>({
    name: judge?.name || '',
    system_prompt: decoded?.prompt || '',
    model_name: judge?.model_name || 'claude-sonnet-4-20250514',
    active: judge?.active ?? true
  })
  const [promptFields, setPromptFields] = useState<PromptFields>(
    decoded?.fields || { ...DEFAULT_PROMPT_FIELDS }
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      // Encode field config into system_prompt for storage
      const dataToSave = {
        ...formData,
        system_prompt: encodePromptFields(formData.system_prompt, promptFields)
      }

      if (judge) {
        await updateJudge(judge.id, dataToSave)
      } else {
        await insertJudge(dataToSave as any)
      }

      onSaved()
    } catch (err) {
      console.error('Failed to save judge:', err)
      alert('Failed to save judge: ' + (err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflow: 'auto',
        border: '1px solid #E0E0E0'
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid #E0E0E0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: 500,
            color: '#000000'
          }}>
            {judge ? 'Edit Judge' : 'Create Judge'}
          </h2>
          <button
            onClick={onClose}
            style={{
              fontSize: '24px',
              color: '#666666',
              cursor: 'pointer',
              lineHeight: 1
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#000000'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#666666'}
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Name */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '8px',
                fontFamily: 'Inter, sans-serif',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="e.g., Strict Evaluator"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '14px',
                  border: '1px solid #E0E0E0',
                  outline: 'none',
                  fontFamily: 'Inter, sans-serif'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#000000'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#E0E0E0'}
              />
            </div>

            {/* Model Name */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '8px',
                fontFamily: 'Inter, sans-serif',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Model *
              </label>
              <select
                value={formData.model_name}
                onChange={(e) => setFormData({ ...formData, model_name: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '14px',
                  border: '1px solid #E0E0E0',
                  outline: 'none',
                  fontFamily: 'Inter, sans-serif',
                  cursor: 'pointer'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#000000'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#E0E0E0'}
              >
                <option value="claude-sonnet-4-20250514">
                Claude Sonnet 4
                </option>

                <option value="gpt-4o-mini">
                GPT-4o Mini (recommended)
                </option>

                <option value="gpt-4o">
                GPT-4o
                </option>

                <option value="gpt-4.1-mini">
                GPT-4.1 Mini
                </option>

                <option value="gpt-4.1">
                GPT-4.1
                </option>

                <option value="gemini-1.5-pro" disabled>
                Gemini 1.5 Pro (not implemented)
                </option>
              </select>
            </div>

            {/* System Prompt */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '8px',
                fontFamily: 'Inter, sans-serif',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                System Prompt / Rubric *
              </label>
              <textarea
                value={formData.system_prompt}
                onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
                required
                placeholder="Define the evaluation criteria and rubric..."
                rows={12}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '13px',
                  border: '1px solid #E0E0E0',
                  outline: 'none',
                  fontFamily: 'Courier, monospace',
                  lineHeight: '1.6',
                  resize: 'vertical'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#000000'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#E0E0E0'}
              />
            </div>

            {/* Prompt Fields */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '8px',
                fontFamily: 'Inter, sans-serif',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Fields Included in Prompt
              </label>
              <p style={{
                fontSize: '12px',
                color: '#999999',
                marginBottom: '12px',
                lineHeight: '1.5'
              }}>
                Choose which fields the AI judge can see when evaluating. Uncheck a field to hide it from the prompt.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {([
                  { key: 'questionText' as const, label: 'Question Text', desc: 'The question itself' },
                  { key: 'questionType' as const, label: 'Question Type', desc: 'e.g. single_choice, free_form' },
                  { key: 'userAnswer' as const, label: 'User Answer', desc: "The user's submitted answer" }
                ]).map(({ key, label, desc }) => (
                  <label
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 12px',
                      border: `1px solid ${promptFields[key] ? '#000000' : '#E0E0E0'}`,
                      cursor: 'pointer',
                      transition: 'border-color 0.2s',
                      backgroundColor: promptFields[key] ? '#FAFAFA' : '#FFFFFF'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={promptFields[key]}
                      onChange={(e) => setPromptFields({ ...promptFields, [key]: e.target.checked })}
                      style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                    />
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 500, color: '#000000', fontFamily: 'Inter, sans-serif' }}>
                        {label}
                      </div>
                      <div style={{ fontSize: '12px', color: '#666666', fontFamily: 'Inter, sans-serif' }}>
                        {desc}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Active Toggle */}
            <div>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                fontFamily: 'Inter, sans-serif'
              }}>
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '14px', color: '#000000' }}>
                  Active
                </span>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div style={{
            marginTop: '32px',
            paddingTop: '24px',
            borderTop: '1px solid #E0E0E0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                padding: '10px 24px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#666666',
                border: '1px solid #E0E0E0',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: 'Inter, sans-serif'
              }}
              onMouseEnter={(e) => {
                if (!saving) {
                  e.currentTarget.style.borderColor = '#000000'
                  e.currentTarget.style.color = '#000000'
                }
              }}
              onMouseLeave={(e) => {
                if (!saving) {
                  e.currentTarget.style.borderColor = '#E0E0E0'
                  e.currentTarget.style.color = '#666666'
                }
              }}
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '10px 24px',
                fontSize: '14px',
                fontWeight: 500,
                color: '#FFFFFF',
                backgroundColor: saving ? '#CCCCCC' : '#000000',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: 'Inter, sans-serif'
              }}
              onMouseEnter={(e) => {
                if (!saving) e.currentTarget.style.backgroundColor = '#333333'
              }}
              onMouseLeave={(e) => {
                if (!saving) e.currentTarget.style.backgroundColor = '#000000'
              }}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}