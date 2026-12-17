import React, { useEffect } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import WorkoutOverview from './pages/WorkoutOverview.jsx'
import ActiveWorkout from './pages/ActiveWorkout.jsx'
import History from './pages/History.jsx'
import Settings from './pages/Settings.jsx'
import ExerciseProgress from './pages/ExerciseProgress.jsx'
import useStore from './store/useStore.js'

export default function App() {
  const theme = useStore((s) => s.theme)

  // 'system' = no data-theme attribute, so prefers-color-scheme applies
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme
    else delete root.dataset.theme
  }, [theme])

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/overview" element={<WorkoutOverview />} />
        <Route path="/workout" element={<ActiveWorkout />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/exercise/:key" element={<ExerciseProgress />} />
      </Routes>
    </HashRouter>
  )
}
