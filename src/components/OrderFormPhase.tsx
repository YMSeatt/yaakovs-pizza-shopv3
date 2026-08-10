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
    <div className="space-y-8 animate-fade-in">
      {/* STEP 1 — Customer Info */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">1</div>
          <h2 className="text-base font-bold text-foreground">Your Information</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <User size={14} /> Full Name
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
            <label className="block text-sm font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Phone size={14} /> Phone Number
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
            <label className="block text-sm font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
              <Mail size={14} /> Email Address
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
            <p className="text-xs text-muted-foreground mt-1">Your order confirmation will be sent here.</p>
          </div>
        </div>
      </section>

      {/* STEP 2 — Date */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">2</div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <CalendarDays size={16} /> Pick a Date
          </h2>
        </div>
        {errors.date && <p className="text-sm text-red-600 font-semibold mb-2">{errors.date}</p>}
        <PizzaCalendar
          availableDates={availableDates}
          selectedDate={selectedDate}
          onSelect={d => { setSelectedDate(d); setErrors(p => ({ ...p, date: '' })) }}
        />
        {selectedDate && (
          <p className="text-sm text-green-700 font-medium mt-2 flex items-center gap-1">
            ✓ Selected: {formatDate(selectedDate)}
          </p>
        )}
      </section>

      {/* STEP 3 — Pizza Builder */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">3</div>
          <h2 className="text-base font-bold text-foreground">Build Your Order</h2>
        </div>

        <div className="bg-muted/50 rounded-xl p-3 mb-4 text-xs text-muted-foreground">
          🍕 All pizzas start with our slow-simmered homemade marinara, Seattle's special three-cheese blend, and artisanal pizza seasoning.
        </div>

        <div className="space-y-3">
          {pizzas.map((pizza, i) => {
            // All pizzas in an order must share the same time slot (locked by first pizza)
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

        {/* Add Another Pizza button — capacity limited to order's time slot */}
        {(() => {
          const orderTimeSlot = pizzas.find(p => p.timeSlot)?.timeSlot || ''
          const canAddPizza = (() => {
            if (!selectedDate) return false
            if (!orderTimeSlot) return true // first pizza can always be added
            const slot = (selectedDate ? resolvedSlots : []).find(s => s.label === orderTimeSlot)
            if (!slot) return false
            const used = (selectedDate ? slotCounts : {})[orderTimeSlot] || 0
            // Total pizzas = existing DB usage + pizzas already in this order
            const totalUsed = used + pizzas.filter(p => p.timeSlot === orderTimeSlot).length
            return totalUsed < slot.capacity
          })()

          return (
            <button
              onClick={addPizza}
              disabled={!canAddPizza}
              title={!selectedDate ? 'Select a date first' : !canAddPizza ? 'This time slot is at full capacity' : ''}
              className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-primary/40 text-primary font-semibold text-sm hover:border-primary hover:bg-primary/5 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-primary/40"
            >
              <Plus size={16} />
              {!selectedDate ? 'Select a date to add pizzas' : !canAddPizza ? 'Time slot is at full capacity' : 'Add Another Pizza'}
            </button>
          )
        })()}
      </section>

      {/* STEP 4 — Delivery Address (Conditional) */}
      {hasDelivery && (
        <section className="animate-slide-up">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">4</div>
            <h2 className="text-base font-bold text-foreground">Delivery Details</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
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
                <label className="block text-sm font-semibold text-foreground mb-1.5">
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
                <label className="block text-sm font-semibold text-foreground mb-1.5">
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
                <label className="block text-sm font-semibold text-foreground mb-1.5">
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

      {/* Add to Cart */}
      <div className="flex flex-col items-stretch gap-2">
        {(Object.values(errors).some(e => e !== '') || Object.values(pizzaErrors).some(pe => Object.keys(pe).length > 0)) && (
          <div className="text-sm font-semibold text-red-600 bg-red-50 border-2 border-red-400 rounded-xl px-4 py-3 text-center animate-fade-in mb-1">
            ⚠️ There is an error above that needs to be corrected.
          </div>
        )}
        {subtotal > 0 && (
          <div className="text-center text-lg font-bold text-foreground">
            Total: <span className="text-primary">${subtotal}</span>
          </div>
        )}
        <button
          onClick={onAddToCart}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-base shadow-lg hover:bg-primary/90 active:scale-95 transition-all"
        >
          <ShoppingCart size={20} />
          Add to Cart
        </button>
      </div>
    </div>
  )
}
