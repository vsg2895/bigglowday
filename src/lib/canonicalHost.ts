import type { NextRequest } from 'next/server'
import { SITE_URL } from './config'

/**
 * Canonical HOST and SCHEME for this site, as a single 301.
 *
 * `www.bigglowday.com` → `bigglowday.com`, and `http://` → `https://`.
 *
 * WHY THIS LIVES IN THE APP AND NOT IN NGINX. It is the network's rule, set
 * out at the top of `deploy/nginx-canonical-host.conf`: nginx terminates TLS
 * and PROXIES both names, and the app issues every 301, so a URL that needs
 * both a host fix and a path fix costs the visitor ONE hop rather than one per
 * layer. Every casino site does it this way through `src/proxy.ts`; bigglowday
 * came from a different lineage and shipped without the file, which is why
 * `https://www.bigglowday.com/` answered 200 instead of 301 until 2026-12-04.
 *
 * WHY THE HEADERS AND NOT `request.nextUrl`. Behind nginx (and Cloudflare in
 * front of it) `nextUrl` is built from the URL the Node process received, so
 * its host is the INTERNAL one — `127.0.0.1:3000` inside the container — and
 * its scheme is always `http`. Reading the host from `nextUrl` would mean the
 * rule could fire only when Next itself sees the public host, i.e. never in
 * production. nginx forwards `Host` and `X-Forwarded-Proto` for exactly this
 * (see the two `proxy_set_header` lines in that config).
 *
 * LOOP SAFETY, which is the part to get right. The origin is rewritten ONLY
 * when the forwarded host is this site's own apex or its `www.` form. Any
 * other host — a preview deployment, a bare IP, localhost, a proxy that
 * forwards nothing — falls through untouched, so nothing is redirected and
 * there is no way to bounce a visitor between two hosts. A missing
 * `X-Forwarded-Proto` disables only the scheme half: unknown is read as
 * "already correct", never as "redirect and hope".
 *
 * Returns the absolute target, or `null` when the request is already canonical
 * — the common case, and the one that must stay cheap.
 */

/** The authoritative host, from the same single source every canonical tag uses. */
const CANONICAL = new URL(SITE_URL)

/**
 * The first value of a header that may legitimately arrive comma-joined
 * through two proxies — Cloudflare in front of nginx is two.
 */
function first(value: string | null): string {
  return (value ?? '').split(',')[0].trim().toLowerCase()
}

export function canonicalHostRedirect(request: NextRequest): string | null {
  const host = first(request.headers.get('x-forwarded-host')) || first(request.headers.get('host'))
  const proto = first(request.headers.get('x-forwarded-proto'))

  const isApex = host === CANONICAL.host
  const isWww = host === `www.${CANONICAL.host}`
  // Only meaningful when the proxy actually told us; '' means "no opinion".
  const wrongScheme = proto !== '' && `${proto}:` !== CANONICAL.protocol

  if (!isWww && !(isApex && wrongScheme)) {
    return null
  }

  const url = request.nextUrl.clone()

  // All three fields come from SITE_URL, never from the request, so one
  // rewrite settles host AND scheme: `http://www.bigglowday.com/catalog`
  // reaches `https://bigglowday.com/catalog` with no `http://bigglowday.com`
  // in between.
  url.protocol = CANONICAL.protocol
  url.host = CANONICAL.host
  url.port = CANONICAL.port

  // ABSOLUTE on purpose. Next's proxy runtime rejects a relative `Location`
  // outright, and relativises a target whose origin matches its own view of
  // the request — which is correct here, because this rule only ever fires
  // when the origin genuinely differs.
  return url.toString()
}
