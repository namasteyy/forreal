"use client"

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/backend/supabase/client'
import { useChatStore } from '@/logic/store'
import type {
    CallLog,
    Message,
    MessageType,
    PollData,
    Room,
    StatusUpdate,
    UserProfile,
} from '@/logic/types'

const getCookie = (name: string) => {
    if (typeof document === 'undefined') return null
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return decodeURIComponent(parts.pop()?.split(';').shift() || '')
    return null
}

export const MOCK_CONTACTS: UserProfile[] = [
    {
        id: 'sarah-id',
        username: 'Sarah',
        avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Sarah&backgroundColor=00a884',
        status: 'Coffee lover ☕ | Always chill',
        is_online: true,
        last_seen: new Date().toISOString(),
    },
    {
        id: 'marcus-id',
        username: 'Marcus',
        avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Marcus&backgroundColor=128c7e',
        status: 'Focusing on Q3 metrics 📈',
        is_online: false,
        last_seen: new Date(Date.now() - 1800000).toISOString(),
    },
    {
        id: 'jessica-id',
        username: 'Jessica',
        avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Jessica&backgroundColor=25d366',
        status: 'Catching flights, not feelings ✈️',
        is_online: true,
        last_seen: new Date().toISOString(),
    },
    {
        id: 'alex-id',
        username: 'Alex Rivera',
        avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Alex&backgroundColor=075e54',
        status: 'Building cool stuff 🚀',
        is_online: false,
        last_seen: new Date(Date.now() - 7200000).toISOString(),
    },
]

const DEFAULT_GUEST_ROOMS: Room[] = [
    {
        id: 'room-sarah',
        name: 'Sarah',
        type: 'private',
        image_url: MOCK_CONTACTS[0].avatar_url,
        is_online: true,
        last_seen: new Date().toISOString(),
        other_user_id: 'sarah-id',
        is_pinned: true,
        is_favorite: true,
        last_message: 'Maybe around 4 PM? I have to finish a quick task first.',
        last_message_at: new Date(Date.now() - 1800000).toISOString(),
        last_message_sender_id: 'sarah-id',
        last_message_status: 'delivered',
    },
    {
        id: 'room-weekend-group',
        name: 'Weekend Trip 🏔️',
        description: 'Cabin booking, carpool, and snacks planning!',
        type: 'group',
        image_url: 'https://api.dicebear.com/7.x/initials/svg?seed=WT&backgroundColor=075e54',
        participants: [MOCK_CONTACTS[0], MOCK_CONTACTS[1], MOCK_CONTACTS[2]],
        last_message: 'Marcus: I can bring the portable speaker and coffee gear.',
        last_message_at: new Date(Date.now() - 5400000).toISOString(),
        last_message_sender_id: 'marcus-id',
        last_message_status: 'read',
    },
    {
        id: 'room-marcus',
        name: 'Marcus',
        type: 'private',
        image_url: MOCK_CONTACTS[1].avatar_url,
        is_online: false,
        last_seen: new Date(Date.now() - 1800000).toISOString(),
        other_user_id: 'marcus-id',
        last_message: 'Hi, did you get a chance to review the Q3 slide deck yet?',
        last_message_at: new Date(Date.now() - 10800000).toISOString(),
        last_message_sender_id: 'marcus-id',
        last_message_status: 'delivered',
    },
    {
        id: 'room-jessica',
        name: 'Jessica',
        type: 'private',
        image_url: MOCK_CONTACTS[2].avatar_url,
        is_online: true,
        last_seen: new Date().toISOString(),
        other_user_id: 'jessica-id',
        is_favorite: true,
        last_message: "It's much better now that you texted. Can't wait to see you!",
        last_message_at: new Date(Date.now() - 18000000).toISOString(),
        last_message_sender_id: 'jessica-id',
        last_message_status: 'delivered',
    },
]

const DEFAULT_GUEST_MESSAGES: Message[] = [
    {
        id: 'msg-s1',
        room_id: 'room-sarah',
        sender_id: 'sarah-id',
        sender_name: 'Sarah',
        content: 'Hey! Are we still on for coffee later? ☕',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
        id: 'msg-s2',
        room_id: 'room-sarah',
        sender_id: 'guest-user-id',
        content: 'Yeah, totally! What time works for you?',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 5400000).toISOString(),
    },
    {
        id: 'msg-s3',
        room_id: 'room-sarah',
        sender_id: 'sarah-id',
        sender_name: 'Sarah',
        content: 'Maybe around 4 PM? I have to finish a quick task first. Let me know if that works!',
        type: 'text',
        status: 'delivered',
        reactions: { '☕': ['guest-user-id'] },
        created_at: new Date(Date.now() - 1800000).toISOString(),
    },
    {
        id: 'msg-g1',
        room_id: 'room-weekend-group',
        sender_id: 'sarah-id',
        sender_name: 'Sarah',
        content: 'Hey everyone! Are we leaving Saturday at 8 AM sharp?',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
        id: 'msg-g2',
        room_id: 'room-weekend-group',
        sender_id: 'jessica-id',
        sender_name: 'Jessica',
        content: '8 AM works for me! Also created a quick poll for dinner:',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
        id: 'msg-g3',
        room_id: 'room-weekend-group',
        sender_id: 'jessica-id',
        sender_name: 'Jessica',
        content: 'Saturday Night Dinner?',
        type: 'poll',
        status: 'read',
        poll: {
            question: 'Saturday Night Dinner?',
            options: [
                { id: 'opt-1', text: 'Wood-fired Pizza 🍕', votes: ['jessica-id', 'sarah-id'] },
                { id: 'opt-2', text: 'Tacos & Guac 🌮', votes: ['marcus-id'] },
                { id: 'opt-3', text: 'Cabin BBQ 🔥', votes: [] },
            ],
        },
        created_at: new Date(Date.now() - 6800000).toISOString(),
    },
    {
        id: 'msg-g4',
        room_id: 'room-weekend-group',
        sender_id: 'marcus-id',
        sender_name: 'Marcus',
        content: 'I can bring the portable speaker and coffee gear.',
        type: 'text',
        status: 'read',
        reactions: { '🙌': ['sarah-id', 'jessica-id'] },
        created_at: new Date(Date.now() - 5400000).toISOString(),
    },
    {
        id: 'msg-m1',
        room_id: 'room-marcus',
        sender_id: 'marcus-id',
        sender_name: 'Marcus',
        content: "Hi, did you get a chance to review the Q3 slide deck yet? Let's make sure the metrics are locked in.",
        type: 'text',
        status: 'delivered',
        created_at: new Date(Date.now() - 10800000).toISOString(),
    },
    {
        id: 'msg-j1',
        room_id: 'room-jessica',
        sender_id: 'jessica-id',
        sender_name: 'Jessica',
        content: 'Thinking of you... hope your day is going well! ❤️',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
        id: 'msg-j2',
        room_id: 'room-jessica',
        sender_id: 'guest-user-id',
        content: 'Aww, thank you! Hope yours is too.',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 43200000).toISOString(),
    },
    {
        id: 'msg-j3',
        room_id: 'room-jessica',
        sender_id: 'jessica-id',
        sender_name: 'Jessica',
        content: "It's much better now that you texted. Can't wait to see you this weekend!",
        type: 'text',
        status: 'delivered',
        created_at: new Date(Date.now() - 18000000).toISOString(),
    },
]

const DEFAULT_STATUSES: StatusUpdate[] = [
    {
        id: 'status-sarah-1',
        user_id: 'sarah-id',
        username: 'Sarah',
        avatar_url: MOCK_CONTACTS[0].avatar_url,
        type: 'text',
        content: 'Morning iced latte before tackling the sprint ☕✨',
        background_color: '#075e54',
        viewed_by: [],
        created_at: new Date(Date.now() - 3600000).toISOString(),
        expires_at: new Date(Date.now() + 72000000).toISOString(),
    },
    {
        id: 'status-jessica-1',
        user_id: 'jessica-id',
        username: 'Jessica',
        avatar_url: MOCK_CONTACTS[2].avatar_url,
        type: 'text',
        content: 'Counting down days to the weekend cabin trip 🏔️🔥',
        background_color: '#128c7e',
        viewed_by: [],
        created_at: new Date(Date.now() - 7200000).toISOString(),
        expires_at: new Date(Date.now() + 68000000).toISOString(),
    },
]

const DEFAULT_CALL_LOGS: CallLog[] = [
    {
        id: 'call-1',
        room_id: 'room-sarah',
        peer_id: 'sarah-id',
        peer_name: 'Sarah',
        peer_avatar: MOCK_CONTACTS[0].avatar_url,
        call_type: 'voice',
        direction: 'incoming',
        duration_seconds: 342,
        created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
        id: 'call-2',
        room_id: 'room-marcus',
        peer_id: 'marcus-id',
        peer_name: 'Marcus',
        peer_avatar: MOCK_CONTACTS[1].avatar_url,
        call_type: 'video',
        direction: 'missed',
        duration_seconds: 0,
        created_at: new Date(Date.now() - 172800000).toISOString(),
    },
]

function readStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback
    try {
        const raw = localStorage.getItem(key)
        if (raw) return JSON.parse(raw) as T
        localStorage.setItem(key, JSON.stringify(fallback))
    } catch (e) {
        console.error('Storage read failed', e)
    }
    return fallback
}

function writeStorage<T>(key: string, value: T) {
    if (typeof window === 'undefined') return
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
        console.error('Storage write failed', e)
    }
}

const getGuestRooms = (userId: string) => readStorage<Room[]>(`forreal_guest_rooms_v2_${userId}`, DEFAULT_GUEST_ROOMS)
const saveGuestRooms = (userId: string, rooms: Room[]) => writeStorage(`forreal_guest_rooms_v2_${userId}`, rooms)

const getGuestMessages = (userId: string): Message[] => {
    const msgs = readStorage<Message[]>(`forreal_guest_messages_v2_${userId}`, DEFAULT_GUEST_MESSAGES)
    return msgs.map((m) => (m.sender_id === 'guest-user-id' ? { ...m, sender_id: userId } : m))
}
const saveGuestMessages = (userId: string, messages: Message[]) =>
    writeStorage(`forreal_guest_messages_v2_${userId}`, messages)

const getGuestStatuses = (userId: string) => readStorage<StatusUpdate[]>(`forreal_guest_statuses_${userId}`, DEFAULT_STATUSES)
const saveGuestStatuses = (userId: string, list: StatusUpdate[]) => writeStorage(`forreal_guest_statuses_${userId}`, list)

const getGuestCalls = (userId: string) => readStorage<CallLog[]>(`forreal_guest_calls_${userId}`, DEFAULT_CALL_LOGS)
const saveGuestCalls = (userId: string, list: CallLog[]) => writeStorage(`forreal_guest_calls_${userId}`, list)

const getBlockedUsers = (userId: string) => readStorage<string[]>(`forreal_blocked_${userId}`, [])
const saveBlockedUsers = (userId: string, ids: string[]) => writeStorage(`forreal_blocked_${userId}`, ids)

const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
    })

const uuidv4 = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        const v = c === 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
    })

function sortRoomsWhatsApp(rooms: Room[]) {
    return [...rooms].sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1
        if (!a.is_pinned && b.is_pinned) return 1
        const timeA = a.last_message_at ? new Date(a.last_message_at).getTime() : 0
        const timeB = b.last_message_at ? new Date(b.last_message_at).getTime() : 0
        return timeB - timeA
    })
}

export function useChat() {
    const store = useChatStore()
    const {
        currentUser,
        activeRoomId,
        rooms,
        messages,
        allMessages,
        unreadCounts,
        roomModes,
        coachStyleByRoom,
        coachInsightsByRoom,
        statuses,
        callLogs,
        blockedUserIds,
        privacySettings,
        setCurrentUser,
        setActiveRoomId,
        setRooms,
        setMessages,
        setAllMessages,
        addMessage,
        updateMessage,
        removeMessage,
        setUnreadCount,
        setRoomMode,
        setCoachStyle,
        setCoachInsights,
        setStatuses,
        setCallLogs,
        setBlockedUserIds,
    } = store

    const [loading, setLoading] = useState(true)
    const [typingRooms, setTypingRooms] = useState<Record<string, boolean>>({})
    const [contacts, setContacts] = useState<UserProfile[]>(MOCK_CONTACTS)

    const isGuestUser = Boolean(currentUser && (currentUser.id.startsWith('guest-') || currentUser.isGuest))

    // 1. Fetch current user once
    useEffect(() => {
        const fetchUser = async () => {
            const guestCookie = getCookie('forreal_guest_user')
            if (guestCookie) {
                try {
                    const guestData = JSON.parse(guestCookie)
                    setCurrentUser(guestData)
                    setLoading(false)
                    return
                } catch (e) {
                    console.error('Failed to parse guest user cookie', e)
                }
            }

            try {
                const {
                    data: { user },
                } = await supabase.auth.getUser()
                if (user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', user.id)
                        .single()

                    if (profile) {
                        setCurrentUser(profile)
                    } else {
                        setCurrentUser({
                            id: user.id,
                            username: '',
                            avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${user.email || user.id}`,
                            status: 'Hey there! I am using forreal.',
                        })
                    }
                } else {
                    setCurrentUser(null)
                }
            } catch {
                setCurrentUser(null)
            }
            setLoading(false)
        }
        fetchUser()
    }, [setCurrentUser])

    // 2. Presence heartbeat for authenticated Supabase users
    useEffect(() => {
        if (!currentUser || isGuestUser) return

        const updatePresence = (online: boolean) => {
            supabase
                .from('profiles')
                .update({
                    is_online: online,
                    last_seen: new Date().toISOString(),
                })
                .eq('id', currentUser.id)
                .then()
        }

        updatePresence(true)
        const heartbeat = setInterval(() => {
            if (document.visibilityState === 'visible') updatePresence(true)
        }, 25000)

        const handleVisibility = () => {
            updatePresence(document.visibilityState === 'visible')
        }
        const handleUnload = () => updatePresence(false)

        document.addEventListener('visibilitychange', handleVisibility)
        window.addEventListener('beforeunload', handleUnload)

        return () => {
            clearInterval(heartbeat)
            document.removeEventListener('visibilitychange', handleVisibility)
            window.removeEventListener('beforeunload', handleUnload)
            updatePresence(false)
        }
    }, [currentUser, isGuestUser])

    // 3. Load rooms, allMessages, statuses, calls, contacts
    useEffect(() => {
        if (!currentUser) return

        if (isGuestUser) {
            const guestRooms = sortRoomsWhatsApp(getGuestRooms(currentUser.id))
            const guestMsgs = getGuestMessages(currentUser.id)
            setRooms(guestRooms)
            setAllMessages(guestMsgs)
            setStatuses(getGuestStatuses(currentUser.id))
            setCallLogs(getGuestCalls(currentUser.id))
            setBlockedUserIds(getBlockedUsers(currentUser.id))
            return
        }

        const fetchSupabaseData = async () => {
            const { data } = await supabase
                .from('room_participants')
                .select(`
                  room_id,
                  is_archived,
                  is_pinned,
                  is_muted,
                  rooms (
                    id,
                    name,
                    description,
                    type,
                    image_url,
                    last_message,
                    last_message_at,
                    pinned_message_id,
                    room_participants (
                      user_id,
                      is_admin,
                      profiles (
                        id,
                        username,
                        avatar_url,
                        status,
                        is_online,
                        last_seen
                      )
                    )
                  )
                `)
                .eq('user_id', currentUser.id)

            if (data) {
                const formattedRooms: Room[] = []
                for (const item of data as unknown as Array<{
                    is_archived?: boolean
                    is_pinned?: boolean
                    is_muted?: boolean
                    rooms: Room | null
                }>) {
                    if (!item.rooms) continue
                    const room: Room = {
                        ...item.rooms,
                        is_archived: Boolean(item.is_archived),
                        is_pinned: Boolean(item.is_pinned),
                        is_muted: Boolean(item.is_muted),
                    }

                    if (room.type === 'private' && room.room_participants) {
                        const otherParticipant = room.room_participants.find(
                            (p) => p.user_id !== currentUser.id
                        )
                        if (!otherParticipant || !otherParticipant.profiles) continue
                        room.name = otherParticipant.profiles.username
                        room.image_url = otherParticipant.profiles.avatar_url
                        room.is_online = otherParticipant.profiles.is_online
                        room.last_seen = otherParticipant.profiles.last_seen
                        room.other_user_id = otherParticipant.user_id
                    } else if (room.type === 'group' && room.room_participants) {
                        room.participants = room.room_participants
                            .map((p) => p.profiles)
                            .filter(Boolean) as UserProfile[]
                    }

                    const isDuplicate =
                        room.type === 'private' &&
                        formattedRooms.some(
                            (r) => r.type === 'private' && r.other_user_id === room.other_user_id
                        )
                    if (!isDuplicate) formattedRooms.push(room)
                }

                // Fetch latest messages per room if last_message wasn't persisted on rooms table
                const { data: recentMsgs } = await supabase
                    .from('messages')
                    .select('*')
                    .order('created_at', { ascending: true })
                    .limit(300)

                if (recentMsgs) {
                    setAllMessages(recentMsgs as Message[])
                    for (const rm of formattedRooms) {
                        const roomMsgs = recentMsgs.filter((m) => m.room_id === rm.id)
                        const last = roomMsgs[roomMsgs.length - 1]
                        if (last) {
                            rm.last_message =
                                last.deleted_for_everyone
                                    ? 'This message was deleted'
                                    : last.type === 'text'
                                    ? last.content
                                    : last.type === 'image'
                                    ? '📷 Photo'
                                    : last.type === 'audio'
                                    ? '🎤 Voice message'
                                    : last.type === 'video'
                                    ? '🎥 Video'
                                    : '📄 Document'
                            rm.last_message_at = last.created_at
                            rm.last_message_sender_id = last.sender_id
                            rm.last_message_status = last.status
                        }
                    }
                }

                setRooms(sortRoomsWhatsApp(formattedRooms))
            }

            const { data: profileList } = await supabase
                .from('profiles')
                .select('*')
                .neq('id', currentUser.id)
                .limit(30)
            if (profileList) setContacts(profileList as UserProfile[])

            setStatuses(getGuestStatuses(currentUser.id))
            setCallLogs(getGuestCalls(currentUser.id))
            setBlockedUserIds(getBlockedUsers(currentUser.id))
        }

        fetchSupabaseData()
        const roomsInterval = setInterval(fetchSupabaseData, 6000)
        return () => clearInterval(roomsInterval)
    }, [currentUser, isGuestUser, setRooms, setAllMessages, setStatuses, setCallLogs, setBlockedUserIds])

    // 4. Unread counts calculation
    useEffect(() => {
        if (!currentUser) return

        const counts: Record<string, number> = {}
        const grouped: Record<string, Message[]> = {}
        for (const msg of allMessages) {
            if (!grouped[msg.room_id]) grouped[msg.room_id] = []
            grouped[msg.room_id].push(msg)
        }

        for (const [roomId, msgs] of Object.entries(grouped)) {
            if (roomId === activeRoomId) continue
            const unread = msgs.filter(
                (m) => m.sender_id !== currentUser.id && m.status !== 'read' && !m.deleted_for_everyone
            ).length
            if (unread > 0) counts[roomId] = unread
        }

        Object.entries(counts).forEach(([roomId, count]) => {
            if (unreadCounts[roomId] !== count) {
                setUnreadCount(roomId, count)
            }
        })
    }, [allMessages, currentUser, activeRoomId, unreadCounts, setUnreadCount])

    // 5. Fetch & subscribe to active room messages
    useEffect(() => {
        if (!activeRoomId) {
            setMessages([])
            return
        }

        if (isGuestUser && currentUser) {
            const syncGuestMessages = () => {
                const msgs = getGuestMessages(currentUser.id)
                const filtered = msgs.filter(
                    (m) => m.room_id === activeRoomId && !(m.deleted_for || []).includes(currentUser.id)
                )
                setMessages(filtered)
            }
            syncGuestMessages()

            // Mark incoming messages as read if read receipts enabled
            const msgs = getGuestMessages(currentUser.id)
            let changed = false
            const updated = msgs.map((m) => {
                if (m.room_id === activeRoomId && m.sender_id !== currentUser.id && m.status !== 'read') {
                    changed = true
                    return { ...m, status: 'read' as const }
                }
                return m
            })
            if (changed) {
                saveGuestMessages(currentUser.id, updated)
                setAllMessages(updated)
            }
            setUnreadCount(activeRoomId, 0)

            const interval = setInterval(syncGuestMessages, 1000)
            return () => clearInterval(interval)
        }

        const fetchMessages = async () => {
            const { data } = await supabase
                .from('messages')
                .select('*')
                .eq('room_id', activeRoomId)
                .order('created_at', { ascending: true })

            if (data && currentUser) {
                const visible = (data as Message[]).filter(
                    (m) => !(m.deleted_for || []).includes(currentUser.id)
                )
                setMessages(visible)
            }
        }

        fetchMessages()

        const channel = supabase
            .channel(`room:${activeRoomId}`, { config: { broadcast: { self: false } } })
            .on('broadcast', { event: 'typing' }, () => {
                setTypingRooms((prev) => ({ ...prev, [activeRoomId]: true }))
                setTimeout(() => {
                    setTypingRooms((prev) => ({ ...prev, [activeRoomId]: false }))
                }, 2200)
            })
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${activeRoomId}` },
                (payload) => {
                    const msg = payload.new as Message
                    addMessage(msg)
                    if (msg.sender_id !== currentUser?.id && privacySettings.readReceipts) {
                        supabase.from('messages').update({ status: 'read' }).eq('id', msg.id).then()
                    }
                }
            )
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'messages', filter: `room_id=eq.${activeRoomId}` },
                (payload) => {
                    updateMessage(payload.new.id, payload.new as Partial<Message>)
                }
            )
            .on(
                'postgres_changes',
                { event: 'DELETE', schema: 'public', table: 'messages', filter: `room_id=eq.${activeRoomId}` },
                (payload) => {
                    removeMessage(payload.old.id)
                }
            )
            .subscribe()

        if (currentUser && privacySettings.readReceipts) {
            supabase
                .from('messages')
                .update({ status: 'read' })
                .eq('room_id', activeRoomId)
                .neq('sender_id', currentUser.id)
                .in('status', ['sent', 'delivered'])
                .then(() => setUnreadCount(activeRoomId, 0))
        } else {
            setUnreadCount(activeRoomId, 0)
        }

        return () => {
            supabase.removeChannel(channel)
        }
    }, [
        activeRoomId,
        currentUser,
        isGuestUser,
        privacySettings.readReceipts,
        setMessages,
        setAllMessages,
        addMessage,
        updateMessage,
        removeMessage,
        setUnreadCount,
    ])

    // 6. Auto-initialize default mode per room
    useEffect(() => {
        if (!activeRoomId || !currentUser) return
        if (!roomModes[activeRoomId]) {
            if (activeRoomId === 'room-sarah') setRoomMode(activeRoomId, 'chill')
            else if (activeRoomId === 'room-marcus') setRoomMode(activeRoomId, 'work')
            else if (activeRoomId === 'room-jessica') setRoomMode(activeRoomId, 'love')
            else setRoomMode(activeRoomId, 'chill')
        }
    }, [activeRoomId, currentUser, roomModes, setRoomMode])

    const uploadMedia = useCallback(
        async (file: File): Promise<string> => {
            if (isGuestUser || !currentUser) {
                return fileToDataUrl(file)
            }
            const ext = file.name.split('.').pop() || 'bin'
            const path = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
            const { error } = await supabase.storage.from('media').upload(path, file)
            if (error) {
                console.warn('Supabase storage upload failed, falling back to DataURL:', error.message)
                return fileToDataUrl(file)
            }
            const { data } = supabase.storage.from('media').getPublicUrl(path)
            return data.publicUrl
        },
        [currentUser, isGuestUser]
    )

    const getPreviewLabel = (content: string, type: MessageType, fileName?: string) => {
        if (type === 'image') return '📷 Photo'
        if (type === 'video') return '🎥 Video'
        if (type === 'audio') return '🎤 Voice message'
        if (type === 'document') return `📄 ${fileName || content}`
        if (type === 'poll') return `📊 Poll: ${content}`
        return content
    }

    const sendMessage = async (
        content: string,
        type: MessageType = 'text',
        options?: {
            replyToId?: string | null
            mediaUrl?: string
            fileName?: string
            fileSize?: number
            durationSeconds?: number
            forwarded?: boolean
            poll?: PollData
            targetRoomId?: string
        }
    ) => {
        const roomIdToSend = options?.targetRoomId || activeRoomId
        if (!currentUser || !roomIdToSend) return

        const currentRoom = rooms.find((r) => r.id === roomIdToSend)
        if (currentRoom?.other_user_id && blockedUserIds.includes(currentRoom.other_user_id)) {
            return
        }

        const preview = getPreviewLabel(content, type, options?.fileName)
        const now = new Date().toISOString()

        if (isGuestUser) {
            const msgId = 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)
            const newMsg: Message = {
                id: msgId,
                room_id: roomIdToSend,
                sender_id: currentUser.id,
                sender_name: currentUser.username,
                content,
                type,
                media_url: options?.mediaUrl,
                file_name: options?.fileName,
                file_size: options?.fileSize,
                duration_seconds: options?.durationSeconds,
                reply_to_id: options?.replyToId || null,
                forwarded: options?.forwarded,
                poll: options?.poll,
                status: 'sent',
                created_at: now,
            }

            const existingMsgs = getGuestMessages(currentUser.id)
            const nextMsgs = [...existingMsgs, newMsg]
            saveGuestMessages(currentUser.id, nextMsgs)
            setAllMessages(nextMsgs)
            if (roomIdToSend === activeRoomId) addMessage(newMsg)

            const nextRooms = sortRoomsWhatsApp(
                rooms.map((r) =>
                    r.id === roomIdToSend
                        ? {
                              ...r,
                              last_message: preview,
                              last_message_at: now,
                              last_message_sender_id: currentUser.id,
                              last_message_status: 'sent',
                          }
                        : r
                )
            )
            saveGuestRooms(currentUser.id, nextRooms)
            setRooms(nextRooms)
            setUnreadCount(roomIdToSend, 0)

            // Simulate WhatsApp delivery & read receipts
            setTimeout(() => {
                const latest = getGuestMessages(currentUser.id).map((m) =>
                    m.id === msgId ? { ...m, status: 'delivered' as const } : m
                )
                saveGuestMessages(currentUser.id, latest)
                updateMessage(msgId, { status: 'delivered' })
            }, 450)

            setTimeout(() => {
                const latest = getGuestMessages(currentUser.id).map((m) =>
                    m.id === msgId ? { ...m, status: 'read' as const } : m
                )
                saveGuestMessages(currentUser.id, latest)
                updateMessage(msgId, { status: 'read' })
            }, 1100)

            // Simulate partner / group reply (skip for forwarded broadcasts to reduce noise)
            if (!options?.forwarded) {
                const isGroup = currentRoom?.type === 'group'
                const groupParticipants = currentRoom?.participants || [MOCK_CONTACTS[0]]
                const responder = isGroup
                    ? groupParticipants[Math.floor(Math.random() * groupParticipants.length)]
                    : MOCK_CONTACTS.find((c) => c.id === currentRoom?.other_user_id)

                const responderId = responder?.id || currentRoom?.other_user_id || 'sarah-id'
                const responderName = responder?.username || currentRoom?.name || 'Contact'

                setTypingRooms((prev) => ({ ...prev, [roomIdToSend]: true }))

                setTimeout(() => {
                    setTypingRooms((prev) => ({ ...prev, [roomIdToSend]: false }))

                    let responseText = 'Got it! Sounds good to me 👍'
                    const lower = content.toLowerCase()

                    if (type === 'image') {
                        responseText = 'Nice photo! Thanks for sharing 📸'
                    } else if (type === 'audio') {
                        responseText = 'Just listened to your voice note — totally agree!'
                    } else if (type === 'document') {
                        responseText = `Received ${options?.fileName || 'the file'}, checking it now.`
                    } else if (type === 'poll') {
                        responseText = 'Ooh good poll, let me vote!'
                    } else if (responderId === 'sarah-id') {
                        if (lower.includes('coffee') || lower.includes('4') || lower.includes('time')) {
                            responseText = 'Sounds perfect! See you at 4 PM ☕'
                        } else if (lower.includes('how') || lower.includes('going')) {
                            responseText = 'Pretty good, just wrapping up a few things. How about you?'
                        } else if (lower.includes('?')) {
                            responseText = 'Yes for sure! Let me double check and text you right back.'
                        } else {
                            responseText = "Haha love that! Can't wait to catch up later."
                        }
                    } else if (responderId === 'marcus-id') {
                        if (lower.includes('yes') || lower.includes('slide') || lower.includes('deck')) {
                            responseText = 'Awesome, thank you. Let’s sync once slide 5 is updated.'
                        } else if (lower.includes('no') || lower.includes('busy')) {
                            responseText = 'No worries at all — whenever you have 10 mins before 5 PM works.'
                        } else {
                            responseText = 'Thanks for the update! Keeping everything on track.'
                        }
                    } else if (responderId === 'jessica-id') {
                        if (lower.includes('love') || lower.includes('miss') || lower.includes('see')) {
                            responseText = "Aww, you're the best! Can't wait to see you ❤️"
                        } else if (lower.includes('weekend') || lower.includes('trip')) {
                            responseText = "So hyped for this weekend!! 🙌"
                        } else {
                            responseText = 'Aww that made me smile 😊 tell me more!'
                        }
                    }

                    const replyTime = new Date().toISOString()
                    const isViewingRoom = useChatStore.getState().activeRoomId === roomIdToSend
                    const replyMsg: Message = {
                        id: 'msg-' + Date.now() + '-r',
                        room_id: roomIdToSend,
                        sender_id: responderId,
                        sender_name: responderName,
                        content: responseText,
                        type: 'text',
                        status: isViewingRoom ? 'read' : 'delivered',
                        created_at: replyTime,
                    }

                    const msgsNow = getGuestMessages(currentUser.id)
                    const updatedMsgs = [...msgsNow, replyMsg]
                    saveGuestMessages(currentUser.id, updatedMsgs)
                    setAllMessages(updatedMsgs)
                    if (isViewingRoom) addMessage(replyMsg)

                    const curRooms = getGuestRooms(currentUser.id)
                    const replyPreview = isGroup ? `${responderName}: ${responseText}` : responseText
                    const updatedRms = sortRoomsWhatsApp(
                        curRooms.map((r) =>
                            r.id === roomIdToSend
                                ? {
                                      ...r,
                                      last_message: replyPreview,
                                      last_message_at: replyTime,
                                      last_message_sender_id: responderId,
                                      last_message_status: replyMsg.status,
                                  }
                                : r
                        )
                    )
                    saveGuestRooms(currentUser.id, updatedRms)
                    setRooms(updatedRms)
                }, 1600)
            }
            return
        }

        // Supabase real-time send
        const initialStatus = currentRoom?.is_online ? 'delivered' : 'sent'
        const { error } = await supabase.from('messages').insert({
            room_id: roomIdToSend,
            sender_id: currentUser.id,
            content,
            type,
            media_url: options?.mediaUrl || null,
            file_name: options?.fileName || null,
            file_size: options?.fileSize || null,
            duration_seconds: options?.durationSeconds || null,
            reply_to_id: options?.replyToId || null,
            forwarded: Boolean(options?.forwarded),
            status: initialStatus,
        })

        if (!error) {
            setUnreadCount(roomIdToSend, 0)
            await supabase
                .from('rooms')
                .update({ last_message: preview, last_message_at: now })
                .eq('id', roomIdToSend)
        } else {
            console.error('Error sending message:', error)
        }
    }

    const editMessage = async (messageId: string, newContent: string) => {
        if (!currentUser || !newContent.trim()) return
        const editedAt = new Date().toISOString()
        updateMessage(messageId, { content: newContent.trim(), edited_at: editedAt })

        if (isGuestUser) {
            const updated = getGuestMessages(currentUser.id).map((m) =>
                m.id === messageId ? { ...m, content: newContent.trim(), edited_at: editedAt } : m
            )
            saveGuestMessages(currentUser.id, updated)
            return
        }

        await supabase
            .from('messages')
            .update({ content: newContent.trim(), edited_at: editedAt })
            .eq('id', messageId)
    }

    const deleteMessage = async (messageId: string, mode: 'for_me' | 'for_everyone' = 'for_everyone') => {
        if (!currentUser) return

        if (mode === 'for_everyone') {
            updateMessage(messageId, { deleted_for_everyone: true, content: 'This message was deleted' })
            if (isGuestUser) {
                const updated = getGuestMessages(currentUser.id).map((m) =>
                    m.id === messageId
                        ? { ...m, deleted_for_everyone: true, content: 'This message was deleted' }
                        : m
                )
                saveGuestMessages(currentUser.id, updated)
                return
            }
            await supabase
                .from('messages')
                .update({ deleted_for_everyone: true, content: 'This message was deleted' })
                .eq('id', messageId)
        } else {
            removeMessage(messageId)
            if (isGuestUser) {
                const updated = getGuestMessages(currentUser.id).map((m) =>
                    m.id === messageId
                        ? { ...m, deleted_for: [...(m.deleted_for || []), currentUser.id] }
                        : m
                )
                saveGuestMessages(currentUser.id, updated)
                return
            }
            const target = messages.find((m) => m.id === messageId)
            const nextDeletedFor = [...(target?.deleted_for || []), currentUser.id]
            await supabase.from('messages').update({ deleted_for: nextDeletedFor }).eq('id', messageId)
        }
    }

    const reactToMessage = async (messageId: string, emoji: string) => {
        if (!currentUser) return
        const message = messages.find((m) => m.id === messageId)
        if (!message) return

        const currentReactions = message.reactions || {}
        const newReactions: Record<string, string[]> = { ...currentReactions }
        const existingUsers = newReactions[emoji] || []

        if (existingUsers.includes(currentUser.id)) {
            newReactions[emoji] = existingUsers.filter((id) => id !== currentUser.id)
            if (newReactions[emoji].length === 0) delete newReactions[emoji]
        } else {
            // Remove user's previous emoji reaction (WhatsApp single-reaction per user)
            for (const key of Object.keys(newReactions)) {
                newReactions[key] = newReactions[key].filter((id) => id !== currentUser.id)
                if (newReactions[key].length === 0) delete newReactions[key]
            }
            newReactions[emoji] = [...(newReactions[emoji] || []), currentUser.id]
        }

        updateMessage(messageId, { reactions: newReactions })

        if (isGuestUser) {
            const updated = getGuestMessages(currentUser.id).map((m) =>
                m.id === messageId ? { ...m, reactions: newReactions } : m
            )
            saveGuestMessages(currentUser.id, updated)
            return
        }

        const { error } = await supabase.from('messages').update({ reactions: newReactions }).eq('id', messageId)
        if (error) updateMessage(messageId, { reactions: currentReactions })
    }

    const toggleStarMessage = async (messageId: string) => {
        if (!currentUser) return
        const message = allMessages.find((m) => m.id === messageId) || messages.find((m) => m.id === messageId)
        if (!message) return
        const currentStarred = message.starred_by || []
        const nextStarred = currentStarred.includes(currentUser.id)
            ? currentStarred.filter((id) => id !== currentUser.id)
            : [...currentStarred, currentUser.id]

        updateMessage(messageId, { starred_by: nextStarred })
        if (isGuestUser) {
            const updated = getGuestMessages(currentUser.id).map((m) =>
                m.id === messageId ? { ...m, starred_by: nextStarred } : m
            )
            saveGuestMessages(currentUser.id, updated)
            return
        }
        await supabase.from('messages').update({ starred_by: nextStarred }).eq('id', messageId)
    }

    const togglePinMessage = async (messageId: string) => {
        if (!currentUser || !activeRoomId) return
        const room = rooms.find((r) => r.id === activeRoomId)
        const nextPinnedId = room?.pinned_message_id === messageId ? null : messageId

        const updatedRooms = rooms.map((r) =>
            r.id === activeRoomId ? { ...r, pinned_message_id: nextPinnedId } : r
        )
        setRooms(updatedRooms)
        if (isGuestUser) saveGuestRooms(currentUser.id, updatedRooms)
        else await supabase.from('rooms').update({ pinned_message_id: nextPinnedId }).eq('id', activeRoomId)
    }

    const forwardMessages = async (messageIds: string[], targetRoomIds: string[]) => {
        const selected = messages.filter((m) => messageIds.includes(m.id))
        for (const targetRoomId of targetRoomIds) {
            for (const msg of selected) {
                await sendMessage(msg.content, msg.type, {
                    mediaUrl: msg.media_url,
                    fileName: msg.file_name,
                    fileSize: msg.file_size,
                    durationSeconds: msg.duration_seconds,
                    forwarded: true,
                    targetRoomId,
                })
            }
        }
    }

    const votePoll = async (messageId: string, optionId: string) => {
        if (!currentUser) return
        const message = messages.find((m) => m.id === messageId)
        if (!message?.poll) return

        const nextOptions = message.poll.options.map((opt) => {
            const hasVoted = opt.votes.includes(currentUser.id)
            if (opt.id === optionId) {
                return {
                    ...opt,
                    votes: hasVoted
                        ? opt.votes.filter((id) => id !== currentUser.id)
                        : [...opt.votes, currentUser.id],
                }
            }
            return message.poll?.allowMultiple
                ? opt
                : { ...opt, votes: opt.votes.filter((id) => id !== currentUser.id) }
        })

        const nextPoll: PollData = { ...message.poll, options: nextOptions }
        updateMessage(messageId, { poll: nextPoll })

        if (isGuestUser) {
            const updated = getGuestMessages(currentUser.id).map((m) =>
                m.id === messageId ? { ...m, poll: nextPoll } : m
            )
            saveGuestMessages(currentUser.id, updated)
        }
    }

    const sendTyping = async () => {
        if (!activeRoomId || isGuestUser) return
        await supabase.channel(`room:${activeRoomId}`).send({
            type: 'broadcast',
            event: 'typing',
            payload: { userId: currentUser?.id },
        })
    }

    const searchUsers = useCallback(
        async (query: string) => {
            if (!query.trim()) return []
            if (isGuestUser) {
                return MOCK_CONTACTS.filter((c) =>
                    c.username.toLowerCase().includes(query.toLowerCase())
                )
            }
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .ilike('username', `%${query}%`)
                    .neq('id', currentUser?.id || '00000000-0000-0000-0000-000000000000')
                    .limit(15)
                if (error) return []
                return (data || []) as UserProfile[]
            } catch {
                return []
            }
        },
        [currentUser, isGuestUser]
    )

    const createPrivateRoom = async (otherUserId: string) => {
        if (!currentUser) return null
        const existingRoom = rooms.find((r) => r.type === 'private' && r.other_user_id === otherUserId)
        if (existingRoom) return existingRoom.id

        if (isGuestUser) {
            const newRoomId = 'room-' + otherUserId
            const contact = MOCK_CONTACTS.find((c) => c.id === otherUserId)
            const newRoomObj: Room = {
                id: newRoomId,
                created_at: new Date().toISOString(),
                type: 'private',
                name: contact?.username || 'User',
                image_url:
                    contact?.avatar_url ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${otherUserId}`,
                other_user_id: otherUserId,
                is_online: contact?.is_online ?? true,
                last_seen: contact?.last_seen,
                last_message: 'Say hello 👋',
                last_message_at: new Date().toISOString(),
            }
            const updatedRooms = sortRoomsWhatsApp([newRoomObj, ...rooms])
            saveGuestRooms(currentUser.id, updatedRooms)
            setRooms(updatedRooms)
            return newRoomId
        }

        const newRoomId = uuidv4()
        const { error: roomError } = await supabase
            .from('rooms')
            .insert({ id: newRoomId, type: 'private' })
        if (roomError) return null

        const { error: participantError } = await supabase.from('room_participants').insert([
            { room_id: newRoomId, user_id: currentUser.id },
            { room_id: newRoomId, user_id: otherUserId },
        ])
        if (participantError) return null

        const { data: profile } = await supabase.from('profiles').select('*').eq('id', otherUserId).single()
        const newRoomObj: Room = {
            id: newRoomId,
            created_at: new Date().toISOString(),
            type: 'private',
            name: profile?.username || 'User',
            image_url: profile?.avatar_url,
            is_online: profile?.is_online,
            last_seen: profile?.last_seen,
            other_user_id: otherUserId,
        }
        setRooms(sortRoomsWhatsApp([newRoomObj, ...rooms]))
        return newRoomId
    }

    const createGroupRoom = async (name: string, participantIds: string[], description = '') => {
        if (!currentUser || !name.trim() || participantIds.length === 0) return null
        const now = new Date().toISOString()

        if (isGuestUser) {
            const newRoomId = 'group-' + Date.now()
            const groupMembers = MOCK_CONTACTS.filter((c) => participantIds.includes(c.id))
            const newRoomObj: Room = {
                id: newRoomId,
                created_at: now,
                type: 'group',
                name: name.trim(),
                description: description.trim() || 'Group chat',
                image_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}&backgroundColor=00a884`,
                participants: groupMembers,
                last_message: `You created group "${name.trim()}"`,
                last_message_at: now,
            }
            const updatedRooms = sortRoomsWhatsApp([newRoomObj, ...rooms])
            saveGuestRooms(currentUser.id, updatedRooms)
            setRooms(updatedRooms)
            return newRoomId
        }

        const newRoomId = uuidv4()
        const { error: roomError } = await supabase.from('rooms').insert({
            id: newRoomId,
            type: 'group',
            name: name.trim(),
            description: description.trim(),
            image_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}&backgroundColor=00a884`,
        })
        if (roomError) return null

        const rows = [
            { room_id: newRoomId, user_id: currentUser.id, is_admin: true },
            ...participantIds.map((id) => ({ room_id: newRoomId, user_id: id, is_admin: false })),
        ]
        await supabase.from('room_participants').insert(rows)

        const members = contacts.filter((c) => participantIds.includes(c.id))
        const newRoomObj: Room = {
            id: newRoomId,
            created_at: now,
            type: 'group',
            name: name.trim(),
            description: description.trim(),
            image_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}&backgroundColor=00a884`,
            participants: members,
            last_message: `Group created`,
            last_message_at: now,
        }
        setRooms(sortRoomsWhatsApp([newRoomObj, ...rooms]))
        return newRoomId
    }

    const updateRoomFlag = async (
        roomId: string,
        flag: 'is_pinned' | 'is_archived' | 'is_muted' | 'is_favorite'
    ) => {
        if (!currentUser) return
        const nextRooms = sortRoomsWhatsApp(
            rooms.map((r) => (r.id === roomId ? { ...r, [flag]: !r[flag] } : r))
        )
        setRooms(nextRooms)
        if (isGuestUser) {
            saveGuestRooms(currentUser.id, nextRooms)
        } else if (flag !== 'is_favorite') {
            const updated = nextRooms.find((r) => r.id === roomId)
            await supabase
                .from('room_participants')
                .update({ [flag]: Boolean(updated?.[flag]) })
                .eq('room_id', roomId)
                .eq('user_id', currentUser.id)
        }
    }

    const clearChat = async (roomId: string) => {
        if (!currentUser) return
        if (roomId === activeRoomId) setMessages([])
        const remainingAll = allMessages.filter((m) => m.room_id !== roomId)
        setAllMessages(remainingAll)

        const updatedRooms = rooms.map((r) =>
            r.id === roomId ? { ...r, last_message: '', pinned_message_id: null } : r
        )
        setRooms(updatedRooms)

        if (isGuestUser) {
            saveGuestMessages(currentUser.id, remainingAll)
            saveGuestRooms(currentUser.id, updatedRooms)
        }
    }

    const toggleBlockUser = (userId: string) => {
        if (!currentUser) return
        const next = blockedUserIds.includes(userId)
            ? blockedUserIds.filter((id) => id !== userId)
            : [...blockedUserIds, userId]
        setBlockedUserIds(next)
        saveBlockedUsers(currentUser.id, next)
    }

    const updateProfile = async (updates: { username?: string; status?: string; avatar_url?: string }) => {
        if (!currentUser) return
        if (isGuestUser) {
            const updated = { ...currentUser, ...updates }
            setCurrentUser(updated)
            document.cookie = `forreal_guest_user=${encodeURIComponent(JSON.stringify(updated))}; path=/; max-age=31536000`
            return
        }
        const { error } = await supabase.from('profiles').update(updates).eq('id', currentUser.id)
        if (!error) setCurrentUser({ ...currentUser, ...updates })
        return error
    }

    const postStatus = async (
        content: string,
        type: 'text' | 'image' = 'text',
        backgroundColor = '#075e54',
        caption?: string
    ) => {
        if (!currentUser || !content.trim()) return
        const now = Date.now()
        const newStatus: StatusUpdate = {
            id: 'status-' + now,
            user_id: currentUser.id,
            username: currentUser.username || 'You',
            avatar_url: currentUser.avatar_url,
            type,
            content,
            background_color: backgroundColor,
            caption,
            viewed_by: [],
            created_at: new Date(now).toISOString(),
            expires_at: new Date(now + 86400000).toISOString(),
        }
        const next = [newStatus, ...statuses]
        setStatuses(next)
        saveGuestStatuses(currentUser.id, next)
    }

    const markStatusViewed = (statusId: string) => {
        if (!currentUser) return
        const next = statuses.map((s) =>
            s.id === statusId && !s.viewed_by.includes(currentUser.id)
                ? { ...s, viewed_by: [...s.viewed_by, currentUser.id] }
                : s
        )
        setStatuses(next)
        saveGuestStatuses(currentUser.id, next)
    }

    const startCall = (roomId: string, callType: 'voice' | 'video') => {
        const room = rooms.find((r) => r.id === roomId)
        if (!room) return
        const callId = 'call-' + Date.now()
        store.setActiveCall({
            id: callId,
            roomId,
            peerId: room.other_user_id || room.id,
            peerName: room.name,
            peerAvatar: room.image_url,
            type: callType,
            status: 'calling',
        })
    }

    const endCall = (durationSeconds = 0) => {
        const activeCall = useChatStore.getState().activeCall
        if (!activeCall || !currentUser) return
        const log: CallLog = {
            id: activeCall.id,
            room_id: activeCall.roomId,
            peer_id: activeCall.peerId,
            peer_name: activeCall.peerName,
            peer_avatar: activeCall.peerAvatar,
            call_type: activeCall.type,
            direction: 'outgoing',
            duration_seconds: durationSeconds,
            created_at: new Date().toISOString(),
        }
        const next = [log, ...callLogs]
        setCallLogs(next)
        saveGuestCalls(currentUser.id, next)
        store.setActiveCall(null)
    }

    return {
        ...store,
        rooms,
        messages,
        allMessages,
        loading,
        currentUser,
        activeRoomId,
        unreadCounts,
        roomModes,
        coachStyleByRoom,
        coachInsightsByRoom,
        typingRooms,
        contacts,
        isGuestUser,
        setActiveRoomId,
        sendMessage,
        editMessage,
        deleteMessage,
        reactToMessage,
        toggleStarMessage,
        togglePinMessage,
        forwardMessages,
        votePoll,
        sendTyping,
        searchUsers,
        createPrivateRoom,
        createGroupRoom,
        updateRoomFlag,
        clearChat,
        toggleBlockUser,
        updateProfile,
        uploadMedia,
        postStatus,
        markStatusViewed,
        startCall,
        endCall,
        setRoomMode,
        setCoachStyle,
        setCoachInsights,
    }
}
