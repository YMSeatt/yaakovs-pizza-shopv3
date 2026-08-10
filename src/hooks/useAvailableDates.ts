import { useEffect, useState, useCallback, useRef } from 'react'
import { blink } from '../lib/blink'
import { seedDefaultSlots } from './useDateSlots'

export interface AvailableDate {
  id: string
  dateStr: string
  createdAt: string
  notes?: string
}

export function useAvailableDates() {
  const [dates, setDates] = useState<AvailableDate[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchDates = useCallback(async () => {
    // Skip fetch if tab is hidden — avoids spurious errors when tab is backgrounded
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.availableDates.list({
        orderBy: { dateStr: 'asc' },
      })

      // Fetch site settings to retrieve day notes as a robust schema fallback
      let notesMap: Record<string, string> = {}
      try {
        const settingsData = await blink.db.siteSettings.list() as any[]
        for (const row of settingsData) {
          if (row.settingKey && row.settingKey.startsWith('day_notes_')) {
            const key = row.settingKey.replace('day_notes_', '')
            notesMap[key] = row.settingValue
          }
        }
      } catch (settingsErr) {
        console.error('Failed to fetch site settings for day notes', settingsErr)
      }

      const merged = (data as AvailableDate[]).map(d => ({
        ...d,
        notes: notesMap[d.dateStr] || notesMap[d.id] || d.notes || '',
      }))

      if (mountedRef.current) setDates(merged)
    } catch (err: unknown) {
      // Silently handle transient errors (network blips, 401s from SDK auth context)
      // — the app is public and these are expected when the tab was backgrounded
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) {
          console.error('Failed to fetch available dates', err)
        }
      }
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDates()
    // Poll every 15s (longer interval reduces noise; visibility check skips hidden tabs)
    const interval = setInterval(fetchDates, 15000)
    // Re-fetch when tab becomes visible again after being hidden
    const onVisible = () => { if (document.visibilityState === 'visible') fetchDates() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchDates])

  const addDate = useCallback(async (dateStr: string) => {
    const exists = dates.some(d => d.dateStr === dateStr)
    if (exists) return { error: 'duplicate' }
    try {
      const newDate = await blink.db.availableDates.create({
        dateStr,
        createdAt: new Date().toISOString(),
      })
      // Seed default time slots for this date
      await seedDefaultSlots(newDate.id, dateStr)
      await fetchDates()
      return { error: null }
    } catch (err) {
      console.error('Failed to add date', err)
      return { error: 'failed' }
    }
  }, [dates, fetchDates])

  const removeDate = useCallback(async (id: string) => {
    try {
      const dateObj = dates.find(d => d.id === id)
      const dateStr = dateObj ? dateObj.dateStr : null

      await blink.db.availableDates.delete(id)

      // Clean up siteSettings day note
      try {
        if (dateStr) {
          await blink.db.siteSettings.delete(`setting_day_notes_${dateStr}`)
        }
        await blink.db.siteSettings.delete(`setting_day_notes_${id}`)
      } catch (cleanErr) {
        console.error('Failed to clean up day notes setting', cleanErr)
      }

      await fetchDates()
    } catch (err) {
      console.error('Failed to remove date', err)
    }
  }, [dates, fetchDates])

  const updateDateNotes = useCallback(async (id: string, notes: string) => {
    try {
      // Find the dateObj to get its dateStr
      const dateObj = dates.find(d => d.id === id)
      const dateStr = dateObj ? dateObj.dateStr : null

      // Save to siteSettings as the guaranteed fallback
      if (dateStr) {
        const settingKey = `day_notes_${dateStr}`
        await blink.db.siteSettings.upsert({
          id: `setting_${settingKey}`,
          settingKey: settingKey,
          settingValue: notes,
          updatedAt: new Date().toISOString(),
        })
      } else {
        const settingKey = `day_notes_${id}`
        await blink.db.siteSettings.upsert({
          id: `setting_${settingKey}`,
          settingKey: settingKey,
          settingValue: notes,
          updatedAt: new Date().toISOString(),
        })
      }

      // Try updating availableDates table, catch error if notes column doesn't exist
      try {
        await blink.db.availableDates.update(id, { notes })
      } catch (dbErr) {
        console.warn('Could not update notes on available_dates table, falling back to siteSettings', dbErr)
      }

      await fetchDates()
    } catch (err) {
      console.error('Failed to update date notes', err)
    }
  }, [dates, fetchDates])

  return { dates, loading, addDate, removeDate, updateDateNotes, refetch: fetchDates }
}
