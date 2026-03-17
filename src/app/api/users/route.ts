import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { sendMail } from '@/lib/mailer'
import { jwtVerify } from 'jose'
import { userSchema } from '@/lib/validations'

function getRoleFromToken(req: Request) {
  const token = req.headers.get('cookie')?.split('token=')[1]?.split(';')[0]
  if (!token) return null
  try {
    const payload = jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET || 'secret'))
    return payload
  } catch {
    return null
  }
}

export async function GET(req: Request) {
  try {
    // Only return users if it's SUPER_ADMIN or ADMIN. In real app we verify token via middleware or here
    const users = await prisma.user.findMany({
      select: {
        id: true,
        documento: true,
        nombre: true,
        apellidos: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(users)
  } catch (error) {
    return NextResponse.json({ error: 'Error fetching users' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = userSchema.safeParse(body)
    
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error?.issues?.[0]?.message || 'Datos inválidos' }, { status: 400 })
    }
    
    const { nombre, apellidos, documento, email, role, password } = parsed.data

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { documento }] }
    })

    if (existing) {
      if (!existing.isActive && existing.documento === documento) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { isActive: true }
        })
        return NextResponse.json({ message: 'Usuario inactivo reactivado.' })
      }
      return NextResponse.json({ error: 'Email o Documento ya existe' }, { status: 400 })
    }

    if (!password) {
      return NextResponse.json({ error: 'La contraseña es obligatoria' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const newUser = await prisma.user.create({
      data: {
        nombre,
        apellidos,
        documento,
        email,
        role: role || 'OPERADOR',
        password: hashedPassword,
        isActive: true
      }
    })

    const { password: _, ...userSafe } = newUser

    return NextResponse.json(userSafe, { status: 201 })
  } catch (error) {
    console.error('Create User Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
