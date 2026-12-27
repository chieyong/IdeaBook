import { createContext, useContext } from 'react'
import { DEMO } from '../lib/demo'
import * as echt from '../lib/ideeen'
import { useTaal } from './TaalContext'

const IdeeenContext = createContext(null)

/**
 * Bepaalt waar de ideeën vandaan komen: je eigen Firestore, of de demo. De
 * schermen weten niet beter; ze gebruiken in beide gevallen dezelfde functies.
 */
export function IdeeenProvider({ demo, children }) {
  const { taal } = useTaal()
  return <IdeeenContext.Provider value={demo ? DEMO[taal] : echt}>{children}</IdeeenContext.Provider>
}

export function useIdeeen() {
  const context = useContext(IdeeenContext)
  if (!context) throw new Error('useIdeeen moet binnen een IdeeenProvider gebruikt worden')
  return context
}
