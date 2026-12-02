import Groq from 'groq-sdk'
import { NextResponse } from 'next/server'
import {
    buildLocalFallbackAnalysis,
    normalizeGroqResponse,
    normalizeMessagesForAnalysis,
    type AnalyzeMessageInput,
} from '@/logic/coachEngine'
import type { CoachMode } from '@/logic/types'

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
            isGroup = false,
        } = body

        if (!messages || !Array.isArray(messages)) {
            return NextResponse.json({ error: 'Invalid messages format' }, { status: 400 })
        }

        const safeMode: CoachMode = mode === 'work' || mode === 'love' ? mode : 'chill'
        const normalizedMessages = normalizeMessagesForAnalysis(
            messages as AnalyzeMessageInput[],
            userName,
            partnerName
        )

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

        const modeInstructionsMap: Record<CoachMode, string> = {
            work: 'Mode: WORK. Focus on clear, professional, productive communication with actionable suggestions.',
            love: 'Mode: LOVE. Focus on warmth, romantic chemistry, emotional attentiveness, and playful/caring replies.',
            chill: 'Mode: CHILL. Focus on casual, natural, friendly, low-pressure conversation.',
        }

        const prompt = `
You are "forreal Coach", an AI communication coach integrated inside a real-time messaging app.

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
            response_format: { type: 'json_object' },
        })

        const responseText = completion.choices[0]?.message?.content || '{}'
        const parsed = JSON.parse(responseText) as Record<string, unknown>

        return NextResponse.json(normalizeGroqResponse(parsed))
    } catch (error: unknown) {
        console.error('Analysis error:', error)
        const message = error instanceof Error ? error.message : 'Failed to analyze chat'
        return NextResponse.json({ error: message }, { status: 500 })
    }
}
