'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

import { usePathname, useRouter } from 'next/navigation'
import { 
  BarChart3, 
  Users, 
  CarFront, 
  Settings, 
  LogOut, 
  Menu,
  X,
  User as UserIcon,
  FileText
} from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState<{ nombre: string; apellidos?: string; role: string; email?: string } | null>(null)
  const pathname = usePathname()
  const router = useRouter()

  const getInitials = (name?: string) => {
    if (!name) return 'U'
    return name.split(' ').slice(0, 2).map(n => n[0]?.toUpperCase()).join('')
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  // Load basic user from local cookie or api in a real prod app.
  // For simplicity we just show a static role here or decode JWT via another endpoint.
  // We'll mock it for now since middleware handles real auth logic.
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.user) {
          setUser({
            nombre: data.user.nombre,
            apellidos: data.user.apellidos || '',
            role: data.user.role,
            email: data.user.email
          })
        }
      })
      .catch(() => {})
  }, [])

  const navGeneral = [
    { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
    { name: 'Parqueadero', href: '/dashboard/parqueadero', icon: CarFront },
  ]

  const navAdmin = [
    { name: 'Gestión de Usuarios', href: '/dashboard/usuarios', icon: Users },
    { name: 'Configuración', href: '/dashboard/configuracion', icon: Settings },
    { name: 'Reportes Avanzados', href: '/dashboard/reportes', icon: FileText },
  ]

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-900 overflow-y-auto">
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-zinc-900 bg-zinc-950/50 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600/10 p-1.5 rounded-lg ring-1 ring-blue-500/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/icon-tech-tag.png" 
              alt="TechParq" 
              width={24}
              height={24}
              className="w-6 h-6 object-contain"
            />
          </div>
          <span className="text-lg font-bold text-zinc-100 tracking-tight">Techparq</span>
        </div>
      </div>
      
      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        <nav className="flex-1 space-y-6">
          
          {/* Sección General */}
          <div>
            <div className="px-3 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              General
            </div>
            <div className="space-y-1.5">
              {navGeneral.map((item) => {
                const isActive = item.href === '/dashboard' 
                  ? pathname === item.href 
                  : pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      isActive 
                        ? 'bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/30' 
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900',
                      'group flex items-center gap-3 rounded-xl p-3 text-sm font-medium transition-all'
                    )}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className="hidden md:block w-5 h-5 shrink-0" />
                    <item.icon className="md:hidden w-5 h-5 shrink-0" />
                    {item.name}
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Sección Administración */}
          {user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') && (
            <div>
              <div className="px-3 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                Administración
              </div>
              <div className="space-y-1.5">
                {navAdmin.map((item) => {
                  const isActive = item.href === '/dashboard' 
                    ? pathname === item.href 
                    : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        isActive 
                          ? 'bg-blue-600/10 text-blue-400 ring-1 ring-blue-500/30' 
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900',
                        'group flex items-center gap-3 rounded-xl p-3 text-sm font-medium transition-all'
                      )}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <item.icon className="hidden md:block w-5 h-5 shrink-0" />
                      <item.icon className="md:hidden w-5 h-5 shrink-0" />
                      {item.name}
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

        </nav>
      </div>

      <div className="p-4 border-t border-zinc-900">
        <div className="mb-4 text-center text-[10px] text-zinc-500 font-medium">
          &copy; 2026 Juan Taguado<br/>Todos los derechos reservados
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all font-semibold"
        >
          <LogOut className="w-5 h-5" />
          Cerrar Sesión
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-[100dvh] bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar drawer */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <SidebarContent />
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-500 hover:text-slate-900 p-2 -ml-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="hidden sm:block text-lg font-semibold tracking-tight">Gestion del Parqueadero</h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold">
                {user ? `${user.nombre}${user.apellidos ? ' ' + user.apellidos : ''}` : 'Usuario'}
              </span>
              <span className="text-xs text-blue-400 font-medium tracking-wide">{user?.role || 'OPERADOR'}</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-50 ring-1 ring-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
              {getInitials(user ? `${user.nombre} ${user.apellidos || ''}` : 'Usuario')}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
