import { Resend } from 'resend'

function esc(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendOTPEmail(email: string, code: string): Promise<void> {
  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? 'VibeSoles <onboarding@resend.dev>',
    to: email,
    subject: 'Your VibeSoles login code',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h1 style="background:linear-gradient(135deg,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px;margin-bottom:8px">VibeSoles</h1>
        <p style="color:#374151;font-size:16px">Your one-time login code is:</p>
        <div style="background:#f3f4f6;border-radius:12px;padding:24px;text-align:center;margin:24px 0">
          <span style="font-size:40px;font-weight:800;letter-spacing:8px;color:#7c3aed">${esc(code)}</span>
        </div>
        <p style="color:#6b7280;font-size:14px">This code expires in 10 minutes. Do not share it with anyone.</p>
      </div>
    `,
  })
}

export async function sendOrderConfirmationEmail(
  email: string,
  orderId: string,
  total: string
): Promise<void> {
  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? 'VibeSoles <onboarding@resend.dev>',
    to: email,
    subject: `Order confirmed — VibeSoles #${orderId.slice(0, 8)}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h1 style="background:linear-gradient(135deg,#7c3aed,#db2777);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px">VibeSoles</h1>
        <h2 style="color:#111827">Order Confirmed!</h2>
        <p style="color:#374151">Thanks for your order. We'll get your kicks shipped out soon.</p>
        <p style="color:#374151"><strong>Order ID:</strong> #${esc(orderId.slice(0, 8).toUpperCase())}</p>
        <p style="color:#374151"><strong>Total:</strong> $${esc(total)}</p>
        <p style="color:#6b7280;font-size:14px">Payment: Cash on Delivery</p>
      </div>
    `,
  })
}
