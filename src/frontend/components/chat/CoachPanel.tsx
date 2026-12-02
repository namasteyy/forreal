"use client"

import React, { useState } from 'react'
import {
    AlertTriangle,
    ArrowUp,
    CheckCircle2,
    RefreshCw,
    Snowflake,
    Sparkles,
    X,
} from 'lucide-react'
import { motion } from 'framer-motion'
import type { CoachInsights, CoachMode, CoachStyle } from '@/logic/types'
import { cn } from '@/logic/utils'

interface CoachPanelProps {
    isOpen: boolean
    onClose: () => void
    loading: boolean
    error: string | null
    insights: CoachInsights | null
    onSuggestionClick: (text: string) => void
    onSuggestionSend?: (text: string) => void
    onRefresh: (prompt?: string, style?: CoachStyle) => void
    mode: CoachMode
    onModeChange: (mode: CoachMode) => void
    stylePreset: CoachStyle
    onStyleChange: (style: CoachStyle) => void
}

const MODES: { id: CoachMode; label: string }[] = [
    { id: 'chill', label: 'Chill' },
    { id: 'work', label: 'Work' },
    { id: 'love', label: 'Love' },
]

const STYLES: CoachStyle[] = ['Balanced', 'Witty', 'Warm', 'Direct', 'Flirty']

export function CoachPanel({
    isOpen,
    onClose,
    loading,
    error,
    insights,
    onSuggestionClick,
    onSuggestionSend,
    onRefresh,
    mode,
    onModeChange,
    stylePreset,
    onStyleChange,
}: CoachPanelProps) {
    const [customPrompt, setCustomPrompt] = useState('')

    if (!isOpen) return null

    const handlePromptSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onRefresh(customPrompt.trim() || undefined, stylePreset)
    }

    return (
        <motion.aside
            initial={{ x: 28, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            aria-label="Forreal AI Coach"
            className="w-full sm:w-[350px] shrink-0 h-full bg-[var(--im-panel-bg)] im-vibrancy border-l border-[var(--im-border)] flex flex-col z-40 fixed right-0 top-0 bottom-0 lg:static shadow-2xl lg:shadow-none"
        >
            {/* Header */}
            <div className="px-4 py-3 bg-[var(--im-panel-header)] border-b border-[var(--im-border)] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#007aff] to-[#af52de] text-white flex items-center justify-center shadow-xs">
                        <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <div>
                        <h2 className="text-[13.5px] font-semibold leading-tight">forreal Coach</h2>
                        <span className="text-[10.5px] text-[var(--im-text-secondary)]">
                            {insights?.source === 'groq' ? 'Groq Llama 3.3 70B' : 'Real-time Intent Coach'}
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label="Refresh insights"
                        title="Refresh"
                        disabled={loading}
                        onClick={() => onRefresh(customPrompt.trim() || undefined, stylePreset)}
                        className="p-1.5 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-accent)] disabled:opacity-40 cursor-pointer"
                    >
                        <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
                    </button>
                    <button
                        type="button"
                        aria-label="Close AI Coach"
                        onClick={onClose}
                        className="p-1.5 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--im-border)]">
                {/* iOS Segmented Mode & Tone Pills */}
                <div className="p-4 space-y-3">
                    <div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] mb-1.5">
                            Mode
                        </div>
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--im-search-bg)]">
                            {MODES.map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => onModeChange(m.id)}
                                    className={cn(
                                        'py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                                        mode === m.id
                                            ? 'bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] shadow-xs'
                                            : 'text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)]'
                                    )}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] mb-1.5">
                            Tone
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {STYLES.map((st) => (
                                <button
                                    key={st}
                                    type="button"
                                    onClick={() => onStyleChange(st)}
                                    className={cn(
                                        'px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer',
                                        stylePreset === st
                                            ? 'bg-[var(--im-accent)] text-white'
                                            : 'bg-[var(--im-search-bg)] text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)]'
                                    )}
                                >
                                    {st}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="p-4">
                        <div className="p-3 rounded-2xl bg-[#ff3b30]/10 border border-[#ff3b30]/20 text-[#ff3b30] text-xs">
                            {error}
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="p-8 flex flex-col items-center justify-center gap-2.5 text-xs text-[var(--im-text-secondary)]">
                        <div className="w-6 h-6 border-2 border-[var(--im-accent)] border-t-transparent rounded-full animate-spin" />
                        <span>Analyzing conversation...</span>
                    </div>
                )}

                {!loading && !insights && !error && (
                    <div className="p-8 text-center text-xs text-[var(--im-text-secondary)]">
                        Tap refresh or select a mode to analyze this thread.
                    </div>
                )}

                {!loading && insights && (
                    <>
                        {/* Engagement & Vibe */}
                        <div className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                                    Engagement
                                </span>
                                <span className="text-sm font-bold text-[var(--im-accent)]">
                                    {insights.interestScore}%
                                </span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--im-search-bg)] overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#007aff] via-[#5856d6] to-[#af52de] transition-all duration-500"
                                    style={{ width: `${insights.interestScore}%` }}
                                />
                            </div>

                            <div className="pt-1">
                                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] mb-0.5">
                                    Vibe Check
                                </div>
                                <div className="text-sm font-semibold text-[var(--im-text-primary)]">
                                    {insights.vibe}
                                </div>
                                {insights.partnerStyle && (
                                    <p className="text-xs text-[var(--im-text-secondary)] mt-1 leading-relaxed">
                                        {insights.partnerStyle}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Green & Red Signals */}
                        {(insights.greenFlags?.length > 0 || insights.redFlags?.length > 0) && (
                            <div className="p-4 space-y-2">
                                {insights.greenFlags?.map((flag, i) => (
                                    <div
                                        key={`g-${i}`}
                                        className="flex items-start gap-2 p-2.5 rounded-2xl bg-[#34c759]/10 border border-[#34c759]/20 text-xs"
                                    >
                                        <CheckCircle2 className="w-4 h-4 text-[#34c759] shrink-0 mt-0.5" />
                                        <span>{flag}</span>
                                    </div>
                                ))}
                                {insights.redFlags?.map((flag, i) => (
                                    <div
                                        key={`r-${i}`}
                                        className="flex items-start gap-2 p-2.5 rounded-2xl bg-[#ff9500]/10 border border-[#ff9500]/20 text-xs"
                                    >
                                        <AlertTriangle className="w-4 h-4 text-[#ff9500] shrink-0 mt-0.5" />
                                        <span>{flag}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Takeaways */}
                        {insights.summary?.length > 0 && (
                            <div className="p-4 space-y-2">
                                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                                    Insights
                                </div>
                                <ul className="space-y-1.5">
                                    {insights.summary.map((point, i) => (
                                        <li
                                            key={i}
                                            className="text-xs text-[var(--im-text-secondary)] leading-relaxed flex gap-2"
                                        >
                                            <span className="text-[var(--im-accent)] font-bold">•</span>
                                            <span>{point}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Suggested iMessage Replies */}
                        {insights.suggestions?.length > 0 && (
                            <div className="p-4 space-y-2">
                                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                                    Suggested Replies
                                </div>
                                <div className="space-y-2">
                                    {insights.suggestions.map((text, i) => (
                                        <div
                                            key={i}
                                            className="p-3 rounded-2xl bg-[var(--im-search-bg)] space-y-2"
                                        >
                                            <p className="text-xs leading-relaxed text-[var(--im-text-primary)]">
                                                {text}
                                            </p>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => onSuggestionClick(text)}
                                                    className="px-2.5 py-1 rounded-full bg-[var(--im-panel-solid)] border border-[var(--im-border)] text-[11px] font-medium cursor-pointer hover:opacity-80"
                                                >
                                                    Draft
                                                </button>
                                                {onSuggestionSend && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onSuggestionSend(text)}
                                                        className="px-2.5 py-1 rounded-full bg-[var(--im-accent)] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:bg-[var(--im-accent-hover)]"
                                                    >
                                                        <ArrowUp className="w-3 h-3" strokeWidth={2.5} />
                                                        Send
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Icebreaker */}
                        {insights.icebreaker && (
                            <div className="p-4 space-y-2">
                                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-accent)]">
                                    <Snowflake className="w-3.5 h-3.5" />
                                    Icebreaker
                                </div>
                                <div className="p-3 rounded-2xl bg-[var(--im-accent-subtle)] text-xs space-y-2">
                                    <p>{insights.icebreaker}</p>
                                    <div className="flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => onSuggestionClick(insights.icebreaker)}
                                            className="text-[11px] font-semibold text-[var(--im-accent)] hover:underline cursor-pointer"
                                        >
                                            Use in composer →
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Custom Directive */}
                <div className="p-4 space-y-2">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                        Custom Goal
                    </div>
                    <form onSubmit={handlePromptSubmit} className="space-y-2">
                        <input
                            type="text"
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="e.g. 'Keep it witty and brief'"
                            className="w-full px-3 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/35"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2 rounded-xl bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                            Update Coach
                        </button>
                    </form>
                </div>
            </div>
        </motion.aside>
    )
}
