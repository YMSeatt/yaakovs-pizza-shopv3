import { X } from 'lucide-react'

interface WelcomePopupProps {
  blurb: string
  imageUrl: string
  onOrderNow: () => void
  onClose: () => void
}

export function WelcomePopup({ blurb, imageUrl, onOrderNow, onClose }: WelcomePopupProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-slide-up relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background transition-all active:scale-90"
          aria-label="Close popup"
        >
          <X size={18} />
        </button>

        {/* Image */}
        {imageUrl && (
          <div className="w-full h-48 overflow-hidden">
            <img
              src={imageUrl}
              alt="Welcome"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-6 text-center">
          {blurb ? (
            <p className="text-sm text-foreground leading-relaxed mb-5 whitespace-pre-wrap">{blurb}</p>
          ) : (
            <p className="text-sm text-muted-foreground mb-5">
              Welcome to Yaakov&apos;s Pizza Shop! 🍕
            </p>
          )}

          <button
            onClick={onOrderNow}
            className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-base shadow-lg hover:bg-primary/90 active:scale-95 transition-all"
          >
            🍕 Order Now
          </button>
        </div>
      </div>
    </div>
  )
}
