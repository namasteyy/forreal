import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://dummy.co',
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy_key',
        {
            cookies: {
                get(name: string) {
                    return request.cookies.get(name)?.value
                },
                set(name: string, value: string, options: CookieOptions) {
                    request.cookies.set({
                        name,
                        value,
                        ...options,
                    })
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    response.cookies.set({
                        name,
                        value,
                        ...options,
                    })
                },
                remove(name: string, options: CookieOptions) {
                    request.cookies.set({
                        name,
                        value: '',
                        ...options,
                    })
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    response.cookies.set({
                        name,
                        value: '',
                        ...options,
                    })
                },
            },
        }
    )

    let user = null
    const guestUserCookie = request.cookies.get('forreal_guest_user')
    if (guestUserCookie) {
        try {
            user = JSON.parse(decodeURIComponent(guestUserCookie.value))
        } catch (e) {
            console.error('Failed to parse guest user cookie in middleware', e)
        }
    }

    if (!user) {
        const { data } = await supabase.auth.getUser()
        user = data?.user || null
    }

    // Protected routes logic
    const isAuthPage = request.nextUrl.pathname.startsWith('/login')
    const isCallbackPage = request.nextUrl.pathname.startsWith('/auth')
    const isRootPage = request.nextUrl.pathname === '/'
    const isLandingHtml = request.nextUrl.pathname === '/landing.html'

    if (!user && !isAuthPage && !isCallbackPage && !isRootPage && !isLandingHtml) {
        return NextResponse.redirect(new URL('/login', request.url))
    }

    if (user && isAuthPage) {
        return NextResponse.redirect(new URL('/', request.url))
    }

    return response
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
