export const PIZZA_TYPES = {
  Cheese: { name: 'Cheese', basePrice: 22, description: 'A rich, melty classic layered with our signature marinara and a luxurious blend of three artisan cheeses.' },
  Hawaiian: { name: 'Hawaiian', basePrice: 25, description: 'A sweet heat twist with golden pineapple and spicy jalapeños for a bright, addictive flavor combo.' },
  Veggie: { name: 'Veggie', basePrice: 28, description: 'A vibrant garden medley topped with ripe tomatoes, crisp green peppers, onions, earthy mushrooms, and an extra blanket of cheese.' },
  Italiano: { name: 'Italiano', basePrice: 27, description: 'A bold, rustic favorite featuring juicy tomatoes, savory mushrooms, and roasted garlic that melts into every bite.' },
  Custom: { name: 'Custom Pizza', basePrice: 22, description: 'Build your own with your favorite toppings.' },
} as const

export type PizzaTypeName = keyof typeof PIZZA_TYPES

export const EXTRA_TOPPINGS = [
  { id: 'green_peppers', label: 'Green Peppers', price: 2 },
  { id: 'tomatoes', label: 'Tomatoes', price: 2 },
  { id: 'mushrooms', label: 'Mushrooms', price: 2 },
  { id: 'black_olives', label: 'Black Olives', price: 2 },
  { id: 'roasted_garlic', label: 'Roasted Garlic', price: 2 },
  { id: 'extra_cheese', label: 'Extra Cheese', price: 3 },
  { id: 'onions', label: 'Onions', price: 2 },
  { id: 'jalapenos', label: 'Jalapeños', price: 2 },
  { id: 'pineapple', label: 'Pineapple', price: 2 },
] as const

export type ToppingId = typeof EXTRA_TOPPINGS[number]['id']

// Standard Time slots from 5:00 PM to 7:00 PM in 15-min increments
export const TIME_SLOTS: string[] = (() => {
  const slots: string[] = []
  for (let h = 17; h <= 19; h++) {
    for (let m = 0; m < 60; m += 15) {
      if (h === 19 && m > 0) break
      const hour12 = h > 12 ? h - 12 : h
      const ampm = h >= 12 ? 'PM' : 'AM'
      const minStr = m === 0 ? '00' : String(m)
      slots.push(`${hour12}:${minStr} ${ampm}`)
    }
  }
  return slots
})()

export const MAX_PER_SLOT = 4

export interface SlotConfig {
  label: string
  capacity: number
  serviceType: 'pickup' | 'delivery'
  location: string
  fee: number
  cutoffMinutes: number
}

// Default pickup location
const DEFAULT_PICKUP_LOCATION = '5142 S Holly Street (Yavneh Building). Enter the driveway from Holly Street. Pickup will be at the first building on the right. Ring the doorbell when you arrive.'

// Default delivery locations by area
const SEWARD_PARK_DELIVERY_LOCATION = 'Seward Park delivery — we will deliver to your address in the Seward Park area.'
const NORTH_END_DELIVERY_LOCATION = 'North End delivery — we will deliver to your address in the North End area.'

/** Get default seed slots for a given date (used when admin first adds a date) */
export function getDefaultSlotsForDate(dateStr: string): Array<{ label: string; serviceType: 'pickup' | 'delivery'; capacity: number; location: string; fee: number; cutoffMinutes: number }> {
  const dayName = getDayOfWeek(dateStr)
  const slots: Array<{ label: string; serviceType: 'pickup' | 'delivery'; capacity: number; location: string; fee: number; cutoffMinutes: number }> = []

  // Default pickup slots
  TIME_SLOTS.forEach(time => {
    slots.push({ label: `${time} Seward Park Pickup`, serviceType: 'pickup', capacity: MAX_PER_SLOT, location: DEFAULT_PICKUP_LOCATION, fee: 0, cutoffMinutes: 30 })
  })

  // Delivery slots based on day
  if (dayName === 'Sunday') {
    slots.push({ label: '4:15 PM - 4:45 PM Seward Park Delivery', serviceType: 'delivery', capacity: 6, location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', serviceType: 'delivery', capacity: 6, location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  } else if (dayName === 'Tuesday') {
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', serviceType: 'delivery', capacity: 6, location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  } else if (dayName === 'Thursday') {
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', serviceType: 'delivery', capacity: 6, location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
    slots.push({ label: '5:30 PM - 6:00 PM North End Delivery', serviceType: 'delivery', capacity: 10, location: NORTH_END_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  }

  slots.sort((a, b) => parseTimeToMinutes(a.label) - parseTimeToMinutes(b.label))
  return slots
}

// Helper to determine the day of the week from the date string (YYYY-MM-DD)
// Assumes local timezone parsing (or just parse the parts to be safe)
export function getDayOfWeek(dateStr: string): string {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-US', { weekday: 'long' })
}

function parseTimeToMinutes(label: string): number {
  const match = label.match(/(\d+):(\d+)\s+(AM|PM)/i)
  if (!match) return 9999
  let h = parseInt(match[1])
  const m = parseInt(match[2])
  const ampm = match[3].toUpperCase()
  if (ampm === 'PM' && h !== 12) h += 12
  if (ampm === 'AM' && h === 12) h = 0
  return h * 60 + m
}

/** Extract the start hour and minute from a slot label like "5:00 PM Pickup" or "7:20 PM - 7:50 PM Seward Park Delivery" */
export function parseSlotStartTime(label: string): { hour: number; minute: number } | null {
  const match = label.match(/^(\d+):(\d+)\s+(AM|PM)/i)
  if (!match) return null
  let h = parseInt(match[1])
  const m = parseInt(match[2])
  const ampm = match[3].toUpperCase()
  if (ampm === 'PM' && h !== 12) h += 12
  if (ampm === 'AM' && h === 12) h = 0
  return { hour: h, minute: m }
}

/** Check if a slot is a delivery slot based on its label */
export function isDeliverySlot(label: string): boolean {
  return label.toLowerCase().includes('delivery')
}

/** Check if a time slot is too soon given the required advance minutes. Returns null if OK, or an error message. */
export function checkSlotAdvanceTime(
  slotLabel: string,
  dateStr: string,
  requiredMinutes: number
): string | null {
  const slotTime = parseSlotStartTime(slotLabel)
  if (!slotTime) return null

  const [y, m, d] = dateStr.split('-').map(Number)
  const slotDate = new Date(y, m - 1, d, slotTime.hour, slotTime.minute)
  const now = new Date()
  const diffMs = slotDate.getTime() - now.getTime()
  const diffMinutes = diffMs / (1000 * 60)

  if (diffMinutes < requiredMinutes) {
    if (requiredMinutes >= 45) {
      return 'You must order at least 45 minutes in advance for delivery.'
    }
    return 'You must order at least 30 minutes in advance for pickup.'
  }

  return null
}

// Function to get the correct slots and capacities for a given date
export function getSlotsForDate(dateStr: string): SlotConfig[] {
  const dayName = getDayOfWeek(dateStr)
  const slots: SlotConfig[] = []

  // Default pickup slots
  TIME_SLOTS.forEach(time => {
    slots.push({ label: `${time} Seward Park Pickup`, capacity: MAX_PER_SLOT, serviceType: 'pickup', location: DEFAULT_PICKUP_LOCATION, fee: 0, cutoffMinutes: 30 })
  })

  // Delivery slots based on day
  if (dayName === 'Sunday') {
    slots.push({ label: '4:15 PM - 4:45 PM Seward Park Delivery', capacity: 6, serviceType: 'delivery', location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', capacity: 6, serviceType: 'delivery', location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  } else if (dayName === 'Tuesday') {
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', capacity: 6, serviceType: 'delivery', location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  } else if (dayName === 'Thursday') {
    slots.push({ label: '7:20 PM - 7:50 PM Seward Park Delivery', capacity: 6, serviceType: 'delivery', location: SEWARD_PARK_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
    slots.push({ label: '5:30 PM - 6:00 PM North End Delivery', capacity: 10, serviceType: 'delivery', location: NORTH_END_DELIVERY_LOCATION, fee: 0, cutoffMinutes: 45 })
  }

  // Sort slots from earliest to latest based on the first time found in the label
  slots.sort((a, b) => parseTimeToMinutes(a.label) - parseTimeToMinutes(b.label))

  return slots
}

export interface PizzaItem {
  id: string
  type: PizzaTypeName | ''
  timeSlot: string
  toppings: ToppingId[]
  comments?: string
}

export interface OrderData {
  id: string
  customerName: string
  customerPhone: string
  customerEmail?: string
  deliveryAddress?: string
  deliveryStreet?: string
  deliveryCity?: string
  deliveryState?: string
  deliveryZip?: string
  orderDate: string
  pizzas: string // JSON stringified PizzaItem[]
  paymentMethod: string
  totalPrice: number
  status: string
  createdAt: string
  notes?: string
}

/** Convert admin-configured DB slots into SlotConfig[] for the ordering flow */
export function dbSlotsToSlotConfig(dbSlots: Array<{ label: string; serviceType: string; capacity: number; location: string; fee?: number; cutoffMinutes?: number }>): SlotConfig[] {
  return dbSlots.map(s => ({
    label: s.label,
    capacity: s.capacity,
    serviceType: (s.serviceType === 'delivery' ? 'delivery' : 'pickup') as 'pickup' | 'delivery',
    location: s.location || (s.serviceType === 'delivery' ? '' : ''),
    fee: s.fee ?? 0,
    cutoffMinutes: s.cutoffMinutes ?? 30,
  })).sort((a, b) => parseTimeToMinutes(a.label) - parseTimeToMinutes(b.label))
}

/** Get the admin-configured slots for a date, or fall back to defaults */
export function getSlotsForDateResolved(
  dateStr: string,
  slotsByDateId?: Record<string, any[]>,
  dates?: any[]
): SlotConfig[] {
  if (dates && slotsByDateId) {
    const d = dates.find(x => x.dateStr === dateStr)
    if (d && slotsByDateId[d.id] && slotsByDateId[d.id].length > 0) {
      return dbSlotsToSlotConfig(slotsByDateId[d.id])
    }
  }
  return getSlotsForDate(dateStr)
}

/** Calculate the tip for a given order by subtracting the calculated pizza costs and service fees from totalPrice */
export function calculateOrderTip(
  order: OrderData,
  slotsByDateId?: Record<string, any[]>,
  dates?: any[]
): number {
  const resolvedSlots = getSlotsForDateResolved(order.orderDate, slotsByDateId, dates)
  let pizzas: PizzaItem[] = []
  try {
    pizzas = JSON.parse(order.pizzas)
  } catch {
    return 0
  }

  const pizzasSubtotal = pizzas.reduce((sum, pizza) => {
    const base = pizza.type ? (PIZZA_TYPES[pizza.type as PizzaTypeName]?.basePrice ?? 0) : 0
    const toppingTotal = (pizza.toppings || []).reduce((ts, tid) => {
      const t = EXTRA_TOPPINGS.find(x => x.id === tid)
      return ts + (t ? t.price : 0)
    }, 0)
    return sum + base + toppingTotal
  }, 0)

  const usedSlots = new Set(pizzas.map(p => p.timeSlot).filter(Boolean))
  const serviceFeesTotal = Array.from(usedSlots).reduce((sum, slotLabel) => {
    const slot = resolvedSlots.find(s => s.label === slotLabel)
    return sum + (slot ? slot.fee : 0)
  }, 0)

  const tip = order.totalPrice - pizzasSubtotal - serviceFeesTotal
  return Math.max(0, parseFloat(tip.toFixed(2)))
}