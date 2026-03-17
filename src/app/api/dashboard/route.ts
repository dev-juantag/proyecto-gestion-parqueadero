import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'

export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)

    const [configItems, carrosActivos, motosActivas, ingresosHoyReg, recientes] = await Promise.all([
      prisma.config.findMany({
        where: { key: { in: ['capacidad_carros', 'capacidad_motos'] } }
      }),
      prisma.parkingSession.count({
        where: { estado: 'ACTIVO', vehicle: { tipo: 'CARRO' } }
      }),
      prisma.parkingSession.count({
        where: { estado: 'ACTIVO', vehicle: { tipo: 'MOTO' } }
      }),
      prisma.parkingSession.aggregate({
        where: { estado: 'FINALIZADO', horaSalida: { gte: hoy } },
        _sum: { costoTotal: true }
      }),
      prisma.parkingSession.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { vehicle: true }
      })
    ])

    const capCarros = Number(configItems.find(c => c.key === 'capacidad_carros')?.value || 50)
    const capMotos = Number(configItems.find(c => c.key === 'capacidad_motos')?.value || 50)

    const ocupacionCarros = capCarros > 0 ? (carrosActivos / capCarros) * 100 : 0
    const ocupacionMotos = capMotos > 0 ? (motosActivas / capMotos) * 100 : 0
    
    const ingresosHoy = ingresosHoyReg._sum.costoTotal || 0

    // Agrupación para chart de tendencia de ingresos / ocupación 
    const totalCapacidad = capCarros + capMotos
    const totalActivos = carrosActivos + motosActivas
    const ocupacionGeneral = totalCapacidad > 0 ? (totalActivos / totalCapacidad) * 100 : 0

    return NextResponse.json({
      ocupacion: {
        carros: { actuales: carrosActivos, capacidad: capCarros, porcentaje: ocupacionCarros },
        motos: { actuales: motosActivas, capacidad: capMotos, porcentaje: ocupacionMotos },
        generalPorcentaje: ocupacionGeneral
      },
      ingresos: {
        hoy: ingresosHoy
      },
      historial: recientes.map(r => ({
        id: r.id,
        placa: r.vehicle.placa,
        tipo: r.vehicle.tipo,
        entrada: r.horaEntrada,
        salida: r.horaSalida,
        estado: r.estado,
        costoTotal: r.costoTotal
      }))
    })

  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
