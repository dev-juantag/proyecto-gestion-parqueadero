import { z } from 'zod'

export const userSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  apellidos: z.string().optional(),
  documento: z.string().min(5, 'El documento debe tener al menos 5 caracteres'),
  email: z.string().email('Debe ser un correo electrónico válido'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERADOR']).optional(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres').optional(),
  isActive: z.boolean().optional(),
})

export const userUpdateSchema = userSchema.partial()
