"use client"

import { useState, useEffect, useCallback } from "react"

export type PowerModeLayout = "horizontal" | "vertical" | "auto"

const STORAGE_KEY = "gsd-power-mode-layout"
const DEFAULT_LAYOUT: PowerModeLayout = "auto"
const CHANGE_EVENT = "power-mode-layout-changed"

const VALID_LAYOUTS: readonly PowerModeLayout[] = ["horizontal", "vertical", "auto"]

export function usePowerModeLayout(): [PowerModeLayout, (layout: PowerModeLayout) => void] {
  const [layout, setLayoutState] = useState<PowerModeLayout>(() => {
    if (typeof window === "undefined") return DEFAULT_LAYOUT
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored && VALID_LAYOUTS.includes(stored as PowerModeLayout)) {
        return stored as PowerModeLayout
      }
    } catch {
      // localStorage may be unavailable
    }
    return DEFAULT_LAYOUT
  })

  const setLayout = useCallback((newLayout: PowerModeLayout) => {
    setLayoutState(newLayout)
    try {
      localStorage.setItem(STORAGE_KEY, newLayout)
    } catch {
      // localStorage may be unavailable
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: newLayout }))
  }, [])

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      if (e.newValue && VALID_LAYOUTS.includes(e.newValue as PowerModeLayout)) {
        setLayoutState(e.newValue as PowerModeLayout)
      }
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [])

  useEffect(() => {
    const handleChange = (e: Event) => {
      const detail = (e as CustomEvent<PowerModeLayout>).detail
      if (detail && VALID_LAYOUTS.includes(detail)) {
        setLayoutState(detail)
      }
    }
    window.addEventListener(CHANGE_EVENT, handleChange)
    return () => window.removeEventListener(CHANGE_EVENT, handleChange)
  }, [])

  return [layout, setLayout]
}
