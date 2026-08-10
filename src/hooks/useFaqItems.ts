import { useState, useCallback, useEffect, useRef } from 'react'
import { blink } from '../lib/blink'

export interface FaqItem {
  id: string
  question: string
  answer: string
  sortOrder: number
  createdAt: string
}

export function useFaqItems() {
  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const fetchFaqs = useCallback(async () => {
    try {
      const data = await blink.db.faqItems.list({
        orderBy: { sortOrder: 'asc' },
      }) as FaqItem[]
      if (mountedRef.current) setFaqs(data)
    } catch (err) {
      console.error('[useFaqItems] Failed to fetch:', err)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFaqs()
  }, [fetchFaqs])

  const addFaq = useCallback(async (question: string, answer: string) => {
    const maxOrder = faqs.reduce((max, f) => Math.max(max, f.sortOrder), 0)
    const id = `faq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    try {
      await blink.db.faqItems.create({
        id,
        question,
        answer,
        sortOrder: maxOrder + 1,
        createdAt: new Date().toISOString(),
      })
      await fetchFaqs()
    } catch (err) {
      console.error('[useFaqItems] Failed to add:', err)
    }
  }, [faqs, fetchFaqs])

  const updateFaq = useCallback(async (id: string, updates: { question?: string; answer?: string }) => {
    try {
      await blink.db.faqItems.update(id, updates)
      await fetchFaqs()
    } catch (err) {
      console.error('[useFaqItems] Failed to update:', err)
    }
  }, [fetchFaqs])

  const removeFaq = useCallback(async (id: string) => {
    try {
      await blink.db.faqItems.delete(id)
      await fetchFaqs()
    } catch (err) {
      console.error('[useFaqItems] Failed to remove:', err)
    }
  }, [fetchFaqs])

  const saveFaqOrder = useCallback(async (reorderedFaqs: FaqItem[]) => {
    try {
      // Optimistic update
      setFaqs(reorderedFaqs)

      // Update all sortOrders in parallel
      await Promise.all(reorderedFaqs.map((faq, index) => {
        const newOrder = index + 1
        if (faq.sortOrder !== newOrder) {
          return blink.db.faqItems.update(faq.id, { sortOrder: newOrder })
        }
        return Promise.resolve()
      }))
      await fetchFaqs()
    } catch (err) {
      console.error('[useFaqItems] Failed to save FAQ order:', err)
    }
  }, [fetchFaqs])

  return { faqs, loading, addFaq, updateFaq, removeFaq, saveFaqOrder, refetch: fetchFaqs }
}
