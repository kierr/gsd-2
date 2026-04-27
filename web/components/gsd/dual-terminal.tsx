"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { GripVertical, GripHorizontal, Loader2 } from "lucide-react"
import { MainSessionTerminal } from "@/components/gsd/main-session-terminal"
import { ShellTerminal } from "@/components/gsd/shell-terminal"
import { useTerminalFontSize } from "@/lib/use-terminal-font-size"
import { usePowerModeLayout } from "@/lib/use-power-mode-layout"
import { useGSDWorkspaceState } from "@/lib/gsd-workspace-store"
import { derivePendingWorkflowCommandLabel } from "@/lib/workflow-action-execution"

export function DualTerminal() {
  const [splitPosition, setSplitPosition] = useState(50)
  const containerRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const [terminalFontSize] = useTerminalFontSize()
  const [layoutPreference] = usePowerModeLayout()
  const [autoDetectedLayout, setAutoDetectedLayout] = useState<"horizontal" | "vertical">("horizontal")
  const effectiveLayout: "horizontal" | "vertical" =
    layoutPreference === "auto" ? autoDetectedLayout : layoutPreference
  const workspace = useGSDWorkspaceState()
  const projectCwd = workspace.boot?.project.cwd
  const pendingCommandLabel = derivePendingWorkflowCommandLabel({
    commandInFlight: workspace.commandInFlight,
    terminalLines: workspace.terminalLines,
  })

  const handleMouseDown = () => {
    isDragging.current = true
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    if (effectiveLayout === "horizontal") {
      const x = e.clientX - rect.left
      const percent = (x / rect.width) * 100
      setSplitPosition(Math.max(20, Math.min(80, percent)))
    } else {
      const y = e.clientY - rect.top
      const percent = (y / rect.height) * 100
      setSplitPosition(Math.max(20, Math.min(80, percent)))
    }
  }, [effectiveLayout])

  const handleMouseUp = () => {
    isDragging.current = false
  }

  useEffect(() => {
    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }
  }, [effectiveLayout, handleMouseMove])

  // Prevent browser default file-open on drag/drop anywhere in the dual terminal.
  // Uses native DOM listeners so xterm's internal DOM can't swallow the events first.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const preventDragDefault = (e: DragEvent) => {
      e.preventDefault()
    }

    // Capture phase ensures we fire before any child element can consume the event
    el.addEventListener("dragover", preventDragDefault, true)
    el.addEventListener("drop", preventDragDefault, true)
    return () => {
      el.removeEventListener("dragover", preventDragDefault, true)
      el.removeEventListener("drop", preventDragDefault, true)
    }
  }, [])

  // Auto-detect layout from viewport aspect ratio when preference is "auto"
  // Threshold must match resolveAutoLayout in power-mode-layout.test.ts
  const ASPECT_THRESHOLD = 1.2
  useEffect(() => {
    if (layoutPreference !== "auto") return
    let rafId: number
    const detect = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const ratio = window.innerWidth / window.innerHeight
        setAutoDetectedLayout(ratio > ASPECT_THRESHOLD ? "horizontal" : "vertical")
      })
    }
    detect()
    window.addEventListener("resize", detect)
    return () => {
      window.removeEventListener("resize", detect)
      cancelAnimationFrame(rafId)
    }
  }, [layoutPreference])

  return (
    <div ref={rootRef} className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2">
        <span className="font-medium">Power User Mode</span>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {pendingCommandLabel && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-primary"
              data-testid="power-mode-pending-command"
              title={pendingCommandLabel}
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              Sending {pendingCommandLabel}
            </span>
          )}
          <span>{effectiveLayout === "horizontal" ? "Left: Main Session TUI" : "Top: Main Session TUI"}</span>
          <span className="text-border">|</span>
          <span>{effectiveLayout === "horizontal" ? "Right: Interactive GSD" : "Bottom: Interactive GSD"}</span>
        </div>
      </div>

      {/* Split terminals */}
      <div ref={containerRef} className={`flex flex-1 overflow-hidden${effectiveLayout === "vertical" ? " flex-col" : ""}`}>
        {/* Left terminal - Main bridge native TUI */}
        <div style={{ [effectiveLayout === "horizontal" ? "width" : "height"]: `${splitPosition}%` }} className="flex h-full min-w-0 flex-col overflow-hidden bg-terminal">
          <MainSessionTerminal className="min-h-0 flex-1" fontSize={terminalFontSize} projectCwd={projectCwd} />
        </div>

        {/* Divider */}
        <div
          className={`flex ${effectiveLayout === "horizontal" ? "w-1 cursor-col-resize" : "h-1 cursor-row-resize"} items-center justify-center bg-border hover:bg-muted-foreground/30 transition-colors`}
          onMouseDown={handleMouseDown}
        >
          {effectiveLayout === "horizontal"
            ? <GripVertical className="h-4 w-4 text-muted-foreground" />
            : <GripHorizontal className="h-4 w-4 text-muted-foreground" />
          }
        </div>

        {/* Right terminal - Interactive GSD instance */}
        <div style={{ [effectiveLayout === "horizontal" ? "width" : "height"]: `${100 - splitPosition}%` }} className="h-full min-w-0 overflow-hidden bg-terminal">
          <ShellTerminal
            className="h-full"
            command="gsd"
            sessionPrefix="gsd-interactive"
            fontSize={terminalFontSize}
            hideInitialGsdHeader
            projectCwd={projectCwd}
          />
        </div>
      </div>
    </div>
  )
}
