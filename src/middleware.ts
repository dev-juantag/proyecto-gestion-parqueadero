import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

/**
 * Middleware para proteger rutas basado en roles
 * RUTAS PÚBLICAS: /login, /api/auth/login
 * RUTAS ADMINISTRATIVAS: requiere Rol SUPER_ADMIN o ADMIN (ej: /dashboard/usuarios)
 * RUTAS OPERADOR: requiere Rol SUPER_ADMIN, ADMIN o OPERADOR (ej: /dashboard)
 */

export async function middleware(req: NextRequest) {
  const token = req.cookies.get('token')?.value
  const { pathname } = req.nextUrl

  // Rutas públicas: Si ya está autenticado, enviarlo al dashboard
  if (pathname === '/login') {
    if (token) {
      try {
        await verifyToken(token)
        return NextResponse.redirect(new URL('/dashboard', req.url))
      } catch (error) {
        // Token inválido, ignorar y mostrar login
      }
    }
    return NextResponse.next()
  }

  // Rutas de API auth (permitir públicas)
  if (pathname.startsWith('/api/auth')) {
    return NextResponse.next()
  }

  // Protección general
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Verificación del token
  let payload
  try {
    payload = await verifyToken(token)
  } catch (error) {
    console.error('Middleware Token Error:', error)
    const response = NextResponse.redirect(new URL('/login', req.url))
    response.cookies.delete('token')
    return response
  }

  const role = payload.role as string

  // Middleware de roles: Bloquear acceso a sección de usuarios si es solo operador
  if (pathname.startsWith('/dashboard/usuarios') || pathname.startsWith('/dashboard/configuracion')) {
    if (role === 'OPERADOR') {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  return NextResponse.next()
}

// Helpers para Jose
async function verifyToken(token: string) {
  const secret = process.env.JWT_SECRET || 'secret'
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret))
  return payload
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static  (Next.js static assets)
     * - _next/image   (Next.js image optimization)
     * - favicon.ico   (favicon)
     * - Public static files: images, fonts, etc.
     */
    '/((?!_next/static|_next/image|favicon\\.ico|favicon\\.png|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.webp|.*\\.svg|.*\\.ico|.*\\.woff|.*\\.woff2|.*\\.ttf|.*\\.otf).*)',
  ],
}

