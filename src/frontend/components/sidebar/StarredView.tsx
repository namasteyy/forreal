"use client"

import React from 'react'
import { Star } from 'lucide-react'
import { format } from 'date-fns'
import { useChat } from '@/logic/hooks/useChat'

export function StarredView() {
    const { allMessages, rooms, currentUser, setActiveRoomId, setActiveNavTab, toggleStarMessage } = useChat()

    const starred = allMessages.filter(
        (m) => currentUser && (m.starred_by || []).includes(currentUser.id) && !m.deleted_for_everyone
    )

    return (
        <div className="flex flex-col h-full bg-[var(--wa-panel-bg)]">
            <header className="px-5 py-4 bg-[var(--wa-panel-header)] border-b border-[var(--wa-border)] shrink-0">
                <h1 className="text-xl font-bold text-[var(--wa-text-primary)]">Starred Messages</h1>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                {starred.length === 0 ? (
                    <div className="text-center py-16 px-4 text-[var(--wa-text-secondary)]">
                        <Star className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm font-medium text-[var(--wa-text-primary)]">No starred messages</p>
                        <p className="text-xs mt-1">
                            Star any message from its action menu to save it here for quick access.
                        </p>
                    </div>
                ) : (
                    <ul className="space-y-2">
                        {starred.map((msg) => {
                            const room = rooms.find((r) => r.id === msg.room_id)
                            return (
                                <li
                                    key={msg.id}
                                    className="p-3 rounded-xl bg-[var(--wa-panel-header)] border border-[var(--wa-border)] hover:border-[var(--wa-accent)]/40 transition-colors"
                                >
                                    <div className="flex items-center justify-between text-[11px] text-[var(--wa-text-secondary)] mb-1.5">
                                        <span className="font-semibold text-[var(--wa-accent)]">
                                            {room?.name || 'Chat'} •{' '}
                                            {msg.sender_id === currentUser?.id ? 'You' : msg.sender_name || room?.name}
                                        </span>
                                        <span>{format(new Date(msg.created_at), 'MMM d, HH:mm')}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveRoomId(msg.room_id)
                                            setActiveNavTab('chats')
                                        }}
                                        className="w-full text-left text-sm text-[var(--wa-text-primary)] line-clamp-3 cursor-pointer"
                                    >
                                        {msg.type === 'text' ? msg.content : `[${msg.type}] ${msg.file_name || ''}`}
                                    </button>
                                    <div className="mt-2 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => toggleStarMessage(msg.id)}
                                            className="text-[11px] text-[var(--wa-text-secondary)] hover:text-amber-500 flex items-center gap-1 cursor-pointer"
                                        >
                                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                            Unstar
                                        </button>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
        </div>
    )
}
