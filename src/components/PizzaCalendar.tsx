import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PizzaCalendarProps {
  availableDates: string[]   // YYYY-MM-DD strings
  selectedDate: string
  onSelect: (date: string) => void
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']

function pad(n: number) { return String(n).padStart(2, '0') }

export function PizzaCalendar({ availableDates, selectedDate, onSelect }: PizzaCalendarProps) {
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())

  const firstDay = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  // pad to complete last row
  while (cells.length % 7 !== 0) cells.push(null)

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
        <button
          onClick={prevMonth}
          className="p-1.5 rounded-lg hover:bg-white/20 active:scale-95 transition-all"
          aria-label="Previous month"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="font-semibold text-sm tracking-wide">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          onClick={nextMonth}
          className="p-1.5 rounded-lg hover:bg-white/20 active:scale-95 transition-all"
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 border-b border-border">
        {DAYS.map(d => (
          <div key={d} className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            {d}
          </div>
        ))}
      </div>

      {/* Cells */}
      <div className="grid grid-cols-7 p-2 gap-1">
        {cells.map((day, idx) => {
          if (!day) return <div key={idx} />
          const dateStr = `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`
          const isAvailable = availableDates.includes(dateStr) && dateStr >= todayStr
          const isSelected = selectedDate === dateStr

          return (
            <button
              key={idx}
              onClick={() => isAvailable && onSelect(dateStr)}
              disabled={!isAvailable}
              className={[
                'aspect-square flex items-center justify-center rounded-lg text-sm font-medium transition-all',
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-md scale-105'
                  : isAvailable
                    ? 'bg-green-100 text-green-800 hover:bg-green-200 active:scale-95 cursor-pointer border border-green-300'
                    : 'text-muted-foreground/40 cursor-not-allowed',
              ].join(' ')}
              aria-label={dateStr}
            >
              {day}
            </button>
          )
        })}
      </div>

      {availableDates.length === 0 && (
        <p className="text-center text-sm text-muted-foreground pb-4 px-4">
          No dates currently available.
        </p>
      )}
    </div>
  )
}
