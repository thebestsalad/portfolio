import { createContext, useContext } from 'react'
import { FALLBACK } from './data'

// App fills this from Supabase; pages read profile, home, docket… from it.
export const SettingsContext = createContext(FALLBACK.settings)
export const useSettings = () => useContext(SettingsContext)
