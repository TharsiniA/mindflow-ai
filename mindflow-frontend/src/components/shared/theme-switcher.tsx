
import {
  Sun,
  Moon,
  Monitor,
  Check,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { useTheme } from "@/hooks/use-theme"

const themes = [
  {
    value: "light",
    label: "Light",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    icon: Monitor,
  },
] as const

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()

  const CurrentIcon =
    theme === "light"
      ? Sun
      : theme === "dark"
        ? Moon
        : Monitor

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="size-10 rounded-xl transition-colors hover:bg-accent"
          aria-label="Change colour theme"
        >
          <CurrentIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-44 rounded-xl p-1.5"
      >
        {themes.map((item) => (
          <DropdownMenuItem
            key={item.value}
            onClick={() => setTheme(item.value)}
            className="cursor-pointer gap-3 rounded-lg px-3 py-2.5"
          >
            <item.icon className="size-4" />

            <span className="flex-1">
              {item.label}
            </span>

            {theme === item.value && (
              <Check className="size-4 text-brand" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
