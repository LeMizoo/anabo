import type { ReactNode, SVGProps } from 'react'

type Props = SVGProps<SVGGElement> & {
  children?: ReactNode
}

export function Prado4x4Icon({ children, ...props }: Props) {
  return (
    <g {...props}>
      <path
        d="M4 28v-5l2.2-6.2A4 4 0 0 1 10 14h4l5.2-8.5A4 4 0 0 1 22.6 4h20.2a7 7 0 0 1 5.7 3l5.1 7h3.8a4.6 4.6 0 0 1 4.6 4.6V28h-5.3a8 8 0 0 0-15.4 0H25.7a8 8 0 0 0-15.4 0H4Z"
        fill="currentColor"
      />
      <path d="m17 14 4.6-7.5a2 2 0 0 1 1.7-.9h6.4V14H17Zm14.8-8.4h10.6a5 5 0 0 1 4 2.1l4.6 6.3H31.8V5.6Z" fill="#FAF7F2" />
      <path d="M31.8 5.6V14M49.2 14l-2.1 3.2M12 17.4h4.4m35.8 0h3.5" fill="none" stroke="#13302A" strokeWidth="1.2" />
      <path d="M7.4 12.1h2.3M55.2 18.5h4.5" fill="none" stroke="#F79A5C" strokeLinecap="round" strokeWidth="1.8" />
      <path d="M20 3.1h20.5m-17.4 0V1.6h14.4v1.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
      <circle cx="18" cy="27.5" r="5.2" fill="#13302A" />
      <circle cx="18" cy="27.5" r="2.1" fill="#FAF7F2" />
      <circle cx="48" cy="27.5" r="5.2" fill="#13302A" />
      <circle cx="48" cy="27.5" r="2.1" fill="#FAF7F2" />
      {children}
    </g>
  )
}
