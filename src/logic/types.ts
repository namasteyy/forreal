export type CoachMode = 'chill' | 'work' | 'love'
export type CoachStyle = 'Balanced' | 'Witty' | 'Warm' | 'Direct' | 'Flirty'
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'poll'
export type MessageStatus = 'sent' | 'delivered' | 'read'
export type NavTab = 'chats' | 'status' | 'calls' | 'starred' | 'archived' | 'settings'
export type ChatFilter = 'all' | 'unread' | 'groups' | 'favorites'
export type WallpaperOption = 'default' | 'emerald' | 'midnight' | 'warm' | 'minimal'

export interface UserProfile {
    id: string
    username: string
    avatar_url: string
    status: string
    is_online?: boolean
    last_seen?: string
    isGuest?: boolean
}

export interface RoomParticipant {
    user_id: string
    is_admin?: boolean
    profiles?: UserProfile
}

export interface Room {
    id: string
    name: string
    description?: string
    type: 'private' | 'group'
    image_url?: string
    is_online?: boolean
    last_seen?: string
    other_user_id?: string
    last_message?: string
    last_message_at?: string
    last_message_sender_id?: string
    last_message_status?: MessageStatus
    is_pinned?: boolean
    is_archived?: boolean
    is_muted?: boolean
    is_favorite?: boolean
    pinned_message_id?: string | null
    participants?: UserProfile[]
    room_participants?: RoomParticipant[]
    created_at?: string
}

export interface PollOption {
    id: string
    text: string
    votes: string[]
}

export interface PollData {
    question: string
    options: PollOption[]
    allowMultiple?: boolean
}

export interface Message {
    id: string
    room_id: string
    sender_id: string
    sender_name?: string
    content: string
    type: MessageType
    media_url?: string
    file_name?: string
    file_size?: number
    duration_seconds?: number
    reply_to_id?: string | null
    reactions?: Record<string, string[]>
    starred_by?: string[]
    is_pinned?: boolean
    edited_at?: string | null
    deleted_for_everyone?: boolean
    deleted_for?: string[]
    forwarded?: boolean
    status: MessageStatus
    created_at: string
    poll?: PollData
}

export interface CoachInsights {
    interestScore: number
    vibe: string
    partnerStyle?: string
    redFlags: string[]
    greenFlags: string[]
    icebreaker: string
    summary: string[]
    suggestions: string[]
    source?: 'groq' | 'local'
    analyzedAt?: string
    modeUsed?: CoachMode
    styleUsed?: CoachStyle
}

export interface StatusUpdate {
    id: string
    user_id: string
    username: string
    avatar_url: string
    type: 'text' | 'image'
    content: string
    background_color?: string
    caption?: string
    viewed_by: string[]
    created_at: string
    expires_at: string
}

export interface CallLog {
    id: string
    room_id: string
    peer_id: string
    peer_name: string
    peer_avatar?: string
    call_type: 'voice' | 'video'
    direction: 'outgoing' | 'incoming' | 'missed'
    duration_seconds: number
    created_at: string
}

export interface PrivacySettings {
    readReceipts: boolean
    showLastSeen: boolean
    showProfilePhoto: boolean
    notificationsEnabled: boolean
    soundEnabled: boolean
}
