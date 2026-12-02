import Link from 'next/link'
import type { PerfumeSettings } from '@shared/types/perfume'
import HeaderActions from './HeaderActions'
import SubscribeForm from './SubscribeForm'
import { SearchIcon } from './Icons'

/**
 * Wordmark, search (a plain GET to /catalog?q=), the action buttons and the
 * mailing-list sign-up. The row wraps, so on a narrow screen each pill takes
 * a line of its own rather than shrinking into uselessness.
 *
 * Four pills meant four lines, and a 270px header on a phone — with the top
 * bar and the category strip, 372px of furniture before a word of the shop,
 * on every page. So below `sm` the actions move up beside the wordmark
 * (`order`, not a second copy of the component) and the search takes the
 * line under them; below 58rem the sign-up is rendered by the FOOTER
 * instead. From 58rem up this is the design's single row again.
 */
export default function SiteHeader({ settings }: { settings: PerfumeSettings }): React.JSX.Element {
  return (
    <header className="px-[clamp(20px,4vw,56px)]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-4 py-[22px] sm:gap-x-8">
        <Link href="/" className="order-1 font-display text-[26px] leading-none tracking-[0.01em] sm:text-[34px]" aria-label={`${settings.site_name} — home`}>
          {settings.site_name}
        </Link>
        {/* Second on a phone (pushed right, beside the wordmark), third as drawn from `sm`. */}
        <div className="order-2 max-sm:ml-auto sm:order-3">
          <HeaderActions />
        </div>
        <form role="search" action="/catalog" method="get" className="order-3 box-border flex h-12 w-full items-center gap-2.5 rounded-full border border-line bg-surface px-[18px] sm:order-2 sm:w-auto sm:flex-[1_1_280px]">
          <SearchIcon />
          <input
            type="search"
            name="q"
            aria-label="Search fragrances, brands, notes"
            placeholder="Search fragrances, brands, notes"
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-ink outline-0 placeholder:text-muted"
          />
        </form>
        {/* Below 58rem the footer carries the sign-up: here it would be a fourth line. */}
        <div className="order-4 hidden min-w-0 flex-[1_1_260px] min-[58rem]:flex">
          <SubscribeForm />
        </div>
      </div>
    </header>
  )
}
