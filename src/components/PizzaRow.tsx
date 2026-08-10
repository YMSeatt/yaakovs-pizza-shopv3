import { Trash2 } from 'lucide-react'
import { PIZZA_TYPES, EXTRA_TOPPINGS } from '../types/pizza'
import type { PizzaItem, PizzaTypeName, ToppingId, SlotConfig } from '../types/pizza'

interface PizzaRowProps {
  pizza: PizzaItem
  index: number
  selectedDate: string
  resolvedSlots: SlotConfig[]    // admin-configured or default slots for this date
  slotCounts: Record<string, number>   // current slot usage for the selected date
  orderTimeSlot: string          // the time slot locked for this order (from first pizza)
  onChange: (id: string, updates: Partial<PizzaItem>) => void
  onRemove: (id: string) => void
  error?: { type?: string; timeSlot?: string }
}

function pizzaPrice(pizza: PizzaItem): number {
  const base = pizza.type ? PIZZA_TYPES[pizza.type].basePrice : 0
  const toppingTotal = pizza.toppings.reduce((sum, tid) => {
    const t = EXTRA_TOPPINGS.find(t => t.id === tid)
    return sum + (t ? t.price : 0)
  }, 0)
  return base + toppingTotal
}

export function PizzaRow({ pizza, index, selectedDate, resolvedSlots, slotCounts, orderTimeSlot, onChange, onRemove, error }: PizzaRowProps) {
  const toggleTopping = (tid: ToppingId) => {
    const current = pizza.toppings
    const next = current.includes(tid)
      ? current.filter(t => t !== tid)
      : [...current, tid]
    onChange(pizza.id, { toppings: next })
  }

  const allSlots = resolvedSlots

  // Show all non-full slots.
  const availableSlots = allSlots.filter(slot => {
    const used = slotCounts[slot.label] || 0
    if (pizza.timeSlot === slot.label) return true
    return used < slot.capacity
  })

  const getSlotLabel = (slotLabel: string, capacity: number, serviceType: string, fee: number, isFull?: boolean) => {
    const used = slotCounts[slotLabel] || 0
    const remaining = Math.max(0, capacity - used)
    const typeTag = serviceType === 'delivery' ? '🚚' : '🏪'
    const feeTag = fee > 0 ? ` (+${fee} fee)` : ''
    if (isFull) {
      return `${typeTag} ${slotLabel} — FULL${feeTag}`
    }
    return `${typeTag} ${slotLabel} — ${remaining} pizza${remaining === 1 ? '' : 's'} available${feeTag}`
  }

  const price = pizzaPrice(pizza)

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm animate-slide-up">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Pizza #{index + 1}
        </span>
        <div className="flex items-center gap-2">
          {price > 0 && (
            <span className="text-sm font-bold text-primary">${price}</span>
          )}
          <button
            onClick={() => onRemove(pizza.id)}
            className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 active:scale-95 transition-all"
            aria-label="Remove pizza"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Pizza Type */}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">Pizza Type</label>
          <select
            value={pizza.type}
            onChange={e => onChange(pizza.id, { type: e.target.value as PizzaTypeName, toppings: [] })}
            className={[
              'w-full rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
              error?.type ? 'border-2 border-red-500 ring-2 ring-red-200' : 'border border-input',
            ].join(' ')}
          >
            <option value="">Select a pizza…</option>
            {Object.entries(PIZZA_TYPES).map(([key, val]) => (
              <option key={key} value={key}>
                {val.name} — ${val.basePrice}
              </option>
            ))}
          </select>
          {error?.type && <p className="text-xs text-destructive mt-1">{error.type}</p>}
          {pizza.type && (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {PIZZA_TYPES[pizza.type].description}
            </p>
          )}
        </div>

        {/* Time Slot */}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">Pickup / Delivery Slot</label>
          <select
            value={pizza.timeSlot}
            onChange={e => onChange(pizza.id, { timeSlot: e.target.value })}
            className={[
              'w-full rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
              error?.timeSlot ? 'border-2 border-red-500 ring-2 ring-red-200' : 'border border-input',
            ].join(' ')}
          >
            <option value="">Select a time…</option>
            {allSlots.map(slot => {
              const used = slotCounts[slot.label] || 0
              const isFull = used >= slot.capacity
              return (
                <option key={slot.label} value={slot.label} disabled={isFull}>
                  {getSlotLabel(slot.label, slot.capacity, slot.serviceType, slot.fee, isFull)}
                </option>
              )
            })}
          </select>
          {error?.timeSlot && <p className="text-xs text-destructive mt-1">{error.timeSlot}</p>}
          {!selectedDate && (
            <p className="text-xs text-destructive mt-1">You must select a date before selecting a time slot.</p>
          )}
          {selectedDate && (
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              * Grayed out time slots are full.
            </p>
          )}
          {selectedDate && availableSlots.length === 0 && (
            <p className="text-xs text-destructive mt-1">All time slots are full for this date.</p>
          )}
          {pizza.timeSlot && (() => {
            const selectedSlot = allSlots.find(s => s.label === pizza.timeSlot)
            if (selectedSlot?.location) {
              return (
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  📍 {selectedSlot.location}
                </p>
              )
            }
            return null
          })()}
        </div>
      </div>

      {/* Extra toppings (shown for all pizza types except Cheese) */}
      {pizza.type && pizza.type !== 'Cheese' && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-foreground mb-2">Extra Toppings (optional)</p>
          <div className="flex flex-wrap gap-2">
            {EXTRA_TOPPINGS.map(topping => {
              const selected = pizza.toppings.includes(topping.id)
              return (
                <button
                  key={topping.id}
                  type="button"
                  onClick={() => toggleTopping(topping.id)}
                  className={[
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95',
                    selected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:border-primary/60',
                  ].join(' ')}
                >
                  {topping.label} +${topping.price}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Special instructions / comments */}
      <div className="mt-3">
        <label className="block text-xs font-semibold text-foreground mb-1">
          Special Instructions (optional)
        </label>
        <textarea
          value={pizza.comments ?? ''}
          onChange={e => onChange(pizza.id, { comments: e.target.value })}
          placeholder="Any special requests for this pizza? e.g. extra crispy, light sauce…"
          rows={2}
          className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none placeholder:text-muted-foreground/60"
        />
      </div>
    </div>
  )
}
