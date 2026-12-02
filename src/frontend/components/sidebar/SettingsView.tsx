"use client"

import React, { useRef, useState } from 'react'
import {
    Ban,
    Camera,
    Check,
    Edit2,
    LogOut,
    Moon,
    Palette,
    Shield,
    Sun,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'
import { supabase } from '@/backend/supabase/client'
import { useChat } from '@/logic/hooks/useChat'
import type { WallpaperOption } from '@/logic/types'

const WALLPAPERS: { id: WallpaperOption; label: string; swatch: string }[] = [
    { id: 'default', label: 'Classic Doodle', swatch: '#0b141a' },
    { id: 'emerald', label: 'Teal Tint', swatch: '#06332c' },
    { id: 'midnight', label: 'Midnight', swatch: '#090d16' },
    { id: 'warm', label: 'Warm Sand', swatch: '#2b241d' },
    { id: 'minimal', label: 'Minimal Solid', swatch: '#182229' },
]

export function SettingsView() {
    const {
        currentUser,
        updateProfile,
        uploadMedia,
        wallpaper,
        setWallpaper,
        privacySettings,
        setPrivacySettings,
        blockedUserIds,
        contacts,
        toggleBlockUser,
    } = useChat()
    const { resolvedTheme, setTheme } = useTheme()
    const router = useRouter()

    const [editingName, setEditingName] = useState(false)
    const [editingStatus, setEditingStatus] = useState(false)
    const [nameInput, setNameInput] = useState(currentUser?.username || '')
    const [statusInput, setStatusInput] = useState(currentUser?.status || '')
    const avatarInputRef = useRef<HTMLInputElement>(null)

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const url = await uploadMedia(file)
        await updateProfile({ avatar_url: url })
    }

    const saveName = async () => {
        if (nameInput.trim()) await updateProfile({ username: nameInput.trim() })
        setEditingName(false)
    }

    const saveStatus = async () => {
        await updateProfile({ status: statusInput.trim() })
        setEditingStatus(false)
    }

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut()
        } catch {
            // ignore
        }
        document.cookie = 'forreal_guest_user=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;'
        router.push('/login')
        router.refresh()
    }

    return (
        <div className="flex flex-col h-full bg-[var(--wa-panel-bg)]">
            <header className="px-5 py-4 bg-[var(--wa-panel-header)] border-b border-[var(--wa-border)] shrink-0">
                <h1 className="text-xl font-bold text-[var(--wa-text-primary)]">Settings</h1>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-5">
                {/* Profile Card */}
                <div className="p-4 rounded-2xl bg-[var(--wa-panel-header)] border border-[var(--wa-border)] space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="relative group shrink-0">
                            <img
                                src={
                                    currentUser?.avatar_url ||
                                    `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser?.username}`
                                }
                                alt="Profile avatar"
                                className="w-16 h-16 rounded-full object-cover ring-2 ring-[var(--wa-accent)]/40"
                            />
                            <button
                                type="button"
                                aria-label="Change profile photo"
                                onClick={() => avatarInputRef.current?.click()}
                                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[var(--wa-accent)] text-[#111b21] flex items-center justify-center shadow cursor-pointer"
                            >
                                <Camera className="w-3.5 h-3.5" />
                            </button>
                            <input
                                ref={avatarInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleAvatarChange}
                            />
                        </div>

                        <div className="flex-1 min-w-0">
                            {editingName ? (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={nameInput}
                                        onChange={(e) => setNameInput(e.target.value)}
                                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--wa-input-bg)] border border-[var(--wa-border)] text-sm"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        aria-label="Save name"
                                        onClick={saveName}
                                        className="p-1.5 rounded-lg bg-[var(--wa-accent)] text-[#111b21] cursor-pointer"
                                    >
                                        <Check className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-base truncate">{currentUser?.username}</span>
                                    <button
                                        type="button"
                                        aria-label="Edit display name"
                                        onClick={() => {
                                            setNameInput(currentUser?.username || '')
                                            setEditingName(true)
                                        }}
                                        className="p-1 text-[var(--wa-text-secondary)] hover:text-[var(--wa-accent)] cursor-pointer"
                                    >
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}

                            {editingStatus ? (
                                <div className="flex items-center gap-2 mt-2">
                                    <input
                                        type="text"
                                        value={statusInput}
                                        onChange={(e) => setStatusInput(e.target.value)}
                                        className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[var(--wa-input-bg)] border border-[var(--wa-border)] text-xs"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        aria-label="Save about"
                                        onClick={saveStatus}
                                        className="p-1 rounded-lg bg-[var(--wa-accent)] text-[#111b21] cursor-pointer"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-2 mt-1">
                                    <p className="text-xs text-[var(--wa-text-secondary)] truncate">
                                        {currentUser?.status || 'Hey there! I am using forreal.'}
                                    </p>
                                    <button
                                        type="button"
                                        aria-label="Edit about status"
                                        onClick={() => {
                                            setStatusInput(currentUser?.status || '')
                                            setEditingStatus(true)
                                        }}
                                        className="p-1 text-[var(--wa-text-secondary)] hover:text-[var(--wa-accent)] cursor-pointer shrink-0"
                                    >
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Theme & Wallpaper */}
                <div className="p-4 rounded-2xl bg-[var(--wa-panel-header)] border border-[var(--wa-border)] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--wa-accent)]">
                        <Palette className="w-4 h-4" />
                        Appearance
                    </div>

                    <div className="flex items-center justify-between py-1">
                        <span className="text-sm font-medium">Theme</span>
                        <div className="flex gap-1.5">
                            <button
                                type="button"
                                onClick={() => setTheme('light')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                                    resolvedTheme === 'light'
                                        ? 'bg-[var(--wa-accent)] text-[#111b21]'
                                        : 'bg-[var(--wa-panel-bg)] text-[var(--wa-text-secondary)]'
                                }`}
                            >
                                <Sun className="w-3.5 h-3.5" /> Light
                            </button>
                            <button
                                type="button"
                                onClick={() => setTheme('dark')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                                    resolvedTheme === 'dark'
                                        ? 'bg-[var(--wa-accent)] text-[#111b21]'
                                        : 'bg-[var(--wa-panel-bg)] text-[var(--wa-text-secondary)]'
                                }`}
                            >
                                <Moon className="w-3.5 h-3.5" /> Dark
                            </button>
                        </div>
                    </div>

                    <div>
                        <span className="text-xs text-[var(--wa-text-secondary)] block mb-2">Chat Wallpaper</span>
                        <div className="grid grid-cols-5 gap-2">
                            {WALLPAPERS.map((wp) => (
                                <button
                                    key={wp.id}
                                    type="button"
                                    title={wp.label}
                                    aria-label={`Wallpaper: ${wp.label}`}
                                    onClick={() => setWallpaper(wp.id)}
                                    className={`h-9 rounded-lg border-2 cursor-pointer transition-transform ${
                                        wallpaper === wp.id
                                            ? 'border-[var(--wa-accent)] scale-105'
                                            : 'border-[var(--wa-border)]'
                                    }`}
                                    style={{ backgroundColor: wp.swatch }}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Privacy */}
                <div className="p-4 rounded-2xl bg-[var(--wa-panel-header)] border border-[var(--wa-border)] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--wa-accent)]">
                        <Shield className="w-4 h-4" />
                        Privacy
                    </div>

                    {[
                        { key: 'readReceipts' as const, label: 'Read receipts (Blue ticks)' },
                        { key: 'showLastSeen' as const, label: 'Show last seen & online' },
                        { key: 'soundEnabled' as const, label: 'In-app message sounds' },
                    ].map((item) => (
                        <label
                            key={item.key}
                            htmlFor={`privacy-${item.key}`}
                            className="flex items-center justify-between text-sm cursor-pointer py-1"
                        >
                            <span>{item.label}</span>
                            <input
                                id={`privacy-${item.key}`}
                                type="checkbox"
                                checked={privacySettings[item.key]}
                                onChange={(e) => setPrivacySettings({ [item.key]: e.target.checked })}
                                className="w-4 h-4 rounded cursor-pointer"
                            />
                        </label>
                    ))}
                </div>

                {/* Blocked Contacts */}
                <div className="p-4 rounded-2xl bg-[var(--wa-panel-header)] border border-[var(--wa-border)] space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--wa-text-secondary)]">
                        <Ban className="w-4 h-4" />
                        Blocked Contacts ({blockedUserIds.length})
                    </div>
                    {blockedUserIds.length === 0 ? (
                        <p className="text-xs text-[var(--wa-text-secondary)]">No blocked contacts.</p>
                    ) : (
                        <ul className="space-y-1.5">
                            {blockedUserIds.map((uid) => {
                                const c = contacts.find((p) => p.id === uid)
                                return (
                                    <li key={uid} className="flex items-center justify-between text-xs py-1">
                                        <span>{c?.username || uid}</span>
                                        <button
                                            type="button"
                                            onClick={() => toggleBlockUser(uid)}
                                            className="text-[var(--wa-accent)] hover:underline cursor-pointer"
                                        >
                                            Unblock
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                {/* Sign Out */}
                <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                </button>
            </div>
        </div>
    )
}
