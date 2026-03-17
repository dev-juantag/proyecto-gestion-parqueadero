import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import * as jose from 'jose'

const JWT_SECRET = process.env.JWT_SECRET || 'secret'

export async function POST(req: Request) {
  try {
    const { email, documento, password } = await req.json()

    if (!password || (!email && !documento)) {
      return NextResponse.json({ error: 'Faltan credenciales' }, { status: 400 })
    }

    // Buscar por email o documento
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(documento ? [{ documento }] : [])
        ]
      }
    })

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Credenciales inválidas o usuario inactivo' }, { status: 401 })
    }

    const isValid = await bcrypt.compare(password, user.password)

    if (!isValid) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 })
    }

    // Generar JWT con "jose" 
    const secret = new TextEncoder().encode(JWT_SECRET)
    const token = await new jose.SignJWT({
      userId: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('8h')
      .sign(secret)

    // Crear respuesta
    const response = NextResponse.json({ 
      user: { id: user.id, email: user.email, nombre: user.nombre, role: user.role },
      message: 'Login exitoso' 
    })
    
    // Cookie de sesion (httpOnly secure)
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    })

    return response
  } catch (error) {
    console.error('Login Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
