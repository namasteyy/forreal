"use client"

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, MessageCircle, Moon, Sparkles, Sun } from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useTheme } from 'next-themes'
import { supabase } from '@/backend/supabase/client'

export const dynamic = 'force-dynamic'

function LoginContent() {
    const searchParams = useSearchParams()
    const [isSignUp, setIsSignUp] = useState(searchParams.get('signup') === 'true')
    const [isGuestMode, setIsGuestMode] = useState(searchParams.get('guest') === 'true')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [guestName, setGuestName] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [mounted, setMounted] = useState(false)

    const { resolvedTheme, setTheme } = useTheme()
    const router = useRouter()

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        const checkUser = async () => {
            try {
                const guestCookie = document.cookie
                    .split('; ')
                    .find((row) => row.startsWith('forreal_guest_user='))
                if (guestCookie) {
                    router.push('/')
                    return
                }

                const {
                    data: { user },
                } = await supabase.auth.getUser()
                if (user) {
                    router.push('/')
                }
            } catch {
                // ignore when Supabase is not configured
            }
        }
        checkUser()
    }, [router])

    const handleGuestSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!guestName.trim()) return

        const gName = guestName.trim()
        const guestId = `guest-${gName.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`
        const guestProfile = {
            id: guestId,
            username: gName,
            avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(gName)}&backgroundColor=007aff`,
            status: 'Hey there! I am using forreal.',
            isGuest: true,
        }

        document.cookie = `forreal_guest_user=${encodeURIComponent(JSON.stringify(guestProfile))}; path=/; max-age=31536000`
        window.location.href = '/'
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const trimmedEmail = email.trim()
            if (isSignUp) {
                const { data, error: signUpError } = await supabase.auth.signUp({
                    email: trimmedEmail,
                    password,
                    options: {
                        data: {
                            full_name: trimmedEmail.split('@')[0],
                            avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedEmail)}&backgroundColor=007aff`,
                        },
                    },
                })
                if (signUpError) throw signUpError

                if (data.user) {
                    const fullName = trimmedEmail.split('@')[0].trim()
                    const { error: profileError } = await supabase.from('profiles').upsert({
                        id: data.user.id,
                        username: fullName,
                        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=007aff`,
                        updated_at: new Date().toISOString(),
                    })
                    if (profileError) throw profileError
                    window.location.href = '/'
                } else {
                    setError('Check your email for the confirmation link.')
                }
            } else {
                const { error: loginError } = await supabase.auth.signInWithPassword({
                    email: trimmedEmail,
                    password,
                })
                if (loginError) throw loginError
                window.location.href = '/'
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Authentication failed')
        } finally {
            setLoading(false)
        }
    }

    const handleGoogleLogin = async () => {
        setLoading(true)
        setError(null)
        try {
            const { error: oauthError } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                },
            })
            if (oauthError) throw oauthError
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Google sign-in failed')
            setLoading(false)
        }
    }

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen-safe bg-[var(--im-app-bg)] text-[var(--im-text-primary)] flex flex-col relative overflow-hidden">
                {/* Top Apple Vibrancy Nav */}
                <header className="w-full px-5 h-16 flex items-center justify-between max-w-6xl mx-auto z-20">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--im-accent)] hover:opacity-80 transition-opacity"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </Link>

                    <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-[9px] bg-gradient-to-b from-[#30d158] to-[#248a3d] text-white flex items-center justify-center">
                            <MessageCircle className="w-4 h-4 fill-current" />
                        </span>
                        <span className="font-semibold text-sm tracking-tight">forreal</span>
                    </div>

                    <div className="w-16 flex justify-end">
                        {mounted && (
                            <button
                                type="button"
                                aria-label={resolvedTheme === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
                                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                                className="p-2 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] cursor-pointer"
                            >
                                {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                            </button>
                        )}
                    </div>
                </header>

                {/* Centered Apple Card */}
                <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="w-full max-w-[400px] space-y-6"
                    >
                        <div className="text-center space-y-2.5">
                            <div className="w-16 h-16 rounded-[20px] bg-gradient-to-b from-[#1e90ff] to-[#007aff] text-white mx-auto flex items-center justify-center shadow-lg shadow-[#007aff]/25">
                                <MessageCircle className="w-8 h-8 fill-current" />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
                                {isGuestMode
                                    ? 'Quick Guest Access'
                                    : isSignUp
                                    ? 'Create Your Account'
                                    : 'Sign in to forreal'}
                            </h1>
                            <p className="text-xs sm:text-sm text-[var(--im-text-secondary)]">
                                {isGuestMode
                                    ? 'Enter a display name to explore forreal locally.'
                                    : isSignUp
                                    ? 'Join to sync chats, groups, and AI insights.'
                                    : 'Enter your account details or continue as a guest.'}
                            </p>
                        </div>

                        <div className="rounded-3xl bg-[var(--im-panel-solid)] border border-[var(--im-border)] p-6 sm:p-7 shadow-xl space-y-5">
                            {error && (
                                <div
                                    role="alert"
                                    className="px-3.5 py-2.5 rounded-2xl bg-[#ff3b30]/10 border border-[#ff3b30]/25 text-[#ff3b30] text-xs font-medium"
                                >
                                    {error}
                                </div>
                            )}

                            <AnimatePresence mode="wait" initial={false}>
                                {isGuestMode ? (
                                    <motion.form
                                        key="guest-form"
                                        initial={{ opacity: 0, x: 12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -12 }}
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                        onSubmit={handleGuestSubmit}
                                        className="space-y-4"
                                    >
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="guest-name-input"
                                                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] ml-1"
                                            >
                                                Your Name
                                            </label>
                                            <input
                                                id="guest-name-input"
                                                type="text"
                                                value={guestName}
                                                onChange={(e) => setGuestName(e.target.value)}
                                                placeholder="e.g. Alex"
                                                autoComplete="name"
                                                required
                                                autoFocus
                                                className="w-full px-4 py-3 rounded-2xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="w-full py-3 rounded-2xl bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white text-sm font-semibold shadow-md shadow-[#007aff]/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
                                        >
                                            Start Chatting
                                            <ArrowRight className="w-4 h-4" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setIsGuestMode(false)}
                                            className="w-full text-center text-xs font-medium text-[var(--im-accent)] hover:underline cursor-pointer pt-1"
                                        >
                                            Back to Sign In
                                        </button>
                                    </motion.form>
                                ) : (
                                    <motion.div
                                        key="auth-form"
                                        initial={{ opacity: 0, x: -12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 12 }}
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                        className="space-y-4"
                                    >
                                        <button
                                            type="button"
                                            onClick={handleGoogleLogin}
                                            disabled={loading}
                                            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-2xl bg-[var(--im-search-bg)] hover:bg-[var(--im-hover)] border border-[var(--im-border)] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                                        >
                                            <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" aria-hidden="true">
                                                <path
                                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                    fill="#4285F4"
                                                />
                                                <path
                                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.07-3.71 1.07-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                                    fill="#34A853"
                                                />
                                                <path
                                                    d="M5.84 14.09c-.22-.67-.35-1.39-.35-2.09s.13-1.42.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                                                    fill="#FBBC05"
                                                />
                                                <path
                                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                                    fill="#EA4335"
                                                />
                                            </svg>
                                            Continue with Google
                                        </button>

                                        <div className="flex items-center gap-3">
                                            <span className="flex-1 h-px bg-[var(--im-border)]" />
                                            <span className="text-[11px] font-medium text-[var(--im-text-secondary)] uppercase">
                                                or
                                            </span>
                                            <span className="flex-1 h-px bg-[var(--im-border)]" />
                                        </div>

                                        <form onSubmit={handleSubmit} className="space-y-3.5">
                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="email-input"
                                                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] ml-1"
                                                >
                                                    Email
                                                </label>
                                                <input
                                                    id="email-input"
                                                    type="email"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="name@icloud.com"
                                                    autoComplete="email"
                                                    required
                                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                                                />
                                            </div>

                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="password-input"
                                                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] ml-1"
                                                >
                                                    Password
                                                </label>
                                                <input
                                                    id="password-input"
                                                    type="password"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    placeholder="••••••••"
                                                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                                                    required
                                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                                                />
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="w-full py-3 rounded-2xl bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white text-sm font-semibold shadow-md shadow-[#007aff]/20 disabled:opacity-50 transition-transform active:scale-[0.98] cursor-pointer mt-1"
                                            >
                                                {loading ? 'Signing in...' : isSignUp ? 'Create Account' : 'Sign In'}
                                            </button>
                                        </form>

                                        <div className="pt-3 border-t border-[var(--im-border)] flex justify-center">
                                            <button
                                                type="button"
                                                onClick={() => setIsGuestMode(true)}
                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--im-accent)] hover:underline cursor-pointer"
                                            >
                                                <Sparkles className="w-3.5 h-3.5" />
                                                Continue as Guest (Instant Demo)
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {!isGuestMode && (
                            <p className="text-center text-xs text-[var(--im-text-secondary)]">
                                {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                                <button
                                    type="button"
                                    onClick={() => setIsSignUp(!isSignUp)}
                                    disabled={loading}
                                    className="text-[var(--im-accent)] font-semibold hover:underline cursor-pointer"
                                >
                                    {isSignUp ? 'Sign in' : 'Sign up'}
                                </button>
                            </p>
                        )}
                    </motion.div>
                </main>
            </div>
        </MotionConfig>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="min-h-screen-safe bg-[var(--im-app-bg)]" />}>
            <LoginContent />
        </Suspense>
    )
}
