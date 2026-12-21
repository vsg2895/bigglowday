import type { BreadcrumbList, ItemList, Organization, Product, WebSite, WithContext } from 'schema-dts'
import type { PerfumeProduct, PerfumeProductCard } from '@shared/types/perfume'
import { SITE_NAME, SITE_URL } from './config'

export interface Crumb {
  label: string
  href?: string
}

/**
 * The share card, restated for every page that sets its own `openGraph`.
 *
 * Next links `app/opengraph-image.tsx` automatically, but page metadata merges
 * SHALLOWLY: a page writing `openGraph: { images: [...] }` replaces the whole
 * object and loses the file-convention card. Such a page spreads this in, so
 * no route can quietly ship with no picture.
 */
export const SHARE_IMAGE_ALT = `${SITE_NAME} — original perfume, shipped across the US`

export const SHARE_IMAGES = [{ url: '/opengraph-image', width: 1200, height: 630, alt: SHARE_IMAGE_ALT }]

export function breadcrumbJsonLd(crumbs: Crumb[]): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${SITE_URL}${c.href}` } : {}),
    })),
  }
}

/**
 * Product schema. `offers` is emitted ONLY when at least one full-size
 * variant has a price — an offer with no price is invalid structured data,
 * and the design's [PRICE] is a fact the store may not have yet.
 */
export function productJsonLd(product: PerfumeProduct): WithContext<Product> {
  const priced = product.variants.filter((v) => !v.is_sample && v.price !== null)
  const prices = priced.map((v) => v.price as number)
  const images = product.images.map((i) => i.url).filter((u): u is string => !!u)

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.brand?.name ?? ''} ${product.name}`.trim(),
    url: `${SITE_URL}/product/${product.slug}`,
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand.name } } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(images.length ? { image: images } : {}),
    ...(product.description ? { description: product.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() } : {}),
    ...(prices.length
      ? {
          offers: {
            '@type': 'AggregateOffer',
            // The page the offer is bought on. Google treats an offer with no
            // url as incomplete and drops the price from the rich result.
            url: `${SITE_URL}/product/${product.slug}`,
            priceCurrency: 'USD',
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            availability: priced.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: SITE_NAME },
          },
        }
      : {}),
  }
}

/**
 * Who publishes this site, for the home page only.
 *
 * This is what a search engine reads to decide the NAME it prints above the
 * URL on a brand query — the line that said "Casino Admin" for as long as the
 * domain served the admin build, because an engine will take the `<title>` of
 * whatever it last crawled when nothing more authoritative exists. A page that
 * states its publisher, its logo and its own name leaves far less to guess at.
 *
 * `logo` points at the apple-touch icon rather than the SVG: Google's
 * structured-data logo must be a raster it can crop, and that route renders
 * one at 180x180 from the same artwork.
 */
export function organizationJsonLd(): WithContext<Organization> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/apple-icon`,
    image: `${SITE_URL}/opengraph-image`,
  }
}

/** The site itself, bound to its publisher by @id so the two are one entity. */
export function websiteJsonLd(description?: string | null): WithContext<WebSite> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    ...(description ? { description } : {}),
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

/**
 * A listing's products, in the order the page prints them.
 *
 * Positions, names and URLs only — deliberately NOT a nested Product per item.
 * The full Product (with its offers) is on the product page, and repeating a
 * partial copy of it on every grid is how a catalog ends up telling Google two
 * different prices for one bottle.
 */
export function itemListJsonLd(products: PerfumeProductCard[], name: string): WithContext<ItemList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: [p.brand, p.name].filter(Boolean).join(' '),
      url: `${SITE_URL}/product/${p.slug}`,
    })),
  }
}

export function JsonLd({ data }: { data: object }): React.JSX.Element {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}

/**
 * An ItemList of plain links, for a listing whose rows are not products.
 *
 * Names and URLs only, for the same reason {@see itemListJsonLd} carries no
 * nested Product: the detail page is where an item describes itself, and a
 * partial copy on the grid is how two pages end up stating different facts
 * about one thing.
 */
export function linkListJsonLd(items: Array<{ name: string; url: string }>, name: string): WithContext<ItemList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: item.url,
    })),
  }
}
