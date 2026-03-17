const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  try {
    const config = await prisma.config.findMany()
    console.log('Success:', config)
  } catch (err) {
    console.error('Full connection error:')
    console.error(err)
  }
}

main()
