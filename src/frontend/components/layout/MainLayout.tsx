"use client"

import React from 'react'
import {
    Archive,
    CircleDot,
    MessageCircle,
    Moon,
    Phone,
    Settings,
    Star,
    Sun,
} from 'lucide-react'
import { MotionConfig, motion } from 'framer-motion'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'
import { Sidebar } from '../sidebar/Sidebar'
import { ChatWindow } from '../chat/ChatWindow'
import { ContactInfo } from '../chat/ContactInfo'
import { CallOverlay } from '../call/CallOverlay'
import { useChat } from '@/logic/hooks/useChat'
import { cn } from '@/logic/utils'
import type { NavTab } from '@/logic/types'

export function MainLayout() {
    const {
        activeRoomId,
        currentUser,
        loading,
        activeNavTab,
        setActiveNavTab,
        unreadCounts,
        isContactInfoOpen,
        setContactInfoOpen,
        statuses,
    } = useChat()
    const { resolvedTheme, setTheme } = useTheme()
    const [mounted, setMounted] = React.useState(false)
    const router = useRouter()

    React.useEffect(() => {
        setMounted(true)
    }, [])

    React.useEffect(() => {
        if (!loading) {
            if (!currentUser) {
                router.push('/login')
            } else if (!currentUser.username || currentUser.username.startsWith('user_')) {
                router.push('/setup-profile')
            }
        }
    }, [loading, currentUser, router])

    const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0)
    const hasUnviewedStatus = currentUser
        ? statuses.some((s) => s.user_id !== currentUser.id && !s.viewed_by.includes(currentUser.id))
        : false

    React.useEffect(() => {
        if (typeof document !== 'undefined') {
            document.title = totalUnread > 0 ? `(${totalUnread}) forreal` : 'forreal'
        }
    }, [totalUnread])

    if (loading) {
        return (
            <div className="flex h-screen-safe w-full items-center justify-center bg-[var(--im-app-bg)]">
                <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-[var(--im-accent)] border-t-transparent" />
                    <span className="text-xs font-medium text-[var(--im-text-secondary)] tracking-tight">
                        Loading forreal...
                    </span>
                </div>
            </div>
        )
    }

    if (!currentUser) return null

    const navItems: {
        id: NavTab
        label: string
        icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
        badge?: number
        dot?: boolean
    }[] = [
        { id: 'chats', label: 'Chats', icon: MessageCircle, badge: totalUnread },
        { id: 'status', label: 'Stories', icon: CircleDot, dot: hasUnviewedStatus },
        { id: 'calls', label: 'Calls', icon: Phone },
        { id: 'starred', label: 'Saved', icon: Star },
        { id: 'archived', label: 'Archived', icon: Archive },
    ]

    return (
        <MotionConfig reducedMotion="user">
            <div className="flex h-screen-safe w-full overflow-hidden bg-[var(--im-app-bg)] text-[var(--im-text-primary)] pt-safe pb-safe relative">
                {/* macOS Messages Translucent Left Rail */}
                <nav
                    aria-label="Primary"
                    className="hidden md:flex flex-col items-center justify-between w-[66px] shrink-0 bg-[var(--im-rail-bg)] im-vibrancy border-r border-[var(--im-border)] py-4 z-30"
                >
                    <div className="flex flex-col items-center gap-3 w-full">
                        <div className="flex flex-col items-center gap-1.5 w-full px-2">
                            {navItems.map((item) => {
                                const Icon = item.icon
                                const isActive = activeNavTab === item.id
                                return (
                                    <motion.button
                                        key={item.id}
                                        type="button"
                                        whileTap={{ scale: 0.92 }}
                                        aria-label={item.label}
                                        title={item.label}
                                        aria-pressed={isActive}
                                        onClick={() => setActiveNavTab(item.id)}
                                        className={cn(
                                            'relative w-11 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer',
                                            isActive
                                                ? 'bg-[var(--im-accent)] text-white shadow-sm shadow-[#007aff]/30'
                                                : 'text-[var(--icon-gray)] hover:bg-[var(--im-hover)]'
                                        )}
                                    >
                                        <Icon className="w-[19px] h-[19px]" strokeWidth={1.75} />
                                        {item.badge ? (
                                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                                                {item.badge > 99 ? '99+' : item.badge}
                                            </span>
                                        ) : null}
                                        {item.dot ? (
                                            <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[var(--im-accent)]" />
                                        ) : null}
                                    </motion.button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-2">
                        {mounted && (
                            <motion.button
                                whileTap={{ scale: 0.9 }}
                                type="button"
                                aria-label={resolvedTheme === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
                                title={resolvedTheme === 'dark' ? 'Light Appearance' : 'Dark Appearance'}
                                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                                className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--icon-gray)] hover:bg-[var(--im-hover)] transition-colors cursor-pointer"
                            >
                                {resolvedTheme === 'dark' ? (
                                    <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
                                ) : (
                                    <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
                                )}
                            </motion.button>
                        )}

                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="Settings"
                            title="Settings"
                            aria-pressed={activeNavTab === 'settings'}
                            onClick={() => setActiveNavTab('settings')}
                            className={cn(
                                'w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer',
                                activeNavTab === 'settings'
                                    ? 'bg-[var(--im-accent)] text-white'
                                    : 'text-[var(--icon-gray)] hover:bg-[var(--im-hover)]'
                            )}
                        >
                            <Settings className="w-[18px] h-[18px]" strokeWidth={1.75} />
                        </motion.button>

                        <motion.button
                            whileTap={{ scale: 0.92 }}
                            type="button"
                            aria-label="Profile & Settings"
                            title={currentUser.username || 'Profile'}
                            onClick={() => setActiveNavTab('settings')}
                            className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[var(--im-border)] hover:ring-[var(--im-accent)] transition-all cursor-pointer mt-1"
                        >
                            <img
                                src={
                                    currentUser.avatar_url ||
                                    `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser.username}`
                                }
                                alt={currentUser.username || 'Profile'}
                                className="w-full h-full object-cover"
                            />
                        </motion.button>
                    </div>
                </nav>

                {/* Apple Sidebar Column */}
                <div
                    className={cn(
                        'w-full md:w-[340px] lg:w-[360px] md:flex-none h-full z-10 flex flex-col bg-[var(--im-panel-bg)] im-vibrancy border-r border-[var(--im-border)]',
                        activeRoomId ? 'hidden md:flex' : 'flex'
                    )}
                >
                    <div className="flex-1 min-h-0 flex flex-col">
                        <Sidebar />
                    </div>

                    {/* iOS Bottom Tab Bar (Mobile) */}
                    <nav
                        aria-label="Mobile"
                        className="flex md:hidden items-center justify-around py-2 px-2 bg-[var(--im-panel-header)] im-vibrancy border-t border-[var(--im-border)] shrink-0"
                    >
                        {navItems.slice(0, 4).map((item) => {
                            const Icon = item.icon
                            const isActive = activeNavTab === item.id
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveNavTab(item.id)}
                                    className={cn(
                                        'relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium cursor-pointer',
                                        isActive ? 'text-[var(--im-accent)]' : 'text-[var(--im-text-secondary)]'
                                    )}
                                >
                                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                                    <span>{item.label}</span>
                                    {item.badge ? (
                                        <span className="absolute top-0 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#ff3b30] text-white text-[9px] font-bold flex items-center justify-center">
                                            {item.badge}
                                        </span>
                                    ) : null}
                                </button>
                            )
                        })}
                        <button
                            type="button"
                            onClick={() => setActiveNavTab('settings')}
                            className={cn(
                                'flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium cursor-pointer',
                                activeNavTab === 'settings' ? 'text-[var(--im-accent)]' : 'text-[var(--im-text-secondary)]'
                            )}
                        >
                            <Settings className="w-5 h-5" strokeWidth={1.75} />
                            <span>Settings</span>
                        </button>
                    </nav>
                </div>

                {/* Main Conversation Canvas */}
                <main
                    className={cn(
                        'flex-1 min-w-0 h-full z-20 flex bg-[var(--im-canvas-bg)]',
                        activeRoomId ? 'flex' : 'hidden md:flex'
                    )}
                >
                    <div className="flex-1 min-w-0 h-full">
                        <ChatWindow />
                    </div>

                    {isContactInfoOpen && activeRoomId && (
                        <ContactInfo onClose={() => setContactInfoOpen(false)} />
                    )}
                </main>

                <CallOverlay />
            </div>
        </MotionConfig>
    )
}
