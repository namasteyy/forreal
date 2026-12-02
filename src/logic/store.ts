import { create } from 'zustand'
import type {
    CallLog,
    ChatFilter,
    CoachInsights,
    CoachMode,
    CoachStyle,
    Message,
    NavTab,
    PrivacySettings,
    Room,
    StatusUpdate,
    UserProfile,
    WallpaperOption,
} from './types'

export interface ActiveCallState {
    id: string
    roomId: string
    peerId: string
    peerName: string
    peerAvatar?: string
    type: 'voice' | 'video'
    status: 'calling' | 'ringing' | 'connected' | 'ended'
    startedAt?: number
}

interface ChatState {
    currentUser: UserProfile | null
    activeRoomId: string | null
    rooms: Room[]
    messages: Message[]
    allMessages: Message[]
    unreadCounts: Record<string, number>
    roomModes: Record<string, CoachMode | null>
    coachStyleByRoom: Record<string, CoachStyle>
    coachInsightsByRoom: Record<string, CoachInsights | null>
    activeNavTab: NavTab
    chatFilter: ChatFilter
    isContactInfoOpen: boolean
    isCoachOpen: boolean
    activeCall: ActiveCallState | null
    statuses: StatusUpdate[]
    callLogs: CallLog[]
    blockedUserIds: string[]
    wallpaper: WallpaperOption
    privacySettings: PrivacySettings

    setCurrentUser: (user: UserProfile | null) => void
    setActiveRoomId: (roomId: string | null) => void
    setRooms: (rooms: Room[]) => void
    setMessages: (messages: Message[]) => void
    setAllMessages: (messages: Message[]) => void
    addMessage: (message: Message) => void
    updateMessage: (id: string, updates: Partial<Message>) => void
    removeMessage: (id: string) => void
    setUnreadCount: (roomId: string, count: number) => void
    setRoomMode: (roomId: string, mode: CoachMode | null) => void
    setCoachStyle: (roomId: string, style: CoachStyle) => void
    setCoachInsights: (roomId: string, insights: CoachInsights | null) => void
    setActiveNavTab: (tab: NavTab) => void
    setChatFilter: (filter: ChatFilter) => void
    setContactInfoOpen: (open: boolean) => void
    setCoachOpen: (open: boolean) => void
    setActiveCall: (call: ActiveCallState | null) => void
    setStatuses: (statuses: StatusUpdate[]) => void
    setCallLogs: (logs: CallLog[]) => void
    setBlockedUserIds: (ids: string[]) => void
    setWallpaper: (wallpaper: WallpaperOption) => void
    setPrivacySettings: (settings: Partial<PrivacySettings>) => void
}

export const useChatStore = create<ChatState>((set) => ({
    currentUser: null,
    activeRoomId: null,
    rooms: [],
    messages: [],
    allMessages: [],
    unreadCounts: {},
    roomModes: {},
    coachStyleByRoom: {},
    coachInsightsByRoom: {},
    activeNavTab: 'chats',
    chatFilter: 'all',
    isContactInfoOpen: false,
    isCoachOpen: false,
    activeCall: null,
    statuses: [],
    callLogs: [],
    blockedUserIds: [],
    wallpaper: 'default',
    privacySettings: {
        readReceipts: true,
        showLastSeen: true,
        showProfilePhoto: true,
        notificationsEnabled: true,
        soundEnabled: true,
    },

    setCurrentUser: (user) => set({ currentUser: user }),
    setActiveRoomId: (roomId) => set({ activeRoomId: roomId }),
    setRooms: (rooms) => set({ rooms }),
    setMessages: (messages) => set({ messages }),
    setAllMessages: (allMessages) => set({ allMessages }),
    addMessage: (message) =>
        set((state) => {
            const existsInMessages = state.messages.some((m) => m.id === message.id)
            const existsInAll = state.allMessages.some((m) => m.id === message.id)
            return {
                messages: existsInMessages ? state.messages : [...state.messages, message],
                allMessages: existsInAll ? state.allMessages : [...state.allMessages, message],
            }
        }),
    updateMessage: (id, updates) =>
        set((state) => ({
            messages: state.messages.map((m) => (m.id === id ? { ...m, ...updates } : m)),
            allMessages: state.allMessages.map((m) => (m.id === id ? { ...m, ...updates } : m)),
        })),
    removeMessage: (id) =>
        set((state) => ({
            messages: state.messages.filter((m) => m.id !== id),
            allMessages: state.allMessages.filter((m) => m.id !== id),
        })),
    setUnreadCount: (roomId, count) =>
        set((state) => ({
            unreadCounts: { ...state.unreadCounts, [roomId]: count },
        })),
    setRoomMode: (roomId, mode) =>
        set((state) => ({
            roomModes: { ...state.roomModes, [roomId]: mode },
        })),
    setCoachStyle: (roomId, style) =>
        set((state) => ({
            coachStyleByRoom: { ...state.coachStyleByRoom, [roomId]: style },
        })),
    setCoachInsights: (roomId, insights) =>
        set((state) => ({
            coachInsightsByRoom: { ...state.coachInsightsByRoom, [roomId]: insights },
        })),
    setActiveNavTab: (activeNavTab) => set({ activeNavTab }),
    setChatFilter: (chatFilter) => set({ chatFilter }),
    setContactInfoOpen: (isContactInfoOpen) => set({ isContactInfoOpen }),
    setCoachOpen: (isCoachOpen) => set({ isCoachOpen }),
    setActiveCall: (activeCall) => set({ activeCall }),
    setStatuses: (statuses) => set({ statuses }),
    setCallLogs: (callLogs) => set({ callLogs }),
    setBlockedUserIds: (blockedUserIds) => set({ blockedUserIds }),
    setWallpaper: (wallpaper) => set({ wallpaper }),
    setPrivacySettings: (settings) =>
        set((state) => ({
            privacySettings: { ...state.privacySettings, ...settings },
        })),
}))
