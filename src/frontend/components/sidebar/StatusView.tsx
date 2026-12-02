"use client"

import React, { useEffect, useRef, useState } from 'react'
import { Eye, ImagePlus, Plus, Send, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useChat } from '@/logic/hooks/useChat'
import type { StatusUpdate } from '@/logic/types'

const BG_COLORS = ['#075e54', '#128c7e', '#1e3a8a', '#6d28d9', '#be185d', '#b45309']

export function StatusView() {
    const {
        currentUser,
        statuses,
        postStatus,
        markStatusViewed,
        uploadMedia,
        createPrivateRoom,
        sendMessage,
        setActiveRoomId,
        setActiveNavTab,
    } = useChat()

    const [viewingStatus, setViewingStatus] = useState<StatusUpdate | null>(null)
    const [replyText, setReplyText] = useState('')
    const [newStatusText, setNewStatusText] = useState('')
    const [newStatusColor, setNewStatusColor] = useState(BG_COLORS[0])
    const [newStatusImage, setNewStatusImage] = useState<string | null>(null)
    const [isPosting, setIsPosting] = useState(false)

    const createDialogRef = useRef<HTMLDialogElement>(null)
    const viewDialogRef = useRef<HTMLDialogElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [now] = useState(() => Date.now())
    const activeStatuses = statuses.filter((s) => new Date(s.expires_at).getTime() > now)
    const myStatuses = activeStatuses.filter((s) => s.user_id === currentUser?.id)
    const contactStatuses = activeStatuses.filter((s) => s.user_id !== currentUser?.id)

    const openStatus = (st: StatusUpdate) => {
        setViewingStatus(st)
        markStatusViewed(st.id)
        viewDialogRef.current?.showModal()
    }

    const closeViewer = () => {
        viewDialogRef.current?.close()
        setViewingStatus(null)
    }

    useEffect(() => {
        if (!viewingStatus) return
        const timer = setTimeout(() => {
            closeViewer()
        }, 6500)
        return () => clearTimeout(timer)
    }, [viewingStatus])

    const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const url = await uploadMedia(file)
        setNewStatusImage(url)
    }

    const handlePostStatus = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newStatusText.trim() && !newStatusImage) return
        setIsPosting(true)
        if (newStatusImage) {
            await postStatus(newStatusImage, 'image', newStatusColor, newStatusText.trim() || undefined)
        } else {
            await postStatus(newStatusText.trim(), 'text', newStatusColor)
        }
        setNewStatusText('')
        setNewStatusImage(null)
        setIsPosting(false)
        createDialogRef.current?.close()
    }

    const handleReplyToStatus = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!replyText.trim() || !viewingStatus) return
        const roomId = await createPrivateRoom(viewingStatus.user_id)
        if (roomId) {
            await sendMessage(`Replying to your status ("${viewingStatus.type === 'text' ? viewingStatus.content : 'Photo'}"): ${replyText.trim()}`, 'text', {
                targetRoomId: roomId,
            })
            setReplyText('')
            closeViewer()
            setActiveRoomId(roomId)
            setActiveNavTab('chats')
        }
    }

    return (
        <div className="flex flex-col h-full bg-[var(--wa-panel-bg)]">
            <header className="px-5 py-4 bg-[var(--wa-panel-header)] border-b border-[var(--wa-border)] flex items-center justify-between shrink-0">
                <h1 className="text-xl font-bold text-[var(--wa-text-primary)]">Status</h1>
                <button
                    type="button"
                    aria-label="Add status update"
                    onClick={() => createDialogRef.current?.showModal()}
                    className="p-2 rounded-full bg-[var(--wa-accent)] text-[#111b21] hover:bg-[var(--wa-accent-hover)] transition-colors cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-4">
                {/* My Status */}
                <button
                    type="button"
                    onClick={() =>
                        myStatuses.length > 0
                            ? openStatus(myStatuses[0])
                            : createDialogRef.current?.showModal()
                    }
                    className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[var(--wa-hover)] transition-colors text-left cursor-pointer"
                >
                    <div className="relative">
                        <img
                            src={
                                currentUser?.avatar_url ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser?.username}`
                            }
                            alt="My status"
                            className={`w-12 h-12 rounded-full object-cover ${
                                myStatuses.length > 0 ? 'ring-2 ring-[var(--wa-accent)] ring-offset-2 ring-offset-[var(--wa-panel-bg)]' : ''
                            }`}
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[var(--wa-accent)] text-[#111b21] flex items-center justify-center border-2 border-[var(--wa-panel-bg)]">
                            <Plus className="w-3 h-3" />
                        </span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-[var(--wa-text-primary)]">My status</div>
                        <div className="text-xs text-[var(--wa-text-secondary)] truncate">
                            {myStatuses.length > 0
                                ? `${myStatuses.length} update${myStatuses.length > 1 ? 's' : ''} • ${formatDistanceToNow(new Date(myStatuses[0].created_at), { addSuffix: true })}`
                                : 'Tap to add status update'}
                        </div>
                    </div>
                </button>

                {/* Recent Updates */}
                <div>
                    <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--wa-accent)]">
                        Recent updates
                    </div>
                    {contactStatuses.length === 0 ? (
                        <p className="px-2.5 py-4 text-xs text-[var(--wa-text-secondary)]">
                            No recent status updates from your contacts.
                        </p>
                    ) : (
                        <div className="space-y-1">
                            {contactStatuses.map((st) => {
                                const isViewed = currentUser ? st.viewed_by.includes(currentUser.id) : false
                                return (
                                    <button
                                        key={st.id}
                                        type="button"
                                        onClick={() => openStatus(st)}
                                        className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[var(--wa-hover)] transition-colors text-left cursor-pointer"
                                    >
                                        <img
                                            src={st.avatar_url}
                                            alt={st.username}
                                            className={`w-12 h-12 rounded-full object-cover ring-2 ring-offset-2 ring-offset-[var(--wa-panel-bg)] ${
                                                isViewed ? 'ring-[var(--wa-text-secondary)]/40' : 'ring-[var(--wa-accent)]'
                                            }`}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="font-semibold text-sm text-[var(--wa-text-primary)]">
                                                {st.username}
                                            </div>
                                            <div className="text-xs text-[var(--wa-text-secondary)]">
                                                {formatDistanceToNow(new Date(st.created_at), { addSuffix: true })}
                                            </div>
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Post Status Modal */}
            <dialog
                ref={createDialogRef}
                closedby="any"
                aria-labelledby="create-status-title"
                className="m-auto w-full max-w-md rounded-2xl bg-[var(--wa-panel-bg)] text-[var(--wa-text-primary)] border border-[var(--wa-border)] shadow-2xl p-0"
            >
                <form onSubmit={handlePostStatus} className="flex flex-col">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--wa-border)] bg-[var(--wa-panel-header)]">
                        <h2 id="create-status-title" className="font-semibold text-base">
                            New Status Update
                        </h2>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => createDialogRef.current?.close()}
                            className="p-1.5 rounded-full hover:bg-[var(--wa-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div
                        className="p-6 min-h-[220px] flex flex-col items-center justify-center gap-3 text-white relative"
                        style={{ backgroundColor: newStatusImage ? '#0b141a' : newStatusColor }}
                    >
                        {newStatusImage ? (
                            <div className="relative w-full flex flex-col items-center gap-2">
                                <img
                                    src={newStatusImage}
                                    alt="Status preview"
                                    className="max-h-48 rounded-xl object-contain"
                                />
                                <button
                                    type="button"
                                    onClick={() => setNewStatusImage(null)}
                                    className="text-xs underline text-white/80 cursor-pointer"
                                >
                                    Remove image
                                </button>
                            </div>
                        ) : null}
                        <textarea
                            value={newStatusText}
                            onChange={(e) => setNewStatusText(e.target.value)}
                            placeholder={newStatusImage ? 'Add a caption...' : 'Type a status...'}
                            rows={newStatusImage ? 2 : 3}
                            className="w-full bg-transparent text-center text-lg font-medium placeholder-white/60 focus:outline-none resize-none"
                            autoFocus
                        />
                    </div>

                    <div className="px-5 py-3 flex items-center justify-between border-t border-[var(--wa-border)]">
                        <div className="flex items-center gap-2">
                            {BG_COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    aria-label={`Background color ${color}`}
                                    onClick={() => setNewStatusColor(color)}
                                    className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                                        newStatusColor === color ? 'border-white scale-110' : 'border-transparent'
                                    }`}
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                            <button
                                type="button"
                                aria-label="Attach status image"
                                onClick={() => fileInputRef.current?.click()}
                                className="ml-2 p-1.5 rounded-full hover:bg-[var(--wa-hover)] text-[var(--wa-text-secondary)] cursor-pointer"
                            >
                                <ImagePlus className="w-4 h-4" />
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImagePick}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isPosting || (!newStatusText.trim() && !newStatusImage)}
                            className="px-4 py-2 rounded-full bg-[var(--wa-accent)] text-[#111b21] font-semibold text-sm disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                        >
                            <Send className="w-4 h-4" />
                            Post
                        </button>
                    </div>
                </form>
            </dialog>

            {/* View Status Story Dialog */}
            <dialog
                ref={viewDialogRef}
                closedby="any"
                aria-label={viewingStatus ? `Status from ${viewingStatus.username}` : 'Status viewer'}
                onClose={() => setViewingStatus(null)}
                className="m-auto w-full max-w-md rounded-2xl bg-[#0b141a] text-white border border-white/10 shadow-2xl p-0 overflow-hidden"
            >
                {viewingStatus && (
                    <div
                        className="flex flex-col h-[520px] relative"
                        style={{
                            backgroundColor:
                                viewingStatus.type === 'text'
                                    ? viewingStatus.background_color || '#075e54'
                                    : '#0b141a',
                        }}
                    >
                        {/* Progress bar */}
                        <div className="p-3 bg-gradient-to-b from-black/60 to-transparent">
                            <div className="w-full h-1 bg-white/25 rounded-full overflow-hidden mb-3">
                                <div className="h-full bg-white w-full animate-pulse" />
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <img
                                        src={viewingStatus.avatar_url}
                                        alt={viewingStatus.username}
                                        className="w-9 h-9 rounded-full object-cover"
                                    />
                                    <div>
                                        <div className="text-sm font-semibold">{viewingStatus.username}</div>
                                        <div className="text-[11px] text-white/70">
                                            {formatDistanceToNow(new Date(viewingStatus.created_at), {
                                                addSuffix: true,
                                            })}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close status viewer"
                                    onClick={closeViewer}
                                    className="p-2 rounded-full hover:bg-white/15 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                            {viewingStatus.type === 'image' ? (
                                <>
                                    <img
                                        src={viewingStatus.content}
                                        alt={viewingStatus.caption || 'Status photo'}
                                        className="max-h-72 rounded-xl object-contain"
                                    />
                                    {viewingStatus.caption && (
                                        <p className="mt-4 text-sm text-white/90">{viewingStatus.caption}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-xl font-semibold leading-relaxed">{viewingStatus.content}</p>
                            )}
                        </div>

                        {/* Footer: Views or Reply */}
                        <div className="p-4 bg-gradient-to-t from-black/70 to-transparent">
                            {viewingStatus.user_id === currentUser?.id ? (
                                <div className="flex items-center justify-center gap-2 text-xs text-white/80">
                                    <Eye className="w-4 h-4" />
                                    <span>{viewingStatus.viewed_by.length} views</span>
                                </div>
                            ) : (
                                <form onSubmit={handleReplyToStatus} className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Reply to status..."
                                        className="flex-1 px-4 py-2 rounded-full bg-white/15 text-sm text-white placeholder-white/60 focus:outline-none"
                                    />
                                    <button
                                        type="submit"
                                        aria-label="Send reply"
                                        className="p-2.5 rounded-full bg-[#00a884] text-[#111b21] cursor-pointer"
                                    >
                                        <Send className="w-4 h-4" />
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </dialog>
        </div>
    )
}
