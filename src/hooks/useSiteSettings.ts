import { useState, useCallback, useEffect, useRef } from 'react'
import { blink } from '../lib/blink'

interface SiteSetting {
  id: string
  settingKey: string
  settingValue: string
  updatedAt: string
}

const DEFAULTS: Record<string, string> = {
  popup_blurb: '',
  popup_image_url: '',
  about_blurb: '',
  about_image_url: '',
  show_admin_notes: 'true',
  show_pizza_count_in_ingredients: 'true',
  show_only_remaining_ingredients: 'false',
  show_ingredients_in_topped_only: 'false',
  show_tips_on_dashboard: 'true',
  show_uncollected_on_dashboard: 'true',
  show_sales_on_dashboard: 'true',
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<Record<string, string>>(DEFAULTS)
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchSettings = useCallback(async () => {
    try {
      const data = await blink.db.siteSettings.list() as SiteSetting[]
      if (!mountedRef.current) return
      const map: Record<string, string> = { ...DEFAULTS }
      for (const row of data) {
        map[row.settingKey] = row.settingValue
      }
      setSettings(map)
    } catch (err) {
      console.error('[useSiteSettings] Failed to fetch:', err)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const saveSetting = useCallback(async (key: string, value: string) => {
    const id = `setting_${key}`
    const now = new Date().toISOString()
    try {
      await blink.db.siteSettings.upsert({
        id,
        settingKey: key,
        settingValue: value,
        updatedAt: now,
      })
      setSettings(prev => ({ ...prev, [key]: value }))
    } catch (err) {
      console.error(`[useSiteSettings] Failed to save ${key}:`, err)
    }
  }, [])

  return { settings, loading, saveSetting, refetch: fetchSettings }
}
