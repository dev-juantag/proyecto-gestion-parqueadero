import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

// GET: Obtener todas las tarifas
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const tarifas = await prisma.tariff.findMany()
    return NextResponse.json(tarifas, { status: 200 })
  } catch (error) {
    console.error('Error fetching tarifas:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// PUT: Actualizar o crear una tarifa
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
    const { tipo, valorHora, valorDia, valorMes } = body

    if (!tipo || valorHora === undefined) {
      return NextResponse.json({ error: 'Tipo y valorHora son requeridos' }, { status: 400 })
    }

    const tarifa = await prisma.tariff.upsert({
      where: { tipo },
      update: { valorHora, valorDia, valorMes },
      create: { tipo, valorHora, valorDia, valorMes }
    })

    // Log de auditoría
    await prisma.auditLog.create({
      data: {
        userId: authPayload.userId,
        accion: 'ACTUALIZAR_TARIFA',
        detalles: `Tarifa para ${tipo} actualizada a $${valorHora}/h`
      }
    })

    return NextResponse.json(tarifa, { status: 200 })
  } catch (error) {
    console.error('Error updating tarifa:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
