'use client'

type OtpInputProps = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function OtpInput({ value, onChange, disabled }: OtpInputProps) {
  return (
    <input
      aria-label="Six-digit verification code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
      placeholder="000000"
      className="h-14 w-full rounded-xl border border-input bg-background text-center font-mono text-xl tracking-[.6em] outline-none focus:ring-2 focus:ring-ring/30 disabled:opacity-60"
    />
  )
}
