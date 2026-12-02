"use client"

import React from 'react'
import { ArrowDownLeft, ArrowUpRight, Phone, PhoneMissed, Video } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useChat } from '@/logic/hooks/useChat'

export function CallsView() {
    const { callLogs, startCall } = useChat()

    const formatDuration = (secs: number) => {
        if (!secs) return 'No answer'
        const m = Math.floor(secs / 60)
        const s = secs % 60
        return m > 0 ? `${m}m ${s}s` : `${s}s`
    }

    return (
        <div className="flex flex-col h-full bg-[var(--wa-panel-bg)]">
            <header className="px-5 py-4 bg-[var(--wa-panel-header)] border-b border-[var(--wa-border)] shrink-0">
                <h1 className="text-xl font-bold text-[var(--wa-text-primary)]">Calls</h1>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                {callLogs.length === 0 ? (
                    <div className="text-center py-16 px-4 text-[var(--wa-text-secondary)]">
                        <Phone className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm font-medium text-[var(--wa-text-primary)]">No recent calls</p>
                        <p className="text-xs mt-1">Start a voice or video call from any chat header.</p>
                    </div>
                ) : (
                    <ul className="space-y-1">
                        {callLogs.map((call) => (
                            <li
                                key={call.id}
                                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--wa-hover)] transition-colors"
                            >
                                <img
                                    src={
                                        call.peer_avatar ||
                                        `https://api.dicebear.com/7.x/initials/svg?seed=${call.peer_name}`
                                    }
                                    alt={call.peer_name}
                                    className="w-11 h-11 rounded-full object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                    <div
                                        className={`font-semibold text-sm truncate ${
                                            call.direction === 'missed'
                                                ? 'text-red-500'
                                                : 'text-[var(--wa-text-primary)]'
                                        }`}
                                    >
                                        {call.peer_name}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-[var(--wa-text-secondary)]">
                                        {call.direction === 'missed' ? (
                                            <PhoneMissed className="w-3.5 h-3.5 text-red-500" />
                                        ) : call.direction === 'incoming' ? (
                                            <ArrowDownLeft className="w-3.5 h-3.5 text-[var(--wa-accent)]" />
                                        ) : (
                                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--wa-accent)]" />
                                        )}
                                        <span>
                                            {formatDistanceToNow(new Date(call.created_at), { addSuffix: true })} •{' '}
                                            {formatDuration(call.duration_seconds)}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label={`Call ${call.peer_name}`}
                                    onClick={() => startCall(call.room_id, call.call_type)}
                                    className="p-2 rounded-full text-[var(--wa-accent)] hover:bg-[var(--wa-accent-subtle)] transition-colors cursor-pointer"
                                >
                                    {call.call_type === 'video' ? (
                                        <Video className="w-4 h-4" />
                                    ) : (
                                        <Phone className="w-4 h-4" />
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}
