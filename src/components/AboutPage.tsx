import { useState } from 'react'
import { ChevronDown, Users } from 'lucide-react'
import type { FaqItem } from '../hooks/useFaqItems'
import type { TeamMember } from '../hooks/useTeamMembers'

interface AboutPageProps {
  blurb: string
  faqs: FaqItem[]
  teamMembers: TeamMember[]
}

function FaqDropdown({ faq }: { faq: FaqItem }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-border rounded-xl overflow-hidden transition-all">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-3.5 text-left hover:bg-muted/50 transition-colors"
      >
        <span className="font-semibold text-sm text-foreground pr-4">{faq.question}</span>
        <ChevronDown
          size={18}
          className={`text-muted-foreground shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 animate-fade-in">
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{faq.answer}</p>
        </div>
      )}
    </div>
  )
}

export function AboutPage({ blurb, faqs, teamMembers }: AboutPageProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* About section */}
      <div>
        <h2 className="text-xl font-bold text-foreground mb-3">About Us</h2>
        {blurb ? (
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{blurb}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Welcome to Yaakov&apos;s Pizza Shop — Seattle&apos;s finest artisan pizzas, made with love!
          </p>
        )}
      </div>

      {/* Meet the Team */}
      {teamMembers.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-foreground mb-3 flex items-center gap-2">
            <Users size={20} className="text-primary" />
            Meet the Team
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {teamMembers.map(member => (
              <div key={member.id} className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-primary/20 mb-2 bg-muted">
                  {member.imageUrl ? (
                    <img
                      src={member.imageUrl}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <p className="font-bold text-sm text-foreground">{member.name}</p>
                {member.bio && (
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug max-w-[140px]">{member.bio}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQ section */}
      <div>
        <h2 className="text-xl font-bold text-foreground mb-3">Frequently Asked Questions</h2>
        {faqs.length === 0 ? (
          <div className="bg-muted rounded-2xl p-6 text-center">
            <p className="text-sm text-muted-foreground">No FAQs yet. Check back soon!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {faqs.map(faq => (
              <FaqDropdown key={faq.id} faq={faq} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
