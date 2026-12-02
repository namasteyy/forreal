import Groq from 'groq-sdk'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

async function main() {
    if (!process.env.GROQ_API_KEY) {
        console.error('GROQ_API_KEY not found in .env.local')
        return
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const candidates = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']

    for (const modelName of candidates) {
        try {
            process.stdout.write(`Testing ${modelName}... `)
            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: "Say 'Hello!' in one short sentence." }],
                model: modelName,
                max_tokens: 40,
            })
            console.log(`OK -> ${completion.choices[0]?.message?.content ?? 'empty'}`)
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error)
            console.log(`FAILED -> ${msg.split('\n')[0]}`)
        }
    }
}

main()
