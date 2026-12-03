import type { Metadata, Viewport } from 'next'
import { Inter, Instrument_Serif } from 'next/font/google'
import { getNav, getSettings } from '@/lib/api'
import { SITE_NAME, SITE_URL } from '@/lib/config'
import { SHARE_IMAGES } from '@/lib/seo'
import TopBar from '@/components/TopBar'
import SiteHeader from '@/components/SiteHeader'
import CatalogNav from '@/components/CatalogNav'
import SiteFooter from '@/components/SiteFooter'
import './globals.css'

// The design's two faces: Instrument Serif (display, regular + italic) and Inter (text).
const inter = Inter({ variable: '--font-inter', subsets: ['latin'], weight: ['400', '500', '600'] })
const instrument = Instrument_Serif({ variable: '--font-instrument', subsets: ['latin'], weight: '400', style: ['normal', 'italic'] })

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  const name = settings.site_name || SITE_NAME
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: settings.meta_title ?? name, template: `%s | ${name}` },
    description: settings.meta_description ?? undefined,
    // Inherited by every page that does not write its own `openGraph`.
    // `images` is stated rather than left to the file convention so that the
    // shape of this object matches what a page has to restate when it DOES
    // override — metadata merges shallowly, and a half-copied openGraph is
    // how a site ends up with cards on some routes and not others.
    openGraph: { siteName: name, type: 'website', url: SITE_URL, images: SHARE_IMAGES },
    // Large card, now that there is an image to put in it. Without one X and
    // the chat apps fall back to a bare line of text whatever this says.
    twitter: { card: 'summary_large_image', title: settings.meta_title ?? name, description: settings.meta_description ?? undefined, images: SHARE_IMAGES },
    /*
     * Search Console ownership, as a <meta> tag on every page.
     *
     * The alternative Google offers is an HTML file dropped in `public/`, which
     * works (it is served verbatim at the root) and is the faster thing to do
     * once. This is the one that KEEPS working: the token lives in the
     * environment beside every other deploy value, so it cannot be lost to a
     * `public/` that someone cleans out, a fresh clone, or a rebuild from an
     * image that never had the file.
     *
     * Absent env = the field is undefined = no tag, which is the state of
     * every environment that is not the live domain. Verifying localhost is
     * meaningless, so there is nothing to configure in development.
     */
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  }
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0F0F14' }

export default async function RootLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const [settings, nav] = await Promise.all([getSettings(), getNav()])

  const links = [
    ...nav.categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
    ...nav.header.map((i) => ({ label: i.label, href: i.url })),
  ]

  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable}`} style={{ ['--accent' as string]: settings.accent_color }}>
      <body className="bg-bg text-ink antialiased">
        <TopBar settings={settings} />
        <SiteHeader settings={settings} />
        <CatalogNav links={links} />
        {children}
        <SiteFooter settings={settings} nav={nav} />
      </body>
    </html>
  )
}
