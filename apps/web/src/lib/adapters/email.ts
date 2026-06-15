export type EmailMessage = {
  id: string
  to: string | string[]
  from: string
  subject: string
  text: string
  html?: string
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'bounced'
  createdAt: string
  sentAt?: string
  error?: string
}

export type EmailTemplate =
  | 'welcome'
  | 'order_confirmation'
  | 'order_shipped'
  | 'order_delivered'
  | 'password_reset'
  | 'email_verification'
  | 'abandoned_cart'
  | 'review_request'
  | 'low_stock_alert'
  | 'admin_notification'

const QUEUE_KEY = 'meridian.email.queue.v1'
const MAILHOG_URL = process.env.MAILHOG_URL ?? 'http://localhost:8025'

function makeId(): string {
  return `email_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
}

function readQueue(): EmailMessage[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeQueue(queue: EmailMessage[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

const TEMPLATES: Record<EmailTemplate, { subject: string; build: (vars: Record<string, string>) => string }> = {
  welcome: {
    subject: 'Welcome to Meridian',
    build: (v) => `Hi ${v.name ?? 'there'},\n\nWelcome to Meridian — we're glad you're here. Your account is ready.\n\nBrowse the collection: ${v.url ?? '/'}\n\n— The Meridian team`,
  },
  order_confirmation: {
    subject: `Order ${v => v.orderNumber ?? ''} confirmed`,
    build: (v) => `Thank you for your order ${v.orderNumber ?? ''}. Total: ${v.total ?? '—'}. We'll let you know when it ships.`,
  },
  order_shipped: {
    subject: `Your order ${v => v.orderNumber ?? ''} is on its way`,
    build: (v) => `Your order ${v.orderNumber ?? ''} has shipped. Track it: ${v.trackingUrl ?? '#'}`,
  },
  order_delivered: {
    subject: 'Your order has been delivered',
    build: (v) => `Order ${v.orderNumber ?? ''} was delivered. We hope you love it — leave a review: ${v.reviewUrl ?? '#'}`,
  },
  password_reset: {
    subject: 'Reset your Meridian password',
    build: (v) => `Click to reset your password: ${v.resetUrl ?? '#'}. This link expires in 1 hour.`,
  },
  email_verification: {
    subject: 'Verify your email',
    build: (v) => `Click to verify your email: ${v.verifyUrl ?? '#'}`,
  },
  abandoned_cart: {
    subject: 'Your cart is waiting',
    build: (v) => `Hi ${v.name ?? 'there'}, you left ${v.itemCount ?? 'some'} item(s) in your cart. Pick up where you left off: ${v.cartUrl ?? '#'}`,
  },
  review_request: {
    subject: 'How was your recent purchase?',
    build: (v) => `Tell us what you think of your recent order ${v.orderNumber ?? ''}. Your review helps others: ${v.reviewUrl ?? '#'}`,
  },
  low_stock_alert: {
    subject: 'Low stock alert',
    build: (v) => `SKU ${v.sku ?? ''} is below reorder point. Current: ${v.current ?? '?'}, Reorder: ${v.reorder ?? '?'}`,
  },
  admin_notification: {
    subject: 'Admin notification',
    build: (v) => v.body ?? 'You have a new admin notification.',
  },
}

export const emailAdapter = {
  templates: () => Object.keys(TEMPLATES) as EmailTemplate[],

  async send(input: { to: string | string[]; subject: string; text: string; html?: string }): Promise<EmailMessage> {
    const message: EmailMessage = {
      id: makeId(),
      to: input.to,
      from: process.env.NEXT_PUBLIC_EMAIL_FROM ?? 'no-reply@meridian.test',
      subject: input.subject,
      text: input.text,
      html: input.html,
      status: 'queued',
      createdAt: new Date().toISOString(),
    }
    const queue = readQueue()
    queue.push(message)
    writeQueue(queue)
    await this.deliver(message.id)
    return message
  },

  async sendTemplate(template: EmailTemplate, to: string, vars: Record<string, string> = {}): Promise<EmailMessage> {
    const tpl = TEMPLATES[template]
    if (!tpl) throw new Error(`Unknown template: ${template}`)
    return this.send({ to, subject: tpl.subject, text: tpl.build(vars) })
  },

  async deliver(id: string): Promise<EmailMessage | null> {
    const queue = readQueue()
    const message = queue.find((m) => m.id === id)
    if (!message) return null
    message.status = 'sent'
    message.sentAt = new Date().toISOString()
    writeQueue(queue)
    setTimeout(() => {
      const q = readQueue()
      const m = q.find((x) => x.id === id)
      if (m) {
        m.status = 'delivered'
        writeQueue(q)
      }
    }, 500)
    return message
  },

  async list(): Promise<EmailMessage[]> {
    return readQueue()
  },

  mailhogUrl(): string {
    return MAILHOG_URL
  },
}
