import { useEffect, useState, useCallback, useRef } from 'react'
import { blink } from '../lib/blink'
import type { OrderData } from '../types/pizza'

export interface PhonePizzaItem {
  type: string
  toppings: string[]
  comments?: string
}

export interface PhoneOrderData {
  id: string
  customerName: string
  customerPhone: string
  amountPaid?: number
  pizzas: string // stringified PhonePizzaItem[]
  notes?: string
  readyTime?: string
  isMade: boolean
  isPickedUp: boolean
  isPaid: boolean
  createdAt: string
  orderDate: string
  paymentType?: string
}

export function usePhoneOrders() {
  const [phoneOrders, setPhoneOrders] = useState<PhoneOrderData[]>([])
  const [loading, setLoading] = useState(true)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const mapToPhoneOrder = (o: OrderData): PhoneOrderData => {
    const statusTokens = (o.status || '').split('-')
    return {
      id: o.id,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      amountPaid: o.totalPrice ? Number(o.totalPrice) : undefined,
      pizzas: o.pizzas,
      notes: o.deliveryAddress, // Mapped to deliveryAddress to prevent database SQLite constraints
      readyTime: o.customerEmail, // Mapped to customerEmail
      isMade: statusTokens.includes('made'),
      isPickedUp: statusTokens.includes('completed'),
      isPaid: statusTokens.includes('paid'),
      createdAt: o.createdAt,
      orderDate: o.orderDate || new Date().toISOString().split('T')[0],
      paymentType: o.deliveryStreet || 'Unspecified',
    }
  }

  const fetchPhoneOrders = useCallback(async () => {
    if (document.visibilityState === 'hidden') return
    try {
      const data = await blink.db.orders.list({
        orderBy: { createdAt: 'desc' },
      }) as OrderData[]

      const filtered = data
        .filter(o => o.paymentMethod === 'phone')
        .map(mapToPhoneOrder)

      if (mountedRef.current) setPhoneOrders(filtered)
    } catch (err: unknown) {
      if (mountedRef.current) {
        const code = (err as { code?: string })?.code ?? ''
        if (code !== 'NETWORK_ERROR' && !code.startsWith('HTTP 4')) {
          console.error('Failed to fetch phone orders', err)
        }
      }
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPhoneOrders()
    const interval = setInterval(fetchPhoneOrders, 15000)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchPhoneOrders() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchPhoneOrders])

  const createPhoneOrder = async (order: Omit<PhoneOrderData, 'id' | 'createdAt' | 'isMade' | 'isPickedUp' | 'isPaid' | 'orderDate'> & { orderDate?: string; paymentType?: string }) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0]
      const newOrder = await blink.db.orders.create({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.readyTime || '', // Store readyTime in customerEmail
        totalPrice: order.amountPaid || 0,
        pizzas: order.pizzas,
        deliveryAddress: order.notes || '', // Notes saved in deliveryAddress per memory/rules
        deliveryStreet: order.paymentType || 'Unspecified', // Store paymentType in deliveryStreet
        paymentMethod: 'phone',
        orderDate: order.orderDate || todayStr,
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
      await fetchPhoneOrders()
      return mapToPhoneOrder(newOrder as OrderData)
    } catch (err) {
      console.error('Failed to create phone order', err)
      throw err
    }
  }

  const updatePhoneOrder = async (
    id: string,
    updates: Partial<Omit<PhoneOrderData, 'id' | 'createdAt'>>
  ) => {
    try {
      const current = phoneOrders.find(o => o.id === id)
      if (!current) return

      const customerName = updates.customerName !== undefined ? updates.customerName : current.customerName
      const customerPhone = updates.customerPhone !== undefined ? updates.customerPhone : current.customerPhone
      const amountPaid = updates.amountPaid !== undefined ? updates.amountPaid : current.amountPaid
      const pizzas = updates.pizzas !== undefined ? updates.pizzas : current.pizzas
      const notes = updates.notes !== undefined ? updates.notes : current.notes
      const readyTime = updates.readyTime !== undefined ? updates.readyTime : current.readyTime
      const orderDate = updates.orderDate !== undefined ? updates.orderDate : current.orderDate
      const paymentType = updates.paymentType !== undefined ? updates.paymentType : current.paymentType

      const isMade = updates.isMade !== undefined ? updates.isMade : current.isMade
      const isPickedUp = updates.isPickedUp !== undefined ? updates.isPickedUp : current.isPickedUp
      const isPaid = updates.isPaid !== undefined ? updates.isPaid : current.isPaid

      const tokens = []
      if (isMade) tokens.push('made')
      if (isPickedUp) tokens.push('completed')
      if (isPaid) tokens.push('paid')

      const statusStr = tokens.length > 0 ? tokens.join('-') : 'pending'

      // Optimistic update
      setPhoneOrders(prev =>
        prev.map(o => (o.id === id ? {
          ...o,
          customerName,
          customerPhone,
          amountPaid,
          pizzas,
          notes,
          readyTime,
          isMade,
          isPickedUp,
          isPaid,
          orderDate,
          paymentType,
        } : o))
      )

      await blink.db.orders.update(id, {
        customerName,
        customerPhone,
        totalPrice: amountPaid || 0,
        pizzas,
        deliveryAddress: notes || '',
        customerEmail: readyTime || '',
        deliveryStreet: paymentType || 'Unspecified',
        status: statusStr,
        orderDate,
      })
      await fetchPhoneOrders()
    } catch (err) {
      console.error('Failed to update phone order', err)
      await fetchPhoneOrders()
      throw err
    }
  }

  const updatePhoneOrderStatus = async (
    id: string,
    updates: Partial<Pick<PhoneOrderData, 'isMade' | 'isPickedUp' | 'isPaid' | 'notes' | 'paymentType'>>
  ) => {
    return updatePhoneOrder(id, updates)
  }

  const deletePhoneOrder = async (id: string) => {
    try {
      // Optimistic update
      setPhoneOrders(prev => prev.filter(o => o.id !== id))
      await blink.db.orders.delete(id)
      await fetchPhoneOrders()
    } catch (err) {
      console.error('Failed to delete phone order', err)
      await fetchPhoneOrders()
      throw err
    }
  }

  return {
    phoneOrders,
    loading,
    refetch: fetchPhoneOrders,
    createPhoneOrder,
    updatePhoneOrder,
    updatePhoneOrderStatus,
    deletePhoneOrder,
  }
}
