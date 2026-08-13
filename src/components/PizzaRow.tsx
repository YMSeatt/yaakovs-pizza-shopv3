import React from 'react'
import { Trash2, Check, Flame, Sparkles, AlertCircle } from 'lucide-react'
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

// Visual identifiers for pizza cards
const PIZZA_CARD_META: Record<string, { emoji: string; bgClass: string; borderClass: string; iconColor: string }> = {
  Cheese: { emoji: '🧀', bgClass: 'from-amber-500/5 to-orange-500/5', borderClass: 'border-amber-500/20', iconColor: 'text-amber-500' },
  Hawaiian: { emoji: '🍍', bgClass: 'from-yellow-500/5 to-amber-500/5', borderClass: 'border-yellow-500/20', iconColor: 'text-yellow-600' },
  Veggie: { emoji: '🥦', bgClass: 'from-green-500/5 to-emerald-500/5', borderClass: 'border-green-500/20', iconColor: 'text-green-600' },
  Italiano: { emoji: '🍅', bgClass: 'from-red-500/5 to-amber-500/5', borderClass: 'border-red-500/20', iconColor: 'text-red-500' },
  Custom: { emoji: '✨', bgClass: 'from-purple-500/5 to-indigo-500/5', borderClass: 'border-purple-500/20', iconColor: 'text-purple-500' },
}

export function PizzaRow({
  pizza,
  index,
  selectedDate,
  resolvedSlots,
  slotCounts,
  orderTimeSlot,
  onChange,
  onRemove,
  error
}: PizzaRowProps) {

  const toggleTopping = (tid: ToppingId) => {
    const current = pizza.toppings
    const next = current.includes(tid)
      ? current.filter(t => t !== tid)
      : [...current, tid]
    onChange(pizza.id, { toppings: next })
  }

  const allSlots = resolvedSlots
  const price = pizzaPrice(pizza)

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-6 animate-slide-up hover:border-primary/20 transition-all duration-300">

      {/* Pizza Row Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-black">
            {index + 1}
          </span>
          <span className="text-sm font-extrabold text-foreground uppercase tracking-wider">
            Pizza Choice
          </span>
        </div>
        <div className="flex items-center gap-3">
          {price > 0 && (
            <span className="text-base font-black text-primary">${price}</span>
          )}
          <button
            onClick={() => onRemove(pizza.id)}
            className="p-1.5 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-600 active:scale-95 transition-all"
            title="Remove Pizza"
            aria-label="Remove pizza"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* 1. PIZZA TYPE SELECTION (PREMIUM VISUAL CARDS GRID) */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Select Pizza Base
        </label>

        {error?.type && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 bg-red-50 p-2 rounded-lg border border-red-200">
            <AlertCircle size={12} /> {error.type}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.entries(PIZZA_TYPES).map(([key, item]) => {
            const isSelected = pizza.type === key
            const meta = PIZZA_CARD_META[key] || PIZZA_CARD_META.Custom

            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange(pizza.id, { type: key as PizzaTypeName, toppings: [] })}
                className={`text-left p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer flex gap-3 relative overflow-hidden group ${
                  isSelected
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border bg-card hover:bg-muted/30 hover:border-border-hover'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-0 right-0 bg-primary text-primary-foreground p-1 rounded-bl-lg">
                    <Check size={10} className="stroke-[3]" />
                  </div>
                )}
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.bgClass} border ${meta.borderClass} flex items-center justify-center text-xl shrink-0 transform group-hover:scale-105 transition-transform`}>
                  {meta.emoji}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-extrabold text-sm text-foreground leading-none">{item.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                      ${item.basePrice}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-normal line-clamp-2 pr-2">
                    {item.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* 2. TIME SLOT SELECTION (PREMIUM INTERACTIVE GRID CHIPS) */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Choose Delivery / Pickup Time Slot
        </label>

        {error?.timeSlot && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1 bg-red-50 p-2 rounded-lg border border-red-200">
            <AlertCircle size={12} /> {error.timeSlot}
          </p>
        )}

        {!selectedDate ? (
          <div className="bg-muted/40 border border-border/80 rounded-xl p-4 text-center">
            <p className="text-xs text-muted-foreground font-semibold">
              ⚠️ Please pick a date under Step 2 above to view available pickup & delivery slots.
            </p>
          </div>
        ) : allSlots.length === 0 ? (
          <div className="bg-red-50/50 border border-red-100 rounded-xl p-4 text-center text-xs text-red-700">
            No time slots configured by the admin for this day. Please check back later.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1.5 scrollbar-thin">
            {allSlots.map(slot => {
              const used = slotCounts[slot.label] || 0
              const isFull = used >= slot.capacity
              const isSelected = pizza.timeSlot === slot.label
              const remaining = Math.max(0, slot.capacity - used)
              const isDelivery = slot.serviceType === 'delivery'

              return (
                <button
                  key={slot.label}
                  type="button"
                  disabled={isFull}
                  onClick={() => onChange(pizza.id, { timeSlot: slot.label })}
                  className={`text-left p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer text-xs ${
                    isSelected
                      ? 'border-primary bg-primary/10 font-bold ring-1 ring-primary'
                      : isFull
                      ? 'opacity-40 bg-muted border-border cursor-not-allowed'
                      : 'border-border bg-card hover:bg-muted/40 hover:border-border-hover'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm shrink-0">{isDelivery ? '🚚' : '🏪'}</span>
                    <div className="min-w-0">
                      <p className="font-extrabold text-foreground truncate leading-snug">{slot.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {isFull ? 'FULLY BOOKED' : `${remaining} spots remaining`}
                        {slot.fee > 0 ? ` • $${slot.fee} fee` : ''}
                      </p>
                    </div>
                  </div>
                  {isSelected && <Check size={14} className="text-primary shrink-0 stroke-[3.5]" />}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. EXTRA TOPPINGS (PREMIUM ROUNDED CHIPS) */}
      {pizza.type && pizza.type !== 'Cheese' && (
        <div className="space-y-2.5 border-t border-border/50 pt-4 animate-fade-in">
          <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Customize Extra Toppings (Optional)
          </label>
          <div className="flex flex-wrap gap-2">
            {EXTRA_TOPPINGS.map(topping => {
              const selected = pizza.toppings.includes(topping.id)
              return (
                <button
                  key={topping.id}
                  type="button"
                  onClick={() => toggleTopping(topping.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 active:scale-95 flex items-center gap-1 cursor-pointer ${
                    selected
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-card text-foreground border-border hover:bg-muted/50 hover:border-border-hover'
                  }`}
                >
                  {selected && <Check size={11} className="stroke-[3.5]" />}
                  <span>{topping.label}</span>
                  <span className={`text-[10px] ${selected ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                    +${topping.price}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 4. SPECIAL INSTRUCTIONS (PREMIUM FIELD) */}
      <div className="space-y-1.5 border-t border-border/50 pt-4">
        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Special Instructions (Optional)
        </label>
        <textarea
          value={pizza.comments ?? ''}
          onChange={e => onChange(pizza.id, { comments: e.target.value })}
          placeholder="e.g. Well done / extra crispy, light sauce, etc..."
          rows={2}
          className="w-full rounded-xl border border-input p-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none placeholder:text-muted-foreground/50"
        />
      </div>
    </div>
  )
}
