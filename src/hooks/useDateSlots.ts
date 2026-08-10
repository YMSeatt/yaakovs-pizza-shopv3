import { useEffect, useState, useCallback, useRef } from 'react'
import { blink } from '../lib/blink'
import { getDefaultSlotsForDate } from '../types/pizza'

export interface DateSlot {
  id: string
  dateId: string
  label: string
  serviceType: 'pickup' | 'delivery'
  capacity: number
  location: string
  fee: number
  cutoffMinutes: number
  sortOrder: number
  createdAt: string
}

/** Fetch all slots for a specific date */
export function useDateSlots(dateId: string) {
  const [slots, setSlots] = useState<DateSlot[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchSlots = useCallback(async () => {
    if (!dateId) { setSlots([]); setLoading(false); return }
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.dateSlots.list({
        where: { dateId },
        orderBy: { sortOrder: 'asc' },
      })
      if (mountedRef.current) setSlots(data as DateSlot[])
    } catch (err: unknown) {
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) console.error('Failed to fetch date slots', err)
      }
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [dateId])

  useEffect(() => {
    fetchSlots()
  }, [fetchSlots])

  const addSlot = useCallback(async (params: { label: string; serviceType: 'pickup' | 'delivery'; capacity: number; location: string; fee?: number; cutoffMinutes?: number }) => {
    try {
      await blink.db.dateSlots.create({
        dateId,
        label: params.label,
        serviceType: params.serviceType,
        capacity: params.capacity,
        location: params.location,
        fee: params.fee ?? 0,
        cutoffMinutes: params.cutoffMinutes ?? 30,
        sortOrder: slots.length,
        createdAt: new Date().toISOString(),
      })
      await fetchSlots()
    } catch (err) {
      console.error('Failed to add slot', err)
    }
  }, [dateId, slots.length, fetchSlots])

  const updateSlot = useCallback(async (slotId: string, updates: Partial<Pick<DateSlot, 'label' | 'serviceType' | 'capacity' | 'location' | 'fee' | 'cutoffMinutes'>>) => {
    try {
      await blink.db.dateSlots.update(slotId, updates as Record<string, string | number>)
      await fetchSlots()
    } catch (err) {
      console.error('Failed to update slot', err)
    }
  }, [fetchSlots])

  const removeSlot = useCallback(async (slotId: string) => {
    try {
      await blink.db.dateSlots.delete(slotId)
      await fetchSlots()
    } catch (err) {
      console.error('Failed to remove slot', err)
    }
  }, [fetchSlots])

  return { slots, loading, addSlot, updateSlot, removeSlot, refetch: fetchSlots }
}

/** Fetch all slots for all dates — returns a map of dateId -> DateSlot[] */
export function useAllDateSlots() {
  const [slotsByDateId, setSlotsByDateId] = useState<Record<string, DateSlot[]>>({})
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchAll = useCallback(async () => {
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.dateSlots.list({}) as DateSlot[]
      const map: Record<string, DateSlot[]> = {}
      for (const slot of data) {
        if (!map[slot.dateId]) map[slot.dateId] = []
        map[slot.dateId].push(slot)
      }
      // Sort each group by sortOrder
      for (const key of Object.keys(map)) {
        map[key].sort((a, b) => a.sortOrder - b.sortOrder)
      }
      if (mountedRef.current) setSlotsByDateId(map)
    } catch (err: unknown) {
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) console.error('Failed to fetch all date slots', err)
      }
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 15000)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchAll() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchAll])

  return { slotsByDateId, loading, refetch: fetchAll }
}

/** Seed default slots for a date (called when admin adds a new date) */
export async function seedDefaultSlots(dateId: string, dateStr: string): Promise<void> {
  const defaults = getDefaultSlotsForDate(dateStr)
  for (let i = 0; i < defaults.length; i++) {
    const slot = defaults[i]
    await blink.db.dateSlots.create({
      dateId,
      label: slot.label,
      serviceType: slot.serviceType,
      capacity: slot.capacity,
      location: slot.location,
      fee: slot.fee,
      cutoffMinutes: slot.cutoffMinutes,
      sortOrder: i,
      createdAt: new Date().toISOString(),
    })
  }
}
