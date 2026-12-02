"use client"

import React, { useEffect, useRef, useState } from 'react'
import {
    Ban,
    Check,
    Download,
    FileText,
    Forward,
    Pause,
    Pin,
    Play,
    Star,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import type { Message } from '@/logic/types'
import { MessageActions } from './MessageActions'
import { cn } from '@/logic/utils'

interface MessageBubbleProps {
    message: Message
    isOutgoing: boolean
    isGroup: boolean
    showTail?: boolean
    isLastOutgoing?: boolean
    isPinned?: boolean
    currentUserId?: string
    repliedMessage?: Message | null
    selectionMode?: boolean
    isSelected?: boolean
    isSearchMatch?: boolean
    onToggleSelect?: (id: string) => void
    onAction: (id: string, action: string, data?: string) => void
    onImageClick?: (url: string) => void
    onQuoteClick?: (id: string) => void
    onVotePoll?: (messageId: string, optionId: string) => void
}

const SENDER_COLORS = ['#007aff', '#34c759', '#ff9500', '#ff2d55', '#af52de']

function getSenderColor(name = '') {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length]
}

function formatBytes(bytes?: number) {
    if (!bytes) return 'Document'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1048576).toFixed(1)} MB`
}

function VoiceNotePlayer({
    src,
    duration = 12,
    isOutgoing,
}: {
    src?: string
    duration?: number
    isOutgoing: boolean
}) {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [progress, setProgress] = useState(0)
    const [speed, setSpeed] = useState<1 | 1.5 | 2>(1)

    useEffect(() => {
        if (!isPlaying || src) return
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 100) {
                    setIsPlaying(false)
                    return 0
                }
                return prev + (100 / Math.max(duration, 4)) * 0.25 * speed
            })
        }, 250)
        return () => clearInterval(interval)
    }, [isPlaying, src, duration, speed])

    const togglePlay = () => {
        if (src && audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause()
                setIsPlaying(false)
            } else {
                audioRef.current.playbackRate = speed
                audioRef.current.play().catch(() => {})
                setIsPlaying(true)
            }
        } else {
            setIsPlaying((prev) => !prev)
        }
    }

    const cycleSpeed = () => {
        const next: 1 | 1.5 | 2 = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1
        setSpeed(next)
        if (audioRef.current) audioRef.current.playbackRate = next
    }

    const bars = [35, 65, 45, 85, 60, 95, 50, 75, 40, 80, 55, 90, 65, 45, 70, 50, 85, 60, 40, 55]
    const mins = String(Math.floor(duration / 60)).padStart(1, '0')
    const secs = String(duration % 60).padStart(2, '0')

    return (
        <div className="flex items-center gap-2.5 min-w-[210px] py-0.5">
            {src && (
                <audio
                    ref={audioRef}
                    src={src}
                    onTimeUpdate={(e) => {
                        const el = e.currentTarget
                        if (el.duration) setProgress((el.currentTime / el.duration) * 100)
                    }}
                    onEnded={() => {
                        setIsPlaying(false)
                        setProgress(0)
                    }}
                />
            )}
            <button
                type="button"
                aria-label={isPlaying ? 'Pause audio message' : 'Play audio message'}
                onClick={togglePlay}
                className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90',
                    isOutgoing
                        ? 'bg-white text-[#007aff]'
                        : 'bg-[var(--im-accent)] text-white'
                )}
            >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>

            <div className="flex-1 flex flex-col gap-1">
                <div className="flex items-center gap-[2px] h-5">
                    {bars.map((height, idx) => {
                        const active = (idx / bars.length) * 100 <= progress
                        return (
                            <span
                                key={idx}
                                className={cn(
                                    'w-[2.5px] rounded-full transition-colors',
                                    isOutgoing
                                        ? active
                                            ? 'bg-white'
                                            : 'bg-white/40'
                                        : active
                                        ? 'bg-[var(--im-accent)]'
                                        : 'bg-[var(--im-text-secondary)]/40'
                                )}
                                style={{ height: `${height}%` }}
                            />
                        )
                    })}
                </div>
                <div
                    className={cn(
                        'flex items-center justify-between text-[10px]',
                        isOutgoing ? 'text-white/80' : 'text-[var(--im-text-secondary)]'
                    )}
                >
                    <span>Audio • {mins}:{secs}</span>
                    <button
                        type="button"
                        onClick={cycleSpeed}
                        className="px-1.5 rounded-full bg-black/15 font-semibold cursor-pointer"
                    >
                        {speed}x
                    </button>
                </div>
            </div>
        </div>
    )
}

export function MessageBubble({
    message,
    isOutgoing,
    isGroup,
    showTail = true,
    isLastOutgoing = false,
    isPinned,
    currentUserId,
    repliedMessage,
    selectionMode,
    isSelected,
    isSearchMatch,
    onToggleSelect,
    onAction,
    onImageClick,
    onQuoteClick,
    onVotePoll,
}: MessageBubbleProps) {
    const reactions = message.reactions || {}
    const hasReactions = Object.keys(reactions).length > 0 && !message.deleted_for_everyone
    const isStarred = Boolean(currentUserId && (message.starred_by || []).includes(currentUserId))
    const isDeleted = Boolean(message.deleted_for_everyone)
    const time = format(new Date(message.created_at), 'h:mm a')

    const handleAction = (action: string, data?: string) => {
        if (action === 'copy') {
            navigator.clipboard.writeText(message.content)
            return
        }
        onAction(message.id, action, data)
    }

    const totalPollVotes = message.poll
        ? message.poll.options.reduce((sum, o) => sum + o.votes.length, 0)
        : 0

    return (
        <motion.div
            id={`msg-${message.id}`}
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 430, damping: 30, mass: 0.78 }}
            onClick={() => selectionMode && onToggleSelect?.(message.id)}
            className={cn(
                'flex items-center gap-2.5 px-2 rounded-xl transition-colors group/bubble',
                hasReactions ? 'pt-3 pb-0.5' : 'py-0.5',
                selectionMode && 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5',
                isSelected && 'bg-[var(--im-accent-subtle)]',
                isSearchMatch && 'ring-2 ring-[#ff9500]/75'
            )}
        >
            {selectionMode && (
                <input
                    type="checkbox"
                    checked={Boolean(isSelected)}
                    onChange={() => onToggleSelect?.(message.id)}
                    aria-label="Select message"
                    className="w-4 h-4 shrink-0 cursor-pointer"
                />
            )}

            <div className={cn('flex-1 flex flex-col', isOutgoing ? 'items-end' : 'items-start')}>
                {/* Group Sender Name outside bubble like Apple Messages */}
                {isGroup && !isOutgoing && message.sender_name && (
                    <div
                        className="text-[11px] font-medium mb-0.5 ml-3"
                        style={{ color: getSenderColor(message.sender_name) }}
                    >
                        {message.sender_name}
                    </div>
                )}

                <div className="relative max-w-[82%] md:max-w-[66%] flex items-end gap-1.5">
                    {/* Actions trigger on left for outgoing */}
                    {!selectionMode && isOutgoing && (
                        <div className="mb-1 shrink-0">
                            <MessageActions
                                isOutgoing={isOutgoing}
                                isStarred={isStarred}
                                isPinned={isPinned}
                                canEdit={message.type === 'text' && !isDeleted}
                                isDeleted={isDeleted}
                                onAction={handleAction}
                            />
                        </div>
                    )}

                    <div className="relative">
                        {/* Classic iMessage Tapback Badges Perched on Top Corner */}
                        {hasReactions && (
                            <div
                                className={cn(
                                    'absolute -top-3 z-20 flex items-center gap-0.5',
                                    isOutgoing ? '-left-2' : '-right-2'
                                )}
                            >
                                {Object.entries(reactions).map(([emoji, users]) => (
                                    <motion.button
                                        key={emoji}
                                        initial={{ scale: 0.3, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onAction(message.id, 'react', emoji)
                                        }}
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--im-accent)] text-white border-2 border-[var(--im-canvas-bg)] shadow-sm text-[11px] font-bold cursor-pointer"
                                    >
                                        <span>{emoji}</span>
                                        {users.length > 1 && <span className="text-[9px]">{users.length}</span>}
                                    </motion.button>
                                ))}
                            </div>
                        )}

                        <div
                            title={time}
                            style={
                                isOutgoing && !isDeleted
                                    ? { background: 'var(--im-outgoing)' }
                                    : undefined
                            }
                            className={cn(
                                'relative px-3.5 py-2 text-[14.5px] leading-[1.38] tracking-[-0.008em] break-words shadow-xs',
                                isDeleted
                                    ? 'bg-transparent border border-dashed border-[var(--im-border)] text-[var(--im-text-secondary)] rounded-[18px]'
                                    : isOutgoing
                                    ? 'text-white rounded-[20px]'
                                    : 'bg-[var(--im-incoming)] text-[var(--im-text-primary)] rounded-[20px]',
                                !isDeleted && showTail && (isOutgoing ? 'rounded-br-[6px]' : 'rounded-bl-[6px]')
                            )}
                        >
                            {/* Forwarded Badge */}
                            {message.forwarded && !isDeleted && (
                                <div
                                    className={cn(
                                        'flex items-center gap-1 text-[10.5px] italic mb-1',
                                        isOutgoing ? 'text-white/80' : 'text-[var(--im-text-secondary)]'
                                    )}
                                >
                                    <Forward className="w-3 h-3" />
                                    Forwarded
                                </div>
                            )}

                            {/* Quoted Reply Thread Block */}
                            {repliedMessage && !isDeleted && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        onQuoteClick?.(repliedMessage.id)
                                    }}
                                    className={cn(
                                        'w-full text-left mb-1.5 px-2.5 py-1.5 rounded-xl border-l-[3px] cursor-pointer block',
                                        isOutgoing
                                            ? 'bg-black/15 border-white/75 text-white'
                                            : 'bg-black/5 dark:bg-white/10 border-[var(--im-accent)]'
                                    )}
                                >
                                    <div className="text-[11px] font-semibold truncate opacity-90">
                                        {repliedMessage.sender_id === currentUserId
                                            ? 'You'
                                            : repliedMessage.sender_name || 'Contact'}
                                    </div>
                                    <div className="text-xs opacity-75 truncate">
                                        {repliedMessage.deleted_for_everyone
                                            ? 'Message unsent'
                                            : repliedMessage.type === 'text'
                                            ? repliedMessage.content
                                            : `[${repliedMessage.type}]`}
                                    </div>
                                </button>
                            )}

                            {/* Body by Type */}
                            {isDeleted ? (
                                <div className="flex items-center gap-1.5 italic text-[13px] py-0.5">
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Message unsent</span>
                                </div>
                            ) : message.type === 'image' ? (
                                <div className="space-y-1">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onImageClick?.(message.media_url || message.content)
                                        }}
                                        className="block rounded-2xl overflow-hidden cursor-zoom-in"
                                    >
                                        <img
                                            src={message.media_url || message.content}
                                            alt={message.file_name || 'Shared photo'}
                                            className="max-h-72 w-auto rounded-2xl object-cover"
                                        />
                                    </button>
                                    {message.content && message.media_url && message.content !== message.media_url && (
                                        <p className="pt-1">{message.content}</p>
                                    )}
                                </div>
                            ) : message.type === 'video' ? (
                                <video
                                    controls
                                    src={message.media_url || message.content}
                                    className="max-h-72 rounded-2xl w-full"
                                />
                            ) : message.type === 'audio' ? (
                                <VoiceNotePlayer
                                    src={message.media_url}
                                    duration={message.duration_seconds || 8}
                                    isOutgoing={isOutgoing}
                                />
                            ) : message.type === 'document' ? (
                                <a
                                    href={message.media_url || message.content}
                                    download={message.file_name || 'document'}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={cn(
                                        'flex items-center gap-3 p-2 rounded-xl min-w-[210px] hover:opacity-90',
                                        isOutgoing ? 'bg-black/15' : 'bg-black/5 dark:bg-white/10'
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                            isOutgoing
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[var(--im-accent)]/15 text-[var(--im-accent)]'
                                        )}
                                    >
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-semibold truncate">
                                            {message.file_name || message.content}
                                        </div>
                                        <div className="text-[10px] opacity-75">
                                            {formatBytes(message.file_size)}
                                        </div>
                                    </div>
                                    <Download className="w-4 h-4 opacity-75 shrink-0" />
                                </a>
                            ) : message.type === 'poll' && message.poll ? (
                                <div className="min-w-[230px] space-y-2 py-0.5">
                                    <div className="font-semibold text-sm">{message.poll.question}</div>
                                    <div className="space-y-1.5">
                                        {message.poll.options.map((opt) => {
                                            const voted = Boolean(
                                                currentUserId && opt.votes.includes(currentUserId)
                                            )
                                            const pct =
                                                totalPollVotes > 0
                                                    ? Math.round((opt.votes.length / totalPollVotes) * 100)
                                                    : 0
                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onVotePoll?.(message.id, opt.id)
                                                    }}
                                                    className={cn(
                                                        'w-full text-left p-2 rounded-xl transition-colors cursor-pointer',
                                                        isOutgoing
                                                            ? 'bg-black/15 hover:bg-black/25'
                                                            : 'bg-black/5 dark:bg-white/10 hover:bg-black/10'
                                                    )}
                                                >
                                                    <div className="flex items-center justify-between text-xs font-medium mb-1">
                                                        <span className="flex items-center gap-1.5">
                                                            <span
                                                                className={cn(
                                                                    'w-3.5 h-3.5 rounded-full border flex items-center justify-center',
                                                                    voted
                                                                        ? 'bg-white border-white text-[#007aff]'
                                                                        : 'border-current opacity-60'
                                                                )}
                                                            >
                                                                {voted && <Check className="w-2.5 h-2.5" />}
                                                            </span>
                                                            {opt.text}
                                                        </span>
                                                        <span className="text-[11px] opacity-80">
                                                            {opt.votes.length}
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 rounded-full bg-black/15 overflow-hidden">
                                                        <div
                                                            className={cn(
                                                                'h-full transition-all',
                                                                isOutgoing ? 'bg-white' : 'bg-[var(--im-accent)]'
                                                            )}
                                                            style={{ width: `${pct}%` }}
                                                        />
                                                    </div>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            ) : (
                                <span className="whitespace-pre-wrap">{message.content}</span>
                            )}

                            {/* Apple Bubble Tail SVG */}
                            {!isDeleted && showTail && (
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 12 16"
                                    className={cn(
                                        'absolute bottom-0 w-3 h-4 pointer-events-none',
                                        isOutgoing ? '-right-1.5 text-[var(--im-outgoing-solid)]' : '-left-1.5 text-[var(--im-incoming)] -scale-x-100'
                                    )}
                                >
                                    <path
                                        fill="currentColor"
                                        d="M0 16c4.5 0 8.2-2.2 10.2-5.7C8.2 12 4.5 13 0 10V16z"
                                    />
                                </svg>
                            )}
                        </div>
                    </div>

                    {/* Actions trigger on right for incoming */}
                    {!selectionMode && !isOutgoing && (
                        <div className="mb-1 shrink-0">
                            <MessageActions
                                isOutgoing={isOutgoing}
                                isStarred={isStarred}
                                isPinned={isPinned}
                                canEdit={false}
                                isDeleted={isDeleted}
                                onAction={handleAction}
                            />
                        </div>
                    )}
                </div>

                {/* Apple-Style Footer Meta: Edited / Saved / Delivered / Read */}
                {(isLastOutgoing || message.edited_at || isStarred || isPinned) && !isDeleted && (
                    <div className="flex items-center gap-1.5 mt-0.5 px-2 text-[10.5px] font-medium text-[var(--im-text-secondary)] select-none">
                        {isPinned && <Pin className="w-2.5 h-2.5" />}
                        {isStarred && <Star className="w-2.5 h-2.5 fill-[#ff9500] text-[#ff9500]" />}
                        {message.edited_at && <span>Edited</span>}
                        {isOutgoing && isLastOutgoing && (
                            <span>
                                {message.status === 'read'
                                    ? `Read ${time}`
                                    : message.status === 'delivered'
                                    ? 'Delivered'
                                    : 'Sent'}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </motion.div>
    )
}
