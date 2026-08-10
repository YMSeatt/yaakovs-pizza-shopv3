import { useState, useRef, useEffect } from 'react'
import { Upload, Save, Trash2, Plus, ChevronDown, ChevronUp, GripVertical, Image as ImageIcon, X, Users } from 'lucide-react'
import { blink } from '../lib/blink'
import type { FaqItem } from '../hooks/useFaqItems'
import type { TeamMember } from '../hooks/useTeamMembers'

interface ContentAdminProps {
  popupBlurb: string
  popupImageUrl: string
  aboutBlurb: string
  aboutImageUrl: string
  faqs: FaqItem[]
  teamMembers: TeamMember[]
  onSavePopup: (blurb: string, imageUrl: string) => void
  onSaveAbout: (blurb: string, imageUrl: string) => void
  onAddFaq: (question: string, answer: string) => void
  onUpdateFaq: (id: string, updates: { question?: string; answer?: string }) => void
  onRemoveFaq: (id: string) => void
  onSaveFaqOrder?: (reorderedFaqs: FaqItem[]) => Promise<void>
  onAddTeamMember: (name: string, bio: string, imageUrl: string) => void
  onUpdateTeamMember: (id: string, updates: { name?: string; bio?: string; imageUrl?: string }) => void
  onRemoveTeamMember: (id: string) => void
}

function ImageUploader({ currentUrl, onUploaded, label }: {
  currentUrl: string
  onUploaded: (url: string) => void
  label: string
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleFile = async (file: File) => {
    setUploading(true)
    try {
      const { publicUrl } = await blink.storage.upload(
        file,
        `content/${Date.now()}.${file.name.split('.').pop()}`
      )
      onUploaded(publicUrl)
    } catch (err) {
      console.error('Upload failed:', err)
      alert('Failed to upload image.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
      {currentUrl ? (
        <div className="relative group">
          <img src={currentUrl} alt={label} className="w-full h-40 object-cover rounded-xl border border-border" />
          <div className="absolute inset-0 bg-foreground/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-background text-foreground text-xs font-semibold hover:bg-background/90 transition-all"
            >
              Replace
            </button>
            <button
              onClick={() => onUploaded('')}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-all"
            >
              Remove
            </button>
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-foreground/60 rounded-xl flex items-center justify-center">
              <div className="w-8 h-8 border-3 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="w-full h-32 rounded-xl border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-all disabled:opacity-50"
        >
          {uploading ? (
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Upload size={20} />
              <span className="text-xs font-semibold">Click to upload image</span>
            </>
          )}
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }}
        className="hidden"
      />
    </div>
  )
}

function FaqEditor({
  faq,
  onUpdate,
  onRemove,
  onDragStart,
  onDragOver,
  onDragEnd,
  isDragging,
}: {
  faq: FaqItem
  onUpdate: (id: string, updates: { question?: string; answer?: string }) => void
  onRemove: (id: string) => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDragEnd?: () => void
  isDragging?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [question, setQuestion] = useState(faq.question)
  const [answer, setAnswer] = useState(faq.answer)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!question.trim() || !answer.trim()) return
    setSaving(true)
    await onUpdate(faq.id, { question: question.trim(), answer: answer.trim() })
    setSaving(false)
    setEditing(false)
  }

  const handleCancel = () => {
    setQuestion(faq.question)
    setAnswer(faq.answer)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="bg-card border border-primary/30 rounded-xl p-3 space-y-2 animate-fade-in">
        <input
          type="text"
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="Question"
          className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <textarea
          value={answer}
          onChange={e => setAnswer(e.target.value)}
          placeholder="Answer"
          rows={3}
          className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
        />
        <div className="flex gap-2 justify-end">
          <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted transition-all">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !question.trim() || !answer.trim()}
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
    <div
      draggable={!editing}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      className={`flex items-center gap-3 bg-card border border-border rounded-xl px-3 py-2.5 group hover:border-primary/30 transition-all cursor-grab active:cursor-grabbing ${isDragging ? 'opacity-40 border-dashed border-primary bg-primary/5' : ''}`}
    >
      <GripVertical size={14} className="text-muted-foreground/40 shrink-0" />
      <div className="flex-1 min-w-0 pointer-events-none">
        <p className="text-sm font-semibold text-foreground">{faq.question}</p>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{faq.answer}</p>
      </div>
      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all">Edit</button>
        <button onClick={() => onRemove(faq.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all"><Trash2 size={13} /></button>
      </div>
    </div>
  )
}

export function ContentAdmin({
  popupBlurb, popupImageUrl, aboutBlurb, aboutImageUrl, faqs, teamMembers,
  onSavePopup, onSaveAbout, onAddFaq, onUpdateFaq, onRemoveFaq, onSaveFaqOrder,
  onAddTeamMember, onUpdateTeamMember, onRemoveTeamMember,
}: ContentAdminProps) {
  const [localPopupBlurb, setLocalPopupBlurb] = useState(popupBlurb)
  const [localPopupImage, setLocalPopupImage] = useState(popupImageUrl)
  const [localAboutBlurb, setLocalAboutBlurb] = useState(aboutBlurb)
  const [localAboutImage, setLocalAboutImage] = useState(aboutImageUrl)
  const [savingPopup, setSavingPopup] = useState(false)
  const [savingAbout, setSavingAbout] = useState(false)
  const [newQuestion, setNewQuestion] = useState('')
  const [newAnswer, setNewAnswer] = useState('')
  const [section, setSection] = useState<'popup' | 'about' | 'faq' | 'team'>('popup')

  const [localFaqs, setLocalFaqs] = useState<FaqItem[]>(faqs)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  useEffect(() => {
    setLocalFaqs(faqs)
  }, [faqs])

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/html', '')
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const reordered = [...localFaqs]
    const [draggedItem] = reordered.splice(draggedIndex, 1)
    reordered.splice(index, 0, draggedItem)

    setDraggedIndex(index)
    setLocalFaqs(reordered)
  }

  const handleDragEnd = async () => {
    if (draggedIndex === null) return
    setDraggedIndex(null)
    if (onSaveFaqOrder) {
      await onSaveFaqOrder(localFaqs)
    }
  }

  const handleSavePopup = async () => {
    setSavingPopup(true)
    await onSavePopup(localPopupBlurb, localPopupImage)
    setSavingPopup(false)
  }

  const handleSaveAbout = async () => {
    setSavingAbout(true)
    await onSaveAbout(localAboutBlurb, localAboutImage)
    setSavingAbout(false)
  }

  const handleAddFaq = async () => {
    if (!newQuestion.trim() || !newAnswer.trim()) return
    await onAddFaq(newQuestion.trim(), newAnswer.trim())
    setNewQuestion('')
    setNewAnswer('')
  }

  return (
    <div className="space-y-4">
      {/* Section picker */}
      <div className="flex bg-muted/50 p-1 rounded-xl">
        <button
          onClick={() => setSection('popup')}
          className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${section === 'popup' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          🍕 Popup
        </button>
        <button
          onClick={() => setSection('about')}
          className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${section === 'about' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          ℹ️ About
        </button>
        <button
          onClick={() => setSection('faq')}
          className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${section === 'faq' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          ❓ FAQ
        </button>
        <button
          onClick={() => setSection('team')}
          className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${section === 'team' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          👨‍🍳 Team
        </button>
      </div>

      {/* Popup Section */}
      {section === 'popup' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-foreground">Welcome Popup Settings</h3>
            <p className="text-xs text-muted-foreground">Configure the popup that appears when visitors first open the site.</p>
            <ImageUploader
              currentUrl={localPopupImage}
              onUploaded={setLocalPopupImage}
              label="Popup Image"
            />
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Popup Blurb</label>
              <textarea
                value={localPopupBlurb}
                onChange={e => setLocalPopupBlurb(e.target.value)}
                placeholder="Welcome message for the popup..."
                rows={4}
                className="w-full rounded-xl border border-input px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
              />
            </div>
            <button
              onClick={handleSavePopup}
              disabled={savingPopup}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50"
            >
              {savingPopup ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Save size={14} />}
              Save Popup
            </button>
          </div>
        </div>
      )}

      {/* About Section */}
      {section === 'about' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-foreground">About Page Settings</h3>
            <p className="text-xs text-muted-foreground">Configure the content shown on the FAQ / About Us page.</p>
            <ImageUploader
              currentUrl={localAboutImage}
              onUploaded={setLocalAboutImage}
              label="About Image"
            />
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">About Blurb</label>
              <textarea
                value={localAboutBlurb}
                onChange={e => setLocalAboutBlurb(e.target.value)}
                placeholder="Tell customers about your shop..."
                rows={5}
                className="w-full rounded-xl border border-input px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
              />
            </div>
            <button
              onClick={handleSaveAbout}
              disabled={savingAbout}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50"
            >
              {savingAbout ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Save size={14} />}
              Save About Page
            </button>
          </div>
        </div>
      )}

      {/* FAQ Section */}
      {section === 'faq' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-foreground">FAQ Items ({faqs.length})</h3>
            <p className="text-xs text-muted-foreground">Manage the FAQ dropdowns shown on the About page.</p>

            {/* Existing FAQs */}
            {localFaqs.length > 0 && (
              <div className="space-y-2">
                {localFaqs.map((faq, index) => (
                  <FaqEditor
                    key={faq.id}
                    faq={faq}
                    onUpdate={onUpdateFaq}
                    onRemove={onRemoveFaq}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    isDragging={draggedIndex === index}
                  />
                ))}
              </div>
            )}

            {/* Add new FAQ */}
            <div className="border-t border-border pt-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Add New FAQ</p>
              <input
                type="text"
                value={newQuestion}
                onChange={e => setNewQuestion(e.target.value)}
                placeholder="Question"
                className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <textarea
                value={newAnswer}
                onChange={e => setNewAnswer(e.target.value)}
                placeholder="Answer"
                rows={3}
                className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
              />
              <button
                onClick={handleAddFaq}
                disabled={!newQuestion.trim() || !newAnswer.trim()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-40"
              >
                <Plus size={14} /> Add FAQ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Section */}
      {section === 'team' && (
        <TeamEditor
          members={teamMembers}
          onAdd={onAddTeamMember}
          onUpdate={onUpdateTeamMember}
          onRemove={onRemoveTeamMember}
        />
      )}
    </div>
  )
}

function TeamEditor({ members, onAdd, onUpdate, onRemove }: {
  members: TeamMember[]
  onAdd: (name: string, bio: string, imageUrl: string) => void
  onUpdate: (id: string, updates: { name?: string; bio?: string; imageUrl?: string }) => void
  onRemove: (id: string) => void
}) {
  const [newName, setNewName] = useState('')
  const [newBio, setNewBio] = useState('')
  const [newImage, setNewImage] = useState('')

  const handleAdd = async () => {
    if (!newName.trim()) return
    await onAdd(newName.trim(), newBio.trim(), newImage)
    setNewName('')
    setNewBio('')
    setNewImage('')
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Users size={16} className="text-primary" />
          Team Members ({members.length})
        </h3>
        <p className="text-xs text-muted-foreground">Manage the cooks and team members shown on the About page.</p>

        {members.length > 0 && (
          <div className="space-y-2">
            {members.map(member => (
              <TeamMemberRow key={member.id} member={member} onUpdate={onUpdate} onRemove={onRemove} />
            ))}
          </div>
        )}

        <div className="border-t border-border pt-3 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Add Team Member</p>
          <ImageUploader currentUrl={newImage} onUploaded={setNewImage} label="Photo" />
          <input
            type="text"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Name"
            className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
          <textarea
            value={newBio}
            onChange={e => setNewBio(e.target.value)}
            placeholder="Short bio (optional)"
            rows={2}
            className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
          />
          <button
            onClick={handleAdd}
            disabled={!newName.trim()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-40"
          >
            <Plus size={14} /> Add Member
          </button>
        </div>
      </div>
    </div>
  )
}

function TeamMemberRow({ member, onUpdate, onRemove }: {
  member: TeamMember
  onUpdate: (id: string, updates: { name?: string; bio?: string; imageUrl?: string }) => void
  onRemove: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(member.name)
  const [bio, setBio] = useState(member.bio)
  const [imageUrl, setImageUrl] = useState(member.imageUrl)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!name.trim()) return
    setSaving(true)
    await onUpdate(member.id, { name: name.trim(), bio: bio.trim(), imageUrl })
    setSaving(false)
    setEditing(false)
  }

  const handleCancel = () => {
    setName(member.name)
    setBio(member.bio)
    setImageUrl(member.imageUrl)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="bg-card border border-primary/30 rounded-xl p-3 space-y-2 animate-fade-in">
        <ImageUploader currentUrl={imageUrl} onUploaded={setImageUrl} label="Photo" />
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Name"
          className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="Short bio (optional)"
          rows={2}
          className="w-full rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
        />
        <div className="flex gap-2 justify-end">
          <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted transition-all">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving || !name.trim()}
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
    <div className="flex items-center gap-3 bg-card border border-border rounded-xl px-3 py-2.5 group hover:border-primary/30 transition-all">
      <div className="w-10 h-10 rounded-full overflow-hidden bg-muted shrink-0">
        {member.imageUrl ? (
          <img src={member.imageUrl} alt={member.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">
            {member.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{member.name}</p>
        {member.bio && <p className="text-xs text-muted-foreground truncate">{member.bio}</p>}
      </div>
      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all">Edit</button>
        <button onClick={() => onRemove(member.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-all"><Trash2 size={13} /></button>
      </div>
    </div>
  )
}
