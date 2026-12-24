import { dashboardMeta } from '../data/dashboardData'

/** Tanda merek: setangkai padi merunduk dengan butirnya. */
export function BrandLogo() {
  return (
    <span className="brand" role="img" aria-label={dashboardMeta.title}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26">
          <path className="mark-stem" d="M11 29C10 19 11 9 19 6c5-1.8 8 2 7.5 8" />
          <path className="mark-leaf" d="M11 25C5 22 4 16 5 11c5 3 7 8 6 14Z" />
          <g className="mark-grains"><ellipse cx="14.5" cy="6.2" rx="2.9" ry="1.5" transform="rotate(-62 14.5 6.2)" /><ellipse cx="19.5" cy="10" rx="2.9" ry="1.5" transform="rotate(38 19.5 10)" /><ellipse cx="22.5" cy="4.4" rx="2.9" ry="1.5" transform="rotate(8 22.5 4.4)" /><ellipse cx="23.2" cy="13" rx="2.9" ry="1.5" transform="rotate(66 23.2 13)" /><ellipse cx="28.3" cy="9.5" rx="2.9" ry="1.5" transform="rotate(58 28.3 9.5)" /><ellipse cx="26.2" cy="17" rx="2.9" ry="1.5" transform="rotate(92 26.2 17)" /></g>
        </svg>
      </span>
      <span className="brand-copy" aria-hidden="true"><strong>Inteligensi Beras Jateng</strong><small>Penelitian harga beras medium</small></span>
    </span>
  )
}
