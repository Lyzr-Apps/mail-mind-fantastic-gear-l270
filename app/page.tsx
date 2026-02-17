'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Mail, Send, Search, Loader2, CheckCircle, AlertCircle,
  ChevronRight, Clock, Zap, Eye,
  RefreshCw, Star, Filter, Inbox, AlertTriangle, Info,
  Bot, Check, Circle, MailOpen, FileText
} from 'lucide-react'

// ─── Constants ───────────────────────────────────────────────────────────────
const MANAGER_AGENT_ID = '699448f7996c2bb5082c5f28'
const SEND_AGENT_ID = '699448f88f71641e5fd8e61f'

const THEME_VARS: React.CSSProperties = {
  '--background': '20 30% 4%',
  '--foreground': '35 20% 90%',
  '--card': '20 25% 7%',
  '--card-foreground': '35 20% 90%',
  '--popover': '20 25% 7%',
  '--popover-foreground': '35 20% 90%',
  '--primary': '35 20% 90%',
  '--primary-foreground': '20 30% 8%',
  '--secondary': '20 20% 12%',
  '--secondary-foreground': '35 20% 90%',
  '--accent': '36 60% 31%',
  '--accent-foreground': '35 20% 95%',
  '--destructive': '0 63% 31%',
  '--destructive-foreground': '35 20% 95%',
  '--muted': '20 18% 15%',
  '--muted-foreground': '35 15% 55%',
  '--border': '20 18% 16%',
  '--input': '20 20% 20%',
  '--ring': '36 60% 31%',
  '--radius': '0.5rem',
  '--sidebar-background': '20 28% 6%',
  '--sidebar-foreground': '35 20% 90%',
  '--sidebar-border': '20 18% 12%',
  '--sidebar-primary': '36 60% 31%',
  '--sidebar-primary-foreground': '35 20% 95%',
  '--sidebar-accent': '20 20% 12%',
  '--sidebar-accent-foreground': '35 20% 90%',
} as React.CSSProperties

// ─── Types ───────────────────────────────────────────────────────────────────
interface EmailData {
  thread_id: string
  message_id: string
  sender: string
  sender_email: string
  subject: string
  date: string
  body_preview: string
  summary: string
  sentiment: string
  urgency: string
  category: string
  action_items: string[]
  draft_response: string
}

interface ManagerResponse {
  emails: EmailData[]
  total_emails: number
  analysis_summary: string
}

interface SendResponse {
  status: string
  thread_id: string
  message: string
  sent_at: string
}

// ─── Sample Data ─────────────────────────────────────────────────────────────
const SAMPLE_EMAILS: EmailData[] = [
  {
    thread_id: 'thread_001',
    message_id: 'msg_001',
    sender: 'Sarah Chen',
    sender_email: 'sarah.chen@acmecorp.com',
    subject: 'Q4 Revenue Report - Action Required',
    date: '2025-01-15T09:30:00Z',
    body_preview: 'Hi team, please review the attached Q4 revenue report and provide your feedback by EOD Friday...',
    summary: 'Sarah is requesting review and feedback on the Q4 revenue report. The report shows 12% YoY growth with strong performance in the enterprise segment. Feedback is needed by end of day Friday.',
    sentiment: 'positive',
    urgency: 'high',
    category: 'action_required',
    action_items: ['Review Q4 revenue report', 'Provide feedback by EOD Friday', 'Check enterprise segment numbers'],
    draft_response: 'Hi Sarah,\n\nThank you for sharing the Q4 revenue report. I\'ve reviewed the numbers and the 12% YoY growth is impressive, particularly in the enterprise segment.\n\nI\'ll have my detailed feedback to you by Friday.\n\nBest regards'
  },
  {
    thread_id: 'thread_002',
    message_id: 'msg_002',
    sender: 'DevOps Alert',
    sender_email: 'alerts@monitoring.internal',
    subject: 'CRITICAL: Production API latency spike detected',
    date: '2025-01-15T11:45:00Z',
    body_preview: 'Alert: API response times have exceeded 2000ms threshold for the past 15 minutes...',
    summary: 'Production monitoring has detected API latency exceeding the 2000ms threshold for 15 minutes. The issue appears to be related to database connection pooling. The on-call engineer has been notified.',
    sentiment: 'negative',
    urgency: 'high',
    category: 'urgent',
    action_items: ['Check database connection pool status', 'Review recent deployments', 'Coordinate with on-call engineer'],
    draft_response: 'Acknowledged. I\'m checking the database connection pool status now. Will coordinate with the on-call engineer and provide an update within 30 minutes.'
  },
  {
    thread_id: 'thread_003',
    message_id: 'msg_003',
    sender: 'Michael Torres',
    sender_email: 'mtorres@partnerco.io',
    subject: 'Partnership Proposal - Cloud Integration',
    date: '2025-01-14T16:20:00Z',
    body_preview: 'Following our conversation at the conference last week, I wanted to formally propose a partnership...',
    summary: 'Michael from PartnerCo is following up on a conference conversation with a formal partnership proposal for cloud integration services. They offer competitive pricing and have experience with similar integrations.',
    sentiment: 'positive',
    urgency: 'medium',
    category: 'action_required',
    action_items: ['Review partnership proposal details', 'Schedule follow-up meeting', 'Loop in VP of Partnerships'],
    draft_response: 'Hi Michael,\n\nGreat to hear from you! I enjoyed our conversation at the conference. The partnership proposal looks promising.\n\nLet me review the details and loop in our VP of Partnerships. Could we schedule a follow-up call next week?\n\nBest,'
  },
  {
    thread_id: 'thread_004',
    message_id: 'msg_004',
    sender: 'HR Newsletter',
    sender_email: 'hr@company.com',
    subject: 'January Company Newsletter - New Benefits & Events',
    date: '2025-01-14T08:00:00Z',
    body_preview: 'Happy New Year! Check out what\'s new this month: updated health benefits, team building events...',
    summary: 'Monthly HR newsletter covering new health benefits starting February, upcoming team building events, and a reminder about the annual performance review timeline.',
    sentiment: 'neutral',
    urgency: 'low',
    category: 'newsletter',
    action_items: ['Review updated health benefits', 'RSVP for team building event'],
    draft_response: ''
  },
  {
    thread_id: 'thread_005',
    message_id: 'msg_005',
    sender: 'Alex Kim',
    sender_email: 'alex.kim@team.internal',
    subject: 'FYI: Updated design mockups for v2.0',
    date: '2025-01-13T14:15:00Z',
    body_preview: 'Hey, just pushed the updated design mockups for the v2.0 release to Figma. No action needed...',
    summary: 'Alex has updated the design mockups for the v2.0 release in Figma. This is for information only and no immediate action is needed, though feedback is welcome.',
    sentiment: 'neutral',
    urgency: 'low',
    category: 'fyi',
    action_items: ['Review v2.0 mockups in Figma when convenient'],
    draft_response: ''
  }
]

const SAMPLE_SUMMARY = 'Analyzed 5 recent emails. 2 require urgent attention (Q4 Revenue Report review and Production API alert). 1 partnership proposal needs follow-up. 2 informational items can be reviewed at your convenience.'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const LOADING_MESSAGES = [
  'Fetching emails...',
  'Analyzing content...',
  'Evaluating urgency...',
  'Drafting responses...',
  'Finalizing analysis...'
]

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getSentimentColor(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s === 'positive') return 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
  if (s === 'negative') return 'bg-red-900/40 text-red-300 border-red-700/50'
  return 'bg-amber-900/40 text-amber-300 border-amber-700/50'
}

function getUrgencyColor(urgency: string): string {
  const u = (urgency ?? '').toLowerCase()
  if (u === 'high') return 'bg-red-900/50 text-red-300 border-red-700/50'
  if (u === 'medium') return 'bg-amber-900/50 text-amber-300 border-amber-700/50'
  return 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
}

function getCategoryLabel(category: string): string {
  const c = (category ?? '').toLowerCase()
  if (c === 'urgent') return 'Urgent'
  if (c === 'action_required') return 'Action Required'
  if (c === 'fyi') return 'FYI'
  if (c === 'newsletter') return 'Newsletter'
  if (c === 'personal') return 'Personal'
  if (c === 'work') return 'Work'
  return category ?? 'Other'
}

function getCategoryColor(category: string): string {
  const c = (category ?? '').toLowerCase()
  if (c === 'urgent') return 'bg-red-900/50 text-red-300 border-red-700/50'
  if (c === 'action_required') return 'bg-orange-900/40 text-orange-300 border-orange-700/50'
  if (c === 'fyi') return 'bg-sky-900/40 text-sky-300 border-sky-700/50'
  if (c === 'newsletter') return 'bg-violet-900/40 text-violet-300 border-violet-700/50'
  if (c === 'personal') return 'bg-pink-900/40 text-pink-300 border-pink-700/50'
  return 'bg-slate-800/50 text-slate-300 border-slate-600/50'
}

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

function getInitials(name: string): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name[0]?.toUpperCase() ?? '?'
}

function getAvatarBg(name: string): string {
  const colors = [
    'bg-amber-800/60', 'bg-emerald-800/60', 'bg-sky-800/60',
    'bg-violet-800/60', 'bg-rose-800/60', 'bg-teal-800/60'
  ]
  let hash = 0
  for (let i = 0; i < (name ?? '').length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// ─── Agent Info Component ────────────────────────────────────────────────────
function AgentInfoSection({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Email Workflow Coordinator', purpose: 'Orchestrates inbox analysis pipeline', type: 'Manager' },
    { id: SEND_AGENT_ID, name: 'Email Send Agent', purpose: 'Sends approved reply drafts via Gmail', type: 'Independent' }
  ]
  return (
    <Card className="border-border bg-card shadow-md">
      <CardHeader className="pb-2 pt-3 px-4">
        <CardTitle className="text-xs font-semibold tracking-wider uppercase text-muted-foreground flex items-center gap-2">
          <Bot className="h-3.5 w-3.5" /> AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2 text-xs">
            <div className={`h-2 w-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
            <div className="min-w-0 flex-1">
              <span className="font-medium text-foreground">{agent.name}</span>
              <span className="text-muted-foreground ml-1.5">- {agent.purpose}</span>
            </div>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border text-muted-foreground flex-shrink-0">{agent.type}</Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ─── Skeleton Loader ─────────────────────────────────────────────────────────
function EmailSkeleton() {
  return (
    <Card className="border-border bg-card animate-pulse">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3 bg-muted" />
            <Skeleton className="h-3 w-2/3 bg-muted" />
          </div>
          <Skeleton className="h-5 w-16 rounded bg-muted" />
        </div>
        <Skeleton className="h-4 w-full bg-muted" />
        <Skeleton className="h-3 w-4/5 bg-muted" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full bg-muted" />
          <Skeleton className="h-5 w-14 rounded-full bg-muted" />
          <Skeleton className="h-5 w-20 rounded-full bg-muted" />
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Email Card Component ────────────────────────────────────────────────────
function EmailCard({
  email,
  isSelected,
  onSelect,
  onClick,
  sentMap
}: {
  email: EmailData
  isSelected: boolean
  onSelect: (checked: boolean) => void
  onClick: () => void
  sentMap: Record<string, string>
}) {
  const isSent = !!sentMap[email?.thread_id ?? '']
  const actionCount = Array.isArray(email?.action_items) ? email.action_items.length : 0

  return (
    <Card className={`border-border bg-card hover:bg-secondary/50 transition-all duration-200 cursor-pointer group shadow-sm hover:shadow-md ${isSent ? 'opacity-70' : ''}`} onClick={onClick}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex items-center gap-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
            <Checkbox checked={isSelected} onCheckedChange={onSelect} className="border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent" />
          </div>
          <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${getAvatarBg(email?.sender ?? '')}`}>
            <span className="text-foreground/90">{getInitials(email?.sender ?? '')}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-foreground truncate">{email?.sender ?? 'Unknown'}</span>
              <span className="text-xs text-muted-foreground truncate">&lt;{email?.sender_email ?? ''}&gt;</span>
              {isSent && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-700/50 text-emerald-400 bg-emerald-900/30">
                  <Check className="h-2.5 w-2.5 mr-0.5" /> Sent
                </Badge>
              )}
            </div>
            <h3 className="font-medium text-sm text-foreground mt-0.5 line-clamp-1">{email?.subject ?? 'No Subject'}</h3>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{email?.summary ?? email?.body_preview ?? ''}</p>
            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              <Badge variant="outline" className={`text-[10px] px-2 py-0.5 border ${getSentimentColor(email?.sentiment ?? '')}`}>
                {(email?.sentiment ?? 'neutral').charAt(0).toUpperCase() + (email?.sentiment ?? 'neutral').slice(1)}
              </Badge>
              <Badge variant="outline" className={`text-[10px] px-2 py-0.5 border ${getUrgencyColor(email?.urgency ?? '')}`}>
                {(email?.urgency ?? 'low').charAt(0).toUpperCase() + (email?.urgency ?? 'low').slice(1)}
              </Badge>
              <Badge variant="outline" className={`text-[10px] px-2 py-0.5 border ${getCategoryColor(email?.category ?? '')}`}>
                {getCategoryLabel(email?.category ?? '')}
              </Badge>
              {actionCount > 0 && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <FileText className="h-3 w-3" /> {actionCount} action{actionCount !== 1 ? 's' : ''}
                </span>
              )}
              <span className="text-[10px] text-muted-foreground flex items-center gap-1 ml-auto">
                <Clock className="h-3 w-3" /> {formatDate(email?.date ?? '')}
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-3" />
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Email Detail Panel ──────────────────────────────────────────────────────
function EmailDetailPanel({
  email,
  onClose,
  onSend,
  sendingId,
  sentMap,
  sendError
}: {
  email: EmailData | null
  onClose: () => void
  onSend: (email: EmailData, draft: string) => void
  sendingId: string | null
  sentMap: Record<string, string>
  sendError: string | null
}) {
  const [editedDraft, setEditedDraft] = useState('')

  useEffect(() => {
    if (email?.draft_response) {
      setEditedDraft(email.draft_response)
    } else {
      setEditedDraft('')
    }
  }, [email?.draft_response, email?.thread_id])

  if (!email) return null

  const isSent = !!sentMap[email?.thread_id ?? '']
  const isSending = sendingId === email?.thread_id
  const actionItems = Array.isArray(email?.action_items) ? email.action_items : []
  const wordCount = editedDraft.trim().split(/\s+/).filter(Boolean).length

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-5 border-b border-border">
        <div className="flex items-start gap-3">
          <div className={`h-12 w-12 rounded-full flex items-center justify-center text-base font-semibold flex-shrink-0 ${getAvatarBg(email?.sender ?? '')}`}>
            <span className="text-foreground/90">{getInitials(email?.sender ?? '')}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-base text-foreground">{email?.subject ?? 'No Subject'}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{email?.sender ?? 'Unknown'} &lt;{email?.sender_email ?? ''}&gt;</p>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDate(email?.date ?? '')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <Badge variant="outline" className={`text-xs px-2.5 py-0.5 border ${getSentimentColor(email?.sentiment ?? '')}`}>
            {(email?.sentiment ?? 'neutral').charAt(0).toUpperCase() + (email?.sentiment ?? 'neutral').slice(1)} Sentiment
          </Badge>
          <Badge variant="outline" className={`text-xs px-2.5 py-0.5 border ${getUrgencyColor(email?.urgency ?? '')}`}>
            {(email?.urgency ?? 'low').charAt(0).toUpperCase() + (email?.urgency ?? 'low').slice(1)} Urgency
          </Badge>
          <Badge variant="outline" className={`text-xs px-2.5 py-0.5 border ${getCategoryColor(email?.category ?? '')}`}>
            {getCategoryLabel(email?.category ?? '')}
          </Badge>
        </div>
      </div>

      {/* Scrollable Content */}
      <ScrollArea className="flex-1">
        <div className="p-5 space-y-5">
          {/* Summary */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
              <Eye className="h-4 w-4 text-accent" /> Summary
            </h3>
            <div className="bg-secondary/50 rounded-lg p-3.5 border border-border">
              {renderMarkdown(email?.summary ?? '')}
            </div>
          </div>

          {/* Action Items */}
          {actionItems.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-accent" /> Action Items
              </h3>
              <div className="space-y-1.5">
                {actionItems.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 bg-secondary/30 rounded-lg px-3.5 py-2.5 border border-border">
                    <Circle className="h-3.5 w-3.5 text-accent mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-foreground">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Body Preview */}
          {email?.body_preview && (
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <Mail className="h-4 w-4 text-accent" /> Original Email Preview
              </h3>
              <div className="bg-secondary/30 rounded-lg p-3.5 border border-border">
                <p className="text-sm text-muted-foreground leading-relaxed">{email.body_preview}</p>
              </div>
            </div>
          )}

          {/* Thread ID & Message ID */}
          <div className="flex gap-3 flex-wrap">
            {email?.thread_id && (
              <div className="text-[10px] text-muted-foreground/60 font-mono">Thread: {email.thread_id}</div>
            )}
            {email?.message_id && (
              <div className="text-[10px] text-muted-foreground/60 font-mono">Message: {email.message_id}</div>
            )}
          </div>

          {/* Draft Response Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Send className="h-4 w-4 text-accent" /> Draft Response
              </h3>
              {editedDraft.trim() && (
                <span className="text-[10px] text-muted-foreground">{wordCount} words</span>
              )}
            </div>
            {isSent ? (
              <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-4 flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-emerald-300">Response Sent Successfully</p>
                  <p className="text-xs text-emerald-400/70 mt-0.5">{sentMap[email?.thread_id ?? '']}</p>
                </div>
              </div>
            ) : (
              <>
                <Textarea
                  value={editedDraft}
                  onChange={(e) => setEditedDraft(e.target.value)}
                  placeholder="No draft response generated. You can write your own reply here..."
                  rows={8}
                  className="bg-secondary/30 border-border text-foreground text-sm resize-none focus:ring-accent placeholder:text-muted-foreground/50"
                />
                {sendError && sendingId === email?.thread_id && (
                  <div className="mt-2 bg-red-900/20 border border-red-700/40 rounded-lg p-3 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
                    <p className="text-xs text-red-300">{sendError}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </ScrollArea>

      {/* Action Bar */}
      {!isSent && (
        <div className="p-4 border-t border-border flex items-center gap-3">
          <Button
            onClick={() => onSend(email, editedDraft)}
            disabled={isSending || !editedDraft.trim()}
            className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          >
            {isSending ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...</>
            ) : (
              <><Send className="mr-2 h-4 w-4" /> Approve &amp; Send</>
            )}
          </Button>
          <Button variant="outline" onClick={onClose} className="border-border text-muted-foreground hover:bg-secondary">
            Skip
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function Page() {
  const [emails, setEmails] = useState<EmailData[]>([])
  const [analysisSummary, setAnalysisSummary] = useState('')
  const [totalEmails, setTotalEmails] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [selectedEmail, setSelectedEmail] = useState<EmailData | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [sentMap, setSentMap] = useState<Record<string, string>>({})
  const [sendError, setSendError] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [urgencyFilter, setUrgencyFilter] = useState<Set<string>>(new Set())
  const [sentimentFilter, setSentimentFilter] = useState<Set<string>>(new Set())
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [showActivityPanel, setShowActivityPanel] = useState(false)

  const agentActivity = useLyzrAgentEvents(sessionId)

  // Loading message cycling
  useEffect(() => {
    if (!loading) return
    const interval = setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [loading])

  // Sample data toggle
  useEffect(() => {
    if (showSampleData) {
      setEmails(SAMPLE_EMAILS)
      setAnalysisSummary(SAMPLE_SUMMARY)
      setTotalEmails(SAMPLE_EMAILS.length)
    } else {
      setEmails([])
      setAnalysisSummary('')
      setTotalEmails(0)
      setSelectedEmail(null)
      setSheetOpen(false)
      setSentMap({})
      setSelectedIds(new Set())
    }
  }, [showSampleData])

  // ─── Analyze Inbox ───────────────────────────────────────────────
  const handleAnalyzeInbox = useCallback(async () => {
    setLoading(true)
    setError(null)
    setEmails([])
    setAnalysisSummary('')
    setTotalEmails(0)
    setSelectedEmail(null)
    setSheetOpen(false)
    setSentMap({})
    setSelectedIds(new Set())
    setLoadingMsgIdx(0)
    setActiveAgentId(MANAGER_AGENT_ID)
    setShowSampleData(false)
    agentActivity.setProcessing(true)

    try {
      const result = await callAIAgent(
        'Analyze my inbox and provide summaries, analysis, and draft responses for all recent emails',
        MANAGER_AGENT_ID
      )

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const rawResult = result?.response?.result
        let parsed: ManagerResponse | null = null

        if (rawResult?.emails && Array.isArray(rawResult.emails)) {
          parsed = rawResult as unknown as ManagerResponse
        } else if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult) as ManagerResponse | null
        } else if (rawResult) {
          parsed = parseLLMJson(rawResult) as ManagerResponse | null
        }

        if (!parsed && result?.raw_response) {
          parsed = parseLLMJson(result.raw_response) as ManagerResponse | null
        }

        if (!parsed && result?.response?.message) {
          parsed = parseLLMJson(result.response.message) as ManagerResponse | null
        }

        if (parsed && Array.isArray(parsed?.emails)) {
          setEmails(parsed.emails)
          setAnalysisSummary(parsed?.analysis_summary ?? '')
          setTotalEmails(parsed?.total_emails ?? parsed.emails.length)
        } else if (parsed && typeof parsed === 'object') {
          const anyParsed = parsed as Record<string, unknown>
          if (anyParsed?.result && typeof anyParsed.result === 'object') {
            const innerResult = anyParsed.result as Record<string, unknown>
            if (Array.isArray(innerResult?.emails)) {
              setEmails(innerResult.emails as EmailData[])
              setAnalysisSummary((innerResult?.analysis_summary as string) ?? '')
              setTotalEmails((innerResult?.total_emails as number) ?? (innerResult.emails as EmailData[]).length)
            } else {
              setError('Could not parse email data from agent response. Please try again.')
            }
          } else {
            setError('Could not parse email data from agent response. Please try again.')
          }
        } else {
          setError('No email data returned from the agent. Please try again.')
        }
      } else {
        setError(result?.response?.message ?? result?.error ?? 'Failed to analyze inbox. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
      agentActivity.setProcessing(false)
    }
  }, [agentActivity])

  // ─── Send Reply ──────────────────────────────────────────────────
  const handleSendReply = useCallback(async (email: EmailData, draft: string) => {
    if (!draft.trim()) return
    setSendingId(email?.thread_id ?? null)
    setSendError(null)
    setActiveAgentId(SEND_AGENT_ID)
    agentActivity.setProcessing(true)

    try {
      const result = await callAIAgent(
        `Reply to thread ${email?.thread_id ?? ''} with the following message: ${draft}`,
        SEND_AGENT_ID
      )

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        let sendData: SendResponse | null = null
        const rawResult = result?.response?.result

        if (rawResult?.status) {
          sendData = rawResult as unknown as SendResponse
        } else if (typeof rawResult === 'string') {
          sendData = parseLLMJson(rawResult) as SendResponse | null
        } else if (rawResult) {
          sendData = parseLLMJson(rawResult) as SendResponse | null
        }

        if (!sendData && result?.raw_response) {
          sendData = parseLLMJson(result.raw_response) as SendResponse | null
        }

        const sentAt = sendData?.sent_at ?? new Date().toISOString()
        const sentMessage = sendData?.message ?? 'Reply sent successfully'

        setSentMap((prev) => ({
          ...prev,
          [email?.thread_id ?? '']: `${sentMessage} - ${formatDate(sentAt)}`
        }))
      } else {
        setSendError(result?.response?.message ?? result?.error ?? 'Failed to send reply.')
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setSendingId(null)
      setActiveAgentId(null)
      agentActivity.setProcessing(false)
    }
  }, [agentActivity])

  // ─── Filter Logic ────────────────────────────────────────────────
  const filteredEmails = emails.filter((email) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        (email?.sender ?? '').toLowerCase().includes(q) ||
        (email?.sender_email ?? '').toLowerCase().includes(q) ||
        (email?.subject ?? '').toLowerCase().includes(q) ||
        (email?.summary ?? '').toLowerCase().includes(q) ||
        (email?.body_preview ?? '').toLowerCase().includes(q)
      if (!matchesSearch) return false
    }
    if (categoryFilter !== 'all') {
      if ((email?.category ?? '').toLowerCase() !== categoryFilter) return false
    }
    if (urgencyFilter.size > 0) {
      if (!urgencyFilter.has((email?.urgency ?? '').toLowerCase())) return false
    }
    if (sentimentFilter.size > 0) {
      if (!sentimentFilter.has((email?.sentiment ?? '').toLowerCase())) return false
    }
    return true
  })

  const toggleSelection = (threadId: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(threadId)
      else next.delete(threadId)
      return next
    })
  }

  const toggleUrgency = (level: string) => {
    setUrgencyFilter((prev) => {
      const next = new Set(prev)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  const toggleSentiment = (s: string) => {
    setSentimentFilter((prev) => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })
  }

  const selectAll = () => {
    if (selectedIds.size === filteredEmails.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredEmails.map((e) => e?.thread_id ?? '')))
    }
  }

  const hasEmails = emails.length > 0

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-serif">
      {/* ─── Header ────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <Mail className="h-4 w-4 text-accent" />
            </div>
            <h1 className="text-lg font-semibold tracking-wide text-foreground">Gmail AI Assistant</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} className="data-[state=checked]:bg-accent" />
            </div>
            <Separator orientation="vertical" className="h-5 bg-border" />
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-emerald-700/50 text-emerald-400 bg-emerald-900/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 mr-1.5 inline-block" />
              Connected
            </Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary" onClick={() => setShowActivityPanel(!showActivityPanel)}>
              <Bot className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* ─── Main Layout ───────────────────────────────────────────────── */}
      <div className="max-w-[1400px] mx-auto flex">
        {/* ─── Sidebar ─────────────────────────────────────────────── */}
        <aside className="w-64 flex-shrink-0 border-r border-border min-h-[calc(100vh-3.5rem)] p-4 space-y-5 hidden lg:block bg-card/30">
          <Button onClick={handleAnalyzeInbox} disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-md">
            {loading ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
            ) : (
              <><RefreshCw className="mr-2 h-4 w-4" /> Analyze Inbox</>
            )}
          </Button>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search emails..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 bg-secondary/50 border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:ring-accent h-9" />
          </div>

          <div>
            <h4 className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mb-2">Category</h4>
            <div className="space-y-0.5">
              {[
                { value: 'all', label: 'All Emails', icon: Inbox },
                { value: 'urgent', label: 'Urgent', icon: AlertTriangle },
                { value: 'action_required', label: 'Action Required', icon: Zap },
                { value: 'fyi', label: 'FYI', icon: Info },
                { value: 'newsletter', label: 'Newsletter', icon: FileText },
                { value: 'personal', label: 'Personal', icon: Star },
              ].map((cat) => {
                const count = cat.value === 'all'
                  ? emails.length
                  : emails.filter((e) => (e?.category ?? '').toLowerCase() === cat.value).length
                return (
                  <button key={cat.value} onClick={() => setCategoryFilter(cat.value)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors ${categoryFilter === cat.value ? 'bg-accent/20 text-accent' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
                    <cat.icon className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="flex-1 text-left">{cat.label}</span>
                    {count > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${categoryFilter === cat.value ? 'bg-accent/30 text-accent' : 'bg-muted text-muted-foreground'}`}>{count}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <Separator className="bg-border" />

          <div>
            <h4 className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mb-2">Urgency</h4>
            <div className="space-y-1">
              {['high', 'medium', 'low'].map((level) => (
                <button key={level} onClick={() => toggleUrgency(level)} className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${urgencyFilter.has(level) ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/30'}`}>
                  <div className={`h-2 w-2 rounded-full ${level === 'high' ? 'bg-red-400' : level === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mb-2">Sentiment</h4>
            <div className="space-y-1">
              {['positive', 'neutral', 'negative'].map((s) => (
                <button key={s} onClick={() => toggleSentiment(s)} className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${sentimentFilter.has(s) ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/30'}`}>
                  <div className={`h-2 w-2 rounded-full ${s === 'positive' ? 'bg-emerald-400' : s === 'negative' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <Separator className="bg-border" />

          <AgentInfoSection activeAgentId={activeAgentId} />
        </aside>

        {/* ─── Main Content ────────────────────────────────────────── */}
        <main className="flex-1 min-h-[calc(100vh-3.5rem)] flex flex-col">
          {/* Mobile Header */}
          <div className="lg:hidden p-3 border-b border-border flex items-center gap-2">
            <Button onClick={handleAnalyzeInbox} disabled={loading} className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold h-9 text-sm" size="sm">
              {loading ? (
                <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> Analyzing...</>
              ) : (
                <><RefreshCw className="mr-2 h-3.5 w-3.5" /> Analyze Inbox</>
              )}
            </Button>
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-8 bg-secondary/50 border-border text-xs h-9 text-foreground" />
            </div>
          </div>

          {/* Analysis Summary */}
          {hasEmails && analysisSummary && (
            <div className="px-4 sm:px-6 py-3 border-b border-border bg-accent/5">
              <div className="flex items-start gap-2.5">
                <Zap className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-semibold text-foreground">{totalEmails} emails analyzed</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{analysisSummary}</p>
                </div>
              </div>
            </div>
          )}

          {/* Batch Selection Bar */}
          {selectedIds.size > 0 && (
            <div className="px-4 sm:px-6 py-2 border-b border-border bg-accent/10 flex items-center gap-3">
              <span className="text-xs font-medium text-accent">{selectedIds.size} selected</span>
              <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground hover:text-foreground" onClick={() => setSelectedIds(new Set())}>Clear</Button>
              <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground hover:text-foreground" onClick={selectAll}>
                {selectedIds.size === filteredEmails.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
          )}

          {/* Email List / States */}
          <ScrollArea className="flex-1">
            <div className="p-4 sm:px-6 space-y-3">
              {/* Loading */}
              {loading && (
                <>
                  <div className="flex items-center justify-center py-6">
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative">
                        <Loader2 className="h-8 w-8 animate-spin text-accent" />
                        <div className="absolute inset-0 h-8 w-8 animate-ping opacity-20 rounded-full bg-accent" />
                      </div>
                      <p className="text-sm text-muted-foreground animate-pulse">{LOADING_MESSAGES[loadingMsgIdx]}</p>
                    </div>
                  </div>
                  <EmailSkeleton />
                  <EmailSkeleton />
                  <EmailSkeleton />
                </>
              )}

              {/* Error */}
              {!loading && error && (
                <Card className="border-red-900/40 bg-red-950/20 shadow-md">
                  <CardContent className="p-5 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-300">Analysis Failed</p>
                      <p className="text-xs text-red-400/80 mt-1">{error}</p>
                      <Button variant="outline" size="sm" className="mt-3 text-xs border-red-800/50 text-red-300 hover:bg-red-900/30" onClick={handleAnalyzeInbox}>
                        <RefreshCw className="mr-1.5 h-3 w-3" /> Try Again
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Empty */}
              {!loading && !error && !hasEmails && (
                <div className="flex flex-col items-center justify-center py-20 px-4">
                  <div className="h-20 w-20 rounded-2xl bg-secondary/50 flex items-center justify-center mb-5 border border-border">
                    <MailOpen className="h-9 w-9 text-muted-foreground/50" />
                  </div>
                  <h2 className="text-lg font-semibold text-foreground mb-2">Ready to Analyze Your Inbox</h2>
                  <p className="text-sm text-muted-foreground text-center max-w-md mb-6 leading-relaxed">
                    Click &quot;Analyze Inbox&quot; to fetch your recent emails. The AI will summarize each email, classify its urgency and sentiment, and draft responses for you to review.
                  </p>
                  <Button onClick={handleAnalyzeInbox} className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-lg">
                    <RefreshCw className="mr-2 h-4 w-4" /> Analyze Inbox
                  </Button>
                  <p className="text-[10px] text-muted-foreground/60 mt-4">Or toggle &quot;Sample Data&quot; to preview the interface</p>
                </div>
              )}

              {/* No Filter Results */}
              {!loading && hasEmails && filteredEmails.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <Filter className="h-10 w-10 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No emails match your filters</p>
                  <Button variant="ghost" size="sm" className="mt-2 text-xs text-accent hover:text-accent/80" onClick={() => { setSearchQuery(''); setCategoryFilter('all'); setUrgencyFilter(new Set()); setSentimentFilter(new Set()) }}>
                    Clear All Filters
                  </Button>
                </div>
              )}

              {/* Email Cards */}
              {!loading && filteredEmails.map((email) => (
                <EmailCard
                  key={email?.thread_id ?? email?.message_id ?? Math.random().toString()}
                  email={email}
                  isSelected={selectedIds.has(email?.thread_id ?? '')}
                  onSelect={(checked) => toggleSelection(email?.thread_id ?? '', !!checked)}
                  onClick={() => { setSelectedEmail(email); setSheetOpen(true); setSendError(null) }}
                  sentMap={sentMap}
                />
              ))}
            </div>
          </ScrollArea>
        </main>

        {/* ─── Agent Activity Side Panel ───────────────────────────── */}
        {showActivityPanel && (
          <aside className="w-80 flex-shrink-0 border-l border-border min-h-[calc(100vh-3.5rem)] hidden xl:block">
            <AgentActivityPanel
              isConnected={agentActivity.isConnected}
              events={agentActivity.events}
              thinkingEvents={agentActivity.thinkingEvents}
              lastThinkingMessage={agentActivity.lastThinkingMessage}
              activeAgentId={agentActivity.activeAgentId}
              activeAgentName={agentActivity.activeAgentName}
              isProcessing={agentActivity.isProcessing}
              className="h-full rounded-none border-0"
            />
          </aside>
        )}
      </div>

      {/* ─── Email Detail Sheet ──────────────────────────────────────── */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg bg-card border-border p-0 flex flex-col">
          <SheetHeader className="sr-only">
            <SheetTitle>{selectedEmail?.subject ?? 'Email Detail'}</SheetTitle>
            <SheetDescription>Review email analysis and draft response</SheetDescription>
          </SheetHeader>
          <EmailDetailPanel
            email={selectedEmail}
            onClose={() => setSheetOpen(false)}
            onSend={handleSendReply}
            sendingId={sendingId}
            sentMap={sentMap}
            sendError={sendError}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
