import { createContext, useContext, useEffect } from 'react'
import { FALLBACK } from './data'

// App fills this from Supabase; pages read profile, home, docket… from it.
export const SettingsContext = createContext(FALLBACK.settings)
export const useSettings = () => useContext(SettingsContext)

// Tab title per page; null/undefined = the site name alone.
export const SITE_NAME = 'Cesar K. Diab'
export const useTitle = (title) =>
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  }, [title])
