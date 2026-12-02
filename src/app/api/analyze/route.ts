import Groq from 'groq-sdk'
import { NextResponse } from 'next/server'

interface AnalyzeMessageInput {
    role: 'user' | 'partner'
    senderName?: string
    content: string
    type?: string
    timestamp?: string
}

function buildLocalFallbackAnalysis(
    messages: AnalyzeMessageInput[],
    partnerName: string,
    userName: string,
    mode: 'chill' | 'work' | 'love',
    userPrompt?: string,
    style?: string
) {
    const partnerMessages = messages.filter((m) => m.role === 'partner')
    const userMessages = messages.filter((m) => m.role === 'user')
    const lastPartnerMsg = partnerMessages[partnerMessages.length - 1]?.content || ''
    const lastMsg = messages[messages.length - 1]

    const questionCount = partnerMessages.filter((m) => m.content.includes('?')).length
    const emojiOrExclaim = partnerMessages.filter((m) => /[!❤️☕🎉🔥😊👍😂🙌]/u.test(m.content)).length
    const avgPartnerLen =
        partnerMessages.length > 0
            ? partnerMessages.reduce((sum, m) => sum + m.content.length, 0) / partnerMessages.length
            : 0

    let score = 64
    score += Math.min(18, questionCount * 6)
    score += Math.min(12, emojiOrExclaim * 4)
    if (avgPartnerLen > 35) score += 6
    if (partnerMessages.length === 0) score = 50
    score = Math.max(15, Math.min(96, Math.round(score)))

    const lowerLast = lastPartnerMsg.toLowerCase()
    const hasShortDryReply = /^(ok|okay|k|cool|sure|fine|yep)\.?$/i.test(lastPartnerMsg.trim())
    if (hasShortDryReply) score = Math.max(30, score - 22)

    const greenFlags: string[] = []
    const redFlags: string[] = []

    if (questionCount > 0) greenFlags.push(`${partnerName} is asking questions and keeping the thread alive`)
    if (emojiOrExclaim > 0) greenFlags.push('Warm tone cues (emojis or exclamation marks) in recent replies')
    if (avgPartnerLen > 40) greenFlags.push('Thoughtful, detailed messages rather than one-word answers')
    if (greenFlags.length === 0) greenFlags.push('Active participation in the conversation')

    if (hasShortDryReply) redFlags.push('Very brief recent reply — could signal distraction or low energy')
    if (userMessages.length > partnerMessages.length + 2) {
        redFlags.push('Multiple consecutive messages sent without a reply yet')
    }
    if (redFlags.length === 0) redFlags.push('No major friction signals detected in recent messages')

    const styleNote = style && style !== 'Balanced' ? ` (${style} tone)` : ''
    const goalNote = userPrompt ? ` Focused on: "${userPrompt}".` : ''

    const modeMap = {
        chill: {
            vibe: hasShortDryReply ? 'Low-key & brief' : 'Friendly & relaxed',
            partnerStyle: `${partnerName} communicates casually and responds best to light, natural momentum.`,
            icebreaker: `By the way, how's the rest of your week looking? Anything fun planned?`,
            suggestions: [
                lastMsg?.role === 'partner' && lowerLast.includes('?')
                    ? `For sure! Let's lock it in — what works best on your end?`
                    : `Haha fair enough! How's your day going so far?`,
                `Totally down for that. Want me to send over the details?`,
                `Random thought, but did you end up checking that out earlier?`
            ]
        },
        work: {
            vibe: 'Focused & action-oriented',
            partnerStyle: `${partnerName} prioritizes clarity, timelines, and concrete next steps.`,
            icebreaker: `Quick check-in: are there any blockers on your side before we wrap up today?`,
            suggestions: [
                `Sounds good — I'll review and share an update shortly so we stay aligned.`,
                `Thanks for flagging this. Should we lock in a quick 10-minute sync to finalize?`,
                `Got it, I've noted the action items and will follow up with the updated numbers.`
            ]
        },
        love: {
            vibe: hasShortDryReply ? 'Guarded — check warmth' : 'Warm & affectionate',
            partnerStyle: `${partnerName} shows openness and responds warmly to genuine attention and playfulness.`,
            icebreaker: `I just saw something that reminded me of you — how's your day treating you?`,
            suggestions: [
                `Honestly, talking to you is easily the best part of my day 😊`,
                `Can't wait to catch up properly — when am I seeing you next?`,
                `You've been on my mind today. Tell me what you're up to right now!`
            ]
        }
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
            `Recommended approach: keep your next message concise and match the ${mode.toUpperCase()} energy.`
        ],
        suggestions: active.suggestions,
        source: 'local' as const,
        analyzedAt: new Date().toISOString()
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json()
        const {
            messages,
            partnerName = 'Contact',
            userName = 'You',
            mode = 'chill',
            userPrompt,
            style = 'Balanced',
            isGroup = false
        } = body

        if (!messages || !Array.isArray(messages)) {
            return NextResponse.json({ error: 'Invalid messages format' }, { status: 400 })
        }

        const safeMode: 'chill' | 'work' | 'love' =
            mode === 'work' || mode === 'love' ? mode : 'chill'

        const normalizedMessages: AnalyzeMessageInput[] = messages
            .slice(-60)
            .map((m: AnalyzeMessageInput) => {
                let textContent = m.content || ''
                if (m.type === 'image') textContent = '[Sent a photo]'
                else if (m.type === 'video') textContent = '[Sent a video]'
                else if (m.type === 'audio') textContent = '[Sent a voice message]'
                else if (m.type === 'document') textContent = `[Shared a document: ${textContent}]`
                return {
                    role: m.role === 'user' ? 'user' : 'partner',
                    senderName: m.senderName || (m.role === 'user' ? userName : partnerName),
                    content: textContent,
                    timestamp: m.timestamp
                }
            })

        const apiKey = process.env.GROQ_API_KEY
        if (!apiKey) {
            return NextResponse.json(
                buildLocalFallbackAnalysis(
                    normalizedMessages,
                    partnerName,
                    userName,
                    safeMode,
                    userPrompt,
                    style
                )
            )
        }

        const groq = new Groq({ apiKey })

        const modeInstructionsMap = {
            work: 'Mode: WORK. Focus on clear, professional, productive communication with actionable suggestions.',
            love: 'Mode: LOVE. Focus on warmth, romantic chemistry, emotional attentiveness, and playful/caring replies.',
            chill: 'Mode: CHILL. Focus on casual, natural, friendly, low-pressure conversation.'
        }

        const prompt = `
You are "Forreal Coach", an AI communication coach integrated inside a WhatsApp-style messaging app.

Context:
- User: "${userName}"
- Chatting with: "${partnerName}" ${isGroup ? '(Group chat with multiple participants)' : '(1-on-1 chat)'}
- ${modeInstructionsMap[safeMode]}
${style && style !== 'Balanced' ? `- Desired reply tone/style: "${style}"` : ''}
${userPrompt ? `- User's specific coaching goal: "${userPrompt}"` : ''}

Conversation history (${normalizedMessages.length} recent messages, oldest to newest):
${JSON.stringify(normalizedMessages, null, 2)}

Analyze the conversation dynamics accurately and return ONLY a valid JSON object with this exact shape (no markdown, no code fences):
{
  "interestScore": number,
  "vibe": "string (max 5 words)",
  "partnerStyle": "string (1 concise sentence about how the other person(s) communicate)",
  "redFlags": ["string", "string"],
  "greenFlags": ["string", "string"],
  "icebreaker": "string (1 natural message to revive or steer the chat)",
  "summary": ["string", "string", "string"],
  "suggestions": ["string", "string", "string"]
}
`

        const completion = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.65,
            max_tokens: 1024,
            response_format: { type: 'json_object' }
        })

        const responseText = completion.choices[0]?.message?.content || '{}'
        const parsed = JSON.parse(responseText)

        return NextResponse.json({
            interestScore: typeof parsed.interestScore === 'number' ? Math.max(0, Math.min(100, parsed.interestScore)) : 70,
            vibe: parsed.vibe || 'Steady conversation',
            partnerStyle: parsed.partnerStyle || '',
            redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags.slice(0, 2) : [],
            greenFlags: Array.isArray(parsed.greenFlags) ? parsed.greenFlags.slice(0, 2) : [],
            icebreaker: parsed.icebreaker || '',
            summary: Array.isArray(parsed.summary) ? parsed.summary.slice(0, 3) : [],
            suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [],
            source: 'groq',
            analyzedAt: new Date().toISOString()
        })
    } catch (error: unknown) {
        console.error('Analysis error:', error)
        const message = error instanceof Error ? error.message : 'Failed to analyze chat'
        return NextResponse.json({ error: message }, { status: 500 })
    }
}
