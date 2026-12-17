import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { buildSetQueue, EXERCISES } from '../data/workouts.js'
import {
  rotationAfter, weekDoneFor, applySkip, applyReturn, applyUndo, applyEdit,
  applyAdjustRest, buildPayload, mergeSessions,
} from './logic.js'
import { postPayload, fetchSessions } from './sync.js'

// Paste your Apps Script deployment URL here after setup.
// Leave empty to disable cloud sync (app works fine without it).
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzOwyJDVHERhvhgyWK0U_lvjgt4fTUEUe1rJq0TBOsvXVMGIXCXe0TXA1aw_cnbvbiC/exec'

// ─── Sync outbox ──────────────────────────────────────────────
// Every change to a session calls enqueueSync(id). The outbox (pendingSync)
// is persisted; flushOutbox() sends the latest snapshot of each pending id
// (the sheet upserts by id, so repeats are harmless) and retries on `online`,
// on app open / foreground, and after the next log.
const versions = new Map() // id -> bump counter, to detect changes during a POST
let flushing = false

function snapshotFor(state, id) {
  if (state.session && state.session.id === id) return buildPayload(state.session, 'in_progress')
  const done = state.history.find((s) => s.id === id)
  if (done) return buildPayload(done, 'complete')
  const ab = state.abandonedPending[id]
  if (ab) return buildPayload(ab, 'abandoned')
  return null
}

function enqueueSync(id) {
  if (!APPS_SCRIPT_URL || !id) return
  versions.set(id, (versions.get(id) || 0) + 1)
  useStore.setState((st) => ({
    pendingSync: st.pendingSync.includes(id) ? st.pendingSync : [...st.pendingSync, id],
    syncState: { ...st.syncState, [id]: 'pending' },
  }))
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    markOffline()
    return
  }
  flushOutbox()
}

function markOffline() {
  useStore.setState((st) => {
    const syncState = { ...st.syncState }
    for (const id of st.pendingSync) syncState[id] = 'offline'
    return { syncState }
  })
}

export async function flushOutbox() {
  if (!APPS_SCRIPT_URL || flushing) return
  flushing = true
  try {
    while (useStore.getState().pendingSync.length) {
      for (const id of [...useStore.getState().pendingSync]) {
        const state = useStore.getState()
        const payload = snapshotFor(state, id)
        const v = versions.get(id) || 0
        const ok = payload ? await postPayload(APPS_SCRIPT_URL, payload) : true
        if (!ok) {
          markOffline()
          return
        }
        if ((versions.get(id) || 0) !== v) continue // changed mid-flight: send again
        useStore.setState((st) => {
          const abandonedPending = { ...st.abandonedPending }
          delete abandonedPending[id]
          return {
            pendingSync: st.pendingSync.filter((x) => x !== id),
            syncState: { ...st.syncState, [id]: 'synced' },
            abandonedPending,
          }
        })
      }
    }
  } finally {
    flushing = false
  }
}

const useStore = create(
  persist(
    (set, get) => ({
      // ─── Settings ───────────────────────────────────────────
      currentWeek: 1,
      workoutRotation: 0, // 0=fullbody, 1=upper, 2=lower
      weekStartedAt: Date.now(),
      weekDone: false, // true once all 3 workout types are done this week
      theme: 'system', // 'system' | 'light' | 'dark'
      setTheme: (theme) => set({ theme }),
      restSound: true,
      setRestSound: (restSound) => set({ restSound: !!restSound }),

      // ─── Active session ──────────────────────────────────────
      session: null,

      // ─── History ─────────────────────────────────────────────
      history: [],

      // ─── Sync ────────────────────────────────────────────────
      pendingSync: [], // session ids waiting to reach the sheet
      syncState: {}, // { [sessionId]: 'synced' | 'pending' | 'offline' }
      abandonedPending: {}, // snapshots of abandoned sessions not yet delivered

      // ─── Per-exercise defaults ────────────────────────────────
      exerciseDefaults: {},

      // Per-exercise weight step overrides: { [exerciseKey]: kg } (movement key from exerciseKey). Absent = program default.
      incrementOverrides: {},
      setIncrementOverride: (key, kg) =>
        set((st) => {
          const next = { ...st.incrementOverrides }
          const n = parseFloat(kg)
          if (Number.isFinite(n) && n > 0) next[key] = n
          else delete next[key]
          return { incrementOverrides: next }
        }),

      // ─── Actions ─────────────────────────────────────────────

      setCurrentWeek: (week) => {
        set({
          currentWeek: Math.max(1, Math.min(12, week)),
          weekStartedAt: Date.now(),
          weekDone: false,
        })
      },

      /** Move to the next week (max 12), reset rotation to Full Body. */
      advanceWeek: () => {
        const { currentWeek } = get()
        set({
          currentWeek: Math.min(12, currentWeek + 1),
          workoutRotation: 0,
          weekStartedAt: Date.now(),
          weekDone: false,
        })
      },

      startWorkout: (workoutId) => {
        const queue = buildSetQueue(workoutId, {})
        const session = {
          id: String(Date.now()),
          workoutId,
          week: get().currentWeek,
          startedAt: Date.now(),
          queue,
          queueIndex: 0,
          parkedExercises: [],
          skipped: {},
          substitutions: {},
          logs: {},
          dropsetPhase: false,
          restingUntil: null,
          restStartedAt: null,
          restDuration: null,
          completedAt: null,
        }
        set({ session })
      },

      logSet: (weight, reps, rpe) => {
        const { session, exerciseDefaults } = get()
        if (!session) return

        const { queue, queueIndex, logs, dropsetPhase } = session
        const currentItem = queue[queueIndex]
        if (!currentItem) return

        const { exerciseId, setNumber } = currentItem
        const ex = EXERCISES[exerciseId]
        if (!ex) return

        const logEntry = {
          setNumber,
          weight: parseFloat(weight) || 0,
          reps: parseInt(reps) || 0,
          rpe: parseFloat(rpe) || null,
          isDropset: dropsetPhase,
          timestamp: Date.now(),
        }

        const updatedLogs = { ...logs }
        updatedLogs[exerciseId] = [...(updatedLogs[exerciseId] || []), logEntry]

        // Remember the working weight only. Drop-set weights must not become defaults.
        const updatedDefaults = dropsetPhase
          ? exerciseDefaults
          : { ...exerciseDefaults, [exerciseId]: { weight: parseFloat(weight) || 0 } }

        const isLastSet = setNumber === currentItem.totalSets
        const shouldDropset = ex.isDropset && !dropsetPhase && (!ex.lastSetOnly || isLastSet)

        if (shouldDropset) {
          set({
            session: { ...session, logs: updatedLogs, dropsetPhase: true },
            exerciseDefaults: updatedDefaults,
          })
          enqueueSync(session.id)
          return
        }

        const restAfter = currentItem.restAfter
        const now = Date.now()
        const nextIndex = queueIndex + 1
        const isDone = nextIndex >= queue.length

        set({
          session: {
            ...session,
            queueIndex: nextIndex,
            logs: updatedLogs,
            dropsetPhase: false,
            restingUntil: restAfter > 0 ? now + restAfter * 1000 : null,
            restStartedAt: restAfter > 0 ? now : null,
            restDuration: restAfter > 0 ? restAfter : null,
            completedAt: isDone ? now : null,
          },
          exerciseDefaults: updatedDefaults,
        })
        enqueueSync(session.id)
      },

      /** Remove the most recent logged set and step back. Returns the removed entry or null. */
      undoLastSet: () => {
        const { session } = get()
        if (!session) return null
        const { session: next, removed } = applyUndo(session)
        if (!removed) return null
        set({ session: next })
        enqueueSync(session.id)
        return removed
      },

      /** Patch weight/reps/rpe of a logged set. */
      editSet: (exerciseId, index, patch) => {
        const { session } = get()
        if (!session) return
        const next = applyEdit(session, exerciseId, index, patch)
        if (next === session) return
        set({ session: next })
        enqueueSync(session.id)
      },

      skipRestTimer: () => {
        const { session } = get()
        if (!session) return
        set({ session: { ...session, restingUntil: null, restStartedAt: null, restDuration: null } })
      },

      /** Add or remove seconds from the running rest timer. */
      adjustRest: (deltaSeconds) => {
        const { session } = get()
        if (!session) return
        const next = applyAdjustRest(session, deltaSeconds)
        if (next !== session) set({ session: next })
      },

      /**
       * reason: 'later' parks (can be returned); 'today' / 'pain' remove the
       * remaining sets and record session.skipped[id]. No args = 'later'.
       */
      skipExercise: (reason = 'later', note = '') => {
        const { session } = get()
        if (!session) return
        const next = applySkip(session, reason, note)
        if (next === session) return
        set({ session: next })
        enqueueSync(session.id)
      },

      /** Re-queue only the remaining sets (and a parked superset partner). */
      returnParked: (exerciseId) => {
        const { session } = get()
        if (!session) return
        const next = applyReturn(session, exerciseId)
        if (next === session) return
        set({ session: next })
      },

      setSubstitution: (exerciseId, subIndex) => {
        const { session } = get()
        if (!session) return
        set({
          session: {
            ...session,
            substitutions: { ...session.substitutions, [exerciseId]: subIndex },
          },
        })
      },

      /** Remember that the warm-up screen was passed, so a reload does not show it again. */
      markWarmupDone: (exerciseId) => {
        const { session } = get()
        if (!session) return
        set({ session: { ...session, warmupDone: { ...(session.warmupDone || {}), [exerciseId]: true } } })
      },

      /** End now: mark completed, keep logs. Session stays active until finishWorkout(). */
      finishWorkoutEarly: () => {
        const { session } = get()
        if (!session) return
        set({
          session: {
            ...session,
            completedAt: session.completedAt || Date.now(),
            endedEarly: true,
            dropsetPhase: false,
            restingUntil: null,
            restStartedAt: null,
            restDuration: null,
          },
        })
        enqueueSync(session.id)
      },

      /** Discard the active session: not added to history, sheet row marked 'abandoned'. */
      abandonWorkout: () => {
        const { session, syncState } = get()
        if (!session) return
        const hadSync = !!syncState[session.id]
        set((st) => ({
          session: null,
          abandonedPending: hadSync
            ? { ...st.abandonedPending, [session.id]: session }
            : st.abandonedPending,
        }))
        if (hadSync) enqueueSync(session.id)
      },

      finishWorkout: () => {
        const { session, history, currentWeek, weekStartedAt, workoutRotation } = get()
        if (!session) return

        const now = Date.now()
        const skipped = { ...(session.skipped || {}) }
        // Parked exercises that were never returned count as skipped today.
        for (const id of session.parkedExercises || []) {
          if (!skipped[id]) {
            skipped[id] = {
              reason: 'today', note: '', at: now,
              setsDone: (session.logs?.[id] || []).filter((l) => !l.isDropset).length,
            }
          }
        }
        const completedSession = {
          ...session,
          skipped,
          parkedExercises: [],
          completedAt: session.completedAt || now,
        }
        const newHistory = [completedSession, ...history.filter((s) => s.id !== session.id)]
        const week = session.week ?? currentWeek

        set({
          session: null,
          history: newHistory,
          workoutRotation: rotationAfter(session.workoutId, (workoutRotation + 1) % 3),
          weekDone: week === currentWeek && weekDoneFor(newHistory, week, weekStartedAt),
        })
        enqueueSync(completedSession.id)
      },

      /** Merge sessions from the sheet into history by id (newer wins). */
      restoreFromSheet: async () => {
        if (!APPS_SCRIPT_URL) throw new Error('Cloud sync is not configured')
        const rows = await fetchSessions(APPS_SCRIPT_URL)
        const { history, added } = mergeSessions(get().history, rows)
        set({ history })
        return { added }
      },

      /** Retry anything in the outbox now. */
      flushSync: () => flushOutbox(),

      deleteSession: (id) => {
        set((state) => ({ history: state.history.filter((s) => s.id !== id) }))
      },

      clearHistory: () => {
        set({ history: [] })
      },
    }),
    {
      name: 'poosh-tracker',
    }
  )
)

// Retry the outbox on app open, when back online, and when the app returns to the foreground.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flushOutbox())
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') flushOutbox()
    })
  }
  setTimeout(() => flushOutbox(), 0)
}

export default useStore
