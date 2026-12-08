import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

export type AppTheme = "light" | "dark"

const STORAGE_KEY = "zebriyo-workspace-theme"

type AppThemeContextValue = {
  theme: AppTheme
  setTheme: (theme: AppTheme) => void
  toggleTheme: () => void
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null)

function readStoredTheme(): AppTheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === "light" || value === "dark") return value
  } catch {
    /* ignore */
  }
  return "dark"
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(() =>
    typeof window === "undefined" ? "dark" : readStoredTheme(),
  )

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === "dark" ? "light" : "dark"))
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
