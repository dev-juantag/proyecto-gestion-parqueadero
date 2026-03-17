import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

// PUT: Finalizar sesión de parqueo (Registrar Salida)
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
    if (session.estado === 'FINALIZADO') {
      return NextResponse.json({ error: 'La sesión ya está finalizada' }, { status: 400 })
    }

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
    if (tarifaAplicar) {
      const pType = (session as any).parkingType || 'HOURLY'
      if (pType === 'HOURLY') {
        costoTotal = diffHours * (tarifaAplicar.valorHora || 0)
      } else if (pType === 'DAILY') {
        costoTotal = diffDays * (tarifaAplicar.valorDia || 0)
      } else if (pType === 'MONTHLY') {
        costoTotal = diffMonths * (tarifaAplicar.valorMes || 0)
      }
    }

    const updatedSession = await prisma.parkingSession.update({
      where: { id },
      data: {
        horaSalida,
        costoTotal,
        estado: 'FINALIZADO'
      },
      include: { vehicle: true }
    })

    // Log de auditoría
    await prisma.auditLog.create({
      data: {
        userId: authPayload.userId,
        accion: 'SALIDA_VEHICULO',
        detalles: `Salida de vehículo ${vehicle.placa}, cobro: ${costoTotal}`
      }
    })

    return NextResponse.json(updatedSession, { status: 200 })
  } catch (error: any) {
    console.error('Error updating parking session:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// DELETE: Eliminar un registro de parqueo (solo admin)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload) return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
      
    if (authPayload.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Solo el SUPER_ADMIN puede eliminar registros de parqueo' }, { status: 403 })
    }

    const session = await prisma.parkingSession.findUnique({
      where: { id },
      include: { vehicle: true }
    })

    if (!session) return NextResponse.json({ error: 'Registro no encontrado' }, { status: 404 })

    await prisma.parkingSession.delete({
      where: { id }
    })

    // Log de auditoría
    await prisma.auditLog.create({
      data: {
        userId: authPayload.userId,
        accion: 'ELIMINACION_FISICA_PARQUEO',
        detalles: `Eliminado físicamente registro del vehículo ${session.vehicle.placa}`
      }
    })

    return NextResponse.json({ message: 'Registro eliminado correctamente' }, { status: 200 })
  } catch (error: any) {
    console.error('Error deleting parking session:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
