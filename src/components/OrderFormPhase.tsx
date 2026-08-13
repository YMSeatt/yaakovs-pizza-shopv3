import { User, Phone, CalendarDays, Mail, Plus, ShoppingCart } from 'lucide-react'
import { PizzaCalendar } from './PizzaCalendar'
import { PizzaRow } from './PizzaRow'
import type { PizzaItem, SlotConfig } from '../types/pizza'

interface OrderFormPhaseProps {
  firstName: string
  setFirstName: (val: string) => void
  phone: string
  setPhone: (val: string) => void
  email: string
  setEmail: (val: string) => void
  deliveryStreet: string
  setDeliveryStreet: (val: string) => void
  deliveryCity: string
  setDeliveryCity: (val: string) => void
  deliveryState: string
  setDeliveryState: (val: string) => void
  deliveryZip: string
  setDeliveryZip: (val: string) => void
  hasDelivery: boolean
  resolvedSlots: SlotConfig[]
  selectedDate: string
  setSelectedDate: (val: string) => void
  pizzas: PizzaItem[]
  errors: Record<string, string>
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>
  pizzaErrors: Record<string, { type?: string; timeSlot?: string }>
  availableDates: string[]
  slotCounts: Record<string, number>
  subtotal: number
  addPizza: () => void
  updatePizza: (id: string, updates: Partial<PizzaItem>) => void
  removePizza: (id: string) => void
  onAddToCart: () => void
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function OrderFormPhase({
  firstName, setFirstName,
  phone, setPhone,
  email, setEmail,
  deliveryStreet, setDeliveryStreet,
  deliveryCity, setDeliveryCity,
  deliveryState, setDeliveryState,
  deliveryZip, setDeliveryZip,
  hasDelivery,
  resolvedSlots,
  selectedDate, setSelectedDate,
  pizzas,
  errors, setErrors,
  pizzaErrors,
  availableDates,
  slotCounts,
  subtotal,
  addPizza, updatePizza, removePizza,
  onAddToCart
}: OrderFormPhaseProps) {
  const errBorder = 'border-2 border-red-500 ring-2 ring-red-200'
  const okBorder = 'border border-input'

  return (
    <div className="space-y-10 animate-fade-in pb-12">

      {/* HEADER INFORMATION */}
      <div className="bg-primary/5 rounded-2xl p-5 border border-primary/15 text-center">
        <h2 className="text-lg font-black text-primary">Place Your Pizza Order</h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
          Choose your date, design your artisanal pizzas, select your delivery or pickup slot, and complete payment. Simple and delicious!
        </p>
      </div>

      {/* STEP 1 — Customer Info */}
      <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border/50">
          <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-xs font-black shrink-0">1</div>
          <div>
            <h2 className="text-sm font-black text-foreground uppercase tracking-wider">Your Information</h2>
            <p className="text-[11px] text-muted-foreground">Used for order confirmation and contact</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <User size={13} className="text-primary" /> Full Name
            </label>
            <input
              type="text"
              value={firstName}
              onChange={e => { setFirstName(e.target.value); setErrors(p => ({ ...p, firstName: '' })) }}
              placeholder="John Smith"
              className={[
                'w-full rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                errors.firstName ? errBorder : okBorder,
              ].join(' ')}
            />
            {errors.firstName && <p className="text-xs text-red-600 font-semibold mt-1">{errors.firstName}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Phone size={13} className="text-primary" /> Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={e => { setPhone(e.target.value); setErrors(p => ({ ...p, phone: '' })) }}
              placeholder="(206) 555-0100"
              className={[
                'w-full rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                errors.phone ? errBorder : okBorder,
              ].join(' ')}
            />
            {errors.phone && <p className="text-xs text-red-600 font-semibold mt-1">{errors.phone}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Mail size={13} className="text-primary" /> Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })) }}
              placeholder="you@example.com"
              className={[
                'w-full rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                errors.email ? errBorder : okBorder,
              ].join(' ')}
            />
            {errors.email && <p className="text-xs text-red-600 font-semibold mt-1">{errors.email}</p>}
            <p className="text-[10px] text-muted-foreground mt-1.5">We will email your confirmation and receipt here.</p>
          </div>
        </div>
      </section>

      {/* STEP 2 — Date selection */}
      <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border/50">
          <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-xs font-black shrink-0">2</div>
          <div>
            <h2 className="text-sm font-black text-foreground uppercase tracking-wider">Pick a Date</h2>
            <p className="text-[11px] text-muted-foreground">Select from our active baking dates</p>
          </div>
        </div>

        {errors.date && <p className="text-xs text-red-600 font-semibold bg-red-50 p-2.5 rounded-lg border border-red-200">{errors.date}</p>}

        <PizzaCalendar
          availableDates={availableDates}
          selectedDate={selectedDate}
          onSelect={d => { setSelectedDate(d); setErrors(p => ({ ...p, date: '' })) }}
        />

        {selectedDate && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-800 text-xs font-semibold flex items-center gap-1.5">
            <span>✓ Selected Date:</span>
            <span className="font-extrabold">{formatDate(selectedDate)}</span>
          </div>
        )}
      </section>

      {/* STEP 3 — Pizza Builder */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border/10">
          <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-xs font-black shrink-0">3</div>
          <div>
            <h2 className="text-sm font-black text-foreground uppercase tracking-wider">Build Your Pizza Order</h2>
            <p className="text-[11px] text-muted-foreground">Customize your pizzas, toppings, and select slot</p>
          </div>
        </div>

        <div className="bg-muted/40 rounded-xl p-4 text-xs text-muted-foreground leading-relaxed border border-border/60">
          🍕 <span className="font-bold text-foreground">Artisan Recipe Base:</span> All our pizzas start with our hand-stretched slow-rising sourdough base, homemade slow-simmered marinara sauce, Seattle's premium three-cheese blend, and gourmet pizza herbs.
        </div>

        <div className="space-y-4">
          {pizzas.map((pizza, i) => {
            const orderTimeSlot = pizzas.find(p => p.timeSlot)?.timeSlot || ''
            return (
              <PizzaRow
                key={pizza.id}
                pizza={pizza}
                index={i}
                selectedDate={selectedDate}
                resolvedSlots={selectedDate ? resolvedSlots : []}
                slotCounts={selectedDate ? slotCounts : {}}
                orderTimeSlot={orderTimeSlot}
                onChange={updatePizza}
                onRemove={removePizza}
                error={pizzaErrors[pizza.id]}
              />
            )
          })}
        </div>

        {/* Add Another Pizza button */}
        {(() => {
          const orderTimeSlot = pizzas.find(p => p.timeSlot)?.timeSlot || ''
          const canAddPizza = (() => {
            if (!selectedDate) return false
            if (!orderTimeSlot) return true // first pizza can always be added
            const slot = (selectedDate ? resolvedSlots : []).find(s => s.label === orderTimeSlot)
            if (!slot) return false
            const used = (selectedDate ? slotCounts : {})[orderTimeSlot] || 0
            const totalUsed = used + pizzas.filter(p => p.timeSlot === orderTimeSlot).length
            return totalUsed < slot.capacity
          })()

          return (
            <button
              onClick={addPizza}
              disabled={!canAddPizza}
              title={!selectedDate ? 'Select a date first' : !canAddPizza ? 'This time slot is at full capacity' : ''}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-dashed border-primary/40 text-primary font-bold text-sm hover:border-primary hover:bg-primary/5 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              <Plus size={16} className="stroke-[2.5]" />
              {!selectedDate ? 'Select a date to add pizzas' : !canAddPizza ? 'Time slot is at full capacity' : 'Add Another Pizza'}
            </button>
          )
        })()}
      </section>

      {/* STEP 4 — Delivery Address (Conditional) */}
      {hasDelivery && (
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4 animate-slide-up">
          <div className="flex items-center gap-2.5 pb-2 border-b border-border/50">
            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-xs font-black shrink-0">4</div>
            <div>
              <h2 className="text-sm font-black text-foreground uppercase tracking-wider">Delivery Details</h2>
              <p className="text-[11px] text-muted-foreground">Provide accurate address for delivery slots</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                value={deliveryStreet}
                onChange={e => { setDeliveryStreet(e.target.value); setErrors(p => ({ ...p, deliveryStreet: '' })) }}
                placeholder="123 Main St, Apt 4B"
                className={[
                  'w-full rounded-xl border px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                  errors.deliveryStreet ? errBorder : okBorder,
                ].join(' ')}
              />
              {errors.deliveryStreet && <p className="text-xs text-red-600 font-semibold mt-1">{errors.deliveryStreet}</p>}
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={deliveryCity}
                  onChange={e => { setDeliveryCity(e.target.value); setErrors(p => ({ ...p, deliveryCity: '' })) }}
                  placeholder="Seattle"
                  className={[
                    'w-full rounded-xl border px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                    errors.deliveryCity ? errBorder : okBorder,
                  ].join(' ')}
                />
                {errors.deliveryCity && <p className="text-xs text-red-600 font-semibold mt-1">{errors.deliveryCity}</p>}
              </div>
              
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  State
                </label>
                <input
                  type="text"
                  value={deliveryState}
                  onChange={e => { setDeliveryState(e.target.value); setErrors(p => ({ ...p, deliveryState: '' })) }}
                  placeholder="WA"
                  className={[
                    'w-full rounded-xl border px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                    errors.deliveryState ? errBorder : okBorder,
                  ].join(' ')}
                />
                {errors.deliveryState && <p className="text-xs text-red-600 font-semibold mt-1">{errors.deliveryState}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  ZIP Code
                </label>
                <input
                  type="text"
                  value={deliveryZip}
                  onChange={e => { setDeliveryZip(e.target.value); setErrors(p => ({ ...p, deliveryZip: '' })) }}
                  placeholder="98118"
                  className={[
                    'w-full rounded-xl border px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all',
                    errors.deliveryZip ? errBorder : okBorder,
                  ].join(' ')}
                />
                {errors.deliveryZip && <p className="text-xs text-red-600 font-semibold mt-1">{errors.deliveryZip}</p>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Add to Cart Footer Summary */}
      <div className="flex flex-col items-stretch gap-3 border-t border-border pt-6 mt-8">
        {(Object.values(errors).some(e => e !== '') || Object.values(pizzaErrors).some(pe => Object.keys(pe).length > 0)) && (
          <div className="text-xs font-bold text-red-600 bg-red-50 border border-red-300 rounded-xl px-4 py-3 text-center animate-fade-in">
            ⚠️ There are incomplete fields or validation errors above. Please review and try again.
          </div>
        )}

        {subtotal > 0 && (
          <div className="text-center text-lg font-black text-foreground">
            Pizzas Subtotal: <span className="text-primary font-sans">${subtotal}</span>
          </div>
        )}

        <button
          onClick={onAddToCart}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-primary text-primary-foreground font-black text-base shadow-lg hover:bg-primary/95 active:scale-95 transition-all cursor-pointer"
        >
          <ShoppingCart size={18} className="stroke-[2.5]" />
          Review and Add to Cart
        </button>
      </div>
    </div>
  )
}
