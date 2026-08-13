import { useState, useMemo } from 'react'
import { SuccessModal } from './SuccessModal'
import { OrderFormPhase } from './OrderFormPhase'
import { OrderSummaryPhase } from './OrderSummaryPhase'
import { blink } from '../lib/blink'
import { sendOrderConfirmationEmail } from '../lib/orderEmail'
import type { PizzaItem, SlotConfig, PizzaTypeName } from '../types/pizza'
import { PIZZA_TYPES, EXTRA_TOPPINGS, getSlotsForDate, dbSlotsToSlotConfig } from '../types/pizza'
import { useSlotCounts } from '../hooks/useOrders'
import { useAllDateSlots } from '../hooks/useDateSlots'
import type { AvailableDate } from '../hooks/useAvailableDates'

import { useEffect } from 'react'

interface OrderTabProps {
  availableDates: string[]
  dates: AvailableDate[]
  preselectedPizzaType?: PizzaTypeName
  onClearPreselected?: () => void
}

function genId() { return Math.random().toString(36).slice(2, 10) }

function calcTotal(pizzas: PizzaItem[]): number {
  return pizzas.reduce((sum, pizza) => {
    const base = pizza.type ? PIZZA_TYPES[pizza.type].basePrice : 0
    const toppingTotal = pizza.toppings.reduce((ts, tid) => {
      const t = EXTRA_TOPPINGS.find(t => t.id === tid)
      return ts + (t ? t.price : 0)
    }, 0)
    return sum + base + toppingTotal
  }, 0)
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

type Phase = 'form' | 'summary'

const TIP_PRESETS = [0, 3, 5, 10]

export function OrderTab({ availableDates, dates, preselectedPizzaType, onClearPreselected }: OrderTabProps) {
  const [phase, setPhase] = useState<Phase>('form')
  const [firstName, setFirstName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [deliveryStreet, setDeliveryStreet] = useState('')
  const [deliveryCity, setDeliveryCity] = useState('')
  const [deliveryState, setDeliveryState] = useState('')
  const [deliveryZip, setDeliveryZip] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [pizzas, setPizzas] = useState<PizzaItem[]>([
    { id: genId(), type: '', timeSlot: '', toppings: [] },
  ])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pizzaErrors, setPizzaErrors] = useState<Record<string, { type?: string; timeSlot?: string }>>({})
  const [paymentMethod, setPaymentMethod] = useState<'' | 'paypal' | 'venmo'>('')
  const [tip, setTip] = useState(0)
  const [customTip, setCustomTip] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const { counts: slotCounts, refetch: refetchCounts } = useSlotCounts(selectedDate)
  const { slotsByDateId } = useAllDateSlots()

  // Pre-select pizza type from Home showcase
  useEffect(() => {
    if (preselectedPizzaType) {
      setPizzas(prev => {
        const next = [...prev]
        if (next.length > 0) {
          next[0] = { ...next[0], type: preselectedPizzaType }
        } else {
          next.push({ id: genId(), type: preselectedPizzaType, timeSlot: '', toppings: [] })
        }
        return next
      })
      onClearPreselected?.()
    }
  }, [preselectedPizzaType, onClearPreselected])

  // Build a lookup: dateStr -> dateId
  const dateStrToId = useMemo(() => {
    const map: Record<string, string> = {}
    for (const d of dates) {
      map[d.dateStr] = d.id
    }
    return map
  }, [dates])

  /** Get the admin-configured slots for a date, or fall back to defaults */
  const getSlotsForDateResolved = (dateStr: string): SlotConfig[] => {
    const dateId = dateStrToId[dateStr]
    if (dateId && slotsByDateId[dateId] && slotsByDateId[dateId].length > 0) {
      return dbSlotsToSlotConfig(slotsByDateId[dateId])
    }
    return getSlotsForDate(dateStr)
  }

  const addPizza = () => {
    // Auto-lock new pizza to the order's existing time slot if one is set
    const existingSlot = pizzas.find(p => p.timeSlot)?.timeSlot || ''
    setPizzas(prev => [...prev, { id: genId(), type: '', timeSlot: existingSlot, toppings: [] }])
  }

  const updatePizza = (id: string, updates: Partial<PizzaItem>) => {
    setPizzas(prev => {
      let updated = prev.map(p => p.id === id ? { ...p, ...updates } : p)
      // If any pizza's time slot is updated, sync all other pizzas in the order to match
      if (updates.timeSlot !== undefined) {
        const newSlot = updates.timeSlot || ''
        updated = updated.map(p => ({ ...p, timeSlot: newSlot }))
      }
      return updated
    })
    setPizzaErrors(prev => {
      const next = { ...prev }
      if (updates.type) delete next[id]?.type
      if (updates.timeSlot) { if (next[id]) delete next[id].timeSlot }
      return next
    })
  }

  const removePizza = (id: string) => {
    setPizzas(prev => prev.length > 1 ? prev.filter(p => p.id !== id) : prev)
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    const pErrs: Record<string, { type?: string; timeSlot?: string }> = {}

    if (!firstName.trim()) errs.firstName = 'Full name is required.'
    
    // Check phone number length (must be at least 10 digits)
    const digitsOnly = phone.replace(/\D/g, '')
    if (!phone.trim()) {
      errs.phone = 'Phone number is required.'
    } else if (digitsOnly.length < 10) {
      errs.phone = 'Please enter a valid 10-digit phone number.'
    }

    if (!email.trim()) errs.email = 'Email address is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = 'Please enter a valid email address.'
    if (!selectedDate) errs.date = 'Please select a date.'

    const resolvedSlots = getSlotsForDateResolved(selectedDate)
    const hasDelivery = pizzas.some(p => {
      const slot = resolvedSlots.find(s => s.label === p.timeSlot)
      return slot?.serviceType === 'delivery'
    })
    if (hasDelivery) {
      if (!deliveryStreet.trim()) errs.deliveryStreet = 'Street address is required.'
      if (!deliveryCity.trim()) errs.deliveryCity = 'City is required.'
      if (!deliveryState.trim()) errs.deliveryState = 'State is required.'
      if (!deliveryZip.trim()) errs.deliveryZip = 'ZIP code is required.'
    }

    // Validate pizzas
    const slotUsage: Record<string, number> = { ...slotCounts }
    const allSlots = getSlotsForDateResolved(selectedDate)
    const orderTimeSlot = pizzas.find(p => p.timeSlot)?.timeSlot || ''
    
    for (const pizza of pizzas) {
      const pe: { type?: string; timeSlot?: string } = {}
      if (!pizza.type) pe.type = 'Select a pizza type.'
      if (!pizza.timeSlot) pe.timeSlot = 'Select a time slot.'
      if (pizza.timeSlot) {
        // All pizzas must share the same time slot
        if (orderTimeSlot && pizza.timeSlot !== orderTimeSlot) {
          pe.timeSlot = `All pizzas must use the same time slot: ${orderTimeSlot}`
        }

        const slotConfig = allSlots.find(s => s.label === pizza.timeSlot)
        if (!slotConfig) {
          pe.timeSlot = 'Invalid time slot for this date.'
        } else {
          const current = slotUsage[pizza.timeSlot] || 0
          if (current >= slotConfig.capacity) {
            pe.timeSlot = `This time slot is full (${slotConfig.capacity} max).`
          } else {
            slotUsage[pizza.timeSlot] = current + 1
          }

          // Time advance validation using slot's configured cutoff
          const requiredMinutes = slotConfig.cutoffMinutes || 30
          // Extract start time from slot label
          const timeMatch = pizza.timeSlot.match(/^(\d+):(\d+)\s+(AM|PM)/i)
          if (timeMatch) {
            let h = parseInt(timeMatch[1])
            const m = parseInt(timeMatch[2])
            const ampm = timeMatch[3].toUpperCase()
            if (ampm === 'PM' && h !== 12) h += 12
            if (ampm === 'AM' && h === 12) h = 0

            const [y, mo, d] = selectedDate.split('-').map(Number)
            const slotDate = new Date(y, mo - 1, d, h, m)
            const now = new Date()
            const diffMs = slotDate.getTime() - now.getTime()
            const diffMinutes = diffMs / (1000 * 60)

            if (diffMinutes < requiredMinutes) {
              pe.timeSlot = `You must order at least ${requiredMinutes} minutes in advance for this slot.`
            }
          }
        }
      }
      if (Object.keys(pe).length) pErrs[pizza.id] = pe
    }

    setErrors(errs)
    setPizzaErrors(pErrs)
    return Object.keys(errs).length === 0 && Object.keys(pErrs).length === 0
  }

  const handleAddToCart = () => {
    if (validate()) setPhase('summary')
  }

  const handlePlaceOrder = async () => {
    if (!paymentMethod) {
      setPaymentError('Please select a payment method.')
      return
    }
    setPaymentError('')
    setPlacing(true)

    try {
      // Check if online first
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setPaymentError('You appear to be offline. Please check your internet connection and try again.')
        setPlacing(false)
        return
      }

      const resolvedSlotsForOrder = getSlotsForDateResolved(selectedDate)
      const hasDelivery = pizzas.some(p => {
        const slot = resolvedSlotsForOrder.find(s => s.label === p.timeSlot)
        return slot?.serviceType === 'delivery'
      })
      const fullDeliveryAddress = hasDelivery
        ? `${deliveryStreet.trim()}, ${deliveryCity.trim()}, ${deliveryState.trim()} ${deliveryZip.trim()}`
        : ''

      const subtotal = calcTotal(pizzas)
      const total = subtotal + serviceFeesTotal + tip

      // 1. Create the order in the database with robust retry logic
      const orderData = {
        customerName: firstName.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        deliveryAddress: fullDeliveryAddress,
        deliveryStreet: hasDelivery ? deliveryStreet.trim() : '',
        deliveryCity: hasDelivery ? deliveryCity.trim() : '',
        deliveryState: hasDelivery ? deliveryState.trim() : '',
        deliveryZip: hasDelivery ? deliveryZip.trim() : '',
        orderDate: selectedDate,
        pizzas: JSON.stringify(pizzas),
        paymentMethod,
        totalPrice: total,
        status: 'pending',
        createdAt: new Date().toISOString(),
      }
      console.log('[OrderTab] Creating order with data:', orderData)

      // Helper: wrap a promise with a timeout
      const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
        return new Promise<T>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)
          promise.then(
            val => { clearTimeout(timer); resolve(val) },
            err => { clearTimeout(timer); reject(err) }
          )
        })
      }

      let result: { id: string } | undefined
      let lastErr: unknown = null
      const maxAttempts = 3
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          result = await withTimeout(blink.db.orders.create(orderData), 20000, 'Order creation')
          lastErr = null
          break
        } catch (retryErr) {
          lastErr = retryErr
          const msg = retryErr instanceof Error ? retryErr.message : String(retryErr)
          console.warn(`[OrderTab] Order attempt ${attempt + 1}/${maxAttempts} failed:`, msg)
          const isNetworkErr = /network|load failed|fetch|timeout|abort|timed out/i.test(msg)
          if (isNetworkErr && attempt < maxAttempts - 1) {
            const delay = 2000 * (attempt + 1) // 2s, 4s backoff
            console.warn(`[OrderTab] Retrying in ${delay / 1000}s...`)
            await new Promise(r => setTimeout(r, delay))
            continue
          }
          throw retryErr
        }
      }
      if (lastErr) throw lastErr

      console.log('[OrderTab] Order created successfully:', result)

      // 2. Refresh slot counts (non-blocking — don't fail the order if this errors)
      try {
        await refetchCounts()
      } catch (countErr) {
        console.warn('[OrderTab] Failed to refresh slot counts (non-critical):', countErr)
      }

      // 3. Show success modal immediately — don't wait for email
      setShowSuccess(true)

      // 4. Send confirmation email in the background (fire-and-forget)
      // Match pickup location to the specific time slot the customer selected
      const timeToMinutes = (label: string) => {
        const m = label.match(/(\d+):(\d+)\s+(AM|PM)/i)
        if (!m) return 9999
        let h = parseInt(m[1])
        const min = parseInt(m[2])
        const ap = m[3].toUpperCase()
        if (ap === 'PM' && h !== 12) h += 12
        if (ap === 'AM' && h === 12) h = 0
        return h * 60 + min
      }
      const earliestPizzaSlot = pizzas.reduce((earliest, p) => {
        if (!p.timeSlot) return earliest
        return !earliest || timeToMinutes(p.timeSlot) < timeToMinutes(earliest) ? p.timeSlot : earliest
      }, '' as string)
      const pickupSlot = earliestPizzaSlot
        ? resolvedSlotsForOrder.find(s => s.label === earliestPizzaSlot)
        : resolvedSlotsForOrder.find(s => s.serviceType === 'pickup' && s.location)
      sendOrderConfirmationEmail({
        customerName: firstName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        deliveryAddress: fullDeliveryAddress || undefined,
        pickupLocation: pickupSlot?.location || undefined,
        orderDate: selectedDate,
        pizzas,
        subtotal,
        serviceFees,
        serviceFeesTotal,
        tip,
        totalPrice: total,
        paymentMethod,
      }).catch(emailErr => {
        console.error('[OrderTab] Confirmation email failed (order still placed):', emailErr)
      })

    } catch (err: unknown) {
      console.error('[OrderTab] Failed to place order:', err)
      let errMsg = 'Something went wrong. Please try again.'
      if (err instanceof Error) {
        const msg = err.message
        if (msg === '[object Object]' || msg.includes('401')) {
          errMsg = 'Session expired. Please refresh the page and try again.'
        } else if (/network|load failed|fetch|timeout|abort|timed out/i.test(msg)) {
          errMsg = 'Unable to reach the server. Please check your internet connection, disable any ad blockers for this site, and try again.'
        } else if (msg.length < 120 && !msg.includes('{')) {
          errMsg = msg
        }
      }
      setPaymentError(errMsg)
    } finally {
      setPlacing(false)
    }
  }

  const handleDismissSuccess = () => {
    setShowSuccess(false)
    setPhase('form')
    setFirstName('')
    setPhone('')
    setEmail('')
    setDeliveryStreet('')
    setDeliveryCity('')
    setDeliveryState('')
    setDeliveryZip('')
    setSelectedDate('')
    setPizzas([{ id: genId(), type: '', timeSlot: '', toppings: [] }])
    setErrors({})
    setPizzaErrors({})
    setPaymentMethod('')
    setPaymentError('')
    setTip(0)
    setCustomTip('')
  }

  const subtotal = calcTotal(pizzas)
  // Compute service fees: one fee per unique slot used (not per pizza)
  const usedSlots = new Set(pizzas.map(p => p.timeSlot).filter(Boolean))
  const serviceFees: { label: string; amount: number }[] = []
  if (selectedDate) {
    const allSlots = getSlotsForDateResolved(selectedDate)
    for (const slotLabel of usedSlots) {
      const slot = allSlots.find(s => s.label === slotLabel)
      if (slot && slot.fee > 0) {
        serviceFees.push({ label: slot.label, amount: slot.fee })
      }
    }
  }
  const serviceFeesTotal = serviceFees.reduce((sum, f) => sum + f.amount, 0)
  const total = subtotal + serviceFeesTotal + tip
  const currentResolvedSlots = selectedDate ? getSlotsForDateResolved(selectedDate) : []
  const hasDelivery = pizzas.some(p => {
    const slot = currentResolvedSlots.find(s => s.label === p.timeSlot)
    return slot?.serviceType === 'delivery'
  })
  const fullDeliveryAddress = hasDelivery 
    ? `${deliveryStreet.trim()}, ${deliveryCity.trim()}, ${deliveryState.trim()} ${deliveryZip.trim()}`.replace(/^, | , | $/g, '')
    : ''

  return (
    <>
      {/* FORM PHASE */}
      {phase === 'form' && (
        <OrderFormPhase
          firstName={firstName} setFirstName={setFirstName}
          phone={phone} setPhone={setPhone}
          email={email} setEmail={setEmail}
          deliveryStreet={deliveryStreet} setDeliveryStreet={setDeliveryStreet}
          deliveryCity={deliveryCity} setDeliveryCity={setDeliveryCity}
          deliveryState={deliveryState} setDeliveryState={setDeliveryState}
          deliveryZip={deliveryZip} setDeliveryZip={setDeliveryZip}
          hasDelivery={hasDelivery}
          resolvedSlots={currentResolvedSlots}
          selectedDate={selectedDate} setSelectedDate={(d) => {
            // When date changes, clear any time slots that aren't valid for the new date
            const newSlots = getSlotsForDateResolved(d)
            const validLabels = new Set(newSlots.map(s => s.label))
            setPizzas(prev => prev.map(p => ({
              ...p,
              timeSlot: validLabels.has(p.timeSlot) ? p.timeSlot : ''
            })))
            setSelectedDate(d)
          }}
          pizzas={pizzas}
          errors={errors} setErrors={setErrors}
          pizzaErrors={pizzaErrors}
          availableDates={availableDates}
          slotCounts={slotCounts}
          subtotal={subtotal}
          addPizza={addPizza}
          updatePizza={updatePizza}
          removePizza={removePizza}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* SUMMARY PHASE */}
      {phase === 'summary' && (
        <OrderSummaryPhase
          firstName={firstName}
          phone={phone}
          email={email}
          deliveryAddress={hasDelivery ? fullDeliveryAddress : undefined}
          selectedDate={selectedDate}
          pizzas={pizzas}
          subtotal={subtotal}
          serviceFees={serviceFees}
          serviceFeesTotal={serviceFeesTotal}
          tip={tip}
          setTip={setTip}
          total={total}
          customTip={customTip}
          setCustomTip={setCustomTip}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          paymentError={paymentError}
          setPaymentError={setPaymentError}
          placing={placing}
          onPlaceOrder={handlePlaceOrder}
          onBack={() => setPhase('form')}
        />
      )}

      {showSuccess && (
        <SuccessModal
          name={firstName}
          date={selectedDate}
          pizzas={pizzas}
          paymentMethod={paymentMethod}
          deliveryAddress={hasDelivery ? fullDeliveryAddress : undefined}
          resolvedSlots={currentResolvedSlots}
          total={total}
          onDismiss={handleDismissSuccess}
        />
      )}
    </>
  )
}
