import { useState, useEffect } from 'react'
import type { Judge, QueueInfo } from '../types'
import {
  fetchSubmissionsForQueues,
  buildQueueInfos
} from '../lib/services/submission-service'
import { fetchActiveJudges } from '../lib/services/judge-service'
import {
  fetchAssignmentsByQueue,
  upsertAssignments,
  buildAssignmentMap
} from '../lib/services/assignment-service'

export interface SaveStatus {
  type: 'success' | 'error' | null
  message: string
}

export function useQueueData() {
  const [queues, setQueues] = useState<QueueInfo[]>([])
  const [judges, setJudges] = useState<Judge[]>([])
  const [selectedQueue, setSelectedQueue] = useState<string | null>(null)
  const [assignments, setAssignments] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({
    type: null,
    message: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (selectedQueue) {
      loadAssignments(selectedQueue)
    }
  }, [selectedQueue])

  const loadData = async () => {
    try {
      const submissions = await fetchSubmissionsForQueues()
      const queueInfos = buildQueueInfos(submissions || [])
      setQueues(queueInfos)

      if (queueInfos.length > 0) {
        setSelectedQueue(queueInfos[0].queueId)
      }

      const judgesData = await fetchActiveJudges()
      setJudges(judgesData)
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadAssignments = async (queueId: string) => {
    try {
      const data = await fetchAssignmentsByQueue(queueId)
      setAssignments(buildAssignmentMap(data))
    } catch (err) {
      console.error('Failed to load assignments:', err)
    }
  }

  const toggleJudge = (questionId: string, judgeId: string) => {
    setAssignments((prev) => {
      const current = prev[questionId] || []
      const isSelected = current.includes(judgeId)

      return {
        ...prev,
        [questionId]: isSelected
          ? current.filter((id) => id !== judgeId)
          : [...current, judgeId]
      }
    })
  }

  const saveAssignments = async () => {
    if (!selectedQueue) return

    setSaving(true)
    setSaveStatus({ type: null, message: '' })

    try {
      const currentQueue = queues.find((q) => q.queueId === selectedQueue)
      if (!currentQueue) throw new Error('Queue not found')

      const assignmentsToSave = currentQueue.questions.map((question) => ({
        queue_id: selectedQueue,
        question_id: question.id,
        judge_ids: assignments[question.id] || []
      }))

      await upsertAssignments(assignmentsToSave)

      setSaveStatus({
        type: 'success',
        message: 'Judge assignments saved successfully.'
      })

      setTimeout(() => {
        setSaveStatus({ type: null, message: '' })
      }, 3000)
    } catch (err) {
      console.error('Failed to save assignments:', err)
      setSaveStatus({
        type: 'error',
        message: `Failed to save: ${(err as Error).message}`
      })
    } finally {
      setSaving(false)
    }
  }

  return {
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
  }
}
