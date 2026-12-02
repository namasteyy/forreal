"use client"

import React, { useState, useRef, useEffect } from 'react'
import {
    Copy,
    Forward,
    Info,
    MoreHorizontal,
    Pencil,
    Pin,
    Reply,
    Star,
    Trash2,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/logic/utils'

interface MessageActionsProps {
    isOutgoing: boolean
    isStarred?: boolean
    isPinned?: boolean
    canEdit?: boolean
    isDeleted?: boolean
    onAction: (action: string, data?: string) => void
}

const TAPBACKS = ['❤️', '👍', '👎', '😂', '‼️', '❓']

export function MessageActions({
    isOutgoing,
    isStarred,
    isPinned,
    canEdit,
    isDeleted,
    onAction,
}: MessageActionsProps) {
    const [isOpen, setIsOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const trigger = (action: string, data?: string) => {
        onAction(action, data)
        setIsOpen(false)
    }

    const menuItems = isDeleted
        ? [{ icon: Trash2, label: 'Delete for me', action: 'delete_for_me', danger: true }]
        : [
              { icon: Reply, label: 'Reply', action: 'reply' },
              ...(canEdit ? [{ icon: Pencil, label: 'Edit', action: 'edit' }] : []),
              { icon: Star, label: isStarred ? 'Unsave' : 'Save', action: 'star' },
              { icon: Pin, label: isPinned ? 'Unpin' : 'Pin', action: 'pin' },
              { icon: Forward, label: 'Forward', action: 'forward' },
              { icon: Copy, label: 'Copy', action: 'copy' },
              { icon: Info, label: 'Details', action: 'info' },
              { icon: Trash2, label: canEdit ? 'Undo Send / Delete' : 'Delete', action: 'delete', danger: true },
          ]

    return (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                aria-label="Message actions and tapbacks"
                onClick={(e) => {
                    e.stopPropagation()
                    setIsOpen(!isOpen)
                }}
                className={cn(
                    'w-6 h-6 rounded-full flex items-center justify-center bg-[var(--im-panel-solid)]/90 border border-[var(--im-border)] text-[var(--im-text-secondary)] shadow-sm transition-opacity cursor-pointer',
                    isOpen ? 'opacity-100' : 'opacity-0 group-hover/bubble:opacity-100 focus:opacity-100'
                )}
            >
                <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: -4 }}
                        transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                        className={cn(
                            'absolute top-7 z-50 w-56 rounded-2xl bg-[var(--im-panel-solid)]/95 im-vibrancy border border-[var(--im-border)] shadow-2xl overflow-hidden py-1.5 text-[var(--im-text-primary)]',
                            isOutgoing ? 'right-0' : 'left-0'
                        )}
                    >
                        {!isDeleted && (
                            <div className="px-2.5 pb-2 mb-1 border-b border-[var(--im-border)] flex items-center justify-between gap-1">
                                {TAPBACKS.map((emoji) => (
                                    <motion.button
                                        key={emoji}
                                        whileHover={{ scale: 1.25 }}
                                        whileTap={{ scale: 0.85 }}
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            trigger('react', emoji)
                                        }}
                                        className="w-7 h-7 rounded-full hover:bg-[var(--im-accent)] hover:text-white text-sm flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                        {emoji}
                                    </motion.button>
                                ))}
                            </div>
                        )}

                        {menuItems.map((item) => {
                            const Icon = item.icon
                            return (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        trigger(item.action)
                                    }}
                                    className={cn(
                                        'w-full text-left px-3.5 py-1.5 text-[13px] font-medium flex items-center justify-between transition-colors cursor-pointer',
                                        item.danger
                                            ? 'text-[#ff3b30] hover:bg-[#ff3b30]/10'
                                            : 'hover:bg-[var(--im-accent)] hover:text-white'
                                    )}
                                >
                                    <span>{item.label}</span>
                                    <Icon className="w-3.5 h-3.5 opacity-80" />
                                </button>
                            )
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
