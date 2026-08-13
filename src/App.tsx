import { useState, useEffect, useRef } from 'react'
import {
  ShoppingCart,
  Shield,
  HelpCircle,
  Menu,
  X,
  ChevronDown,
  Phone,
  Mail,
  Home,
  Clock,
  MapPin,
  Flame,
  LayoutGrid,
  Users
} from 'lucide-react'
import { HomePage } from './components/HomePage'
import { OrderTab } from './components/OrderTab'
import { AdminTab } from './components/AdminTab'
import { AboutPage } from './components/AboutPage'
import { WelcomePopup } from './components/WelcomePopup'
import { useAvailableDates } from './hooks/useAvailableDates'
import { useSiteSettings } from './hooks/useSiteSettings'
import { useFaqItems } from './hooks/useFaqItems'
import { useTeamMembers } from './hooks/useTeamMembers'
import type { PizzaTypeName } from './types/pizza'

type Page = 'home' | 'order' | 'faq' | 'admin'

const POPUP_DISMISSED_KEY = 'welcome_popup_dismissed'

export default function App() {
  const [activePage, setActivePage] = useState<Page>('home')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false)
  const [preselectedType, setPreselectedType] = useState<PizzaTypeName | undefined>(undefined)
  const [showPopup, setShowPopup] = useState(false)

  const dropdownRef = useRef<HTMLDivElement>(null)

  const { dates } = useAvailableDates()
  const availableDateStrs = dates.map(d => d.dateStr)
  const { settings } = useSiteSettings()
  const { faqs } = useFaqItems()
  const { members: teamMembers } = useTeamMembers()

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setAboutDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Show popup on first visit if there's content to show
  useEffect(() => {
    const dismissed = sessionStorage.getItem(POPUP_DISMISSED_KEY)
    if (!dismissed) {
      const timer = setTimeout(() => setShowPopup(true), 300)
      return () => clearTimeout(timer)
    }
  }, [])

  const handlePopupOrderNow = () => {
    setShowPopup(false)
    sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true')
    handleNavigateToOrder()
  }

  const handlePopupClose = () => {
    setShowPopup(false)
    sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true')
  }

  const handleNavigateToOrder = (type?: PizzaTypeName) => {
    setPreselectedType(type)
    setActivePage('order')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleScrollToFooter = () => {
    const footerElement = document.getElementById('global-footer')
    if (footerElement) {
      footerElement.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const hasPopupContent = settings.popup_blurb || settings.popup_image_url

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative">

      {/* ── TOP NAV HEADER ───────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-card border-b border-border shadow-sm backdrop-blur-md bg-opacity-95">

        {/* Contact info bar (Top row) */}
        <div className="bg-primary text-primary-foreground text-xs py-2 px-4 shadow-inner">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5 font-semibold">
            <span className="flex items-center gap-1">
              📍 <span className="opacity-90">Seward Park, Seattle, WA</span>
            </span>
            <div className="flex items-center gap-4">
              <a href="tel:2066813432" className="flex items-center gap-1 hover:underline">
                <Phone size={12} className="stroke-[2.5]" />
                <span>(206) 681-3432</span>
              </a>
              <a href="mailto:yaakov@yaakovspizza.com" className="flex items-center gap-1 hover:underline">
                <Mail size={12} className="stroke-[2.5]" />
                <span>orders@yaakovspizza.com</span>
              </a>
            </div>
          </div>
        </div>

        {/* Main navigation row (Bottom row) */}
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">

          {/* Logo & Brand Name */}
          <button
            onClick={() => setActivePage('home')}
            className="flex items-center gap-2 text-left hover:opacity-90 transition-opacity"
          >
            <span className="text-2xl animate-pulse" role="img" aria-label="pizza">🍕</span>
            <div>
              <h1 className="text-lg font-black tracking-tight text-foreground leading-none">
                Yaakovs' Pizza Shop
              </h1>
              <p className="text-[10px] text-muted-foreground mt-0.5 font-medium uppercase tracking-wider">
                Artisan Seattle Sourdough
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5">
            <button
              onClick={() => { setActivePage('home'); setAboutDropdownOpen(false) }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activePage === 'home'
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Home size={15} />
              Home
            </button>
            <button
              onClick={() => { handleNavigateToOrder(); setAboutDropdownOpen(false) }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activePage === 'order'
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <ShoppingCart size={15} />
              Order Now
            </button>

            {/* About Dropdown button */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setAboutDropdownOpen(!aboutDropdownOpen)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  activePage === 'faq'
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <HelpCircle size={15} />
                About & Info
                <ChevronDown size={14} className={`transform transition-transform duration-200 ${aboutDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {aboutDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-xl shadow-xl py-2 animate-fade-in z-50">
                  <button
                    onClick={() => { setActivePage('faq'); setAboutDropdownOpen(false) }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    📖 Our Story
                  </button>
                  <button
                    onClick={() => { setActivePage('faq'); setAboutDropdownOpen(false) }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    🙋 Frequently Asked FAQs
                  </button>
                  <button
                    onClick={() => { setActivePage('faq'); setAboutDropdownOpen(false) }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    👥 Meet the Team
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={handleScrollToFooter}
              className="px-4 py-2 rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground transition-all cursor-pointer"
            >
              Contact
            </button>
          </nav>

          {/* Action and Menu Toggles */}
          <div className="flex items-center gap-2">
            {/* Quick Link: Order Now for mobile layout */}
            <button
              onClick={() => handleNavigateToOrder()}
              className="md:hidden flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-sm hover:bg-primary/95 active:scale-95 transition-all cursor-pointer"
            >
              <ShoppingCart size={13} className="stroke-[2.5]" />
              Order
            </button>

            {/* Sidebar toggle button (hamburger) */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2.5 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted active:scale-95 transition-all cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* ── SIDEBAR SLIDEOUT ─────────────────────────────── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">

          {/* Backdrop */}
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
          />

          {/* Sidebar drawer content */}
          <aside className="relative w-80 max-w-xs bg-card border-l border-border h-full flex flex-col justify-between shadow-2xl z-10 animate-slide-left">

            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2">
                <span className="text-xl">🍕</span>
                <span className="font-extrabold text-sm text-foreground">Pizza Menu & Tools</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>

            {/* Sidebar Body scrollable links */}
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">

              {/* Navigation Group */}
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Navigation
                </p>
                <button
                  onClick={() => { setActivePage('home'); setSidebarOpen(false) }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all text-left ${
                    activePage === 'home'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Home size={16} />
                  Home
                </button>
                <button
                  onClick={() => { handleNavigateToOrder(); setSidebarOpen(false) }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all text-left ${
                    activePage === 'order'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <ShoppingCart size={16} />
                  Order Now
                </button>
                <button
                  onClick={() => { setActivePage('faq'); setSidebarOpen(false) }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all text-left ${
                    activePage === 'faq'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <HelpCircle size={16} />
                  About & FAQ
                </button>
                <button
                  onClick={() => { handleScrollToFooter(); setSidebarOpen(false) }}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground transition-all text-left"
                >
                  <Phone size={16} />
                  Contact Us
                </button>
              </div>

              {/* Administrative Tools */}
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Administrative
                </p>
                <button
                  onClick={() => { setActivePage('admin'); setSidebarOpen(false) }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all text-left ${
                    activePage === 'admin'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Shield size={16} />
                  Admin Dashboard
                </button>
              </div>
            </div>

            {/* Sidebar Footer brand-info */}
            <div className="p-4 border-t border-border bg-muted/10 space-y-3">
              <div className="rounded-xl bg-primary/5 p-3 text-xs border border-primary/10">
                <p className="font-bold text-primary mb-1">Weekly Pizza Nights</p>
                <p className="text-muted-foreground leading-relaxed">
                  Sundays, Tuesdays & Thursdays starting from 5:00 PM.
                </p>
              </div>
              <p className="text-[10px] text-muted-foreground text-center">
                © {new Date().getFullYear()} Yaakovs' Pizza Shop
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ── PAGE CONTENT CONTAINER ──────────────────────── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 overflow-x-hidden">

        {activePage === 'home' && (
          <HomePage
            onOrderNow={handleNavigateToOrder}
            onContactUs={handleScrollToFooter}
          />
        )}

        {activePage === 'order' && (
          <OrderTab
            availableDates={availableDateStrs}
            dates={dates}
            preselectedPizzaType={preselectedType}
            onClearPreselected={() => setPreselectedType(undefined)}
          />
        )}

        {activePage === 'faq' && (
          <AboutPage
            blurb={settings.about_blurb}
            faqs={faqs}
            teamMembers={teamMembers}
          />
        )}

        {activePage === 'admin' && (
          <AdminTab />
        )}
      </main>

      {/* ── GLOBAL FOOTER ────────────────────────────────── */}
      <footer id="global-footer" className="bg-card border-t border-border mt-auto pt-10 pb-8 text-sm text-muted-foreground">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Column 1: Info/Brand */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-foreground text-sm uppercase tracking-wider flex items-center gap-1.5">
              <span>🍕</span> Yaakovs' Pizza Shop
            </h3>
            <p className="text-xs leading-relaxed">
              Seattle's premium artisan pizza shop, offering premium sourdough base pizzas crafted with authentic marinara sauce and fresh ingredients.
            </p>
            <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
              <span>🌟</span> Made fresh to order weekly
            </p>
          </div>

          {/* Column 2: Service Hours & Location */}
          <div className="space-y-3 text-left">
            <h3 className="font-extrabold text-foreground text-sm uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={14} className="text-primary" /> Hours & Pickup
            </h3>
            <div className="space-y-1.5 text-xs">
              <p className="font-semibold text-foreground">Sundays, Tuesdays & Thursdays</p>
              <p className="text-muted-foreground">Open: 5:00 PM – 7:30 PM (Pickup/Delivery slots)</p>
              <div className="flex items-start gap-1 mt-2 text-muted-foreground pt-1.5 border-t border-border/50">
                <MapPin size={12} className="mt-0.5 text-primary shrink-0" />
                <p className="leading-snug">
                  5142 S Holly Street (Yavneh Building), Seattle, WA 98118
                </p>
              </div>
            </div>
          </div>

          {/* Column 3: Contact details & Quick Actions */}
          <div className="space-y-3 text-left">
            <h3 className="font-extrabold text-foreground text-sm uppercase tracking-wider flex items-center gap-1.5">
              <Phone size={14} className="text-primary" /> Get in Touch
            </h3>
            <div className="space-y-2 text-xs">
              <p className="flex items-center gap-1.5">
                📞 <span className="font-semibold">Call / Text:</span>{' '}
                <a href="tel:2066813432" className="text-primary font-extrabold hover:underline">(206) 681-3432</a>
              </p>
              <p className="flex items-center gap-1.5">
                ✉️ <span className="font-semibold">Email:</span>{' '}
                <a href="mailto:yaakov@yaakovspizza.com" className="text-primary hover:underline">orders@yaakovspizza.com</a>
              </p>
              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => handleNavigateToOrder()}
                  className="px-3.5 py-1.5 bg-primary text-primary-foreground font-bold rounded-lg text-[11px] shadow-sm hover:bg-primary/90 transition-colors"
                >
                  Order Pizza
                </button>
                <button
                  onClick={() => { setActivePage('faq'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  className="px-3.5 py-1.5 bg-muted text-foreground border border-border font-bold rounded-lg text-[11px] hover:bg-muted/80 transition-colors"
                >
                  FAQs
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 border-t border-border/50 mt-8 pt-6 text-center text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Yaakovs' Pizza Shop. All rights reserved. Crafted with love in Seattle.</p>
        </div>
      </footer>

      {/* Welcome Popup */}
      {showPopup && hasPopupContent && (
        <WelcomePopup
          blurb={settings.popup_blurb}
          imageUrl={settings.popup_image_url}
          onOrderNow={handlePopupOrderNow}
          onClose={handlePopupClose}
        />
      )}
    </div>
  )
}
