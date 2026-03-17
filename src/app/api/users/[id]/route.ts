import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'
import { userUpdateSchema } from '@/lib/validations'

// PUT: Editar usuario
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload) return NextResponse.json({ error: 'Token inválido' }, { status: 401 })

    const body = await req.json()
    const parsed = userUpdateSchema.safeParse(body)
    
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error?.issues?.[0]?.message || 'Datos inválidos' }, { status: 400 })
    }
    
    const { nombre, apellidos, documento, email, role, isActive } = parsed.data

    // Verificar permisos
    if (authPayload.role === 'OPERADOR') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 })
    }

    const userToUpdate = await prisma.user.findUnique({ where: { id } })
    if (!userToUpdate) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    // Reglas de edición
    if (userToUpdate.role === 'SUPER_ADMIN' && authPayload.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No puedes modificar a un SUPER_ADMIN' }, { status: 403 })
    }

    // Si es ADMIN, no puede modificar la configuración de otro ADMIN a nivel de permisos mayores, etc.
    if (authPayload.role === 'ADMIN' && role === 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No tienes permisos para asignar el rol SUPER_ADMIN' }, { status: 403 })
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        nombre,
        apellidos,
        documento,
        email,
        role,
        isActive: isActive !== undefined ? isActive : userToUpdate.isActive
      }
    })

    const { password, ...userSafe } = updatedUser
    return NextResponse.json(userSafe, { status: 200 })
  } catch (error: any) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// DELETE: Desactivar o eliminar usuario
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const authPayload = verifyToken(token)
    if (!authPayload) return NextResponse.json({ error: 'Token inválido' }, { status: 401 })

    if (authPayload.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Solo el SUPER_ADMIN puede eliminar usuarios físicamente' }, { status: 403 })
    }

    const userToDelete = await prisma.user.findUnique({ where: { id } })
    if (!userToDelete) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    if (userToDelete.role === 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No se puede eliminar al SUPER_ADMIN principal' }, { status: 403 })
    }

    // Eliminación real en cascada manual
    await prisma.$transaction([
      prisma.auditLog.deleteMany({ where: { userId: id } }),
      prisma.parkingSession.deleteMany({ where: { userId: id } }),
      prisma.user.delete({ where: { id } })
    ])

    return NextResponse.json({ message: 'Usuario y sus registros asociados eliminados físicamente' }, { status: 200 })
  } catch (error: any) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
