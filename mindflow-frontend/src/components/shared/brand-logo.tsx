
import { useId } from "react"
import { cn } from "@/lib/utils"

type BrandLogoProps = {
  className?: string
  collapsed?: boolean
  showTagline?: boolean
}

export function BrandLogo({
  className,
  collapsed = false,
  showTagline = false,
}: BrandLogoProps) {
  const gradientId = useId()

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3",
        className
      )}
    >
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 48 48"
          className="size-11 drop-shadow-lg"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="48"
              y2="48"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#7C3AED" />
              <stop offset="1" stopColor="#4F46E5" />
            </linearGradient>
          </defs>

          <rect
            width="48"
            height="48"
            rx="14"
            fill={`url(#${gradientId})`}
          />

          <g
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M24 24L13 13" />
            <path d="M24 24L35 13" />
            <path d="M24 24L13 35" />
            <path d="M24 24L35 35" />

            <circle cx="13" cy="13" r="3.5" fill="#7C3AED" />
            <circle cx="35" cy="13" r="3.5" fill="#7C3AED" />
            <circle cx="13" cy="35" r="3.5" fill="#7C3AED" />
            <circle cx="35" cy="35" r="3.5" fill="#7C3AED" />

            <circle cx="24" cy="24" r="5" fill="white" />
          </g>
        </svg>
      </div>

      {collapsed ? (
        <span className="sr-only">MindFlow AI</span>
      ) : (
        <div className="flex flex-col">
          <span className="text-xl font-bold tracking-tight text-foreground">
            MindFlow
            <span className="ml-1 text-brand">AI</span>
          </span>

          {showTagline && (
            <span className="text-[10px] font-medium tracking-wide text-muted-foreground">
              Learn smarter. Think deeper.
            </span>
          )}
        </div>
      )}
    </div>
  )
}
