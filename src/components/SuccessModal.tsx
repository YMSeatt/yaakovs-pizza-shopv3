import { CheckCircle } from 'lucide-react'
import type { PizzaItem, SlotConfig } from '../types/pizza'
import { PIZZA_TYPES } from '../types/pizza'

interface SuccessModalProps {
  name: string
  date: string
  pizzas: PizzaItem[]
  paymentMethod?: string
  deliveryAddress?: string
  resolvedSlots?: SlotConfig[]
  total?: number
  onDismiss: () => void
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function SuccessModal({ name, date, pizzas, paymentMethod, deliveryAddress, resolvedSlots, total, onDismiss }: SuccessModalProps) {
  const paymentUrl = paymentMethod === 'paypal'
    ? 'https://paypal.me/yaakovspizza?country.x=US&locale.x=en_US'
    : 'https://www.venmo.com/u/yaakovspizza'

  // Find the earliest time slot
  const to24h = (time12h: string) => {
    if (!time12h) return 9999
    const [time, modifier] = time12h.split(' ')
    let [hours, minutes] = time.split(':')

    if (hours === '12') {
      hours = '00'
    }

    if (modifier === 'PM') {
      hours = parseInt(hours, 10) + 12 + ''
    }

    return parseInt(`${hours}${minutes}`, 10)
  }

  const earliestTimeSlot = pizzas.reduce((earliest, pizza) => {
    const currentTime = to24h(pizza.timeSlot)
    return Math.min(earliest, currentTime)
  }, 9999)

  const earliestTimeStr = pizzas.find(pizza => to24h(pizza.timeSlot) === earliestTimeSlot)?.timeSlot

  // Look up the pickup location from the specific slot the customer selected
  const pickupSlot = earliestTimeStr
    ? resolvedSlots?.find(s => s.label === earliestTimeStr)
    : resolvedSlots?.find(s => s.serviceType === 'pickup' && s.location)
  const pickupLocation = pickupSlot?.location || '5142 S Holly Street (Yavneh Building). Enter the driveway from Holly Street. Pickup will be at the first building on the right. Ring the doorbell when you arrive.'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col items-center text-center gap-3 mb-6">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle size={40} className="text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Order Placed! 🎉</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Thank you <span className="font-semibold text-foreground">{name}</span>, your order for{' '}
            <span className="font-semibold text-primary">{formatDate(date)}</span> is confirmed!
          </p>
        </div>

        <div className="bg-muted rounded-xl p-3 mb-4 space-y-1">
          {pizzas.map((pizza, i) => (
            <div key={pizza.id} className="text-sm text-foreground">
              <span className="font-medium">
                {i + 1}. {pizza.type ? PIZZA_TYPES[pizza.type].name : 'Pizza'}
              </span>
              <span className="text-muted-foreground"> @ {pizza.timeSlot}</span>
            </div>
          ))}
        </div>

        <div className="bg-primary/10 rounded-xl p-5 mb-5 text-center">
          <p className="text-sm text-primary font-semibold leading-relaxed">
            📧 An order confirmation email has been sent to you with your full order details and {deliveryAddress ? 'delivery' : 'pickup'} time. Check your junk email folder if you don't see it.
          </p>
        </div>

        {/* Payment action box — moved above the date/time/pickup info */}
        {paymentMethod && (
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 text-center mb-5">
            <p className="text-sm text-blue-900 font-bold mb-3">
              Action Required: Complete your payment
            </p>
            <a
              href={paymentUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center w-full py-3 rounded-xl bg-[#003087] text-white font-bold text-sm hover:bg-[#003087]/90 active:scale-95 transition-all shadow-md"
              style={paymentMethod === 'venmo' ? { backgroundColor: '#3D95CE' } : {}}
            >
              Click here to pay {total ? `$${total.toFixed(2)}` : ''} with {paymentMethod === 'paypal' ? 'PayPal' : 'Venmo'}
            </a>
          </div>
        )}

        <div className="mt-0 bg-muted/30 border border-border rounded-xl p-5 text-left space-y-4">
          <div className="flex justify-between items-center pb-4 border-b border-border/50">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Date</p>
              <p className="font-bold text-foreground">{formatDate(date)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Time</p>
              <p className="font-bold text-primary">{earliestTimeStr || 'TBD'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              {deliveryAddress ? 'Delivery Address' : 'Pickup Instructions'}
            </p>
            {deliveryAddress ? (
              <p className="font-medium text-foreground">{deliveryAddress}</p>
            ) : (
              <p className="font-medium text-foreground text-sm leading-relaxed">
                <span className="font-bold">Pickup Location:</span> {pickupLocation}
              </p>
            )}
          </div>
        </div>

        {paymentMethod ? (
          <div className="space-y-3 mt-4">
            <button
              onClick={onDismiss}
              className="w-full py-2 text-muted-foreground font-semibold text-xs hover:text-foreground transition-colors"
            >
              Close and start new order
            </button>
          </div>
        ) : (
          <button
            onClick={onDismiss}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all"
          >
            Start New Order
          </button>
        )}
      </div>
    </div>
  )
}
