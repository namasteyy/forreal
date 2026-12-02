import type { CoachInsights, CoachMode, CoachStyle } from './types'

export interface AnalyzeMessageInput {
    role: 'user' | 'partner'
    senderName?: string
    content: string
    type?: string
    timestamp?: string
}

const MAX_CONTEXT_MESSAGES = 60

/**
 * Normalizes raw chat messages into a bounded, LLM-safe transcript.
 * Replaces binary/media URLs with semantic placeholders so model tokens
 * focus on conversational intent rather than storage paths.
 */
export function normalizeMessagesForAnalysis(
    messages: AnalyzeMessageInput[],
    userName: string,
    partnerName: string
): AnalyzeMessageInput[] {
    return messages.slice(-MAX_CONTEXT_MESSAGES).map((m) => {
        let textContent = m.content || ''
        if (m.type === 'image') textContent = '[Sent a photo]'
        else if (m.type === 'video') textContent = '[Sent a video]'
        else if (m.type === 'audio') textContent = '[Sent a voice message]'
        else if (m.type === 'document') textContent = `[Shared a document: ${textContent}]`
        else if (m.type === 'poll') textContent = `[Created a poll: ${textContent}]`

        return {
            role: m.role === 'user' ? 'user' : 'partner',
            senderName: m.senderName || (m.role === 'user' ? userName : partnerName),
            content: textContent,
            type: m.type,
            timestamp: m.timestamp,
        }
    })
}

/**
 * Deterministic local heuristic analyzer used when GROQ_API_KEY is not configured.
 * Scores engagement from conversational signals (questions, warmth, brevity, turn balance).
 */
export function buildLocalFallbackAnalysis(
    messages: AnalyzeMessageInput[],
    partnerName: string,
    userName: string,
    mode: CoachMode,
    userPrompt?: string,
    style?: CoachStyle | string
): CoachInsights {
    const partnerMessages = messages.filter((m) => m.role === 'partner')
    const userMessages = messages.filter((m) => m.role === 'user')
    const lastPartnerMsg = partnerMessages[partnerMessages.length - 1]?.content || ''
    const lastMsg = messages[messages.length - 1]

    const questionCount = partnerMessages.filter((m) => m.content.includes('?')).length
    const emojiOrExclaim = partnerMessages.filter((m) =>
        /[!❤️☕🎉🔥😊👍😂🙌✨]/u.test(m.content)
    ).length
    const avgPartnerLen =
        partnerMessages.length > 0
            ? partnerMessages.reduce((sum, m) => sum + m.content.length, 0) / partnerMessages.length
            : 0

    let score = 64
    score += Math.min(18, questionCount * 6)
    score += Math.min(12, emojiOrExclaim * 4)
    if (avgPartnerLen > 35) score += 6
    if (partnerMessages.length === 0) score = 50

    const hasShortDryReply = /^(ok|okay|k|cool|sure|fine|yep)\.?$/i.test(lastPartnerMsg.trim())
    if (hasShortDryReply) score = Math.max(30, score - 22)
    score = Math.max(15, Math.min(96, Math.round(score)))

    const greenFlags: string[] = []
    const redFlags: string[] = []

    if (questionCount > 0) {
        greenFlags.push(`${partnerName} is asking questions and keeping the thread alive`)
    }
    if (emojiOrExclaim > 0) {
        greenFlags.push('Warm tone cues (emojis or exclamation marks) in recent replies')
    }
    if (avgPartnerLen > 40) {
        greenFlags.push('Thoughtful, detailed messages rather than one-word answers')
    }
    if (greenFlags.length === 0) {
        greenFlags.push('Active participation in the conversation')
    }

    if (hasShortDryReply) {
        redFlags.push('Very brief recent reply — could signal distraction or low energy')
    }
    if (userMessages.length > partnerMessages.length + 2) {
        redFlags.push('Multiple consecutive messages sent without a reply yet')
    }
    if (redFlags.length === 0) {
        redFlags.push('No major friction signals detected in recent messages')
    }

    const styleNote = style && style !== 'Balanced' ? ` (${style} tone)` : ''
    const goalNote = userPrompt ? ` Focused on: "${userPrompt}".` : ''
    const lowerLast = lastPartnerMsg.toLowerCase()

    const modeMap: Record<
        CoachMode,
        { vibe: string; partnerStyle: string; icebreaker: string; suggestions: string[] }
    > = {
        chill: {
            vibe: hasShortDryReply ? 'Low-key & brief' : 'Friendly & relaxed',
            partnerStyle: `${partnerName} communicates casually and responds best to light, natural momentum.`,
            icebreaker: `By the way, how's the rest of your week looking? Anything fun planned?`,
            suggestions: [
                lastMsg?.role === 'partner' && lowerLast.includes('?')
                    ? `For sure! Let's lock it in — what works best on your end?`
                    : `Haha fair enough! How's your day going so far?`,
                `Totally down for that. Want me to send over the details?`,
                `Random thought, but did you end up checking that out earlier?`,
            ],
        },
        work: {
            vibe: 'Focused & action-oriented',
            partnerStyle: `${partnerName} prioritizes clarity, timelines, and concrete next steps.`,
            icebreaker: `Quick check-in: are there any blockers on your side before we wrap up today?`,
            suggestions: [
                `Sounds good — I'll review and share an update shortly so we stay aligned.`,
                `Thanks for flagging this. Should we lock in a quick 10-minute sync to finalize?`,
                `Got it, I've noted the action items and will follow up with the updated numbers.`,
            ],
        },
        love: {
            vibe: hasShortDryReply ? 'Guarded — check warmth' : 'Warm & affectionate',
            partnerStyle: `${partnerName} shows openness and responds warmly to genuine attention and playfulness.`,
            icebreaker: `I just saw something that reminded me of you — how's your day treating you?`,
            suggestions: [
                `Honestly, talking to you is easily the best part of my day 😊`,
                `Can't wait to catch up properly — when am I seeing you next?`,
                `You've been on my mind today. Tell me what you're up to right now!`,
            ],
        },
    }

    const active = modeMap[mode]

    return {
        interestScore: score,
        vibe: active.vibe,
        partnerStyle: active.partnerStyle,
        redFlags: redFlags.slice(0, 2),
        greenFlags: greenFlags.slice(0, 2),
        icebreaker: active.icebreaker,
        summary: [
            `Analyzed ${messages.length} messages between ${userName} and ${partnerName}${styleNote}.${goalNote}`,
            lastMsg?.role === 'partner'
                ? `${partnerName} sent the latest message — good moment to reply clearly.`
                : `You sent the latest message — give ${partnerName} space or pivot lightly if needed.`,
            `Recommended approach: keep your next message concise and match the ${mode.toUpperCase()} energy.`,
        ],
        suggestions: active.suggestions,
        source: 'local',
        analyzedAt: new Date().toISOString(),
    }
}

/**
 * Sanitizes and clamps a raw JSON payload returned by Groq into a guaranteed CoachInsights contract.
 */
export function normalizeGroqResponse(parsed: Record<string, unknown>): CoachInsights {
    const rawScore = typeof parsed.interestScore === 'number' ? parsed.interestScore : 70
    const interestScore = Math.max(0, Math.min(100, Math.round(rawScore)))

    const asStringList = (val: unknown, limit: number): string[] =>
        Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string').slice(0, limit) : []

    return {
        interestScore,
        vibe: typeof parsed.vibe === 'string' && parsed.vibe ? parsed.vibe : 'Steady conversation',
        partnerStyle: typeof parsed.partnerStyle === 'string' ? parsed.partnerStyle : '',
        redFlags: asStringList(parsed.redFlags, 2),
        greenFlags: asStringList(parsed.greenFlags, 2),
        icebreaker: typeof parsed.icebreaker === 'string' ? parsed.icebreaker : '',
        summary: asStringList(parsed.summary, 3),
        suggestions: asStringList(parsed.suggestions, 3),
        source: 'groq',
        analyzedAt: new Date().toISOString(),
    }
}
