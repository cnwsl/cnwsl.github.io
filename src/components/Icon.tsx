import type { ReactNode } from 'react'

const PATHS = {
  search: (<><circle cx='11' cy='11' r='7' /><path d='M20 20l-3.6-3.6' /></>),
  plus: (<><path d='M12 5v14' /><path d='M5 12h14' /></>),
  close: (<><path d='M6 6l12 12' /><path d='M18 6L6 18' /></>),
  menu: (<><path d='M4 7h16' /><path d='M4 12h16' /><path d='M4 17h16' /></>),
  sun: (<><circle cx='12' cy='12' r='4' /><path d='M12 2v2' /><path d='M12 20v2' /><path d='M4.9 4.9l1.4 1.4' /><path d='M17.7 17.7l1.4 1.4' /><path d='M2 12h2' /><path d='M20 12h2' /><path d='M4.9 19.1l1.4-1.4' /><path d='M17.7 6.3l1.4-1.4' /></>),
  moon: (<path d='M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z' />),
  star: (<path d='m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8Z' />),
  starFilled: (<path d='m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8Z' fill='currentColor' stroke='none' />),
  edit: (<><path d='M4 20h4l10-10-4-4L4 16v4Z' /><path d='m14 6 4 4' /></>),
  trash: (<><path d='M4 7h16' /><path d='M9 7V5h6v2' /><path d='M6 7l1 13h10l1-13' /></>),
  external: (<><path d='M14 4h6v6' /><path d='M20 4 10 14' /><path d='M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5' /></>),
  arrowUp: (<><path d='M12 19V6' /><path d='m6 12 6-6 6 6' /></>),
  arrowDown: (<><path d='M12 5v13' /><path d='m6 12 6 6 6-6' /></>),
  link: (<><path d='M10 13.5a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 1 0-5.7-5.7L11 6.8' /><path d='M14 10.5a4 4 0 0 0-5.7 0L6 12.8a4 4 0 1 0 5.7 5.7L13 17.2' /></>),
  grid: (<><rect x='4' y='4' width='6' height='6' rx='1.5' /><rect x='14' y='4' width='6' height='6' rx='1.5' /><rect x='4' y='14' width='6' height='6' rx='1.5' /><rect x='14' y='14' width='6' height='6' rx='1.5' /></>),
  layers: (<><path d='m12 4 8 4-8 4-8-4 8-4Z' /><path d='m4 12 8 4 8-4' /><path d='m4 16 8 4 8-4' /></>),
  note: (<><path d='M6 3h9l5 5v13H6V3Z' /><path d='M15 3v5h5' /><path d='M9 13h6' /><path d='M9 17h4' /></>),
  download: (<><path d='M12 4v11' /><path d='m7 11 5 5 5-5' /><path d='M5 20h14' /></>),
  upload: (<><path d='M12 16V5' /><path d='m7 10 5-5 5 5' /><path d='M5 20h14' /></>),
  copy: (<><rect x='9' y='9' width='11' height='11' rx='2' /><path d='M5 15V6a1 1 0 0 1 1-1h9' /></>),
  folder: (<path d='M4 6a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6Z' />),
  chevronRight: (<path d='m9 5 7 7-7 7' />),
  chevronDown: (<path d='m5 9 7 7 7-7' />),
  check: (<path d='m5 13 4 4L19 7' />),
  refresh: (<><path d='M20 12a8 8 0 1 1-2.3-5.7' /><path d='M20 4v5h-5' /></>),
  home: (<><path d='M4 11 12 4l8 7' /><path d='M6.5 9.6V20h11V9.6' /><path d='M10 20v-5h4v5' /></>),
  wrench: (<path d='M15.6 3.6a4.6 4.6 0 0 0-6 5.7L3.7 15.2a2 2 0 1 0 2.8 2.8l5.9-5.9a4.6 4.6 0 0 0 5.7-6l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z' />),
  game: (<><rect x='2' y='7' width='20' height='11' rx='5' /><path d='M7 11.5v2.5M5.75 12.75h2.5' /><circle cx='16' cy='11.5' r='1' /><circle cx='18.5' cy='14' r='1' /></>),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

type IconProps = {
  name: IconName
  size?: number
  className?: string
}

export function Icon({ name, size = 18, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.7'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      {PATHS[name]}
    </svg>
  )
}
