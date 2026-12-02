"use client"

import React, { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
    ArrowRight,
    ArrowUp,
    CheckCircle2,
    MessageCircle,
    Mic,
    Moon,
    Phone,
    Shield,
    Sparkles,
    Sun,
    Users,
    Video,
} from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useTheme } from 'next-themes'

const MOTION_STEPS = [
    {
        id: 'm1',
        outgoing: false,
        text: 'Hey! Are we still on for coffee at 4? ☕',
        tapback: '❤️',
        vibe: 'Curious & warm',
        score: 76,
    },
    {
        id: 'm2',
        outgoing: true,
        text: 'Definitely — just wrapping up one thing. See you there!',
        status: 'Read 3:42 PM',
        vibe: 'Clear & upbeat',
        score: 86,
    },
    {
        id: 'm3',
        outgoing: false,
        text: 'Amazing, grabbing us a table by the window ✨',
        tapback: '👍',
        vibe: 'High interest',
        score: 94,
    },
]

const FEATURES = [
    {
        icon: MessageCircle,
        color: 'bg-[#007aff] text-white',
        title: 'Clean Messaging',
        desc: 'Blue gradient bubbles with curved tails, spring tapbacks, Undo Send, inline edits, and live typing dots.',
    },
    {
        icon: Sparkles,
        color: 'bg-gradient-to-br from-[#5856d6] to-[#af52de] text-white',
        title: 'forreal Coach',
        desc: 'Reads emotional nuance, highlights green & red signals, and drafts replies in Chill, Work, or Love modes.',
    },
    {
        icon: Video,
        color: 'bg-[#34c759] text-white',
        title: 'Voice & Video Calls',
        desc: 'Launch translucent voice or video calls straight from any conversation header.',
    },
    {
        icon: Mic,
        color: 'bg-[#ff9500] text-white',
        title: 'Audio Notes & Polls',
        desc: 'Record voice messages with adjustable waveform playback speed (1x–2x) and run group polls.',
    },
    {
        icon: Users,
        color: 'bg-[#ff2d55] text-white',
        title: 'Groups & Stories',
        desc: 'Create group threads, pin important messages, share 24-hour status stories, and search every message.',
    },
    {
        icon: Shield,
        color: 'bg-[#5ac8fa] text-white',
        title: 'Light & Dark Vibrancy',
        desc: 'True OLED dark mode and crisp daylight surfaces with frosted translucency and privacy controls.',
    },
]

export function LandingPage() {
    const { resolvedTheme, setTheme } = useTheme()
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    )
    const [activeDemoTab, setActiveDemoTab] = useState<'chill' | 'work' | 'love'>('chill')
    const [visibleCount, setVisibleCount] = useState(3)
    const [showTyping, setShowTyping] = useState(false)

    // Looping motion-graphic sequence for the live conversation preview
    useEffect(() => {
        let t1: ReturnType<typeof setTimeout>
        let t2: ReturnType<typeof setTimeout>
        let t3: ReturnType<typeof setTimeout>
        let t4: ReturnType<typeof setTimeout>

        const runCycle = () => {
            setVisibleCount(1)
            setShowTyping(false)
            t1 = setTimeout(() => setVisibleCount(2), 1400)
            t2 = setTimeout(() => setShowTyping(true), 2400)
            t3 = setTimeout(() => {
                setShowTyping(false)
                setVisibleCount(3)
            }, 3900)
            t4 = setTimeout(runCycle, 7600)
        }

        const start = setTimeout(runCycle, 1200)
        return () => {
            clearTimeout(start)
            clearTimeout(t1)
            clearTimeout(t2)
            clearTimeout(t3)
            clearTimeout(t4)
        }
    }, [])

    const demoSuggestion =
        activeDemoTab === 'chill'
            ? 'Awesome, save me a seat! Be there in 15 🙌'
            : activeDemoTab === 'work'
            ? 'Sounds great — arriving at 4:00 PM sharp.'
            : 'Can’t wait to see you — best part of my day ❤️'

    const currentStep = MOTION_STEPS[Math.max(0, visibleCount - 1)]

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen-safe bg-[var(--im-app-bg)] text-[var(--im-text-primary)] selection:bg-[#007aff]/20 overflow-x-hidden relative">
                {/* Ambient Motion Graphic Glow Orbs */}
                <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
                    <motion.div
                        animate={{
                            x: [0, 36, -24, 0],
                            y: [0, -28, 18, 0],
                            scale: [1, 1.08, 0.96, 1],
                        }}
                        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-[#007aff]/14 blur-[110px]"
                    />
                    <motion.div
                        animate={{
                            x: [0, -32, 26, 0],
                            y: [0, 24, -22, 0],
                            scale: [1, 0.94, 1.08, 1],
                        }}
                        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute top-32 right-1/5 w-[380px] h-[380px] rounded-full bg-[#5856d6]/14 blur-[110px]"
                    />
                </div>

                {/* Frosted Top Navigation */}
                <header className="sticky top-0 z-40 bg-[var(--im-panel-header)] im-vibrancy border-b border-[var(--im-border)]">
                    <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-[10px] bg-gradient-to-b from-[#30d158] to-[#248a3d] text-white flex items-center justify-center shadow-xs">
                                <MessageCircle className="w-4.5 h-4.5 fill-current" />
                            </span>
                            <span className="font-semibold text-[16px] tracking-[-0.02em]">
                                forreal
                            </span>
                        </Link>

                        <nav aria-label="Landing actions" className="flex items-center gap-2.5">
                            {mounted && (
                                <button
                                    type="button"
                                    aria-label={resolvedTheme === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
                                    onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                                    className="p-2 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] transition-colors cursor-pointer"
                                >
                                    {resolvedTheme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
                                </button>
                            )}
                            <Link
                                href="/login"
                                className="px-4 py-1.5 rounded-full text-[13px] font-medium text-[var(--im-accent)] hover:bg-[var(--im-accent-subtle)] transition-colors"
                            >
                                Sign In
                            </Link>
                            <Link
                                href="/login?signup=true"
                                className="px-4 py-1.5 rounded-full text-[13px] font-semibold bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white shadow-sm transition-colors"
                            >
                                Get Started
                            </Link>
                        </nav>
                    </div>
                </header>

                <main className="max-w-6xl mx-auto px-5 pt-16 pb-24 space-y-20 relative z-10">
                    {/* Hero Section (No small headings or subheadings) */}
                    <section className="text-center max-w-3xl mx-auto space-y-7">
                        <motion.h1
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                            className="text-4xl sm:text-6xl font-bold tracking-[-0.035em] leading-[1.06]"
                        >
                            Texting that feels
                            <span className="block bg-gradient-to-r from-[#007aff] via-[#5856d6] to-[#34c759] bg-clip-text text-transparent">
                                effortless and clear.
                            </span>
                        </motion.h1>

                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: 'spring', stiffness: 340, damping: 28, delay: 0.08 }}
                            className="flex flex-wrap items-center justify-center gap-3"
                        >
                            <Link
                                href="/login?guest=true"
                                className="px-6 py-3 rounded-full bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white text-sm font-semibold shadow-lg shadow-[#007aff]/25 flex items-center gap-2 transition-transform active:scale-95"
                            >
                                Try Live Demo as Guest
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                href="/login"
                                className="px-6 py-3 rounded-full bg-[var(--im-panel-solid)] border border-[var(--im-border)] hover:bg-[var(--im-hover)] text-sm font-semibold transition-colors"
                            >
                                Sign In with Email or Google
                            </Link>
                        </motion.div>
                    </section>

                    {/* Animated Motion-Graphic Product Showcase */}
                    <div className="relative">
                        {/* Floating Motion Pills around Showcase */}
                        <motion.div
                            aria-hidden="true"
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--im-panel-solid)]/90 im-vibrancy border border-[var(--im-border)] shadow-xl absolute -top-5 -left-4 z-20 text-xs font-semibold"
                        >
                            <span className="w-2.5 h-2.5 rounded-full bg-[#34c759] animate-pulse" />
                            <span>{currentStep.vibe}</span>
                        </motion.div>

                        <motion.div
                            aria-hidden="true"
                            animate={{ y: [0, 10, 0] }}
                            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                            className="hidden lg:flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[var(--im-accent)] text-white shadow-xl shadow-[#007aff]/25 absolute -bottom-4 -right-4 z-20 text-xs font-semibold"
                        >
                            <span>❤️</span>
                            <span>Tapback synced</span>
                        </motion.div>

                        <motion.section
                            initial={{ opacity: 0, y: 24, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ type: 'spring', stiffness: 280, damping: 28, delay: 0.14 }}
                            aria-label="Interactive forreal preview"
                            className="rounded-[28px] border border-[var(--im-border)] bg-[var(--im-panel-solid)] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10"
                        >
                            {/* Mini Sidebar */}
                            <div className="hidden lg:flex lg:col-span-4 flex-col bg-[var(--im-panel-bg)] im-vibrancy border-r border-[var(--im-border)] p-4">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-1.5" aria-hidden="true">
                                        <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                                        <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
                                        <span className="w-3 h-3 rounded-full bg-[#28c840]" />
                                    </div>
                                    <span className="text-xs font-semibold text-[var(--im-text-secondary)]">forreal</span>
                                </div>

                                <div className="space-y-1.5">
                                    {[
                                        { name: 'Sarah', msg: currentStep.text, time: '3:44 PM', active: true, unread: false },
                                        { name: 'Weekend Trip 🏔️', msg: 'Marcus: I can bring the portable speaker', time: '2:15 PM', active: false, unread: true },
                                        { name: 'Marcus', msg: 'Did you review the Q3 slide deck?', time: '11:30 AM', active: false, unread: true },
                                        { name: 'Jessica', msg: "Can't wait to see you this weekend!", time: 'Yesterday', active: false, unread: false },
                                    ].map((row) => (
                                        <div
                                            key={row.name}
                                            className={`flex items-center gap-2.5 p-2.5 rounded-xl ${
                                                row.active
                                                    ? 'bg-[var(--im-accent)] text-white'
                                                    : 'hover:bg-[var(--im-hover)]'
                                            }`}
                                        >
                                            <span className="w-2 flex justify-center">
                                                {row.unread && !row.active && (
                                                    <span className="w-2 h-2 rounded-full bg-[var(--im-accent)]" />
                                                )}
                                            </span>
                                            <img
                                                src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(row.name)}&backgroundColor=007aff`}
                                                alt={row.name}
                                                className="w-9 h-9 rounded-full object-cover shrink-0"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex justify-between text-xs font-semibold">
                                                    <span className="truncate">{row.name}</span>
                                                    <span className={row.active ? 'text-white/80' : 'text-[var(--im-text-secondary)]'}>
                                                        {row.time}
                                                    </span>
                                                </div>
                                                <p className={`text-[11px] truncate ${row.active ? 'text-white/85' : 'text-[var(--im-text-secondary)]'}`}>
                                                    {row.msg}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Live Animated Conversation Pane */}
                            <div className="lg:col-span-5 flex flex-col bg-[var(--im-canvas-bg)] border-r border-[var(--im-border)] min-h-[370px]">
                                <div className="px-4 py-3 bg-[var(--im-panel-header)] im-vibrancy border-b border-[var(--im-border)] flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <img
                                            src="https://api.dicebear.com/7.x/initials/svg?seed=Sarah&backgroundColor=007aff"
                                            alt="Sarah"
                                            className="w-8 h-8 rounded-full"
                                        />
                                        <div>
                                            <div className="text-sm font-semibold leading-tight">Sarah</div>
                                            <div className="text-[10.5px] text-[var(--im-accent)] font-medium">
                                                {showTyping ? 'Typing...' : 'Active Now'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[var(--im-accent)]">
                                        <Phone className="w-4 h-4" />
                                        <Video className="w-4 h-4" />
                                    </div>
                                </div>

                                <div className="flex-1 p-4 space-y-3">
                                    <div className="text-center text-[11px] font-medium text-[var(--im-text-secondary)]">
                                        Today 3:40 PM
                                    </div>

                                    <AnimatePresence initial={false}>
                                        {MOTION_STEPS.slice(0, visibleCount).map((m) => (
                                            <motion.div
                                                key={m.id}
                                                initial={{ opacity: 0, y: 12, scale: 0.94 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.94 }}
                                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                                className={`flex flex-col ${m.outgoing ? 'items-end' : 'items-start'}`}
                                            >
                                                <div className="relative max-w-[82%]">
                                                    {m.tapback && (
                                                        <motion.span
                                                            initial={{ scale: 0 }}
                                                            animate={{ scale: 1 }}
                                                            transition={{ type: 'spring', stiffness: 520, damping: 20, delay: 0.2 }}
                                                            className="absolute -top-2.5 -right-2 z-10 px-1.5 py-0.5 rounded-full bg-[var(--im-accent)] text-white text-[10px] border-2 border-[var(--im-canvas-bg)] shadow-xs"
                                                        >
                                                            {m.tapback}
                                                        </motion.span>
                                                    )}
                                                    <div
                                                        style={m.outgoing ? { background: 'var(--im-outgoing)' } : undefined}
                                                        className={`px-3.5 py-2 text-[13.5px] leading-snug rounded-[18px] relative ${
                                                            m.outgoing
                                                                ? 'text-white rounded-br-[5px]'
                                                                : 'bg-[var(--im-incoming)] text-[var(--im-text-primary)] rounded-bl-[5px]'
                                                        }`}
                                                    >
                                                        {m.text}
                                                    </div>
                                                </div>
                                                {m.status && (
                                                    <span className="text-[10px] font-medium text-[var(--im-text-secondary)] mt-0.5 px-1">
                                                        {m.status}
                                                    </span>
                                                )}
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>

                                    <AnimatePresence>
                                        {showTyping && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.9 }}
                                                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                                                className="flex justify-start"
                                            >
                                                <div className="px-3.5 py-2.5 rounded-[18px] rounded-bl-[5px] bg-[var(--im-incoming)] flex items-center gap-1">
                                                    <span className="im-typing-dot" />
                                                    <span className="im-typing-dot" />
                                                    <span className="im-typing-dot" />
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="p-3 bg-[var(--im-panel-header)] border-t border-[var(--im-border)] flex items-center gap-2">
                                    <span className="w-7 h-7 rounded-full bg-[var(--im-search-bg)] flex items-center justify-center text-sm text-[var(--im-text-secondary)]">
                                        +
                                    </span>
                                    <div className="flex-1 px-3.5 py-1.5 rounded-full bg-[var(--im-input-bg)] border border-[var(--im-border)] text-xs text-[var(--im-text-secondary)] flex items-center justify-between">
                                        <span className="truncate">{demoSuggestion}</span>
                                        <span className="w-6 h-6 rounded-full bg-[var(--im-accent)] text-white flex items-center justify-center shrink-0 ml-2">
                                            <ArrowUp className="w-3.5 h-3.5" strokeWidth={2.5} />
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Interactive Animated Coach Pane */}
                            <div className="lg:col-span-3 p-4 bg-[var(--im-panel-bg)] flex flex-col justify-between space-y-4">
                                <div className="space-y-3.5">
                                    <div className="flex items-center gap-2">
                                        <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#007aff] to-[#af52de] text-white flex items-center justify-center">
                                            <Sparkles className="w-3.5 h-3.5" />
                                        </span>
                                        <div className="text-xs font-semibold">forreal Coach</div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--im-search-bg)]">
                                        {(['chill', 'work', 'love'] as const).map((tab) => (
                                            <button
                                                key={tab}
                                                type="button"
                                                onClick={() => setActiveDemoTab(tab)}
                                                className={`py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition-all ${
                                                    activeDemoTab === tab
                                                        ? 'bg-[var(--im-panel-solid)] shadow-xs'
                                                        : 'text-[var(--im-text-secondary)]'
                                                }`}
                                            >
                                                {tab}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex justify-between text-[11px] font-semibold">
                                            <span className="text-[var(--im-text-secondary)]">ENGAGEMENT</span>
                                            <span className="text-[var(--im-accent)]">{currentStep.score}%</span>
                                        </div>
                                        <div className="h-1.5 rounded-full bg-[var(--im-search-bg)] overflow-hidden">
                                            <motion.div
                                                animate={{ width: `${currentStep.score}%` }}
                                                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                                                className="h-full rounded-full bg-gradient-to-r from-[#007aff] to-[#af52de]"
                                            />
                                        </div>
                                    </div>

                                    <div className="p-2.5 rounded-xl bg-[#34c759]/10 border border-[#34c759]/20 text-[11px] flex items-start gap-2">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#34c759] shrink-0 mt-0.5" />
                                        <span>Proactive planning &amp; warm tone cues detected</span>
                                    </div>
                                </div>

                                <div className="p-3 rounded-2xl bg-[var(--im-search-bg)]">
                                    <p className="text-xs leading-relaxed">{demoSuggestion}</p>
                                </div>
                            </div>
                        </motion.section>
                    </div>

                    {/* Feature Grid (No section heading or subheading clutter) */}
                    <section aria-label="Features">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {FEATURES.map((feat, idx) => {
                                const Icon = feat.icon
                                return (
                                    <motion.div
                                        key={feat.title}
                                        initial={{ opacity: 0, y: 14 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{ type: 'spring', stiffness: 320, damping: 28, delay: idx * 0.04 }}
                                        whileHover={{ y: -3 }}
                                        className="p-6 rounded-3xl bg-[var(--im-panel-solid)] border border-[var(--im-border)] space-y-3 hover:border-[var(--im-accent)]/40 transition-colors"
                                    >
                                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${feat.color}`}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <h2 className="text-base font-semibold tracking-tight">{feat.title}</h2>
                                        <p className="text-xs sm:text-[13px] text-[var(--im-text-secondary)] leading-relaxed">
                                            {feat.desc}
                                        </p>
                                    </motion.div>
                                )
                            })}
                        </div>
                    </section>
                </main>

                <footer className="border-t border-[var(--im-border)] py-8 text-center text-xs text-[var(--im-text-secondary)]">
                    forreal
                </footer>
            </div>
        </MotionConfig>
    )
}

export default LandingPage
