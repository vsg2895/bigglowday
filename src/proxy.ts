import { NextResponse, type NextRequest } from 'next/server'
import { canonicalHostRedirect } from '@/lib/canonicalHost'

/**
 * Canonical host and scheme, enforced with a 301.
 *
 * NAMED `proxy.ts`, not `middleware.ts`: Next 16 renamed the convention and
 * the old name logs a deprecation warning. The exported function must be
 * called `proxy` (or be the default export).
 *
 * This file is deliberately thin. The casino sites' `proxy.ts` also carries
 * admin-managed redirect rules, `?page=1` collapsing and `/news/<slug>` 410s;
 * none of that applies to the perfume store, and a rule invented for a query
 * parameter nobody has measured would create duplicate URLs rather than remove
 * them. The one rule here is the one Search Console needs — see
 * lib/canonicalHost.ts for why it cannot live in nginx or in next.config.ts.
 *
 * NO NETWORK CALL, no cache, no shared state: the rule is static, so this runs
 * at the cost of reading two headers and must stay that way.
 */
export function proxy(request: NextRequest): NextResponse {
  const canonical = canonicalHostRedirect(request)

  return canonical ? NextResponse.redirect(canonical, 301) : NextResponse.next()
}

export const config = {
  /**
   * Everything except Next's own internals, this site's API routes and any
   * path with a file extension.
   *
   * Without it the rule would run for every image, font and script request —
   * pure overhead, since the host fix only matters for a page a person or a
   * crawler lands on. `/api/revalidate` is called by the backend with the apex
   * host already, and a 301 on a POST webhook would drop its body.
   */
  matcher: ['/((?!_next/|api/|.*\\.[\\w]+$).*)'],
}
