import type { ReactNode } from 'react'

export default function AuthFrame({
  children,
  width = 'sm',
}: {
  children: ReactNode
  width?: 'sm' | 'md' | 'xl'
}) {
  const max =
    width === 'xl' ? 'max-w-xl' : width === 'md' ? 'max-w-md' : 'max-w-sm'

  return (
    <div className="relative flex-1 flex items-center justify-center px-4 py-10 sm:py-16 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -top-28 -left-20 w-80 h-80 rounded-full bg-[#8CD3FF]" />
        <span className="absolute -top-10 -right-16 w-64 h-64 rounded-full bg-[#CFC4FF]" />
        <span className="absolute -bottom-16 left-[12%] w-44 h-44 rounded-full bg-[#9BEBD3]" />
        <span className="absolute -bottom-10 right-[12%] w-28 h-28 rounded-full bg-[#FFD54A]" />
      </div>
      <div className={`relative z-[1] w-full ${max} animate-fade-up`}>{children}</div>
    </div>
  )
}
