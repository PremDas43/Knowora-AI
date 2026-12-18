const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function layout(title: string, body: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;background:#f4f6fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1c2333;">
    <div style="max-width:480px;margin:32px auto;padding:0 16px;">
      <div style="background:#ffffff;border:1px solid #e3e7f0;border-radius:16px;padding:32px;">
        <p style="margin:0 0 24px;font-size:17px;font-weight:600;">Knowora <span style="color:#7b849a;">AI</span></p>
        <h1 style="margin:0 0 12px;font-size:20px;">${escapeHtml(title)}</h1>
        ${body}
      </div>
      <p style="margin:16px 0 0;text-align:center;font-size:12px;color:#7b849a;">You received this email because of activity on your Knowora AI account.</p>
    </div>
  </body>
</html>`
}

export function otpEmail({ name, code, purpose, minutes }: { name: string; code: string; purpose: 'register' | 'reset'; minutes: number }) {
  const intro =
    purpose === 'register'
      ? 'Use this code to verify your email and finish creating your workspace.'
      : 'Use this code to reset your password.'

  const html = layout(
    purpose === 'register' ? 'Verify your email' : 'Reset your password',
    `<p style="margin:0 0 20px;font-size:14px;line-height:22px;color:#4a5368;">Hi ${escapeHtml(name)}, ${intro}</p>
     <div style="margin:0 0 20px;padding:16px;border-radius:12px;background:#f1f3fb;text-align:center;font-size:32px;font-weight:700;letter-spacing:10px;font-family:'SFMono-Regular',Consolas,monospace;">${code}</div>
     <p style="margin:0;font-size:13px;line-height:20px;color:#7b849a;">This code expires in ${minutes} minutes. If you didn't ask for it, you can safely ignore this email.</p>`,
  )

  const text = `Hi ${name}, ${intro}\n\nYour code: ${code}\n\nIt expires in ${minutes} minutes. If you didn't request it, ignore this email.`
  return { subject: `${code} is your Knowora AI verification code`, html, text }
}

export function contactEmail(input: { name: string; email: string; subject: string; message: string }) {
  const html = layout(
    'New message from the website',
    `<p style="margin:0 0 6px;font-size:14px;"><strong>${escapeHtml(input.name)}</strong> &lt;${escapeHtml(input.email)}&gt;</p>
     <p style="margin:0 0 16px;font-size:14px;color:#4a5368;">${escapeHtml(input.subject)}</p>
     <p style="margin:0;font-size:14px;line-height:22px;white-space:pre-wrap;">${escapeHtml(input.message)}</p>`,
  )

  const text = `From: ${input.name} <${input.email}>\nSubject: ${input.subject}\n\n${input.message}`
  return { subject: `[Knowora contact] ${input.subject}`, html, text }
}
