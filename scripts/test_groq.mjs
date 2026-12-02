#!/usr/bin/env node

import Groq from 'groq-sdk'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

async function testGroqIntegration() {
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
        console.error('ERROR: GROQ_API_KEY not found in .env.local')
        process.exit(1)
    }

    const groq = new Groq({ apiKey })
    const testMessages = [
        { role: 'user', content: "Hey! How's it going?" },
        { role: 'partner', content: 'Good! Just finished work. You?' },
        { role: 'user', content: 'Same here, pretty tired' },
    ]

    const completion = await groq.chat.completions.create({
        messages: [
            {
                role: 'user',
                content: `Analyze this conversation and return JSON with interestScore, vibe, summary, suggestions:\n${JSON.stringify(testMessages)}`,
            },
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 512,
        response_format: { type: 'json_object' },
    })

    const analysis = JSON.parse(completion.choices[0]?.message?.content || '{}')
    console.log('Groq OK:', analysis)
}

testGroqIntegration()
