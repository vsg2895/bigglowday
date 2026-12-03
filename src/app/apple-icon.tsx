import { ImageResponse } from 'next/og'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Apple touch icon — the SAME artwork as the favicon, at 180x180.
 *
 * All three variants have to be one piece of artwork, because a browser picks
 * between them on its own: Safari prefers this 180x180 over `icon.svg` and
 * `favicon.ico` when choosing a TAB icon, so a different drawing here is what
 * most visitors would end up seeing.
 *
 * The SVG is read from disk and embedded, so it can never drift from the other
 * two: edit `src/app/icon.svg` and this follows. Evaluated at build time (the
 * route prerenders), so no request ever reads the file.
 *
 * NOTE the path — this site keeps its mark in `src/app/`, where Next's file
 * convention serves it, not in `public/` the way the casino sites do.
 *
 * The flat background is the icon's own rounded-rect fill. iOS masks this image
 * into a rounded square and composites anything transparent onto black, so
 * painting the plate colour edge to edge keeps the corners right.
 */
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon(): Response {
  const svg = readFileSync(join(process.cwd(), 'src', 'app', 'icon.svg'), 'utf8')

  // First <rect fill="…"> in the mark is its background plate.
  const background = /<rect[^>]*\bfill="(#[0-9a-fA-F]{3,8})"/.exec(svg)?.[1] ?? '#0F0F14'
  const source = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background,
        }}
      >
        <img src={source} width={size.width} height={size.height} alt="" />
      </div>
    ),
    size,
  )
}
