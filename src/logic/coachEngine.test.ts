import test from 'node:test'
import assert from 'node:assert/strict'
import {
    buildLocalFallbackAnalysis,
    normalizeGroqResponse,
    normalizeMessagesForAnalysis,
} from './coachEngine.ts'

test('normalizeMessagesForAnalysis replaces media URLs with semantic placeholders and caps window at 60', () => {
    const oversized = Array.from({ length: 75 }, (_, i) => ({
        role: (i % 2 === 0 ? 'user' : 'partner') as 'user' | 'partner',
        content: `msg-${i}`,
    }))

    const normalized = normalizeMessagesForAnalysis(oversized, 'Alex', 'Sarah')
    assert.equal(normalized.length, 60)
    assert.equal(normalized[0]?.content, 'msg-15')

    const media = normalizeMessagesForAnalysis(
        [
            { role: 'partner', content: 'data:image/png;base64,abc', type: 'image' },
            { role: 'user', content: 'blob:audio', type: 'audio' },
            { role: 'partner', content: 'Q3-report.pdf', type: 'document' },
        ],
        'Alex',
        'Sarah'
    )

    assert.equal(media[0]?.content, '[Sent a photo]')
    assert.equal(media[0]?.senderName, 'Sarah')
    assert.equal(media[1]?.content, '[Sent a voice message]')
    assert.equal(media[1]?.senderName, 'Alex')
    assert.equal(media[2]?.content, '[Shared a document: Q3-report.pdf]')
})

test('buildLocalFallbackAnalysis penalizes dry replies and detects consecutive unreturned messages', () => {
    const warm = buildLocalFallbackAnalysis(
        [
            { role: 'partner', content: 'Hey! Are we still grabbing coffee at 4? ☕' },
            { role: 'partner', content: 'Let me know what works best for you!' },
        ],
        'Sarah',
        'Alex',
        'chill'
    )

    const dry = buildLocalFallbackAnalysis(
        [
            { role: 'user', content: 'Hey' },
            { role: 'user', content: 'Still on for today?' },
            { role: 'user', content: 'Let me know!' },
            { role: 'user', content: 'Ping me when free' },
            { role: 'partner', content: 'ok' },
        ],
        'Marcus',
        'Alex',
        'work'
    )

    assert.ok(warm.interestScore > dry.interestScore)
    assert.equal(warm.source, 'local')
    assert.equal(warm.suggestions.length, 3)
    assert.ok(dry.redFlags.some((f) => f.toLowerCase().includes('brief')))
    assert.ok(dry.redFlags.some((f) => f.toLowerCase().includes('consecutive')))
})

test('normalizeGroqResponse clamps scores and caps list lengths', () => {
    const sanitized = normalizeGroqResponse({
        interestScore: 142.7,
        vibe: 'Playful',
        redFlags: ['a', 'b', 'c'],
        greenFlags: ['g1'],
        summary: ['s1', 's2', 's3', 's4'],
        suggestions: ['r1', 'r2', 'r3', 'r4'],
    })

    assert.equal(sanitized.interestScore, 100)
    assert.equal(sanitized.redFlags.length, 2)
    assert.equal(sanitized.summary.length, 3)
    assert.equal(sanitized.suggestions.length, 3)
    assert.equal(sanitized.source, 'groq')
})
