"use client"

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
    ArrowLeft,
    ArrowUp,
    BarChart2,
    BellOff,
    CheckSquare,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    FileText,
    Image as ImageIcon,
    Info,
    Lock,
    MessageCircle,
    Mic,
    MoreHorizontal,
    Phone,
    Pin,
    Plus,
    Search,
    Smile,
    Sparkles,
    Star,
    Trash2,
    Video,
    X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { format, formatDistanceToNow, isSameDay, isToday, isYesterday } from 'date-fns'
import { MessageBubble } from './MessageBubble'
import { CoachPanel } from './CoachPanel'
import { useChat } from '@/logic/hooks/useChat'
import type { CoachMode, CoachStyle, Message, WallpaperOption } from '@/logic/types'
import { cn } from '@/logic/utils'

const EMOJIS = [
    '😀', '😂', '🥹', '😍', '🥰', '😎', '🤔', '😭', '😡', '🥳',
    '👍', '🙌', '👏', '🙏', '🔥', '❤️', '💯', '☕', '🎉', '✨',
    '🍕', '🏔️', '✈️', '🚀', '👀', '🤝', '💪', '😴', '🤯', '🫡',
]

const WALLPAPER_CLASS: Record<WallpaperOption, string> = {
    default: 'bg-[var(--im-canvas-bg)]',
    emerald: 'bg-[#072621] wa-doodle-pattern',
    midnight: 'bg-[#060913] wa-doodle-pattern',
    warm: 'bg-[#251f18] wa-doodle-pattern',
    minimal: 'bg-[var(--im-canvas-bg)]',
}

function formatDateDivider(iso: string) {
    const d = new Date(iso)
    if (isToday(d)) return `Today ${format(d, 'h:mm a')}`
    if (isYesterday(d)) return `Yesterday ${format(d, 'h:mm a')}`
    return format(d, 'EEE, MMM d, h:mm a')
}

export function ChatWindow() {
    const {
        activeRoomId,
        messages,
        currentUser,
        sendMessage,
        editMessage,
        deleteMessage,
        reactToMessage,
        toggleStarMessage,
        togglePinMessage,
        forwardMessages,
        votePoll,
        rooms,
        sendTyping,
        setActiveRoomId,
        typingRooms,
        roomModes,
        setRoomMode,
        coachStyleByRoom,
        setCoachStyle,
        coachInsightsByRoom,
        setCoachInsights,
        isCoachOpen,
        setCoachOpen,
        isContactInfoOpen,
        setContactInfoOpen,
        uploadMedia,
        startCall,
        updateRoomFlag,
        clearChat,
        blockedUserIds,
        toggleBlockUser,
        wallpaper,
        privacySettings,
    } = useChat()

    const [newMessage, setNewMessage] = useState('')
    const [replyingTo, setReplyingTo] = useState<Message | null>(null)
    const [editingMsg, setEditingMsg] = useState<Message | null>(null)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [showAttachMenu, setShowAttachMenu] = useState(false)
    const [showHeaderMenu, setShowHeaderMenu] = useState(false)

    const [isSearchOpen, setIsSearchOpen] = useState(false)
    const [inChatQuery, setInChatQuery] = useState('')
    const [activeMatchIdx, setActiveMatchIdx] = useState(0)

    const [selectionMode, setSelectionMode] = useState(false)
    const [selectedIds, setSelectedIds] = useState<string[]>([])

    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const [analysisError, setAnalysisError] = useState<string | null>(null)

    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
    const [forwardIds, setForwardIds] = useState<string[]>([])
    const [forwardTargets, setForwardTargets] = useState<string[]>([])
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
    const [infoMsg, setInfoMsg] = useState<Message | null>(null)

    const [pollQuestion, setPollQuestion] = useState('')
    const [pollOptions, setPollOptions] = useState(['', ''])

    const [isRecording, setIsRecording] = useState(false)
    const [recordSeconds, setRecordSeconds] = useState(0)
    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const recordedChunksRef = useRef<Blob[]>([])

    const mediaInputRef = useRef<HTMLInputElement>(null)
    const docInputRef = useRef<HTMLInputElement>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const composerRef = useRef<HTMLInputElement>(null)

    const lightboxDialogRef = useRef<HTMLDialogElement>(null)
    const forwardDialogRef = useRef<HTMLDialogElement>(null)
    const deleteDialogRef = useRef<HTMLDialogElement>(null)
    const infoDialogRef = useRef<HTMLDialogElement>(null)
    const pollDialogRef = useRef<HTMLDialogElement>(null)

    const activeRoom = rooms.find((r) => r.id === activeRoomId)
    const coachMode = activeRoomId ? roomModes[activeRoomId] || 'chill' : 'chill'
    const coachStyle: CoachStyle = activeRoomId ? coachStyleByRoom[activeRoomId] || 'Balanced' : 'Balanced'
    const coachInsights = activeRoomId ? coachInsightsByRoom[activeRoomId] || null : null

    const isBlocked = Boolean(
        activeRoom?.other_user_id && blockedUserIds.includes(activeRoom.other_user_id)
    )
    const isActiveRoomTyping = activeRoomId ? Boolean(typingRooms[activeRoomId]) : false

    useEffect(() => {
        setReplyingTo(null)
        setEditingMsg(null)
        setSelectionMode(false)
        setSelectedIds([])
        setIsSearchOpen(false)
        setInChatQuery('')
        setShowHeaderMenu(false)
        setAnalysisError(null)
    }, [activeRoomId])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages.length, isActiveRoomTyping, activeRoomId])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault()
                setCoachOpen(!isCoachOpen)
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isCoachOpen, setCoachOpen])

    useEffect(() => {
        if (!isRecording) {
            setRecordSeconds(0)
            return
        }
        const timer = setInterval(() => setRecordSeconds((s) => s + 1), 1000)
        return () => clearInterval(timer)
    }, [isRecording])

    const handleAnalyze = async (
        selectedMode?: CoachMode,
        userPrompt?: string,
        selectedStyle?: CoachStyle
    ) => {
        if (!activeRoomId || !activeRoom || messages.length === 0) return
        const modeToUse = selectedMode || coachMode
        const styleToUse = selectedStyle || coachStyle

        setIsAnalyzing(true)
        setAnalysisError(null)
        try {
            const recentMessages = messages
                .filter((m) => !m.deleted_for_everyone)
                .slice(-60)
                .map((m) => ({
                    role: m.sender_id === currentUser?.id ? 'user' : 'partner',
                    senderName: m.sender_id === currentUser?.id ? currentUser?.username : m.sender_name || activeRoom.name,
                    content: m.content,
                    type: m.type,
                    timestamp: m.created_at,
                }))

            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: recentMessages,
                    partnerName: activeRoom.name,
                    userName: currentUser?.username || 'You',
                    mode: modeToUse,
                    userPrompt,
                    style: styleToUse,
                    isGroup: activeRoom.type === 'group',
                }),
            })

            const data = await response.json()
            if (!response.ok || data.error) throw new Error(data.error || 'Failed to analyze chat')
            setCoachInsights(activeRoomId, {
                ...data,
                modeUsed: modeToUse,
                styleUsed: styleToUse,
            })
        } catch (err: unknown) {
            setAnalysisError(err instanceof Error ? err.message : 'Failed to analyze chat')
        } finally {
            setIsAnalyzing(false)
        }
    }

    useEffect(() => {
        if (!isCoachOpen || !activeRoomId || messages.length === 0) return
        const lastMsg = messages[messages.length - 1]
        if (!coachInsights || lastMsg.sender_id !== currentUser?.id) {
            handleAnalyze()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isCoachOpen, activeRoomId, messages.length])

    const searchMatches = useMemo(() => {
        const q = inChatQuery.trim().toLowerCase()
        if (!q) return []
        return messages
            .filter((m) => !m.deleted_for_everyone && m.type === 'text' && m.content.toLowerCase().includes(q))
            .map((m) => m.id)
    }, [inChatQuery, messages])

    const scrollToMessage = (msgId: string) => {
        document.getElementById(`msg-${msgId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newMessage.trim()) return

        if (editingMsg) {
            await editMessage(editingMsg.id, newMessage)
            setEditingMsg(null)
            setNewMessage('')
            return
        }

        await sendMessage(newMessage.trim(), 'text', {
            replyToId: replyingTo?.id || null,
        })
        setNewMessage('')
        setReplyingTo(null)
        setShowEmojiPicker(false)
    }

    const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setShowAttachMenu(false)
        const url = await uploadMedia(file)
        const msgType = file.type.startsWith('video/') ? 'video' : 'image'
        await sendMessage(url, msgType, {
            mediaUrl: url,
            fileName: file.name,
            fileSize: file.size,
            replyToId: replyingTo?.id || null,
        })
        setReplyingTo(null)
        e.target.value = ''
    }

    const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setShowAttachMenu(false)
        const url = await uploadMedia(file)
        await sendMessage(file.name, 'document', {
            mediaUrl: url,
            fileName: file.name,
            fileSize: file.size,
        })
        e.target.value = ''
    }

    const startRecording = async () => {
        setIsRecording(true)
        recordedChunksRef.current = []
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const recorder = new MediaRecorder(stream)
            mediaRecorderRef.current = recorder
            recorder.ondataavailable = (ev) => {
                if (ev.data.size > 0) recordedChunksRef.current.push(ev.data)
            }
            recorder.start()
        } catch {
            mediaRecorderRef.current = null
        }
    }

    const finishRecording = async (send: boolean) => {
        const duration = Math.max(1, recordSeconds)
        const recorder = mediaRecorderRef.current

        if (!send) {
            recorder?.stream.getTracks().forEach((t) => t.stop())
            mediaRecorderRef.current = null
            setIsRecording(false)
            return
        }

        if (recorder && recorder.state !== 'inactive') {
            await new Promise<void>((resolve) => {
                recorder.onstop = () => resolve()
                recorder.stop()
            })
            recorder.stream.getTracks().forEach((t) => t.stop())
            const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' })
            const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' })
            const url = await uploadMedia(file)
            await sendMessage('Audio message', 'audio', {
                mediaUrl: url,
                durationSeconds: duration,
            })
        } else {
            await sendMessage('Audio message', 'audio', {
                durationSeconds: duration,
            })
        }
        mediaRecorderRef.current = null
        setIsRecording(false)
    }

    const handleMessageAction = (id: string, action: string, data?: string) => {
        const target = messages.find((m) => m.id === id)
        if (!target) return

        if (action === 'react' && data) reactToMessage(id, data)
        else if (action === 'reply') {
            setEditingMsg(null)
            setReplyingTo(target)
            composerRef.current?.focus()
        } else if (action === 'edit') {
            setReplyingTo(null)
            setEditingMsg(target)
            setNewMessage(target.content)
            composerRef.current?.focus()
        } else if (action === 'star') toggleStarMessage(id)
        else if (action === 'pin') togglePinMessage(id)
        else if (action === 'forward') {
            setForwardIds([id])
            setForwardTargets([])
            forwardDialogRef.current?.showModal()
        } else if (action === 'info') {
            setInfoMsg(target)
            infoDialogRef.current?.showModal()
        } else if (action === 'delete') {
            setDeleteTargetId(id)
            deleteDialogRef.current?.showModal()
        } else if (action === 'delete_for_me') {
            deleteMessage(id, 'for_me')
        }
    }

    const handleCreatePoll = async (e: React.FormEvent) => {
        e.preventDefault()
        const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean)
        if (!pollQuestion.trim() || validOpts.length < 2) return
        await sendMessage(pollQuestion.trim(), 'poll', {
            poll: {
                question: pollQuestion.trim(),
                options: validOpts.map((text, idx) => ({ id: `opt-${idx}`, text, votes: [] })),
            },
        })
        setPollQuestion('')
        setPollOptions(['', ''])
        pollDialogRef.current?.close()
    }

    if (!activeRoomId) {
        return (
            <div className="flex flex-col h-full w-full items-center justify-center bg-[var(--im-canvas-bg)] text-center px-6">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="w-20 h-20 rounded-[24px] bg-[var(--im-accent)] text-white flex items-center justify-center mb-6 shadow-xl shadow-[#007aff]/25"
                >
                    <MessageCircle className="w-10 h-10" strokeWidth={1.75} />
                </motion.div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--im-text-primary)] mb-2">
                    forreal
                </h2>
                <p className="text-sm text-[var(--im-text-secondary)] max-w-sm leading-relaxed">
                    Select a conversation on the left or tap Compose to start chatting with built-in AI coaching.
                </p>
                <div className="mt-8 flex items-center gap-1.5 text-xs text-[var(--im-text-secondary)]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>beyond texting</span>
                </div>
            </div>
        )
    }

    const pinnedMessage = activeRoom?.pinned_message_id
        ? messages.find((m) => m.id === activeRoom.pinned_message_id)
        : null

    const lastOutgoingId = [...messages].reverse().find((m) => m.sender_id === currentUser?.id)?.id

    const subtitle = typingRooms[activeRoomId]
        ? 'Typing...'
        : activeRoom?.type === 'group'
        ? `${(activeRoom.participants?.length || 0) + 1} People`
        : !privacySettings.showLastSeen
        ? 'forreal'
        : activeRoom?.is_online
        ? 'Active Now'
        : activeRoom?.last_seen
        ? `Last seen ${formatDistanceToNow(new Date(activeRoom.last_seen), { addSuffix: true })}`
        : 'forreal'

    return (
        <div className="flex h-full w-full overflow-hidden relative bg-[var(--im-canvas-bg)]">
            <div className="flex flex-col flex-1 min-w-0 h-full relative">
                {/* Apple Frosted Vibrancy Header */}
                <header className="px-4 py-2.5 bg-[var(--im-panel-header)] im-vibrancy border-b border-[var(--im-border)] flex items-center gap-3 z-30 shrink-0">
                    <button
                        type="button"
                        aria-label="Back to conversations"
                        onClick={() => setActiveRoomId(null)}
                        className="md:hidden p-1.5 rounded-full text-[var(--im-accent)] hover:bg-[var(--im-hover)] cursor-pointer flex items-center"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setContactInfoOpen(!isContactInfoOpen)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                    >
                        <img
                            src={
                                activeRoom?.image_url ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${activeRoom?.name}`
                            }
                            alt={activeRoom?.name || 'Contact'}
                            className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-[var(--im-border)]"
                        />
                        <div className="min-w-0">
                            <div className="font-semibold text-[14.5px] tracking-[-0.01em] text-[var(--im-text-primary)] truncate flex items-center gap-0.5">
                                {activeRoom?.name}
                                <ChevronRight className="w-3.5 h-3.5 text-[var(--im-text-secondary)] group-hover:translate-x-0.5 transition-transform" />
                            </div>
                            <div
                                className={cn(
                                    'text-[11px] truncate',
                                    typingRooms[activeRoomId] || activeRoom?.is_online
                                        ? 'text-[var(--im-accent)] font-medium'
                                        : 'text-[var(--im-text-secondary)]'
                                )}
                            >
                                {subtitle}
                            </div>
                        </div>
                    </button>

                    {/* Subtle Vibe Pill */}
                    {coachInsights?.vibe && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            type="button"
                            onClick={() => setCoachOpen(true)}
                            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--coach-accent-soft)] text-[var(--coach-accent)] text-[11px] font-medium cursor-pointer"
                            title="Open Forreal AI Coach"
                        >
                            <Sparkles className="w-3 h-3" />
                            <span className="max-w-[130px] truncate">{coachInsights.vibe}</span>
                        </motion.button>
                    )}

                    <div className="flex items-center gap-1 relative shrink-0">
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="Voice Call"
                            title="Voice Call"
                            onClick={() => startCall(activeRoomId, 'voice')}
                            className="p-2 rounded-full text-[var(--im-accent)] hover:bg-[var(--im-hover)] cursor-pointer"
                        >
                            <Phone className="w-[18px] h-[18px]" strokeWidth={1.8} />
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="Video Call"
                            title="Video Call"
                            onClick={() => startCall(activeRoomId, 'video')}
                            className="p-2 rounded-full text-[var(--im-accent)] hover:bg-[var(--im-hover)] cursor-pointer"
                        >
                            <Video className="w-[18px] h-[18px]" strokeWidth={1.8} />
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="Search messages"
                            title="Search"
                            onClick={() => setIsSearchOpen(!isSearchOpen)}
                            className={cn(
                                'p-2 rounded-full hover:bg-[var(--im-hover)] cursor-pointer',
                                isSearchOpen ? 'text-[var(--im-accent)]' : 'text-[var(--icon-gray)]'
                            )}
                        >
                            <Search className="w-[17px] h-[17px]" strokeWidth={1.8} />
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            aria-label="Toggle AI Coach"
                            onClick={() => setCoachOpen(!isCoachOpen)}
                            className={cn(
                                'px-2.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer',
                                isCoachOpen
                                    ? 'bg-[var(--coach-accent)] text-white shadow-sm'
                                    : 'bg-[var(--coach-accent-soft)] text-[var(--coach-accent)] hover:opacity-90'
                            )}
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Coach</span>
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="Contact info"
                            title="Details"
                            onClick={() => setContactInfoOpen(!isContactInfoOpen)}
                            className={cn(
                                'p-2 rounded-full hover:bg-[var(--im-hover)] cursor-pointer',
                                isContactInfoOpen ? 'text-[var(--im-accent)]' : 'text-[var(--im-accent)]'
                            )}
                        >
                            <Info className="w-[18px] h-[18px]" strokeWidth={1.8} />
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            aria-label="More conversation actions"
                            onClick={() => setShowHeaderMenu(!showHeaderMenu)}
                            className="p-2 rounded-full text-[var(--icon-gray)] hover:bg-[var(--im-hover)] cursor-pointer"
                        >
                            <MoreHorizontal className="w-[18px] h-[18px]" />
                        </motion.button>

                        {showHeaderMenu && (
                            <div className="absolute right-0 top-11 w-48 rounded-2xl bg-[var(--im-panel-solid)] im-vibrancy border border-[var(--im-border)] shadow-2xl py-1.5 z-50 text-[13px]">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectionMode(true)
                                        setSelectedIds([])
                                        setShowHeaderMenu(false)
                                    }}
                                    className="w-full text-left px-4 py-1.5 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2.5 cursor-pointer"
                                >
                                    <CheckSquare className="w-3.5 h-3.5" />
                                    Select Messages
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        updateRoomFlag(activeRoomId, 'is_muted')
                                        setShowHeaderMenu(false)
                                    }}
                                    className="w-full text-left px-4 py-1.5 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2.5 cursor-pointer"
                                >
                                    <BellOff className="w-3.5 h-3.5" />
                                    {activeRoom?.is_muted ? 'Show Alerts' : 'Hide Alerts'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        clearChat(activeRoomId)
                                        setShowHeaderMenu(false)
                                    }}
                                    className="w-full text-left px-4 py-1.5 hover:bg-[#ff3b30] hover:text-white text-[#ff3b30] flex items-center gap-2.5 cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete Conversation
                                </button>
                                {activeRoom?.other_user_id && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            toggleBlockUser(activeRoom.other_user_id!)
                                            setShowHeaderMenu(false)
                                        }}
                                        className="w-full text-left px-4 py-1.5 hover:bg-[#ff3b30] hover:text-white text-[#ff3b30] cursor-pointer"
                                    >
                                        {isBlocked ? 'Unblock Caller' : 'Block Caller'}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </header>

                {/* In-Chat Search Bar */}
                {isSearchOpen && (
                    <div className="px-4 py-2 bg-[var(--im-panel-header)] im-vibrancy border-b border-[var(--im-border)] flex items-center gap-2 z-20">
                        <Search className="w-4 h-4 text-[var(--im-text-secondary)]" />
                        <input
                            type="search"
                            value={inChatQuery}
                            onChange={(e) => {
                                setInChatQuery(e.target.value)
                                setActiveMatchIdx(0)
                            }}
                            placeholder="Find in conversation..."
                            className="flex-1 bg-transparent text-sm focus:outline-none"
                            autoFocus
                        />
                        {searchMatches.length > 0 && (
                            <span className="text-xs text-[var(--im-text-secondary)]">
                                {activeMatchIdx + 1} of {searchMatches.length}
                            </span>
                        )}
                        <button
                            type="button"
                            aria-label="Previous match"
                            disabled={searchMatches.length === 0}
                            onClick={() => {
                                const next = (activeMatchIdx - 1 + searchMatches.length) % searchMatches.length
                                setActiveMatchIdx(next)
                                scrollToMessage(searchMatches[next])
                            }}
                            className="p-1 rounded hover:bg-[var(--im-hover)] disabled:opacity-30 cursor-pointer"
                        >
                            <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            aria-label="Next match"
                            disabled={searchMatches.length === 0}
                            onClick={() => {
                                const next = (activeMatchIdx + 1) % searchMatches.length
                                setActiveMatchIdx(next)
                                scrollToMessage(searchMatches[next])
                            }}
                            className="p-1 rounded hover:bg-[var(--im-hover)] disabled:opacity-30 cursor-pointer"
                        >
                            <ChevronDown className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            aria-label="Close search"
                            onClick={() => {
                                setIsSearchOpen(false)
                                setInChatQuery('')
                            }}
                            className="p-1 rounded hover:bg-[var(--im-hover)] cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* Pinned Message Banner */}
                {pinnedMessage && (
                    <div className="px-4 py-2 bg-[var(--im-panel-header)] im-vibrancy border-b border-[var(--im-border)] flex items-center justify-between gap-3 z-20">
                        <button
                            type="button"
                            onClick={() => scrollToMessage(pinnedMessage.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                            <Pin className="w-3.5 h-3.5 text-[var(--im-accent)] shrink-0" />
                            <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-[var(--im-accent)]">Pinned</div>
                                <div className="text-xs text-[var(--im-text-secondary)] truncate">
                                    {pinnedMessage.content}
                                </div>
                            </div>
                        </button>
                        <button
                            type="button"
                            aria-label="Unpin message"
                            onClick={() => togglePinMessage(pinnedMessage.id)}
                            className="p-1 rounded hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}

                {/* Messages Scroll Canvas */}
                <div
                    className={cn(
                        'flex-1 min-h-0 overflow-y-auto custom-scrollbar px-3 md:px-10 py-4 space-y-1',
                        WALLPAPER_CLASS[wallpaper]
                    )}
                >
                    <div className="max-w-3xl mx-auto space-y-0.5">
                        <div className="flex justify-center my-2">
                            <span className="text-[11px] font-medium text-[var(--im-text-secondary)]">
                                forreal
                            </span>
                        </div>

                        {messages.map((msg, idx) => {
                            const prev = idx > 0 ? messages[idx - 1] : null
                            const next = idx < messages.length - 1 ? messages[idx + 1] : null
                            const showDateDivider =
                                !prev || !isSameDay(new Date(prev.created_at), new Date(msg.created_at))
                            const showTail =
                                !next ||
                                next.sender_id !== msg.sender_id ||
                                !isSameDay(new Date(next.created_at), new Date(msg.created_at))
                            const repliedMessage = msg.reply_to_id
                                ? messages.find((m) => m.id === msg.reply_to_id) || null
                                : null

                            return (
                                <React.Fragment key={msg.id}>
                                    {showDateDivider && (
                                        <div className="flex justify-center py-3">
                                            <span className="text-[11px] font-medium text-[var(--im-text-secondary)]">
                                                {formatDateDivider(msg.created_at)}
                                            </span>
                                        </div>
                                    )}
                                    <MessageBubble
                                        message={msg}
                                        isOutgoing={msg.sender_id === currentUser?.id}
                                        isGroup={activeRoom?.type === 'group'}
                                        showTail={showTail}
                                        isLastOutgoing={msg.id === lastOutgoingId}
                                        isPinned={activeRoom?.pinned_message_id === msg.id}
                                        currentUserId={currentUser?.id}
                                        repliedMessage={repliedMessage}
                                        selectionMode={selectionMode}
                                        isSelected={selectedIds.includes(msg.id)}
                                        isSearchMatch={searchMatches[activeMatchIdx] === msg.id}
                                        onToggleSelect={(id) =>
                                            setSelectedIds((prev) =>
                                                prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
                                            )
                                        }
                                        onAction={handleMessageAction}
                                        onImageClick={(url) => {
                                            setLightboxUrl(url)
                                            lightboxDialogRef.current?.showModal()
                                        }}
                                        onQuoteClick={scrollToMessage}
                                        onVotePoll={votePoll}
                                    />
                                </React.Fragment>
                            )
                        })}

                        {/* Classic iMessage 3-dot Typing Indicator Bubble */}
                        <AnimatePresence>
                            {typingRooms[activeRoomId] && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                    className="flex justify-start px-2 pt-1.5"
                                >
                                    <div className="relative px-4 py-3 rounded-[20px] rounded-bl-[6px] bg-[var(--im-incoming)] flex items-center gap-1.5">
                                        <span className="im-typing-dot" />
                                        <span className="im-typing-dot" />
                                        <span className="im-typing-dot" />
                                        <svg
                                            aria-hidden="true"
                                            viewBox="0 0 12 16"
                                            className="absolute bottom-0 -left-1.5 w-3 h-4 text-[var(--im-incoming)] -scale-x-100 pointer-events-none"
                                        >
                                            <path
                                                fill="currentColor"
                                                d="M0 16c4.5 0 8.2-2.2 10.2-5.7C8.2 12 4.5 13 0 10V16z"
                                            />
                                        </svg>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Multi-Select Toolbar OR Apple Capsule Composer */}
                {selectionMode ? (
                    <div className="px-5 py-3 bg-[var(--im-panel-header)] im-vibrancy border-t border-[var(--im-border)] flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                aria-label="Cancel selection"
                                onClick={() => {
                                    setSelectionMode(false)
                                    setSelectedIds([])
                                }}
                                className="text-sm font-medium text-[var(--im-accent)] cursor-pointer"
                            >
                                Done
                            </button>
                            <span className="text-sm font-semibold">{selectedIds.length} Selected</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={selectedIds.length === 0}
                                onClick={() => selectedIds.forEach((id) => toggleStarMessage(id))}
                                className="p-2 rounded-full hover:bg-[var(--im-hover)] disabled:opacity-30 cursor-pointer"
                                title="Save selected"
                            >
                                <Star className="w-4.5 h-4.5" />
                            </button>
                            <button
                                type="button"
                                disabled={selectedIds.length === 0}
                                onClick={() => {
                                    setForwardIds(selectedIds)
                                    setForwardTargets([])
                                    forwardDialogRef.current?.showModal()
                                }}
                                className="p-2 rounded-full hover:bg-[var(--im-hover)] disabled:opacity-30 cursor-pointer"
                                title="Forward selected"
                            >
                                <ArrowUp className="w-4.5 h-4.5 rotate-45" />
                            </button>
                            <button
                                type="button"
                                disabled={selectedIds.length === 0}
                                onClick={() => {
                                    selectedIds.forEach((id) => deleteMessage(id, 'for_me'))
                                    setSelectionMode(false)
                                    setSelectedIds([])
                                }}
                                className="p-2 rounded-full hover:bg-[#ff3b30]/10 text-[#ff3b30] disabled:opacity-30 cursor-pointer"
                                title="Delete selected"
                            >
                                <Trash2 className="w-4.5 h-4.5" />
                            </button>
                        </div>
                    </div>
                ) : isBlocked ? (
                    <div className="px-4 py-3 bg-[var(--im-panel-header)] im-vibrancy border-t border-[var(--im-border)] text-center text-xs text-[var(--im-text-secondary)]">
                        You blocked this contact.{' '}
                        <button
                            type="button"
                            onClick={() => activeRoom?.other_user_id && toggleBlockUser(activeRoom.other_user_id)}
                            className="text-[var(--im-accent)] font-semibold hover:underline cursor-pointer"
                        >
                            Unblock
                        </button>
                    </div>
                ) : (
                    <div className="bg-[var(--im-panel-header)] im-vibrancy border-t border-[var(--im-border)] px-3 md:px-4 py-2.5 relative shrink-0">
                        {(replyingTo || editingMsg) && (
                            <div className="mb-2 px-3 py-1.5 rounded-2xl bg-[var(--im-panel-solid)] border border-[var(--im-border)] flex items-center justify-between gap-3">
                                <div className="min-w-0 border-l-[3px] border-[var(--im-accent)] pl-2.5">
                                    <div className="text-[11px] font-semibold text-[var(--im-accent)]">
                                        {editingMsg
                                            ? 'Editing Message'
                                            : `Replying to ${
                                                  replyingTo?.sender_id === currentUser?.id
                                                      ? 'yourself'
                                                      : replyingTo?.sender_name || activeRoom?.name
                                              }`}
                                    </div>
                                    <div className="text-xs text-[var(--im-text-secondary)] truncate">
                                        {(editingMsg || replyingTo)?.content}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Cancel reply or edit"
                                    onClick={() => {
                                        setReplyingTo(null)
                                        setEditingMsg(null)
                                        setNewMessage('')
                                    }}
                                    className="p-1 rounded-full hover:bg-[var(--im-hover)] cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}

                        {showEmojiPicker && (
                            <motion.div
                                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                className="absolute bottom-16 right-14 p-3 rounded-2xl bg-[var(--im-panel-solid)] im-vibrancy border border-[var(--im-border)] shadow-2xl grid grid-cols-6 gap-1.5 z-40"
                            >
                                {EMOJIS.map((em) => (
                                    <button
                                        key={em}
                                        type="button"
                                        onClick={() => setNewMessage((prev) => prev + em)}
                                        className="p-1.5 rounded-lg hover:bg-[var(--im-hover)] text-xl cursor-pointer"
                                    >
                                        {em}
                                    </button>
                                ))}
                            </motion.div>
                        )}

                        {showAttachMenu && (
                            <motion.div
                                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                className="absolute bottom-16 left-4 w-48 rounded-2xl bg-[var(--im-panel-solid)] im-vibrancy border border-[var(--im-border)] shadow-2xl py-1.5 z-40 text-[13px]"
                            >
                                <button
                                    type="button"
                                    onClick={() => mediaInputRef.current?.click()}
                                    className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2.5 cursor-pointer"
                                >
                                    <ImageIcon className="w-4 h-4" />
                                    Photos & Videos
                                </button>
                                <button
                                    type="button"
                                    onClick={() => docInputRef.current?.click()}
                                    className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2.5 cursor-pointer"
                                >
                                    <FileText className="w-4 h-4" />
                                    Files
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAttachMenu(false)
                                        pollDialogRef.current?.showModal()
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2.5 cursor-pointer"
                                >
                                    <BarChart2 className="w-4 h-4" />
                                    Poll
                                </button>
                            </motion.div>
                        )}

                        <input
                            ref={mediaInputRef}
                            type="file"
                            accept="image/*,video/*"
                            className="hidden"
                            onChange={handleMediaUpload}
                        />
                        <input
                            ref={docInputRef}
                            type="file"
                            className="hidden"
                            onChange={handleDocUpload}
                        />

                        {isRecording ? (
                            <div className="flex items-center justify-between gap-3 py-1 px-2">
                                <button
                                    type="button"
                                    aria-label="Discard audio message"
                                    onClick={() => finishRecording(false)}
                                    className="p-2 rounded-full text-[#ff3b30] hover:bg-[#ff3b30]/10 cursor-pointer"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <div className="flex items-center gap-2 text-sm font-medium">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff3b30] animate-pulse" />
                                    <span>
                                        Audio {Math.floor(recordSeconds / 60)}:
                                        {String(recordSeconds % 60).padStart(2, '0')}
                                    </span>
                                </div>
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    type="button"
                                    aria-label="Send audio message"
                                    onClick={() => finishRecording(true)}
                                    className="w-8 h-8 rounded-full bg-[var(--im-accent)] text-white flex items-center justify-center cursor-pointer"
                                >
                                    <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                                </motion.button>
                            </div>
                        ) : (
                            <form onSubmit={handleSend} className="flex items-center gap-2">
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    type="button"
                                    aria-label="Apps and attachments"
                                    onClick={() => {
                                        setShowAttachMenu(!showAttachMenu)
                                        setShowEmojiPicker(false)
                                    }}
                                    className="w-8 h-8 rounded-full bg-[var(--im-search-bg)] text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                >
                                    <Plus className="w-4.5 h-4.5" strokeWidth={2} />
                                </motion.button>

                                <div className="flex-1 min-w-0 flex items-center rounded-full bg-[var(--im-input-bg)] border border-[var(--im-border)] pl-4 pr-1.5 py-1 focus-within:ring-2 focus-within:ring-[var(--im-accent)]/35">
                                    <input
                                        ref={composerRef}
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => {
                                            setNewMessage(e.target.value)
                                            sendTyping()
                                        }}
                                        placeholder="Message"
                                        className="flex-1 min-w-0 bg-transparent text-[14px] text-[var(--im-text-primary)] placeholder-[var(--im-text-secondary)] focus:outline-none py-1"
                                    />

                                    <button
                                        type="button"
                                        aria-label="Emoji"
                                        onClick={() => {
                                            setShowEmojiPicker(!showEmojiPicker)
                                            setShowAttachMenu(false)
                                        }}
                                        className="p-1.5 rounded-full text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)] cursor-pointer mr-1"
                                    >
                                        <Smile className="w-4.5 h-4.5" strokeWidth={1.8} />
                                    </button>

                                    <AnimatePresence mode="wait" initial={false}>
                                        {newMessage.trim() ? (
                                            <motion.button
                                                key="send-btn"
                                                initial={{ scale: 0.7, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                exit={{ scale: 0.7, opacity: 0 }}
                                                whileTap={{ scale: 0.88 }}
                                                transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                                                type="submit"
                                                aria-label="Send message"
                                                className="w-7 h-7 rounded-full bg-[var(--im-accent)] hover:bg-[var(--im-accent-hover)] text-white flex items-center justify-center shrink-0 cursor-pointer"
                                            >
                                                <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                                            </motion.button>
                                        ) : (
                                            <motion.button
                                                key="mic-btn"
                                                initial={{ scale: 0.8, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                exit={{ scale: 0.8, opacity: 0 }}
                                                whileTap={{ scale: 0.9 }}
                                                type="button"
                                                aria-label="Record audio message"
                                                onClick={startRecording}
                                                className="w-7 h-7 rounded-full text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
                                            >
                                                <Mic className="w-4.5 h-4.5" strokeWidth={1.8} />
                                            </motion.button>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </form>
                        )}
                    </div>
                )}
            </div>

            <CoachPanel
                isOpen={isCoachOpen}
                onClose={() => setCoachOpen(false)}
                loading={isAnalyzing}
                error={analysisError}
                insights={coachInsights}
                onSuggestionClick={(text) => {
                    setNewMessage(text)
                    composerRef.current?.focus()
                }}
                onSuggestionSend={async (text) => {
                    await sendMessage(text, 'text')
                }}
                onRefresh={(prompt, style) => handleAnalyze(undefined, prompt, style)}
                mode={coachMode}
                onModeChange={(mode) => {
                    if (activeRoomId && mode) {
                        setRoomMode(activeRoomId, mode)
                        handleAnalyze(mode)
                    }
                }}
                stylePreset={coachStyle}
                onStyleChange={(style) => {
                    if (activeRoomId) {
                        setCoachStyle(activeRoomId, style)
                        handleAnalyze(undefined, undefined, style)
                    }
                }}
            />

            {/* Image Lightbox Modal */}
            <dialog
                ref={lightboxDialogRef}
                closedby="any"
                aria-label="Image preview"
                className="m-auto max-w-3xl bg-transparent p-0 border-0"
            >
                {lightboxUrl && (
                    <div className="relative bg-black rounded-2xl overflow-hidden border border-white/15">
                        <button
                            type="button"
                            aria-label="Close preview"
                            onClick={() => lightboxDialogRef.current?.close()}
                            className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <img
                            src={lightboxUrl}
                            alt="Full preview"
                            className="max-h-[80dvh] w-auto object-contain mx-auto"
                        />
                    </div>
                )}
            </dialog>

            {/* Forward Modal */}
            <dialog
                ref={forwardDialogRef}
                closedby="any"
                aria-labelledby="forward-title"
                className="m-auto w-full max-w-sm rounded-2xl bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] border border-[var(--im-border)] shadow-2xl p-0"
            >
                <div className="px-5 py-3.5 border-b border-[var(--im-border)] flex items-center justify-between">
                    <h2 id="forward-title" className="font-semibold text-[15px]">
                        Forward To
                    </h2>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={() => forwardDialogRef.current?.close()}
                        className="p-1 rounded-full hover:bg-[var(--im-hover)] cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <ul className="max-h-64 overflow-y-auto p-2 space-y-1">
                    {rooms.map((rm) => {
                        const checked = forwardTargets.includes(rm.id)
                        return (
                            <li key={rm.id}>
                                <label className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--im-hover)] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                            setForwardTargets((prev) =>
                                                prev.includes(rm.id)
                                                    ? prev.filter((i) => i !== rm.id)
                                                    : [...prev, rm.id]
                                            )
                                        }
                                        className="w-4 h-4"
                                    />
                                    <img
                                        src={rm.image_url}
                                        alt={rm.name}
                                        className="w-9 h-9 rounded-full object-cover"
                                    />
                                    <span className="text-sm font-medium truncate">{rm.name}</span>
                                </label>
                            </li>
                        )
                    })}
                </ul>
                <div className="p-3 border-t border-[var(--im-border)] flex justify-end">
                    <button
                        type="button"
                        disabled={forwardTargets.length === 0}
                        onClick={async () => {
                            await forwardMessages(forwardIds, forwardTargets)
                            setSelectionMode(false)
                            setSelectedIds([])
                            forwardDialogRef.current?.close()
                        }}
                        className="px-4 py-2 rounded-xl bg-[var(--im-accent)] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
                    >
                        Send ({forwardTargets.length})
                    </button>
                </div>
            </dialog>

            {/* Delete / Unsend Confirmation Modal */}
            <dialog
                ref={deleteDialogRef}
                closedby="any"
                aria-labelledby="delete-title"
                className="m-auto w-full max-w-xs rounded-2xl bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] border border-[var(--im-border)] shadow-2xl p-5"
            >
                <h2 id="delete-title" className="font-semibold text-base mb-1.5 text-center">
                    Remove Message?
                </h2>
                <p className="text-xs text-[var(--im-text-secondary)] mb-4 text-center">
                    Undo Send removes the message for everyone in the conversation.
                </p>
                <div className="flex flex-col gap-2">
                    {deleteTargetId &&
                        messages.find((m) => m.id === deleteTargetId)?.sender_id === currentUser?.id && (
                            <button
                                type="button"
                                onClick={() => {
                                    deleteMessage(deleteTargetId, 'for_everyone')
                                    deleteDialogRef.current?.close()
                                }}
                                className="w-full py-2.5 rounded-xl bg-[#ff3b30]/15 text-[#ff3b30] font-semibold text-sm hover:bg-[#ff3b30]/25 cursor-pointer"
                            >
                                Undo Send
                            </button>
                        )}
                    <button
                        type="button"
                        onClick={() => {
                            if (deleteTargetId) deleteMessage(deleteTargetId, 'for_me')
                            deleteDialogRef.current?.close()
                        }}
                        className="w-full py-2.5 rounded-xl bg-[var(--im-hover)] font-semibold text-sm cursor-pointer"
                    >
                        Delete for Me
                    </button>
                    <button
                        type="button"
                        autoFocus
                        onClick={() => deleteDialogRef.current?.close()}
                        className="w-full py-2 rounded-xl text-xs font-medium text-[var(--im-accent)] hover:bg-[var(--im-hover)] cursor-pointer"
                    >
                        Cancel
                    </button>
                </div>
            </dialog>

            {/* Message Details Modal */}
            <dialog
                ref={infoDialogRef}
                closedby="any"
                aria-labelledby="msg-info-title"
                className="m-auto w-full max-w-xs rounded-2xl bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] border border-[var(--im-border)] shadow-2xl p-5"
            >
                <div className="flex items-center justify-between mb-3">
                    <h2 id="msg-info-title" className="font-semibold text-base">
                        Details
                    </h2>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={() => infoDialogRef.current?.close()}
                        className="p-1 rounded-full hover:bg-[var(--im-hover)] cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                {infoMsg && (
                    <div className="space-y-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-[var(--im-search-bg)] text-sm">
                            {infoMsg.content}
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--im-border)]">
                            <span className="text-[var(--im-text-secondary)]">Sent</span>
                            <span>{format(new Date(infoMsg.created_at), 'MMM d, h:mm:ss a')}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--im-border)]">
                            <span className="text-[var(--im-text-secondary)]">Receipt</span>
                            <span className="capitalize font-medium text-[var(--im-accent)]">
                                {infoMsg.status}
                            </span>
                        </div>
                        {infoMsg.edited_at && (
                            <div className="flex justify-between py-1">
                                <span className="text-[var(--im-text-secondary)]">Edited</span>
                                <span>{format(new Date(infoMsg.edited_at), 'MMM d, h:mm a')}</span>
                            </div>
                        )}
                    </div>
                )}
            </dialog>

            {/* Create Poll Modal */}
            <dialog
                ref={pollDialogRef}
                closedby="any"
                aria-labelledby="poll-title"
                className="m-auto w-full max-w-sm rounded-2xl bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] border border-[var(--im-border)] shadow-2xl p-5"
            >
                <form onSubmit={handleCreatePoll} className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 id="poll-title" className="font-semibold text-base">
                            New Poll
                        </h2>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => pollDialogRef.current?.close()}
                            className="p-1 rounded-full hover:bg-[var(--im-hover)] cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <input
                        type="text"
                        required
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="Question"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm"
                        autoFocus
                    />
                    <div className="space-y-2">
                        {pollOptions.map((opt, idx) => (
                            <input
                                key={idx}
                                type="text"
                                value={opt}
                                onChange={(e) =>
                                    setPollOptions((prev) =>
                                        prev.map((v, i) => (i === idx ? e.target.value : v))
                                    )
                                }
                                placeholder={`Option ${idx + 1}`}
                                className="w-full px-3 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm"
                            />
                        ))}
                    </div>
                    {pollOptions.length < 5 && (
                        <button
                            type="button"
                            onClick={() => setPollOptions((prev) => [...prev, ''])}
                            className="text-xs font-medium text-[var(--im-accent)] flex items-center gap-1 cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add Option
                        </button>
                    )}
                    <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[var(--im-accent)] text-white font-semibold text-sm cursor-pointer"
                    >
                        Send Poll
                    </button>
                </form>
            </dialog>
        </div>
    )
}
