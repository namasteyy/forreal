import test from 'node:test'
import assert from 'node:assert/strict'
import { useChatStore } from './store.ts'
import type { Message } from './types.ts'

test('useChatStore isolates coach insights per roomId', () => {
    const store = useChatStore.getState()

    store.setCoachInsights('room-a', {
        interestScore: 91,
        vibe: 'Warm',
        redFlags: [],
        greenFlags: ['High engagement'],
        icebreaker: 'Hey!',
        summary: ['Point 1'],
        suggestions: ['Reply 1'],
    })

    store.setCoachInsights('room-b', {
        interestScore: 42,
        vibe: 'Brief',
        redFlags: ['Short replies'],
        greenFlags: [],
        icebreaker: 'Quick check-in',
        summary: ['Point 2'],
        suggestions: ['Reply 2'],
    })

    const next = useChatStore.getState()
    assert.equal(next.coachInsightsByRoom['room-a']?.interestScore, 91)
    assert.equal(next.coachInsightsByRoom['room-b']?.interestScore, 42)
})

test('useChatStore deduplicates messages and updates/removes cleanly', () => {
    const store = useChatStore.getState()
    store.setMessages([])
    store.setAllMessages([])

    const msg: Message = {
        id: 'msg-1',
        room_id: 'room-a',
        sender_id: 'u1',
        content: 'Hello',
        type: 'text',
        status: 'sent',
        created_at: new Date().toISOString(),
    }

    store.addMessage(msg)
    store.addMessage(msg)
    assert.equal(useChatStore.getState().messages.length, 1)
    assert.equal(useChatStore.getState().allMessages.length, 1)

    store.updateMessage('msg-1', { content: 'Hello edited', status: 'read' })
    assert.equal(useChatStore.getState().messages[0]?.content, 'Hello edited')
    assert.equal(useChatStore.getState().messages[0]?.status, 'read')

    store.removeMessage('msg-1')
    assert.equal(useChatStore.getState().messages.length, 0)
    assert.equal(useChatStore.getState().allMessages.length, 0)
})
