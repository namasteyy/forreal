#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

async function testRealtimeConnection() {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        console.error('ERROR: Supabase credentials not found in .env.local')
        process.exit(1)
    }

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )

    const channel = supabase
        .channel('test-channel')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
            console.log('Received message:', payload)
        })
        .subscribe((status) => {
            console.log('Subscription status:', status)
            if (status === 'SUBSCRIBED') {
                setTimeout(() => {
                    supabase.removeChannel(channel)
                    process.exit(0)
                }, 1500)
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                process.exit(1)
            }
        })

    setTimeout(() => {
        supabase.removeChannel(channel)
        process.exit(1)
    }, 10000)
}

testRealtimeConnection()
