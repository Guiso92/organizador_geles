'use client'

import { useEffect, useRef } from 'react'

const SETTLE_MS = 100

type ScanInputProps = {
  id: string
  placeholder: string
  onSubmit: (value: string) => void
}

export function ScanInput({ id, placeholder, onSubmit }: ScanInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const submitRef = useRef(onSubmit)

  useEffect(() => {
    submitRef.current = onSubmit
  }, [onSubmit])

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  function schedule() {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      const input = inputRef.current
      if (!input) return
      const value = input.value.trim()
      input.value = ''
      if (value) submitRef.current(value)
    }, SETTLE_MS)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        schedule()
      }}
    >
      <input
        ref={inputRef}
        id={id}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        inputMode="numeric"
        placeholder={placeholder}
        onInput={() => {
          if (timerRef.current) schedule()
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          schedule()
        }}
      />
    </form>
  )
}
