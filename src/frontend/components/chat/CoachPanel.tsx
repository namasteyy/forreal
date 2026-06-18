import React, { useState } from 'react'

interface CoachPanelProps {
    isOpen: boolean
    onClose: () => void
    loading: boolean
    error: string | null
    insights: {
        interestScore: number
        vibe: string
        summary: string[]
        suggestions: string[]
    } | null
    onSuggestionClick: (text: string) => void
    onRefresh: (prompt?: string, style?: string) => void
    mode: 'work' | 'chill' | 'love' | null
    onModeChange: (mode: 'work' | 'chill' | 'love' | null) => void
}

export function CoachPanel({ 
    isOpen, 
    onClose, 
    loading, 
    error,
    insights, 
    onSuggestionClick,
    onRefresh,
    mode,
    onModeChange
}: CoachPanelProps) {
    const [customPrompt, setCustomPrompt] = useState('')

    if (!isOpen) return null

    const handlePromptSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onRefresh(customPrompt)
    }

    return (
        <aside style={{
            position: 'absolute', top: 0, right: 0, bottom: 0, width: 340,
            background: 'rgba(10, 7, 16, 0.95)', borderLeft: '1px solid rgba(255,255,255,0.06)',
            backdropFilter: 'blur(20px)', display: 'flex', flexDirection: 'column',
            overflow: 'auto', boxShadow: '-20px 0 40px rgba(0,0,0,0.5)', zIndex: 50,
            color: '#fff', fontFamily: '"Inter", system-ui, sans-serif'
        }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '18px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em' }}>Forreal Coach</span>
                <button onClick={onClose} style={{ width: 28, height: 28, background: 'rgba(255,255,255,0.04)', border: 'none', color: 'rgba(255,255,255,0.65)', borderRadius: 8, fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>

            {/* Mode Selectors */}
            <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>COACHING MODE</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {(['chill', 'work', 'love'] as const).map((m) => {
                        const isActive = mode === m
                        let activeStyle: React.CSSProperties = {}
                        if (isActive) {
                            if (m === 'chill') activeStyle = { background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
                            else if (m === 'work') activeStyle = { background: 'rgba(59,130,246,0.15)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.3)' }
                            else if (m === 'love') activeStyle = { background: 'rgba(236,72,153,0.15)', color: '#ec4899', border: '1px solid rgba(236,72,153,0.3)' }
                        }
                        return (
                            <button
                                key={m}
                                onClick={() => onModeChange(m)}
                                style={{
                                    padding: '8px 4px',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    borderRadius: 8,
                                    border: '1px solid rgba(255,255,255,0.06)',
                                    background: 'rgba(255,255,255,0.02)',
                                    color: 'rgba(255,255,255,0.4)',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    ...activeStyle
                                }}
                            >
                                {m}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div style={{ padding: '16px 22px', margin: '12px 22px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, color: '#ef4444', fontSize: 12, lineHeight: 1.4 }}>
                    {error}
                </div>
            )}

            {/* Loading Indicator */}
            {loading && (
                <div style={{ padding: '30px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
                    <div className="animate-spin-custom" style={{ width: 20, height: 20, border: '2px solid rgba(163,113,255,0.3)', borderTopColor: '#a371ff', borderRadius: '50%' }} />
                    Analyzing chat history...
                    <style>{`
                        @keyframes spin {
                            to { transform: rotate(360deg); }
                        }
                        .animate-spin-custom {
                            animation: spin 1s linear infinite;
                        }
                    `}</style>
                </div>
            )}

            {/* Empty State */}
            {!loading && !insights && !error && (
                <div style={{ padding: '40px 22px', textAlign: 'center', color: 'rgba(255,255,255,0.35)', fontSize: 13, lineHeight: 1.6 }}>
                    Select a coaching mode above to begin interpreting intent.
                </div>
            )}

            {/* Insights Content */}
            {!loading && insights && (
                <>
                    {/* Interest Score */}
                    {insights.interestScore !== undefined && (
                        <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>ENGAGEMENT SCORE</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                                    <div style={{ 
                                        width: `${insights.interestScore}%`, 
                                        height: '100%', 
                                        background: 'linear-gradient(90deg, #a371ff, #ff6bb5)', 
                                        borderRadius: 3,
                                        transition: 'width 0.5s ease-out'
                                    }} />
                                </div>
                                <span style={{ fontSize: 13, fontWeight: 700, color: '#ff6bb5' }}>{insights.interestScore}%</span>
                            </div>
                        </div>
                    )}

                    {/* Vibe Check */}
                    <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>VIBE CHECK</div>
                        <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>{insights.vibe || "Listening for vibes..."}</div>
                    </div>

                    {/* Summary Points */}
                    <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>MEMORY & INSIGHTS</div>
                        {insights.summary?.map((s, i) => (
                            <div key={i} style={{ display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.5, color: 'rgba(255,255,255,0.65)', padding: '6px 0' }}>
                                <span style={{ color: '#a371ff', fontSize: 16, lineHeight: 1 }}>·</span>
                                <span>{s}</span>
                            </div>
                        ))}
                    </div>

                    {/* Suggested Replies */}
                    {insights.suggestions && insights.suggestions.length > 0 && (
                        <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>SUGGESTED REPLIES</div>
                            {insights.suggestions.map((s, i) => (
                                <button key={i} onClick={() => onSuggestionClick(s)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, color: '#fff', fontSize: 13, marginBottom: 8, cursor: 'pointer', transition: 'all 0.2s', outline: 'none' }}>
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Custom Directive Form */}
            {mode && (
                <div style={{ padding: '20px 22px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.42)', marginBottom: 12 }}>GUIDE THE COACH</div>
                    <form onSubmit={handlePromptSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                            type="text"
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="e.g. 'Make me sound more funny'"
                            style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, color: '#fff', fontSize: 12, outline: 'none' }}
                        />
                        <button type="submit" disabled={loading} style={{ padding: '8px 12px', background: 'linear-gradient(135deg, #a371ff, #7c4ddb)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'opacity 0.2s' }}>
                            Update Insights
                        </button>
                    </form>
                </div>
            )}

            {/* Footer */}
            <div style={{ marginTop: 'auto', padding: '24px 22px', fontSize: 11, color: 'rgba(255,255,255,0.3)', fontStyle: 'italic', fontFamily: '"Instrument Serif", serif' }}>
                Everything stays on your device. Forreal never reads above what you can see here.
            </div>
        </aside>
    )
}
