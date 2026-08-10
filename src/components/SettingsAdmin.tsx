import { Settings, FileText, DollarSign, Heart, AlertCircle, Eye, EyeOff } from 'lucide-react'

interface SettingsAdminProps {
  settings: Record<string, string>
  onSaveSetting: (key: string, value: string) => Promise<void>
}

export function SettingsAdmin({ settings, onSaveSetting }: SettingsAdminProps) {
  const handleToggle = (key: string) => {
    const currentValue = settings[key]
    const newValue = currentValue === 'false' ? 'true' : 'false'
    onSaveSetting(key, newValue)
  }

  const isEnabled = (key: string) => settings[key] !== 'false'

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-2">
        <Settings size={20} className="text-primary" />
        <h2 className="text-base font-bold text-foreground">Admin Settings</h2>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
        <div>
          <h3 className="text-sm font-bold text-foreground mb-1">General Preferences</h3>
          <p className="text-xs text-muted-foreground">Configure the default look and feel of the administration interface.</p>
        </div>

        <div className="space-y-4">
          {/* Enable Liquid Glass */}
          <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
            <div className="flex gap-3">
              <div className="p-2 rounded-lg bg-cyan-100 text-cyan-700">
                <FileText size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Enable Apple Liquid Glass Layout & Animations</p>
                <p className="text-xs text-muted-foreground mt-0.5">Toggle the Liquid Glass theme and physics animations on/off for Kitchen Mode. Reverts to the clean default layout when off.</p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('enable_liquid_glass')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('enable_liquid_glass') ? 'bg-primary' : 'bg-muted'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('enable_liquid_glass') ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Show Admin Notes */}
          <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
            <div className="flex gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <FileText size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Show Admin Notes</p>
                <p className="text-xs text-muted-foreground mt-0.5">Show or hide the "Admin Notes" text field on customer order cards.</p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('show_admin_notes')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_admin_notes') ? 'bg-primary' : 'bg-muted'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_admin_notes') ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Show Ingredients list only in Topped Column */}
          <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
            <div className="flex gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
                <FileText size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Show Ingredients Prep List Only in Topped Column</p>
                <p className="text-xs text-muted-foreground mt-0.5">When enabled, the Ingredient Prep List in Kitchen Mode is displayed only as a dropdown within the Topped column instead of at the top of the board.</p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('show_ingredients_in_topped_only')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_ingredients_in_topped_only') ? 'bg-primary' : 'bg-muted'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_ingredients_in_topped_only') ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Show Pizza Count in Ingredients Header */}
          <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
            <div className="flex gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
                <FileText size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Show Pizza Count in Ingredients Header</p>
                <p className="text-xs text-muted-foreground mt-0.5">Display the total number of pizzas (e.g. "15 pizzas / 9 ingredients") on the Ingredient Prep List header.</p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('show_pizza_count_in_ingredients')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_pizza_count_in_ingredients') ? 'bg-primary' : 'bg-muted'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_pizza_count_in_ingredients') ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Show Remaining or Total Ingredients */}
          <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
            <div className="flex gap-3">
              <div className="p-2 rounded-lg bg-orange-100 text-orange-700">
                <FileText size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Show Only Remaining Ingredients in Kitchen Mode</p>
                <p className="text-xs text-muted-foreground mt-0.5">When enabled, the Ingredient Prep List in Kitchen Mode only shows remaining (untopped / not started) ingredients instead of the day's total.</p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('show_only_remaining_ingredients')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_only_remaining_ingredients') ? 'bg-primary' : 'bg-muted'}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_only_remaining_ingredients') ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>
        </div>

        <div className="border-t border-border pt-6">
          <h3 className="text-sm font-bold text-foreground mb-1">Dashboard KPI Widgets</h3>
          <p className="text-xs text-muted-foreground mb-4">Toggle visibility of metrics and cards on the Admin Dashboard tab.</p>

          <div className="space-y-4">
            {/* Show Sales KPI */}
            <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
              <div className="flex gap-3">
                <div className="p-2 rounded-lg bg-green-100 text-green-700">
                  <DollarSign size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Show Total Sales Card</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Display the cumulative revenue card on the admin dashboard.</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('show_sales_on_dashboard')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_sales_on_dashboard') ? 'bg-primary' : 'bg-muted'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_sales_on_dashboard') ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>

            {/* Show Tips KPI */}
            <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
              <div className="flex gap-3">
                <div className="p-2 rounded-lg bg-rose-100 text-rose-600">
                  <Heart size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Show Total Tips Card</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Display the cumulative tips received on the admin dashboard.</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('show_tips_on_dashboard')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_tips_on_dashboard') ? 'bg-primary' : 'bg-muted'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_tips_on_dashboard') ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>

            {/* Show Unpaid/Uncollected KPI */}
            <div className="flex items-start justify-between p-4 bg-muted/30 border border-border rounded-xl hover:border-primary/30 transition-all">
              <div className="flex gap-3">
                <div className="p-2 rounded-lg bg-red-100 text-red-600">
                  <AlertCircle size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Show Uncollected Revenue Card</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Display unpaid and active orders total on the admin dashboard.</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('show_uncollected_on_dashboard')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isEnabled('show_uncollected_on_dashboard') ? 'bg-primary' : 'bg-muted'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out ${isEnabled('show_uncollected_on_dashboard') ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
