import { useState, useEffect } from 'react'
import { X, Plus, CalendarDays, ShieldCheck, ClipboardList, Trash2, ChevronDown, ChevronRight, Clock, MapPin, Truck, ShoppingBag, Save, Wand2, FileText, Download, RefreshCw, Archive, ExternalLink, Pencil, Search } from 'lucide-react'
import { useAvailableDates } from '../hooks/useAvailableDates'
import { SettingsAdmin } from './SettingsAdmin'
import { useOrders } from '../hooks/useOrders'
import { KitchenMode } from './KitchenMode'
import { useDateSlots, useAllDateSlots, seedDefaultSlots } from '../hooks/useDateSlots'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { useFaqItems } from '../hooks/useFaqItems'
import { useTeamMembers } from '../hooks/useTeamMembers'
import type { DateSlot } from '../hooks/useDateSlots'
import type { OrderData, PizzaTypeName } from '../types/pizza'
import { PIZZA_TYPES, EXTRA_TOPPINGS, calculateOrderTip, getSlotsForDateResolved } from '../types/pizza'
import { blink } from '../lib/blink'
import { DashboardTab } from './DashboardTab'
import { ContentAdmin } from './ContentAdmin'
import { PhoneOrdersTab } from './PhoneOrdersTab'

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || ''

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
  })
}

function formatTs(ts: string) {
  try {
    return new Date(ts).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    })
  } catch { return ts }
}

function DayNotesEditor({
  dateObj,
  onUpdateNotes,
}: {
  dateObj: { id: string; dateStr: string; notes?: string }
  onUpdateNotes: (id: string, notes: string) => Promise<void>
}) {
  const [notes, setNotes] = useState(dateObj.notes || '')
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setNotes(dateObj.notes || '')
  }, [dateObj.notes])

  const handleSave = async () => {
    setSaving(true)
    await onUpdateNotes(dateObj.id, notes)
    setSaving(false)
    setIsEditing(false)
  }

  return (
    <div className="mt-2 mb-3 bg-muted/40 border border-border rounded-xl p-3 text-xs shadow-sm text-left">
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-bold text-muted-foreground uppercase tracking-wider">Day Notes</span>
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="text-primary hover:underline font-semibold"
          >
            {notes ? 'Edit' : 'Add Day Note'}
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => { setNotes(dateObj.notes || ''); setIsEditing(false) }}
              className="text-muted-foreground hover:underline font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="text-primary hover:underline font-semibold flex items-center gap-1"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>
      {isEditing ? (
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add general notes for this day (e.g. staffing, special requests)..."
          rows={2}
          className="w-full text-xs rounded-lg border border-input p-2 bg-background focus:outline-none focus:ring-1 focus:ring-primary/50 resize-y"
        />
      ) : notes ? (
        <p className="text-foreground whitespace-pre-wrap leading-normal font-medium">{notes}</p>
      ) : (
        <p className="text-muted-foreground italic">No notes for this day.</p>
      )}
    </div>
  )
}

/** Editor panel for configuring time slots on a specific date */
function DateSlotEditor({ dateId, dateStr }: { dateId: string; dateStr: string }) {
  const { slots, loading, addSlot, updateSlot, removeSlot, refetch } = useDateSlots(dateId)
  const [expanded, setExpanded] = useState(false)
  const [seeding, setSeeding] = useState(false)

  const handleGenerateDefaults = async () => {
    setSeeding(true)
    await seedDefaultSlots(dateId, dateStr)
    await refetch()
    setSeeding(false)
  }
  const [newLabel, setNewLabel] = useState('')
  const [newType, setNewType] = useState<'pickup' | 'delivery'>('pickup')
  const [newCapacity, setNewCapacity] = useState(4)
  const [newLocation, setNewLocation] = useState('')
  const [newFee, setNewFee] = useState('')
  const [newCutoff, setNewCutoff] = useState(30)

  const defaultLoc = newType === 'pickup'
    ? '5142 S Holly Street (Yavneh Building). Enter the driveway from Holly Street. Pickup will be at the first building on the right. Ring the doorbell when you arrive.'
    : ''

  const handleAddSlot = async () => {
    if (!newLabel.trim()) return
    await addSlot({
      label: newLabel.trim(),
      serviceType: newType,
      capacity: newCapacity,
      location: newLocation.trim() || defaultLoc,
      fee: parseFloat(newFee) || 0,
      cutoffMinutes: newCutoff,
    })
    setNewLabel('')
    setNewType('pickup')
    setNewCapacity(4)
    setNewLocation('')
    setNewFee('')
    setNewCutoff(30)
  }

  return (
    <div className="mt-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
      >
        {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <Clock size={14} />
        Configure Time Slots ({slots.length})
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 animate-fade-in">
          {/* Existing Slots */}
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              Loading slots...
            </div>
          ) : slots.length === 0 ? (
            <div className="flex flex-col gap-2 py-2">
              <p className="text-xs text-muted-foreground">No slots configured yet.</p>
              <button
                onClick={handleGenerateDefaults}
                disabled={seeding}
                className="flex items-center gap-1.5 self-start px-3 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-semibold hover:bg-secondary/80 active:scale-95 transition-all disabled:opacity-50"
              >
                {seeding ? <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Wand2 size={12} />}
                {seeding ? 'Generating...' : 'Generate Default Slots'}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {slots.map(slot => (
                <SlotRow key={slot.id} slot={slot} onUpdate={updateSlot} onRemove={removeSlot} />
              ))}
            </div>
          )}

          {/* Add New Slot */}
          <div className="border-t border-border pt-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Add New Slot</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
              <input
                type="text"
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                placeholder="e.g. 6:30 PM Pickup"
                className="rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <div className="flex gap-2">
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as 'pickup' | 'delivery')}
                  className="flex-1 rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
                <input
                  type="number"
                  value={newCapacity}
                  onChange={e => setNewCapacity(Math.max(1, parseInt(e.target.value) || 1))}
                  min={1}
                  className="w-20 rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="Cap"
                />
              </div>
            </div>
            <textarea
              value={newLocation}
              onChange={e => setNewLocation(e.target.value)}
              placeholder={newType === 'pickup' ? 'Pickup location...' : 'Delivery area description...'}
              rows={2}
              className="w-full rounded-lg border border-input px-3 py-2 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none mb-2"
            />
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">Fee ($)</label>
                <input
                  type="number"
                  value={newFee}
                  onChange={e => setNewFee(e.target.value)}
                  min={0}
                  step={0.5}
                  placeholder="0"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">Order Cutoff</label>
                <select
                  value={newCutoff}
                  onChange={e => setNewCutoff(parseInt(e.target.value))}
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                  <option value={90}>90 min</option>
                  <option value={120}>120 min</option>
                </select>
              </div>
            </div>
            <button
              onClick={handleAddSlot}
              disabled={!newLabel.trim()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-40"
            >
              <Plus size={14} /> Add Slot
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Single editable slot row */
function SlotRow({ slot, onUpdate, onRemove }: { slot: DateSlot; onUpdate: (id: string, updates: Partial<Pick<DateSlot, 'label' | 'serviceType' | 'capacity' | 'location' | 'fee' | 'cutoffMinutes'>>) => Promise<void>; onRemove: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [label, setLabel] = useState(slot.label)
  const [serviceType, setServiceType] = useState<'pickup' | 'delivery'>(slot.serviceType)
  const [capacity, setCapacity] = useState(slot.capacity)
  const [location, setLocation] = useState(slot.location)
  const [fee, setFee] = useState(String(slot.fee ?? 0))
  const [cutoffMinutes, setCutoffMinutes] = useState(slot.cutoffMinutes ?? 30)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    await onUpdate(slot.id, {
      label: label.trim() || slot.label,
      serviceType,
      capacity: Math.max(1, capacity),
      location: location.trim(),
      fee: parseFloat(fee) || 0,
      cutoffMinutes,
    })
    setSaving(false)
    setEditing(false)
  }

  const handleCancel = () => {
    setLabel(slot.label)
    setServiceType(slot.serviceType)
    setCapacity(slot.capacity)
    setLocation(slot.location)
    setFee(String(slot.fee ?? 0))
    setCutoffMinutes(slot.cutoffMinutes ?? 30)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="bg-card border border-primary/30 rounded-xl p-3 space-y-2 animate-fade-in">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            className="rounded-lg border border-input px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <div className="flex gap-2">
            <select
              value={serviceType}
              onChange={e => setServiceType(e.target.value as 'pickup' | 'delivery')}
              className="flex-1 rounded-lg border border-input px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="pickup">Pickup</option>
              <option value="delivery">Delivery</option>
            </select>
            <input
              type="number"
              value={capacity}
              onChange={e => setCapacity(Math.max(1, parseInt(e.target.value) || 1))}
              min={1}
              className="w-20 rounded-lg border border-input px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>
        <textarea
          value={location}
          onChange={e => setLocation(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">Fee ($)</label>
            <input
              type="number"
              value={fee}
              onChange={e => setFee(e.target.value)}
              min={0}
              step={0.5}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">Order Cutoff</label>
            <select
              value={cutoffMinutes}
              onChange={e => setCutoffMinutes(parseInt(e.target.value))}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted transition-all">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50"
          >
            {saving ? <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Save size={12} />}
            Save
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 bg-card border border-border rounded-xl px-3 py-2.5 group hover:border-primary/30 transition-all">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-foreground truncate">{slot.label}</span>
          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${slot.serviceType === 'delivery' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
            {slot.serviceType === 'delivery' ? <Truck size={10} /> : <ShoppingBag size={10} />}
            {slot.serviceType}
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
            Cap: {slot.capacity}
          </span>
          {(slot.fee ?? 0) > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
              ${slot.fee} fee
            </span>
          )}
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
            {slot.cutoffMinutes ?? 30}min cutoff
          </span>
        </div>
        {slot.location && (
          <p className="text-[11px] text-muted-foreground mt-1 flex items-start gap-1 leading-tight">
            <MapPin size={10} className="mt-0.5 shrink-0" />
            <span className="truncate">{slot.location}</span>
          </p>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all">Edit</button>
        <button onClick={() => onRemove(slot.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all"><Trash2 size={13} /></button>
      </div>
    </div>
  )
}

function OrderCard({
  order,
  onToggleStatus,
  onDelete,
  onUpdateNotes,
  onUpdateOrder,
  slotsByDateId,
  dates,
  settings,
}: {
  order: OrderData
  onToggleStatus: (id: string, isMade: boolean, isCompleted: boolean, isPaid: boolean) => void
  onDelete: (id: string) => void
  onUpdateNotes: (id: string, notes: string) => void
  onUpdateOrder: (id: string, updates: Partial<OrderData>) => Promise<void>
  slotsByDateId?: Record<string, any[]>
  dates?: any[]
  settings: Record<string, string>
}) {
  const [isEditing, setIsEditing] = useState(false)
  const tipAmount = calculateOrderTip(order, slotsByDateId, dates)
  const showAdminNotes = settings?.show_admin_notes !== 'false'

  const parseStatus = (status: string) => {
    const tokens = status.split('-')
    return {
      made: tokens.includes('made'),
      completed: tokens.includes('completed'),
      paid: tokens.includes('paid'),
    }
  }

  const initial = parseStatus(order.status)
  const [localMade, setLocalMade] = useState(initial.made)
  const [localCompleted, setLocalCompleted] = useState(initial.completed)
  const [localPaid, setLocalPaid] = useState(initial.paid)
  const [localNotes, setLocalNotes] = useState(order.notes || '')
  const [showNotesInput, setShowNotesInput] = useState(!!order.notes)

  useEffect(() => {
    const s = parseStatus(order.status)
    setLocalMade(s.made)
    setLocalCompleted(s.completed)
    setLocalPaid(s.paid)
  }, [order.status])

  useEffect(() => {
    setLocalNotes(order.notes || '')
    if (order.notes) {
      setShowNotesInput(true)
    }
  }, [order.notes])

  let pizzas: Array<{ id: string; type: string; timeSlot: string; toppings: string[], comments?: string }> = []
  try { pizzas = JSON.parse(order.pizzas) } catch {}

  const isDone = localMade && localCompleted

  // Edit Form State
  const [editName, setEditName] = useState(order.customerName)
  const [editPhone, setEditPhone] = useState(order.customerPhone)
  const [editEmail, setEditEmail] = useState(order.customerEmail || '')
  const [editOrderDate, setEditOrderDate] = useState(order.orderDate)
  const [editStreet, setEditStreet] = useState(order.deliveryStreet || '')
  const [editCity, setEditCity] = useState(order.deliveryCity || '')
  const [editState, setEditState] = useState(order.deliveryState || '')
  const [editZip, setEditZip] = useState(order.deliveryZip || '')
  const [editPaymentMethod, setEditPaymentMethod] = useState(order.paymentMethod)
  const [editTotalPrice, setEditTotalPrice] = useState(String(order.totalPrice))
  const [editNotes, setEditNotes] = useState(order.notes || '')
  const [editPizzas, setEditPizzas] = useState<Array<{ id: string; type: string; timeSlot: string; toppings: string[]; comments?: string }>>([])

  useEffect(() => {
    if (isEditing) {
      setEditName(order.customerName)
      setEditPhone(order.customerPhone)
      setEditEmail(order.customerEmail || '')
      setEditOrderDate(order.orderDate)
      setEditStreet(order.deliveryStreet || '')
      setEditCity(order.deliveryCity || '')
      setEditState(order.deliveryState || '')
      setEditZip(order.deliveryZip || '')
      setEditPaymentMethod(order.paymentMethod)
      setEditTotalPrice(String(order.totalPrice))
      setEditNotes(order.notes || '')
      try {
        setEditPizzas(JSON.parse(order.pizzas))
      } catch {
        setEditPizzas([])
      }
    }
  }, [isEditing, order])

  const handleSaveEdit = async () => {
    if (!editName.trim()) {
      alert('Customer Name is required.')
      return
    }

    if (editPizzas.length === 0) {
      alert('Order must contain at least one pizza.')
      return
    }

    for (const p of editPizzas) {
      if (!p.type) {
        alert('Please select a pizza type for all pizzas.')
        return
      }
      if (!p.timeSlot) {
        alert('Please select a time slot for all pizzas.')
        return
      }
    }

    const fullAddress = editStreet.trim()
      ? `${editStreet.trim()}, ${editCity.trim()}, ${editState.trim()} ${editZip.trim()}`.replace(/\s+/g, ' ').trim()
      : ''

    try {
      await onUpdateOrder(order.id, {
        customerName: editName.trim(),
        customerPhone: editPhone.trim(),
        customerEmail: editEmail.trim() || '',
        orderDate: editOrderDate,
        pizzas: JSON.stringify(editPizzas),
        paymentMethod: editPaymentMethod,
        totalPrice: parseFloat(editTotalPrice) || 0,
        notes: editNotes.trim() || '',
        deliveryStreet: editStreet.trim() || '',
        deliveryCity: editCity.trim() || '',
        deliveryState: editState.trim() || '',
        deliveryZip: editZip.trim() || '',
        deliveryAddress: fullAddress,
      })
      setIsEditing(false)
    } catch (err) {
      alert('Failed to save changes. Please try again.')
    }
  }

  if (isEditing) {
    return (
      <div className="bg-card border-2 border-primary rounded-xl p-4 shadow-md space-y-4 text-left text-sm animate-fade-in w-full">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider text-xs">
            <Pencil size={14} className="text-primary" /> Edit Order #{order.id}
          </span>
          <button
            onClick={() => setIsEditing(false)}
            className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Customer Details Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Customer Name</label>
            <input
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Customer Phone</label>
            <input
              type="text"
              value={editPhone}
              onChange={e => setEditPhone(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Customer Email</label>
            <input
              type="email"
              value={editEmail}
              onChange={e => setEditEmail(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50"
            />
          </div>
        </div>

        {/* Date & Payment Details Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Order Date</label>
            <input
              type="date"
              value={editOrderDate}
              onChange={e => setEditOrderDate(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Payment Method / Type</label>
            <select
              value={editPaymentMethod}
              onChange={e => setEditPaymentMethod(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50 font-medium"
            >
              <option value="venmo">Venmo</option>
              <option value="paypal">PayPal</option>
              <option value="phone">Phone</option>
              <option value="cash">Cash</option>
              <option value="zelle">Zelle</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 block">Total Amount Paid ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={editTotalPrice}
              onChange={e => setEditTotalPrice(e.target.value)}
              className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background focus:ring-1 focus:ring-primary/50 font-bold text-primary"
            />
          </div>
        </div>

        {/* Delivery Address Section (optional) */}
        <div className="bg-muted/30 border border-border rounded-xl p-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Delivery Address (Optional)</p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div className="sm:col-span-2">
              <label className="text-[9px] font-semibold text-muted-foreground mb-0.5 block">Street Address</label>
              <input
                type="text"
                placeholder="Street Address (leave empty if pickup)"
                value={editStreet}
                onChange={e => setEditStreet(e.target.value)}
                className="w-full rounded-lg border border-input px-2.5 py-1 text-xs bg-background"
              />
            </div>
            <div>
              <label className="text-[9px] font-semibold text-muted-foreground mb-0.5 block">City</label>
              <input
                type="text"
                placeholder="City"
                value={editCity}
                onChange={e => setEditCity(e.target.value)}
                className="w-full rounded-lg border border-input px-2.5 py-1 text-xs bg-background"
              />
            </div>
            <div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[9px] font-semibold text-muted-foreground mb-0.5 block">State</label>
                  <input
                    type="text"
                    placeholder="WA"
                    value={editState}
                    onChange={e => setEditState(e.target.value)}
                    className="w-full rounded-lg border border-input px-1.5 py-1 text-xs bg-background"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-semibold text-muted-foreground mb-0.5 block">ZIP</label>
                  <input
                    type="text"
                    placeholder="ZIP"
                    value={editZip}
                    onChange={e => setEditZip(e.target.value)}
                    className="w-full rounded-lg border border-input px-1.5 py-1 text-xs bg-background"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pizzas Builder Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-border/50 pb-1">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pizzas Ordered</label>
            <button
              type="button"
              onClick={() => {
                const existingSlot = editPizzas.find(p => p.timeSlot)?.timeSlot || ''
                setEditPizzas(prev => [
                  ...prev,
                  { id: Math.random().toString(36).slice(2, 10), type: 'Cheese', timeSlot: existingSlot, toppings: [] }
                ])
              }}
              className="text-xs text-primary hover:text-primary/80 font-bold flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg"
            >
              <Plus size={12} /> Add Pizza
            </button>
          </div>

          {editPizzas.map((pizza, pizzaIdx) => {
            const daySlots = getSlotsForDateResolved(editOrderDate, slotsByDateId, dates)
            return (
              <div key={pizza.id || pizzaIdx} className="bg-muted/30 border border-border rounded-xl p-3 relative space-y-3">
                {editPizzas.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setEditPizzas(prev => prev.filter((_, idx) => idx !== pizzaIdx))}
                    className="absolute top-2.5 right-2.5 text-red-500 hover:text-red-700 bg-red-50 p-1 rounded-lg"
                    title="Remove this pizza"
                  >
                    <Trash2 size={13} />
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Pizza Type</label>
                    <select
                      value={pizza.type}
                      onChange={e => {
                        const newType = e.target.value
                        setEditPizzas(prev => prev.map((p, idx) => idx === pizzaIdx ? { ...p, type: newType, toppings: [] } : p))
                      }}
                      className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background font-medium"
                    >
                      {Object.entries(PIZZA_TYPES).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Time Slot</label>
                    <select
                      value={pizza.timeSlot}
                      onChange={e => {
                        const newSlot = e.target.value
                        setEditPizzas(prev => prev.map(p => ({ ...p, timeSlot: newSlot })))
                      }}
                      className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background font-medium"
                    >
                      <option value="">Select a slot</option>
                      {daySlots.map(s => (
                        <option key={s.label} value={s.label}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Toppings list (not shown for Cheese) */}
                {pizza.type !== 'Cheese' && (
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">Toppings</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 font-medium">
                      {EXTRA_TOPPINGS.map(topping => {
                        const isChecked = (pizza.toppings || []).includes(topping.id)
                        return (
                          <label
                            key={topping.id}
                            className={`flex items-center gap-1.5 px-2 py-1 border rounded-lg text-[11px] cursor-pointer select-none transition-colors ${isChecked ? 'bg-primary/5 border-primary text-primary font-medium' : 'bg-background border-border text-muted-foreground hover:bg-muted/50'}`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const alreadyHas = (pizza.toppings || []).includes(topping.id)
                                const nextToppings = alreadyHas
                                  ? pizza.toppings.filter(t => t !== topping.id)
                                  : [...(pizza.toppings || []), topping.id]
                                setEditPizzas(prev => prev.map((p, idx) => idx === pizzaIdx ? { ...p, toppings: nextToppings } : p))
                              }}
                              className="hidden"
                            />
                            {topping.label}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Pizza comments */}
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">Comments / Special Instructions</label>
                  <input
                    type="text"
                    value={pizza.comments || ''}
                    onChange={e => {
                      const val = e.target.value
                      setEditPizzas(prev => prev.map((p, idx) => idx === pizzaIdx ? { ...p, comments: val } : p))
                    }}
                    placeholder="e.g. Well done, no garlic..."
                    className="w-full rounded-lg border border-input px-3 py-1.5 text-xs bg-background"
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Notes & Calculations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Notes */}
          <div>
            <label className="text-xs font-bold text-muted-foreground mb-1 block">Notes / Admin Notes</label>
            <textarea
              value={editNotes}
              onChange={e => setEditNotes(e.target.value)}
              placeholder="Add admin notes..."
              rows={2.5}
              className="w-full rounded-xl border border-input p-3 text-xs bg-background focus:ring-1 focus:ring-primary/50 resize-y"
            />
          </div>

          {/* Pricing helper */}
          <div className="bg-muted/30 border border-border rounded-xl p-3 text-xs flex flex-col justify-between">
            <div>
              <p className="font-bold text-muted-foreground uppercase tracking-wider mb-1.5">Pricing Reference</p>
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span>Pizzas Subtotal:</span>
                  <span className="font-semibold">${
                    editPizzas.reduce((sum, pizza) => {
                      const base = pizza.type ? (PIZZA_TYPES[pizza.type as PizzaTypeName]?.basePrice ?? 0) : 0
                      const toppingTotal = (pizza.toppings || []).reduce((ts, tid) => {
                        const t = EXTRA_TOPPINGS.find(x => x.id === tid)
                        return ts + (t ? t.price : 0)
                      }, 0)
                      return sum + base + toppingTotal
                    }, 0).toFixed(2)
                  }</span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Service/Delivery Fees:</span>
                  <span>${
                    (() => {
                      const resolvedSlots = getSlotsForDateResolved(editOrderDate, slotsByDateId, dates)
                      const usedSlots = new Set(editPizzas.map(p => p.timeSlot).filter(Boolean))
                      return Array.from(usedSlots).reduce((sum, slotLabel) => {
                        const slot = resolvedSlots.find(s => s.label === slotLabel)
                        return sum + (slot ? slot.fee : 0)
                      }, 0).toFixed(2)
                    })()
                  }</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const subtotal = editPizzas.reduce((sum, pizza) => {
                  const base = pizza.type ? (PIZZA_TYPES[pizza.type as PizzaTypeName]?.basePrice ?? 0) : 0
                  const toppingTotal = (pizza.toppings || []).reduce((ts, tid) => {
                    const t = EXTRA_TOPPINGS.find(x => x.id === tid)
                    return ts + (t ? t.price : 0)
                  }, 0)
                  return sum + base + toppingTotal
                }, 0)
                const resolvedSlots = getSlotsForDateResolved(editOrderDate, slotsByDateId, dates)
                const usedSlots = new Set(editPizzas.map(p => p.timeSlot).filter(Boolean))
                const fees = Array.from(usedSlots).reduce((sum, slotLabel) => {
                  const slot = resolvedSlots.find(s => s.label === slotLabel)
                  return sum + (slot ? slot.fee : 0)
                }, 0)
                const totalWithTip = subtotal + fees + tipAmount
                setEditTotalPrice(totalWithTip.toFixed(2))
              }}
              className="text-[10px] text-primary hover:underline font-bold mt-2 text-left"
            >
              Apply calculated subtotal + fees + original tip (${tipAmount.toFixed(2)})
            </button>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2 border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-muted-foreground transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveEdit}
            className="px-5 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1"
          >
            Save Changes
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-card border border-border rounded-xl p-3 shadow-sm flex flex-col sm:flex-row gap-3 transition-all duration-300 ${isDone ? 'opacity-50 bg-muted/40' : ''}`}>
      {/* Status Checkboxes */}
      <div className="flex flex-col gap-3 pt-1 shrink-0 sm:min-w-[100px] border-b sm:border-b-0 sm:border-r border-border/50 pb-3 sm:pb-0 sm:pr-3">
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={localMade}
            onChange={(e) => {
              const val = e.target.checked
              setLocalMade(val)
              onToggleStatus(order.id, val, localCompleted, localPaid)
            }}
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
          />
          Made
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={localCompleted}
            onChange={(e) => {
              const val = e.target.checked
              setLocalCompleted(val)
              onToggleStatus(order.id, localMade, val, localPaid)
            }}
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
          />
          Picked Up
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
          <input
            type="checkbox"
            checked={localPaid}
            onChange={(e) => {
              const val = e.target.checked
              setLocalPaid(val)
              onToggleStatus(order.id, localMade, localCompleted, val)
            }}
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary transition-all"
          />
          Paid
        </label>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 text-sm">
        {/* Customer Info (col-span-3) */}
        <div className="md:col-span-3 flex flex-col justify-between">
          <div>
            <p className="font-bold text-foreground break-words" title={order.customerName}>{order.customerName}</p>
            <p className="text-muted-foreground truncate">{order.customerPhone}</p>
            {order.customerEmail && <p className="text-xs text-muted-foreground truncate">{order.customerEmail}</p>}
            {order.deliveryAddress && (
              <div className="mt-1.5 p-1.5 bg-blue-50/50 border border-blue-100 rounded text-xs">
                <p className="font-semibold text-blue-800 mb-0.5">Delivery To:</p>
                <p className="text-blue-900 leading-tight">{order.deliveryAddress}</p>
              </div>
            )}
          </div>
          {showAdminNotes && (
            <div className="mt-2 text-left w-full flex flex-col items-end">
              {!showNotesInput ? (
                <button
                  type="button"
                  onClick={() => setShowNotesInput(true)}
                  className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-semibold bg-primary/5 hover:bg-primary/10 px-2.5 py-1.5 rounded-lg border border-primary/20 transition-all self-start"
                >
                  <Plus size={12} />
                  Add Note
                </button>
              ) : (
                <div className="w-full flex flex-col items-end">
                  <div className="w-full flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      Admin Notes
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNotesInput(false)}
                      className="text-[10px] text-muted-foreground hover:text-foreground font-semibold hover:underline"
                    >
                      Hide
                    </button>
                  </div>
                  <textarea
                    value={localNotes}
                    onChange={(e) => setLocalNotes(e.target.value)}
                    onBlur={() => {
                      if (localNotes !== (order.notes || '')) {
                        onUpdateNotes(order.id, localNotes)
                      }
                    }}
                    placeholder="Add admin notes..."
                    rows={3}
                    className="w-full min-w-full text-xs rounded-lg border border-input p-1.5 bg-background focus:outline-none focus:ring-1 focus:ring-primary/50 resize-x leading-normal z-10 shadow-sm"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Order Details (col-span-6) */}
        <div className="md:col-span-6 space-y-2">
          {pizzas.map((pizza, i) => {
            const typeMeta = pizza.type ? PIZZA_TYPES[pizza.type as keyof typeof PIZZA_TYPES] : null
            const toppingLabels = (pizza.toppings || []).map(tid =>
              EXTRA_TOPPINGS.find(t => t.id === tid)?.label
            ).filter(Boolean)
            return (
              <div key={pizza.id || i} className="border-b border-border/50 pb-1.5 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{typeMeta?.name || pizza.type}</span>
                  <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded whitespace-nowrap">{pizza.timeSlot}</span>
                </div>
                {toppingLabels.length > 0 && <p className="text-xs text-muted-foreground mt-0.5">+{toppingLabels.join(', ')}</p>}
                {pizza.comments && <p className="text-xs text-muted-foreground italic mt-0.5">📝 "{pizza.comments}"</p>}
              </div>
            )
          })}
        </div>

        {/* Date, Payment & Delete (col-span-3) */}
        <div className="md:col-span-3 md:text-right flex flex-col justify-between">
          <div>
            <p className="font-semibold text-foreground">{formatDate(order.orderDate)}</p>
            <p className="text-xs text-muted-foreground">{formatTs(order.createdAt)}</p>
          </div>
          <div className="mt-2 md:mt-0 flex flex-col items-end gap-1">
            <div>
              <span className="font-bold text-primary mr-2">${Number(order.totalPrice).toFixed(2)}</span>
              <span className="text-xs text-muted-foreground capitalize">{order.paymentMethod || 'No payment'}</span>
            </div>
            {tipAmount > 0 && (
              <div className="text-xs text-green-600 font-semibold flex items-center gap-1 animate-fade-in">
                💝 Tip: ${tipAmount.toFixed(2)}
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(true)}
                className="mt-1 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-primary bg-primary/5 hover:bg-primary/10 active:scale-95 transition-all"
              >
                <Pencil size={12} />
                Edit
              </button>
              <button
                onClick={() => onDelete(order.id)}
                className="mt-1 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 active:scale-95 transition-all"
              >
                <Trash2 size={12} />
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DayIngredientsPrepBox({ orders, settings }: { orders: OrderData[]; settings: Record<string, string> }) {
  const [showIngredients, setShowIngredients] = useState(false)
  const showPizzaCount = settings?.show_pizza_count_in_ingredients !== 'false'

  const ingredientCounts: Record<string, number> = {}
  let totalPizzas = 0

  for (const order of orders) {
    let pizzas: Array<{ id: string; type: string; timeSlot: string; toppings: string[], comments?: string }> = []
    try {
      pizzas = JSON.parse(order.pizzas)
    } catch {
      continue
    }

    totalPizzas += pizzas.length

    for (const pizza of pizzas) {
      // 1. Base Ingredients (Removed Marinara Sauce, Three-Cheese Blend, and Artisanal Pizza Seasoning as requested)

      // 2. Default toppings for specific pizza types
      const pizzaType = (pizza.type || '').toLowerCase()
      if (pizzaType === 'hawaiian') {
        ingredientCounts['Pineapple'] = (ingredientCounts['Pineapple'] || 0) + 1
        ingredientCounts['Jalapeños'] = (ingredientCounts['Jalapeños'] || 0) + 1
      } else if (pizzaType === 'veggie') {
        ingredientCounts['Tomatoes'] = (ingredientCounts['Tomatoes'] || 0) + 1
        ingredientCounts['Green Peppers'] = (ingredientCounts['Green Peppers'] || 0) + 1
        ingredientCounts['Onions'] = (ingredientCounts['Onions'] || 0) + 1
        ingredientCounts['Mushrooms'] = (ingredientCounts['Mushrooms'] || 0) + 1
        ingredientCounts['Extra Cheese'] = (ingredientCounts['Extra Cheese'] || 0) + 1
      } else if (pizzaType === 'italiano') {
        ingredientCounts['Tomatoes'] = (ingredientCounts['Tomatoes'] || 0) + 1
        ingredientCounts['Mushrooms'] = (ingredientCounts['Mushrooms'] || 0) + 1
        ingredientCounts['Roasted Garlic'] = (ingredientCounts['Roasted Garlic'] || 0) + 1
      }

      // 3. Extra toppings
      if (pizza.toppings && Array.isArray(pizza.toppings)) {
        for (const toppingId of pizza.toppings) {
          const toppingMeta = EXTRA_TOPPINGS.find(t => t.id === toppingId)
          if (toppingMeta) {
            ingredientCounts[toppingMeta.label] = (ingredientCounts[toppingMeta.label] || 0) + 1
          }
        }
      }
    }
  }

  if (totalPizzas === 0) return null

  const sortedIngredients = Object.entries(ingredientCounts)
    .sort((a, b) => b[1] - a[1])

  const formatIngredientCount = (count: number, ingredient: string, isFirst: boolean) => {
    const lowerIng = ingredient.toLowerCase()
    if (isFirst) {
      return `${count} ${count === 1 ? 'order' : 'orders'} with ${lowerIng}`
    } else {
      return `${count} with ${lowerIng}`
    }
  }

  return (
    <div className="mb-4">
      <button
        onClick={() => setShowIngredients(!showIngredients)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <FileText size={14} className="text-amber-700" />
          Ingredient Prep List {showPizzaCount ? `(${totalPizzas} ${totalPizzas === 1 ? 'pizza' : 'pizzas'} / ${sortedIngredients.length} ingredients)` : `(${sortedIngredients.length} ingredients)`}
        </span>
        {showIngredients ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>

      {showIngredients && (
        <div className="mt-2 p-3 bg-amber-50/30 border border-amber-100 rounded-xl text-xs animate-fade-in text-amber-900 shadow-sm">
          {sortedIngredients.length === 0 ? (
            <p className="text-xs text-amber-700/80 italic">No extra ingredients to prepare.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-medium">
              {sortedIngredients.map(([ing, count], idx) => (
                <div key={ing} className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>{formatIngredientCount(count, ing, idx === 0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface DaySectionProps {
  date: string
  orders: OrderData[]
  isPast: boolean
  onToggleStatus: (id: string, isMade: boolean, isCompleted: boolean, isPaid: boolean) => void
  onDelete: (id: string) => void
  onUpdateNotes: (id: string, notes: string) => void
  onUpdateDayNotes: (id: string, notes: string) => Promise<void>
  onUpdateOrder: (id: string, updates: Partial<OrderData>) => Promise<void>
  collapsedDays: Record<string, boolean>
  setCollapsedDays: React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  slotsByDateId?: Record<string, any[]>
  dates?: any[]
  settings?: Record<string, string>
}

function DaySection({
  date,
  orders,
  isPast,
  onToggleStatus,
  onDelete,
  onUpdateNotes,
  onUpdateDayNotes,
  onUpdateOrder,
  collapsedDays,
  setCollapsedDays,
  slotsByDateId,
  dates,
  settings,
}: DaySectionProps) {
  const isCollapsed = collapsedDays[date] !== undefined ? collapsedDays[date] : isPast
  const availableDateObj = dates?.find(d => d.dateStr === date)

  return (
    <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setCollapsedDays(prev => ({ ...prev, [date]: !isCollapsed }))}
          className="flex items-center gap-2 text-base font-bold text-foreground hover:text-primary transition-colors text-left"
        >
          {isCollapsed ? <ChevronRight size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-primary" />}
          <CalendarDays size={16} className="text-primary shrink-0" />
          <span>{formatDate(date) || date}</span>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </span>
        </button>
      </div>

      {!isCollapsed && (
        <div className="space-y-4 animate-fade-in">
          {/* Day Notes */}
          {availableDateObj && (
            <DayNotesEditor
              dateObj={availableDateObj}
              onUpdateNotes={onUpdateDayNotes}
            />
          )}

          {/* Ingredient Prep Box */}
          <DayIngredientsPrepBox orders={orders} settings={settings} />

          {/* Order Cards */}
          <div className="space-y-3">
            {orders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                onToggleStatus={onToggleStatus}
                onDelete={onDelete}
                onUpdateNotes={onUpdateNotes}
                onUpdateOrder={onUpdateOrder}
                slotsByDateId={slotsByDateId}
                dates={dates}
                settings={settings}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

interface ArchivedOrderRow {
  id: string
  filename: string
  fileUrl: string
  type: 'single' | 'bulk'
  orderCount: number
  description: string
  deletedAt: string
}

function ArchivesAdmin({ onOrdersRestored }: { onOrdersRestored: () => void }) {
  const [archives, setArchives] = useState<ArchivedOrderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchArchives = async () => {
    try {
      setLoading(true)
      const data = await blink.db.siteSettings.list() as any[]
      const archiveRows = data
        .filter(row => row.settingKey && row.settingKey.startsWith('archive_'))
        .map(row => {
          try {
            return JSON.parse(row.settingValue) as ArchivedOrderRow
          } catch {
            return null
          }
        })
        .filter((row): row is ArchivedOrderRow => row !== null)
        .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))

      setArchives(archiveRows)
    } catch (err) {
      console.error('Failed to fetch archives', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchArchives()
  }, [])

  const handleRestore = async (archive: ArchivedOrderRow) => {
    try {
      setRestoringId(archive.id)

      // 1. Fetch JSON file from cloud server
      const response = await fetch(archive.fileUrl)
      if (!response.ok) throw new Error('Failed to fetch archive file from cloud server')

      const orderData = await response.json()

      // 2. Recreate orders in database
      const ordersToInsert = Array.isArray(orderData) ? orderData : [orderData]

      for (const order of ordersToInsert) {
        // Create the order with notes excluded initially to prevent SQLite insert failures
        const newOrder = await blink.db.orders.create({
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          customerEmail: order.customerEmail,
          deliveryAddress: order.deliveryAddress,
          deliveryStreet: order.deliveryStreet,
          deliveryCity: order.deliveryCity,
          deliveryState: order.deliveryState,
          deliveryZip: order.deliveryZip,
          orderDate: order.orderDate,
          pizzas: order.pizzas,
          paymentMethod: order.paymentMethod,
          totalPrice: order.totalPrice,
          status: order.status,
          createdAt: order.createdAt || new Date().toISOString(),
        }) as any

        // Save restored order notes to siteSettings
        if (order.notes) {
          const settingKey = `order_notes_${newOrder.id}`
          const idSetting = `setting_${settingKey}`
          try {
            await blink.db.siteSettings.upsert({
              id: idSetting,
              settingKey,
              settingValue: order.notes,
              updatedAt: new Date().toISOString(),
            })
          } catch (settingsErr) {
            console.error('Failed to restore order notes in siteSettings:', settingsErr)
          }

          // Optionally dual-write to the notes column in orders
          try {
            await blink.db.orders.update(newOrder.id, {
              notes: order.notes,
            })
          } catch {}
        }
      }

      // 3. Delete archive row and cloud file
      await blink.db.siteSettings.delete(`archive_${archive.id}`)
      try {
        await blink.storage.remove(archive.filename)
      } catch (storageErr) {
        console.error('Failed to delete archived file from cloud storage:', storageErr)
      }

      alert('✓ Order(s) successfully restored from archive!')
      onOrdersRestored()
      fetchArchives()
    } catch (err) {
      console.error('Failed to restore archive:', err)
      alert('Failed to restore order(s). Check console for details.')
    } finally {
      setRestoringId(null)
    }
  }

  const handleDeleteArchive = async (archive: ArchivedOrderRow) => {
    if (!window.confirm('Are you sure you want to permanently delete this archive file? This cannot be undone.')) return
    try {
      setDeletingId(archive.id)
      await blink.db.siteSettings.delete(`archive_${archive.id}`)
      try {
        await blink.storage.remove(archive.filename)
      } catch (storageErr) {
        console.error('Failed to delete archived file from cloud storage:', storageErr)
      }
      fetchArchives()
    } catch (err) {
      console.error('Failed to delete archive:', err)
      alert('Failed to delete archive.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4 animate-fade-in text-left">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Archive size={16} className="text-primary" />
            Deleted Orders Archive
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Retrievable backup files of deleted orders stored securely in the cloud server.
          </p>
        </div>
        <button
          onClick={fetchArchives}
          className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
          title="Refresh"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : archives.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6 italic">
          No archived order files found.
        </p>
      ) : (
        <div className="space-y-3">
          {archives.map(archive => (
            <div
              key={archive.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border border-border rounded-xl bg-muted/20 gap-3 group hover:border-primary/30 transition-all text-xs"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${archive.type === 'bulk' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {archive.type === 'bulk' ? 'Bulk Clear' : 'Single Delete'}
                  </span>
                  <span className="font-semibold text-foreground truncate max-w-xs">{archive.description}</span>
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full font-medium">
                    {archive.orderCount} {archive.orderCount === 1 ? 'order' : 'orders'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground text-[10px]">
                  <span>Deleted on {new Date(archive.deletedAt).toLocaleString()}</span>
                  <span>•</span>
                  <span className="font-mono truncate max-w-[150px]" title={archive.filename}>{archive.filename}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 justify-end">
                <a
                  href={archive.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted font-semibold text-muted-foreground hover:text-foreground transition-all"
                  title="Download raw JSON"
                >
                  <Download size={12} />
                  <span>Download</span>
                </a>
                <button
                  onClick={() => handleRestore(archive)}
                  disabled={restoringId !== null}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-bold transition-all disabled:opacity-50"
                  title="Restore order(s) back to the live Orders panel"
                >
                  {restoringId === archive.id ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <RefreshCw size={12} />
                  )}
                  <span>Restore</span>
                </button>
                <button
                  onClick={() => handleDeleteArchive(archive)}
                  disabled={deletingId !== null}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-all active:scale-95"
                  title="Permanently delete from cloud server"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminTab() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('admin_authed') === 'true')
  const [pwInput, setPwInput] = useState('')
  const [pwError, setPwError] = useState('')
  const [adminView, setAdminView] = useState<'dashboard' | 'orders' | 'dates' | 'content' | 'settings' | 'phoneOrders' | 'archives'>('dashboard')
  const [kitchenModeActive, setKitchenModeActive] = useState(false)

  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({})
  const [showPastOrders, setShowPastOrders] = useState(false)
  const [ordersSearchQuery, setOrdersSearchQuery] = useState('')

  const { dates, addDate, removeDate, updateDateNotes } = useAvailableDates()
  const { orders, loading: ordersLoading, refetch: refetchOrders } = useOrders()
  const { slotsByDateId } = useAllDateSlots()
  const { settings, saveSetting } = useSiteSettings()
  const { faqs, addFaq, updateFaq, removeFaq, saveFaqOrder } = useFaqItems()
  const { members: teamMembers, addMember, updateMember, removeMember } = useTeamMembers()

  const [newDate, setNewDate] = useState('')
  const [dateMsg, setDateMsg] = useState<{ type: 'success' | 'warning' | ''; text: string }>({ type: '', text: '' })
  const [addingDate, setAddingDate] = useState(false)
  const [clearingOrders, setClearingOrders] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null)
  const [deletingOrderId, setDeletingOrderId] = useState(false)

  const handleDeleteOrder = async (id: string) => {
    try {
      const orderToArchive = orders.find(o => o.id === id)
      if (orderToArchive) {
        try {
          const jsonStr = JSON.stringify(orderToArchive, null, 2)
          const filename = `order_archive_${id}_${Date.now()}.json`
          const blob = new Blob([jsonStr], { type: 'application/json' })
          const file = new File([blob], filename, { type: 'application/json' })

          const { publicUrl } = await blink.storage.upload(file, `archives/${filename}`)

          const archiveId = `arch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
          const metadata = {
            id: archiveId,
            filename: filename,
            fileUrl: publicUrl,
            type: 'single',
            orderCount: 1,
            description: `Order for ${orderToArchive.customerName} on ${orderToArchive.orderDate} ($${Number(orderToArchive.totalPrice).toFixed(2)})`,
            deletedAt: new Date().toISOString(),
          }

          await blink.db.siteSettings.upsert({
            id: `archive_${archiveId}`,
            settingKey: `archive_${archiveId}`,
            settingValue: JSON.stringify(metadata),
            updatedAt: new Date().toISOString(),
          })
        } catch (archiveErr) {
          console.error('Failed to create archive file on cloud server:', archiveErr)
        }
      }
      await blink.db.orders.delete(id)
      try {
        await blink.db.siteSettings.delete(`setting_order_notes_${id}`)
      } catch (cleanErr) {
        console.error('Failed to clean up order notes setting', cleanErr)
      }
      refetchOrders()
    } catch (err) {
      console.error('Failed to delete order:', err)
    }
  }

  const handleToggleOrderStatus = async (id: string, isMade: boolean, isCompleted: boolean, isPaid: boolean) => {
    try {
      const statusArr = []
      if (isMade) statusArr.push('made')
      if (isCompleted) statusArr.push('completed')
      if (isPaid) statusArr.push('paid')

      await blink.db.orders.update(id, {
        status: statusArr.length > 0 ? statusArr.join('-') : 'pending'
      })
      refetchOrders()
    } catch (err) {
      console.error('Failed to update order status:', err)
    }
  }

  const handleUpdateNotes = async (id: string, notes: string) => {
    try {
      // 1. Dual-write to siteSettings table
      const settingKey = `order_notes_${id}`
      const idSetting = `setting_${settingKey}`
      await blink.db.siteSettings.upsert({
        id: idSetting,
        settingKey,
        settingValue: notes,
        updatedAt: new Date().toISOString(),
      })

      // 2. Try updating orders table, catch error if notes column doesn't exist
      try {
        await blink.db.orders.update(id, {
          notes: notes
        })
      } catch (dbErr) {
        console.warn('Could not update notes on orders table, falling back to siteSettings', dbErr)
      }

      refetchOrders()
    } catch (err) {
      console.error('Failed to update order notes:', err)
    }
  }

  const handleUpdateOrder = async (id: string, updates: Partial<OrderData>) => {
    try {
      const { notes, ...restOfUpdates } = updates

      // Update the rest of the fields first
      await blink.db.orders.update(id, restOfUpdates)

      // If notes is provided, save it via the robust fallback mechanism
      if (notes !== undefined) {
        const settingKey = `order_notes_${id}`
        const idSetting = `setting_${settingKey}`
        await blink.db.siteSettings.upsert({
          id: idSetting,
          settingKey,
          settingValue: notes,
          updatedAt: new Date().toISOString(),
        })

        // Try updating notes on the orders table, catch error if column doesn't exist
        try {
          await blink.db.orders.update(id, {
            notes: notes
          })
        } catch (dbErr) {
          console.warn('Could not update notes on orders table, falling back to siteSettings', dbErr)
        }
      }

      refetchOrders()
    } catch (err) {
      console.error('Failed to update order:', err)
      throw err
    }
  }

  const handleExportToCSV = () => {
    if (sortedOrders.length === 0) {
      alert('No orders to export.')
      return
    }

    const escapeCSV = (val: any) => {
      if (val === null || val === undefined) return ''
      const str = String(val).replace(/"/g, '""')
      if (str.includes(',') || str.includes('\n') || str.includes('"')) {
        return `"${str}"`
      }
      return str
    }

    // Header row
    const headers = [
      'Order ID',
      'Customer Name',
      'Customer Phone',
      'Customer Email',
      'Order Date',
      'Created At',
      'Pizzas',
      'Total Price ($)',
      'Payment Method',
      'Status',
      'Delivery Address',
      'Admin Notes'
    ]

    // Map each order to a CSV row
    const rows = sortedOrders.map(o => {
      let pizzasSummary = ''
      try {
        const parsedPizzas = JSON.parse(o.pizzas || '[]')
        pizzasSummary = parsedPizzas.map((p: any, idx: number) => {
          const toppingsStr = p.toppings && p.toppings.length > 0 ? ` (+${p.toppings.join(', ')})` : ''
          const commentsStr = p.comments ? ` [Comments: ${p.comments}]` : ''
          return `${idx + 1}. ${p.type}${toppingsStr}${commentsStr}`
        }).join(' | ')
      } catch (err) {
        pizzasSummary = o.pizzas || ''
      }

      return [
        o.id,
        o.customerName,
        o.customerPhone,
        o.customerEmail || '',
        o.orderDate,
        o.createdAt,
        pizzasSummary,
        o.totalPrice,
        o.paymentMethod || '',
        o.status || '',
        o.deliveryAddress || '',
        o.notes || ''
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(escapeCSV).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `orders_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleLogin = () => {
    if (pwInput === ADMIN_PASSWORD) {
      setAuthed(true)
      sessionStorage.setItem('admin_authed', 'true')
      setPwError('')
    } else {
      setPwError('Incorrect password. Try again.')
    }
  }

  const handleAddDate = async () => {
    if (!newDate) {
      setDateMsg({ type: 'warning', text: 'Please select a date first.' })
      return
    }
    setAddingDate(true)
    const result = await addDate(newDate)
    if (result.error === 'duplicate') {
      setDateMsg({ type: 'warning', text: 'Date already added.' })
    } else if (result.error) {
      setDateMsg({ type: 'warning', text: 'Failed to add date.' })
    } else {
      setDateMsg({ type: 'success', text: '✓ Date added!' })
      setNewDate('')
      setTimeout(() => setDateMsg({ type: '', text: '' }), 2500)
    }
    setAddingDate(false)
  }

  const handleClearAllOrders = async () => {
    try {
      setClearingOrders(true)
      if (orders.length > 0) {
        try {
          const jsonStr = JSON.stringify(orders, null, 2)
          const filename = `bulk_archive_${Date.now()}.json`
          const blob = new Blob([jsonStr], { type: 'application/json' })
          const file = new File([blob], filename, { type: 'application/json' })

          const { publicUrl } = await blink.storage.upload(file, `archives/${filename}`)

          const archiveId = `arch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
          const metadata = {
            id: archiveId,
            filename: filename,
            fileUrl: publicUrl,
            type: 'bulk',
            orderCount: orders.length,
            description: `Bulk archive of ${orders.length} order(s)`,
            deletedAt: new Date().toISOString(),
          }

          await blink.db.siteSettings.upsert({
            id: `archive_${archiveId}`,
            settingKey: `archive_${archiveId}`,
            settingValue: JSON.stringify(metadata),
            updatedAt: new Date().toISOString(),
          })
        } catch (archiveErr) {
          console.error('Failed to create bulk archive on cloud server:', archiveErr)
        }
      }
      await Promise.all(orders.map(async o => {
        await blink.db.orders.delete(o.id)
        try {
          await blink.db.siteSettings.delete(`setting_order_notes_${o.id}`)
        } catch (cleanErr) {
          console.error('Failed to clean up order notes setting', cleanErr)
        }
      }))
      refetchOrders()
      setShowClearConfirm(false)
    } catch (err) {
      console.error('Failed to clear orders:', err)
      // Fallback in case of error
      alert('There was an error clearing some orders.')
    } finally {
      setClearingOrders(false)
    }
  }

  // Password gate
  if (!authed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="bg-card border border-border rounded-2xl shadow-lg p-8 w-full max-w-sm text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={32} className="text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-1">Admin Access</h2>
          <p className="text-sm text-muted-foreground mb-6">Enter the password to continue.</p>
          <input
            type="password"
            value={pwInput}
            onChange={e => { setPwInput(e.target.value); setPwError('') }}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            placeholder="Password"
            className={[
              'w-full rounded-xl border px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all mb-3',
              pwError ? 'border-destructive' : 'border-input',
            ].join(' ')}
          />
          {pwError && <p className="text-sm text-destructive mb-3">{pwError}</p>}
          <button
            onClick={handleLogin}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all"
          >
            Unlock Admin
          </button>
        </div>
      </div>
    )
  }

  if (kitchenModeActive) {
    return <KitchenMode settings={settings} onClose={() => setKitchenModeActive(false)} />
  }

    const filteredOrders = orders.filter(o => {
    const q = ordersSearchQuery.toLowerCase().trim()
    if (!q) return true

    // 1. Check top-level order fields
    const customerName = (o.customerName || "").toLowerCase()
    const customerPhone = (o.customerPhone || "").toLowerCase()
    const customerEmail = (o.customerEmail || "").toLowerCase()
    const deliveryAddress = (o.deliveryAddress || "").toLowerCase()
    const notes = (o.notes || "").toLowerCase()
    const paymentMethod = (o.paymentMethod || "").toLowerCase()

    if (
      customerName.includes(q) ||
      customerPhone.includes(q) ||
      customerEmail.includes(q) ||
      deliveryAddress.includes(q) ||
      notes.includes(q) ||
      paymentMethod.includes(q)
    ) {
      return true
    }

    // 2. Parse pizzas to check types, toppings, time slots, and comments
    try {
      const pizzas = JSON.parse(o.pizzas || "[]")
      for (const pizza of pizzas) {
        const typeName = pizza.type ? (PIZZA_TYPES[pizza.type as PizzaTypeName]?.name || pizza.type).toLowerCase() : ""
        const comments = (pizza.comments || "").toLowerCase()
        const timeSlot = (pizza.timeSlot || "").toLowerCase()
        const toppings = (pizza.toppings || [])
          .map((tid) => EXTRA_TOPPINGS.find(t => t.id === tid)?.label || tid)
          .join(" ")
          .toLowerCase()

        if (
          typeName.includes(q) ||
          comments.includes(q) ||
          timeSlot.includes(q) ||
          toppings.includes(q)
        ) {
          return true
        }
      }
    } catch {}

    return false
  })

  // Sort orders by orderDate ascending, then by earliest timeSlot
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const dateA = a.orderDate || ''
    const dateB = b.orderDate || ''
    if (dateA !== dateB) return dateA.localeCompare(dateB)

    const aTokens = a.status.split('-')
    const bTokens = b.status.split('-')
    const aDone = aTokens.includes('made') && aTokens.includes('completed')
    const bDone = bTokens.includes('made') && bTokens.includes('completed')

    if (aDone && !bDone) return 1
    if (!aDone && bDone) return -1

    const to24h = (time12h: string) => {
      if (!time12h) return 9999
      const match = time12h.match(/(\d+):(\d+)\s+(AM|PM)/)
      if (!match) return 9999
      let h = parseInt(match[1])
      let m = parseInt(match[2])
      if (match[3] === 'PM' && h !== 12) h += 12
      if (match[3] === 'AM' && h === 12) h = 0
      return h * 60 + m
    }

    let earliestA = 9999
    try {
      const pizzasA = JSON.parse(a.pizzas)
      for (const p of pizzasA) {
        const val = to24h(p.timeSlot)
        if (val < earliestA) earliestA = val
      }
    } catch {}

    let earliestB = 9999
    try {
      const pizzasB = JSON.parse(b.pizzas)
      for (const p of pizzasB) {
        const val = to24h(p.timeSlot)
        if (val < earliestB) earliestB = val
      }
    } catch {}

    return earliestA - earliestB
  })

  // Group by date
  const ordersByDate: Record<string, OrderData[]> = {}
  for (const o of sortedOrders) {
    const d = o.orderDate || 'Unknown Date'
    if (!ordersByDate[d]) ordersByDate[d] = []
    ordersByDate[d].push(o)
  }

  // Sort dates
  const sortedDates = Object.keys(ordersByDate).sort()

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Sub-navigation */}
      <div className="flex flex-wrap bg-muted/50 p-1 rounded-xl w-full max-w-2xl mx-auto gap-0.5 sm:gap-0">
        <button
          onClick={() => setKitchenModeActive(true)}
          className="flex-1 min-w-[100px] py-2 text-xs sm:text-sm font-extrabold rounded-lg transition-all text-primary bg-primary/10 hover:bg-primary/20 hover:scale-105 active:scale-95 flex items-center justify-center gap-1 border border-primary/15"
        >
          🍕 Kitchen Board
        </button>
        <button
          onClick={() => setAdminView('dashboard')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'dashboard' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Dashboard
        </button>
        <button
          onClick={() => setAdminView('orders')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'orders' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Orders
        </button>
        <button
          onClick={() => setAdminView('phoneOrders')}
          className={`flex-1 min-w-[100px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'phoneOrders' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Phone Tracker
        </button>
        <button
          onClick={() => setAdminView('dates')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'dates' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Dates
        </button>
        <button
          onClick={() => setAdminView('content')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'content' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Content
        </button>
        <button
          onClick={() => setAdminView('archives')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'archives' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Archives
        </button>
        <button
          onClick={() => setAdminView('settings')}
          className={`flex-1 min-w-[80px] py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${adminView === 'settings' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          Settings
        </button>
      </div>

      {adminView === 'dashboard' && <DashboardTab settings={settings} />}

      {adminView === 'phoneOrders' && <PhoneOrdersTab />}

      {adminView === 'settings' && (
        <SettingsAdmin settings={settings} onSaveSetting={saveSetting} />
      )}

      {adminView === 'archives' && (
        <ArchivesAdmin onOrdersRestored={refetchOrders} />
      )}

      {/* Manage Dates View */}
      {adminView === 'dates' && (
      <section>
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays size={20} className="text-primary" />
          <h2 className="text-base font-bold text-foreground">Manage Available Dates</h2>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
          <div className="flex gap-2 mb-4">
            <input
              type="date"
              value={newDate}
              onChange={e => { setNewDate(e.target.value); setDateMsg({ type: '', text: '' }) }}
              className="flex-1 rounded-xl border border-input px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
            <button
              onClick={handleAddDate}
              disabled={addingDate}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-60"
            >
              <Plus size={16} /> Add
            </button>
          </div>

          {dateMsg.text && (
            <div className={[
              'rounded-xl px-3 py-2 text-sm font-medium mb-3 animate-fade-in',
              dateMsg.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800',
            ].join(' ')}>
              {dateMsg.text}
            </div>
          )}

          {dates.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No dates added yet.</p>
          ) : (
            <div className="space-y-3">
              {dates.map(d => (
                <div
                  key={d.id}
                  className="bg-card border border-border rounded-xl p-3 animate-fade-in"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{formatDate(d.dateStr)}</span>
                    </div>
                    <button
                      onClick={() => removeDate(d.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all active:scale-90"
                      aria-label="Remove date"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <DayNotesEditor dateObj={d} onUpdateNotes={updateDateNotes} />
                  <DateSlotEditor dateId={d.id} dateStr={d.dateStr} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Orders View */}
      {adminView === 'orders' && (
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <ClipboardList size={20} className="text-primary" />
            <h2 className="text-base font-bold text-foreground">Orders</h2>
            {orders.length > 0 && (
              <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
                {orders.length}
              </span>
            )}

            {/* Search Input */}
            <div className="relative ml-0 sm:ml-4 mt-2 sm:mt-0">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={ordersSearchQuery}
                onChange={e => setOrdersSearchQuery(e.target.value)}
                placeholder="Search name, phone, email, notes, address..."
                className="rounded-xl border border-input pl-9 pr-3 py-1.5 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 w-64 sm:w-80"
              />
            </div>
          </div>
          
          {orders.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportToCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-semibold text-xs hover:bg-primary/20 active:scale-95 transition-all"
              >
                <Download size={14} />
                Export to CSV
              </button>
              <button
                onClick={() => setShowClearConfirm(true)}
                disabled={clearingOrders}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive font-semibold text-xs hover:bg-destructive/20 active:scale-95 transition-all disabled:opacity-50"
              >
                <Trash2 size={14} />
                Clear All
              </button>
            </div>
          )}
        </div>

        {ordersLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : sortedOrders.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-sm">
            <p className="text-muted-foreground">
              {ordersSearchQuery ? 'No orders match your search query.' : 'No orders yet.'}
            </p>
          </div>
        ) : (() => {
          const today = new Date()
          const pad = (n: number) => String(n).padStart(2, '0')
          const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

          const activeDates = sortedDates.filter(d => d >= todayStr)
          const pastDates = sortedDates.filter(d => d < todayStr)

          return (
            <div className="space-y-8">
              {/* Active / Upcoming Orders */}
              {activeDates.length > 0 && (
                <div className="space-y-6">
                  {activeDates.map(date => (
                    <DaySection
                      key={date}
                      date={date}
                      orders={ordersByDate[date]}
                      isPast={false}
                      onToggleStatus={handleToggleOrderStatus}
                      onDelete={setDeleteOrderId}
                      onUpdateNotes={handleUpdateNotes}
                      onUpdateDayNotes={updateDateNotes}
                      onUpdateOrder={handleUpdateOrder}
                      collapsedDays={collapsedDays}
                      setCollapsedDays={setCollapsedDays}
                      slotsByDateId={slotsByDateId}
                      dates={dates}
                      settings={settings}
                    />
                  ))}
                </div>
              )}

              {/* Past Orders Dropdown */}
              {pastDates.length > 0 && (
                <div className="border border-border rounded-2xl bg-muted/20 overflow-hidden shadow-sm">
                  <button
                    onClick={() => setShowPastOrders(!showPastOrders)}
                    className="w-full flex items-center justify-between px-5 py-4 bg-muted/40 hover:bg-muted/60 text-sm font-bold text-foreground transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <Clock size={18} className="text-muted-foreground" />
                      Past Orders ({pastDates.reduce((acc, d) => acc + ordersByDate[d].length, 0)} orders across {pastDates.length} days)
                    </span>
                    {showPastOrders ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>

                  {showPastOrders && (
                    <div className="p-4 space-y-6 border-t border-border bg-background animate-fade-in">
                      {pastDates.map(date => (
                        <DaySection
                          key={date}
                          date={date}
                          orders={ordersByDate[date]}
                          isPast={true}
                          onToggleStatus={handleToggleOrderStatus}
                          onDelete={setDeleteOrderId}
                          onUpdateNotes={handleUpdateNotes}
                          onUpdateDayNotes={updateDateNotes}
                          onUpdateOrder={handleUpdateOrder}
                          collapsedDays={collapsedDays}
                          setCollapsedDays={setCollapsedDays}
                          slotsByDateId={slotsByDateId}
                          dates={dates}
                          settings={settings}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeDates.length === 0 && pastDates.length === 0 && (
                <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-sm">
                  <p className="text-muted-foreground">No orders yet.</p>
                </div>
              )}
            </div>
          )
        })()}

        {/* Custom Confirmation Modal */}
        {showClearConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
            <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95">
              <div className="p-5 flex-1">
                <h3 className="text-lg font-bold text-foreground mb-2">Clear All Orders</h3>
                <p className="text-sm text-muted-foreground">Are you sure you want to permanently delete ALL orders? This cannot be undone.</p>
              </div>
              <div className="p-3 bg-muted/50 border-t border-border flex justify-end gap-2">
                <button
                  onClick={() => setShowClearConfirm(false)}
                  disabled={clearingOrders}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearAllOrders}
                  disabled={clearingOrders}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {clearingOrders ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Trash2 size={14} />}
                  {clearingOrders ? 'Clearing...' : 'Yes, Delete All'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Order Delete Confirmation Modal */}
        {deleteOrderId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
            <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95">
              <div className="p-5 flex-1">
                <h3 className="text-lg font-bold text-foreground mb-2">Delete Order</h3>
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to delete the order for{' '}
                  <span className="font-semibold text-foreground">
                    {orders.find(o => o.id === deleteOrderId)?.customerName || 'this customer'}
                  </span>
                  ? This will archive the order in the cloud.
                </p>
              </div>
              <div className="p-3 bg-muted/50 border-t border-border flex justify-end gap-2">
                <button
                  onClick={() => setDeleteOrderId(null)}
                  disabled={deletingOrderId}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (deleteOrderId) {
                      setDeletingOrderId(true)
                      await handleDeleteOrder(deleteOrderId)
                      setDeletingOrderId(false)
                      setDeleteOrderId(null)
                    }
                  }}
                  disabled={deletingOrderId}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {deletingOrderId ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  {deletingOrderId ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* Content View */}
      {adminView === 'content' && (
        <ContentAdmin
          popupBlurb={settings.popup_blurb}
          popupImageUrl={settings.popup_image_url}
          aboutBlurb={settings.about_blurb}
          aboutImageUrl={settings.about_image_url}
          faqs={faqs}
          teamMembers={teamMembers}
          onSavePopup={(blurb, imageUrl) => {
            saveSetting('popup_blurb', blurb)
            saveSetting('popup_image_url', imageUrl)
          }}
          onSaveAbout={(blurb, imageUrl) => {
            saveSetting('about_blurb', blurb)
            saveSetting('about_image_url', imageUrl)
          }}
          onAddFaq={addFaq}
          onUpdateFaq={updateFaq}
          onRemoveFaq={removeFaq}
          onSaveFaqOrder={saveFaqOrder}
          onAddTeamMember={addMember}
          onUpdateTeamMember={updateMember}
          onRemoveTeamMember={removeMember}
        />
      )}
    </div>
  )
}