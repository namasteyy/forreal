"use client"

import React, { useMemo, useRef, useState } from 'react'
import {
    Archive,
    BellOff,
    Check,
    ChevronDown,
    ChevronRight,
    MoreHorizontal,
    Pin,
    Search,
    SquarePen,
    Trash2,
    Users,
    X,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { format, isToday, isYesterday } from 'date-fns'
import { useChat } from '@/logic/hooks/useChat'
import { cn } from '@/logic/utils'
import type { ChatFilter, Room, UserProfile } from '@/logic/types'
import { StatusView } from './StatusView'
import { CallsView } from './CallsView'
import { StarredView } from './StarredView'
import { SettingsView } from './SettingsView'

function formatRoomTimestamp(iso?: string) {
    if (!iso) return ''
    const d = new Date(iso)
    if (isToday(d)) return format(d, 'h:mm a')
    if (isYesterday(d)) return 'Yesterday'
    return format(d, 'MM/dd/yy')
}

export function Sidebar() {
    const {
        rooms,
        allMessages,
        activeRoomId,
        setActiveRoomId,
        loading,
        searchUsers,
        createPrivateRoom,
        createGroupRoom,
        unreadCounts,
        typingRooms,
        activeNavTab,
        setActiveNavTab,
        chatFilter,
        setChatFilter,
        updateRoomFlag,
        clearChat,
        contacts,
    } = useChat()

    const [searchQuery, setSearchQuery] = useState('')
    const [remoteUsers, setRemoteUsers] = useState<UserProfile[]>([])
    const [openContextRoomId, setOpenContextRoomId] = useState<string | null>(null)
    const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false)

    const [newModalMode, setNewModalMode] = useState<'chat' | 'group'>('chat')
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([])
    const [groupName, setGroupName] = useState('')
    const [groupDescription, setGroupDescription] = useState('')
    const [contactFilter, setContactFilter] = useState('')
    const newDialogRef = useRef<HTMLDialogElement>(null)

    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setRemoteUsers([])
            return
        }
        const timer = setTimeout(async () => {
            const res = await searchUsers(searchQuery)
            setRemoteUsers(res)
        }, 350)
        return () => clearTimeout(timer)
    }, [searchQuery, searchUsers])

    const matchingMessages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        if (!q) return []
        return allMessages
            .filter((m) => !m.deleted_for_everyone && m.type === 'text' && m.content.toLowerCase().includes(q))
            .slice(-15)
            .reverse()
    }, [searchQuery, allMessages])

    if (activeNavTab === 'status') return <StatusView />
    if (activeNavTab === 'calls') return <CallsView />
    if (activeNavTab === 'starred') return <StarredView />
    if (activeNavTab === 'settings') return <SettingsView />

    const isArchivedView = activeNavTab === 'archived'
    const archivedCount = rooms.filter((r) => r.is_archived).length

    const filteredRooms = rooms.filter((room) => {
        if (isArchivedView) {
            if (!room.is_archived) return false
        } else {
            if (room.is_archived) return false
        }

        if (chatFilter === 'unread' && !(unreadCounts[room.id] > 0)) return false
        if (chatFilter === 'groups' && room.type !== 'group') return false
        if (chatFilter === 'favorites' && !room.is_favorite) return false

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase()
            const matchesName = room.name.toLowerCase().includes(q)
            const matchesLast = (room.last_message || '').toLowerCase().includes(q)
            return matchesName || matchesLast
        }
        return true
    })

    const openNewModal = (mode: 'chat' | 'group') => {
        setNewModalMode(mode)
        setSelectedMemberIds([])
        setGroupName('')
        setGroupDescription('')
        setContactFilter('')
        setIsHeaderMenuOpen(false)
        newDialogRef.current?.showModal()
    }

    const handleCreateGroup = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!groupName.trim() || selectedMemberIds.length === 0) return
        const roomId = await createGroupRoom(groupName, selectedMemberIds, groupDescription)
        if (roomId) {
            setActiveRoomId(roomId)
            setActiveNavTab('chats')
            newDialogRef.current?.close()
        }
    }

    const handleStartPrivateChat = async (userId: string) => {
        const roomId = await createPrivateRoom(userId)
        if (roomId) {
            setActiveRoomId(roomId)
            setActiveNavTab('chats')
            setSearchQuery('')
            newDialogRef.current?.close()
        }
    }

    const filterChips: { id: ChatFilter; label: string }[] = [
        { id: 'all', label: 'All' },
        { id: 'unread', label: 'Unread' },
        { id: 'favorites', label: 'Known' },
        { id: 'groups', label: 'Groups' },
    ]

    const modalContacts = contacts.filter((c) =>
        c.username.toLowerCase().includes(contactFilter.toLowerCase())
    )

    return (
        <div className="flex flex-col h-full bg-transparent text-[var(--im-text-primary)] relative select-none">
            {/* macOS Messages Header */}
            <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                    <h1 className="text-[22px] font-bold tracking-[-0.025em]">
                        {isArchivedView ? 'Archived' : 'forreal'}
                    </h1>
                </div>

                <div className="flex items-center gap-1 relative">
                    <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label="New message"
                        title="New Message"
                        onClick={() => openNewModal('chat')}
                        className="p-2 rounded-lg text-[var(--im-accent)] hover:bg-[var(--im-hover)] transition-colors cursor-pointer"
                    >
                        <SquarePen className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </motion.button>

                    <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label="New group"
                        title="New Group"
                        onClick={() => openNewModal('group')}
                        className="p-2 rounded-lg text-[var(--icon-gray)] hover:bg-[var(--im-hover)] transition-colors cursor-pointer"
                    >
                        <Users className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </motion.button>

                    <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label="More options"
                        onClick={() => setIsHeaderMenuOpen(!isHeaderMenuOpen)}
                        className="p-2 rounded-lg text-[var(--icon-gray)] hover:bg-[var(--im-hover)] transition-colors cursor-pointer"
                    >
                        <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </motion.button>

                    {isHeaderMenuOpen && (
                        <div className="absolute right-0 top-10 w-48 rounded-2xl bg-[var(--im-panel-solid)] im-vibrancy border border-[var(--im-border)] shadow-2xl py-1.5 z-50 text-[13px]">
                            <button
                                type="button"
                                onClick={() => openNewModal('group')}
                                className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white transition-colors cursor-pointer"
                            >
                                New Group
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveNavTab('starred')
                                    setIsHeaderMenuOpen(false)
                                }}
                                className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white transition-colors cursor-pointer"
                            >
                                Saved Messages
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveNavTab('settings')
                                    setIsHeaderMenuOpen(false)
                                }}
                                className="w-full text-left px-4 py-2 hover:bg-[var(--im-accent)] hover:text-white transition-colors cursor-pointer"
                            >
                                Settings...
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Apple Search Bar & Filter Pills */}
            <div className="px-3.5 pb-2.5 space-y-2 border-b border-[var(--im-border)]">
                <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--im-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="search"
                        aria-label="Search messages"
                        placeholder="Search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-[10px] bg-[var(--im-search-bg)] text-[13px] text-[var(--im-text-primary)] placeholder-[var(--im-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                    />
                </div>

                {!isArchivedView && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {filterChips.map((chip) => (
                            <button
                                key={chip.id}
                                type="button"
                                onClick={() => setChatFilter(chip.id)}
                                className={cn(
                                    'px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer shrink-0',
                                    chatFilter === chip.id
                                        ? 'bg-[var(--im-accent)] text-white'
                                        : 'bg-[var(--im-search-bg)] text-[var(--im-text-secondary)] hover:text-[var(--im-text-primary)]'
                                )}
                            >
                                {chip.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Archived Shortcut */}
            {!isArchivedView && archivedCount > 0 && !searchQuery && (
                <button
                    type="button"
                    onClick={() => setActiveNavTab('archived')}
                    className="mx-2 mt-1.5 px-3 py-2 rounded-xl flex items-center gap-2.5 hover:bg-[var(--im-hover)] text-left cursor-pointer"
                >
                    <Archive className="w-4 h-4 text-[var(--im-accent)]" />
                    <span className="flex-1 text-[13px] font-medium">Archived</span>
                    <span className="text-xs font-semibold text-[var(--im-text-secondary)]">{archivedCount}</span>
                </button>
            )}

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar py-1.5 px-2 space-y-0.5">
                {loading ? (
                    <div className="flex items-center justify-center py-12 text-xs text-[var(--im-text-secondary)]">
                        Loading messages...
                    </div>
                ) : filteredRooms.length === 0 && matchingMessages.length === 0 && remoteUsers.length === 0 ? (
                    <div className="text-center py-14 px-6 text-[var(--im-text-secondary)]">
                        <p className="text-sm font-medium text-[var(--im-text-primary)]">
                            {isArchivedView ? 'No archived conversations' : 'No conversations'}
                        </p>
                        <p className="text-xs mt-1">Click the compose button to start a new chat.</p>
                    </div>
                ) : (
                    <>
                        <ul className="space-y-0.5">
                            {filteredRooms.map((room: Room) => {
                                const unread = unreadCounts[room.id] || 0
                                const isActive = activeRoomId === room.id
                                const isTyping = typingRooms[room.id]

                                return (
                                    <li key={room.id} className="relative group">
                                        <div
                                            onClick={() => {
                                                setActiveRoomId(room.id)
                                                setOpenContextRoomId(null)
                                            }}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault()
                                                    setActiveRoomId(room.id)
                                                }
                                            }}
                                            className={cn(
                                                'flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl cursor-pointer transition-colors',
                                                isActive
                                                    ? 'bg-[var(--im-accent)] text-white shadow-xs'
                                                    : 'hover:bg-[var(--im-hover)]'
                                            )}
                                        >
                                            {/* Classic Apple Blue Unread Dot on Left */}
                                            <div className="w-2.5 flex items-center justify-center shrink-0">
                                                {unread > 0 && !isActive && (
                                                    <span
                                                        aria-label={`${unread} unread`}
                                                        className="w-2.5 h-2.5 rounded-full bg-[var(--im-accent)]"
                                                    />
                                                )}
                                            </div>

                                            <div className="relative shrink-0">
                                                <img
                                                    src={
                                                        room.image_url ||
                                                        `https://api.dicebear.com/7.x/initials/svg?seed=${room.name}`
                                                    }
                                                    alt={room.name}
                                                    className="w-11 h-11 rounded-full object-cover"
                                                />
                                                {room.type === 'private' && room.is_online && (
                                                    <span
                                                        className={cn(
                                                            'absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[var(--im-green)] border-2',
                                                            isActive
                                                                ? 'border-[var(--im-accent)]'
                                                                : 'border-[var(--im-panel-solid)]'
                                                        )}
                                                    />
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold text-[14px] tracking-[-0.01em] truncate flex items-center gap-1">
                                                        {room.name}
                                                        {room.type === 'group' && (
                                                            <Users
                                                                className={cn(
                                                                    'w-3 h-3 shrink-0',
                                                                    isActive ? 'text-white/80' : 'text-[var(--im-text-secondary)]'
                                                                )}
                                                            />
                                                        )}
                                                    </span>
                                                    <div
                                                        className={cn(
                                                            'flex items-center gap-0.5 text-[11px] shrink-0',
                                                            isActive ? 'text-white/85' : 'text-[var(--im-text-secondary)]'
                                                        )}
                                                    >
                                                        <span>{formatRoomTimestamp(room.last_message_at)}</span>
                                                        <ChevronRight className="w-3 h-3 opacity-60" />
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between gap-2 mt-0.5">
                                                    <p
                                                        className={cn(
                                                            'text-[12.5px] leading-snug line-clamp-1 flex-1',
                                                            isActive ? 'text-white/90' : 'text-[var(--im-text-secondary)]'
                                                        )}
                                                    >
                                                        {isTyping ? 'Typing...' : room.last_message || 'No messages yet'}
                                                    </p>

                                                    <div className="flex items-center gap-1 shrink-0">
                                                        {room.is_muted && (
                                                            <BellOff
                                                                className={cn(
                                                                    'w-3 h-3',
                                                                    isActive ? 'text-white/80' : 'text-[var(--im-text-secondary)]'
                                                                )}
                                                            />
                                                        )}
                                                        {room.is_pinned && (
                                                            <Pin
                                                                className={cn(
                                                                    'w-3 h-3',
                                                                    isActive ? 'text-white/80' : 'text-[var(--im-text-secondary)]'
                                                                )}
                                                            />
                                                        )}
                                                        <button
                                                            type="button"
                                                            aria-label={`Options for ${room.name}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                setOpenContextRoomId(
                                                                    openContextRoomId === room.id ? null : room.id
                                                                )
                                                            }}
                                                            className={cn(
                                                                'opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded transition-opacity cursor-pointer',
                                                                isActive
                                                                    ? 'hover:bg-white/20 text-white'
                                                                    : 'hover:bg-[var(--im-border)] text-[var(--im-text-secondary)]'
                                                            )}
                                                        >
                                                            <ChevronDown className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {openContextRoomId === room.id && (
                                            <div className="absolute right-3 top-12 w-44 rounded-2xl bg-[var(--im-panel-solid)] border border-[var(--im-border)] shadow-2xl py-1.5 z-40 text-[13px]">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateRoomFlag(room.id, 'is_pinned')
                                                        setOpenContextRoomId(null)
                                                    }}
                                                    className="w-full text-left px-3.5 py-1.5 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Pin className="w-3.5 h-3.5" />
                                                    {room.is_pinned ? 'Unpin' : 'Pin'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateRoomFlag(room.id, 'is_muted')
                                                        setOpenContextRoomId(null)
                                                    }}
                                                    className="w-full text-left px-3.5 py-1.5 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2 cursor-pointer"
                                                >
                                                    <BellOff className="w-3.5 h-3.5" />
                                                    {room.is_muted ? 'Show Alerts' : 'Hide Alerts'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateRoomFlag(room.id, 'is_archived')
                                                        setOpenContextRoomId(null)
                                                    }}
                                                    className="w-full text-left px-3.5 py-1.5 hover:bg-[var(--im-accent)] hover:text-white flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Archive className="w-3.5 h-3.5" />
                                                    {room.is_archived ? 'Recover' : 'Archive'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        clearChat(room.id)
                                                        setOpenContextRoomId(null)
                                                    }}
                                                    className="w-full text-left px-3.5 py-1.5 hover:bg-[#ff3b30] hover:text-white text-[#ff3b30] flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    Delete Messages
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>

                        {searchQuery.trim() && matchingMessages.length > 0 && (
                            <div className="mt-2 border-t border-[var(--im-border)] pt-2">
                                <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                                    Messages
                                </div>
                                <ul>
                                    {matchingMessages.map((msg) => {
                                        const room = rooms.find((r) => r.id === msg.room_id)
                                        return (
                                            <li key={msg.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActiveRoomId(msg.room_id)
                                                        setActiveNavTab('chats')
                                                    }}
                                                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--im-hover)] transition-colors cursor-pointer"
                                                >
                                                    <div className="flex justify-between text-xs">
                                                        <span className="font-semibold">{room?.name || 'Chat'}</span>
                                                        <span className="text-[var(--im-text-secondary)]">
                                                            {formatRoomTimestamp(msg.created_at)}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-[var(--im-text-secondary)] truncate mt-0.5">
                                                        {msg.content}
                                                    </p>
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </div>
                        )}

                        {searchQuery.trim() && remoteUsers.length > 0 && (
                            <div className="mt-2 border-t border-[var(--im-border)] pt-2">
                                <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--im-text-secondary)]">
                                    Contacts
                                </div>
                                <ul>
                                    {remoteUsers.map((user) => (
                                        <li key={user.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleStartPrivateChat(user.id)}
                                                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--im-hover)] text-left cursor-pointer"
                                            >
                                                <img
                                                    src={user.avatar_url}
                                                    alt={user.username}
                                                    className="w-9 h-9 rounded-full object-cover"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium truncate">{user.username}</div>
                                                    <div className="text-xs text-[var(--im-text-secondary)] truncate">
                                                        {user.status}
                                                    </div>
                                                </div>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* New Message / Group Modal */}
            <dialog
                ref={newDialogRef}
                closedby="any"
                aria-labelledby="new-chat-modal-title"
                className="m-auto w-full max-w-md rounded-2xl bg-[var(--im-panel-solid)] text-[var(--im-text-primary)] border border-[var(--im-border)] shadow-2xl p-0"
            >
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--im-border)]">
                    <h2 id="new-chat-modal-title" className="font-semibold text-[15px]">
                        {newModalMode === 'group' ? 'New Group' : 'New Chat'}
                    </h2>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={() => newDialogRef.current?.close()}
                        className="p-1.5 rounded-full hover:bg-[var(--im-hover)] text-[var(--im-text-secondary)] cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-4 space-y-3">
                    {newModalMode === 'group' && (
                        <form id="create-group-form" onSubmit={handleCreateGroup} className="space-y-2.5">
                            <input
                                type="text"
                                required
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                placeholder="Group Name"
                                className="w-full px-3.5 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--im-accent)]/40"
                                autoFocus
                            />
                            <input
                                type="text"
                                value={groupDescription}
                                onChange={(e) => setGroupDescription(e.target.value)}
                                placeholder="Description (optional)"
                                className="w-full px-3.5 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-xs focus:outline-none"
                            />
                        </form>
                    )}

                    <input
                        type="search"
                        value={contactFilter}
                        onChange={(e) => setContactFilter(e.target.value)}
                        placeholder="To: Search people..."
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--im-search-bg)] border border-[var(--im-border)] text-sm focus:outline-none"
                    />

                    <ul className="max-h-60 overflow-y-auto custom-scrollbar divide-y divide-[var(--im-border)]">
                        {modalContacts.map((contact) => {
                            const isSelected = selectedMemberIds.includes(contact.id)
                            return (
                                <li key={contact.id}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (newModalMode === 'chat') {
                                                handleStartPrivateChat(contact.id)
                                            } else {
                                                setSelectedMemberIds((prev) =>
                                                    prev.includes(contact.id)
                                                        ? prev.filter((id) => id !== contact.id)
                                                        : [...prev, contact.id]
                                                )
                                            }
                                        }}
                                        className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-[var(--im-hover)] rounded-xl text-left cursor-pointer"
                                    >
                                        <img
                                            src={contact.avatar_url}
                                            alt={contact.username}
                                            className="w-10 h-10 rounded-full object-cover"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-semibold truncate">{contact.username}</div>
                                            <div className="text-xs text-[var(--im-text-secondary)] truncate">
                                                {contact.status}
                                            </div>
                                        </div>
                                        {newModalMode === 'group' && (
                                            <span
                                                className={cn(
                                                    'w-5 h-5 rounded-full border flex items-center justify-center',
                                                    isSelected
                                                        ? 'bg-[var(--im-accent)] border-[var(--im-accent)] text-white'
                                                        : 'border-[var(--im-text-secondary)]'
                                                )}
                                            >
                                                {isSelected && <Check className="w-3.5 h-3.5" />}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            )
                        })}
                    </ul>

                    {newModalMode === 'group' && (
                        <button
                            type="submit"
                            form="create-group-form"
                            disabled={!groupName.trim() || selectedMemberIds.length === 0}
                            className="w-full py-2.5 rounded-xl bg-[var(--im-accent)] text-white font-semibold text-sm disabled:opacity-40 cursor-pointer"
                        >
                            Create ({selectedMemberIds.length} selected)
                        </button>
                    )}
                </div>
            </dialog>
        </div>
    )
}
