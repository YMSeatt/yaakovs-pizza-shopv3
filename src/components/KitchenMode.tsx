import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Clock,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Check,
  Package,
  Phone,
  Pizza,
  FileText,
  RefreshCw,
  ShoppingBag,
  Truck,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Search
} from 'lucide-react'
import { blink } from '../lib/blink'
import { EXTRA_TOPPINGS, isDeliverySlot } from '../types/pizza'
import type { OrderData } from '../types/pizza'

// Types
interface KitchenPizza {
  type: string
  toppings: string[]
  comments?: string
}

interface KitchenOrder {
  id: string // "${orderId}_${pizzaIndex}"
  orderId: string
  customerName: string
  customerPhone: string
  orderDate: string
  pizza: KitchenPizza
  pizzaIndex: number
  totalPizzas: number
  timeSlot: string
  notes?: string
  isPhone: boolean
  createdAt: string
  kitchenStatus: 'not_started' | 'topped' | 'in_oven' | 'completed'
  completedAt?: string
  originalOrder: OrderData
}

// Extractor helper for customer's last name
function extractLastName(fullName: string): string {
  if (!fullName) return ''
  const parts = fullName.trim().split(/\s+/)
  if (parts.length <= 1) return fullName
  // Return the last part, converting to uppercase
  return parts[parts.length - 1].toUpperCase()
}

// Parse timeslot helper
function parseTimeSlotToMinutes(timeSlot: string): number {
  if (!timeSlot) return 9999
  const lower = timeSlot.toLowerCase()
  const isMmscOrMercer = lower.includes('mmsc') || lower.includes('mercer')

  // Try to find an hour and minute
  const timeMatch = timeSlot.match(/(\d+):(\d+)/)
  let minutes = 9999

  if (timeMatch) {
    let h = parseInt(timeMatch[1])
    const m = parseInt(timeMatch[2])

    // Detect if PM or AM is explicitly present in the string
    const ampmMatch = timeSlot.match(/(AM|PM)/i)
    if (ampmMatch) {
      const ampm = ampmMatch[1].toUpperCase()
      if (ampm === 'PM' && h !== 12) h += 12
      if (ampm === 'AM' && h === 12) h = 0
    } else {
      // No explicit AM/PM. Fallback to PM for afternoon/evening slots (1 to 11)
      if (h < 12) {
        h += 12
      }
    }
    minutes = h * 60 + m
  } else if (lower.includes('asap')) {
    minutes = 0
  }

  // Prioritize MMSC or Mercer Island to the very top by shifting into negative space.
  // This keeps chronological sorting among them, but places them before standard ASAP/PM orders.
  if (isMmscOrMercer) {
    return minutes - 20000
  }

  return minutes
}

function formatHeaderDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
  })
}

interface KitchenModeProps {
  settings: Record<string, string>
  onClose: () => void
}

export function KitchenMode({ settings, onClose }: KitchenModeProps) {
  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [showToppedSummary, setShowToppedSummary] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [showIngredientsDropdown, setShowIngredientsDropdown] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [serviceFilter, setServiceFilter] = useState<'all' | 'pickup' | 'delivery' | 'mmsc' | 'mercer'>('all')
  const [showDateDropdown, setShowDateDropdown] = useState(false)
  const [showServiceDropdown, setShowServiceDropdown] = useState(false)
  const [prepParBaked, setPrepParBaked] = useState<Record<string, number>>({})
  const [prepSauced, setPrepSauced] = useState<Record<string, number>>({})
  const [prepCheesed, setPrepCheesed] = useState<Record<string, number>>({})

  const getTodayStr = () => {
    const d = new Date()
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const r = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${r}`
  }

  const todayStr = getTodayStr()

  useEffect(() => {
    if (!selectedDate) {
      const today = getTodayStr()
      const uniqueDates = Array.from(new Set(orders.map(o => o.orderDate))).filter(Boolean).sort()
      if (uniqueDates.includes(today)) {
        setSelectedDate(today)
      } else if (uniqueDates.length > 0) {
        setSelectedDate(uniqueDates[0])
      } else {
        setSelectedDate(today)
      }
    }
  }, [orders, selectedDate])

  // Dynamic ticking time
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Combined fetch of standard and phone orders
  const fetchKitchenData = useCallback(async () => {
    try {
      const allOrders = await blink.db.orders.list({
        orderBy: { createdAt: 'desc' },
      }) as OrderData[]

      // Fetch site settings to get order notes fallbacks AND kitchen statuses
      let settingsData: any[] = []
      try {
        settingsData = await blink.db.siteSettings.list() as any[]
      } catch (err) {
        console.error('Failed to fetch site settings for kitchen mode', err)
      }

      const notesMap: Record<string, string> = {}
      const kitchenStatusMap: Record<string, string> = {}
      const kitchenCompletedAtMap: Record<string, string> = {}
      const parBakedMap: Record<string, number> = {}
      const saucedMap: Record<string, number> = {}
      const cheesedMap: Record<string, number> = {}

      for (const row of settingsData) {
        if (row.settingKey) {
          if (row.settingKey.startsWith('order_notes_')) {
            const key = row.settingKey.replace('order_notes_', '')
            notesMap[key] = row.settingValue
          } else if (row.settingKey.startsWith('kitchen_status_')) {
            const key = row.settingKey.replace('kitchen_status_', '')
            kitchenStatusMap[key] = row.settingValue
            if (row.settingValue === 'completed') {
              kitchenCompletedAtMap[key] = row.updatedAt || row.createdAt || ''
            }
          } else if (row.settingKey.startsWith('prep_par_baked_')) {
            const dateStr = row.settingKey.replace('prep_par_baked_', '')
            parBakedMap[dateStr] = parseInt(row.settingValue, 10) || 0
          } else if (row.settingKey.startsWith('prep_sauced_')) {
            const dateStr = row.settingKey.replace('prep_sauced_', '')
            saucedMap[dateStr] = parseInt(row.settingValue, 10) || 0
          } else if (row.settingKey.startsWith('prep_cheesed_')) {
            const dateStr = row.settingKey.replace('prep_cheesed_', '')
            cheesedMap[dateStr] = parseInt(row.settingValue, 10) || 0
          }
        }
      }

      // Filter and normalize orders into separate pizza cards
      const normalized: KitchenOrder[] = []

      allOrders.forEach(o => {
        const isPhone = o.paymentMethod === 'phone'
        let parsedPizzas: KitchenPizza[] = []
        let timeSlot = ''
        let notes = ''

        try {
          if (isPhone) {
            const temp = JSON.parse(o.pizzas || "[]")
            parsedPizzas = temp.map((p: any) => ({
              type: p.type || "",
              toppings: p.toppings || [],
              comments: p.comments || ""
            }))
            timeSlot = o.customerEmail || '' // readyTime is stored in customerEmail
            notes = o.deliveryAddress || '' // notes for phone orders are stored in deliveryAddress
          } else {
            const temp = JSON.parse(o.pizzas || '[]')
            parsedPizzas = temp.map((p: any) => ({
              type: p.type || '',
              toppings: (p.toppings || []).map((t: string) => {
                const meta = EXTRA_TOPPINGS.find(x => x.id === t)
                return meta ? meta.label : t
              }),
              comments: p.comments || ''
            }))
            timeSlot = temp[0]?.timeSlot || ''
            notes = notesMap[o.id] || o.notes || ''
          }
        } catch (err) {
          console.error('Failed to parse pizzas for kitchen order', err)
        }

        parsedPizzas.forEach((pizza, pizzaIndex) => {
          // Retrieve or default kitchen status
          // First check: per-pizza status
          let kitchenStatus = kitchenStatusMap[`${o.id}_${pizzaIndex}`]
          let completedAt = kitchenCompletedAtMap[`${o.id}_${pizzaIndex}`]
          if (!kitchenStatus) {
            // Second check: order-level status (backward compatibility)
            kitchenStatus = kitchenStatusMap[o.id]
            completedAt = kitchenCompletedAtMap[o.id]
          }
          if (!kitchenStatus) {
            // Fallback based on standard order status
            const tokens = (o.status || '').split('-')
            if (tokens.includes('completed') || tokens.includes('made')) {
              kitchenStatus = 'completed'
            } else {
              kitchenStatus = 'not_started'
            }
          }

          normalized.push({
            id: `${o.id}_${pizzaIndex}`,
            orderId: o.id,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            orderDate: o.orderDate,
            pizza,
            pizzaIndex,
            totalPizzas: parsedPizzas.length,
            timeSlot,
            notes,
            isPhone,
            createdAt: o.createdAt,
            kitchenStatus: kitchenStatus as 'not_started' | 'topped' | 'in_oven' | 'completed',
            completedAt: completedAt || o.createdAt,
            originalOrder: o,
          })
        })
      })

      setOrders(normalized)
      setPrepParBaked(parBakedMap)
      setPrepSauced(saucedMap)
      setPrepCheesed(cheesedMap)
    } catch (err) {
      console.error('Failed to fetch kitchen orders', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load and interval updates
  useEffect(() => {
    fetchKitchenData()
    const interval = setInterval(fetchKitchenData, 10000) // Poll every 10 seconds
    return () => clearInterval(interval)
  }, [fetchKitchenData])

  const togglePickedUp = async (order: KitchenOrder) => {
    const isCurrentlyPickedUp = (order.originalOrder.status || '').split('-').includes('completed')
    const nextPickedUp = !isCurrentlyPickedUp

    const isDelivery = order.timeSlot && isDeliverySlot(order.timeSlot)

    // Gather target order IDs that need to be updated
    const targetOrderIds = new Set<string>()
    if (isDelivery) {
      orders.forEach(o => {
        if (o.orderDate === order.orderDate && o.timeSlot === order.timeSlot) {
          targetOrderIds.add(o.orderId)
        }
      })
    } else {
      targetOrderIds.add(order.orderId)
    }

    // Optimistically update the UI for all matching orderIds
    const updatedOrders = orders.map(o => {
      if (targetOrderIds.has(o.orderId)) {
        const oTokens = (o.originalOrder.status || '').split('-').filter(Boolean)
        let nextTokens = [...oTokens]
        if (nextPickedUp) {
          if (!nextTokens.includes('completed')) nextTokens.push('completed')
        } else {
          nextTokens = nextTokens.filter(t => t !== 'completed')
        }
        const nextStatusStr = nextTokens.length > 0 ? nextTokens.join('-') : 'pending'
        return {
          ...o,
          originalOrder: {
            ...o.originalOrder,
            status: nextStatusStr
          }
        }
      }
      return o
    })
    setOrders(updatedOrders)

    try {
      const updatePromises = Array.from(targetOrderIds).map(async (orderId) => {
        const foundCard = orders.find(o => o.orderId === orderId)
        if (!foundCard) return

        const o = foundCard.originalOrder
        const currentTokens = (o.status || '').split('-').filter(Boolean)
        let nextTokens = [...currentTokens]

        if (nextPickedUp) {
          if (!nextTokens.includes('completed')) {
            nextTokens.push('completed')
          }
        } else {
          nextTokens = nextTokens.filter(t => t !== 'completed')
        }

        const nextStatusStr = nextTokens.length > 0 ? nextTokens.join('-') : 'pending'
        await blink.db.orders.update(orderId, {
          status: nextStatusStr
        })
      })

      await Promise.all(updatePromises)
    } catch (err) {
      console.error('Failed to update order picked up status on backend', err)
      fetchKitchenData()
    }
  }

  // Update preparation count for a stage
  const updatePrepCount = async (
    dateStr: string,
    stage: 'par_baked' | 'sauced' | 'cheesed',
    delta: number
  ) => {
    if (!dateStr) return

    let currentVal = 0
    if (stage === 'par_baked') {
      currentVal = prepParBaked[dateStr] || 0
    } else if (stage === 'sauced') {
      currentVal = prepSauced[dateStr] || 0
    } else if (stage === 'cheesed') {
      currentVal = prepCheesed[dateStr] || 0
    }

    const nextVal = Math.max(0, currentVal + delta)

    // Optimistically update UI
    if (stage === 'par_baked') {
      setPrepParBaked(prev => ({ ...prev, [dateStr]: nextVal }))
    } else if (stage === 'sauced') {
      setPrepSauced(prev => ({ ...prev, [dateStr]: nextVal }))
    } else if (stage === 'cheesed') {
      setPrepCheesed(prev => ({ ...prev, [dateStr]: nextVal }))
    }

    try {
      const settingKey = `prep_${stage}_${dateStr}`
      const idSetting = `setting_${settingKey}`
      await blink.db.siteSettings.upsert({
        id: idSetting,
        settingKey,
        settingValue: String(nextVal),
        updatedAt: new Date().toISOString(),
      })

      // Pipeline physical transition decrementing logic
      if (stage === 'sauced' && delta === 1) {
        const parBakedAvail = prepParBaked[dateStr] || 0
        if (parBakedAvail > 0) {
          await updatePrepCount(dateStr, 'par_baked', -1)
        }
      } else if (stage === 'cheesed' && delta === 1) {
        const saucedAvail = prepSauced[dateStr] || 0
        if (saucedAvail > 0) {
          await updatePrepCount(dateStr, 'sauced', -1)
        }
      }
    } catch (err) {
      console.error('Failed to update prep count in siteSettings:', err)
      fetchKitchenData()
    }
  }

  // Move an order's pizza to a next/previous status
  const updateKitchenStatus = async (
    orderId: string,
    pizzaIndex: number,
    nextStatus: 'not_started' | 'topped' | 'in_oven' | 'completed'
  ) => {
    // If advancing to topped, decrement Cheesed/Sauced count automatically
    if (nextStatus === 'topped') {
      const pizzaCard = orders.find(o => o.orderId === orderId && o.pizzaIndex === pizzaIndex)
      if (pizzaCard) {
        const dStr = pizzaCard.orderDate
        if (dStr) {
          const currentCheesed = prepCheesed[dStr] || 0
          const currentSauced = prepSauced[dStr] || 0
          if (currentCheesed > 0) {
            await updatePrepCount(dStr, 'cheesed', -1)
          } else if (currentSauced > 0) {
            await updatePrepCount(dStr, 'sauced', -1)
          }
        }
      }
    }
    const updatedOrders = orders.map(o =>
      o.orderId === orderId && o.pizzaIndex === pizzaIndex
        ? { ...o, kitchenStatus: nextStatus }
        : o
    )
    setOrders(updatedOrders)

    try {
      // 1. Save state prefix in siteSettings table
      const settingKey = `kitchen_status_${orderId}_${pizzaIndex}`
      const idSetting = `setting_${settingKey}`
      await blink.db.siteSettings.upsert({
        id: idSetting,
        settingKey,
        settingValue: nextStatus,
        updatedAt: new Date().toISOString(),
      })

      // 2. Dual-write to standard order status to sync the main board
      const siblingPizzaCards = updatedOrders.filter(o => o.orderId === orderId)
      const allCompleted = siblingPizzaCards.every(p => p.kitchenStatus === 'completed')
      const parentPizzaCard = siblingPizzaCards.find(p => p.orderId === orderId)
      if (parentPizzaCard) {
        const o = parentPizzaCard.originalOrder
        const currentTokens = (o.status || '').split('-').filter(Boolean)
        let nextTokens = [...currentTokens]

        if (allCompleted) {
          if (!nextTokens.includes('made')) {
            nextTokens.push('made')
          }
        } else {
          nextTokens = nextTokens.filter(t => t !== 'made')
        }

        const nextStatusStr = nextTokens.length > 0 ? nextTokens.join('-') : 'pending'
        await blink.db.orders.update(orderId, {
          status: nextStatusStr
        })
      }
    } catch (err) {
      console.error('Failed to update kitchen status on backend', err)
      // Revert on error
      fetchKitchenData()
    }
  }

  // Grouping orders/pizzas by column with sorting by time slot
  const sortCards = (cards: KitchenOrder[]) => {
    return [...cards].sort((a, b) => {
      const timeA = parseTimeSlotToMinutes(a.timeSlot)
      const timeB = parseTimeSlotToMinutes(b.timeSlot)
      if (timeA !== timeB) return timeA - timeB
      return a.createdAt.localeCompare(b.createdAt)
    })
  }

  const sortCompletedCards = (cards: KitchenOrder[]) => {
    return [...cards].sort((a, b) => {
      const aPickedUp = (a.originalOrder.status || '').split('-').includes('completed')
      const bPickedUp = (b.originalOrder.status || '').split('-').includes('completed')

      // 1. Un-picked-up orders should be at the top, picked-up pushed to the bottom
      if (aPickedUp !== bPickedUp) {
        return aPickedUp ? 1 : -1
      }

      // 2. Sort by orderDate ascending
      const dateA = a.orderDate || ''
      const dateB = b.orderDate || ''
      if (dateA !== dateB) {
        return dateA.localeCompare(dateB)
      }

      // 3. Sort by timeSlot chronological
      const timeA = parseTimeSlotToMinutes(a.timeSlot)
      const timeB = parseTimeSlotToMinutes(b.timeSlot)
      if (timeA !== timeB) {
        return timeA - timeB
      }

      // 4. Sort by time marked completed (completedAt) descending
      const compA = a.completedAt || ''
      const compB = b.completedAt || ''
      return compB.localeCompare(compA)
    })
  }

  const uniqueDates = Array.from(new Set(orders.map(o => o.orderDate))).filter(Boolean).sort()
  if (uniqueDates.length === 0) {
    uniqueDates.push(todayStr)
  }

  // 1. Filter by selected date
  let dayOrders = orders.filter(o => o.orderDate === selectedDate)

  // 2. Filter by service type ('all' | 'pickup' | 'delivery' | 'mmsc' | 'mercer')
  if (serviceFilter === 'pickup') {
    dayOrders = dayOrders.filter(o => {
      const ts = (o.timeSlot || '').toLowerCase()
      return !isDeliverySlot(o.timeSlot) && !ts.includes('mmsc') && !ts.includes('mercer')
    })
  } else if (serviceFilter === 'delivery') {
    dayOrders = dayOrders.filter(o => isDeliverySlot(o.timeSlot))
  } else if (serviceFilter === 'mmsc') {
    dayOrders = dayOrders.filter(o => (o.timeSlot || '').toLowerCase().includes('mmsc'))
  } else if (serviceFilter === 'mercer') {
    dayOrders = dayOrders.filter(o => (o.timeSlot || '').toLowerCase().includes('mercer'))
  }

  // 3. Filter by search query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim()
    dayOrders = dayOrders.filter(o => {
      const pizzaType = (o.pizza?.type || '').toLowerCase()
      const comments = (o.pizza?.comments || '').toLowerCase()
      const toppings = (o.pizza?.toppings || []).map(t => t.toLowerCase()).join(' ')
      const customerName = (o.customerName || '').toLowerCase()
      const customerPhone = (o.customerPhone || '').toLowerCase()
      const timeSlot = (o.timeSlot || '').toLowerCase()
      const notes = (o.notes || '').toLowerCase()

      return (
        customerName.includes(q) ||
        customerPhone.includes(q) ||
        pizzaType.includes(q) ||
        comments.includes(q) ||
        toppings.includes(q) ||
        timeSlot.includes(q) ||
        notes.includes(q)
      )
    })
  }

  const notStartedOrders = sortCards(dayOrders.filter(o => o.kitchenStatus === 'not_started'))
  const toppedOrders = sortCards(dayOrders.filter(o => o.kitchenStatus === 'topped'))
  const inOvenOrders = sortCards(dayOrders.filter(o => o.kitchenStatus === 'in_oven'))
  const completedOrders = sortCompletedCards(dayOrders.filter(o => o.kitchenStatus === 'completed'))

  // Filter pizzas based on show_only_remaining_ingredients setting
  const showOnlyRemaining = settings?.show_only_remaining_ingredients === 'true'
  const showInToppedOnly = settings?.show_ingredients_in_topped_only === 'true'
  const ingredientSourcePizzas = showOnlyRemaining
    ? dayOrders.filter(o => o.kitchenStatus === 'not_started')
    : dayOrders

  // Calculate toppings summary - for the day and not all time
  const ingredientCounts: Record<string, number> = {}
  ingredientSourcePizzas.forEach(card => {
    const p = card.pizza
    if (!p) return

    const pizzaType = (p.type || '').toLowerCase()
    if (pizzaType === 'hawaiian') {
      ingredientCounts['Pineapple'] = (ingredientCounts['Pineapple'] || 0) + 1
      ingredientCounts['Jalapeños'] = (ingredientCounts['Jalapeños'] || 0) + 1
    } else if (pizzaType === 'veggie') {
      ingredientCounts['Tomatoes'] = (ingredientCounts['Tomatoes'] || 0) + 1
      ingredientCounts['Green Peppers'] = (ingredientCounts['Green Peppers'] || 0) + 1
      ingredientCounts['Onions'] = (ingredientCounts['Onions'] || 0) + 1
      ingredientCounts['Mushrooms'] = (ingredientCounts['Mushrooms'] || 0) + 1
      ingredientCounts['Extra Cheese'] = (ingredientCounts['Extra Cheese'] || 0) + 1
    } else if (pizzaType === 'italiano') {
      ingredientCounts['Tomatoes'] = (ingredientCounts['Tomatoes'] || 0) + 1
      ingredientCounts['Mushrooms'] = (ingredientCounts['Mushrooms'] || 0) + 1
      ingredientCounts['Roasted Garlic'] = (ingredientCounts['Roasted Garlic'] || 0) + 1
    }

    if (p.toppings && Array.isArray(p.toppings)) {
      for (const t of p.toppings) {
        const toppingMeta = EXTRA_TOPPINGS.find(x => x.id === t || x.label === t)
        const label = toppingMeta ? toppingMeta.label : t
        ingredientCounts[label] = (ingredientCounts[label] || 0) + 1
      }
    }
  })

  const sortedIngredients = Object.entries(ingredientCounts).sort((a, b) => b[1] - a[1])
  const totalPizzasCount = ingredientSourcePizzas.length

  const formatIngredientCount = (count: number, ingredient: string, isFirst: boolean) => {
    const lowerIng = ingredient.toLowerCase()
    if (isFirst) {
      return `${count} ${count === 1 ? 'order' : 'orders'} with ${lowerIng}`
    } else {
      return `${count} with ${lowerIng}`
    }
  }

  const isLiquidGlass = settings?.enable_liquid_glass !== 'false'

  // Helper to render single pizza card
  const renderCard = (order: KitchenOrder) => {
    const lastName = extractLastName(order.customerName)
    const showBoxerBox = order.kitchenStatus === 'in_oven'

    const stepUp = () => {
      if (order.kitchenStatus === 'not_started') updateKitchenStatus(order.orderId, order.pizzaIndex, 'topped')
      else if (order.kitchenStatus === 'topped') updateKitchenStatus(order.orderId, order.pizzaIndex, 'in_oven')
      else if (order.kitchenStatus === 'in_oven') updateKitchenStatus(order.orderId, order.pizzaIndex, 'completed')
    }

    const stepDown = () => {
      if (order.kitchenStatus === 'topped') updateKitchenStatus(order.orderId, order.pizzaIndex, 'not_started')
      else if (order.kitchenStatus === 'in_oven') updateKitchenStatus(order.orderId, order.pizzaIndex, 'topped')
      else if (order.kitchenStatus === 'completed') updateKitchenStatus(order.orderId, order.pizzaIndex, 'in_oven')
    }

    const boxLabel = order.totalPizzas > 1
      ? `📦 WRITE ON BOX: ${lastName} (${order.pizzaIndex + 1}/${order.totalPizzas})`
      : `📦 WRITE ON BOX: ${lastName}`

    const p = order.pizza

    const isPickedUp = (order.originalOrder.status || '').split('-').includes('completed')
    const isCardGrayedOut = order.kitchenStatus === 'completed' && isPickedUp

    // Urgency & Late calculation
    const slotMinutes = parseTimeSlotToMinutes(order.timeSlot)
    const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
    const isAsap = (order.timeSlot || '').toLowerCase().includes('asap')

    let urgencyStatus: 'normal' | 'urgent' | 'late' = 'normal'
    if (order.kitchenStatus !== 'completed') {
      if (isAsap) {
        urgencyStatus = 'urgent'
      } else if (slotMinutes !== 9999) {
        if (slotMinutes < nowMinutes) {
          urgencyStatus = 'late'
        } else if (slotMinutes - nowMinutes <= 30) {
          urgencyStatus = 'urgent'
        }
      }
    }

    if (!isLiquidGlass) {
      let cardExtraClasses = ''
      if (isCardGrayedOut) {
        cardExtraClasses = 'opacity-40 bg-muted/40 border-border/40 shadow-none'
      } else if (urgencyStatus === 'late') {
        cardExtraClasses = 'border-destructive/80 shadow-md shadow-destructive/10 animate-pulse bg-destructive/5'
      } else if (urgencyStatus === 'urgent') {
        cardExtraClasses = 'border-amber-500/80 shadow-md shadow-amber-500/10 bg-amber-500/5'
      } else {
        cardExtraClasses = 'hover:border-primary/50 transform hover:-translate-y-0.5'
      }

      return (
        <div
          key={order.id}
          className={`bg-card border border-border/80 rounded-xl p-4 shadow-sm space-y-3 transition-all duration-300 text-left flex flex-col justify-between ${cardExtraClasses}`}
        >
          <div className="space-y-2">
            {/* Card Header */}
            <div className="flex justify-between items-start gap-1">
              <div>
                <h4 className="font-extrabold text-foreground text-sm flex items-center gap-1.5 leading-tight">
                  {order.customerName}
                  {order.isPhone && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wider flex items-center gap-0.5">
                      <Phone size={8} /> Phone
                    </span>
                  )}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">{order.customerPhone}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                {order.timeSlot && (
                  <span className="text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-md whitespace-nowrap shadow-sm font-sans">
                    {order.timeSlot}
                  </span>
                )}
                {urgencyStatus === 'late' && (
                  <span className="text-[9px] font-black bg-red-600 text-white px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                    🚨 LATE
                  </span>
                )}
                {urgencyStatus === 'urgent' && (
                  <span className="text-[9px] font-black bg-amber-50 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                    ⚠️ URGENT
                  </span>
                )}
              </div>
            </div>

            {/* Boxer High Visibility Info */}
            {showBoxerBox && (
              <div className="bg-amber-500 text-amber-950 font-black px-3 py-2 rounded-lg text-center text-xs tracking-wide shadow-sm border border-amber-600 animate-pulse">
                {boxLabel}
              </div>
            )}

            {/* Pizza details */}
            <div className="space-y-2 border-t border-border/40 pt-2">
              <div className="bg-muted/30 rounded-lg p-2.5 border border-border/30 text-xs">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <div className="flex items-center gap-1.5">
                    <Pizza size={12} className="text-primary shrink-0" />
                    <span>{p.type}</span>
                  </div>
                  {order.totalPizzas > 1 && (
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                      {order.pizzaIndex + 1} of {order.totalPizzas}
                    </span>
                  )}
                </div>
                {p.toppings.length > 0 && (
                  <p className="text-muted-foreground text-[11px] mt-1 pl-4 leading-normal font-medium">
                    +{p.toppings.join(', ')}
                  </p>
                )}
                {p.comments && (
                  <p className="text-primary font-semibold text-[11px] mt-1.5 pl-4 leading-normal italic bg-primary/5 p-1 rounded">
                    💬 "{p.comments}"
                  </p>
                )}
              </div>
            </div>

            {/* Callout box for order level notes */}
            {order.notes && (
              <div className="bg-amber-50/50 border border-amber-200/50 rounded-lg p-2.5 text-xs text-amber-900 leading-normal flex items-start gap-1.5 font-medium">
                <FileText size={13} className="text-amber-600 mt-0.5 shrink-0" />
                <p className="whitespace-pre-wrap">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between border-t border-border/40 pt-2.5 mt-2 gap-2">
            {order.kitchenStatus !== 'not_started' ? (
              <button
                onClick={stepDown}
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:bg-muted hover:text-foreground font-semibold active:scale-95 transition-all shadow-sm"
                title="Undo status advance"
              >
                <RotateCcw size={12} />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {order.kitchenStatus !== 'completed' ? (
              <button
                onClick={stepUp}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs hover:bg-primary/95 font-bold active:scale-95 transition-all shadow-md ml-auto"
              >
                <span>{order.kitchenStatus === 'in_oven' ? 'Complete' : 'Advance'}</span>
                <ArrowRight size={13} />
              </button>
            ) : (
              <label className="flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2.5 py-1 rounded-lg cursor-pointer select-none transition-all ml-auto">
                <input
                  type="checkbox"
                  checked={isPickedUp}
                  onChange={() => togglePickedUp(order)}
                  className="w-3.5 h-3.5 rounded border-green-300 text-green-600 focus:ring-green-500 cursor-pointer"
                />
                <span>Picked Up</span>
              </label>
            )}
          </div>
        </div>
      )
    }

    let cardExtraClasses = ''
    if (isCardGrayedOut) {
      cardExtraClasses = 'opacity-65 grayscale saturate-50 bg-slate-100/30'
    } else if (urgencyStatus === 'late') {
      cardExtraClasses = 'border-rose-300/80 shadow-lg shadow-rose-500/10 bg-rose-50/70 animate-pulse'
    } else if (urgencyStatus === 'urgent') {
      cardExtraClasses = 'border-amber-300/80 shadow-lg shadow-amber-500/10 bg-amber-50/70'
    } else {
      cardExtraClasses = ''
    }

    return (
      <motion.div
        key={order.id}
        layout
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: -12, transition: { duration: 0.22, ease: "easeInOut" } }}
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.45}
        dragTransition={{ bounceStiffness: 400, bounceDamping: 10 }}
        whileHover={{ scale: 1.02, y: -2, transition: { type: "spring", stiffness: 400, damping: 12 } }}
        whileDrag={{
          scale: 1.06,
          rotate: [0, -2, 2, 0],
          filter: "brightness(1.03) saturate(105%)",
          cursor: "grabbing",
          zIndex: 50,
        }}
        style={{ touchAction: 'none' }}
        transition={{ type: "spring", stiffness: 350, damping: 15 }}
        className={`glass-card-liquid p-5 space-y-4 text-left flex flex-col justify-between cursor-grab ${cardExtraClasses}`}
      >
        <div className="space-y-4 relative z-10 pointer-events-none select-none">
          {/* Card Header Metadata Row */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {order.timeSlot && (
              <span className="text-[10px] font-black bg-slate-800/90 text-white border border-white/25 px-2.5 py-0.5 rounded-lg whitespace-nowrap shadow-sm font-mono tracking-wide">
                {order.timeSlot}
              </span>
            )}
            {order.isPhone && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-blue-100/85 text-blue-800 border border-blue-200/60 uppercase tracking-widest flex items-center gap-0.5 shadow-sm">
                <Phone size={8} /> Phone
              </span>
            )}
            {urgencyStatus === 'late' && (
              <span className="text-[9px] font-black bg-rose-600/90 text-white px-2.5 py-0.5 rounded-full uppercase tracking-wider animate-pulse border border-rose-500/40 glow-text-rose shadow-md">
                🚨 LATE
              </span>
            )}
            {urgencyStatus === 'urgent' && (
              <span className="text-[9px] font-black bg-amber-500/90 text-white px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-amber-400/40 glow-text-amber shadow-md">
                ⚠️ URGENT
              </span>
            )}
          </div>

          {/* Customer Details Row */}
          <div>
            <h4 className="font-extrabold text-slate-900/90 text-base leading-tight tracking-wide truncate" title={order.customerName}>
              {order.customerName}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 font-medium tracking-normal">{order.customerPhone}</p>
          </div>

          {/* Boxer High Visibility Info */}
          {showBoxerBox && (
            <div className="bg-amber-500/95 text-amber-950 font-extrabold px-3 py-1.5 rounded-xl text-center text-xs tracking-wide shadow-md border border-amber-400 animate-pulse relative overflow-hidden">
              <span className="relative z-10">{boxLabel}</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2.5s_infinite]" />
            </div>
          )}

          {/* Pizza details */}
          <div className="space-y-1.5 border-t border-slate-200/60 pt-2.5">
            <div className="bg-slate-50/15 rounded-xl p-2.5 border border-slate-200/20 text-xs">
              <div className="flex items-center justify-between font-extrabold text-slate-800">
                <div className="flex items-center gap-1.5">
                  <Pizza size={13} className="text-cyan-650 shrink-0 glow-text-cyan animate-[spin_8s_linear_infinite]" />
                  <span className="tracking-wide">{p.type}</span>
                </div>
                {order.totalPizzas > 1 && (
                  <span className="text-[10px] text-slate-650 bg-slate-200/60 border border-slate-300/40 px-2 py-0.5 rounded-full">
                    {order.pizzaIndex + 1} of {order.totalPizzas}
                  </span>
                )}
              </div>
              {p.toppings.length > 0 && (
                <p className="text-slate-600 text-[11px] mt-1 pl-4 leading-normal font-semibold">
                  +{p.toppings.join(', ')}
                </p>
              )}
              {p.comments && (
                <p className="text-cyan-800 font-bold text-[11px] mt-1.5 pl-3.5 leading-normal italic bg-cyan-50/70 border border-cyan-100 p-1.5 rounded-lg">
                  💬 "{p.comments}"
                </p>
              )}
            </div>
          </div>

          {/* Callout box for order level notes */}
          {order.notes && (
            <div className="bg-amber-500/8 border border-amber-500/15 rounded-xl p-2.5 text-xs text-amber-950 leading-normal flex items-start gap-1.5 font-semibold backdrop-blur-sm">
              <FileText size={13} className="text-amber-600 mt-0.5 shrink-0 glow-text-amber" />
              <p className="whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between border-t border-slate-200/60 pt-3 mt-1.5 gap-1.5 relative z-10 pointer-events-auto">
          {order.kitchenStatus !== 'not_started' ? (
            <motion.button
              onClick={stepDown}
              whileHover={{ scale: 1.08, rotate: -4 }}
              whileTap={{ scale: 0.92, rotate: 4 }}
              transition={{ type: "spring", stiffness: 500, damping: 10 }}
              className="glass-btn flex items-center justify-center gap-1 px-2.5 py-1 rounded-xl text-xs text-slate-700 hover:text-slate-900 font-semibold"
              title="Undo status advance"
            >
              <RotateCcw size={12} />
              <span>Back</span>
            </motion.button>
          ) : (
            <div />
          )}

          {order.kitchenStatus !== 'completed' ? (
            <motion.button
              onClick={stepUp}
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.96, y: 0.5 }}
              transition={{ type: "spring", stiffness: 500, damping: 10 }}
              className="glass-btn glass-btn-primary flex-1 flex items-center justify-center gap-1 px-3 py-1 rounded-xl text-xs font-black"
            >
              <span>{order.kitchenStatus === 'in_oven' ? 'Complete' : 'Advance'}</span>
              <ArrowRight size={13} />
            </motion.button>
          ) : (
            <motion.label
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.94, y: 0.5 }}
              transition={{ type: "spring", stiffness: 500, damping: 10 }}
              className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100/85 border border-emerald-200 px-2.5 py-1 rounded-xl cursor-pointer select-none transition-all ml-auto"
            >
              <input
                type="checkbox"
                checked={isPickedUp}
                onChange={() => togglePickedUp(order)}
                className="w-3.5 h-3.5 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer bg-white focus:ring-offset-0"
              />
              <span className="glow-text-emerald">Picked Up</span>
            </motion.label>
          )}
        </div>
      </motion.div>
    )
  }

  if (!isLiquidGlass) {
    return (
      <div className="fixed inset-0 w-screen h-screen z-50 bg-background flex flex-col select-none overflow-hidden animate-fade-in font-sans">
        {/* Header */}
        <header className="bg-primary text-primary-foreground px-6 py-3 flex flex-nowrap items-center justify-between gap-4 shadow-md shrink-0 border-b border-primary/20 select-none">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center border border-white/20 animate-pulse">
              <Pizza size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-wider uppercase">
                Kitchen Mode
              </h1>
              <p className="text-[10px] text-white/80 font-bold uppercase tracking-widest mt-0.5">
                Live Cooking Workflow Tracker
              </p>
            </div>
          </div>

          {/* Middle Group: Filters and Search */}
          <div className="flex flex-nowrap items-center gap-4 flex-1 justify-center px-2 min-w-0">
            {/* Service Filter Dropdown */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-1.5 shadow-inner shrink-0">
              {serviceFilter === 'pickup' && <ShoppingBag size={14} className="text-white shrink-0" />}
              {serviceFilter === 'delivery' && <Truck size={14} className="text-white shrink-0" />}
              {serviceFilter === 'mmsc' && <ShoppingBag size={14} className="text-white shrink-0" />}
              {serviceFilter === 'mercer' && <ShoppingBag size={14} className="text-white shrink-0" />}
              {serviceFilter === 'all' && <Pizza size={14} className="text-white shrink-0" />}
              <select
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value as any)}
                className="bg-transparent text-white font-extrabold text-xs md:text-sm border-none focus:outline-none cursor-pointer pr-1 select-none"
                style={{ colorScheme: 'dark' }}
              >
                <option value="all" className="text-foreground font-semibold">All Orders</option>
                <option value="pickup" className="text-foreground font-semibold">Pickups Only</option>
                <option value="delivery" className="text-foreground font-semibold">Deliveries Only</option>
                <option value="mmsc" className="text-foreground font-semibold">MMSC Pickups</option>
                <option value="mercer" className="text-foreground font-semibold">Mercer Island Pickups</option>
              </select>
            </div>

            {/* Search Input */}
            <div className="relative w-48 md:w-64 shrink min-w-[150px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/65" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, phone, pizza..."
                className="w-full rounded-xl border border-white/20 pl-9 pr-8 py-2 text-xs bg-white/10 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50 shadow-inner"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-0.5 rounded-full hover:bg-white/10 transition-all"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Right Group: Date, Clock & Actions */}
          <div className="flex flex-nowrap items-center gap-3 shrink-0">
            {/* Date Selector */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-1.5 shadow-inner">
              <CalendarDays size={16} className="text-white shrink-0" />
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white font-extrabold text-sm border-none focus:outline-none cursor-pointer pr-1 select-none"
                style={{ colorScheme: 'dark' }}
              >
                {uniqueDates.map(d => (
                  <option key={d} value={d} className="text-foreground font-semibold">
                    {formatHeaderDate(d)}
                  </option>
                ))}
              </select>
            </div>

            {/* dynamic date/time display */}
            <div className="text-center bg-white/10 border border-white/20 rounded-xl px-4 py-1.5 flex items-center gap-2 font-mono text-sm shadow-inner whitespace-nowrap text-white">
              <Clock size={15} />
              <span>
                {currentTime.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true
                })}
              </span>
            </div>

            {/* Refresh button */}
            <button
              onClick={() => {
                setLoading(true)
                fetchKitchenData()
              }}
              className="p-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 transition-all text-white shadow shrink-0"
              title="Force refresh"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            {/* Close button */}
            <button
              onClick={onClose}
              className="flex items-center gap-1 px-4 py-2 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95 shrink-0"
            >
              <X size={16} />
              <span>Close</span>
            </button>
          </div>
        </header>

        {/* Main Board Layout */}
        {loading && orders.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-muted/20">
            <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm font-semibold text-muted-foreground animate-pulse">Loading Kitchen Board...</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden bg-muted/10 p-4 space-y-4">
            {/* Collapsible Ingredient Prep Box */}
            {selectedDate && !showInToppedOnly && (
              <div className="shrink-0 text-left">
                <button
                  onClick={() => setShowIngredientsDropdown(!showIngredientsDropdown)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors"
                >
                  <span className="flex items-center gap-1.5 shrink-0">
                    <FileText size={14} className="text-amber-700 animate-pulse" />
                    {showOnlyRemaining ? 'Remaining' : 'Total'} Prep ({totalPizzasCount} {totalPizzasCount === 1 ? 'pizza' : 'pizzas'})
                  </span>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Par-Baked */}
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <span className="font-extrabold text-[10px] text-amber-700">Par-Baked:</span>
                      <div className="flex items-center gap-1 bg-white border border-amber-200 rounded-md p-0.5 shadow-sm text-foreground">
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'par_baked', -1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-extrabold text-[11px]">{prepParBaked[selectedDate] || 0}</span>
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'par_baked', 1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Sauced */}
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <span className="font-extrabold text-[10px] text-rose-700">Sauced:</span>
                      <div className="flex items-center gap-1 bg-white border border-amber-200 rounded-md p-0.5 shadow-sm text-foreground">
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'sauced', -1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-extrabold text-[11px]">{prepSauced[selectedDate] || 0}</span>
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'sauced', 1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Cheesed */}
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <span className="font-extrabold text-[10px] text-cyan-700">Cheesed:</span>
                      <div className="flex items-center gap-1 bg-white border border-amber-200 rounded-md p-0.5 shadow-sm text-foreground">
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'cheesed', -1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-extrabold text-[11px]">{prepCheesed[selectedDate] || 0}</span>
                        <button
                          onClick={() => updatePrepCount(selectedDate, 'cheesed', 1)}
                          className="w-4 h-4 flex items-center justify-center rounded hover:bg-muted-foreground/10 font-bold active:scale-90 transition-all"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {showIngredientsDropdown ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </div>
                </button>

                {showIngredientsDropdown && (
                  <div className="mt-2 p-3 bg-amber-50/30 border border-amber-100 rounded-xl text-xs animate-fade-in text-amber-900 shadow-sm max-h-48 overflow-y-auto">
                    {sortedIngredients.length === 0 ? (
                      <p className="text-xs text-amber-700/80 italic">No extra ingredients to prepare.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 font-medium">
                        {sortedIngredients.map(([ing, count], idx) => (
                          <div key={ing} className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>{formatIngredientCount(count, ing, idx === 0)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Board Grid */}
            <main className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 overflow-hidden">
              {/* 1. NOT STARTED COLUMN */}
              <section className="flex flex-col h-full bg-card/60 border border-border/60 rounded-2xl overflow-hidden shadow-inner">
                <header className="bg-muted px-4 py-3.5 border-b border-border flex justify-between items-center shrink-0">
                  <span className="font-black text-sm text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                    Not Started
                  </span>
                  <span className="text-xs font-black bg-slate-200 text-slate-800 px-2 py-0.5 rounded-full">
                    {notStartedOrders.length}
                  </span>
                </header>
                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin">
                  {notStartedOrders.length === 0 ? (
                    <div className="h-32 flex items-center justify-center border border-dashed border-border/60 rounded-xl">
                      <p className="text-xs text-muted-foreground italic">No pending orders</p>
                    </div>
                  ) : (
                    notStartedOrders.map(renderCard)
                  )}
                </div>
              </section>

              {/* 2. TOPPED COLUMN */}
              <section className="flex flex-col h-full bg-card/60 border border-border/60 rounded-2xl overflow-hidden shadow-inner">
                <header
                  onClick={() => setShowIngredientsDropdown(!showIngredientsDropdown)} // Toggles the dropdown inside the topped column
                  className="bg-amber-50 px-4 py-3.5 border-b border-amber-200/50 flex justify-between items-center shrink-0 cursor-pointer hover:bg-amber-100/70 transition-all select-none group"
                  title="Click to toggle toppings summary for the day"
                >
                  <span className="font-black text-sm text-amber-800 uppercase tracking-wider flex items-center gap-1.5 group-hover:text-amber-900">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                    Topped
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full group-hover:bg-amber-200">
                      {toppedOrders.length}
                    </span>
                    {showInToppedOnly && (
                      <span className="text-amber-600 group-hover:text-amber-800">
                        {showIngredientsDropdown ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                    )}
                  </div>
                </header>

                {showInToppedOnly && showIngredientsDropdown && (
                  <div className="shrink-0 p-3 bg-amber-50/50 border-b border-amber-200/50 text-xs animate-fade-in text-amber-900 shadow-sm max-h-48 overflow-y-auto">
                    {sortedIngredients.length === 0 ? (
                      <p className="text-xs text-amber-700/80 italic text-left">No extra ingredients to prepare.</p>
                    ) : (
                      <div className="space-y-1.5 font-semibold text-left">
                        {sortedIngredients.map(([ing, count], idx) => (
                          <div key={ing} className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>{formatIngredientCount(count, ing, idx === 0)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin">
                  {toppedOrders.length === 0 ? (
                    <div className="h-32 flex items-center justify-center border border-dashed border-border/60 rounded-xl">
                      <p className="text-xs text-muted-foreground italic">No topped pizzas yet</p>
                    </div>
                  ) : (
                    toppedOrders.map(renderCard)
                  )}
                </div>
              </section>

              {/* 3. IN OVEN COLUMN */}
              <section className="flex flex-col h-full bg-card/60 border border-border/60 rounded-2xl overflow-hidden shadow-inner">
                <header className="bg-orange-50 px-4 py-3.5 border-b border-orange-200/50 flex justify-between items-center shrink-0">
                  <span className="font-black text-sm text-orange-800 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                    In Oven
                  </span>
                  <span className="text-xs font-black bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full">
                    {inOvenOrders.length}
                  </span>
                </header>
                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin">
                  {inOvenOrders.length === 0 ? (
                    <div className="h-32 flex items-center justify-center border border-dashed border-border/60 rounded-xl">
                      <p className="text-xs text-muted-foreground italic">No pizzas in the oven</p>
                    </div>
                  ) : (
                    inOvenOrders.map(renderCard)
                  )}
                </div>
              </section>

              {/* 4. COMPLETED COLUMN */}
              <section className="flex flex-col h-full bg-card/60 border border-border/60 rounded-2xl overflow-hidden shadow-inner">
                <header className="bg-green-50 px-4 py-3.5 border-b border-green-200/50 flex justify-between items-center shrink-0">
                  <span className="font-black text-sm text-green-800 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    Completed
                  </span>
                  <span className="text-xs font-black bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                    {completedOrders.length}
                  </span>
                </header>
                <div className="flex-1 p-3 overflow-y-auto space-y-3 scrollbar-thin">
                  {completedOrders.length === 0 ? (
                    <div className="h-32 flex items-center justify-center border border-dashed border-border/60 rounded-xl">
                      <p className="text-xs text-muted-foreground italic">No completed orders</p>
                    </div>
                  ) : (
                    completedOrders.map(renderCard)
                  )}
                </div>
              </section>
            </main>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="fixed inset-0 w-screen h-screen z-50 flex flex-col select-none overflow-hidden animate-fade-in font-sans">
      {/* Moving Liquid Glass Backdrop */}
      <div className="liquid-glass-bg animate-fade-in">
        <div className="liquid-blob-1" />
        <div className="liquid-blob-2" />
        <div className="liquid-blob-3" />
        <div className="liquid-blob-aqua" />
      </div>

      {/* Header */}
      <header className="glass-container text-slate-800 px-6 py-5 flex flex-nowrap items-center justify-between gap-5 shadow-xl shrink-0 border-b border-white/40 select-none relative z-20 m-6 rounded-2xl">
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="w-11 h-11 bg-slate-800 text-white rounded-2xl flex items-center justify-center border border-slate-700/10 shadow-md">
            <Pizza size={24} className="text-white animate-[spin_12s_linear_infinite]" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-wider uppercase bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
              Kitchen Mode
            </h1>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-0.5">
              Live Liquid Glass Workflow Tracker
            </p>
          </div>
        </div>

        {/* Middle Group: Filters and Search */}
        <div className="flex flex-nowrap items-center gap-4 flex-1 justify-center px-2 min-w-0">
          {/* Custom Service Filter (Liquid Glass Dropdown) */}
          <div className="relative z-50 animate-fade-in">
            <motion.button
              onClick={() => setShowServiceDropdown(!showServiceDropdown)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 12 }}
              className="liquid-glass-dropdown-trigger relative z-50 flex items-center gap-1.5 bg-slate-200/20 border border-slate-300/25 rounded-2xl px-3.5 py-2 shadow-inner cursor-pointer min-w-[150px]"
            >
              {serviceFilter === 'pickup' && <ShoppingBag size={14} className="text-cyan-600 shrink-0" />}
              {serviceFilter === 'delivery' && <Truck size={14} className="text-pink-650 shrink-0" />}
              {serviceFilter === 'mmsc' && <ShoppingBag size={14} className="text-amber-600 shrink-0" />}
              {serviceFilter === 'mercer' && <ShoppingBag size={14} className="text-emerald-600 shrink-0" />}
              {serviceFilter === 'all' && <Pizza size={14} className="text-slate-600 shrink-0 animate-[spin_12s_linear_infinite]" />}
              <span className="text-slate-850 font-extrabold text-xs select-none font-sans">
                {serviceFilter === 'all' && 'All Orders'}
                {serviceFilter === 'pickup' && 'Pickups Only'}
                {serviceFilter === 'delivery' && 'Deliveries Only'}
                {serviceFilter === 'mmsc' && 'MMSC Pickups'}
                {serviceFilter === 'mercer' && 'Mercer Island'}
              </span>
              <ChevronDown size={12} className="text-slate-500 transition-transform duration-200 ml-auto" style={{ transform: showServiceDropdown ? 'rotate(180deg)' : 'none' }} />
            </motion.button>

            {showServiceDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowServiceDropdown(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className="absolute left-0 mt-2 w-52 liquid-glass-dropdown z-50 flex flex-col py-1.5"
                >
                  <div className="max-h-60 overflow-y-auto scrollbar-thin">
                    {(['all', 'pickup', 'delivery', 'mmsc', 'mercer'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => {
                          setServiceFilter(f)
                          setShowServiceDropdown(false)
                        }}
                        className={`w-full text-left font-extrabold text-xs liquid-glass-dropdown-item flex items-center justify-between ${
                          serviceFilter === f
                            ? 'bg-sky-100 text-sky-950 border border-sky-200/30'
                            : 'text-slate-750 hover:text-sky-950'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {f === 'pickup' && <ShoppingBag size={12} className="text-cyan-600" />}
                          {f === 'delivery' && <Truck size={12} className="text-pink-650" />}
                          {f === 'mmsc' && <ShoppingBag size={12} className="text-amber-600" />}
                          {f === 'mercer' && <ShoppingBag size={12} className="text-emerald-600" />}
                          {f === 'all' && <Pizza size={12} className="text-slate-500" />}
                          {f === 'all' && 'All Orders'}
                          {f === 'pickup' && 'Pickups Only'}
                          {f === 'delivery' && 'Deliveries Only'}
                          {f === 'mmsc' && 'MMSC Pickups'}
                          {f === 'mercer' && 'Mercer Island Pickups'}
                        </span>
                        {serviceFilter === f && <Check size={12} className="text-sky-600" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </div>

          {/* Search Input */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            className="relative w-40 md:w-56 shrink min-w-[120px]"
          >
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full rounded-2xl border border-slate-300/60 pl-8 pr-7 py-1.5 text-xs bg-white/60 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/40 shadow-inner transition-all duration-300"
            />
            {searchQuery && (
              <motion.button
                onClick={() => setSearchQuery('')}
                whileHover={{ scale: 1.2, rotate: 90 }}
                whileTap={{ scale: 0.8 }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200/50 transition-all"
              >
                <X size={11} />
              </motion.button>
            )}
          </motion.div>
        </div>

        {/* Right Group: Date, Clock & Actions */}
        <div className="flex flex-nowrap items-center gap-3 shrink-0">
          {/* Custom Date Selector (Liquid Glass Dropdown) */}
          <div className="relative z-50">
            <motion.button
              onClick={() => setShowDateDropdown(!showDateDropdown)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 12 }}
              className="liquid-glass-dropdown-trigger relative z-50 flex items-center gap-1.5 bg-slate-200/20 border border-slate-300/25 rounded-2xl px-3 py-2 shadow-inner cursor-pointer"
            >
              <CalendarDays size={14} className="text-cyan-600 shrink-0" />
              <span className="text-slate-850 font-extrabold text-xs select-none font-sans">
                {formatHeaderDate(selectedDate)}
              </span>
              <ChevronDown size={12} className="text-slate-500 transition-transform duration-200" style={{ transform: showDateDropdown ? 'rotate(180deg)' : 'none' }} />
            </motion.button>

            {showDateDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowDateDropdown(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className="absolute right-0 mt-2 w-52 liquid-glass-dropdown z-50 flex flex-col py-1.5"
                >
                  <div className="max-h-60 overflow-y-auto scrollbar-thin">
                    {uniqueDates.map(d => (
                      <button
                        key={d}
                        onClick={() => {
                          setSelectedDate(d)
                          setShowDateDropdown(false)
                        }}
                        className={`w-full text-left font-extrabold text-xs liquid-glass-dropdown-item flex items-center justify-between ${
                          selectedDate === d
                            ? 'bg-sky-100 text-sky-950 border border-sky-200/30'
                            : 'text-slate-750 hover:text-sky-950'
                        }`}
                      >
                        <span>{formatHeaderDate(d)}</span>
                        {selectedDate === d && <Check size={12} className="text-sky-600" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </div>

          {/* dynamic date/time display - beautifully wider clock */}
          <motion.div
            whileHover={{ scale: 1.04 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
            className="text-center bg-slate-200/20 border border-slate-300/25 rounded-2xl px-6 py-2.5 flex items-center gap-2.5 font-mono text-xs shadow-inner whitespace-nowrap text-slate-800 min-w-[135px] justify-center"
          >
            <Clock size={15} className="text-pink-600" />
            <span className="font-extrabold tracking-widest">
              {currentTime.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              })}
            </span>
          </motion.div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Refresh button */}
            <motion.button
              onClick={() => {
                setLoading(true)
                fetchKitchenData()
              }}
              whileHover={{ scale: 1.1, rotate: 180 }}
              whileTap={{ scale: 0.9, rotate: -180 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
              className="p-2.5 rounded-2xl border border-slate-300/40 bg-slate-200/20 hover:bg-slate-200/40 transition-all text-slate-700 hover:text-slate-900 shadow shrink-0"
              title="Force refresh"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-cyan-600' : ''} />
            </motion.button>

            {/* Close button */}
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.05, x: 2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 500, damping: 12 }}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 text-white hover:opacity-95 rounded-2xl font-black text-xs shadow-md transition-all border border-rose-500/30 shrink-0"
            >
              <X size={16} />
              <span>Close</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Board Layout */}
      {loading && orders.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-transparent relative z-10">
          <div className="w-12 h-12 border-4 border-slate-300 border-t-blue-500 rounded-full animate-spin shadow-xl" />
          <p className="text-sm font-black text-slate-600 animate-pulse uppercase tracking-widest">Loading Kitchen Board...</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden p-6 pt-0 space-y-6 relative z-10">
          {/* Collapsible Ingredient Prep Box */}
          {selectedDate && !showInToppedOnly && (
            <div className="shrink-0 text-left mx-6 mb-2">
              <motion.button
                onClick={() => setShowIngredientsDropdown(!showIngredientsDropdown)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                className="w-full flex items-center justify-between px-5 py-2.5 text-xs font-extrabold bg-amber-500/10 text-amber-800 border border-amber-500/20 rounded-2xl hover:bg-amber-500/15 transition-all shadow-md backdrop-blur-md"
              >
                <span className="flex items-center gap-2 shrink-0">
                  <FileText size={14} className="text-amber-600 animate-pulse glow-text-amber" />
                  <span className="tracking-wide">
                    {showOnlyRemaining ? 'Remaining' : 'Total'} Prep ({totalPizzasCount} {totalPizzasCount === 1 ? 'pizza' : 'pizzas'})
                  </span>
                </span>

                <div className="flex items-center gap-6 shrink-0">
                  {/* Par-Baked */}
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span className="font-extrabold text-[10px] text-amber-700 tracking-wider">Par-Baked:</span>
                    <div className="flex items-center gap-1 bg-white/40 border border-amber-500/25 rounded-xl p-0.5">
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'par_baked', -1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        -
                      </motion.button>
                      <span className="w-5 text-center font-black text-slate-800 text-xs font-mono">{prepParBaked[selectedDate] || 0}</span>
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'par_baked', 1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        +
                      </motion.button>
                    </div>
                  </div>

                  {/* Sauced */}
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span className="font-extrabold text-[10px] text-rose-700 tracking-wider">Sauced:</span>
                    <div className="flex items-center gap-1 bg-white/40 border border-amber-500/25 rounded-xl p-0.5">
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'sauced', -1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        -
                      </motion.button>
                      <span className="w-5 text-center font-black text-slate-800 text-xs font-mono">{prepSauced[selectedDate] || 0}</span>
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'sauced', 1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        +
                      </motion.button>
                    </div>
                  </div>

                  {/* Cheesed */}
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <span className="font-extrabold text-[10px] text-cyan-750 tracking-wider">Cheesed:</span>
                    <div className="flex items-center gap-1 bg-white/40 border border-amber-500/25 rounded-xl p-0.5">
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'cheesed', -1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        -
                      </motion.button>
                      <span className="w-5 text-center font-black text-slate-800 text-xs font-mono">{prepCheesed[selectedDate] || 0}</span>
                      <motion.button
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updatePrepCount(selectedDate, 'cheesed', 1)}
                        className="w-5 h-5 flex items-center justify-center bg-white/50 text-slate-800 font-extrabold text-[10px] rounded-lg shadow-sm"
                      >
                        +
                      </motion.button>
                    </div>
                  </div>

                  <motion.div
                    animate={{ rotate: showIngredientsDropdown ? 180 : 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  >
                    <ChevronDown size={14} />
                  </motion.div>
                </div>
              </motion.button>

              {showIngredientsDropdown && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 350, damping: 20 }}
                  className="mt-2.5 p-5 bg-white/30 border border-white/40 rounded-2xl text-xs text-slate-800 shadow-2xl max-h-48 overflow-y-auto backdrop-blur-xl"
                >
                  {sortedIngredients.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No extra ingredients to prepare.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 font-semibold">
                      {sortedIngredients.map(([ing, count], idx) => (
                        <motion.div
                          key={ing}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ type: "spring", stiffness: 400, damping: 15, delay: idx * 0.02 }}
                          className="flex items-center gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 shadow-sm" />
                          <span>{formatIngredientCount(count, ing, idx === 0)}</span>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          )}

          {/* Board Grid with tighter gap and neat 2px adjustments */}
          <main className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-5 overflow-hidden mx-6 mb-4">
            {/* 1. NOT STARTED COLUMN */}
            <section className="flex flex-col h-full kanban-glass-column rounded-2xl overflow-hidden shadow-2xl">
              <header className="bg-slate-200/40 px-5 py-4 border-b border-slate-300/40 flex justify-between items-center shrink-0">
                <span className="font-extrabold text-sm text-slate-800 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shadow-sm" />
                  Not Started
                </span>
                <span className="text-xs font-black bg-slate-200/80 text-slate-800 border border-slate-300/40 px-2.5 py-0.5 rounded-full shadow-inner">
                  {notStartedOrders.length}
                </span>
              </header>
              <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
                <AnimatePresence mode="popLayout">
                  {notStartedOrders.length === 0 ? (
                    <motion.div
                      key="no-not-started"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="h-32 flex items-center justify-center border border-dashed border-slate-300/60 rounded-2xl"
                    >
                      <p className="text-xs text-slate-500 italic tracking-wide">No pending orders</p>
                    </motion.div>
                  ) : (
                    notStartedOrders.map(renderCard)
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* 2. TOPPED COLUMN */}
            <section className="flex flex-col h-full kanban-glass-column rounded-2xl overflow-hidden shadow-2xl">
              <header
                onClick={() => setShowIngredientsDropdown(!showIngredientsDropdown)} // Toggles the dropdown inside the topped column
                className="bg-amber-500/5 px-5 py-4 border-b border-amber-500/20 flex justify-between items-center shrink-0 cursor-pointer hover:bg-amber-500/10 transition-all select-none group"
                title="Click to toggle toppings summary for the day"
              >
                <span className="font-extrabold text-sm text-amber-800 uppercase tracking-widest flex items-center gap-2 group-hover:text-amber-900">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shadow-md shadow-amber-500/30 glow-text-amber" />
                  Topped
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black bg-amber-500/20 text-amber-900 border border-amber-500/30 px-2.5 py-0.5 rounded-full group-hover:bg-amber-500/30 shadow-inner">
                    {toppedOrders.length}
                  </span>
                  {showInToppedOnly && (
                    <motion.div
                      animate={{ rotate: showIngredientsDropdown ? 180 : 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 15 }}
                      className="text-amber-700 group-hover:text-amber-900"
                    >
                      <ChevronDown size={14} />
                    </motion.div>
                  )}
                </div>
              </header>

              {showInToppedOnly && showIngredientsDropdown && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 350, damping: 20 }}
                  className="shrink-0 p-4 bg-white/30 border-b border-white/40 text-xs text-slate-800 shadow-2xl max-h-48 overflow-y-auto backdrop-blur-xl"
                >
                  {sortedIngredients.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-left">No extra ingredients to prepare.</p>
                  ) : (
                    <div className="space-y-2 font-semibold text-left">
                      {sortedIngredients.map(([ing, count], idx) => (
                        <motion.div
                          key={ing}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ type: "spring", stiffness: 400, damping: 15, delay: idx * 0.02 }}
                          className="flex items-center gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 shadow-sm" />
                          <span>{formatIngredientCount(count, ing, idx === 0)}</span>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
                <AnimatePresence mode="popLayout">
                  {toppedOrders.length === 0 ? (
                    <motion.div
                      key="no-topped"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="h-32 flex items-center justify-center border border-dashed border-slate-300/60 rounded-2xl"
                    >
                      <p className="text-xs text-slate-500 italic tracking-wide">No topped pizzas yet</p>
                    </motion.div>
                  ) : (
                    toppedOrders.map(renderCard)
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* 3. IN OVEN COLUMN */}
            <section className="flex flex-col h-full kanban-glass-column rounded-2xl overflow-hidden shadow-2xl">
              <header className="bg-orange-500/5 px-5 py-4 border-b border-orange-500/20 flex justify-between items-center shrink-0">
                <span className="font-extrabold text-sm text-orange-800 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping shadow-md shadow-orange-500/30" />
                  In Oven
                </span>
                <span className="text-xs font-black bg-orange-500/20 text-orange-900 border border-orange-500/30 px-2.5 py-0.5 rounded-full shadow-inner">
                  {inOvenOrders.length}
                </span>
              </header>
              <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
                <AnimatePresence mode="popLayout">
                  {inOvenOrders.length === 0 ? (
                    <motion.div
                      key="no-in-oven"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="h-32 flex items-center justify-center border border-dashed border-slate-300/60 rounded-2xl"
                    >
                      <p className="text-xs text-slate-500 italic tracking-wide">No pizzas in the oven</p>
                    </motion.div>
                  ) : (
                    inOvenOrders.map(renderCard)
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* 4. COMPLETED COLUMN */}
            <section className="flex flex-col h-full kanban-glass-column rounded-2xl overflow-hidden shadow-2xl">
              <header className="bg-emerald-500/5 px-5 py-4 border-b border-emerald-500/20 flex justify-between items-center shrink-0">
                <span className="font-extrabold text-sm text-emerald-800 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/30 glow-text-emerald" />
                  Completed
                </span>
                <span className="text-xs font-black bg-emerald-500/20 text-emerald-900 border border-emerald-500/30 px-2.5 py-0.5 rounded-full shadow-inner">
                  {completedOrders.length}
                </span>
              </header>
              <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
                <AnimatePresence mode="popLayout">
                  {completedOrders.length === 0 ? (
                    <motion.div
                      key="no-completed"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="h-32 flex items-center justify-center border border-dashed border-slate-300/60 rounded-2xl"
                    >
                      <p className="text-xs text-slate-500 italic tracking-wide">No completed orders</p>
                    </motion.div>
                  ) : (
                    completedOrders.map(renderCard)
                  )}
                </AnimatePresence>
              </div>
            </section>
          </main>
        </div>
      )}
    </div>
  )
}
