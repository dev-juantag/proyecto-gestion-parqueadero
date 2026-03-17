import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

// GET: Obtener todas las configuraciones
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const configItems = await prisma.config.findMany()
    // Transform array obj to key-value pairs
    const configObj = configItems.reduce((acc: any, item) => {
      acc[item.key] = item.value
      return acc
    }, {})

    return NextResponse.json(configObj, { status: 200 })
  } catch (error) {
    console.error('Error fetching configuracion:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// PUT: Actualizar configuraciones en bulto
export async function PUT(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload || (authPayload.role !== 'SUPER_ADMIN' && authPayload.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 })
    }

    const body = await req.json()
    // body expected as { key1: value1, key2: value2 }

    const updatePromises = Object.keys(body).map((key) => {
      return prisma.config.upsert({
        where: { key },
        update: { value: String(body[key]) },
        create: { key, value: String(body[key]) }
      })
    })

    await Promise.all(updatePromises)

    // Log de auditoría
    await prisma.auditLog.create({
      data: {
        userId: authPayload.userId,
        accion: 'ACTUALIZAR_CONFIGURACION',
        detalles: `Configuraciones actualizadas: ${Object.keys(body).join(', ')}`
      }
    })

    return NextResponse.json({ message: 'Configuración actualizada' }, { status: 200 })
  } catch (error) {
    console.error('Error updating configuracion:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
