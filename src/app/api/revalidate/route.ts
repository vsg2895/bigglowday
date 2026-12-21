import { revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Webhook the backend calls after an admin edit.
 *
 * TWO callers, two secrets. `RevalidatePerfumeSite` sends
 * `PERFUME_REVALIDATE_SECRET` for the shop; the casino platform's
 * `RevalidateNextJsSites` sends `REVALIDATE_SECRET` for the Special Offers this
 * domain also carries, because it is a row in `sites` and that job posts to
 * every site's `revalidation_url` with the one shared secret. Either is
 * accepted, and the tags are passed through untouched, so an offer edit
 * refreshes `special-offers` here exactly as it does on a casino site.
 *
 * Every perfume fetch carries the `perfume` tag, so that one is always
 * refreshed whichever caller it was — a shop edit must never depend on the job
 * naming its tags correctly.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-revalidate-secret')
  // An unset env var must never become a valid secret: `undefined === undefined`
  // would let a caller in with no header at all.
  const accepted = [process.env.PERFUME_REVALIDATE_SECRET, process.env.REVALIDATE_SECRET].filter(
    (s): s is string => typeof s === 'string' && s !== '',
  )

  if (!secret || !accepted.includes(secret)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  let tags: string[] = []
  try {
    const body = (await req.json()) as { tags?: unknown }
    if (Array.isArray(body.tags) && body.tags.every((t) => typeof t === 'string')) tags = body.tags as string[]
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 })
  }

  const all = Array.from(new Set(['perfume', ...tags]))
  all.forEach((tag) => revalidateTag(tag, 'max'))
  return NextResponse.json({ ok: true, revalidated: all })
}
