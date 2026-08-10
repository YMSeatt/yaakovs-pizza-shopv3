import { useEffect, useState, useCallback, useRef } from 'react'
import { blink } from '../lib/blink'
import type { OrderData } from '../types/pizza'

export function useOrders() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchOrders = useCallback(async () => {
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.orders.list({
        orderBy: { createdAt: 'desc' },
      }) as OrderData[]
      const filtered = data.filter(o => o.paymentMethod !== 'phone')

      // Fetch site settings to retrieve order notes as a robust fallback
      let notesMap: Record<string, string> = {}
      try {
        const settingsData = await blink.db.siteSettings.list() as any[]
        for (const row of settingsData) {
          if (row.settingKey && row.settingKey.startsWith('order_notes_')) {
            const key = row.settingKey.replace('order_notes_', '')
            notesMap[key] = row.settingValue
          }
        }
      } catch (settingsErr) {
        console.error('Failed to fetch site settings for order notes', settingsErr)
      }

      const merged = filtered.map(o => ({
        ...o,
        notes: notesMap[o.id] || o.notes || '',
      }))

      if (mountedRef.current) setOrders(merged)
    } catch (err: unknown) {
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) {
          console.error('Failed to fetch orders', err)
        }
      }
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
    const interval = setInterval(fetchOrders, 15000)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchOrders() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchOrders])

  return { orders, loading, refetch: fetchOrders }
}

/** Returns a map of timeSlot -> count for a given date */
export function useSlotCounts(dateStr: string) {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchCounts = useCallback(async () => {
    if (!dateStr) return
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.orders.list({
        where: { orderDate: dateStr },
      }) as OrderData[]

      const filtered = data.filter(o => o.paymentMethod !== 'phone')
      const map: Record<string, number> = {}
      for (const order of filtered) {
        try {
          const pizzas = JSON.parse(order.pizzas)
          for (const pizza of pizzas) {
            if (pizza.timeSlot) {
              map[pizza.timeSlot] = (map[pizza.timeSlot] || 0) + 1
            }
          }
        } catch { /* ignore malformed pizza JSON */ }
      }
      if (mountedRef.current) setCounts(map)
    } catch (err: unknown) {
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) {
          console.error('Failed to fetch slot counts', err)
        }
      }
    }
  }, [dateStr])

  useEffect(() => {
    fetchCounts()
    const interval = setInterval(fetchCounts, 15000)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchCounts() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchCounts])

  return { counts, refetch: fetchCounts }
}
