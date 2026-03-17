import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de base de datos...')

  // Insertar configuraciones iniciales si no existen
  const defaultConfigs = [
    { key: 'TOTAL_ESPACIOS', value: '100' },
    { key: 'TOTAL_CASILLEROS', value: '20' },
    { key: 'RECIBO_NIT', value: '900.000.000-1' },
    { key: 'RECIBO_NOMBRE', value: 'PARQUEADERO GESTIÓN' },
    { key: 'RECIBO_DIRECCION', value: 'Calle Principal 123' },
    { key: 'RECIBO_TELEFONO', value: '300 000 0000' },
    { key: 'RECIBO_MENSAJE', value: '¡Gracias por visitarnos!' }
  ]

  for (const conf of defaultConfigs) {
    await prisma.config.upsert({
      where: { key: conf.key },
      update: {},
      create: { key: conf.key, value: conf.value },
    })
  }
  console.log('Configuraciones iniciales y de recibo aseguradas.')

  // Crear tarifas por defecto SOLO si no existen (update: {} preserva cambios del admin)
  const tarifasDefecto = [
    { tipo: 'CARRO', valorHora: 4000, valorDia: 12000, valorMes: 100000 },
    { tipo: 'MOTO',  valorHora: 1000, valorDia: 4000,  valorMes: 45000  },
  ]

  for (const t of tarifasDefecto) {
    await prisma.tariff.upsert({
      where: { tipo: t.tipo as any },
      update: {},   // No sobreescribe si el admin ya las cambió
      create: t as any,
    })
  }
  console.log('Tarifas por defecto aseguradas.')

  // Crear usuario SUPER_ADMIN
  const superAdminEmail = 'juantaguado05@gmail.com'
  const superAdminDocumento = '1004628559'
  const passwordText = 'admin123'

  const existingSuperAdmin = await prisma.user.findFirst({
    where: {
      OR: [
        { email: superAdminEmail },
        { documento: superAdminDocumento },
      ]
    }
  })

  if (!existingSuperAdmin) {
    const hashedPassword = await bcrypt.hash(passwordText, 10)
    await prisma.user.create({
      data: {
        documento: superAdminDocumento,
        nombre: 'Juan',
        apellidos: 'Taguado', // Default name
        email: superAdminEmail,
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    })
    console.log(`Usuario SUPER_ADMIN creado: ${superAdminEmail}`)
  } else {
    console.log(`El usuario SUPER_ADMIN ya existe en la base de datos.`)
  }

  console.log('Seed terminado. Todo listo.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
