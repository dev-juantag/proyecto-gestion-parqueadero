'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, CarFront, FileText, CheckCircle2, Clock, Printer } from 'lucide-react'

export default function ParqueaderoPage() {
  const [showEntryModal, setShowEntryModal] = useState(false)
  const [showExitModal, setShowExitModal] = useState(false)
  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [selectedSession, setSelectedSession] = useState<any>(null)
  const [ticketToPrint, setTicketToPrint] = useState<any>(null)
  const [exitSimulation, setExitSimulation] = useState<any>(null)
  const [receiptConfig, setReceiptConfig] = useState<any>({
    RECIBO_NIT: '900.000.000-1',
    RECIBO_NOMBRE: 'PARQUEADERO GESTIÓN',
    RECIBO_DIRECCION: 'Dirección Principal',
    RECIBO_TELEFONO: '300 000 0000',
    RECIBO_MENSAJE: '¡Gracias por visitarnos!'
  })

  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')

  const [newEntry, setNewEntry] = useState({ placa: '', tipo: 'CARRO', parkingType: 'HOURLY', casilleroCasco: false, casilleroNumero: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [casilleroData, setCasilleroData] = useState<{ total: number; ocupados: Array<{ numero: string; placa: string }> }>({ total: 20, ocupados: [] })

  const fetchSessions = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/parqueadero${statusFilter !== 'TODOS' ? `?status=${statusFilter}` : ''}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setSessions(data)
      }
    } catch (error) {
      console.error('Error fetching sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCasilleros = async () => {
    try {
      const res = await fetch('/api/casilleros')
      if (res.ok) {
        const data = await res.json()
        setCasilleroData(data)
      }
    } catch (e) { console.error('Error fetching casilleros:', e) }
  }

  useEffect(() => {
    fetchSessions()
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/configuracion')
        if (res.ok) {
          const data = await res.json()
          setReceiptConfig((prev: any) => ({ ...prev, ...data }))
        }
      } catch (e) { console.error('Error fetching config for receipt:', e) }
    }
    fetchConfig()
    fetchCasilleros()
  }, [statusFilter])

  const handlePlacaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase()
    let autoTipo = newEntry.tipo
    
    // Autodetectar CARRO vs MOTO
    const carroRegex = /^[A-Z]{3}\d{3}$/
    if (carroRegex.test(val)) {
      autoTipo = 'CARRO'
    } else if (val.length >= 5 && !carroRegex.test(val)) {
      autoTipo = 'MOTO'
    }

    setNewEntry({ ...newEntry, placa: val, tipo: autoTipo })
  }

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEntry.placa) return
    try {
      setIsSubmitting(true)
      const res = await fetch('/api/parqueadero', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry)
      })
      if (res.ok) {
        const createdSession = await res.json()
        setShowEntryModal(false)
        setNewEntry({ placa: '', tipo: 'CARRO', parkingType: 'HOURLY', casilleroCasco: false, casilleroNumero: '' })
        fetchSessions()
        // Preparar ticket e imprimir
        setTicketToPrint(createdSession)
        setTimeout(() => window.print(), 500)
      } else {
        const err = await res.json()
        alert(err.error || 'Error al registrar entrada')
      }
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCheckout = async () => {
    if (!selectedSession) return
    try {
      setIsSubmitting(true)
      const res = await fetch(`/api/parqueadero/${selectedSession.id}`, {
        method: 'PUT'
      })
      if (res.ok) {
        setShowExitModal(false)
        fetchSessions()
      } else {
        const err = await res.json()
        alert(err.error || 'Error al registrar salida')
      }
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteSession = async (session: any) => {
    if (!confirm(`¿ESTÁS SEGURO de eliminar físicamente el registro de la placa ${session.vehicle?.placa}? Esta acción es irreversible.`)) return
    
    try {
      const res = await fetch(`/api/parqueadero/${session.id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchSessions()
      } else {
        const err = await res.json()
        alert(err.error || 'Error al eliminar registro de parqueo')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error interno al eliminar registro')
    }
  }

  const filteredSessions = sessions.filter(s => 
    s.vehicle?.placa?.toLowerCase().includes(searchTerm.toLowerCase())
  )


  const openExitModal = async (s: any) => {
    setSelectedSession(s)
    setShowExitModal(true)
    setExitSimulation(null)
    
    try {
      const res = await fetch(`/api/parqueadero/${s.id}/simulate`)
      if (res.ok) {
        const data = await res.json()
        setExitSimulation(data)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const openReceiptModal = (s: any) => {
    setSelectedSession(s)
    setTicketToPrint(s)
    setShowReceiptModal(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount)
  }

  const getElapsedTime = (start: string, end?: string) => {
    const startTime = new Date(start).getTime()
    const endTime = end ? new Date(end).getTime() : new Date().getTime()
    const diffMs = endTime - startTime
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    return `${diffHours}h ${diffMins}m`
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          .print-ticket, .print-ticket * {
            visibility: visible;
          }
          .print-ticket {
            position: absolute;
            left: 0;
            top: 0;
            width: 300px;
            margin: 0;
            padding: 10px;
            color: #000;
            background: #fff;
            font-family: monospace;
            font-size: 12px;
          }
          .no-print {
            display: none !important;
          }
        }
      `}} />

      <div className="space-y-6 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Control de Vehículos</h1>
          <p className="text-sm text-slate-500">Gestiona las entradas y salidas del parqueadero.</p>
        </div>
        
        <button
          onClick={() => setShowEntryModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-all font-sans"
        >
          <Plus className="h-4 w-4" />
          Registrar Entrada
        </button>
      </div>

      {/* Buscar y Filtros */}
      <div className="flex items-center gap-4 bg-white border border-slate-200 p-4 rounded-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Buscar por placa..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
        <select 
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none min-w-[150px]"
        >
          <option value="TODOS">Todos los Estados</option>
          <option value="HOY">Ingresos de Hoy</option>
          <option value="ACTIVO">Activos</option>
          <option value="FINALIZADO">Finalizados</option>
        </select>
      </div>

      {/* Tabla de Registros */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Vehículo</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Hora Entrada</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Hora Salida</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <Clock className="w-6 h-6 animate-spin mx-auto mb-3 text-blue-500" />
                    Cargando sesiones...
                  </td>
                </tr>
              ) : filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No se encontraron registros.</td>
                </tr>
              ) : (
                filteredSessions.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                        <CarFront className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 tracking-widest">{s.vehicle?.placa}</div>
                        <div className="text-xs font-medium text-slate-500">{s.vehicle?.tipo}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 font-medium">
                    {new Date(s.horaEntrada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    <div className="text-xs text-slate-400 font-normal">{new Date(s.horaEntrada).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 font-medium">
                    {s.horaSalida ? (
                      <>
                        {new Date(s.horaSalida).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        <div className="text-xs text-slate-400 font-normal">{new Date(s.horaSalida).toLocaleDateString()}</div>
                      </>
                    ) : (
                      <span className="text-slate-400 font-normal italic">— En curso —</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {s.estado === 'ACTIVO' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-blue-600 ring-1 ring-inset ring-blue-500/20 bg-blue-50">
                        <Clock className="w-3.5 h-3.5" /> En Parqueadero
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-emerald-600 ring-1 ring-inset ring-emerald-500/20 bg-emerald-50">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Finalizado
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {s.estado === 'ACTIVO' ? (
                      <button 
                        onClick={() => openExitModal(s)}
                        className="text-xs bg-white hover:bg-slate-50 text-slate-700 font-semibold py-1.5 px-3 rounded-lg border border-slate-200 transition-colors shadow-sm"
                      >
                        Registrar Salida
                      </button>
                    ) : (
                      <button 
                        onClick={() => openReceiptModal(s)}
                        className="text-xs text-blue-600 hover:text-blue-500 font-medium transition-colors inline-flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Ver Recibo
                      </button>
                    )}
                    <button 
                      onClick={() => handleDeleteSession(s)}
                      className="ml-3 text-xs text-slate-400 hover:text-red-600 font-medium transition-colors inline-flex items-center"
                      title="Eliminar Registro (Solo Super Admin)"
                    >
                      X
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Modal - Entrada */}
      {showEntryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-semibold text-slate-900">Registrar Entrada</h3>
            </div>
            <form onSubmit={handleCreateEntry} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Placa</label>
                <input 
                  type="text" 
                  required
                  value={newEntry.placa}
                  onChange={handlePlacaChange}
                  placeholder="AAA-123 o AAA-12C" 
                  maxLength={6}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-bold tracking-widest uppercase"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tipo de Vehículo</label>
                <select 
                  value={newEntry.tipo}
                  onChange={(e) => setNewEntry({...newEntry, tipo: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium appearance-none"
                >
                  <option value="CARRO">Carro</option>
                  <option value="MOTO">Moto</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Modalidad de Parqueo</label>
                <select 
                  value={newEntry.parkingType}
                  onChange={(e) => setNewEntry({...newEntry, parkingType: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium appearance-none"
                >
                  <option value="HOURLY">Por Horas</option>
                  <option value="DAILY">Por Día (Promo)</option>
                  <option value="MONTHLY">Mensualidad</option>
                </select>
              </div>

              {newEntry.tipo === 'MOTO' && (
                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700">¿Casillero para casco?</label>
                    <button
                      type="button"
                      onClick={() => { setNewEntry({...newEntry, casilleroCasco: !newEntry.casilleroCasco, casilleroNumero: ''}); if (!newEntry.casilleroCasco) fetchCasilleros() }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${newEntry.casilleroCasco ? 'bg-blue-600' : 'bg-slate-300'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${newEntry.casilleroCasco ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  {newEntry.casilleroCasco && (
                    <div className="pt-2 space-y-2">
                      <label className="text-xs font-semibold text-slate-500">Seleccionar Casillero Disponible</label>
                      <select
                        value={newEntry.casilleroNumero}
                        onChange={(e) => setNewEntry({...newEntry, casilleroNumero: e.target.value})}
                        required={newEntry.casilleroCasco}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-bold appearance-none"
                      >
                        <option value="">— Elegir casillero —</option>
                        {Array.from({ length: casilleroData.total }, (_, i) => {
                          const num = String(i + 1)
                          const ocupado = casilleroData.ocupados.find(o => o.numero === num)
                          return (
                            <option key={num} value={num} disabled={!!ocupado}>
                              Casillero #{num}{ocupado ? ` — Ocupado (${ocupado.placa})` : ' — Disponible'}
                            </option>
                          )
                        })}
                      </select>
                      <p className="text-xs text-slate-400">Disponibles: {casilleroData.total - casilleroData.ocupados.length} de {casilleroData.total}</p>
                    </div>
                  )}
                </div>
              )}
              
              <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button type="button" onClick={() => setShowEntryModal(false)} className="px-4 py-2 font-medium text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors">Cancelar</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 font-medium text-sm text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-sm disabled:opacity-50">
                  {isSubmitting ? 'Procesando...' : 'Registrar Entrada'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal - Salida */}
      {showExitModal && selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 text-center">
              <h3 className="text-lg font-semibold text-slate-900">Liquidación de Parqueo</h3>
              <p className="text-sm tracking-widest text-slate-500 font-bold mt-1">{selectedSession.vehicle?.placa}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-500">Tiempo Transcurrido</span>
                <span className="text-base font-bold text-slate-900">{getElapsedTime(selectedSession.horaEntrada)}</span>
              </div>
              
              {exitSimulation ? (
                <>
                  {exitSimulation.casilleroCasco && exitSimulation.casilleroNumero && (
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex justify-between items-center">
                      <span className="text-sm font-medium text-amber-700">🔒 Casillero Casco</span>
                      <span className="text-base font-black text-amber-900">#{exitSimulation.casilleroNumero}</span>
                    </div>
                  )}
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 flex justify-between items-center">
                    <span className="text-sm font-medium text-blue-700">Total a Pagar</span>
                    <span className="text-xl font-black text-blue-900 tracking-tight">{formatCurrency(exitSimulation.costoTotal)}</span>
                  </div>
                </>
              ) : (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex justify-center items-center">
                  <Clock className="w-5 h-5 text-slate-400 animate-spin mr-2" />
                  <span className="text-sm font-medium text-slate-500">Calculando...</span>
                </div>
              )}
              
              <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button type="button" onClick={() => setShowExitModal(false)} className="px-4 py-2 font-medium text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors">Cancelar</button>
                <button type="button" onClick={handleCheckout} disabled={isSubmitting || !exitSimulation} className="px-4 py-2 font-medium text-sm text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-sm disabled:opacity-50">
                  {isSubmitting ? 'Procesando...' : 'Cobrar y Finalizar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal - Recibo */}
      {showReceiptModal && selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-slate-900">Recibo de Parqueo</h3>
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
            <div className="p-6 space-y-6">
              <div className="text-center space-y-1">
                <p className="text-sm text-slate-500 font-medium">Placa del Vehículo</p>
                <div className="text-3xl font-black text-slate-900 tracking-widest leading-none">{selectedSession.vehicle?.placa}</div>
                <div className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200 mt-2">
                  {selectedSession.vehicle?.tipo}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Ingreso:</span>
                  <span className="font-medium text-slate-900">{new Date(selectedSession.horaEntrada).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Salida:</span>
                  <span className="font-medium text-slate-900">{selectedSession.horaSalida ? new Date(selectedSession.horaSalida).toLocaleString() : 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Tiempo Total:</span>
                  <span className="font-medium text-slate-900">{getElapsedTime(selectedSession.horaEntrada, selectedSession.horaSalida)}</span>
                </div>
                {selectedSession.user && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Operador:</span>
                    <span className="font-medium text-slate-900">{selectedSession.user.nombre} {selectedSession.user.apellidos}</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-center">
                <p className="text-xs uppercase font-bold text-slate-500 mb-1">Total Pagado</p>
                <p className="text-2xl font-black text-slate-900">{formatCurrency(selectedSession.costoTotal || 0)}</p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button 
                  onClick={() => window.print()}
                  className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 font-semibold text-sm text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-sm"
                >
                  <Printer className="w-4 h-4" /> Imprimir Recibo
                </button>
                <button 
                  onClick={() => setShowReceiptModal(false)} 
                  className="w-full px-4 py-2.5 font-medium text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TICKET TÉRMICO OCULTO EN PANTALLA, SOLO VISIBLE AL IMPRIMIR */}
      {ticketToPrint && (
        <div className="print-ticket">
          <div style={{ textAlign: 'center', marginBottom: '10px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>{receiptConfig.RECIBO_NOMBRE}</h2>
            <p style={{ margin: 0, fontSize: '10px' }}>NIT: {receiptConfig.RECIBO_NIT}</p>
            <p style={{ margin: 0, fontSize: '10px' }}>{receiptConfig.RECIBO_DIRECCION}</p>
            <p style={{ margin: 0, fontSize: '10px' }}>Tel: {receiptConfig.RECIBO_TELEFONO}</p>
            <p style={{ margin: 0, fontSize: '10px' }}>Régimen Simplificado</p>
          </div>
          
          <div style={{ borderBottom: '1px dashed #000', marginBottom: '10px', paddingBottom: '5px' }}>
            <p style={{ margin: '2px 0' }}><strong>TICKET #:</strong> {ticketToPrint.id?.substring(0,8).toUpperCase()}</p>
            <p style={{ margin: '2px 0' }}><strong>FECHA:</strong> {new Date(ticketToPrint.horaEntrada).toLocaleDateString()}</p>
            <p style={{ margin: '2px 0' }}><strong>HORA INGRESO:</strong> {new Date(ticketToPrint.horaEntrada).toLocaleTimeString()}</p>
            {ticketToPrint.horaSalida && (
              <p style={{ margin: '2px 0' }}><strong>HORA SALIDA:</strong> {new Date(ticketToPrint.horaSalida).toLocaleTimeString()}</p>
            )}
            <p style={{ margin: '2px 0' }}><strong>PLACA:</strong> <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{ticketToPrint.vehicle?.placa || ticketToPrint.placa}</span></p>
            <p style={{ margin: '2px 0' }}><strong>TIPO:</strong> {ticketToPrint.vehicle?.tipo || ticketToPrint.tipo}</p>
            {ticketToPrint.parkingType && (
              <p style={{ margin: '2px 0' }}><strong>MODALIDAD:</strong> {ticketToPrint.parkingType === 'DAILY' ? 'DÍA' : ticketToPrint.parkingType === 'MONTHLY' ? 'MES' : 'HORA'}</p>
            )}
            {ticketToPrint.casilleroCasco && (
              <p style={{ margin: '2px 0' }}><strong>CASILLERO:</strong> {ticketToPrint.casilleroNumero}</p>
            )}
          </div>

          {ticketToPrint.costoTotal !== undefined && ticketToPrint.costoTotal !== null && (
            <div style={{ borderBottom: '1px dashed #000', marginBottom: '10px', paddingBottom: '5px', textAlign: 'center' }}>
              <p style={{ margin: '2px 0', fontSize: '14px', fontWeight: 'bold' }}>TOTAL A PAGAR</p>
              <p style={{ margin: '0', fontSize: '18px', fontWeight: 'black' }}>{formatCurrency(ticketToPrint.costoTotal)}</p>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '10px' }}>
            <p style={{ margin: '2px 0' }}>¡Conserve este ticket!</p>
            <p style={{ margin: '2px 0' }}>{receiptConfig.RECIBO_MENSAJE}</p>
          </div>
        </div>
      )}
    </div>
    </>
  )
}
