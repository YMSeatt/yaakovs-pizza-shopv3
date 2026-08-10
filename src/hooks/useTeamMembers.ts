import { useState, useCallback, useEffect, useRef } from 'react'
import { blink } from '../lib/blink'

export interface TeamMember {
  id: string
  name: string
  bio: string
  imageUrl: string
  sortOrder: number
  createdAt: string
}

export function useTeamMembers() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchMembers = useCallback(async () => {
    try {
      const data = await blink.db.teamMembers.list({
        orderBy: { sortOrder: 'asc' },
      }) as TeamMember[]
      if (mountedRef.current) setMembers(data)
    } catch (err) {
      console.error('[useTeamMembers] Failed to fetch:', err)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  const addMember = useCallback(async (name: string, bio: string, imageUrl: string) => {
    const maxOrder = members.reduce((max, m) => Math.max(max, m.sortOrder ?? 0), 0)
    await blink.db.teamMembers.create({
      name,
      bio,
      imageUrl,
      sortOrder: maxOrder + 1,
    })
    await fetchMembers()
  }, [members, fetchMembers])

  const updateMember = useCallback(async (id: string, updates: Partial<Pick<TeamMember, 'name' | 'bio' | 'imageUrl'>>) => {
    await blink.db.teamMembers.update(id, updates)
    await fetchMembers()
  }, [fetchMembers])

  const removeMember = useCallback(async (id: string) => {
    await blink.db.teamMembers.delete(id)
    await fetchMembers()
  }, [fetchMembers])

  return { members, loading, addMember, updateMember, removeMember, refetch: fetchMembers }
}
