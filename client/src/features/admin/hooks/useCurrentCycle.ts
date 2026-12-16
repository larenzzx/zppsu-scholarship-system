import { useEffect, useState } from "react"
import { apiClient } from "@/lib/axios"
import type { CurrentCycle } from "../constants/schoolCycle"

// One request per page load; every screen that needs the current term shares it.
let cyclePromise: Promise<CurrentCycle> | null = null

const loadCurrentCycle = () => {
  cyclePromise ??= (apiClient.get("/system/settings") as Promise<CurrentCycle>).catch((error) => {
    cyclePromise = null
    console.error("Failed to load the current school cycle", error)
    return { currentSchoolYear: "2026-2027", currentSemester: "1st" }
  })
  return cyclePromise
}

/** After the admin changes the term, screens opened from now on start from the new one. */
export const setCachedCurrentCycle = (cycle: CurrentCycle) => {
  cyclePromise = Promise.resolve(cycle)
}

/** The office's current school year and semester (null until loaded). */
export const useCurrentCycle = (): CurrentCycle | null => {
  const [cycle, setCycle] = useState<CurrentCycle | null>(null)
  useEffect(() => {
    let active = true
    loadCurrentCycle().then((c) => {
      if (active) setCycle(c)
    })
    return () => {
      active = false
    }
  }, [])
  return cycle
}
