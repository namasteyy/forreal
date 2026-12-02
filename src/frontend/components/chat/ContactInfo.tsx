"use client"

import React, { useState } from 'react'
import {
    Ban,
    BellOff,
    FileText,
    Link as LinkIcon,
    Phone,
    Star,
    Trash2,
    Users,
    Video,
    X,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { useChat } from '@/logic/hooks/useChat'

interface ContactInfoProps {
    onClose: () => void
}

export function ContactInfo({ onClose }: ContactInfoProps) {
    const {
        activeRoomId,
        rooms,
        messages,
        contacts,
        currentUser,
        startCall,
        updateRoomFlag,
        clearChat,
        blockedUserIds,
        toggleBlockUser,
    } = useChat()

    const [mediaTab, setMediaTab] = useState<'media' | 'docs' | 'links'>('media')
    const activeRoom = rooms.find((r) => r.id === activeRoomId)

    if (!activeRoom) return null

    const contactProfile = activeRoom.other_user_id
        ? contacts.find((c) => c.id === activeRoom.other_user_id)
        : null

    const mediaItems = messages.filter(
        (m) => !m.deleted_for_everyone && (m.type === 'image' || m.type === 'video')
    )
    const docItems = messages.filter((m) => !m.deleted_for_everyone && m.type === 'document')
    const linkItems = messages.filter(
        (m) => !m.deleted_for_everyone && m.type === 'text' && /https?:\/\/\S+/i.test(m.content)
    )
    const starredCount = messages.filter(
        (m) => currentUser && (m.starred_by || []).includes(currentUser.id)
    ).length

    const isBlocked = Boolean(
        activeRoom.other_user_id && blockedUserIds.includes(activeRoom.other_user_id)
    )

    return (
        <motion.aside
            initial={{ x: 28, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            aria-label={activeRoom.type === 'group' ? 'Group details' : 'Contact details'}
            className="w-full sm:w-[340px] shrink-0 h-full border-l border-[var(--im-border)] bg-[var(--im-panel-bg)] im-vibrancy flex flex-col z-40 fixed right-0 top-0 bottom-0 xl:static shadow-2xl xl:shadow-none"
        >
            <header className="px-4 py-3 bg-[var(--im-panel-header)] border-b border-[var(--im-border)] flex items-center justify-between shrink-0">
                <h2 className="font-semibold text-[14px]">
                    {activeRoom.type === 'group' ? 'Group Details' : 'Details'}
                </h2>
                <button
                    type="button"
                    aria-label="Close details"
                    onClick={onClose}
                    className="p-1.5 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--im-border)]">
                {/* Apple Contact Card */}
                <div className="p-6 flex flex-col items-center text-center">
                    <img
                        src={
                            activeRoom.image_url ||
                            `https://api.dicebear.com/7.x/initials/svg?seed=${activeRoom.name}`
                        }
                        alt={activeRoom.name}
                        className="w-24 h-24 rounded-full object-cover mb-3 ring-2 ring-[var(--im-border)]"
                    />
                    <h3 className="text-lg font-semibold tracking-tight">{activeRoom.name}</h3>
                    <p className="text-xs text-[var(--im-text-secondary)] mt-0.5">
                        {activeRoom.type === 'group'
                            ? `${(activeRoom.participants?.length || 0) + 1} People`
                            : activeRoom.is_online
                            ? 'Active Now'
                            : activeRoom.last_seen
                            ? `Last seen ${formatDistanceToNow(new Date(activeRoom.last_seen), { addSuffix: true })}`
                            : 'forreal'}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
                        <button
                            type="button"
                            onClick={() => startCall(activeRoom.id, 'voice')}
                            className="flex flex-col items-center gap-1 py-2.5 rounded-2xl bg-[var(--im-search-bg)] hover:bg-[var(--im-hover)] text-[var(--im-accent)] text-xs font-medium cursor-pointer"
                        >
                            <Phone className="w-4 h-4" />
                            Audio
                        </button>
                        <button
                            type="button"
                            onClick={() => startCall(activeRoom.id, 'video')}
                            className="flex flex-col items-center gap-1 py-2.5 rounded-2xl bg-[var(--im-search-bg)] hover:bg-[var(--im-hover)] text-[var(--im-accent)] text-xs font-medium cursor-pointer"
                        >
                            <Video className="w-4 h-4" />
                            Video
                        </button>
                    </div>
                </div>

                {/* Status / Notes */}
                <div className="p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)] mb-1">
                        {activeRoom.type === 'group' ? 'Description' : 'Status'}
                    </div>
                    <p className="text-sm">
                        {activeRoom.type === 'group'
                            ? activeRoom.description || 'No description'
                            : contactProfile?.status || 'Available on forreal'}
                    </p>
                </div>

                {/* Group Members */}
                {activeRoom.type === 'group' && (
                    <div className="p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                            <Users className="w-3.5 h-3.5" />
                            <span>Members ({(activeRoom.participants?.length || 0) + 1})</span>
                        </div>
                        <ul className="space-y-2 pt-1">
                            {currentUser && (
                                <li className="flex items-center gap-2.5 text-sm">
                                    <img
                                        src={currentUser.avatar_url}
                                        alt="You"
                                        className="w-8 h-8 rounded-full object-cover"
                                    />
                                    <span className="flex-1 truncate font-medium">You</span>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--im-accent-subtle)] text-[var(--im-accent)] font-semibold">
                                        Organizer
                                    </span>
                                </li>
                            )}
                            {activeRoom.participants?.map((member) => (
                                <li key={member.id} className="flex items-center gap-2.5 text-sm">
                                    <img
                                        src={member.avatar_url}
                                        alt={member.username}
                                        className="w-8 h-8 rounded-full object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate font-medium">{member.username}</div>
                                        <div className="text-[11px] text-[var(--im-text-secondary)] truncate">
                                            {member.status}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Photos, Documents & Links */}
                <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                        <span>Shared Content</span>
                        <span>{mediaItems.length + docItems.length + linkItems.length}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 bg-[var(--im-search-bg)] p-1 rounded-xl text-xs">
                        {(['media', 'docs', 'links'] as const).map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setMediaTab(tab)}
                                className={`py-1 rounded-lg capitalize cursor-pointer font-medium ${
                                    mediaTab === tab
                                        ? 'bg-[var(--im-panel-solid)] shadow-xs'
                                        : 'text-[var(--im-text-secondary)]'
                                }`}
                            >
                                {tab === 'media' ? 'Photos' : tab}
                            </button>
                        ))}
                    </div>

                    {mediaTab === 'media' &&
                        (mediaItems.length === 0 ? (
                            <p className="text-xs text-[var(--im-text-secondary)] py-2">No photos shared yet.</p>
                        ) : (
                            <div className="grid grid-cols-3 gap-1.5">
                                {mediaItems.slice(0, 9).map((m) => (
                                    <img
                                        key={m.id}
                                        src={m.media_url || m.content}
                                        alt={m.file_name || 'Photo'}
                                        className="w-full h-20 object-cover rounded-xl"
                                    />
                                ))}
                            </div>
                        ))}

                    {mediaTab === 'docs' &&
                        (docItems.length === 0 ? (
                            <p className="text-xs text-[var(--im-text-secondary)] py-2">No files shared yet.</p>
                        ) : (
                            <ul className="space-y-1.5">
                                {docItems.map((d) => (
                                    <li key={d.id} className="flex items-center gap-2 text-xs">
                                        <FileText className="w-4 h-4 text-[var(--im-accent)] shrink-0" />
                                        <span className="truncate">{d.file_name || d.content}</span>
                                    </li>
                                ))}
                            </ul>
                        ))}

                    {mediaTab === 'links' &&
                        (linkItems.length === 0 ? (
                            <p className="text-xs text-[var(--im-text-secondary)] py-2">No links shared yet.</p>
                        ) : (
                            <ul className="space-y-1.5">
                                {linkItems.map((l) => (
                                    <li key={l.id} className="flex items-center gap-2 text-xs">
                                        <LinkIcon className="w-3.5 h-3.5 text-[var(--im-accent)] shrink-0" />
                                        <span className="truncate">{l.content}</span>
                                    </li>
                                ))}
                            </ul>
                        ))}
                </div>

                {/* Actions */}
                <div className="p-3 space-y-1 text-sm">
                    <div className="px-3 py-2 flex items-center justify-between text-xs text-[var(--im-text-secondary)]">
                        <span className="flex items-center gap-2">
                            <Star className="w-4 h-4 text-[#ff9500]" />
                            Saved messages
                        </span>
                        <span className="font-semibold">{starredCount}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => updateRoomFlag(activeRoom.id, 'is_muted')}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-[var(--im-hover)] flex items-center gap-3 text-left cursor-pointer"
                    >
                        <BellOff className="w-4 h-4 text-[var(--im-text-secondary)]" />
                        <span>{activeRoom.is_muted ? 'Show Alerts' : 'Hide Alerts'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => clearChat(activeRoom.id)}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-[#ff3b30]/10 text-[#ff3b30] flex items-center gap-3 text-left cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete Conversation</span>
                    </button>

                    {activeRoom.other_user_id && (
                        <button
                            type="button"
                            onClick={() => toggleBlockUser(activeRoom.other_user_id!)}
                            className="w-full px-3 py-2.5 rounded-xl hover:bg-[#ff3b30]/10 text-[#ff3b30] flex items-center gap-3 text-left cursor-pointer"
                        >
                            <Ban className="w-4 h-4" />
                            <span>{isBlocked ? `Unblock ${activeRoom.name}` : `Block ${activeRoom.name}`}</span>
                        </button>
                    )}
                </div>
            </div>
        </motion.aside>
    )
}
