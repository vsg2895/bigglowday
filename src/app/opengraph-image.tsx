import { ImageResponse } from 'next/og'
import { SHARE_IMAGE_ALT } from '@/lib/seo'
import { SITE_NAME } from '@/lib/config'

/**
 * The Open Graph / Twitter card, drawn rather than committed as a binary.
 *
 * Until this existed the site had `twitter:card` and `og:title` but NO image,
 * so every share of it — a message, a Slack paste, a Pinterest save — rendered
 * as a bare line of text. That is also what `summary` vs `summary_large_image`
 * turns on: the layout can only ask for the large card once there is a picture
 * to put in it.
 *
 * Generating it here means it can never drift from the site name, and needs no
 * asset in the repo. Next links this file automatically for routes that do not
 * replace `openGraph` themselves; metadata merges SHALLOWLY, so a page setting
 * its own `openGraph` drops this card and has to restate it — which is what
 * `SHARE_IMAGES` in lib/seo is for.
 *
 * Satori, not a browser: every element with more than one child needs an
 * explicit `display`, and there is no `box-shadow` on a rotated box.
 */
export const alt = SHARE_IMAGE_ALT
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage(): Response {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          background: '#0F0F14',
          color: '#F3F1F6',
          fontFamily: 'serif',
          padding: 72,
        }}
      >
        {/* The bottle from the site's own mark, at the one size a share card
            gets read. Three stacked boxes — cap, neck, body — the same shapes
            icon.svg draws, so the card and the tab icon are one drawing. */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginRight: 64 }}>
          <div style={{ display: 'flex', width: 74, height: 64, borderRadius: 10, background: '#F3F1F6' }} />
          <div style={{ display: 'flex', width: 42, height: 32, background: '#6B6878' }} />
          <div style={{ display: 'flex', width: 190, height: 182, borderRadius: 38, background: '#D6F25C' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontSize: 22,
              letterSpacing: 6,
              textTransform: 'uppercase',
              color: '#D6F25C',
              fontFamily: 'sans-serif',
              fontWeight: 600,
            }}
          >
            Original perfume · shipped across the US
          </div>
          <div style={{ display: 'flex', fontSize: 108, lineHeight: 1.05, marginTop: 24, letterSpacing: '-0.01em' }}>
            {SITE_NAME}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 30,
              marginTop: 28,
              color: '#A7A3B5',
              fontFamily: 'sans-serif',
              maxWidth: 680,
            }}
          >
            Designer and niche fragrances — with samples to try before the full bottle.
          </div>
        </div>
      </div>
    ),
    size,
  )
}
