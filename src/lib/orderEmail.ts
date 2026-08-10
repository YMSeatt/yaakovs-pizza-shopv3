import { blink } from './blink'
import type { PizzaItem } from '../types/pizza'
import { PIZZA_TYPES, EXTRA_TOPPINGS } from '../types/pizza'

interface SendOrderEmailParams {
  customerName: string
  customerEmail: string
  customerPhone: string
  deliveryAddress?: string
  pickupLocation?: string
  orderDate: string
  pizzas: PizzaItem[]
  subtotal: number
  serviceFees?: { label: string; amount: number }[]
  serviceFeesTotal?: number
  tip: number
  totalPrice: number
  paymentMethod: string
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

function pizzaSubtotal(pizza: PizzaItem): { base: number; toppingsCost: number; total: number } {
  const base = pizza.type ? PIZZA_TYPES[pizza.type].basePrice : 0
  const toppingsCost = pizza.toppings.reduce((sum, tid) => {
    const t = EXTRA_TOPPINGS.find(t => t.id === tid)
    return sum + (t ? t.price : 0)
  }, 0)
  return { base, toppingsCost, total: base + toppingsCost }
}

function buildPizzaRows(pizzas: PizzaItem[]): string {
  return pizzas.map((pizza, i) => {
    const typeName = pizza.type ? PIZZA_TYPES[pizza.type].name : 'Pizza'
    const { base, toppingsCost, total } = pizzaSubtotal(pizza)
    const toppingLabels = pizza.toppings
      .map(tid => EXTRA_TOPPINGS.find(t => t.id === tid))
      .filter(Boolean)
      .map(t => `${t!.label} (+$${t!.price})`)

    return `
      <tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f0e8de; vertical-align: top;">
          <div style="font-weight: 600; color: #2d1a0e; margin-bottom: 2px;">
            ${i + 1}. ${typeName}
          </div>
          ${toppingLabels.length > 0 ? `
            <div style="font-size: 13px; color: #8b6145; margin-top: 4px;">
              Extra: ${toppingLabels.join(', ')}
            </div>
          ` : ''}
          ${pizza.comments ? `
            <div style="font-size: 13px; color: #5c3d2a; margin-top: 4px; font-style: italic;">
              📝 ${pizza.comments}
            </div>
          ` : ''}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f0e8de; text-align: right; vertical-align: top; white-space: nowrap;">
          <div style="color: #9b2a0a; font-weight: 700;">$${total}</div>
          ${toppingsCost > 0 ? `
            <div style="font-size: 12px; color: #8b6145;">Base $${base} + extras $${toppingsCost}</div>
          ` : `
            <div style="font-size: 12px; color: #8b6145;">Base $${base}</div>
          `}
        </td>
      </tr>
    `
  }).join('')
}

function buildPlainText(params: SendOrderEmailParams): string {
  const { customerName, deliveryAddress, pickupLocation, orderDate, pizzas, subtotal, serviceFees, serviceFeesTotal, tip, totalPrice } = params

  // Find earliest time slot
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
  const sorted = [...pizzas].sort((a, b) => timeToMinutes(a.timeSlot) - timeToMinutes(b.timeSlot))
  const earliestTimeStr = sorted[0]?.timeSlot || ''

  const lines: string[] = [
    `Hi ${customerName}!`,
    '',
    `Thank you for your order at Yaakovs' Pizza Shop! 🍕`,
    '',
    '--- YOUR PIZZAS ---',
    '',
  ]

  for (let i = 0; i < pizzas.length; i++) {
    const pizza = pizzas[i]
    const typeName = pizza.type ? PIZZA_TYPES[pizza.type].name : 'Pizza'
    const { total } = pizzaSubtotal(pizza)
    const toppingLabels = pizza.toppings
      .map(tid => EXTRA_TOPPINGS.find(t => t.id === tid)?.label)
      .filter(Boolean)

    lines.push(`${i + 1}. ${typeName} — ${total}`)
    if (toppingLabels.length > 0) lines.push(`   Extra: ${toppingLabels.join(', ')}`)
    if (pizza.comments) lines.push(`   Note: ${pizza.comments}`)
  }

  lines.push('')
  lines.push(`Subtotal: $${subtotal.toFixed(2)}`)
  if (serviceFees && serviceFeesTotal && serviceFeesTotal > 0) {
  for (const fee of serviceFees) {
    lines.push(`Service Fee — ${fee.label}: $${fee.amount.toFixed(2)}`)
  }
  }
  if (tip > 0) lines.push(`Tip: +$${tip.toFixed(2)}`)
  lines.push(`TOTAL: $${totalPrice.toFixed(2)}`)
  lines.push('')
  lines.push('--- ORDER DETAILS ---')
  lines.push('')
  lines.push(`Date: ${formatDate(orderDate)}`)
  lines.push(`Time: ${earliestTimeStr}`)
  if (deliveryAddress) {
    lines.push(`Delivering to: ${deliveryAddress}`)
  } else if (pickupLocation) {
    lines.push(`Pickup: ${pickupLocation}`)
  } else {
    lines.push('Pickup: 5142 S Holly Street (Yavneh Building), Seattle, WA 98118')
    lines.push('Enter driveway from Holly St. First building on the right. Ring the doorbell.')
  }
  lines.push('')
  lines.push('--- FORGOT TO PAY? ---')
  lines.push('')
  lines.push('Venmo: https://www.venmo.com/u/yaakovspizza')
  lines.push('PayPal: https://paypal.me/yaakovspizza?country.x=US&locale.x=en_US')
  lines.push('')
  lines.push('--- QUESTIONS? ---')
  lines.push('')
  lines.push('Call or text Yaakov at (206) 681-3432')
  lines.push('')
  lines.push("— Yaakovs' Pizza Shop 🍕")

  return lines.filter(l => l !== undefined).join('\n')
}

export async function sendOrderConfirmationEmail(params: SendOrderEmailParams): Promise<void> {
  const { customerName, customerEmail, customerPhone, deliveryAddress, pickupLocation, orderDate, pizzas, subtotal, serviceFees, serviceFeesTotal, tip, totalPrice } = params

  const formattedDate = formatDate(orderDate)

  // Find earliest time slot across all pizzas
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
  const sorted = [...pizzas].sort((a, b) => timeToMinutes(a.timeSlot) - timeToMinutes(b.timeSlot))
  const earliestTimeStr = sorted[0]?.timeSlot || ''

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Pizza Order Confirmation</title>
</head>
<body style="margin: 0; padding: 0; background-color: #fdf8f3; font-family: Arial, Helvetica, sans-serif;">

  <div style="max-width: 600px; margin: 0 auto; padding: 20px 16px;">

    <!-- Header -->
    <div style="background: linear-gradient(135deg, #9b2a0a 0%, #c0392b 100%); border-radius: 16px 16px 0 0; padding: 32px 24px; text-align: center;">
      <div style="font-size: 40px; margin-bottom: 8px;">🍕</div>
      <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">
        Yaakovs' Pizza Shop
      </h1>
      <p style="margin: 6px 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">
        Artisan pizzas, made with love — Seattle's finest
      </p>
    </div>

    <!-- Green success banner -->
    <div style="background-color: #dcfce7; border-left: 4px solid #16a34a; padding: 16px 20px;">
      <p style="margin: 0; color: #15803d; font-weight: 700; font-size: 16px;">
        ✅ Order Confirmed!
      </p>
      <p style="margin: 4px 0 0; color: #166534; font-size: 14px;">
        Hi <strong>${customerName}</strong>, your order has been received.
      </p>
    </div>

    <!-- Main card -->
    <div style="background: #ffffff; padding: 24px; border: 1px solid #f0e8de; border-top: none;">

      <!-- 1. YOUR PIZZAS (with costs, service fee, and total) -->
      <h2 style="margin: 0 0 12px; font-size: 16px; color: #9b2a0a; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">
        🍕 Your Pizzas
      </h2>
      <table style="width: 100%; border-collapse: collapse; border-radius: 10px; overflow: hidden; border: 1px solid #f0e8de; margin-bottom: 16px;">
        <thead>
          <tr style="background: #fdf8f3;">
            <th style="padding: 10px 16px; text-align: left; font-size: 12px; color: #8b6145; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700;">Pizza</th>
            <th style="padding: 10px 16px; text-align: right; font-size: 12px; color: #8b6145; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${buildPizzaRows(pizzas)}
        </tbody>
        <tfoot>
          <tr style="background: #fdf8f3;">
            <td style="padding: 10px 16px; font-size: 13px; color: #8b6145; font-weight: 600;">Subtotal</td>
            <td style="padding: 10px 16px; font-size: 13px; color: #2d1a0e; font-weight: 700; text-align: right;">$${subtotal.toFixed(2)}</td>
          </tr>
          ${serviceFees && serviceFeesTotal && serviceFeesTotal > 0 ? serviceFees.map(fee => `
          <tr style="background: #fffbeb;">
            <td style="padding: 10px 16px; font-size: 13px; color: #92400e; font-weight: 600;">Service Fee — ${fee.label}</td>
            <td style="padding: 10px 16px; font-size: 13px; color: #92400e; font-weight: 700; text-align: right;">$${fee.amount.toFixed(2)}</td>
          </tr>
          `).join('') : ''}
          ${tip > 0 ? `
          <tr style="background: #f0fdf4;">
            <td style="padding: 10px 16px; font-size: 13px; color: #166534; font-weight: 600;">Tip 🙏</td>
            <td style="padding: 10px 16px; font-size: 13px; color: #15803d; font-weight: 700; text-align: right;">+$${tip.toFixed(2)}</td>
          </tr>
          ` : ''}
          <tr style="background: #9b2a0a;">
            <td style="padding: 14px 16px; font-size: 15px; color: #ffffff; font-weight: 800;">Total</td>
            <td style="padding: 14px 16px; font-size: 18px; color: #ffffff; font-weight: 800; text-align: right;">$${totalPrice.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      <!-- 2. ORDER DETAILS: Date, Location, Time (consolidated) -->
      <div style="background: #fdf8f3; border: 1px solid #f0e8de; border-radius: 10px; padding: 14px 16px; margin-bottom: 16px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 6px 0; font-size: 13px; color: #8b6145; font-weight: 600; width: 36%;">📅 Date</td>
            <td style="padding: 6px 0; font-size: 14px; color: #2d1a0e; font-weight: 700;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-size: 13px; color: #8b6145; font-weight: 600; vertical-align: top;">📍 ${deliveryAddress ? 'Delivering to' : 'Pickup'}</td>
            <td style="padding: 6px 0; font-size: 14px; color: #2d1a0e; font-weight: 700; line-height: 1.4;">${
              deliveryAddress
                ? deliveryAddress
                : pickupLocation
                  ? pickupLocation
                  : '5142 S Holly Street (Yavneh Building)<br/><span style="font-size: 12px; font-weight: 400; color: #5c3d2a;">Enter driveway from Holly St. First building on the right. Ring the doorbell.</span>'
            }</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-size: 13px; color: #8b6145; font-weight: 600;">🕐 Time</td>
            <td style="padding: 6px 0; font-size: 14px; color: #2d1a0e; font-weight: 700;">${earliestTimeStr}</td>
          </tr>
        </table>
      </div>

      <!-- 3. FORGOT TO PAY (bigger) -->
      <div style="background: #fff7ed; border: 2px solid #fb923c; border-radius: 12px; padding: 20px 24px; text-align: center; margin-bottom: 16px;">
        <p style="margin: 0 0 10px; font-size: 18px; color: #9a3412; font-weight: 800;">
          💳 Forgot to pay?
        </p>
        <p style="margin: 0 0 14px; font-size: 14px; color: #78350f;">
          No worries — you can pay now using one of the links below:
        </p>
        <table style="margin: 0 auto; border-collapse: collapse;">
          <tr>
            <td style="padding: 0 8px;">
              <a href="https://www.venmo.com/u/yaakovspizza" style="display: inline-block; padding: 12px 28px; background-color: #3D95CE; color: #ffffff; font-weight: 700; font-size: 15px; text-decoration: none; border-radius: 8px; letter-spacing: 0.5px;">
                Venmo 💚
              </a>
            </td>
            <td style="padding: 0 8px;">
              <a href="https://paypal.me/yaakovspizza?country.x=US&locale.x=en_US" style="display: inline-block; padding: 12px 28px; background-color: #003087; color: #ffffff; font-weight: 700; font-size: 15px; text-decoration: none; border-radius: 8px; letter-spacing: 0.5px;">
                PayPal 💙
              </a>
            </td>
          </tr>
        </table>
      </div>

      <!-- 4. QUESTIONS — CALL YAAKOV -->
      <div style="background: #fdf8f3; border: 1px solid #f0e8de; border-radius: 10px; padding: 16px; text-align: center;">
        <p style="margin: 0; font-size: 15px; color: #5c3d2a; font-weight: 600;">
          Questions? Call or text Yaakov
        </p>
        <p style="margin: 6px 0 0;">
          <a href="tel:2066813432" style="color: #9b2a0a; font-weight: 800; font-size: 20px; text-decoration: none;">(206) 681-3432</a>
        </p>
      </div>

    </div>

    <!-- Footer -->
    <div style="background: #2d1a0e; border-radius: 0 0 16px 16px; padding: 20px 24px; text-align: center;">
      <p style="margin: 0; color: rgba(255,255,255,0.7); font-size: 13px;">
        Thank you for choosing Yaakovs' Pizza Shop 🍕
      </p>
      <p style="margin: 6px 0 0; color: rgba(255,255,255,0.5); font-size: 12px;">
        5142 S Holly Street (Yavneh Building), Seattle, WA 98118
      </p>
    </div>

  </div>
</body>
</html>
  `.trim()

  await blink.notifications.email({
    to: customerEmail,
    replyTo: 'yaakovpizzashop@gmail.com',
    subject: 'Your Pizza Order Confirmation 🍕',
    html,
    text: buildPlainText(params),
  })
}
