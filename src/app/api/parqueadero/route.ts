import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

// GET: Obtener sesiones de parqueadero
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    
    let whereCondition: any = {}
    if (status) {
      if (status === 'ACTIVO' || status === 'FINALIZADO') {
        whereCondition.estado = status
      } else if (status === 'HOY') {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        whereCondition.horaEntrada = { gte: today }
      }
    }

    const isHistory = !status || status === 'FINALIZADO' || status === 'HOY';

    const sessions = await prisma.parkingSession.findMany({
      where: whereCondition,
      include: {
        vehicle: { select: { placa: true, tipo: true } },
        user: { select: { nombre: true, apellidos: true } },
        tarifa: { select: { valorHora: true, valorDia: true, valorMes: true } }
      },
      orderBy: { createdAt: 'desc' },
      ...(isHistory ? { take: 100 } : {})
    })

    return NextResponse.json(sessions, { status: 200 })
  } catch (error: any) {
    console.error('Error fetching parking sessions:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// POST: Registrar entrada de vehículo
export async function POST(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const authPayload = verifyToken(token)
    if (!authPayload) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
    }

    const body = await req.json()
    const { placa, tipo, parkingType = 'HOURLY', casilleroCasco = false, casilleroNumero = null } = body

    if (!placa || !tipo) {
      return NextResponse.json({ error: 'Placa y tipo son requeridos' }, { status: 400 })
    }

    // Verificar si el vehículo ya está activo en el parqueadero
    const existingActiveSession = await prisma.parkingSession.findFirst({
      where: {
        vehicle: { placa: placa.toUpperCase() },
        estado: 'ACTIVO'
      }
    })

    if (existingActiveSession) {
      return NextResponse.json({ error: 'El vehículo ya se encuentra en el parqueadero' }, { status: 400 })
    }

    // Buscar o crear vehículo
    let vehicle = await prisma.vehicle.findUnique({
      where: { placa: placa.toUpperCase() }
    })

    if (!vehicle) {
      vehicle = await prisma.vehicle.create({
        data: {
          placa: placa.toUpperCase(),
          tipo: tipo
        }
      })
    } else if (vehicle.tipo !== tipo) {
      // Si el vehículo existe pero con diferente tipo, actualizarlo
      vehicle = await prisma.vehicle.update({
        where: { id: vehicle.id },
        data: { tipo: tipo }
      })
    }

    // Buscar la tarifa aplicable
    const tarifa = await prisma.tariff.findUnique({
      where: { tipo: tipo }
    })

    const newSession = await prisma.parkingSession.create({
      data: {
        vehicleId: vehicle.id,
        userId: authPayload.userId,
        horaEntrada: new Date(),
        tarifaId: tarifa?.id,
        estado: 'ACTIVO',
        parkingType: parkingType,
        casilleroCasco: Boolean(casilleroCasco),
        casilleroNumero: casilleroNumero
      },
      include: {
        vehicle: true
      }
    })

    // Log de auditoría
    await prisma.auditLog.create({
      data: {
        userId: authPayload.userId,
        accion: 'INGRESO_VEHICULO',
        detalles: `Ingreso de vehículo ${vehicle.placa}`
      }
    })

    return NextResponse.json(newSession, { status: 201 })
  } catch (error: any) {
    console.error('Error creating parking session:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
