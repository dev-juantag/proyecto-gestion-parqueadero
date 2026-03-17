import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

// GET: Simular cobro sin finalizar la sesión
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload) return NextResponse.json({ error: 'Token inválido' }, { status: 401 })

    const session = await prisma.parkingSession.findUnique({
      where: { id },
      include: { vehicle: true, tarifa: true }
    })

    if (!session) return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 })

    const { vehicle, tarifa, horaEntrada } = session
    const horaSalida = new Date()
    
    // Calcular tiempo
    const diffMs = horaSalida.getTime() - horaEntrada.getTime()
    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60))
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) || 1
    const diffMonths = Math.ceil(diffMs / (1000 * 60 * 60 * 24 * 30)) || 1
    
    // Obtener la tarifa aplicable
    const tarifaAplicar = tarifa || await prisma.tariff.findUnique({ where: { tipo: vehicle.tipo } })
    
    let costoTotal = 0
    let tarifaUsada = 0
    const pType = (session as any).parkingType || 'HOURLY'

    if (tarifaAplicar) {
      if (pType === 'HOURLY') {
        tarifaUsada = tarifaAplicar.valorHora || 0
        costoTotal = diffHours * tarifaUsada
      } else if (pType === 'DAILY') {
        tarifaUsada = tarifaAplicar.valorDia || 0
        costoTotal = diffDays * tarifaUsada
      } else if (pType === 'MONTHLY') {
        tarifaUsada = tarifaAplicar.valorMes || 0
        costoTotal = diffMonths * tarifaUsada
      }
    }

    return NextResponse.json({
      horaSalida,
      tiempoTranscurridoMs: diffMs,
      tiempoHoras: diffHours,
      tiempoDias: diffDays,
      parkingType: pType,
      tarifaAplicada: tarifaUsada,
      costoTotal,
      casilleroCasco: (session as any).casilleroCasco || false,
      casilleroNumero: (session as any).casilleroNumero || null,
      placa: vehicle.placa,
      tipoVehiculo: vehicle.tipo
    }, { status: 200 })

  } catch (error: any) {
    console.error('Error simulando parking session:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
