// src/pages/ResultsPage.tsx
import { useState, useEffect, useMemo } from 'react'
import { fetchAllJudges } from '../lib/services/judge-service'
import { fetchAllEvaluations } from '../lib/services/evaluation-service'
import { fetchSubmissionsWithQuestions } from '../lib/services/submission-service'
import PageContainer from '../components/PageContainer'
import type { Judge, Question, QuestionData } from '../types'

interface Evaluation {
  id: string
  submission_id: string
  question_id: string
  judge_id: string
  verdict: 'pass' | 'fail' | 'inconclusive'
  reasoning: string
  created_at: string
}

interface EvaluationWithMeta extends Evaluation {
  judge?: Judge
  question?: QuestionData
}

export default function ResultsPage() {
  const [evaluations, setEvaluations] = useState<EvaluationWithMeta[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filter state
  const [selectedJudges, setSelectedJudges] = useState<string[]>([])
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([])
  const [selectedVerdicts, setSelectedVerdicts] = useState<string[]>([])
  
  // Available filter options
  const [judges, setJudges] = useState<Judge[]>([])
  const [questions, setQuestions] = useState<QuestionData[]>([])

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)

      // Fetch all judges
      const judgeData = await fetchAllJudges()
      setJudges(judgeData)

      // Fetch all evaluations
      const evalData = await fetchAllEvaluations()

      // Get all unique question IDs
      const uniqueQuestionIds = [...new Set(evalData.map(e => e.question_id))]

      // Fetch question details from submissions
      const submissionData = await fetchSubmissionsWithQuestions(100)

      // Extract all questions
      const allQuestions: QuestionData[] = []
      submissionData.forEach(sub => {
        if (sub.questions) {
          sub.questions.forEach((q: Question) => {
            if (q.data && uniqueQuestionIds.includes(q.data.id)) {
              // Deduplicate
              if (!allQuestions.find(aq => aq.id === q.data.id)) {
                allQuestions.push(q.data)
              }
            }
          })
        }
      })
      setQuestions(allQuestions)

      // Combine evaluation data with metadata
      const evaluationsWithMeta: EvaluationWithMeta[] = evalData.map(evaluation => ({
        ...evaluation,
        judge: judgeData.find(j => j.id === evaluation.judge_id),
        question: allQuestions.find(q => q.id === evaluation.question_id)
      }))

      setEvaluations(evaluationsWithMeta)

    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Apply filters
  const filteredEvaluations = evaluations.filter(evaluation => {
    if (selectedJudges.length > 0 && !selectedJudges.includes(evaluation.judge_id)) {
      return false
    }
    if (selectedQuestions.length > 0 && !selectedQuestions.includes(evaluation.question_id)) {
      return false
    }
    if (selectedVerdicts.length > 0 && !selectedVerdicts.includes(evaluation.verdict)) {
      return false
    }
    return true
  })

  // Compute pass rate
  const totalEvaluations = filteredEvaluations.length
  const passedEvaluations = filteredEvaluations.filter(e => e.verdict === 'pass').length
  const passRate = totalEvaluations > 0
    ? Math.round((passedEvaluations / totalEvaluations) * 100)
    : 0

  // Per-judge pass rate stats (for chart)
  const judgeStats = useMemo(() => {
    const statsMap = new Map<string, { name: string; total: number; passed: number; failed: number; inconclusive: number }>()

    filteredEvaluations.forEach(ev => {
      const judgeName = ev.judge?.name || ev.judge_id.slice(0, 8)
      const existing = statsMap.get(ev.judge_id) || { name: judgeName, total: 0, passed: 0, failed: 0, inconclusive: 0 }
      existing.total++
      if (ev.verdict === 'pass') existing.passed++
      else if (ev.verdict === 'fail') existing.failed++
      else existing.inconclusive++
      statsMap.set(ev.judge_id, existing)
    })

    return Array.from(statsMap.values()).sort((a, b) => {
      const rateA = a.total > 0 ? a.passed / a.total : 0
      const rateB = b.total > 0 ? b.passed / b.total : 0
      return rateB - rateA
    })
  }, [filteredEvaluations])

  // Toggle filter option
  const toggleFilter = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setter(prev => 
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    )
  }

  if (loading) {
    return (
      <PageContainer>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px'
        }}>
          <div style={{ fontSize: '16px', color: '#666666' }}>Loading...</div>
        </div>
      </PageContainer>
    )
  }

  return (
    <div style={{
      paddingTop: '60px',
      minHeight: '100vh',
      backgroundColor: '#F5F5F5'
    }}>
      <div style={{
        display: 'flex',
        height: 'calc(100vh - 60px)'
      }}>
        {/* Left sidebar filters */}
        <aside style={{
          width: '280px',
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid #E0E0E0',
          overflowY: 'auto'
        }}>
          <div style={{ padding: '24px' }}>
            <h2 style={{
              fontSize: '18px',
              fontWeight: 600,
              marginBottom: '24px',
              color: '#000000'
            }}>
              Filters
            </h2>
            
            {/* Judge filter */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '14px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '12px'
              }}>
                Judge (multi-select)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {judges.map(judge => (
                  <label 
                    key={judge.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: '4px',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#F5F5F5'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedJudges.includes(judge.id)}
                      onChange={() => toggleFilter(setSelectedJudges, judge.id)}
                      style={{
                        width: '16px',
                        height: '16px',
                        cursor: 'pointer',
                        accentColor: '#000000'
                      }}
                    />
                    <span style={{
                      marginLeft: '8px',
                      fontSize: '14px',
                      color: '#000000'
                    }}>
                      {judge.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Question filter */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '14px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '12px'
              }}>
                Question (multi-select)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {questions.map(question => (
                  <label 
                    key={question.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: '4px',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#F5F5F5'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedQuestions.includes(question.id)}
                      onChange={() => toggleFilter(setSelectedQuestions, question.id)}
                      style={{
                        width: '16px',
                        height: '16px',
                        marginTop: '2px',
                        cursor: 'pointer',
                        flexShrink: 0,
                        accentColor: '#000000'
                      }}
                    />
                    <span style={{
                      marginLeft: '8px',
                      fontSize: '14px',
                      color: '#000000',
                      lineHeight: '1.4',
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}>
                      {question.questionText}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Verdict filter */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '14px',
                fontWeight: 500,
                color: '#000000',
                marginBottom: '12px'
              }}>
                Verdict (pass / fail / inconclusive)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {['pass', 'fail', 'inconclusive'].map(verdict => (
                  <label 
                    key={verdict} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: '4px',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#F5F5F5'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedVerdicts.includes(verdict)}
                      onChange={() => toggleFilter(setSelectedVerdicts, verdict)}
                      style={{
                        width: '16px',
                        height: '16px',
                        cursor: 'pointer',
                        accentColor: '#000000'
                      }}
                    />
                    <span style={{
                      marginLeft: '8px',
                      fontSize: '14px',
                      color: '#000000',
                      textTransform: 'capitalize'
                    }}>
                      {verdict}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main content area */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
          backgroundColor: '#F5F5F5'
        }}>
          <div style={{ padding: '48px' }}>
            {/* Pass rate display */}
            <div style={{ marginBottom: '32px' }}>
              <h1 style={{
                fontSize: '32px',
                fontWeight: 600,
                color: '#000000',
                marginBottom: '8px'
              }}>
                Results
              </h1>
              <p style={{ fontSize: '20px', color: '#000000' }}>
                <span style={{ fontWeight: 600, color: '#10B981' }}>
                  {passRate}% pass
                </span>
                {' '}of {totalEvaluations} evaluation{totalEvaluations !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Pass Rate by Judge chart */}
            {judgeStats.length > 0 && (
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '8px',
                border: '1px solid #E0E0E0',
                padding: '24px',
                marginBottom: '24px'
              }}>
                <h3 style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#000000',
                  marginBottom: '20px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Pass Rate by Judge
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {judgeStats.map((stat) => {
                    const passPercent = stat.total > 0 ? Math.round((stat.passed / stat.total) * 100) : 0
                    const failPercent = stat.total > 0 ? Math.round((stat.failed / stat.total) * 100) : 0
                    const inconclusivePercent = stat.total > 0 ? Math.round((stat.inconclusive / stat.total) * 100) : 0
                    return (
                      <div key={stat.name}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '6px'
                        }}>
                          <span style={{ fontSize: '14px', fontWeight: 500, color: '#000000' }}>
                            {stat.name}
                          </span>
                          <span style={{ fontSize: '13px', color: '#666666' }}>
                            {passPercent}% pass · {stat.total} eval{stat.total !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div style={{
                          display: 'flex',
                          height: '24px',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          backgroundColor: '#F0F0F0'
                        }}>
                          {stat.passed > 0 && (
                            <div
                              style={{
                                width: `${passPercent}%`,
                                backgroundColor: '#10B981',
                                transition: 'width 0.5s ease',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              {passPercent >= 12 && (
                                <span style={{ fontSize: '11px', color: '#FFFFFF', fontWeight: 600 }}>
                                  {stat.passed}
                                </span>
                              )}
                            </div>
                          )}
                          {stat.failed > 0 && (
                            <div
                              style={{
                                width: `${failPercent}%`,
                                backgroundColor: '#EF4444',
                                transition: 'width 0.5s ease',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              {failPercent >= 12 && (
                                <span style={{ fontSize: '11px', color: '#FFFFFF', fontWeight: 600 }}>
                                  {stat.failed}
                                </span>
                              )}
                            </div>
                          )}
                          {stat.inconclusive > 0 && (
                            <div
                              style={{
                                width: `${inconclusivePercent}%`,
                                backgroundColor: '#F59E0B',
                                transition: 'width 0.5s ease',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              {inconclusivePercent >= 12 && (
                                <span style={{ fontSize: '11px', color: '#FFFFFF', fontWeight: 600 }}>
                                  {stat.inconclusive}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {/* Legend */}
                <div style={{
                  display: 'flex',
                  gap: '20px',
                  marginTop: '16px',
                  paddingTop: '12px',
                  borderTop: '1px solid #F0F0F0'
                }}>
                  {[
                    { color: '#10B981', label: 'Pass' },
                    { color: '#EF4444', label: 'Fail' },
                    { color: '#F59E0B', label: 'Inconclusive' }
                  ].map(({ color, label }) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: color }} />
                      <span style={{ fontSize: '12px', color: '#666666' }}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Evaluation results table */}
            <div style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E0E0E0',
              overflow: 'hidden'
            }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse'
                }}>
                  <thead>
                    <tr style={{ backgroundColor: '#F5F5F5' }}>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Submission
                      </th>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Question
                      </th>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Judge
                      </th>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Verdict
                      </th>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Reasoning
                      </th>
                      <th style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#666666',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        borderBottom: '1px solid #E0E0E0'
                      }}>
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvaluations.map((evaluation) => (
                      <tr 
                        key={evaluation.id}
                        style={{
                          transition: 'background-color 0.2s',
                          borderBottom: '1px solid #F0F0F0'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#FAFAFA'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent'
                        }}
                      >
                        <td style={{
                          padding: '16px',
                          fontSize: '14px',
                          fontFamily: 'monospace',
                          color: '#666666'
                        }}>
                          {evaluation.submission_id.slice(0, 8)}...
                        </td>
                        <td style={{
                          padding: '16px',
                          fontSize: '14px',
                          color: '#000000',
                          maxWidth: '300px'
                        }}>
                          <div style={{
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical'
                          }}>
                            {evaluation.question?.questionText || evaluation.question_id}
                          </div>
                        </td>
                        <td style={{
                          padding: '16px',
                          fontSize: '14px',
                          color: '#000000'
                        }}>
                          {evaluation.judge?.name || evaluation.judge_id.slice(0, 8)}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '4px 12px',
                            fontSize: '12px',
                            fontWeight: 600,
                            borderRadius: '12px',
                            textTransform: 'capitalize',
                            ...(evaluation.verdict === 'pass' 
                              ? { backgroundColor: '#D1FAE5', color: '#065F46' }
                              : evaluation.verdict === 'fail'
                              ? { backgroundColor: '#FEE2E2', color: '#991B1B' }
                              : { backgroundColor: '#FEF3C7', color: '#92400E' })
                          }}>
                            {evaluation.verdict}
                          </span>
                        </td>
                        <td style={{
                          padding: '16px',
                          fontSize: '14px',
                          color: '#666666',
                          maxWidth: '400px'
                        }}>
                          <div style={{
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            lineHeight: '1.5'
                          }}>
                            {evaluation.reasoning}
                          </div>
                        </td>
                        <td style={{
                          padding: '16px',
                          fontSize: '14px',
                          color: '#666666',
                          whiteSpace: 'nowrap'
                        }}>
                          {new Date(evaluation.created_at).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {filteredEvaluations.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    padding: '48px',
                    color: '#666666'
                  }}>
                    <p style={{ fontSize: '16px', marginBottom: '8px' }}>
                      No evaluations found
                    </p>
                    <p style={{ fontSize: '14px' }}>
                      Try adjusting your filters
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}