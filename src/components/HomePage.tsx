import React, { useRef } from 'react'
import { ShoppingCart, Flame, Sparkles, Compass, ChevronLeft, ChevronRight, Phone, ArrowRight } from 'lucide-react'
import { PIZZA_TYPES } from '../types/pizza'
import type { PizzaTypeName } from '../types/pizza'

// High-quality illustration placeholder SVGs/designs representing beautiful pizzas
const PIZZA_IMAGES: Record<string, { gradient: string; emoji: string; bgPattern: string }> = {
  Cheese: {
    gradient: 'from-amber-400 via-orange-500 to-red-600',
    emoji: '🧀🍕',
    bgPattern: 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-200/40 via-transparent to-transparent'
  },
  Hawaiian: {
    gradient: 'from-yellow-400 via-orange-400 to-red-500',
    emoji: '🍍🌶️🍕',
    bgPattern: 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-yellow-200/40 via-transparent to-transparent'
  },
  Veggie: {
    gradient: 'from-green-400 via-emerald-500 to-amber-500',
    emoji: '🫑🧅🍄🍕',
    bgPattern: 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-green-200/40 via-transparent to-transparent'
  },
  Italiano: {
    gradient: 'from-red-400 via-amber-500 to-red-600',
    emoji: '🍅🧄🍄🍕',
    bgPattern: 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-200/40 via-transparent to-transparent'
  },
  Custom: {
    gradient: 'from-purple-400 via-indigo-500 to-primary',
    emoji: '✨🛠️🍕',
    bgPattern: 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-200/40 via-transparent to-transparent'
  }
}

interface HomePageProps {
  onOrderNow: (preselectedType?: PizzaTypeName) => void
  onContactUs: () => void
}

export function HomePage({ onOrderNow, onContactUs }: HomePageProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 320
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div className="space-y-12 pb-12 animate-fade-in">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-orange-600 to-amber-600 text-white shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-10 left-10 w-32 h-32 bg-amber-400/10 rounded-full blur-xl pointer-events-none" />

        <div className="px-6 py-12 sm:px-12 sm:py-16 text-center max-w-xl mx-auto relative z-10 flex flex-col items-center">
          <span className="bg-white/20 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 mb-4 border border-white/10">
            <Sparkles size={12} className="text-amber-300 animate-pulse" /> Seattle's #1 Artisan Pizza
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-none text-white drop-shadow-sm">
            Yaakovs' Pizza Shop
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-4 max-w-md font-medium leading-relaxed drop-shadow-sm">
            Hand-stretched sourdough, slow-simmered marinara, and Seattle's premium three-cheese blend. Made with love, delivered piping hot!
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button
              onClick={() => onOrderNow()}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-white text-red-600 font-extrabold text-base shadow-lg hover:bg-red-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <ShoppingCart size={18} className="stroke-[2.5]" />
              Order Now
            </button>
            <button
              onClick={onContactUs}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-black/20 hover:bg-black/30 border border-white/20 text-white font-bold text-sm transition-all cursor-pointer"
            >
              <Phone size={16} />
              Contact Us
            </button>
          </div>
        </div>
      </section>

      {/* 2. SCROLLING PRODUCT SHOWCASE */}
      <section className="space-y-4">
        <div className="flex items-end justify-between px-1">
          <div>
            <h2 className="text-2xl font-black text-foreground flex items-center gap-2">
              <Flame size={24} className="text-red-500 fill-red-500 animate-pulse" /> Explore Our Pizzas
            </h2>
            <p className="text-xs text-muted-foreground">Scroll through and find your perfect slice</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => scroll('left')}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted active:scale-90 transition-all text-muted-foreground hover:text-foreground shadow-sm"
              aria-label="Scroll left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => scroll('right')}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted active:scale-90 transition-all text-muted-foreground hover:text-foreground shadow-sm"
              aria-label="Scroll right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Scroll Container */}
        <div
          ref={scrollContainerRef}
          className="flex gap-6 overflow-x-auto pb-4 pt-1 px-1 scrollbar-none snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {Object.entries(PIZZA_TYPES).map(([key, pizza]) => {
            const visual = PIZZA_IMAGES[key] || PIZZA_IMAGES.Custom
            return (
              <div
                key={key}
                className="w-[280px] shrink-0 bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 snap-start flex flex-col justify-between group"
              >
                {/* Visual Header */}
                <div className={`h-40 bg-gradient-to-br ${visual.gradient} relative flex items-center justify-center p-4 overflow-hidden`}>
                  <div className={`absolute inset-0 ${visual.bgPattern} mix-blend-overlay`} />
                  <div className="absolute top-2 right-2 bg-black/30 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-wider">
                    ${pizza.basePrice} base
                  </div>
                  <div className="text-6xl drop-shadow-lg transform group-hover:scale-110 transition-transform duration-300 select-none">
                    {visual.emoji}
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5 mb-4">
                    <h3 className="font-extrabold text-base text-foreground leading-tight">{pizza.name}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {pizza.description}
                    </p>
                  </div>

                  <button
                    onClick={() => onOrderNow(key as PizzaTypeName)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/95 active:scale-95 transition-all shadow-sm group-hover:bg-primary"
                  >
                    Select & Order <ArrowRight size={12} className="transform group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 3. DEALS & SPECIALS SECTION */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Compass size={22} className="text-primary" /> Today's Deals & Specials
          </h2>
          <p className="text-xs text-muted-foreground">Limited time promotions crafted just for you</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Deal 1 */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50/50 border border-amber-200/80 rounded-2xl p-5 flex gap-4 items-start relative overflow-hidden shadow-sm hover:border-amber-300 transition-all">
            <div className="absolute top-0 right-0 bg-amber-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
              10% OFF
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-xl shrink-0">
              📅
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-sm text-amber-900">Tuesday Double-Up</h3>
              <p className="text-xs text-amber-800/80 leading-relaxed">
                Order 2 or more pizzas on any Tuesday and get a <span className="font-bold text-amber-900">10% discount</span> automatically applied to your overall order.
              </p>
            </div>
          </div>

          {/* Deal 2 */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 border border-blue-200/80 rounded-2xl p-5 flex gap-4 items-start relative overflow-hidden shadow-sm hover:border-blue-300 transition-all">
            <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
              FREE
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-xl shrink-0">
              🚚
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-sm text-blue-900">Seward Park Sunday Special</h3>
              <p className="text-xs text-blue-800/80 leading-relaxed">
                Enjoy <span className="font-bold text-blue-900">free delivery</span> for the Seward Park neighborhood on Sundays during our designated 4:15 PM and 7:20 PM slots.
              </p>
            </div>
          </div>

          {/* Deal 3 */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 border border-emerald-200/80 rounded-2xl p-5 flex gap-4 items-start relative overflow-hidden shadow-sm hover:border-emerald-300 transition-all md:col-span-2">
            <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
              SPECIAL COMBO
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-xl shrink-0">
              ✨
            </div>
            <div className="space-y-1 flex-1">
              <h3 className="font-extrabold text-sm text-emerald-900 font-sans">Ultimate Customization Combo</h3>
              <p className="text-xs text-emerald-800/80 leading-relaxed">
                Go crazy with your toppings! Add any three premium extra toppings to your custom pizza for a flat rate of <span className="font-bold text-emerald-900">$5</span> (saving over 20%).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EASY BUTTON / CALL TO ACTION */}
      <section className="bg-muted/40 rounded-2xl p-8 border border-border text-center flex flex-col items-center">
        <h2 className="text-xl font-bold text-foreground">Ready to Order?</h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          Skip the hassle. Jump straight into building your customized order with our easy pizza builder.
        </p>
        <button
          onClick={() => onOrderNow()}
          className="mt-5 px-10 py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold text-base shadow-lg hover:bg-primary/95 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
        >
          <ShoppingCart size={18} className="stroke-[2.5]" />
          Order Now
        </button>
      </section>
    </div>
  )
}
