"use client"

import React, { useEffect, useState } from 'react'
import { Mic, MicOff, PhoneOff, Video, VideoOff, Volume2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useChat } from '@/logic/hooks/useChat'
import type { ActiveCallState } from '@/logic/store'

function ActiveCallSession({ activeCall }: { activeCall: ActiveCallState }) {
    const { setActiveCall, endCall } = useChat()
    const [elapsed, setElapsed] = useState(0)
    const [isMuted, setIsMuted] = useState(false)
    const [isCameraOn, setIsCameraOn] = useState(true)

    useEffect(() => {
        if (activeCall.status === 'calling') {
            const connectTimer = setTimeout(() => {
                setActiveCall({
                    ...activeCall,
                    status: 'connected',
                    startedAt: Date.now(),
                })
            }, 2200)
            return () => clearTimeout(connectTimer)
        }

        if (activeCall.status === 'connected') {
            const ticker = setInterval(() => {
                setElapsed((prev) => prev + 1)
            }, 1000)
            return () => clearInterval(ticker)
        }
    }, [activeCall, setActiveCall])

    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0')
    const secs = String(elapsed % 60).padStart(2, '0')

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            role="dialog"
            aria-label={`forreal ${activeCall.type} call with ${activeCall.peerName}`}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/88 im-vibrancy text-white p-8"
        >
            <div className="text-center mt-10">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-xs font-medium text-[#30d158] mb-7">
                    <span className="w-2 h-2 rounded-full bg-[#30d158] animate-pulse" />
                    forreal {activeCall.type === 'video' ? 'Video' : 'Audio'}
                </div>

                <div className="relative w-32 h-32 mx-auto mb-6">
                    {activeCall.status === 'calling' && (
                        <div className="absolute inset-0 rounded-full border-2 border-[#30d158] animate-ping opacity-40" />
                    )}
                    <img
                        src={
                            activeCall.peerAvatar ||
                            `https://api.dicebear.com/7.x/initials/svg?seed=${activeCall.peerName}`
                        }
                        alt={activeCall.peerName}
                        className="w-32 h-32 rounded-full object-cover ring-4 ring-white/15 shadow-2xl"
                    />
                </div>

                <h2 className="text-3xl font-semibold tracking-tight">{activeCall.peerName}</h2>
                <p className="text-sm text-[#8e8e93] mt-1.5">
                    {activeCall.status === 'calling' ? 'Calling...' : `${mins}:${secs}`}
                </p>

                {activeCall.type === 'video' && activeCall.status === 'connected' && (
                    <div className="mt-8 w-72 h-44 mx-auto rounded-3xl bg-[#1c1c1e] border border-white/10 flex flex-col items-center justify-center text-xs text-[#8e8e93] shadow-2xl">
                        {isCameraOn ? (
                            <>
                                <Video className="w-7 h-7 text-[#30d158] mb-2" />
                                <span>Camera Active</span>
                            </>
                        ) : (
                            <>
                                <VideoOff className="w-7 h-7 text-[#ff453a] mb-2" />
                                <span>Camera Off</span>
                            </>
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-4 mb-8 bg-[#1c1c1e]/90 im-vibrancy px-6 py-3.5 rounded-full border border-white/15 shadow-2xl">
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                    onClick={() => setIsMuted(!isMuted)}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isMuted ? 'bg-white text-black' : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </motion.button>

                {activeCall.type === 'video' && (
                    <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
                        onClick={() => setIsCameraOn(!isCameraOn)}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            !isCameraOn ? 'bg-white text-black' : 'bg-white/15 text-white hover:bg-white/25'
                        }`}
                    >
                        {isCameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                    </motion.button>
                )}

                <motion.button
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    aria-label="Audio output"
                    className="w-12 h-12 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
                >
                    <Volume2 className="w-5 h-5" />
                </motion.button>

                <motion.button
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    aria-label="End call"
                    onClick={() => endCall(elapsed)}
                    className="w-14 h-12 rounded-full bg-[#ff3b30] hover:bg-[#ff453a] text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg shadow-[#ff3b30]/35"
                >
                    <PhoneOff className="w-5 h-5" />
                </motion.button>
            </div>
        </motion.div>
    )
}

export function CallOverlay() {
    const { activeCall } = useChat()
    if (!activeCall) return null
    return <ActiveCallSession key={activeCall.id} activeCall={activeCall} />
}
