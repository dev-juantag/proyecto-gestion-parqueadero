'use client'

import { useEffect, useState } from 'react'
import { FileText, Download, BarChart2, PieChart as PieChartIcon, DollarSign, CarFront } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function ReportesPage() {
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState('mes')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const [reportData, setReportData] = useState<any>(null)

  const fetchReports = async () => {
    try {
      setLoading(true)
      const query = new URLSearchParams({ periodo })
      if (periodo === 'rango') {
        if (startDate) query.append('startDate', startDate)
        if (endDate) query.append('endDate', endDate)
      }
      const res = await fetch(`/api/reportes?${query.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setReportData(data)
      } else {
        console.error(data.error || 'Error cargando reportes')
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (periodo === 'rango' && (!startDate || !endDate)) return
    fetchReports()
  }, [periodo, startDate, endDate])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount)
  }

  const handleExportCSV = async () => {
    try {
      setIsExporting(true)
      const query = new URLSearchParams({ periodo, export: 'true' })
      if (periodo === 'rango') {
        if (startDate) query.append('startDate', startDate)
        if (endDate) query.append('endDate', endDate)
      }
      
      const res = await fetch(`/api/reportes?${query.toString()}`)
      const data = await res.json()
      
      const sessions = data?.historial
      if (!sessions || sessions.length === 0) {
        alert("No hay datos para exportar en este período.")
        return
      }

      // Columnas en celdas separadas (;) y BOM (\uFEFF) para compatibilidad total con Excel y acentos
      const headers = ['Placa', 'Tipo', 'Hora Entrada', 'Hora Salida', 'Estado', 'Costo Total']
      const rows = sessions.map((s: any) => [
        s.vehicle?.placa || '',
        s.vehicle?.tipo || '',
        new Date(s.horaEntrada).toLocaleString('es-CO'),
        s.horaSalida ? new Date(s.horaSalida).toLocaleString('es-CO') : 'En curso',
        s.estado,
        s.costoTotal || 0
      ])

      const csvContent = '\uFEFF' + [
        headers.join(';'),
        ...rows.map((row: any) => row.join(';'))
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.setAttribute('download', `reporte_${periodo}_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error al exportar:', error)
      alert('Error al generar el exportable.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Reportes y Analíticas</h1>
          <p className="text-sm text-slate-500">Visualiza el rendimiento financiero y operativo del parqueadero.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none shadow-sm cursor-pointer"
          >
            <option value="hoy">Hoy</option>
            <option value="semana">Última Semana</option>
            <option value="mes">Último Mes</option>
            <option value="todo">Histórico Completo</option>
            <option value="rango">Fechas Personalizadas...</option>
          </select>

          {periodo === 'rango' && (
            <div className="flex items-center gap-2">
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-white border text-slate-700 border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              <span className="text-slate-400 font-medium">-</span>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white border text-slate-700 border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          )}

          <button
            onClick={handleExportCSV}
            disabled={isExporting || (periodo === 'rango' && (!startDate || !endDate))}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-all font-sans disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isExporting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">{isExporting ? 'Procesando...' : 'Exportar CSV'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col justify-center items-center py-20 gap-3">
          <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Cargando reportes...</p>
        </div>
      ) : reportData ? (
        <>
          {/* Métricas Resumen */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                  <DollarSign className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-600">Ingresos Totales</h3>
              </div>
              <p className="text-3xl font-black text-slate-900">{formatCurrency(reportData.resumen?.totalIngresos || 0)}</p>
            </div>
            
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-600">Tickets Finalizados</h3>
              </div>
              <p className="text-3xl font-black text-slate-900">{reportData.resumen?.totalTickets || 0}</p>
            </div>

            {/* Reemplaza Ticket Promedio → Vehículos en parqueadero ahora */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 bg-violet-50 text-violet-600 rounded-xl">
                  <CarFront className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-600">En Parqueadero Ahora</h3>
              </div>
              <p className="text-3xl font-black text-slate-900">{reportData.resumen?.vehiculosActivos ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1 font-medium">vehículos activos en este momento</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Gráfica de Barras - Ingresos */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <BarChart2 className="w-5 h-5 text-slate-400" />
                <h2 className="text-lg font-bold text-slate-900">Evolución de Ingresos</h2>
              </div>
              <div className="h-[300px] w-full">
                {reportData.chartIngresos?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.chartIngresos} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: '#64748b' }}
                        tickFormatter={(val) => `$${val/1000}k`}
                        dx={-10}
                      />
                      <Tooltip 
                        formatter={(val) => formatCurrency(Number(val))}
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={50} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-sm">No hay datos suficientes para graficar.</div>
                )}
              </div>
            </div>

            {/* Gráfica de Pastel - Distribución */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <PieChartIcon className="w-5 h-5 text-slate-400" />
                <h2 className="text-lg font-bold text-slate-900">Distribución Vehicular</h2>
              </div>
              <div className="h-[300px] w-full">
                {reportData.chartDistribucion?.some((d: any) => d.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.chartDistribucion}
                        cx="50%"
                        cy="45%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {reportData.chartDistribucion.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '14px', fontWeight: 500, color: '#475569' }}/>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-sm">No hay registros de vehículos.</div>
                )}
              </div>
            </div>
          </div>
          
          {/* Tabla Historial */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Historial Reciente del Período</h2>
              <span className="text-xs font-medium text-slate-500">Últimos 10 · Exporta CSV para ver todo</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Placa</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Entrada</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Salida</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {(reportData.historial || []).map((s: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3 whitespace-nowrap text-sm font-bold text-slate-900">
                        {s.vehicle?.placa}
                        <span className="text-xs text-slate-500 font-normal ml-1 border rounded px-1.5">{s.vehicle?.tipo}</span>
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-600">{new Date(s.horaEntrada).toLocaleString('es-CO')}</td>
                      <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-600">{s.horaSalida ? new Date(s.horaSalida).toLocaleString('es-CO') : '—'}</td>
                      <td className="px-6 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          s.estado === 'ACTIVO' 
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' 
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {s.estado === 'ACTIVO' ? 'En curso' : 'Finalizado'}
                        </span>
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-sm font-bold text-slate-700">{s.costoTotal ? formatCurrency(s.costoTotal) : '—'}</td>
                    </tr>
                  ))}
                  {(!reportData.historial || reportData.historial.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">No hay registros en este período.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
