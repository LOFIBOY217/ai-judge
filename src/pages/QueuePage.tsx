import { useQueueData } from '../hooks/useQueueData'
import { useEvaluationRunner } from '../hooks/useEvaluationRunner'
import type { Judge, QuestionInfo } from '../types'
import PageContainer from '../components/PageContainer'

export default function QueuePage() {
  const {
    queues,
    judges,
    selectedQueue,
    setSelectedQueue,
    assignments,
    loading,
    saving,
    saveStatus,
    setSaveStatus,
    toggleJudge,
    saveAssignments
  } = useQueueData()

  const { running, evaluationProgress, runEvaluations } = useEvaluationRunner({
    selectedQueue,
    judges,
    setSaveStatus
  })

  if (loading) {
    return (
      <PageContainer>
        <div style={{ textAlign: 'center', padding: '64px 0', color: '#999999' }}>
          Loading...
        </div>
      </PageContainer>
    )
  }

  if (queues.length === 0) {
    return (
      <PageContainer>
        <div>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 400,
            color: '#000000',
            marginBottom: '12px',
            letterSpacing: '-0.5px'
          }}>
            Queue Management
          </h1>
          <p style={{
            fontSize: '16px',
            color: '#666666',
            lineHeight: '1.6',
            marginBottom: '48px'
          }}>
            Assign judges to questions and run evaluations.
          </p>
        </div>

        <div style={{
          border: '1px solid #E0E0E0',
          padding: '64px 24px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '14px', color: '#999999' }}>
            No submissions found. Please upload submission data first.
          </p>
        </div>
      </PageContainer>
    )
  }

  const currentQueue = queues.find((q) => q.queueId === selectedQueue)

  return (
    <PageContainer>
      {/* Page Header */}
      <div style={{ marginBottom: '48px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 400,
          color: '#000000',
          marginBottom: '12px',
          letterSpacing: '-0.5px'
        }}>
          Queue Management
        </h1>
        <p style={{
          fontSize: '16px',
          color: '#666666',
          lineHeight: '1.6'
        }}>
          Assign judges to questions and run evaluations.
        </p>
      </div>

      {/* Queue Selector */}
      {queues.length > 1 && (
        <div style={{ marginBottom: '32px' }}>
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
            Select Queue
          </label>
          <select
            value={selectedQueue || ''}
            onChange={(e) => setSelectedQueue(e.target.value)}
            disabled={running}
            style={{
              width: '100%',
              padding: '10px 12px',
              fontSize: '14px',
              border: '1px solid #E0E0E0',
              outline: 'none',
              fontFamily: 'Inter, sans-serif',
              cursor: running ? 'not-allowed' : 'pointer',
              opacity: running ? 0.5 : 1
            }}
            onFocus={(e) => !running && (e.currentTarget.style.borderColor = '#000000')}
            onBlur={(e) => e.currentTarget.style.borderColor = '#E0E0E0'}
          >
            {queues.map((queue) => (
              <option key={queue.queueId} value={queue.queueId}>
                {queue.queueId} ({queue.submissionCount} submissions, {queue.questions.length} questions)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Current Queue Info */}
      {currentQueue && (
        <div style={{
          border: '1px solid #E0E0E0',
          padding: '16px 24px',
          marginBottom: '32px',
          backgroundColor: '#FAFAFA'
        }}>
          <div style={{
            fontSize: '13px',
            color: '#666666',
            fontFamily: 'Inter, sans-serif'
          }}>
            <strong style={{ color: '#000000' }}>Queue:</strong> {currentQueue.queueId}
            {' · '}
            <strong style={{ color: '#000000' }}>{currentQueue.submissionCount}</strong> submissions
            {' · '}
            <strong style={{ color: '#000000' }}>{currentQueue.questions.length}</strong> unique questions
          </div>
        </div>
      )}

      {/* Judge Assignments */}
      {currentQueue && judges.length === 0 && (
        <div style={{
          border: '1px solid #E0E0E0',
          padding: '64px 24px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '14px', color: '#999999' }}>
            No active judges found. Please create judges first.
          </p>
        </div>
      )}

      {currentQueue && judges.length > 0 && (
        <>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            marginBottom: '32px'
          }}>
            {currentQueue.questions.map((question) => (
              <QuestionAssignment
                key={question.id}
                question={question}
                judges={judges}
                selectedJudges={assignments[question.id] || []}
                onToggleJudge={(judgeId) => toggleJudge(question.id, judgeId)}
                disabled={running}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div style={{
            borderTop: '1px solid #E0E0E0',
            paddingTop: '24px'
          }}>
            {/* Status Message */}
            {saveStatus.type && (
              <div style={{
                padding: '16px 24px',
                border: `1px solid ${saveStatus.type === 'success' ? '#000000' : '#666666'}`,
                backgroundColor: saveStatus.type === 'success' ? '#F5F5F5' : '#FFFFFF',
                marginBottom: '16px'
              }}>
                <p style={{
                  fontSize: '14px',
                  color: saveStatus.type === 'success' ? '#000000' : '#666666'
                }}>
                  {saveStatus.message}
                </p>
              </div>
            )}

            {/* Evaluation Progress */}
            {evaluationProgress && (
              <div style={{
                padding: '20px 24px',
                border: '1px solid #000000',
                backgroundColor: '#FAFAFA',
                marginBottom: '16px'
              }}>
                <div style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#000000',
                  marginBottom: '12px',
                  fontFamily: 'Inter, sans-serif'
                }}>
                  Evaluation Progress
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '16px',
                  marginBottom: '12px'
                }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#666666', fontFamily: 'Inter, sans-serif' }}>
                      Planned
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 500, color: '#000000' }}>
                      {evaluationProgress.planned}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#666666', fontFamily: 'Inter, sans-serif' }}>
                      Completed
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 500, color: '#000000' }}>
                      {evaluationProgress.completed}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#666666', fontFamily: 'Inter, sans-serif' }}>
                      Failed
                    </div>
                    <div style={{ fontSize: '20px', fontWeight: 500, color: '#000000' }}>
                      {evaluationProgress.failed}
                    </div>
                  </div>
                </div>

                {evaluationProgress.current && (
                  <div style={{
                    fontSize: '12px',
                    color: '#666666',
                    fontFamily: 'Inter, sans-serif',
                    fontStyle: 'italic'
                  }}>
                    {evaluationProgress.current}
                  </div>
                )}

                {/* Progress Bar */}
                <div style={{
                  marginTop: '12px',
                  height: '4px',
                  backgroundColor: '#E0E0E0',
                  position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    height: '100%',
                    backgroundColor: '#000000',
                    width: `${(evaluationProgress.completed + evaluationProgress.failed) / evaluationProgress.planned * 100}%`,
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
            )}

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={saveAssignments}
                disabled={saving || running}
                style={{
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: saving || running ? '#999999' : '#000000',
                  border: '1px solid #E0E0E0',
                  cursor: saving || running ? 'not-allowed' : 'pointer',
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (!saving && !running) {
                    e.currentTarget.style.borderColor = '#000000'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!saving && !running) {
                    e.currentTarget.style.borderColor = '#E0E0E0'
                  }
                }}
              >
                {saving ? 'Saving...' : 'Save Assignments'}
              </button>

              <button
                onClick={runEvaluations}
                disabled={running || saving}
                style={{
                  padding: '12px 32px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#FFFFFF',
                  backgroundColor: running || saving ? '#CCCCCC' : '#000000',
                  cursor: running || saving ? 'not-allowed' : 'pointer',
                  fontFamily: 'Inter, sans-serif',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (!running && !saving) e.currentTarget.style.backgroundColor = '#333333'
                }}
                onMouseLeave={(e) => {
                  if (!running && !saving) e.currentTarget.style.backgroundColor = '#000000'
                }}
              >
                {running ? 'Running Evaluations...' : 'Run AI Judges'}
              </button>
            </div>
          </div>
        </>
      )}
    </PageContainer>
  )
}

// Question Assignment Component
interface QuestionAssignmentProps {
  question: QuestionInfo
  judges: Judge[]
  selectedJudges: string[]
  onToggleJudge: (judgeId: string) => void
  disabled?: boolean
}

function QuestionAssignment({
    question,
    judges,
    selectedJudges,
    onToggleJudge,
    disabled = false
  }: QuestionAssignmentProps) {
    const hasInactiveJudges = selectedJudges.length > judges.filter(j =>
      selectedJudges.includes(j.id)
    ).length

    return (
      <div style={{
        border: '1px solid #E0E0E0',
        padding: '24px',
        opacity: disabled ? 0.5 : 1
      }}>
        {/* Question Info */}
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{
            fontSize: '16px',
            fontWeight: 500,
            color: '#000000',
            marginBottom: '8px',
            lineHeight: '1.5'
          }}>
            {question.text}
          </h3>
          <div style={{
            fontSize: '12px',
            color: '#999999',
            fontFamily: 'Inter, sans-serif',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {question.type.replace(/_/g, ' ')} · ID: {question.id}
          </div>
        </div>

        {/* Judge Selection */}
        <div>
          <div style={{
            fontSize: '13px',
            fontWeight: 500,
            color: '#666666',
            marginBottom: '12px',
            fontFamily: 'Inter, sans-serif',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Assigned Judges ({selectedJudges.length})
            {hasInactiveJudges && (
              <span style={{ color: '#FF0000', marginLeft: '8px' }}>
                ⚠️ Some assigned judges are inactive
              </span>
            )}
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            {judges.map((judge) => {
              const isSelected = selectedJudges.includes(judge.id)
              return (
                <label
                  key={judge.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    border: `1px solid ${isSelected ? '#000000' : '#E0E0E0'}`,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    transition: 'border-color 0.2s',
                    backgroundColor: isSelected ? '#FAFAFA' : '#FFFFFF'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected && !disabled) e.currentTarget.style.borderColor = '#CCCCCC'
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = '#E0E0E0'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => !disabled && onToggleJudge(judge.id)}
                    disabled={disabled}
                    style={{
                      cursor: disabled ? 'not-allowed' : 'pointer',
                      width: '16px',
                      height: '16px'
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: 500,
                      color: '#000000',
                      fontFamily: 'Inter, sans-serif'
                    }}>
                      {judge.name}
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: '#666666',
                      fontFamily: 'Inter, sans-serif',
                      marginTop: '2px'
                    }}>
                      {judge.model_name}
                    </div>
                  </div>
                </label>
              )
            })}
          </div>

          {judges.length === 0 && (
            <p style={{
              fontSize: '13px',
              color: '#999999',
              fontStyle: 'italic'
            }}>
              No active judges available
            </p>
          )}
        </div>
      </div>
    )
  }
