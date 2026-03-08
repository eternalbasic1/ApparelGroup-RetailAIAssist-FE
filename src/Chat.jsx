import { useState, useRef, useEffect } from 'react'
import { sendMessage, getSuggestions } from './api.js'

// --- Sub-components ---

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 animate-fade-up">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-dim flex items-center justify-center text-sm flex-shrink-0">
        🤖
      </div>
      <div className="bg-panel border border-border rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="ml-2 text-subtle text-xs font-mono">Analyzing data...</span>
        </div>
      </div>
    </div>
  )
}

function AlertBanner({ alerts }) {
  if (!alerts || alerts.length === 0) return null
  return (
    <div className="mb-4 animate-fade-up">
      {alerts.map((alert, i) => (
        <div
          key={i}
          className="flex items-center gap-2 bg-orange-950/40 border border-orange-800/50 rounded-xl px-4 py-3 text-orange-300 text-sm font-body"
        >
          <span className="text-base">⚠️</span>
          <span>{alert}</span>
        </div>
      ))}
    </div>
  )
}

function DataBadge({ intent }) {
  const labels = {
    total_sales: { icon: '💰', label: 'Sales Analysis', color: 'text-emerald-400 bg-emerald-950/50 border-emerald-800/40' },
    comparison: { icon: '📊', label: 'Comparison', color: 'text-blue-400 bg-blue-950/50 border-blue-800/40' },
    low_performing: { icon: '📉', label: 'Performance Alert', color: 'text-orange-400 bg-orange-950/50 border-orange-800/40' },
    inventory: { icon: '📦', label: 'Inventory Check', color: 'text-purple-400 bg-purple-950/50 border-purple-800/40' },
    top_store: { icon: '🏆', label: 'Top Performers', color: 'text-yellow-400 bg-yellow-950/50 border-yellow-800/40' },
    summary: { icon: '🗂️', label: 'Dashboard Summary', color: 'text-text-dim bg-surface border-border' },
  }
  const { icon, label, color } = labels[intent] || labels.summary
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-mono px-2 py-1 rounded-md border ${color}`}>
      {icon} {label}
    </span>
  )
}

function formatResponse(text) {
  // Convert **bold** markdown to styled spans and preserve line breaks
  return text
    .split('\n')
    .map((line, i) => {
      const formatted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      return `<p key="${i}">${formatted || '&nbsp;'}</p>`
    })
    .join('')
}

function Message({ msg }) {
  const isUser = msg.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 animate-fade-up">
        <div className="max-w-[72%]">
          <div className="bg-accent/15 border border-accent/25 text-text rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed">
            {msg.content}
          </div>
          <div className="text-right mt-1">
            <span className="text-subtle text-xs font-mono">{msg.time}</span>
          </div>
        </div>
        <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-sm flex-shrink-0 mt-0.5">
          👤
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 animate-fade-up">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-purple-600 flex items-center justify-center text-sm flex-shrink-0 mt-0.5 glow-orange">
        🤖
      </div>
      <div className="max-w-[82%] space-y-2">
        {msg.intent && <DataBadge intent={msg.intent} />}
        {msg.alerts && <AlertBanner alerts={msg.alerts} />}
        <div className="bg-panel border border-border rounded-2xl rounded-tl-sm px-5 py-4">
          {msg.error ? (
            <p className="text-red-400 text-sm">{msg.content}</p>
          ) : (
            <div
              className="ai-response text-text text-sm"
              dangerouslySetInnerHTML={{ __html: formatResponse(msg.content) }}
            />
          )}
        </div>
        <span className="text-subtle text-xs font-mono pl-1">{msg.time}</span>
      </div>
    </div>
  )
}

function SuggestionChip({ text, onClick }) {
  return (
    <button
      onClick={() => onClick(text)}
      className="text-xs text-text-dim border border-border rounded-full px-3 py-1.5 hover:border-accent/50 hover:text-accent hover:bg-accent/5 transition-all duration-200 whitespace-nowrap font-body"
    >
      {text}
    </button>
  )
}

// --- Main Chat Component ---

export default function Chat({ ollamaStatus }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: `Hello. I'm your **Retail AI Assistant** for Apparel Group.\n\nI have access to today's live sales and inventory data across all your stores in Dubai, Abu Dhabi, and Sharjah.\n\n**Ask me anything** — I'll analyze the data and give you executive-level insights instantly.`,
      time: now(),
      intent: null,
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  // Load suggestions on mount
  useEffect(() => {
    getSuggestions().then(res => setSuggestions(res.suggestions || [])).catch(() => {})
  }, [])

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  function now() {
    return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  async function handleSend(messageText) {
    const text = (messageText || input).trim()
    if (!text || loading) return

    setInput('')
    setLoading(true)

    // Add user message
    setMessages(prev => [...prev, {
      id: Date.now(),
      role: 'user',
      content: text,
      time: now(),
    }])

    try {
      const res = await sendMessage(text)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: res.answer,
        intent: res.intent,
        alerts: res.alerts,
        data: res.data,
        time: now(),
      }])
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: `Failed to reach the backend. Make sure it's running at http://localhost:8000\n\nError: ${err.message}`,
        error: true,
        time: now(),
      }])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
        {messages.map(msg => (
          <Message key={msg.id} msg={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Suggestion chips */}
      {messages.length <= 2 && !loading && (
        <div className="px-6 pb-3 flex flex-wrap gap-2">
          {suggestions.slice(0, 5).map((s, i) => (
            <SuggestionChip key={i} text={s} onClick={handleSend} />
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="px-6 pb-6">
        {/* Ollama status warning */}
        {ollamaStatus === false && (
          <div className="mb-3 flex items-center gap-2 bg-red-950/30 border border-red-800/40 rounded-xl px-4 py-2.5 text-red-400 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            Ollama not detected — start it with: <code className="ml-1 bg-red-950/50 px-1.5 py-0.5 rounded">ollama run llama3</code>
          </div>
        )}

        <div className="flex items-end gap-3 bg-panel border border-border rounded-2xl px-4 py-3 focus-within:border-accent/40 focus-within:glow-orange transition-all duration-200">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about sales, inventory, or store performance..."
            rows={1}
            style={{ resize: 'none', height: 'auto', minHeight: '24px', maxHeight: '120px' }}
            onInput={e => {
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
            className="flex-1 bg-transparent text-text text-sm placeholder:text-subtle outline-none font-body leading-6"
            disabled={loading}
            autoFocus
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className="flex-shrink-0 w-9 h-9 rounded-xl bg-accent hover:bg-orange-400 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 glow-orange"
            aria-label="Send message"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <p className="text-center text-subtle text-xs mt-2 font-mono">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
