import { useState, useEffect } from 'react'
import { ShoppingCart, Shield, HelpCircle } from 'lucide-react'
import { OrderTab } from './components/OrderTab'
import { AdminTab } from './components/AdminTab'
import { AboutPage } from './components/AboutPage'
import { WelcomePopup } from './components/WelcomePopup'
import { useAvailableDates } from './hooks/useAvailableDates'
import { useSiteSettings } from './hooks/useSiteSettings'
import { useFaqItems } from './hooks/useFaqItems'
import { useTeamMembers } from './hooks/useTeamMembers'

type Tab = 'order' | 'admin' | 'faq'

const POPUP_DISMISSED_KEY = 'welcome_popup_dismissed'

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('order')
  const [showPopup, setShowPopup] = useState(false)
  const { dates } = useAvailableDates()
  const availableDateStrs = dates.map(d => d.dateStr)
  const { settings } = useSiteSettings()
  const { faqs } = useFaqItems()
  const { members: teamMembers, addMember, updateMember, removeMember } = useTeamMembers()

  // Show popup on first visit if there's content to show
  useEffect(() => {
    const dismissed = sessionStorage.getItem(POPUP_DISMISSED_KEY)
    if (!dismissed) {
      // Small delay so the page renders first
      const timer = setTimeout(() => setShowPopup(true), 300)
      return () => clearTimeout(timer)
    }
  }, [])

  const handlePopupOrderNow = () => {
    setShowPopup(false)
    sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true')
    setActiveTab('order')
  }

  const handlePopupClose = () => {
    setShowPopup(false)
    sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true')
  }

  const hasPopupContent = settings.popup_blurb || settings.popup_image_url

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-primary text-primary-foreground shadow-lg">
        <div className="max-w-2xl mx-auto px-4 py-4 text-center">
          <h1 className="text-2xl font-bold tracking-tight flex items-center justify-center gap-2">
            🍕 Yaakovs' Pizza Shop
          </h1>
          <p className="text-xs text-primary-foreground/80 mt-0.5">
            Artisan pizzas, made with love — Seattle's finest
          </p>
        </div>

        {/* Tabs */}
        <div className="max-w-2xl mx-auto px-4 pb-0 flex gap-1">
          <button
            onClick={() => setActiveTab('order')}
            className={[
              'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-t-xl font-semibold text-sm transition-all',
              activeTab === 'order'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10',
            ].join(' ')}
          >
            <ShoppingCart size={16} />
            Order
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={[
              'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-t-xl font-semibold text-sm transition-all',
              activeTab === 'faq'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10',
            ].join(' ')}
          >
            <HelpCircle size={16} />
            FAQ / About
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={[
              'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-t-xl font-semibold text-sm transition-all',
              activeTab === 'admin'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10',
            ].join(' ')}
          >
            <Shield size={16} />
            Admin
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-16 overflow-x-hidden">
        {activeTab === 'order' && (
          <OrderTab availableDates={availableDateStrs} dates={dates} />
        )}
        {activeTab === 'faq' && (
          <AboutPage
            blurb={settings.about_blurb}
            faqs={faqs}
            teamMembers={teamMembers}
          />
        )}
        {activeTab === 'admin' && (
          <AdminTab />
        )}
      </main>

      {/* Global Footer */}
      <footer className="bg-muted/50 border-t border-border py-4 text-center">
        <p className="text-sm text-muted-foreground">
          Have questions? Call Yaakov at{' '}
          <a href="tel:2066813432" className="font-bold text-primary hover:underline">(206) 681-3432</a>
        </p>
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