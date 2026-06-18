"use client"

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/backend/supabase/client'
import { useChatStore } from '@/logic/store'

const getCookie = (name: string) => {
    if (typeof document === 'undefined') return null
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return decodeURIComponent(parts.pop()?.split(';').shift() || '')
    return null
}

const MOCK_CONTACTS = [
    { id: 'sarah-id', username: 'Sarah', avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Sarah', status: 'Coffee lover ☕ | Always chill' },
    { id: 'marcus-id', username: 'Marcus', avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Marcus', status: 'Focusing on Q3 metrics 📈' },
    { id: 'jessica-id', username: 'Jessica', avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Jessica', status: 'Catching flights, not feelings ✈️' }
]

const DEFAULT_GUEST_ROOMS = [
    {
        id: 'room-sarah',
        name: 'Sarah',
        type: 'private',
        image_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Sarah',
        is_online: true,
        other_user_id: 'sarah-id',
        last_message: 'Maybe around 4 PM? I have to finish a quick task first.',
        last_message_at: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
    },
    {
        id: 'room-marcus',
        name: 'Marcus',
        type: 'private',
        image_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Marcus',
        is_online: false,
        other_user_id: 'marcus-id',
        last_message: 'Hi, did you get a chance to review the Q3 slide deck yet?',
        last_message_at: new Date(Date.now() - 10800000).toISOString() // 3 hours ago
    },
    {
        id: 'room-jessica',
        name: 'Jessica',
        type: 'private',
        image_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Jessica',
        is_online: true,
        other_user_id: 'jessica-id',
        last_message: "It's much better now that you texted. Can't wait to see you!",
        last_message_at: new Date(Date.now() - 18000000).toISOString() // 5 hours ago
    }
]

const DEFAULT_GUEST_MESSAGES = [
    {
        id: 'msg-s1',
        room_id: 'room-sarah',
        sender_id: 'sarah-id',
        content: 'Hey! Are we still on for coffee later? ☕',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 7200000).toISOString()
    },
    {
        id: 'msg-s2',
        room_id: 'room-sarah',
        sender_id: 'guest-user-id',
        content: 'Yeah, totally! What time works for you?',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 5400000).toISOString()
    },
    {
        id: 'msg-s3',
        room_id: 'room-sarah',
        sender_id: 'sarah-id',
        content: 'Maybe around 4 PM? I have to finish a quick task first. Let me know if that works!',
        type: 'text',
        status: 'delivered',
        created_at: new Date(Date.now() - 3600000).toISOString()
    },
    {
        id: 'msg-m1',
        room_id: 'room-marcus',
        sender_id: 'marcus-id',
        content: "Hi, did you get a chance to review the Q3 slide deck yet? Let's make sure the metrics are locked in.",
        type: 'text',
        status: 'delivered',
        created_at: new Date(Date.now() - 10800000).toISOString()
    },
    {
        id: 'msg-j1',
        room_id: 'room-jessica',
        sender_id: 'jessica-id',
        content: 'Thinking of you... hope your day is going well! ❤️',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
        id: 'msg-j2',
        room_id: 'room-jessica',
        sender_id: 'guest-user-id',
        content: 'Aww, thank you! Hope yours is too.',
        type: 'text',
        status: 'read',
        created_at: new Date(Date.now() - 43200000).toISOString()
    },
    {
        id: 'msg-j3',
        room_id: 'room-jessica',
        sender_id: 'jessica-id',
        content: "It's much better now that you texted. Can't wait to see you this weekend!",
        type: 'text',
        status: 'delivered',
        created_at: new Date(Date.now() - 18000000).toISOString()
    }
]

const getGuestRooms = (userId: string) => {
    if (typeof window === 'undefined') return DEFAULT_GUEST_ROOMS
    const stored = localStorage.getItem(`forreal_guest_rooms_${userId}`)
    if (stored) return JSON.parse(stored)
    localStorage.setItem(`forreal_guest_rooms_${userId}`, JSON.stringify(DEFAULT_GUEST_ROOMS))
    return DEFAULT_GUEST_ROOMS
}

const saveGuestRooms = (userId: string, rooms: any[]) => {
    if (typeof window === 'undefined') return
    localStorage.setItem(`forreal_guest_rooms_${userId}`, JSON.stringify(rooms))
}

const getGuestMessages = (userId: string) => {
    if (typeof window === 'undefined') return DEFAULT_GUEST_MESSAGES
    const stored = localStorage.getItem(`forreal_guest_messages_${userId}`)
    if (stored) {
        const list = JSON.parse(stored)
        return list.map((m: any) => m.sender_id === 'guest-user-id' ? { ...m, sender_id: userId } : m)
    }
    const mappedDefault = DEFAULT_GUEST_MESSAGES.map((m: any) => m.sender_id === 'guest-user-id' ? { ...m, sender_id: userId } : m)
    localStorage.setItem(`forreal_guest_messages_${userId}`, JSON.stringify(mappedDefault))
    return mappedDefault
}

const saveGuestMessages = (userId: string, messages: any[]) => {
    if (typeof window === 'undefined') return
    localStorage.setItem(`forreal_guest_messages_${userId}`, JSON.stringify(messages))
}

export function useChat() {
    const {
        currentUser,
        activeRoomId,
        rooms,
        messages,
        unreadCounts,
        roomModes,
        setCurrentUser,
        setActiveRoomId,
        setRooms,
        setMessages,
        addMessage,
        updateMessage,
        setUnreadCount,
        setRoomMode
    } = useChatStore()
    const [loading, setLoading] = useState(true)
    const [typingRooms, setTypingRooms] = useState<Record<string, boolean>>({})

    // Fetch current user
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

            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single()

                if (profile) {
                    setCurrentUser(profile)
                    // Auto-update status if it has the old branding
                    if (profile.status === 'Hey there! I am using WhatsApp.') {
                        const newStatus = 'Hey there! I am using ForReal.'
                        supabase.from('profiles').update({ status: newStatus }).eq('id', user.id).then(() => {
                            setCurrentUser({ ...profile, status: newStatus })
                        })
                    }
                } else {
                    // If auth user exists but profile is missing, set a placeholder
                    // to allow MainLayout to redirect to /setup-profile
                    setCurrentUser({
                        id: user.id,
                        username: '',
                        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${user.email || user.id}`,
                        status: 'Hey there! I am using ForReal.'
                    })
                }
            } else {
                setCurrentUser(null)
            }
            setLoading(false)
        }
        fetchUser()
    }, [setCurrentUser])

    // Fetch rooms
    useEffect(() => {
        if (!currentUser) return

        const fetchRooms = async () => {
            if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
                const guestRooms = getGuestRooms(currentUser.id)
                setRooms(guestRooms)
                return
            }

            const { data } = await supabase
                .from('room_participants')
                .select(`
          room_id,
          rooms (
            id,
            name,
            type,
            image_url,
            room_participants (
              user_id,
              profiles (
                username,
                avatar_url,
                is_online,
                last_seen
              )
            )
          )
        `)
                .eq('user_id', currentUser.id)

            if (data) {
                const formattedRooms = data.map((item: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                    const room = item.rooms
                    // For private chats, get the other user's details
                    if (room.type === 'private') {
                        const otherParticipant = room.room_participants.find(
                            (p: any) => p.user_id !== currentUser.id // eslint-disable-line @typescript-eslint/no-explicit-any
                        )
                        if (otherParticipant) {
                            room.name = otherParticipant.profiles.username
                            room.image_url = otherParticipant.profiles.avatar_url
                            room.is_online = otherParticipant.profiles.is_online
                            room.last_seen = otherParticipant.profiles.last_seen
                            room.other_user_id = otherParticipant.user_id
                        } else {
                            room.is_invalid = true
                        }
                    }
                    return room
                })
                    .filter((r: any) => !r.is_invalid) // eslint-disable-line @typescript-eslint/no-explicit-any

                // Deduplicate private rooms
                const uniqueRooms = formattedRooms.reduce((acc: any[], current: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                    if (current.type === 'private' && current.other_user_id) {
                        const existingIndex = acc.findIndex(r => r.type === 'private' && r.other_user_id === current.other_user_id)
                        if (existingIndex > -1) {
                            return acc
                        }
                    }
                    acc.push(current)
                    return acc
                }, [])

                setRooms(uniqueRooms)
            }
        }

        // Initial fetch
        fetchRooms()

        // 🔄 Auto-refresh rooms every 5 seconds to update online status
        const roomsInterval = setInterval(() => {
            fetchRooms()
        }, 5000) // Poll every 5 seconds

        return () => {
            clearInterval(roomsInterval)
        }
    }, [currentUser, setRooms])

    // Fetch initial unread counts
    useEffect(() => {
        if (!currentUser) return

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const fetchGuestUnreadCounts = () => {
                const allMsgs = getGuestMessages(currentUser.id)
                const counts: Record<string, number> = {}
                const roomsGrouped: Record<string, any[]> = allMsgs.reduce((acc: any, msg: any) => {
                    if (!acc[msg.room_id]) acc[msg.room_id] = []
                    acc[msg.room_id].push(msg)
                    return acc
                }, {})

                Object.entries(roomsGrouped).forEach(([roomId, msgs]) => {
                    const sortedMsgs = [...msgs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    let unrespondedCount = 0
                    for (const msg of sortedMsgs) {
                        if (msg.sender_id === currentUser.id) {
                            break
                        } else {
                            unrespondedCount++
                        }
                    }
                    if (unrespondedCount > 0) {
                        counts[roomId] = unrespondedCount
                    }
                })

                const currentUnread = useChatStore.getState().unreadCounts
                Object.entries(counts).forEach(([roomId, count]) => {
                    if (currentUnread[roomId] !== count) {
                        setUnreadCount(roomId, count)
                    }
                })
            }
            fetchGuestUnreadCounts()
            return
        }

        const fetchUnreadCounts = async () => {
            // Logic: For each room, find the timestamp of the last message sent by the current user.
            // Then count all messages from others that were sent AFTER that timestamp.

            // 1. Get last message timestamp for current user across all rooms
            const { data: userLastMessages } = await supabase
                .rpc('get_last_user_messages', { user_id_param: currentUser.id })

            // 2. We'll fallback to a manual query if RPC isn't available or for simplicity in this logic
            // Actually, let's use a simpler approach: 
            // Count messages where sender_id != current_user and status != 'read' 
            // OR even better: just count all messages from others in each room 
            // that occurred after the most recent message from current user.

            const { data: allRoomsMessages } = await supabase
                .from('messages')
                .select('room_id, sender_id, created_at')
                .order('created_at', { ascending: false })

            if (allRoomsMessages) {
                const counts: Record<string, number> = {}
                const roomProcessedMap: Record<string, boolean> = {}

                // Group by room
                const roomsGrouped: Record<string, any[]> = allRoomsMessages.reduce((acc: any, msg) => {
                    if (!acc[msg.room_id]) acc[msg.room_id] = []
                    acc[msg.room_id].push(msg)
                    return acc
                }, {})

                Object.entries(roomsGrouped).forEach(([roomId, msgs]) => {
                    let unrespondedCount = 0
                    for (const msg of msgs) {
                        if (msg.sender_id === currentUser.id) {
                            // Found user's last response, stop counting
                            break
                        } else {
                            // Message from someone else that appeared after user's last response
                            unrespondedCount++
                        }
                    }
                    if (unrespondedCount > 0) {
                        counts[roomId] = unrespondedCount
                    }
                })

                const currentUnread = useChatStore.getState().unreadCounts
                Object.entries(counts).forEach(([roomId, count]) => {
                    if (currentUnread[roomId] !== count) {
                        setUnreadCount(roomId, count)
                    }
                })
            }
        }

        fetchUnreadCounts()

        // Global message subscription for unread notifications
        const globalChannel = supabase
            .channel('global-messages')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
            }, (payload) => {
                const newMsg = payload.new
                if (newMsg.sender_id !== currentUser.id) {
                    if (newMsg.room_id !== activeRoomId) {
                        // Increment unread count for the room using state fetched directly
                        const latestUnreadCounts = useChatStore.getState().unreadCounts
                        const currentCount = latestUnreadCounts[newMsg.room_id] || 0
                        setUnreadCount(newMsg.room_id, currentCount + 1)
                    }
                }
            })
            .subscribe()

        return () => {
            supabase.removeChannel(globalChannel)
        }
    }, [currentUser, activeRoomId, setUnreadCount])

    // Fetch messages for active room
    useEffect(() => {
        if (!activeRoomId) {
            setMessages([])
            return
        }

        if (currentUser && (currentUser.id.startsWith('guest-') || currentUser.isGuest)) {
            const fetchGuestMessages = () => {
                const allMsgs = getGuestMessages(currentUser.id)
                const filtered = allMsgs.filter((m: any) => m.room_id === activeRoomId)
                setMessages(filtered)
            }
            fetchGuestMessages()

            // Mark all messages from other user as read
            const allMsgs = getGuestMessages(currentUser.id)
            const updated = allMsgs.map((m: any) => {
                if (m.room_id === activeRoomId && m.sender_id !== currentUser.id && m.status !== 'read') {
                    return { ...m, status: 'read' }
                }
                return m
            })
            saveGuestMessages(currentUser.id, updated)

            const pollInterval = setInterval(() => {
                fetchGuestMessages()
            }, 1000)

            return () => {
                clearInterval(pollInterval)
            }
        }

        const fetchMessages = async () => {
            const { data } = await supabase
                .from('messages')
                .select('*')
                .eq('room_id', activeRoomId)
                .order('created_at', { ascending: true })

            if (data) setMessages(data)
        }

        // Initial fetch
        fetchMessages()

        // 🔄 Auto-refresh every 1 second for real-time updates
        const pollInterval = setInterval(() => {
            fetchMessages()
        }, 1000) // Poll every 1 second

        // Realtime subscription with status logging
        const channel = supabase
            .channel(`room:${activeRoomId}`, {
                config: {
                    broadcast: { self: false }
                }
            })
            .on('broadcast', { event: 'typing' }, (payload) => {
                console.log('⌨️ Someone is typing...', payload)
                setTypingRooms(prev => ({ ...prev, [activeRoomId]: true }))
                setTimeout(() => {
                    setTypingRooms(prev => ({ ...prev, [activeRoomId]: false }))
                }, 2000)
            })
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `room_id=eq.${activeRoomId}`,
            }, (payload) => {
                console.log('📨 New message received:', payload.new)
                addMessage(payload.new)

                // If the message is from the other person, mark it as read immediately
                if (payload.new.sender_id !== currentUser?.id) {
                    supabase.from('messages').update({ status: 'read' }).eq('id', payload.new.id).then()
                }
            })
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'messages',
                filter: `room_id=eq.${activeRoomId}`,
            }, (payload) => {
                console.log('🔄 Message updated:', payload.new)
                updateMessage(payload.new.id, payload.new)
            })
            .subscribe((status) => {
                console.log('🔌 Subscription status:', status)
                if (status === 'SUBSCRIBED') {
                    console.log('✅ Real-time subscription active for room:', activeRoomId)
                }
            })

        // Mark unread messages as read when entering room
        const markAsRead = async () => {
            if (!currentUser) return
            const { error, count } = await supabase
                .from('messages')
                .update({ status: 'read' })
                .eq('room_id', activeRoomId)
                .neq('sender_id', currentUser.id)
                .in('status', ['sent', 'delivered'])
                .select() // Select is needed to return count/data with RLS? Usually update returns count if specified.

            if (error) {
                console.error('❌ Error marking messages as read:', error)
            } else {
                console.log(`✅ Marked ${count || '?'} messages as read`)
                // setUnreadCount(activeRoomId, 0) // REMOVED: Only clear when responding
            }
        }
        markAsRead()

        return () => {
            console.log('🔌 Unsubscribing from room:', activeRoomId)
            clearInterval(pollInterval) // Clean up polling
            supabase.removeChannel(channel)
        }
    }, [activeRoomId, setMessages, addMessage, updateMessage, currentUser])

    // Safety: Ensure active room exists in rooms list
    useEffect(() => {
        if (!activeRoomId || !currentUser) return
        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) return

        const activeRoomExists = rooms.find(r => r.id === activeRoomId)
        if (!activeRoomExists) {
            console.log('⚠️ Active room not in list, fetching details...', activeRoomId)
            const fetchActiveRoom = async () => {
                const { data } = await supabase
                    .from('room_participants')
                    .select(`
                      room_id,
                      rooms (
                        id,
                        name,
                        type,
                        image_url,
                        room_participants (
                          user_id,
                          profiles (
                            username,
                            avatar_url,
                            is_online,
                            last_seen
                          )
                        )
                      )
                    `)
                    .eq('room_id', activeRoomId)
                    .eq('user_id', currentUser.id)
                    .single()

                if (data && data.rooms) {
                    const room = data.rooms as any
                    if (room.type === 'private') {
                        const otherParticipant = room.room_participants.find(
                            (p: any) => p.user_id !== currentUser.id
                        )
                        if (otherParticipant) {
                            room.name = otherParticipant.profiles.username
                            room.image_url = otherParticipant.profiles.avatar_url
                            room.is_online = otherParticipant.profiles.is_online
                            room.last_seen = otherParticipant.profiles.last_seen
                            room.other_user_id = otherParticipant.user_id
                        }
                    }
                    // Add to rooms list to resolve "Loading..." state
                    setRooms([...rooms, room])
                }
            }
            fetchActiveRoom()
        }
    }, [activeRoomId, rooms, currentUser, setRooms])

    // Auto-initialize mode for guest rooms when active room changes
    useEffect(() => {
        if (!activeRoomId || !currentUser) return
        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const currentMode = roomModes[activeRoomId]
            if (!currentMode) {
                if (activeRoomId === 'room-sarah') setRoomMode(activeRoomId, 'chill')
                else if (activeRoomId === 'room-marcus') setRoomMode(activeRoomId, 'work')
                else if (activeRoomId === 'room-jessica') setRoomMode(activeRoomId, 'love')
                else setRoomMode(activeRoomId, 'chill')
            }
        }
    }, [activeRoomId, currentUser, roomModes, setRoomMode])

    const sendMessage = async (content: string, type: 'text' | 'image' | 'audio' = 'text') => {
        if (!currentUser || !activeRoomId) return

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const newMsg = {
                id: 'msg-' + Date.now(),
                room_id: activeRoomId,
                sender_id: currentUser.id,
                content,
                type,
                status: 'sent',
                created_at: new Date().toISOString()
            }

            const currentMsgs = getGuestMessages(currentUser.id)
            const updatedMessages = [...currentMsgs, newMsg]
            saveGuestMessages(currentUser.id, updatedMessages)

            const currentRoom = rooms.find(r => r.id === activeRoomId)
            const updatedRooms = rooms.map(r => r.id === activeRoomId ? { ...r, last_message: content, last_message_at: newMsg.created_at } : r)
            saveGuestRooms(currentUser.id, updatedRooms)
            setRooms(updatedRooms)
            addMessage(newMsg)

            // Simulate partner typing and reply
            const otherUserId = currentRoom?.other_user_id || 'partner-id'
            setTypingRooms(prev => ({ ...prev, [activeRoomId]: true }))

            setTimeout(() => {
                setTypingRooms(prev => ({ ...prev, [activeRoomId]: false }))

                let responseText = "That sounds interesting! Let's chat more about it."
                const lowerContent = content.toLowerCase()

                if (otherUserId === 'sarah-id') {
                    if (lowerContent.includes('coffee') || lowerContent.includes('time') || lowerContent.includes('4')) {
                        responseText = "Sounds perfect! See you at 4 PM ☕"
                    } else if (lowerContent.includes('how') || lowerContent.includes('going')) {
                        responseText = "Pretty good, just wrapping up some things. How about you?"
                    } else {
                        responseText = "Haha love that! Let's talk more when we meet."
                    }
                } else if (otherUserId === 'marcus-id') {
                    if (lowerContent.includes('yes') || lowerContent.includes('reviewed') || lowerContent.includes('slide') || lowerContent.includes('deck')) {
                        responseText = "Excellent, thanks. Please update slide 5 with the latest numbers."
                    } else if (lowerContent.includes('no') || lowerContent.includes('not yet')) {
                        responseText = "No problem, please try to look at it before the 5 PM sync."
                    } else {
                        responseText = "Thanks for the update. Let's make sure we align on this."
                    }
                } else if (otherUserId === 'jessica-id') {
                    if (lowerContent.includes('love') || lowerContent.includes('miss') || lowerContent.includes('see')) {
                        responseText = "Aww, you're the best! Miss you too. Can't wait for dinner ❤️"
                    } else if (lowerContent.includes('weekend')) {
                        responseText = "Yes! I've been looking forward to it all week."
                    } else {
                        responseText = "That is so sweet of you to say! Tell me more about your day."
                    }
                }

                const replyMsg = {
                    id: 'msg-' + (Date.now() + 1),
                    room_id: activeRoomId,
                    sender_id: otherUserId,
                    content: responseText,
                    type: 'text' as const,
                    status: 'delivered' as const,
                    created_at: new Date().toISOString()
                }

                const currentMsgsAfter = getGuestMessages(currentUser.id)
                saveGuestMessages(currentUser.id, [...currentMsgsAfter, replyMsg])

                const curRooms = getGuestRooms(currentUser.id)
                const updatedRms = curRooms.map((r: any) => r.id === activeRoomId ? { ...r, last_message: responseText, last_message_at: replyMsg.created_at } : r)
                saveGuestRooms(currentUser.id, updatedRms)
                setRooms(updatedRms)
                addMessage(replyMsg)
            }, 1500)

            setUnreadCount(activeRoomId, 0)
            return
        }

        // Check if recipient is online to determine initial status
        let initialStatus = 'sent'
        const currentRoom = rooms.find(r => r.id === activeRoomId)
        if (currentRoom && currentRoom.is_online) {
            initialStatus = 'delivered'
        }

        // Insert message into database - real-time subscription will add it to UI
        const { error } = await supabase.from('messages').insert({
            room_id: activeRoomId,
            sender_id: currentUser.id,
            content,
            type,
            status: initialStatus
        })

        if (error) {
            console.error('Error sending message:', error)
        } else {
            // Successfully sent a message, so this chat is now "responded"
            setUnreadCount(activeRoomId, 0)
        }
    }

    const deleteMessage = async (messageId: string) => {
        if (!currentUser) return

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            setMessages(messages.filter(m => m.id !== messageId))
            const currentMsgs = getGuestMessages(currentUser.id)
            saveGuestMessages(currentUser.id, currentMsgs.filter((m: any) => m.id !== messageId))
            return
        }

        // Optimistic update
        setMessages(messages.filter(m => m.id !== messageId))

        const { error } = await supabase
            .from('messages')
            .delete()
            .eq('id', messageId)

        if (error) {
            console.error('Error deleting message:', error)
            // Revert on error? For now, fetchMessages will handle sync
            const { data } = await supabase.from('messages').select('*').eq('id', messageId).single()
            if (data) addMessage(data)
        }
    }

    const reactToMessage = async (messageId: string, emoji: string) => {
        if (!currentUser) return

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const message = messages.find(m => m.id === messageId)
            if (!message) return
            const currentReactions = message.reactions || {}
            const newReactions = { ...currentReactions }
            const userIds = newReactions[emoji] || []

            if (userIds.includes(currentUser.id)) {
                newReactions[emoji] = userIds.filter((id: string) => id !== currentUser.id)
            } else {
                newReactions[emoji] = [...userIds, currentUser.id]
            }

            if (newReactions[emoji].length === 0) {
                delete newReactions[emoji]
            }

            updateMessage(messageId, { reactions: newReactions })
            const currentMsgs = getGuestMessages(currentUser.id)
            saveGuestMessages(currentUser.id, currentMsgs.map((m: any) => m.id === messageId ? { ...m, reactions: newReactions } : m))
            return
        }

        // Find message
        const message = messages.find(m => m.id === messageId)
        if (!message) return

        const currentReactions = message.reactions || {}
        const newReactions = { ...currentReactions }
        const userIds = newReactions[emoji] || []

        if (userIds.includes(currentUser.id)) {
            // Remove reaction
            newReactions[emoji] = userIds.filter((id: string) => id !== currentUser.id)
        } else {
            // Add reaction
            newReactions[emoji] = [...userIds, currentUser.id]
        }

        // Clean up empty keys
        if (newReactions[emoji].length === 0) {
            delete newReactions[emoji]
        }

        // Optimistic UI
        updateMessage(messageId, { reactions: newReactions })

        const { error } = await supabase
            .from('messages')
            .update({ reactions: newReactions })
            .eq('id', messageId)

        if (error) {
            console.error('Error reacting:', error)
            updateMessage(messageId, { reactions: currentReactions })
        }
    }

    const sendTyping = async () => {
        if (!activeRoomId) return
        if (currentUser?.id.startsWith('guest-') || currentUser?.isGuest) return

        await supabase.channel(`room:${activeRoomId}`).send({
            type: 'broadcast',
            event: 'typing',
            payload: { userId: currentUser?.id },
        })
    }

    const searchUsers = useCallback(async (query: string) => {
        if (!query.trim()) return []
        if (currentUser && (currentUser.id.startsWith('guest-') || currentUser.isGuest)) {
            return MOCK_CONTACTS.filter(c => c.username.toLowerCase().includes(query.toLowerCase()))
        }

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .ilike('username', `%${query}%`)
                .neq('id', currentUser?.id || '00000000-0000-0000-0000-000000000000')
                .limit(10)
                
            if (error) {
                console.error('Search error:', error)
                return []
            }
            return data || []
        } catch (e) {
            console.error('Search exception:', e)
            return []
        }
    }, [currentUser])

    // Simple UUID generator to avoid crypto issues
    const uuidv4 = () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8)
            return v.toString(16)
        })
    }

    const createPrivateRoom = async (otherUserId: string) => {
        if (!currentUser) return null

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const existingRoom = rooms.find(r => r.type === 'private' && r.other_user_id === otherUserId)
            if (existingRoom) {
                return existingRoom.id
            }
            const newRoomId = 'room-' + otherUserId
            const contact = MOCK_CONTACTS.find(c => c.id === otherUserId)
            const newRoomObj = {
                id: newRoomId,
                created_at: new Date().toISOString(),
                type: 'private',
                name: contact?.username || 'User',
                image_url: contact?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${otherUserId}`,
                other_user_id: otherUserId,
                is_online: true,
                last_message: 'Chat started',
                last_message_at: new Date().toISOString()
            }
            const updatedRooms = [newRoomObj, ...rooms]
            saveGuestRooms(currentUser.id, updatedRooms)
            setRooms(updatedRooms)
            return newRoomId
        }

        // 1. Check if room exists in local state
        const existingRoom = rooms.find(r => r.type === 'private' && r.other_user_id === otherUserId)
        if (existingRoom) {
            return existingRoom.id
        }

        // 2. Check server-side for existing room
        const { data: existingRoomData } = await supabase
            .from('room_participants')
            .select('room_id')
            .eq('user_id', currentUser.id)
            .in('room_id', (
                await supabase
                    .from('room_participants')
                    .select('room_id')
                    .eq('user_id', otherUserId)
                    .then(({ data }) => data?.map(d => d.room_id) || [])
            ) as any) // eslint-disable-line @typescript-eslint/no-explicit-any
            .limit(1)
            .maybeSingle()

        if (existingRoomData) {
            return existingRoomData.room_id
        }

        // 3. Create new room with client-side ID
        const newRoomId = uuidv4()

        const { error: roomError } = await supabase
            .from('rooms')
            .insert({ id: newRoomId, type: 'private' })

        if (roomError) {
            console.error('Error creating room:', roomError)
            return null
        }

        // 4. Add participants
        const { error: participantError } = await supabase.from('room_participants').insert([
            { room_id: newRoomId, user_id: currentUser.id },
            { room_id: newRoomId, user_id: otherUserId }
        ])

        if (participantError) {
            console.error('Error adding participants:', participantError)
            return null
        }

        // Force refresh rooms (simple way)
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', otherUserId).single()

        const newRoomObj = {
            id: newRoomId,
            created_at: new Date().toISOString(),
            type: 'private',
            name: profile?.username || 'User',
            image_url: profile?.avatar_url,
            other_user_id: otherUserId,
            room_participants: [] // Simplified
        }

        setRooms([newRoomObj, ...rooms])

        return newRoomId
    }

    const updateProfile = async (updates: { username?: string, status?: string }) => {
        if (!currentUser) return

        if (currentUser.id.startsWith('guest-') || currentUser.isGuest) {
            const updated = { ...currentUser, ...updates }
            setCurrentUser(updated)
            document.cookie = `forreal_guest_user=${encodeURIComponent(JSON.stringify(updated))}; path=/; max-age=31536000`
            return
        }

        const { error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', currentUser.id)

        if (!error) {
            setCurrentUser({ ...currentUser, ...updates })
        }

        return error
    }

    return {
        rooms,
        messages,
        loading,
        currentUser,
        activeRoomId,
        unreadCounts,
        roomModes,
        typingRooms,
        setActiveRoomId,
        sendMessage,
        sendTyping,
        searchUsers,
        createPrivateRoom,
        updateProfile,
        deleteMessage,
        reactToMessage,
        setRoomMode,
    }
}
