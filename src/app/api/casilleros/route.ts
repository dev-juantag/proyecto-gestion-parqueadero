import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { cookies } from 'next/headers'

// GET: Obtener casilleros ocupados (sesiones activas con casillero)
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const [configCasilleros, ocupados] = await Promise.all([
      prisma.config.findUnique({ where: { key: 'TOTAL_CASILLEROS' } }),
      prisma.$queryRaw`
        SELECT ps."casilleroNumero", v."placa"
        FROM "ParkingSession" ps
        JOIN "Vehicle" v ON ps."vehicleId" = v."id"
        WHERE ps."estado" = 'ACTIVO' 
          AND ps."casilleroCasco" = true 
          AND ps."casilleroNumero" IS NOT NULL
      ` as Promise<Array<{ casilleroNumero: string; placa: string }>>
    ])

    const totalCasilleros = Number(configCasilleros?.value || 20)

    return NextResponse.json({
      total: totalCasilleros,
      ocupados: (ocupados as any[]).map((o: any) => ({
        numero: o.casilleroNumero,
        placa: o.placa
      }))
    }, { status: 200 })
  } catch (error: any) {
    console.error('Error fetching casilleros:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
