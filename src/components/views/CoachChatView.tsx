import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSystem } from '../../context/SystemContext';
import { getRankFromLevel } from '../../utils/format';

type ChatPersona = 'tactical-coach' | 'quest-strategist' | 'endurance-advisor';
type ChatModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

interface ChatMessageItem {
  id: string;
  role: 'user' | 'model';
  content: string;
  persona: ChatPersona;
  modelUsed?: string;
  createdAt: string;
}

const LOCAL_CHAT_KEY = 'system9904_chat_history_v1';

const PERSONAS: { id: ChatPersona; label: string; description: string }[] = [
  {
    id: 'tactical-coach',
    label: 'Tactical Fitness Coach',
    description: 'Strength programming, form cues, and recovery planning.',
  },
  {
    id: 'quest-strategist',
    label: 'Quest & Focus Strategist',
    description: 'Daily quest prioritization, focus blocks, and habit discipline.',
  },
  {
    id: 'endurance-advisor',
    label: 'Endurance & Pace Advisor',
    description: 'Running pace zones (min/km), outdoor mileage, and stamina.',
  },
];

const QUICK_PROMPTS = [
  'Analyze my current stats and recommend what to focus on this week.',
  'Build a 25-minute recovery and mobility routine I can do tonight.',
  'How should I structure a 5K pace progression based on my endurance stat?',
];

export function CoachChatView() {
  const { user, getAuthHeaders } = useAuth();
  const { state, addToast } = useSystem();

  const [persona, setPersona] = useState<ChatPersona>('tactical-coach');
  const [model, setModel] = useState<ChatModel>('gemini-4-hydrogen');
  const [messages, setMessages] = useState<ChatMessageItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_CHAT_KEY);
      return raw ? (JSON.parse(raw) as ChatMessageItem[]) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Sync saved chat history when signed in
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/chat/history', { headers });
        if (!res.ok) return;
        const data = (await res.json()) as { messages?: ChatMessageItem[] };
        if (!cancelled && Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(data.messages);
        }
      } catch {
        // Keep local history if request fails
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, getAuthHeaders]);

  // Persist locally
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      // Ignore storage error
    }
  }, [messages]);

  // Auto-scroll to latest message
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const rankInfo = getRankFromLevel(state.level);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      persona,
      createdAt: new Date().toISOString(),
    };

    const historySnapshot = messages.slice(-20).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
          persona,
          model,
          playerContext: {
            name: state.profile.name,
            level: state.level,
            rank: rankInfo.rank,
            goal: state.profile.goal,
            equipment: state.profile.equipment,
            experience: state.profile.experience,
            attributes: state.attributes,
          },
        }),
      });

      const data = (await res.json()) as { reply?: string; model?: string; error?: string };

      if (!res.ok || !data.reply) {
        throw new Error(data.error || `Chat request failed (${res.status}).`);
      }

      const botMsg: ChatMessageItem = {
        id: `model-${Date.now()}`,
        role: 'model',
        content: data.reply,
        persona,
        modelUsed: data.model || model,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Gemini chat service.';
      setErrorMsg(msg);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleClearChat = async () => {
    setMessages([]);
    setErrorMsg(null);
    window.localStorage.removeItem(LOCAL_CHAT_KEY);
    if (user) {
      try {
        const headers = await getAuthHeaders();
        await fetch('/api/chat/history', { method: 'DELETE', headers });
      } catch {
        // Ignore network failure
      }
    }
    addToast('[SYSTEM] Conversation cleared', 'Ready for a fresh session.', 'system');
  };

  const activePersonaObj = PERSONAS.find((p) => p.id === persona) || PERSONAS[0];

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] max-w-4xl mx-auto rounded-xl border border-[#1a2742] bg-[#0b1220] overflow-hidden">
      {/* Header & Role/Model Controls */}
      <div className="border-b border-[#16223a] px-6 py-4 space-y-3 bg-[#080e1a]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">System Chat</h2>
            <p className="text-xs text-slate-400 mt-0.5">{activePersonaObj.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as ChatModel)}
              aria-label="Select response speed mode"
              className="rounded-lg border border-[#1e2d4a] bg-[#0b1220] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="gemini-4-hydrogen">Standard · Gemini 4 Hydrogen</option>
              <option value="gemini-3.1-flash-lite">Fast · Gemini 3.1 Flash Lite</option>
            </select>

            <button
              type="button"
              onClick={handleClearChat}
              disabled={messages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-rose-300 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Persona role selector */}
        <div className="flex flex-wrap gap-2">
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPersona(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                persona === p.id
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-300'
                  : 'border-[#1a2742] bg-[#0b1220] text-slate-400 hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-5">
            <div>
              <p className="font-mono text-xs text-sky-400">
                [SYSTEM] {activePersonaObj.label}
              </p>
              <h3 className="mt-1.5 text-lg font-semibold text-slate-100">
                Ask for tailored training, quest, or pacing guidance
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                Conversation history is preserved across turns and grounded in your current Level ({state.level}), Rank ({rankInfo.rank}), and attributes.
              </p>
            </div>

            <div className="w-full space-y-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="w-full text-left rounded-lg border border-[#1a2742] bg-[#070c17] px-4 py-3 text-xs text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1 px-1">
                  <span className={isUser ? 'text-slate-400' : 'text-sky-400 font-mono'}>
                    {isUser ? state.profile.name : '[SYSTEM]'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-sky-500/15 border border-sky-500/30 text-slate-100'
                      : 'bg-[#070c17] border border-[#1a2742] text-slate-200'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex flex-col items-start">
            <span className="text-[11px] font-mono text-sky-400 mb-1 px-1">[SYSTEM]</span>
            <div className="rounded-xl border border-sky-500/25 bg-[#070e1d] px-4 py-3 font-mono text-xs text-sky-300">
              [SYSTEM] Analyzing player status...
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#16223a] bg-[#080e1a] p-4 flex items-end gap-3"
      >
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask SYSTEM for workout adjustments, quest planning, or pacing advice..."
          className="min-w-0 flex-1 resize-none rounded-lg border border-[#1e2d4a] bg-[#0b1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none max-h-32"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
