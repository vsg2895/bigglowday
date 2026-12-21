import Image from 'next/image'
import Link from 'next/link'
import type { SpecialOffer } from '@shared/types/specialOffer'
import { claimUrl, offerImageUrl } from '@/lib/offers'

/**
 * One Special Offer in the grid, drawn in the shop's own card language — the
 * same bordered `surface` box, `surface-2` image well, uppercase eyebrow and
 * Instrument Serif title as ProductCard, so the offers page reads as part of
 * Big Glow Day rather than a casino page pasted into it.
 *
 * `image_path` before `banner_image`: the first is the square-ish artwork and
 * this well is 240px tall, where a 600-wide banner letterboxes to a sliver.
 */
export default function OfferCard({ offer }: { offer: SpecialOffer }): React.JSX.Element {
  const href = `/special-offers/${offer.slug}`
  const image = offerImageUrl(offer.image_path) ?? offerImageUrl(offer.banner_image)
  const claim = claimUrl(offer)

  return (
    <article className="flex flex-col overflow-hidden rounded border border-line bg-surface">
      <Link href={href} aria-label={offer.title} className="relative flex h-[240px] items-center justify-center bg-surface-2">
        {image ? (
          <Image src={image} alt={offer.title} fill sizes="(max-width: 640px) 100vw, 320px" className="object-contain p-4" />
        ) : (
          <span className="px-6 text-center font-display text-[22px] leading-tight text-muted">{offer.casino?.name ?? offer.title}</span>
        )}
        {offer.bonus_category_name && (
          <span className="absolute left-3.5 top-3.5 text-[12px] uppercase tracking-[0.1em] text-muted">{offer.bonus_category_name}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 px-[18px] pb-5 pt-[18px]">
        {offer.casino?.name && <div className="text-[12px] uppercase tracking-[0.12em] text-muted">{offer.casino.name}</div>}
        <Link href={href} className="font-display text-[26px] leading-[1.1]">
          {offer.title}
        </Link>
        {offer.bonuses && <div className="text-[15px] font-semibold text-accent">{offer.bonuses}</div>}

        <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
          {claim && (
            <a
              href={claim}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-bg hover:text-bg"
            >
              Claim offer
            </a>
          )}
          <Link href={href} className="inline-flex min-h-11 items-center text-[14px] text-muted underline underline-offset-4">
            Full terms
          </Link>
        </div>
      </div>
    </article>
  )
}
