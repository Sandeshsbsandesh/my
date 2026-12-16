import { createContext, useCallback, useContext, useState, type ReactNode } from "react"

export type AppTheme = "light" | "dark"

const STORAGE_KEY = "zebriyo-app-theme"

type AppThemeContextValue = {
  theme: AppTheme
  setTheme: (theme: AppTheme) => void
  toggleTheme: () => void
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null)

function readStoredTheme(): AppTheme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === "light" || value === "dark") return value
  } catch {
    /* ignore */
  }
  return null
}

function storeTheme(theme: AppTheme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* ignore */
  }
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(
    () => (typeof window === "undefined" ? "light" : readStoredTheme()) ?? "light",
  )

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next)
    storeTheme(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: AppTheme = current === "dark" ? "light" : "dark"
      storeTheme(next)
      return next
    })
  }, [])

  return (
    <AppThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</AppThemeContext.Provider>
  )
}

export function useAppTheme() {
  const ctx = useContext(AppThemeContext)
  if (!ctx) throw new Error("useAppTheme must be used within AppThemeProvider")
  return ctx
}
