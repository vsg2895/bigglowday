import type { Metadata } from 'next'
import { getOfferListingCopy, getSpecialOffers } from '@/lib/offers'
import Breadcrumbs from '@/components/Breadcrumbs'
import OfferCard from '@/components/OfferCard'
import { JsonLd, linkListJsonLd, SHARE_IMAGES } from '@/lib/seo'
import { SITE_NAME, SITE_URL } from '@/lib/config'

const TITLE = 'Special offers'
const DESCRIPTION = 'Partner promotions and bonus offers currently running alongside the Big Glow Day shop.'

export async function generateMetadata(): Promise<Metadata> {
  /*
   * The same cached read the body makes, so this costs no extra round trip.
   * With nothing to list, the page is a heading over an empty state, and a page
   * like that asking to be indexed is what Google files as a soft 404 — so it
   * asks not to be. `follow` stays on: the links in the header and footer are
   * still worth crawling.
   */
  const empty = (await getSpecialOffers()).length === 0

  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: '/special-offers' },
    ...(empty ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: 'website', url: '/special-offers', siteName: SITE_NAME, title: TITLE, description: DESCRIPTION, images: SHARE_IMAGES },
  }
}

export default async function SpecialOffersPage(): Promise<React.JSX.Element> {
  /*
   * The admin's wording for this page, or `{}` when nobody has changed
   * anything — which is also what an unreachable API returns, so every `??`
   * below falls back to the wording this page ships.
   *
   * `generateMetadata` above stays on TITLE/DESCRIPTION deliberately: it also
   * decides the soft-404 robots tag from the same cached read, and the title
   * of a listing is not something a copy field should be quietly rewriting.
   */
  const [offers, copy] = await Promise.all([getSpecialOffers(), getOfferListingCopy()])

  return (
    <main className="px-[clamp(20px,4vw,56px)] pb-[88px] pt-8">
      {offers.length > 0 && (
        <JsonLd data={linkListJsonLd(offers.map((o) => ({ name: o.title, url: `${SITE_URL}/special-offers/${o.slug}` })), TITLE)} />
      )}

      <div className="mx-auto flex max-w-[1320px] flex-col gap-8">
        <div className="flex flex-col gap-4">
          <Breadcrumbs crumbs={[{ label: 'Home', href: '/' }, { label: TITLE }]} />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="m-0 font-display text-[clamp(40px,5vw,64px)] font-normal leading-none">{copy.listing_title ?? TITLE}</h1>
            {offers.length > 0 && (
              <span className="text-muted">
                {offers.length} {offers.length === 1 ? 'offer' : 'offers'}
              </span>
            )}
          </div>
          <p className="m-0 max-w-[720px] text-[17px] text-muted">{copy.listing_intro ?? DESCRIPTION}</p>
        </div>

        {offers.length === 0 ? (
          <p className="m-0 text-muted">{copy.listing_empty ?? 'There are no offers running at the moment. Please check back soon.'}</p>
        ) : (
          <>
            <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {offers.map((offer) => (
                <li key={offer.id} className="contents">
                  <OfferCard offer={offer} />
                </li>
              ))}
            </ul>

            {/*
              The disclosure. These are gambling promotions on a perfume
              domain, carried for a commission — stating both is not optional,
              and it closes the page rather than hiding in a footer.
            */}
            <p className="m-0 max-w-[720px] text-[13px] text-muted">
              18+ only. Gambling promotions, carried here for a commission. Terms and conditions apply to every offer;
              read them on the operator&rsquo;s own site before taking one. Please play responsibly.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
