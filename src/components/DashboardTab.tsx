import { useState } from 'react'
import { useOrders } from '../hooks/useOrders'
import { useAvailableDates } from '../hooks/useAvailableDates'
import { useAllDateSlots } from '../hooks/useDateSlots'
import { dbSlotsToSlotConfig, PIZZA_TYPES, calculateOrderTip } from '../types/pizza'
import { DollarSign, Pizza, TrendingUp, Calendar, AlertCircle, Heart, ChevronDown, ChevronRight } from 'lucide-react'

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
  })
}

interface DashboardTabProps {
  settings?: Record<string, string>
}

export function DashboardTab({ settings }: DashboardTabProps) {
  const { orders } = useOrders()
  const { dates } = useAvailableDates()
  const { slotsByDateId } = useAllDateSlots()

  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({})

  const showSales = settings?.show_sales_on_dashboard !== 'false'
  const showTips = settings?.show_tips_on_dashboard !== 'false'
  const showUncollected = settings?.show_uncollected_on_dashboard !== 'false'

  // Metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  const totalTips = orders.reduce((sum, o) => sum + calculateOrderTip(o, slotsByDateId, dates), 0)
  
  const uncollectedRevenue = orders
    .filter(o => !o.status.includes('paid') || o.status.includes('unpaid'))
    .reduce((sum, o) => sum + (o.totalPrice || 0), 0)

  const activeOrdersCount = orders.filter(o => !(o.status.includes('completed') && o.status.includes('paid') && !o.status.includes('unpaid'))).length
  const completedOrdersCount = orders.filter(o => o.status.includes('completed') && o.status.includes('paid') && !o.status.includes('unpaid')).length

  // Pizza Popularity / Sales Metrics
  const pizzaCounts: Record<string, number> = {}

  // Initialize with all standard pizza types from PIZZA_TYPES so they all show up in the metric
  for (const key of Object.keys(PIZZA_TYPES)) {
    pizzaCounts[key] = 0
  }

  let totalPizzas = 0

  // Slot tracking
  const dateSlotCounts: Record<string, Record<string, number>> = {}

  for (const order of orders) {
    try {
      const pizzas = JSON.parse(order.pizzas)
      for (const p of pizzas) {
        totalPizzas++
        if (p.type) {
          pizzaCounts[p.type] = (pizzaCounts[p.type] || 0) + 1
        }
        if (order.orderDate && p.timeSlot) {
          if (!dateSlotCounts[order.orderDate]) dateSlotCounts[order.orderDate] = {}
          dateSlotCounts[order.orderDate][p.timeSlot] = (dateSlotCounts[order.orderDate][p.timeSlot] || 0) + 1
        }
      }
    } catch {}
  }

  const pizzasSoldByKind = Object.entries(pizzaCounts)
    .sort((a, b) => b[1] - a[1])

  const today = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

  // Sort dates so upcoming is first, over/past days go to the bottom
  const sortedDashboardDates = [...dates].sort((a, b) => {
    const isPastA = a.dateStr < todayStr
    const isPastB = b.dateStr < todayStr
    if (isPastA !== isPastB) {
      return isPastA ? 1 : -1 // Past ones go to the bottom
    }
    return a.dateStr.localeCompare(b.dateStr) // Chronological order
  })

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      
      {/* Top Level KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {showSales && (
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col items-center text-center animate-fade-in">
            <DollarSign className="h-6 w-6 text-green-600 mb-2" />
            <p className="text-2xl font-bold text-foreground">${totalRevenue.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Sales</p>
          </div>
        )}

        {showTips && (
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col items-center text-center animate-fade-in">
            <Heart className="h-6 w-6 text-rose-500 fill-rose-500/15 mb-2" />
            <p className="text-2xl font-bold text-rose-600">${totalTips.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Tips</p>
          </div>
        )}
        
        {showUncollected && (
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col items-center text-center animate-fade-in">
            <AlertCircle className="h-6 w-6 text-red-500 mb-2" />
            <p className="text-2xl font-bold text-red-600">${uncollectedRevenue.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Unpaid</p>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col items-center text-center animate-fade-in">
          <Pizza className="h-6 w-6 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">{totalPizzas}</p>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Pizzas Sold</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col items-center text-center animate-fade-in">
          <TrendingUp className="h-6 w-6 text-blue-500 mb-2" />
          <p className="text-2xl font-bold text-foreground">{activeOrdersCount}</p>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Active Orders</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Popular Items */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <Pizza size={16} className="text-primary" /> Pizzas Sold by Kind
          </h3>
          <div className="space-y-3">
            {pizzasSoldByKind.map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{PIZZA_TYPES[type as keyof typeof PIZZA_TYPES]?.name || type}</span>
                </div>
                <span className="text-sm font-bold">{count} sold</span>
              </div>
            ))}
            {pizzasSoldByKind.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-primary" /> Order Status
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-blue-600">Pending / Active</span>
                <span className="font-bold">{activeOrdersCount}</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-blue-500" style={{ width: `${orders.length ? (activeOrdersCount / orders.length) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-green-600">Completed & Paid</span>
                <span className="font-bold">{completedOrdersCount}</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-green-500" style={{ width: `${orders.length ? (completedOrdersCount / orders.length) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Slots */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
        <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
          <Calendar size={16} className="text-primary" /> Slot Availability By Date
        </h3>
        
        {sortedDashboardDates.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active dates.</p>
        ) : (
          <div className="space-y-4">
            {sortedDashboardDates.map(d => {
              const counts = dateSlotCounts[d.dateStr] || {}
              const dbSlots = slotsByDateId[d.id] || []
              const allSlots = dbSlots.length > 0
                ? dbSlotsToSlotConfig(dbSlots)
                : []
              
              let totalCapacity = 0
              let totalReserved = 0
              
              allSlots.forEach(s => { 
                totalCapacity += s.capacity
                totalReserved += counts[s.label] || 0 
              })
              
              const percentFull = totalCapacity > 0 ? Math.min(100, Math.round((totalReserved / totalCapacity) * 100)) : 0
              const isPast = d.dateStr < todayStr
              const isCollapsed = collapsedDates[d.id] !== undefined ? collapsedDates[d.id] : isPast

              return (
                <div key={d.id} className={`border border-border rounded-xl p-3 transition-all ${isPast ? 'bg-muted/40 opacity-75' : 'bg-card'}`}>
                  <button
                    onClick={() => setCollapsedDates(prev => ({ ...prev, [d.id]: !isCollapsed }))}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <div className="flex items-center gap-2">
                      {isCollapsed ? <ChevronRight size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-primary" />}
                      <span className="font-bold text-foreground text-sm">
                        {formatDate(d.dateStr)}
                      </span>
                      {isPast && (
                        <span className="text-[10px] bg-muted text-muted-foreground font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                          Over
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {totalReserved} / {totalCapacity} Pizzas Booked ({percentFull}%)
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 animate-fade-in">
                      {allSlots.length === 0 ? (
                        <p className="text-xs text-muted-foreground col-span-full">No time slots configured for this date.</p>
                      ) : allSlots.map(slot => {
                        const used = counts[slot.label] || 0
                        const remaining = slot.capacity - used
                        const isFull = remaining <= 0
                        return (
                          <div key={slot.label} className={`p-2 rounded-lg text-center border text-xs ${isFull ? 'bg-red-50 border-red-200 text-red-700' : used > 0 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-green-50 border-green-200 text-green-700'}`}>
                            <div className="font-bold truncate" title={slot.label}>{slot.label}</div>
                            <div className="mt-0.5">{isFull ? 'FULL' : `${remaining} left`}</div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

    </div>
  )
}
