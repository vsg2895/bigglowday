/**
 * The casino platform's Special Offers, read by the perfume storefront.
 *
 * ── Why this file exists beside api.ts ──────────────────────────────────────
 *
 * Big Glow Day talks to TWO backends. `api.ts` reads the shop itself
 * (`/api/perfume/public`, keyed by `X-Perfume-Key`); this reads the casino
 * platform's public API (`/api/v1/public/sites/<slug>`, keyed by `X-Site-Key`),
 * which is the same surface the 31 casino sites read. They are different
 * credentials against different tables and the two must not be merged: a change
 * to one must not be able to break the other.
 *
 * ── It FAILS SOFT, and api.ts does not ──────────────────────────────────────
 *
 * `api.ts` throws at import time when its key is missing, because a perfume
 * store with no products is not a store. The offers are a bolt-on: a missing
 * key, an unregistered site or an API that is down must leave the shop working
 * exactly as before, so nothing here throws at import and a failed read
 * degrades to "no offers" (the listing) or a 404 (one offer). The trade-off is
 * that a misconfiguration looks like an empty page rather than an error —
 * `offersConfigured` is exported so a caller can tell the two apart.
 *
 * ── The environment it needs ────────────────────────────────────────────────
 *
 * `.env*` is git-ignored in this repo, so the list lives here rather than only
 * in .env.example:
 *
 *   API_URL           the platform's public API root, e.g.
 *                     https://api.idevaffiliation.com/api/v1/public
 *   API_SITE_SLUG     this domain's `sites.slug`, AS THE ADMIN GENERATED IT
 *   API_SITE_KEY      the 64-char key shown once when the domain was registered
 *   API_IMAGE         the origin uploaded artwork is served from
 *   REVALIDATE_SECRET the platform's shared secret — read by
 *                     app/api/revalidate/route.ts, not by this file
 *
 * None of them may take a NEXT_PUBLIC_ prefix: that inlines a value into the
 * browser bundle, and publishing a site key is a security incident.
 */
import type { SpecialOffer, SpecialOfferListingCopy } from '@shared/types/specialOffer'

const API = process.env.API_URL
const KEY = process.env.API_SITE_KEY
/**
 * This domain's slug IN THE `sites` TABLE, which is not necessarily the folder
 * name: the admin derives a slug from the name it was registered under, so
 * "Big Glow Day" registers as `big-glow-day`. Its own variable rather than
 * `NEXT_PUBLIC_SITE_SLUG` — that one names the shop and is public, this one is
 * half of a server-side credential pair and has to match whatever the admin
 * actually created.
 */
const SLUG = process.env.API_SITE_SLUG
/** Where uploaded artwork is served from — the API's own storage disk. */
const IMAGE = (process.env.API_IMAGE ?? '').replace(/\/+$/, '')

/** False when this storefront has not been given casino-API credentials. */
export const offersConfigured = Boolean(API && KEY && SLUG)

async function offerFetch<T>(path: string, tags: string[]): Promise<T | null> {
  if (!offersConfigured) return null

  try {
    const res = await fetch(`${API}/sites/${SLUG}${path}`, {
      headers: { 'X-Site-Key': KEY as string, Accept: 'application/json' },
      // `special-offers` is the tag the platform's RevalidateNextJsSites job
      // sends, so an edit in the admin refreshes these pages here exactly as it
      // does on a casino site — see app/api/revalidate/route.ts.
      next: { revalidate: 3600, tags: ['offers', ...tags] },
    })

    if (!res.ok) return null

    const body = (await res.json()) as { data: T }

    return body.data
  } catch {
    return null
  }
}

/**
 * Every offer this domain may show, in the admin's own order.
 *
 * An empty array covers both "there are none" and "the read failed"; the page
 * renders its empty state either way rather than a 500 on a perfume store.
 */
/**
 * The admin's wording for this listing page, or `{}`.
 *
 * `offerFetch` already fails soft — it returns null rather than throwing — so
 * an unreachable casino API is indistinguishable from "nobody has changed
 * anything", and both leave the page on the wording it ships.
 */
export async function getOfferListingCopy(): Promise<SpecialOfferListingCopy> {
  return (await offerFetch<SpecialOfferListingCopy>('/special-offers/page-copy', ['special-offers'])) ?? {}
}

export async function getSpecialOffers(): Promise<SpecialOffer[]> {
  return (await offerFetch<SpecialOffer[]>('/special-offers', ['special-offers'])) ?? []
}

/** One offer by slug, or null for the page to `notFound()`. */
export async function getSpecialOffer(slug: string): Promise<SpecialOffer | null> {
  return offerFetch<SpecialOffer>(`/special-offers/${encodeURIComponent(slug)}`, ['special-offers', `special-offer:${slug}`])
}

/**
 * A stored artwork path resolved to a URL next/image can fetch.
 *
 * The casino sites relay these through a `/media/*` route of their own so the
 * shared storage host never appears in their HTML. This one does not have that
 * route, and adding it would put a second image pipeline in a shop that
 * already has one — so the storage origin is named directly. Absolute URLs
 * (artwork pasted in from elsewhere) pass straight through.
 */
export function offerImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  if (IMAGE === '') return null

  return `${IMAGE}/storage/${path.replace(/^\/+/, '')}`
}

/**
 * Where the Claim button goes: the offer's own link, else its casino's.
 *
 * Never a bare `#`. An offer with neither link renders no button at all —
 * see the pages — because a dead call to action on a page carrying a
 * commission disclosure is worse than no call to action.
 */
export function claimUrl(offer: SpecialOffer): string | null {
  const own = offer.affiliate_url?.trim()
  if (own) return own

  const casino = offer.casino?.affiliate_url?.trim()

  return casino ? casino : null
}

/** The offer's prose as plain text, for a meta description. */
export function plainText(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
