"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, MessageCircle, User } from 'lucide-react'
import { MotionConfig, motion } from 'framer-motion'
import { supabase } from '@/backend/supabase/client'

export default function SetupProfile() {
    const [fullName, setFullName] = useState('')
    const [loading, setLoading] = useState(false)
    const [checking, setChecking] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    useEffect(() => {
        const checkUser = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) {
                router.push('/login')
                return
            }

            const { data: profile } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', user.id)
                .single()

            if (profile?.username && !profile.username.startsWith('user_')) {
                router.push('/')
            }
            setChecking(false)
        }
        checkUser()
    }, [router])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!fullName.trim()) return

        setLoading(true)
        setError(null)
        const {
            data: { user },
        } = await supabase.auth.getUser()

        if (user) {
            const trimmed = fullName.trim()
            const { error: upsertError } = await supabase.from('profiles').upsert({
                id: user.id,
                username: trimmed,
                avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmed)}&backgroundColor=007aff`,
                updated_at: new Date().toISOString(),
            })

            if (!upsertError) {
                window.location.href = '/'
            } else {
                setError(upsertError.message)
            }
        }
        setLoading(false)
    }

    if (checking) {
        return (
            <div className="flex h-screen-safe w-full items-center justify-center bg-[var(--im-app-bg)]">
                <div className="animate-spin rounded-full h-9 w-9 border-2 border-[var(--im-accent)] border-t-transparent" />
            </div>
        )
    }

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen-safe bg-[var(--im-app-bg)] text-[var(--im-text-primary)] flex flex-col items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="w-full max-w-md space-y-6 bg-[var(--im-panel-solid)] p-8 rounded-3xl shadow-xl border border-[var(--im-border)]"
                >
                    <div className="text-center space-y-2">
                        <div className="w-14 h-14 rounded-[18px] bg-gradient-to-b from-[#1e90ff] to-[#007aff] text-white mx-auto flex items-center justify-center shadow-md shadow-[#007aff]/20">
                            <MessageCircle className="w-7 h-7 fill-current" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight">Set Up Your Profile</h1>
                        <p className="text-sm text-[var(--im-text-secondary)]">
                            Choose your display name so friends can recognize you on forreal.
                        </p>
                    </div>

                    {error && (
                        <div role="alert" className="p-3 rounded-2xl bg-[#ff3b30]/10 text-[#ff3b30] text-xs">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="setup-full-name"
                                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] ml-1"
                            >
                                Display Name
                            </label>
                            <div className="relative">
                                <User className="w-4 h-4 text-[var(--im-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    id="setup-full-name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                                    placeholder="Enter your name"
                                    autoFocus
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !fullName.trim()}
                            className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold text-white bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] disabled:opacity-40 transition-all cursor-pointer"
                        >
                            {loading ? 'Saving...' : 'Get Started'}
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </form>
                </motion.div>
            </div>
        </MotionConfig>
    )
}
