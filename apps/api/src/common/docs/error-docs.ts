import { ERROR_CODE_REGISTRY } from '../errors/error-codes'

export const ERROR_DOCS_TABLE = `# Error Codes

Meridian returns a consistent error envelope. Every error response has the shape:

\`\`\`json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found",
    "status": 404,
    "safe": true,
    "requestId": "5d5b2c70-…",
    "traceId": "00-…-…-01",
    "path": "/v1/orders/abc",
    "timestamp": "2026-…",
    "errors": [],
    "docs": "/v1/docs/errors#not-found"
  },
  "meta": { "requestId": "…", "timestamp": "…", "apiVersion": "1" }
}
\`\`\`

## Field reference

- \`code\`: stable string identifier. Use this for switch/case in clients.
- \`message\`: human-readable description. \`safe\` is true for user-displayable messages.
- \`status\`: HTTP status code. Always matches the response status.
- \`safe\`: \`true\` when the message can be shown to end users. \`false\` means the message is for operators and is replaced by a generic one.
- \`requestId\`: server-generated UUID. Include in support requests.
- \`traceId\`: W3C trace context \`traceparent\`. Use for distributed tracing.
- \`errors\`: per-field validation errors. Each item has \`path\`, \`code\`, \`message\`, and optionally \`expected\`, \`received\`, and \`keys\`.
- \`context\`: only present when \`safe\` is \`true\`. Contains structured, safe-to-display context.
- \`docs\`: deep link to this page.

## Conventions

- Every error envelope includes \`requestId\` in \`error\` and \`meta\`. Log both.
- A \`Retry-After\` header is set on \`429\` and \`5xx\` responses.
- \`RateLimit-Limit\`, \`RateLimit-Remaining\`, and \`RateLimit-Reset\` are set on all responses.
- \`X-Request-Id\` and \`traceparent\` are set on all responses. Echo them when opening support tickets.

## Code reference

| Code | Status | Category | Retryable | User action | Description |
| --- | --- | --- | --- | --- | --- |
${Object.values(ERROR_CODE_REGISTRY)
  .map(m => `| \`${m.code}\` | ${m.status} | ${m.category} | ${m.retryable ? 'Yes' : 'No'} | ${m.userAction ?? '—'} | ${m.description} |`)
  .join('\n')}
`
