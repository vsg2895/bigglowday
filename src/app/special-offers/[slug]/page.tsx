import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Offer, WithContext } from 'schema-dts'
import type { SpecialOffer } from '@shared/types/specialOffer'
import { claimUrl, getSpecialOffer, getSpecialOffers, offerImageUrl, plainText } from '@/lib/offers'
import Breadcrumbs from '@/components/Breadcrumbs'
import { JsonLd, SHARE_IMAGES } from '@/lib/seo'
import { SITE_NAME, SITE_URL } from '@/lib/config'

type Props = { params: Promise<{ slug: string }> }

/** `sizes` for the hero artwork: half the 1200px measure from `lg`, full width below. */
const BANNER_SIZES = '(min-width: 1024px) 560px, calc(100vw - 2rem)'

/**
 * Nothing is built ahead: every slug renders on its first request and is then
 * served from the ISR cache, refreshed by the `special-offers` tag the
 * platform sends to /api/revalidate. An empty list also keeps the build
 * independent of the casino API — a shop must not fail to build because a
 * second backend is unreachable.
 *
 * Safe here, unlike on the casino sites: this route is fully static and a
 * static render may not read cookies, which is what took their version of this
 * page down with a 500 on every slug. Big Glow Day's root layout reads none —
 * it fetches settings and nav and nothing else. **Keep it that way**: a
 * cookies(), headers() or searchParams read in this route or that layout
 * brings the same failure here.
 */
export function generateStaticParams(): Array<{ slug: string }> {
  return []
}

/** Trimmed at a word boundary to the ~155 characters Google renders. */
function metaLength(text: string): string {
  return text.length <= 155 ? text : `${text.slice(0, 155).replace(/\s+\S*$/, '')}…`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const offer = await getSpecialOffer(slug)

  if (!offer) return { title: 'Offer not found', robots: { index: false, follow: false } }

  const title = offer.meta_title?.trim() || offer.title
  const prose = plainText(offer.description)
  const written = offer.meta_description?.trim() ?? ''
  const description = written !== '' ? metaLength(written) : prose !== '' ? metaLength(prose) : (offer.bonuses ?? '')

  /*
   * Two different reasons not to index, and they are not the same answer.
   * A SWITCHED-OFF offer is unreachable by navigation and gets the stricter
   * `follow: false`; one that is merely not indexable on this domain (the
   * site's own Noindex, no per-site text) keeps `follow` so its links still
   * carry. The API resolves both — this page never decides for itself, and the
   * sitemap reads the same flag so the two cannot disagree.
   */
  const robots = !offer.active
    ? { index: false, follow: false }
    : offer.is_indexable
      ? undefined
      : { index: false, follow: true }

  return {
    title,
    ...(description ? { description } : {}),
    alternates: { canonical: `/special-offers/${offer.slug}` },
    ...(robots ? { robots } : {}),
    openGraph: { type: 'article', url: `/special-offers/${offer.slug}`, siteName: SITE_NAME, title, ...(description ? { description } : {}), images: SHARE_IMAGES },
  }
}

/** One stated term, as a row of the terms card. Null when nobody stated it. */
function TermRow({ label, value }: { label: string; value: string | null }): React.JSX.Element | null {
  if (!value || value.trim() === '') return null

  return (
    <div className="flex justify-between gap-4 border-t border-line py-3.5 text-[15px] first:border-t-0">
      <span className="text-muted">{label}</span>
      <b className="text-right font-semibold text-ink">{value}</b>
    </div>
  )
}

function expiryLabel(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)

  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default async function SpecialOfferPage({ params }: Props): Promise<React.JSX.Element> {
  const { slug } = await params
  const offer: SpecialOffer | null = await getSpecialOffer(slug)

  if (!offer) notFound()

  const banner = offerImageUrl(offer.banner_image) ?? offerImageUrl(offer.image_path)
  const expired = offer.terms?.expired === true
  const claim = expired ? null : claimUrl(offer)
  const terms = offer.terms
  const pageUrl = `${SITE_URL}/special-offers/${offer.slug}`

  /**
   * The one line the offer bar carries: the bonus headline where there is one,
   * else the offer's own title. Never both — the bar is a single line on a
   * desktop, and a bar that wraps to three stops being a bar.
   */
  const barLine = offer.bonuses?.trim() || offer.title

  /**
   * A claim button says WHAT IT GIVES, and no more: "Claim 100 Free Spins".
   *
   * It can only come from `bonuses`, which is a sentence an editor wrote and
   * not a field with a shape. So: the first clause of it, and only while it is
   * short enough to stay on one line inside a button. Anything longer falls
   * back to the operator's name, which is always true and always short.
   */
  /**
   * The strings an admin may have rewritten for this site, or for THIS casino
   * on this site.
   *
   * `page_copy` carries only the keys somebody actually overrode, already
   * resolved: the casino's wording over the site's, every token substituted,
   * and the third step already picked by whether this offer has a bonus code.
   * Every `??` below therefore falls back to the sentence this page has always
   * shipped — which is why an unreachable API, an API deployed before this
   * field existed, and "nobody has changed anything" all render identically.
   *
   * It is declared HERE, above the first `??` that reads it, because several
   * of them — the claim label, the line under the button — are computed long
   * before the claim block further down.
   */
  const copy = offer.page_copy

  const bonusHeadline = (offer.bonuses ?? '')
    .split(/[.·|]/)[0]
    // Everything from here on is a CONDITION, not the prize — "for
    // Registration", "on your first deposit" — and it is what pushes the
    // button onto two lines.
    .split(/\s+(?:for|on|upon|after|when|with)\s+/i)[0]
    .trim()
  const claimLabel = bonusHeadline !== '' && bonusHeadline.length <= 28
    ? `Claim ${bonusHeadline}`
    : offer.casino
      ? `Claim at ${offer.casino.name}`
      : 'Claim this offer'

  /**
   * The line under the button. ONLY FACTS WE HOLD — `min_deposit` null means
   * NOT STATED, which is not the same as none, so the deposit clause appears
   * only when there is a figure to print.
   */
  const microcopy = [
    terms?.min_deposit?.trim() ? (copy?.microcopy_deposit ?? `Min deposit ${terms.min_deposit.trim()}`) : null,
    copy?.microcopy_tail ?? 'T&Cs apply · 18+',
  ].filter((part): part is string => part !== null).join(' · ')

  const bonusCode = terms?.bonus_code?.trim() ?? ''

  /**
   * "Claim it in 3 steps", written from what the page actually knows — the
   * operator's name, and whether a bonus code exists. The other two steps are
   * true of every offer here: the account is made through our link, and the
   * casino verifies the address before it credits anything.
   */
  const defaultSteps: Array<{ title: string; body: string }> = [
    {
      title: `Open ${offer.casino?.name ?? 'the casino'}`,
      body: 'Use the button above, so the offer is tied to the account you create.',
    },
    {
      title: 'Register and verify your email',
      body: 'The casino confirms the address before it credits anything.',
    },
    bonusCode !== ''
      ? {
          title: `Enter the code ${bonusCode}`,
          body: 'Add it where the casino asks for a bonus code, before you finish the claim.',
        }
      : {
          title: 'Claim it in your account',
          body: 'The bonus appears once the casino has approved the claim.',
        },
  ]

  const claimHeading = copy?.claim_heading ?? 'Claim it in 3 steps'
  const steps = [
    { title: copy?.step_one_title ?? defaultSteps[0].title, body: copy?.step_one_body ?? defaultSteps[0].body },
    { title: copy?.step_two_title ?? defaultSteps[1].title, body: copy?.step_two_body ?? defaultSteps[1].body },
    { title: copy?.step_three_title ?? defaultSteps[2].title, body: copy?.step_three_body ?? defaultSteps[2].body },
  ]

  /**
   * Whether the Key terms card has anything to put in it. A heading over an
   * empty card is worse than no section: it reads as terms being withheld.
   */
  const hasTerms = Boolean(
    terms && (terms.wagering_requirement || terms.min_deposit || terms.max_cashout || terms.bonus_code || terms.terms_url || terms.expires_at),
  )

  /*
   * "More offers" — others of the same bonus type, from the SAME cached
   * listing call the index page makes, so this section costs no extra round
   * trip. Falls back to any other offer when this one is filed under no type,
   * and to nothing at all when the read fails.
   */
  const siblings = (await getSpecialOffers()).filter((other) => other.id !== offer.id)
  const sameType = offer.bonus_category_slug
    ? siblings.filter((other) => other.bonus_category_slug === offer.bonus_category_slug)
    : []
  const moreOffers = (sameType.length > 0 ? sameType : siblings).slice(0, 3)

  /*
   * `Offer`, and deliberately NOT `SpecialAnnouncement`: that type is scoped
   * to public-health and emergency notices, and applying it to a bonus is
   * schema misuse that risks a manual action rather than a rich result.
   *
   * ONLY FIELDS WE HOLD. No price, no currency, no availabilityEnds — this API
   * exposes none of them, and an Offer carrying an invented figure is worse
   * than no Offer at all. `bonuses` gets no property of its own either: it
   * reads like "100% up to €500", and every Offer property that takes a figure
   * expects a number, not a sentence.
   */
  const prose = plainText(offer.description)
  const offerSchema: WithContext<Offer> = {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: offer.title,
    url: pageUrl,
    ...(prose !== '' ? { description: prose } : offer.bonuses ? { description: offer.bonuses } : {}),
    ...(offer.casino?.name ? { offeredBy: { '@type': 'Organization', name: offer.casino.name } } : {}),
    ...(offer.bonus_category_name ? { category: offer.bonus_category_name } : {}),
  }

  return (
    <>
      <JsonLd data={offerSchema} />

      {/* ── THE OFFER BAR ──────────────────────────────────────────────────
          Full-bleed, so it is rendered OUTSIDE <main>, where the measure
          lives.

          `top-0`, with NO header offset — and that is a property of THIS site,
          not an oversight. The seven casino sites running this layout each
          pin their bar below their own sticky header (`top-[69px]` and
          friends, a number that has to move when that header's height does).
          Big Glow Day's TopBar, SiteHeader and CatalogNav are all static, so
          there is nothing above this to slide under. **If any of them is ever
          made sticky, this needs that header's measured height.**

          It exists because the hero button scrolls away and this one does not:
          on a long offer page the claim is never more than a glance away. It
          renders only when there is something to claim. */}
      {claim && (
        <div className="sticky top-0 z-30 bg-accent px-[clamp(20px,4vw,56px)] text-bg">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 py-2.5">
            {/* Two lines on a phone, one from `sm`: the headline is an
                editor's sentence and can be any length. */}
            <p className="m-0 line-clamp-2 text-[14px] font-semibold leading-snug sm:truncate">{barLine}</p>
            <a
              href={claim}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-bg px-5 text-[14px] font-semibold text-ink hover:text-ink"
            >
              {copy?.sticky_cta ?? 'Claim now'}
            </a>
          </div>
        </div>
      )}

      <main className="px-[clamp(20px,4vw,56px)] pb-[88px] pt-8">
        <div className="mx-auto flex max-w-[1200px] flex-col">
          <Breadcrumbs
            crumbs={[{ label: copy?.breadcrumb_home ?? 'Home', href: '/' }, { label: copy?.breadcrumb_offers ?? 'Special offers', href: '/special-offers' }, { label: offer.title }]}
          />

          {/* ── HERO ─────────────────────────────────────────────────────
              TITLE, then the claim, then the artwork. One column on a phone
              in exactly that order; from `lg` the artwork moves into a second
              column beside it. `object-contain`, because operator artwork
              ranges from square to wide banner.

              The two-column rule is applied ONLY when there is artwork. An
              offer with none would otherwise keep the empty second column and
              set its headline across 52% of the page with dead space beside
              it — and roughly half the offers in this network carry no
              banner. */}
          <section className={`mt-6 grid items-center gap-8 lg:gap-12 ${banner ? 'lg:grid-cols-[1.05fr_0.95fr]' : ''}`}>
            <div className="min-w-0">
              {offer.bonus_category_name && (
                <p className="m-0 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-[7px] text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">
                  <span aria-hidden className="h-[7px] w-[7px] rounded-full bg-accent" />
                  {offer.bonus_category_name}
                </p>
              )}

              <h1 className="mt-4 font-display text-[clamp(34px,4.5vw,56px)] font-normal leading-[1.05]">{offer.title}</h1>

              {offer.bonuses && <p className="mt-3.5 text-[20px] font-semibold leading-snug text-accent">{offer.bonuses}</p>}

              {/* An EXPIRED offer keeps its page — old links still resolve and
                  the terms stay readable — but is never presented as
                  claimable. */}
              {expired ? (
                <p className="mt-6 rounded border border-line bg-surface px-5 py-4 text-[15px] text-muted">
                  {copy?.expired_note ?? (
                    <>
                      This offer ended
                      {terms?.expires_at ? (
                        <>
                          {' '}
                          on <time dateTime={terms.expires_at}>{expiryLabel(terms.expires_at)}</time>
                        </>
                      ) : null}
                      . It is no longer available to claim.
                    </>
                  )}{' '}
                  <Link href="/special-offers" className="underline underline-offset-4">
                    {copy?.expired_link ?? 'See current offers'}
                  </Link>
                </p>
              ) : claim ? (
                <>
                  <a
                    href={claim}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                    className="mt-6 inline-flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-full bg-accent px-8 text-[17px] font-semibold text-bg hover:text-bg sm:w-auto"
                  >
                    {copy?.claim_cta ?? claimLabel}
                    <span aria-hidden>→</span>
                  </a>
                  <p className="mt-2.5 text-[13px] text-muted">{microcopy}</p>
                </>
              ) : (
                <p className="mt-6 rounded border border-line bg-surface px-5 py-4 text-[15px] text-muted">
                  {copy?.no_link_note ?? 'This offer has no link at the moment.'}
                </p>
              )}

              {/* The operator is NAMED, never linked: this shop has no casino
                  pages, so a link would be a 404 dressed as a review. */}
              <div className="mt-5 text-[14px] text-muted">
                {offer.rating > 0 && <>{offer.rating.toFixed(1)} ★</>}
                {offer.rating > 0 && offer.casino?.name && ' · '}
                {offer.casino?.name && <>{copy?.hero_offer_by ?? 'Offer by'} <b className="font-semibold text-ink">{offer.casino.name}</b></>}
              </div>
            </div>

            {banner && (
              <div className="relative aspect-[16/7] overflow-hidden rounded border border-line bg-surface-2">
                {/* `preload` + `fetchPriority`, not `priority`: in Next 16
                    `priority` emits the preload at the browser's default Low
                    priority, and this image is the mobile LCP. */}
                <Image src={banner} alt={offer.title} fill className="object-contain object-center" sizes={BANNER_SIZES} preload fetchPriority="high" />
              </div>
            )}
          </section>

          {/* ── CLAIM IT IN 3 STEPS ──────────────────────────────────────── */}
          {claim && (
            <section className="mt-14" aria-labelledby="how-to-claim">
              <h2 id="how-to-claim" className="m-0 font-display text-[clamp(28px,3vw,34px)] font-normal leading-tight">{claimHeading}</h2>
              <ol className="m-0 mt-5 grid list-none gap-3.5 p-0 sm:grid-cols-3">
                {steps.map((step, i) => (
                  <li key={step.title} className="rounded border border-line bg-surface p-5">
                    <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[15px] font-semibold text-bg">
                      {i + 1}
                    </span>
                    <h3 className="mt-3.5 text-[17px] font-semibold text-ink">{step.title}</h3>
                    <p className="m-0 mt-1.5 text-[15px] leading-[1.6] text-muted">{step.body}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* ── KEY TERMS ────────────────────────────────────────────────── */}
          {hasTerms && terms && (
            <section className="mt-12" aria-labelledby="key-terms">
              <h2 id="key-terms" className="m-0 font-display text-[clamp(28px,3vw,34px)] font-normal leading-tight">{copy?.terms_heading ?? 'Key terms'}</h2>
              <div className="mt-4 rounded border border-line bg-surface px-5 py-1.5">
                <TermRow label="Wagering" value={terms.wagering_requirement} />
                <TermRow label="Min. deposit" value={terms.min_deposit} />
                <TermRow label="Max. cashout" value={terms.max_cashout} />
                <TermRow label="Bonus code" value={terms.bonus_code} />
                <TermRow label="Ends" value={expiryLabel(terms.expires_at)} />
                {offer.casino?.name && <TermRow label={copy?.terms_offer_by ?? 'Offer by'} value={offer.casino.name} />}
                {terms.terms_url && (
                  <div className="border-t border-line py-3.5">
                    <a
                      href={terms.terms_url}
                      target="_blank"
                      rel="nofollow noopener"
                      className="-my-3 inline-block py-3 text-[14px] text-muted underline underline-offset-4"
                    >
                      Read the operator&rsquo;s full terms
                    </a>
                  </div>
                )}
              </div>
            </section>
          )}

          {offer.description && (
            <section className="mt-12" aria-labelledby="about-offer">
              <h2 id="about-offer" className="m-0 font-display text-[clamp(28px,3vw,34px)] font-normal leading-tight">{copy?.about_heading ?? 'About this offer'}</h2>
              <div className="prose-store mt-3.5 max-w-[68ch] text-[16px]" dangerouslySetInnerHTML={{ __html: offer.description }} />
            </section>
          )}

          {moreOffers.length > 0 && (
            <section className="mt-14" aria-labelledby="more-offers">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 id="more-offers" className="m-0 font-display text-[clamp(28px,3vw,34px)] font-normal leading-tight">
                  {copy?.more_heading ?? `More ${offer.bonus_category_name ?? 'offers'}`}
                </h2>
                <Link href="/special-offers" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-ink">
                  {copy?.more_show_all ?? 'Show all →'}
                </Link>
              </div>
              {/* Three fixed columns, not the `auto-fit` track roulettingo
                  uses: `auto-fit` collapses the empty tracks, so a type with
                  only ONE sibling left rendered that card across the whole
                  1200px measure. */}
              <ul className="m-0 mt-5 grid list-none items-start gap-3.5 p-0 sm:grid-cols-3">
                {moreOffers.map((other) => (
                  <li key={other.id} className="contents">
                    <Link href={`/special-offers/${other.slug}`} className="flex flex-col gap-1.5 rounded border border-line bg-surface p-5 hover:border-line-soft">
                      {other.casino?.name && (
                        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{other.casino.name}</span>
                      )}
                      <span className="font-display text-[22px] leading-tight">{other.title}</span>
                      {other.bonuses && <span className="text-[14px] text-muted">{other.bonuses}</span>}
                      <span className="mt-2 text-[14px] font-semibold text-accent">{copy?.more_card_cta ?? 'View offer →'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* The 18+ line CLOSES the page and names the commission — the
              disclosure an affiliate page owes its reader, and doubly so on a
              domain that otherwise sells perfume. */}
          {/* The closing 18+ line, which an admin may replace outright.
              ONE key for the whole sentence, not a bold lead plus a body: the two
              halves are markup that differs per site, and an override of one half
              would render against a half it was never written for. */}
          <p className="m-0 mt-12 border-t border-line pt-6 text-[13px] leading-relaxed text-muted">
            {copy?.footer_note ?? (
              <>
                <b className="font-semibold text-ink">18+ only.</b> Gambling can be addictive — set limits and stop when it
                stops being fun. {SITE_NAME} earns a commission if you sign up through these links; it does not change what
                you pay.
              </>
            )}
          </p>
        </div>
      </main>
    </>
  )
}
