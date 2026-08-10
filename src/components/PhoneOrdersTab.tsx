import { useState } from 'react'
import {
  Phone,
  DollarSign,
  Plus,
  Trash2,
  Search,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Pizza,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  User,
  Hash,
  FileText,
  Clock,
  Pencil,
  X,
} from 'lucide-react'
import { usePhoneOrders, PhonePizzaItem, PhoneOrderData } from '../hooks/usePhoneOrders'
import { PIZZA_TYPES, EXTRA_TOPPINGS, TIME_SLOTS, PizzaTypeName } from '../types/pizza'

const getPhoneOrderSubtotal = (pizzas: PhonePizzaItem[]) => {
  return pizzas.reduce((sum, p) => {
    const base = p.type ? (PIZZA_TYPES[p.type as PizzaTypeName]?.basePrice ?? 0) : 0
    const toppingsCost = (p.toppings || []).reduce((tSum, tid) => {
      const t = EXTRA_TOPPINGS.find(x => x.id === tid)
      return tSum + (t ? t.price : 0)
    }, 0)
    return sum + base + toppingsCost
  }, 0)
}

export function PhoneOrdersTab() {
  const {
    phoneOrders,
    loading,
    createPhoneOrder,
    updatePhoneOrder,
    updatePhoneOrderStatus,
    deletePhoneOrder,
  } = usePhoneOrders()

  // Form State
  const [name, setName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [amountPaid, setAmountPaid] = useState('')
  const [paymentType, setPaymentType] = useState('Unspecified')
  const [readyTime, setReadyTime] = useState('')
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0])
  const [pizzas, setPizzas] = useState<PhonePizzaItem[]>([{ type: 'Cheese', toppings: [], comments: '' }])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Search/Filter State
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [isFormExpanded, setIsFormExpanded] = useState(false)

  // Editing State
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editAmountPaid, setEditAmountPaid] = useState('')
  const [editPaymentType, setEditPaymentType] = useState('Unspecified')
  const [editReadyTime, setEditReadyTime] = useState('')
  const [editOrderDate, setEditOrderDate] = useState('')
  const [editPizzas, setEditPizzas] = useState<PhonePizzaItem[]>([])
  const [editIsMade, setEditIsMade] = useState(false)
  const [editIsPickedUp, setEditIsPickedUp] = useState(false)
  const [editIsPaid, setEditIsPaid] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  // Compute Separate Stats
  const totalOrders = phoneOrders.length

  let totalPizzas = 0
  const pizzaTypeCounts: Record<string, number> = {}
  for (const typeKey of Object.keys(PIZZA_TYPES)) {
    pizzaTypeCounts[typeKey] = 0
  }

  let totalCollected = 0
  let madeCount = 0
  let pickedUpCount = 0
  let paidCount = 0

  phoneOrders.forEach(order => {
    if (order.isMade) madeCount++
    if (order.isPickedUp) pickedUpCount++
    if (order.isPaid) paidCount++
    if (order.amountPaid) totalCollected += Number(order.amountPaid)

    try {
      const items: PhonePizzaItem[] = JSON.parse(order.pizzas || '[]')
      items.forEach(p => {
        totalPizzas++
        if (p.type) {
          pizzaTypeCounts[p.type] = (pizzaTypeCounts[p.type] || 0) + 1
        }
      })
    } catch {
      // ignore parsing errors
    }
  })

  const handleAddPizza = () => {
    setPizzas(prev => [...prev, { type: 'Cheese', toppings: [], comments: '' }])
  }

  const handleRemovePizza = (index: number) => {
    if (pizzas.length <= 1) return
    setPizzas(prev => prev.filter((_, idx) => idx !== index))
  }

  const handlePizzaTypeChange = (index: number, type: string) => {
    setPizzas(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, type, toppings: [], comments: p.comments || '' } : p))
    )
  }

  const handleToppingToggle = (index: number, toppingId: string) => {
    setPizzas(prev =>
      prev.map((p, idx) => {
        if (idx !== index) return p
        const alreadyHas = p.toppings.includes(toppingId)
        const nextToppings = alreadyHas
          ? p.toppings.filter(t => t !== toppingId)
          : [...p.toppings, toppingId]
        return { ...p, toppings: nextToppings, comments: p.comments || '' }
      })
    )
  }

  const handlePizzaCommentsChange = (index: number, comments: string) => {
    setPizzas(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, comments } : p))
    )
  }

  // Editing Handlers
  const handleEditAddPizza = () => {
    setEditPizzas(prev => [...prev, { type: 'Cheese', toppings: [], comments: '' }])
  }

  const handleEditRemovePizza = (index: number) => {
    if (editPizzas.length <= 1) return
    setEditPizzas(prev => prev.filter((_, idx) => idx !== index))
  }

  const handleEditPizzaTypeChange = (index: number, type: string) => {
    setEditPizzas(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, type, toppings: [], comments: p.comments || '' } : p))
    )
  }

  const handleEditToppingToggle = (index: number, toppingId: string) => {
    setEditPizzas(prev =>
      prev.map((p, idx) => {
        if (idx !== index) return p
        const alreadyHas = p.toppings.includes(toppingId)
        const nextToppings = alreadyHas
          ? p.toppings.filter(t => t !== toppingId)
          : [...p.toppings, toppingId]
        return { ...p, toppings: nextToppings, comments: p.comments || '' }
      })
    )
  }

  const handleEditPizzaCommentsChange = (index: number, comments: string) => {
    setEditPizzas(prev =>
      prev.map((p, idx) => (idx === index ? { ...p, comments } : p))
    )
  }

  const handleStartEdit = (order: PhoneOrderData) => {
    setEditingId(order.id)
    setEditName(order.customerName)
    setEditPhone(order.customerPhone || '')
    setEditAmountPaid(order.amountPaid !== undefined ? String(order.amountPaid) : '')
    setEditPaymentType(order.paymentType || 'Unspecified')
    setEditReadyTime(order.readyTime || '')
    setEditOrderDate(order.orderDate || new Date().toISOString().split('T')[0])
    setEditIsMade(order.isMade)
    setEditIsPickedUp(order.isPickedUp)
    setEditIsPaid(order.isPaid)
    try {
      setEditPizzas(JSON.parse(order.pizzas || '[]'))
    } catch {
      setEditPizzas([{ type: 'Cheese', toppings: [], comments: '' }])
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingId) return

    if (!editName.trim()) {
      alert('Customer Name is required.')
      return
    }

    try {
      setIsUpdating(true)
      await updatePhoneOrder(editingId, {
        customerName: editName.trim(),
        customerPhone: editPhone.trim(),
        amountPaid: editAmountPaid ? parseFloat(editAmountPaid) : undefined,
        pizzas: JSON.stringify(editPizzas),
        readyTime: editReadyTime.trim() || undefined,
        orderDate: editOrderDate || new Date().toISOString().split('T')[0],
        isMade: editIsMade,
        isPickedUp: editIsPickedUp,
        isPaid: editIsPaid,
        paymentType: editPaymentType,
      })
      setEditingId(null)
      setSuccessMsg('✓ Phone order updated successfully!')
      setTimeout(() => setSuccessMsg(''), 4000)
    } catch (err) {
      alert('Failed to update phone order. Please try again.')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!name.trim()) {
      setErrorMsg('Name is required.')
      return
    }

    try {
      setIsSubmitting(true)
      await createPhoneOrder({
        customerName: name.trim(),
        customerPhone: phoneNumber.trim(),
        amountPaid: amountPaid ? parseFloat(amountPaid) : undefined,
        pizzas: JSON.stringify(pizzas),
        readyTime: readyTime.trim() || undefined,
        orderDate: orderDate || new Date().toISOString().split('T')[0],
        paymentType,
      })

      // Reset form
      setName('')
      setPhoneNumber('')
      setAmountPaid('')
      setPaymentType('Unspecified')
      setReadyTime('')
      setOrderDate(new Date().toISOString().split('T')[0])
      setPizzas([{ type: 'Cheese', toppings: [], comments: '' }])
      setSuccessMsg('✓ Phone order created successfully!')
      setIsFormExpanded(false)
      setTimeout(() => setSuccessMsg(''), 4000)
    } catch (err) {
      setErrorMsg('Failed to create phone order. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filtered orders
  const filteredOrders = phoneOrders.filter(o => {
    const q = searchQuery.toLowerCase()

    // Check top-level order details
    const matchDetails = (
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q) ||
      (o.notes && o.notes.toLowerCase().includes(q)) ||
      (o.paymentType && o.paymentType.toLowerCase().includes(q))
    )
    if (matchDetails) return true

    // Check individual pizza comments or types within the order
    try {
      const items: PhonePizzaItem[] = JSON.parse(o.pizzas || '[]')
      for (const item of items) {
        if (
          (item.comments && item.comments.toLowerCase().includes(q)) ||
          item.type.toLowerCase().includes(q)
        ) {
          return true
        }
      }
    } catch {}

    return false
  })

  // Datalist of standard slots
  const readyTimeSlotsDatalist = (
    <datalist id="phone-ready-time-slots">
      {TIME_SLOTS.map(slot => (
        <option key={slot} value={slot} />
      ))}
    </datalist>
  )

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {readyTimeSlotsDatalist}

      {/* 1. SEPARATE STATS DASHBOARD */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
        <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
          <TrendingUp size={16} className="text-primary" /> Phone Order Statistics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-muted/40 border border-border rounded-xl p-3 text-center">
            <p className="text-xl font-extrabold text-foreground">{totalOrders}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Total Phone Orders</p>
          </div>
          <div className="bg-muted/40 border border-border rounded-xl p-3 text-center">
            <p className="text-xl font-extrabold text-foreground">{totalPizzas}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Total Pizzas</p>
          </div>
          <div className="bg-muted/40 border border-border rounded-xl p-3 text-center">
            <p className="text-xl font-extrabold text-green-600">${totalCollected.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Amount Collected</p>
          </div>
          <div className="bg-muted/40 border border-border rounded-xl p-3 text-center">
            <div className="text-xs font-semibold text-foreground flex flex-col items-center gap-0.5">
              <span>Made: {madeCount} ({totalOrders ? Math.round((madeCount / totalOrders) * 100) : 0}%)</span>
              <span>Picked Up: {pickedUpCount} ({totalOrders ? Math.round((pickedUpCount / totalOrders) * 100) : 0}%)</span>
              <span>Paid: {paidCount} ({totalOrders ? Math.round((paidCount / totalOrders) * 100) : 0}%)</span>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-1">Status Rates</p>
          </div>
        </div>

        {/* Pizza Popularity */}
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Pizzas Ordered by Type</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {Object.entries(pizzaTypeCounts).map(([typeKey, count]) => (
              <div key={typeKey} className="bg-primary/5 rounded-lg px-2.5 py-1.5 text-center text-xs">
                <span className="font-semibold block truncate text-foreground">{PIZZA_TYPES[typeKey as keyof typeof PIZZA_TYPES]?.name || typeKey}</span>
                <span className="font-bold text-primary">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. CREATION FORM (COLLAPSIBLE) */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
        <button
          onClick={() => setIsFormExpanded(!isFormExpanded)}
          className="w-full flex items-center justify-between text-left font-bold text-sm text-foreground focus:outline-none"
        >
          <span className="flex items-center gap-2">
            <Plus size={16} className="text-primary" />
            Create Phone Order
          </span>
          {isFormExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>

        {isFormExpanded && (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-border/50 pt-4 animate-fade-in">
            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-xs flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Customer Name</label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Rachel Green"
                    className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Phone (Optional)</label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value)}
                    placeholder="2065550198"
                    className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Amount Paid (Optional)</label>
                <div className="relative">
                  <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="number"
                    value={amountPaid}
                    onChange={e => setAmountPaid(e.target.value)}
                    placeholder="25.00"
                    step="0.01"
                    min="0"
                    className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Payment Type</label>
                <select
                  data-testid="phone-payment-type"
                  value={paymentType}
                  onChange={e => setPaymentType(e.target.value)}
                  className="w-full rounded-xl border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 h-[38px]"
                >
                  <option value="Unspecified">Unspecified</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Venmo">Venmo</option>
                  <option value="Zelle">Zelle</option>
                  <option value="PayPal">PayPal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Time Ready / Slot (Optional)</label>
                <div className="relative">
                  <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    list="phone-ready-time-slots"
                    value={readyTime}
                    onChange={e => setReadyTime(e.target.value)}
                    placeholder="5:30 PM or ASAP"
                    className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Order Date</label>
                <div className="relative">
                  <input
                    type="date"
                    value={orderDate}
                    onChange={e => setOrderDate(e.target.value)}
                    className="w-full rounded-xl border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>
            </div>

            {/* Price Calculations */}
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-xs leading-normal">
              <p className="font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Auto-Calculated Pricing</p>
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span>Pizzas Subtotal:</span>
                  <span className="font-bold text-foreground">${getPhoneOrderSubtotal(pizzas).toFixed(2)}</span>
                </div>
                {amountPaid && parseFloat(amountPaid) > getPhoneOrderSubtotal(pizzas) && (
                  <div className="flex justify-between items-center text-green-600 font-bold border-t border-border/50 pt-1 mt-1">
                    <span>💝 Auto-Calculated Tip:</span>
                    <span>+${(parseFloat(amountPaid) - getPhoneOrderSubtotal(pizzas)).toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Pizzas Builder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border/50 pb-1">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pizzas Ordered</label>
                <button
                  type="button"
                  onClick={handleAddPizza}
                  className="text-xs text-primary hover:text-primary/80 font-bold flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg"
                >
                  <Plus size={12} /> Add Pizza
                </button>
              </div>

              {pizzas.map((pizza, pizzaIdx) => (
                <div key={pizzaIdx} className="bg-muted/30 border border-border rounded-xl p-3 relative space-y-3">
                  {pizzas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePizza(pizzaIdx)}
                      className="absolute top-2.5 right-2.5 text-red-500 hover:text-red-700 bg-red-50 p-1 rounded-lg"
                      title="Remove this pizza"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}

                  <div className="max-w-xs">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Pizza Type</label>
                    <select
                      value={pizza.type}
                      onChange={e => handlePizzaTypeChange(pizzaIdx, e.target.value)}
                      className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      {Object.entries(PIZZA_TYPES).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {pizza.type !== 'Cheese' && (
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Toppings</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                        {EXTRA_TOPPINGS.map(topping => {
                          const isChecked = pizza.toppings.includes(topping.id)
                          return (
                            <label
                              key={topping.id}
                              className={`flex items-center gap-1.5 px-2 py-1 border rounded-lg text-[11px] cursor-pointer select-none transition-colors ${isChecked ? 'bg-primary/5 border-primary text-primary font-medium' : 'bg-background border-border text-muted-foreground hover:bg-muted/50'}`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToppingToggle(pizzaIdx, topping.id)}
                                className="hidden"
                              />
                              {topping.label}
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Individual Pizza Notes */}
                  <div className="mt-2 max-w-xl">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Pizza Notes / Instructions</label>
                    <input
                      type="text"
                      value={pizza.comments || ''}
                      onChange={e => handlePizzaCommentsChange(pizzaIdx, e.target.value)}
                      placeholder="e.g. Well done, light sauce, extra crispy..."
                      className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? 'Creating...' : 'Create Order'}
            </button>
          </form>
        )}
      </div>

      {/* 3. SEARCH & LIST OF PHONE ORDERS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">Phone Orders Tracker</h2>
          <div className="relative max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name, phone, comments..."
              className="rounded-xl border border-input pl-9 pr-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 w-48 sm:w-64"
            />
          </div>
        </div>

        {successMsg && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-2.5 text-xs font-medium animate-fade-in">
            {successMsg}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-sm text-muted-foreground text-sm">
            {searchQuery ? 'No phone orders matching your search.' : 'No phone orders tracked yet.'}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map(order => {
              const isEditing = editingId === order.id

              if (isEditing) {
                // EDIT MODE RENDERING INLINE
                const currentEditSubtotal = getPhoneOrderSubtotal(editPizzas)
                return (
                  <div
                    key={order.id}
                    className="bg-card border-2 border-primary rounded-2xl p-4 shadow-md space-y-4 animate-fade-in"
                  >
                    <div className="flex items-center justify-between border-b border-border/50 pb-2 mb-2">
                      <span className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Pencil size={14} className="text-primary" /> Edit Phone Order
                      </span>
                      <button
                        onClick={handleCancelEdit}
                        className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <form onSubmit={handleSaveEdit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-6 gap-3">
                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Customer Name</label>
                          <div className="relative">
                            <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="text"
                              value={editName}
                              onChange={e => setEditName(e.target.value)}
                              className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Phone (Optional)</label>
                          <div className="relative">
                            <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="text"
                              value={editPhone}
                              onChange={e => setEditPhone(e.target.value)}
                              className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Amount Paid (Optional)</label>
                          <div className="relative">
                            <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="number"
                              value={editAmountPaid}
                              onChange={e => setEditAmountPaid(e.target.value)}
                              step="0.01"
                              min="0"
                              className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Payment Type</label>
                          <select
                            data-testid="edit-phone-payment-type"
                            value={editPaymentType}
                            onChange={e => setEditPaymentType(e.target.value)}
                            className="w-full rounded-xl border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 h-[38px]"
                          >
                            <option value="Unspecified">Unspecified</option>
                            <option value="Cash">Cash</option>
                            <option value="Card">Card</option>
                            <option value="Venmo">Venmo</option>
                            <option value="Zelle">Zelle</option>
                            <option value="PayPal">PayPal</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Time Ready / Slot (Optional)</label>
                          <div className="relative">
                            <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                              type="text"
                              list="phone-ready-time-slots"
                              value={editReadyTime}
                              onChange={e => setEditReadyTime(e.target.value)}
                              placeholder="5:30 PM or ASAP"
                              className="w-full rounded-xl border border-input pl-9 pr-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground mb-1 block">Order Date</label>
                          <div className="relative">
                            <input
                              type="date"
                              value={editOrderDate}
                              onChange={e => setEditOrderDate(e.target.value)}
                              className="w-full rounded-xl border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Checkboxes Inline */}
                      <div className="flex flex-wrap gap-4 bg-muted/40 p-3 border border-border rounded-xl">
                        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={editIsMade}
                            onChange={e => setEditIsMade(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          Made
                        </label>
                        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={editIsPickedUp}
                            onChange={e => setEditIsPickedUp(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          Picked Up
                        </label>
                        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={editIsPaid}
                            onChange={e => setEditIsPaid(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          Paid
                        </label>
                      </div>

                      {/* Pricing Auto-Calculated */}
                      <div className="bg-muted/30 border border-border rounded-xl p-3 text-xs leading-normal">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <span>Pizzas Subtotal:</span>
                            <span className="font-bold text-foreground">${currentEditSubtotal.toFixed(2)}</span>
                          </div>
                          {editAmountPaid && parseFloat(editAmountPaid) > currentEditSubtotal && (
                            <div className="flex justify-between items-center text-green-600 font-bold border-t border-border/50 pt-1 mt-1">
                              <span>💝 Auto-Calculated Tip:</span>
                              <span>+${(parseFloat(editAmountPaid) - currentEditSubtotal).toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Edit Pizzas Builder */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-border/50 pb-1">
                          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pizzas Ordered</label>
                          <button
                            type="button"
                            onClick={handleEditAddPizza}
                            className="text-xs text-primary hover:text-primary/80 font-bold flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg"
                          >
                            <Plus size={12} /> Add Pizza
                          </button>
                        </div>

                        {editPizzas.map((pizza, pizzaIdx) => (
                          <div key={pizzaIdx} className="bg-muted/30 border border-border rounded-xl p-3 relative space-y-3 animate-fade-in">
                            {editPizzas.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleEditRemovePizza(pizzaIdx)}
                                className="absolute top-2.5 right-2.5 text-red-500 hover:text-red-700 bg-red-50 p-1 rounded-lg"
                                title="Remove this pizza"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}

                            <div className="max-w-xs">
                              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Pizza Type</label>
                              <select
                                value={pizza.type}
                                onChange={e => handleEditPizzaTypeChange(pizzaIdx, e.target.value)}
                                className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                              >
                                {Object.entries(PIZZA_TYPES).map(([key, meta]) => (
                                  <option key={key} value={key}>
                                    {meta.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {pizza.type !== 'Cheese' && (
                              <div>
                                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Toppings</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                                  {EXTRA_TOPPINGS.map(topping => {
                                    const isChecked = pizza.toppings.includes(topping.id)
                                    return (
                                      <label
                                        key={topping.id}
                                        className={`flex items-center gap-1.5 px-2 py-1 border rounded-lg text-[11px] cursor-pointer select-none transition-colors ${isChecked ? 'bg-primary/5 border-primary text-primary font-medium' : 'bg-background border-border text-muted-foreground hover:bg-muted/50'}`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => handleEditToppingToggle(pizzaIdx, topping.id)}
                                          className="hidden"
                                        />
                                        {topping.label}
                                      </label>
                                    )
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Individual Pizza Notes */}
                            <div className="mt-2 max-w-xl">
                              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Pizza Notes / Instructions</label>
                              <input
                                type="text"
                                value={pizza.comments || ''}
                                onChange={e => handleEditPizzaCommentsChange(pizzaIdx, e.target.value)}
                                placeholder="e.g. Well done, light sauce, extra crispy..."
                                className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end gap-2 border-t border-border/50 pt-3">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-card hover:bg-muted text-muted-foreground transition-all"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isUpdating}
                          className="px-5 py-2 rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1"
                        >
                          {isUpdating ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                )
              }

              // READ-ONLY STATIC MODE CARD
              let orderPizzas: PhonePizzaItem[] = []
              try {
                orderPizzas = JSON.parse(order.pizzas || '[]')
              } catch {}

              const orderSubtotal = getPhoneOrderSubtotal(orderPizzas)
              const cardTip = order.amountPaid ? Math.max(0, Number(order.amountPaid) - orderSubtotal) : 0

              const orderCreatedAtFormatted = new Date(order.createdAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })

              const orderDateObj = new Date(order.orderDate + 'T00:00:00')
              const orderDateFormatted = orderDateObj.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })

              return (
                <div
                  key={order.id}
                  className={`bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 transition-all duration-300 ${order.isMade && order.isPickedUp && order.isPaid ? 'opacity-55 bg-muted/30' : ''}`}
                >
                  {/* Status Checkboxes Column */}
                  <div className="flex flex-row md:flex-col gap-3 justify-between md:justify-start shrink-0 min-w-[120px] md:border-r border-border/50 pr-0 md:pr-4 pb-3 md:pb-0 border-b md:border-b-0">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={order.isMade}
                        onChange={e => updatePhoneOrderStatus(order.id, { isMade: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
                      />
                      Made
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={order.isPickedUp}
                        onChange={e => updatePhoneOrderStatus(order.id, { isPickedUp: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
                      />
                      Picked Up
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={order.isPaid}
                        onChange={e => updatePhoneOrderStatus(order.id, { isPaid: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
                      />
                      Paid
                    </label>
                  </div>

                  {/* Customer and Pizzas Column */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div>
                        <h4 className="font-extrabold text-foreground text-sm flex items-center gap-1.5">
                          <User size={14} className="text-primary" />
                          {order.customerName}
                        </h4>
                        {order.customerPhone && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                            <Phone size={12} className="text-muted-foreground" />
                            {order.customerPhone}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          {order.readyTime && (
                            <p className="text-xs text-primary font-bold flex items-center gap-1.5 bg-primary/5 px-2 py-1 rounded-lg w-max">
                              <Clock size={12} className="text-primary" />
                              Ready Time: {order.readyTime}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground font-bold flex items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-lg w-max border border-border">
                            Date: {orderDateFormatted}
                          </p>
                        </div>
                      </div>

                      {order.notes && (
                        <div className="bg-amber-50/40 border border-amber-100/50 rounded-xl p-2.5 text-xs text-amber-900 leading-normal flex items-start gap-1.5">
                          <FileText size={13} className="text-amber-600 mt-0.5 shrink-0" />
                          <p className="whitespace-pre-wrap">{order.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Pizzas Ordered</span>
                      <div className="space-y-1.5">
                        {orderPizzas.map((p, idx) => {
                          const toppingsList = (p.toppings || [])
                            .map(tid => EXTRA_TOPPINGS.find(t => t.id === tid)?.label)
                            .filter(Boolean)
                          return (
                            <div key={idx} className="bg-muted/40 rounded-xl p-2 text-xs border border-border/40">
                              <div className="flex items-center gap-1.5">
                                <Pizza size={12} className="text-primary" />
                                <span className="font-semibold text-foreground">
                                  {PIZZA_TYPES[p.type as keyof typeof PIZZA_TYPES]?.name || p.type}
                                </span>
                              </div>
                              {toppingsList.length > 0 && (
                                <p className="text-muted-foreground text-[11px] mt-0.5 pl-4">
                                  +{toppingsList.join(', ')}
                                </p>
                              )}
                              {p.comments && (
                                <p className="text-muted-foreground text-[11px] mt-1 pl-4 italic flex items-center gap-1">
                                  <span>📝</span>
                                  <span className="break-all">"{p.comments}"</span>
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Price Column */}
                  <div className="shrink-0 flex flex-row md:flex-col justify-between items-center md:items-end gap-2 border-t md:border-t-0 border-border/50 pt-3 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Amount Paid</span>
                      <p className="text-sm font-extrabold text-primary">
                        {order.amountPaid ? `$${Number(order.amountPaid).toFixed(2)}` : <span className="text-muted-foreground font-semibold italic text-xs">Not Specified</span>}
                      </p>

                      {/* Payment Type Badge */}
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border mt-1 inline-block uppercase tracking-wider ${
                        order.paymentType === 'Cash' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                        order.paymentType === 'Card' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                        order.paymentType === 'Venmo' ? 'bg-sky-50 border-sky-200 text-sky-700' :
                        order.paymentType === 'Zelle' ? 'bg-purple-50 border-purple-200 text-purple-700' :
                        order.paymentType === 'PayPal' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' :
                        'bg-slate-50 border-slate-200 text-slate-500'
                      }`}>
                        {order.paymentType || 'Unspecified'}
                      </span>

                      {cardTip > 0 && (
                        <div className="mt-1">
                          <span className="text-[10px] text-green-600 font-extrabold bg-green-100/50 border border-green-200 rounded px-1.5 py-0.5 inline-block">
                            💝 Tip: ${cardTip.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <span className="text-[10px] text-muted-foreground block mt-1">Created: {orderCreatedAtFormatted}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Edit Button */}
                      <button
                        onClick={() => handleStartEdit(order)}
                        className="p-1.5 rounded-lg text-primary hover:bg-primary/5 transition-all active:scale-95"
                        title="Edit order"
                      >
                        <Pencil size={13} />
                      </button>

                      {deleteConfirmId === order.id ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => deletePhoneOrder(order.id)}
                            className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirmId(order.id)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-all active:scale-95"
                          title="Delete order"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

    </div>
  )
}
