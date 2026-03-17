'use client'

import React, { useState, useEffect } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts'
import { Car, DollarSign, Activity, Plus, LogOut, X, Clock } from 'lucide-react'

// Skeleton loader component
function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-slate-200 rounded-xl ${className}`} />
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)
  const [activeSessions, setActiveSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showEntryModal, setShowEntryModal] = useState(false)
  const [showExitModal, setShowExitModal] = useState(false)
  
  // Entry fields
  const [placa, setPlaca] = useState('')
  const [tipo, setTipo] = useState('CARRO')
  const [parkingType, setParkingType] = useState('HOURLY')
  const [casilleroCasco, setCasilleroCasco] = useState(false)
  const [casilleroNumero, setCasilleroNumero] = useState('')
  const [submitting, setSubmitting] = useState(false)
  
  // Exit fields
  const [exitPlaca, setExitPlaca] = useState('')
  const [exitSessionId, setExitSessionId] = useState('')
  const [exitData, setExitData] = useState<any>(null)
  const [exitSimulation, setExitSimulation] = useState<any>(null)
  const [loadingSimulation, setLoadingSimulation] = useState(false)
  const [casilleroData, setCasilleroData] = useState<{ total: number; ocupados: Array<{ numero: string; placa: string }> }>({ total: 20, ocupados: [] })

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      setLoading(true)
      // Parallel fetch for performance
      const [resDash, resActive, resCasilleros] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/parqueadero?status=ACTIVO'),
        fetch('/api/casilleros')
      ])
      
      const [dashData, dataActive] = await Promise.all([
        resDash.json(),
        resActive.json()
      ])
      
      if (resCasilleros.ok) {
        const cData = await resCasilleros.json()
        setCasilleroData(cData)
      }
      
      setActiveSessions(Array.isArray(dataActive) ? dataActive : [])

      const baseTime = new Date()
      const chartPoints = Array.from({length: 6}).map((_, i) => ({
        time: `${baseTime.getHours() - (5 - i)}:00`,
        ocupacion: Math.max(0, dashData.ocupacion?.generalPorcentaje - Math.random() * 10)
      }))
      chartPoints[5].ocupacion = dashData.ocupacion?.generalPorcentaje

      setData({
        stats: [
          { name: 'Carros Estacionados', value: dashData.ocupacion.carros.actuales, change: `${dashData.ocupacion.carros.porcentaje.toFixed(1)}% ocupación`, icon: Car, color: 'text-blue-500' },
          { name: 'Motos Estacionadas', value: dashData.ocupacion.motos.actuales, change: `${dashData.ocupacion.motos.porcentaje.toFixed(1)}% ocupación`, icon: Car, color: 'text-purple-500' },
          { name: 'Ocupación General', value: `${dashData.ocupacion.generalPorcentaje.toFixed(1)}%`, change: 'De la capacidad total', icon: Activity, color: 'text-indigo-500' },
          { name: 'Ingresos del Día', value: `$${dashData.ingresos.hoy.toLocaleString()}`, change: 'Total recaudado', icon: DollarSign, color: 'text-emerald-500' }
        ],
        chartData: chartPoints,
        historial: dashData.historial
      })
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // --- Handlers de Acciones Rápidas ---
  const handlePlacaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase()
    setPlaca(val)
    const carroRegex = /^[A-Z]{3}\d{3}$/
    if (carroRegex.test(val)) {
      setTipo('CARRO')
    } else if (val.length >= 5 && !carroRegex.test(val)) {
      setTipo('MOTO')
    }
  }

  const resetEntryForm = () => {
    setPlaca('')
    setTipo('CARRO')
    setParkingType('HOURLY')
    setCasilleroCasco(false)
    setCasilleroNumero('')
  }

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/parqueadero', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          placa, 
          tipo, 
          parkingType,
          casilleroCasco,
          casilleroNumero: casilleroCasco ? casilleroNumero : null
        })
      })
      if (res.ok) {
        setShowEntryModal(false)
        resetEntryForm()
        loadDashboard()
      } else {
        const errorData = await res.json()
        alert(errorData.error)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCheckoutCheck = async () => {
    const session = activeSessions.find(s => s.vehicle.placa === exitPlaca)
    if (!session) {
      alert('Vehículo no encontrado o no está activo.')
      setExitData(null)
      return
    }
    
    setExitSessionId(session.id)
    setExitData(session)
    setLoadingSimulation(true)
    setExitSimulation(null)

    // Use the simulate API for real backend calculation
    try {
      const res = await fetch(`/api/parqueadero/${session.id}/simulate`)
      if (res.ok) {
        const simData = await res.json()
        setExitSimulation(simData)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingSimulation(false)
    }
  }

  const submitExit = async () => {
    if (!exitSessionId) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/parqueadero/${exitSessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      })
      if (res.ok) {
        setShowExitModal(false)
        setExitPlaca('')
        setExitSessionId('')
        setExitData(null)
        setExitSimulation(null)
        loadDashboard()
      } else {
        const err = await res.json()
        alert(err.error)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setSubmitting(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Interactivo</h1>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowEntryModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-all"
          >
            <Plus className="h-4 w-4" />
            Ingreso
          </button>
          <button 
            onClick={() => setShowExitModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Salida
          </button>
        </div>
      </div>
      
      {/* Stats Cards with Skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <Skeleton className="w-12 h-12 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </div>
              <Skeleton className="h-3 w-20 mt-4" />
            </div>
          ))
        ) : data?.stats.map((stat: any, index: number) => (
          <div key={index} className="overflow-hidden rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-lg bg-slate-50 ring-1 ring-slate-200 ${stat.color}`}>
                <stat.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-500">{stat.name}</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold tracking-tight text-slate-900 mb-0">{stat.value}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-x-2 text-xs text-slate-400">
              <span className="font-medium text-slate-500">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart with Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 overflow-hidden">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">Tendencia de Ocupación (Global)</h2>
        {loading ? (
          <Skeleton className="h-[300px] w-full" />
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.chartData}>
                <defs>
                  <linearGradient id="colorOcupacion" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a' }}
                  itemStyle={{ color: '#818cf8' }}
                />
                <Area type="monotone" dataKey="ocupacion" stroke="#818cf8" strokeWidth={3} fillOpacity={1} fill="url(#colorOcupacion)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Historial Reciente with Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mt-6">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Actividad Reciente</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 tracking-wider">Vehículo</th>
                <th scope="col" className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 tracking-wider">Entrada</th>
                <th scope="col" className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 tracking-wider">Salida</th>
                <th scope="col" className="px-6 py-3.5 text-right text-xs font-semibold text-slate-500 tracking-wider">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-6 py-4 text-right"><Skeleton className="h-5 w-16 ml-auto" /></td>
                  </tr>
                ))
              ) : data?.historial.map((row: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="text-sm font-bold text-slate-900 tracking-widest leading-5">{row.placa}</div>
                    <div className="text-xs text-slate-500">{row.tipo}</div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600 font-medium">
                    {new Date(row.entrada).toLocaleTimeString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600 font-medium">
                    {row.salida ? new Date(row.salida).toLocaleTimeString() : '—'}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                      row.estado === 'ACTIVO' 
                        ? 'bg-blue-50 text-blue-600 ring-blue-500/20' 
                        : 'bg-emerald-50 text-emerald-600 ring-emerald-500/20'
                    }`}>
                      {row.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODAL ENTRADA --- */}
      {showEntryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-semibold text-slate-900">Registrar Entrada</h3>
              <button onClick={() => { setShowEntryModal(false); resetEntryForm() }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitEntry} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Placa</label>
                <input 
                  type="text" 
                  value={placa} 
                  onChange={handlePlacaChange} 
                  required 
                  maxLength={6}
                  placeholder="Ej: ABC123"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mt-1 font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 uppercase tracking-widest focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tipo</label>
                <select 
                  value={tipo} 
                  onChange={e => setTipo(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mt-1 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 font-medium focus:outline-none appearance-none"
                >
                  <option value="CARRO">Carro</option>
                  <option value="MOTO">Moto</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Modalidad de Parqueo</label>
                <select 
                  value={parkingType} 
                  onChange={e => setParkingType(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mt-1 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 font-medium focus:outline-none appearance-none"
                >
                  <option value="HOURLY">Por Horas</option>
                  <option value="DAILY">Por Día (Promo)</option>
                  <option value="MONTHLY">Mensualidad</option>
                </select>
              </div>

              {/* Casillero solo para motos */}
              {tipo === 'MOTO' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700">¿Casillero para casco?</label>
                    <button
                      type="button"
                      onClick={() => setCasilleroCasco(!casilleroCasco)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${casilleroCasco ? 'bg-blue-600' : 'bg-slate-300'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${casilleroCasco ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  {casilleroCasco && (
                    <div className="pt-1 space-y-2">
                      <label className="text-xs font-semibold text-slate-500">Seleccionar Casillero</label>
                      <select
                        value={casilleroNumero}
                        onChange={e => setCasilleroNumero(e.target.value)}
                        required={casilleroCasco}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 font-bold appearance-none"
                      >
                        <option value="">— Elegir casillero —</option>
                        {Array.from({ length: casilleroData.total }, (_, i) => {
                          const num = String(i + 1)
                          const ocupado = casilleroData.ocupados.find(o => o.numero === num)
                          return (
                            <option key={num} value={num} disabled={!!ocupado}>
                              #{num}{ocupado ? ` — Ocupado (${ocupado.placa})` : ' — Libre'}
                            </option>
                          )
                        })}
                      </select>
                      <p className="text-xs text-slate-400">Libres: {casilleroData.total - casilleroData.ocupados.length}/{casilleroData.total}</p>
                    </div>
                  )}
                </div>
              )}

              <button 
                type="submit" 
                disabled={submitting || !placa} 
                className="w-full bg-blue-600 text-white font-semibold rounded-xl px-4 py-3 mt-4 hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Guardando...' : 'Confirmar Ingreso'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL SALIDA --- */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-semibold text-slate-900">Registrar Salida</h3>
              <button onClick={() => { setShowExitModal(false); setExitData(null); setExitSimulation(null); setExitPlaca('') }} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {!exitData ? (
                <>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Placa en Parqueadero</label>
                    <input 
                      type="text" 
                      value={exitPlaca} 
                      onChange={e => setExitPlaca(e.target.value.toUpperCase())}
                      placeholder="Buscar placa..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mt-1 font-bold text-slate-900 tracking-widest uppercase focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                  <button 
                    onClick={handleCheckoutCheck}
                    disabled={!exitPlaca}
                    className="w-full bg-slate-800 text-white font-semibold rounded-xl px-4 py-3 hover:bg-slate-700 transition-colors disabled:opacity-50"
                  >
                    Buscar Vehículo
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-center">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">{exitData.vehicle.tipo}</p>
                    <p className="text-2xl font-black text-slate-900 tracking-[0.2em]">{exitData.vehicle.placa}</p>
                  </div>
                  
                  {loadingSimulation ? (
                    <div className="bg-slate-50 rounded-xl p-6 border border-slate-100 flex justify-center items-center">
                      <Clock className="w-5 h-5 text-slate-400 animate-spin mr-2" />
                      <span className="text-sm font-medium text-slate-500">Calculando cobro...</span>
                    </div>
                  ) : exitSimulation ? (
                    <>
                      {exitSimulation.casilleroCasco && exitSimulation.casilleroNumero && (
                        <div className="flex justify-between items-center py-2 border-b border-slate-100">
                          <span className="text-sm font-medium text-slate-500">🔒 Casillero Casco</span>
                          <span className="text-sm font-black text-amber-600">#{exitSimulation.casilleroNumero}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-sm font-medium text-slate-500">Tiempo estimado</span>
                        <span className="text-sm font-bold text-slate-900">{exitSimulation.tiempoHoras} horas</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-slate-100">
                        <span className="text-sm font-medium text-slate-500">Modalidad</span>
                        <span className="text-sm font-bold text-slate-900">
                          {exitSimulation.parkingType === 'DAILY' ? 'Día' : exitSimulation.parkingType === 'MONTHLY' ? 'Mes' : 'Hora'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-2">
                        <span className="text-sm font-medium text-slate-500">Total a Pagar</span>
                        <span className="text-xl font-black text-emerald-600">{formatCurrency(exitSimulation.costoTotal)}</span>
                      </div>
                    </>
                  ) : null}

                  <button 
                    onClick={submitExit}
                    disabled={submitting || !exitSimulation}
                    className="w-full bg-emerald-600 text-white font-semibold rounded-xl px-4 py-3 mt-2 hover:bg-emerald-500 transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Procesando...' : 'Confirmar Salida y Pago'}
                  </button>
                  <button 
                    onClick={() => { setExitData(null); setExitSimulation(null) }}
                    disabled={submitting}
                    className="w-full text-slate-500 text-sm font-medium hover:text-slate-800 pt-2"
                  >
                    Volver a buscar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
