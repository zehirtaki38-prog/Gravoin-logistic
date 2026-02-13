import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Simple in-memory rate limiter
// For production, use Redis or a dedicated service
const rateLimit = new Map<string, { count: number; resetTime: number }>()

const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS = 60 // 60 requests per minute

export function rateLimiter(request: NextRequest) {
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1'
    const now = Date.now()

    const userLimit = rateLimit.get(ip)

    if (!userLimit || now > userLimit.resetTime) {
        // New window
        rateLimit.set(ip, {
            count: 1,
            resetTime: now + RATE_LIMIT_WINDOW
        })
        return null // Allow request
    }

    if (userLimit.count >= MAX_REQUESTS) {
        // Rate limit exceeded
        return NextResponse.json(
            {
                error: 'تم تجاوز الحد المسموح من الطلبات',
                message: 'Too many requests. Please try again later.',
                retryAfter: Math.ceil((userLimit.resetTime - now) / 1000)
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(Math.ceil((userLimit.resetTime - now) / 1000)),
                    'X-RateLimit-Limit': String(MAX_REQUESTS),
                    'X-RateLimit-Remaining': '0',
                    'X-RateLimit-Reset': String(userLimit.resetTime)
                }
            }
        )
    }

    // Increment count
    userLimit.count++
    rateLimit.set(ip, userLimit)

    return null // Allow request
}

// Cleanup old entries every 5 minutes
setInterval(() => {
    const now = Date.now()
    for (const [ip, limit] of rateLimit.entries()) {
        if (now > limit.resetTime) {
            rateLimit.delete(ip)
        }
    }
}, 5 * 60 * 1000)
