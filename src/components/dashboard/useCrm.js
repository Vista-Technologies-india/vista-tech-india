
import { useCallback, useEffect, useRef, useState } from 'react'
import { crmErrorMessage } from '../../lib/crmService'

export function useCrmQuery(query) {
  const [settled, setSettled] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    query(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettled({ query, revision, result: { data } })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSettled({ query, revision, result: { error: crmErrorMessage(error) } })
        }
      })
    return () => controller.abort()
  }, [query, revision])

  const reload = useCallback(() => setRevision((value) => value + 1), [])
  const result = settled?.query === query && settled.revision === revision
    ? settled.result
    : { loading: true }
  return { ...result, reload }
}

export function useCrmMutation(onSuccess) {
  const executing = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(request, message) {
    if (executing.current) return
    executing.current = true
    setBusy(true)
    setError('')
    let data
    try {
      data = await request()
    } catch (failure) {
      setError(crmErrorMessage(failure))
      return
    } finally {
      executing.current = false
      setBusy(false)
    }
    onSuccess(message, data)
  }

  return { busy, error, run }
}
