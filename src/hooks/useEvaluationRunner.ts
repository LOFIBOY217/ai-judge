import { useState } from 'react'
import type { Judge } from '../types'
import {
  runEvaluations as runEvaluationsOrch,
  type EvaluationProgress
} from '../lib/orchestration/evaluation-runner'
import type { SaveStatus } from './useQueueData'

export type { EvaluationProgress }

export function useEvaluationRunner(params: {
  selectedQueue: string | null
  judges: Judge[]
  setSaveStatus: (status: SaveStatus) => void
}) {
  const { selectedQueue, judges, setSaveStatus } = params

  const [running, setRunning] = useState(false)
  const [evaluationProgress, setEvaluationProgress] =
    useState<EvaluationProgress | null>(null)

  const runEvaluations = async () => {
    if (!selectedQueue) return

    setRunning(true)
    setSaveStatus({ type: null, message: '' })
    setEvaluationProgress({ planned: 0, completed: 0, failed: 0 })

    try {
      const result = await runEvaluationsOrch({
        queueId: selectedQueue,
        judges,
        onProgress: setEvaluationProgress
      })

      if (result.hasInvalidAssignments) {
        setSaveStatus({
          type: 'error',
          message:
            'Some assignments reference inactive judges. Please re-save assignments before running.'
        })
      }

      setSaveStatus({
        type: result.completed > 0 ? 'success' : 'error',
        message: `Evaluation complete. ${result.completed} succeeded, ${result.failed} failed out of ${result.total}.`
      })
    } catch (err: any) {
      console.error(err)
      setSaveStatus({ type: 'error', message: err.message || 'Run failed' })
    } finally {
      setRunning(false)
    }
  }

  return {
    running,
    evaluationProgress,
    runEvaluations
  }
}
