import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload) return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
      
    if (authPayload.role === 'OPERADOR') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const periodo = searchParams.get('periodo') || 'mes'
    const customStart = searchParams.get('startDate')
    const customEnd = searchParams.get('endDate')

    let startDate = new Date()
    startDate.setHours(0, 0, 0, 0)
    let endDate = new Date()
    endDate.setHours(23, 59, 59, 999)

    // Ajustar fechas según periodo
    if (periodo === 'rango' && customStart && customEnd) {
      startDate = new Date(customStart)
      startDate.setHours(0, 0, 0, 0)
      endDate = new Date(customEnd)
      endDate.setHours(23, 59, 59, 999)
    } else if (periodo === 'semana') {
      startDate.setDate(startDate.getDate() - 7)
    } else if (periodo === 'mes') {
      startDate.setMonth(startDate.getMonth() - 1)
    } else if (periodo === 'todo') {
      startDate = new Date(0)
    }

    // Para la fecha máxima, usamos la fecha de consulta
    const endDateClause = (periodo === 'rango' && customStart && customEnd) ? endDate : new Date()

    const isExport = searchParams.get('export') === 'true'

    // Todas las queries en paralelo para máximo rendimiento
    const [ingresosAgregados, chartRaw, distRaw, vehiculosActivos, historial] = await Promise.all([
      // 1. Métricas agregadas
      prisma.parkingSession.aggregate({
        where: {
          estado: 'FINALIZADO',
          horaSalida: { gte: startDate, lte: endDateClause }
        },
        _sum: { costoTotal: true },
        _count: { id: true },
      }),

      // 2. Ingresos diarios por SQL raw
      prisma.$queryRaw`
        SELECT DATE("horaSalida") as date, SUM("costoTotal") as total
        FROM "ParkingSession"
        WHERE "estado" = 'FINALIZADO' AND "horaSalida" >= ${startDate} AND "horaSalida" <= ${endDateClause}
        GROUP BY DATE("horaSalida")
        ORDER BY date ASC
      ` as Promise<Array<{ date: Date; total: number }>>,

      // 3. Distribución vehicular
      prisma.$queryRaw`
        SELECT v."tipo", COUNT(ps.id)::int as count
        FROM "ParkingSession" ps
        JOIN "Vehicle" v ON ps."vehicleId" = v."id"
        WHERE ps."horaEntrada" >= ${startDate} AND ps."horaEntrada" <= ${endDateClause}
        GROUP BY v."tipo"
      ` as Promise<Array<{ tipo: string; count: number }>>,

      // 4. Vehículos activos AHORA mismo
      prisma.parkingSession.count({
        where: { estado: 'ACTIVO' }
      }),

      // 5. Historial (sin límite si es exportación, top 10 si es vista normal)
      prisma.parkingSession.findMany({
        where: { horaEntrada: { gte: startDate, lte: endDateClause } },
        include: { vehicle: { select: { placa: true, tipo: true } } },
        orderBy: { horaEntrada: 'desc' },
        ...(isExport ? {} : { take: 10 }),
      }),
    ])

    const chartIngresos = (chartRaw as any[]).map((r: any) => ({
      date: new Date(r.date).toISOString().split('T')[0],
      total: Number(r.total) || 0
    }))

    const distMap: Record<string, number> = {}
    ;(distRaw as any[]).forEach((r: any) => { distMap[r.tipo] = r.count })

    const chartDistribucion = [
      { name: 'Carros', value: distMap['CARRO'] || 0 },
      { name: 'Motos', value: distMap['MOTO'] || 0 }
    ]

    return NextResponse.json({
      resumen: {
        totalIngresos: ingresosAgregados._sum.costoTotal || 0,
        totalTickets: ingresosAgregados._count.id || 0,
        vehiculosActivos,
      },
      chartIngresos,
      chartDistribucion,
      historial,
    }, { status: 200 })
  } catch (error: any) {
    console.error('Error fetching reports:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

