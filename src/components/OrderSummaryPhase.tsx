import { DollarSign } from 'lucide-react'
import { useEffect } from 'react'
import type { PizzaItem } from '../types/pizza'
import { PIZZA_TYPES, EXTRA_TOPPINGS } from '../types/pizza'

interface OrderSummaryPhaseProps {
  firstName: string
  phone: string
  email: string
  deliveryAddress?: string
  selectedDate: string
  pizzas: PizzaItem[]
  subtotal: number
  serviceFees: { label: string; amount: number }[]
  serviceFeesTotal: number
  tip: number
  setTip: (val: number) => void
  total: number
  customTip: string
  setCustomTip: (val: string) => void
  paymentMethod: '' | 'paypal' | 'venmo'
  setPaymentMethod: (val: '' | 'paypal' | 'venmo') => void
  paymentError: string
  setPaymentError: (val: string) => void
  placing: boolean
  onPlaceOrder: () => void
  onBack: () => void
}

const TIP_PRESETS = [0, 3, 5, 10]

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function OrderSummaryPhase({
  firstName, phone, email, deliveryAddress, selectedDate, pizzas,
  subtotal, serviceFees, serviceFeesTotal, tip, setTip, total,
  customTip, setCustomTip,
  paymentMethod, setPaymentMethod,
  paymentError, setPaymentError,
  placing, onPlaceOrder, onBack
}: OrderSummaryPhaseProps) {

  // Scroll to top when entering this phase
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold text-foreground mb-1">Order Summary</h2>
        <p className="text-sm text-muted-foreground">Review your order and choose a payment method.</p>
      </div>

      {/* Recap */}
      <div className="bg-muted rounded-2xl p-3 space-y-2">
        <div className="flex justify-between items-start text-sm">
          <span className="text-muted-foreground">Name:</span>
          <span className="font-semibold text-right">{firstName}</span>
        </div>
        {deliveryAddress && (
          <div className="flex justify-between items-start text-sm">
            <span className="text-muted-foreground">Delivery Address:</span>
            <span className="font-semibold text-right max-w-[200px]">{deliveryAddress}</span>
          </div>
        )}
        <div className="flex justify-between items-start text-sm">
          <span className="text-muted-foreground">Phone:</span>
          <span className="font-semibold text-right">{phone}</span>
        </div>
        <div className="flex justify-between items-start text-sm">
          <span className="text-muted-foreground">Email:</span>
          <span className="font-semibold text-right">{email}</span>
        </div>
        <div className="flex justify-between items-start text-sm">
          <span className="text-muted-foreground">Date:</span>
          <span className="font-semibold text-right">{formatDate(selectedDate)}</span>
        </div>
        <hr className="border-border my-1" />
        {pizzas.map((pizza, i) => {
          const base = pizza.type ? PIZZA_TYPES[pizza.type].basePrice : 0
          const toppingsCost = pizza.toppings.reduce((s, tid) => {
            const t = EXTRA_TOPPINGS.find(t => t.id === tid)
            return s + (t ? t.price : 0)
          }, 0)
          const pizzaSubtotal = base + toppingsCost
          return (
            <div key={pizza.id} className="text-sm pb-1">
              <div className="flex justify-between">
                <span className="font-medium text-foreground">
                  {i + 1}. {pizza.type ? PIZZA_TYPES[pizza.type].name : 'Pizza'} @ {pizza.timeSlot}
                </span>
                <span className="font-bold text-primary">${pizzaSubtotal}</span>
              </div>
              {pizza.toppings.length > 0 && (
                <div className="text-xs font-medium text-foreground/80 pl-4 mt-0.5">
                  + {pizza.toppings.map(tid => EXTRA_TOPPINGS.find(t => t.id === tid)?.label).filter(Boolean).join(', ')}
                </div>
              )}
              {pizza.comments && (
                <div className="text-xs font-medium text-foreground/80 pl-4 mt-0.5 italic">
                  📝 "{pizza.comments}"
                </div>
              )}
            </div>
          )
        })}
        <hr className="border-border my-1" />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground font-semibold">Subtotal</span>
          <span className="font-semibold">${subtotal}</span>
        </div>
        {serviceFees.map((fee, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-semibold">Service Fee — {fee.label}</span>
            <span className="font-semibold text-amber-700">${fee.amount.toFixed(2)}</span>
          </div>
        ))}
        {tip > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-semibold">Tip</span>
            <span className="font-semibold text-green-700">+${tip}</span>
          </div>
        )}
        <div className="flex items-center justify-between font-bold text-base">
          <span>Total</span>
          <span className="text-primary text-xl">${total}</span>
        </div>
      </div>

      {/* Tip */}
      <div>
        <h3 className="font-bold text-foreground mb-1 flex items-center gap-2">
          <DollarSign size={16} className="text-green-600" /> Add a Tip (optional)
        </h3>
        <p className="text-xs text-muted-foreground mb-3">100% goes to the pizza maker — thank you! 🙏</p>
        <div className="grid grid-cols-4 gap-2 mb-3">
          {TIP_PRESETS.map(amount => (
            <button
              key={amount}
              onClick={() => { setTip(amount); setCustomTip('') }}
              className={[
                'py-2.5 rounded-xl text-sm font-bold border-2 transition-all active:scale-95',
                tip === amount && customTip === ''
                  ? 'bg-green-600 text-white border-green-600 shadow-md'
                  : 'bg-background text-foreground border-border hover:border-green-500 hover:text-green-700',
              ].join(' ')}
            >
              {amount === 0 ? 'No tip' : `$${amount}`}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-muted-foreground shrink-0">Custom:</span>
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-bold">$</span>
            <input
              type="number"
              min="0"
              step="1"
              value={customTip}
              onChange={e => {
                const val = e.target.value
                setCustomTip(val)
                const num = parseFloat(val)
                setTip(isNaN(num) || num < 0 ? 0 : Math.round(num))
              }}
              placeholder="0"
              className="w-full rounded-xl border border-input pl-7 pr-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-green-400/50 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Payment */}
      <div>
        <h3 className="font-bold text-foreground mb-3">Select Payment Method</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'paypal', label: 'PayPal', icon: '💙', color: 'bg-[#003087]/10 border-[#003087]/30' },
            { id: 'venmo', label: 'Venmo', icon: '💚', color: 'bg-[#3D95CE]/10 border-[#3D95CE]/30' },
          ].map(opt => (
            <button
              key={opt.id}
              onClick={() => {
                setPaymentMethod(opt.id as '' | 'paypal' | 'venmo')
                setPaymentError('')
              }}
              className={[
                'flex flex-col items-center gap-2 py-4 px-3 rounded-2xl border-2 transition-all active:scale-95',
                opt.color,
                paymentMethod === opt.id ? 'ring-2 ring-primary ring-offset-2' : '',
              ].join(' ')}
            >
              <span className="text-2xl">{opt.icon}</span>
              <span className="text-sm font-bold text-foreground">{opt.label}</span>
              {paymentMethod === opt.id && (
                <span className="text-xs text-primary font-semibold">✓ Selected</span>
              )}
            </button>
          ))}
        </div>
        {paymentError && <p className="text-sm text-red-600 font-semibold mt-2">{paymentError}</p>}
      </div>

      <div className="flex flex-col gap-3">
        {/* Missing info warning — shown when payment is missing */}
        {paymentError && (
          <div className="flex items-center gap-2 bg-red-50 border-2 border-red-400 rounded-xl px-4 py-3 animate-fade-in">
            <span className="text-red-500 text-lg shrink-0">⚠️</span>
            <p className="text-sm font-semibold text-red-600">{paymentError}</p>
          </div>
        )}
        <button
          onClick={onPlaceOrder}
          disabled={placing}
          className="w-full py-4 rounded-2xl bg-green-600 text-white font-bold text-base shadow-lg hover:bg-green-700 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {placing ? 'Placing Order…' : `🎉 Place Order and go to Payment Screen${total > 0 ? ` — $${total}` : ''}`}
        </button>
        <button
          onClick={onBack}
          className="w-full py-3 rounded-2xl border border-border text-muted-foreground font-semibold text-sm hover:bg-muted active:scale-95 transition-all"
        >
          ← Back to Edit
        </button>
      </div>
    </div>
  )
}