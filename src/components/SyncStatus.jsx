import React from 'react'
import { Cloud, CloudUpload, CloudOff } from 'lucide-react'
import useStore from '../store/useStore.js'

const STATES = {
  synced: { Icon: Cloud, label: 'Saved to sheet', cls: 'sync-synced' },
  pending: { Icon: CloudUpload, label: 'Saving to sheet', cls: 'sync-pending' },
  offline: { Icon: CloudOff, label: 'Offline, will sync when back online', cls: 'sync-offline' },
}

/** Small cloud icon showing whether the active session has reached the sheet. Hidden until the first log. */
export default function SyncStatus({ sessionId }) {
  const state = useStore((s) => (sessionId ? s.syncState[sessionId] : undefined))
  const cfg = STATES[state]
  if (!cfg) return null
  const { Icon, label, cls } = cfg
  return (
    <span className={`sync-status ${cls}`} role="img" aria-label={label} title={label}>
      <Icon size={20} strokeWidth={1.75} />
    </span>
  )
}
