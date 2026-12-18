import { useCallback, useEffect, useState } from 'react'

/** Counts down once per second, used for "resend code in 45s" buttons. */
export function useCountdown(initialSeconds: number) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  const restart = useCallback(() => setSecondsLeft(initialSeconds), [initialSeconds])
  return { secondsLeft, restart }
}
