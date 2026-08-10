import { X, Phone } from 'lucide-react'

interface ZelleModalProps {
  onClose: () => void
}

export function ZelleModal({ onClose }: ZelleModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-card rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-foreground">Zelle Payment</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted active:scale-95 transition-all text-muted-foreground"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="w-16 h-16 rounded-full bg-[#6D1ED4]/10 flex items-center justify-center">
            <Phone size={32} className="text-[#6D1ED4]" />
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">Send Zelle payment to:</p>
            <p className="text-2xl font-bold text-foreground tracking-wide">(206) 555-0147</p>
            <p className="text-sm text-muted-foreground mt-1">Yaakovs' Pizza Shop</p>
          </div>
          <div className="bg-muted rounded-xl p-3 w-full text-center">
            <p className="text-xs text-muted-foreground">Include your name and order date in the memo field so we can confirm your order quickly!</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-full mt-2 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 active:scale-95 transition-all"
        >
          Got it!
        </button>
      </div>
    </div>
  )
}
