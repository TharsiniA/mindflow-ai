
import {
  createContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

export type Theme = "dark" | "light" | "system"

type ThemeProviderProps = {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const ThemeProviderContext =
  createContext<ThemeProviderState | undefined>(
    undefined
  )

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "mindflow-theme",
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const storedTheme = localStorage.getItem(storageKey)

      if (
        storedTheme === "dark" ||
        storedTheme === "light" ||
        storedTheme === "system"
      ) {
        return storedTheme
      }
    } catch {
      // Use the default theme if storage is unavailable.
    }

    return defaultTheme
  })

  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    )

    const applyTheme = () => {
      root.classList.remove("light", "dark")

      const resolvedTheme =
        theme === "system"
          ? mediaQuery.matches
            ? "dark"
            : "light"
          : theme

      root.classList.add(resolvedTheme)
    }

    applyTheme()

    if (theme === "system") {
      mediaQuery.addEventListener("change", applyTheme)
    }

    return () => {
      mediaQuery.removeEventListener("change", applyTheme)
    }
  }, [theme])

  const setTheme = (newTheme: Theme) => {
    try {
      localStorage.setItem(storageKey, newTheme)
    } catch {
      // Theme switching still works without storage.
    }

    setThemeState(newTheme)
  }

  return (
    <ThemeProviderContext.Provider
      value={{ theme, setTheme }}
    >
      {children}
    </ThemeProviderContext.Provider>
  )
}
