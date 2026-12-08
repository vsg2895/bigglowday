import { NextRequest, NextResponse } from 'next/server'

/**
 * RFC 8058 one-click unsubscribe, on this shop's own domain.
 *
 * Target of the List-Unsubscribe / List-Unsubscribe-Post headers on the
 * welcome email. It exists so that header can advertise bigglowday.com
 * instead of the API host — a message asking the reader to trust it should
 * not point its unsubscribe somewhere they have never heard of.
 *
 * A pass-through and nothing more: the opt-out is still recorded upstream,
 * from the same token, on the same subscriber row. No logic is duplicated
 * here and none is replaced.
 *
 * POST-ONLY, deliberately. Mail-server link scanners GET every URL in a
 * message; a GET that unsubscribed would quietly empty the list. The page a
 * person clicks lives at /unsubscribe/[token] and asks before it acts.
 *
 * No X-Perfume-Key is sent, and none can be: a mailbox provider knows nothing
 * of our auth. The opaque token is the credential, which is why the upstream
 * route is keyless and throttled.
 */
const API = process.env.PERFUME_API_URL

// Always 200 — never reveal whether a token is real, and never hand a provider
// a failure it would retry. Mirrors the upstream controller's contract.
const ok = (): NextResponse => NextResponse.json({ ok: true })

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  const { token } = await ctx.params

  if (!API || !token) {
    return ok()
  }

  try {
    // PERFUME_API_URL is …/api/perfume/public — drop the trailing /public to
    // reach the keyless endpoint beside it.
    const base = API.replace(/\/public\/?$/, '')
    await fetch(`${base}/unsubscribe/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
  } catch {
    // Swallowed on purpose: a provider must not see a 5xx and retry a request
    // that may already have succeeded upstream.
  }

  return ok()
}
