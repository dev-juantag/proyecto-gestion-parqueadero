'use client'

import { useState, useEffect } from 'react'
import { Settings, Save, MapPin, X } from 'lucide-react'

export default function ConfiguracionPage() {
  const [tarifas, setTarifas] = useState<any[]>([])
  const [capacidadCarros, setCapacidadCarros] = useState(50)
  const [capacidadMotos, setCapacidadMotos] = useState(50)
  const [reciboNIT, setReciboNIT] = useState('')
  const [reciboNombre, setReciboNombre] = useState('')
  const [reciboDireccion, setReciboDireccion] = useState('')
  const [reciboTelefono, setReciboTelefono] = useState('')
  const [reciboMensaje, setReciboMensaje] = useState('')
  const [totalCasilleros, setTotalCasilleros] = useState(20)
  const [loading, setLoading] = useState(true)
  const [savingConfig, setSavingConfig] = useState(false)
  const [savingTarifas, setSavingTarifas] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [resTarifas, resConfig] = await Promise.all([
        fetch('/api/tarifas'),
        fetch('/api/configuracion')
      ])

      let rawTarifas = await resTarifas.json()
      let dataTarifas = Array.isArray(rawTarifas) ? rawTarifas : []
      
      // Garantizar que CARRO y MOTO estén presentes para configuración manual
      const tiposRequeridos = ['CARRO', 'MOTO']
      const tiposExistentes = dataTarifas.map((t: any) => t.tipo)
      
      tiposRequeridos.forEach(tipo => {
        if (!tiposExistentes.includes(tipo)) {
          dataTarifas.push({
            tipo: tipo,
            valorHora: 0,
            valorDia: 0,
            valorMes: 0
          })
        }
      })

      setTarifas(dataTarifas)

      const dataConfig = await resConfig.json()

      if (dataConfig && dataConfig.capacidad_carros) {
        setCapacidadCarros(Number(dataConfig.capacidad_carros))
      }
      if (dataConfig && dataConfig.capacidad_motos) {
        setCapacidadMotos(Number(dataConfig.capacidad_motos))
      }
      if (dataConfig?.RECIBO_NIT) setReciboNIT(dataConfig.RECIBO_NIT)
      if (dataConfig?.RECIBO_NOMBRE) setReciboNombre(dataConfig.RECIBO_NOMBRE)
      if (dataConfig?.RECIBO_DIRECCION) setReciboDireccion(dataConfig.RECIBO_DIRECCION)
      if (dataConfig?.RECIBO_TELEFONO) setReciboTelefono(dataConfig.RECIBO_TELEFONO)
      if (dataConfig?.RECIBO_MENSAJE) setReciboMensaje(dataConfig.RECIBO_MENSAJE)
      if (dataConfig?.TOTAL_CASILLEROS) setTotalCasilleros(Number(dataConfig.TOTAL_CASILLEROS))
    } catch (error) {
      console.error('Error fetching config data:', error)
      // Fallback: mostrar al menos los campos vacíos si falla la carga
      setTarifas([
        { tipo: 'CARRO', valorHora: 0, valorDia: 0, valorMes: 0 },
        { tipo: 'MOTO', valorHora: 0, valorDia: 0, valorMes: 0 }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSaveConfig = async () => {
    try {
      setSavingConfig(true)
      const res = await fetch('/api/configuracion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          capacidad_carros: capacidadCarros,
          capacidad_motos: capacidadMotos,
          RECIBO_NIT: reciboNIT,
          RECIBO_NOMBRE: reciboNombre,
          RECIBO_DIRECCION: reciboDireccion,
          RECIBO_TELEFONO: reciboTelefono,
          RECIBO_MENSAJE: reciboMensaje,
          TOTAL_CASILLEROS: totalCasilleros
        })
      })
      if (!res.ok) throw new Error('Error al guardar configuración')
      alert('Configuración guardada exitosamente')
    } catch (error) {
      console.error(error)
      alert('Error interno')
    } finally {
      setSavingConfig(false)
    }
  }

  const handleTarifaChange = (idx: number, field: string, value: number) => {
    const newTarifas = [...tarifas]
    newTarifas[idx] = { ...newTarifas[idx], [field]: value }
    setTarifas(newTarifas)
  }

  const handleSaveTarifas = async () => {
    try {
      setSavingTarifas(true)
      for (const t of tarifas) {
        const res = await fetch('/api/tarifas', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipo: t.tipo,
            valorHora: Number(t.valorHora),
            valorDia: Number(t.valorDia),
            valorMes: Number(t.valorMes)
          })
        })
        if (!res.ok) throw new Error(`Error al guardar tarifa de ${t.tipo}`)
      }
      alert('Tarifas actualizadas correctamente')
    } catch (error) {
      console.error(error)
      alert('Hubo un error al guardar las tarifas')
    } finally {
      setSavingTarifas(false)
    }
  }

  // La configuración avanzada ha sido removida por solicitud del usuario

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-1">Configuración del Parqueadero</h1>
        <p className="text-sm text-slate-500">Administra capacidades, tarifas base y reglas del sistema.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Capacidad */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Capacidad Total</h2>
          </div>
          <div className="pt-2 space-y-4">
            <div>
              <label className="text-sm font-semibold text-slate-500">Capacidad Carros</label>
              <input 
                type="number" 
                value={capacidadCarros}
                onChange={e => setCapacidadCarros(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-500">Capacidad Motos</label>
              <input 
                type="number" 
                value={capacidadMotos}
                onChange={e => setCapacidadMotos(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-500">Total Casilleros (Cascos)</label>
              <input 
                type="number" 
                min="1"
                max="99"
                value={totalCasilleros}
                onChange={e => setTotalCasilleros(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
              <p className="text-xs text-slate-400 mt-1">Número de casilleros disponibles para guardar cascos de moto (1-99)</p>
            </div>
            <div className="flex items-center gap-4 mt-4 pt-2 border-t border-slate-100">
              <button 
                onClick={handleSaveConfig} 
                disabled={savingConfig || loading}
                className="flex items-center gap-2 bg-slate-800 text-white font-medium px-4 py-3 rounded-xl hover:bg-slate-700 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {savingConfig ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>

        {/* Tarifas */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Settings className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Cargos por Vehículo</h2>
          </div>
          
          <div className="space-y-4 pt-2">
            {loading ? (
              <p className="text-sm text-slate-500 py-4 text-center">Cargando tarifas...</p>
            ) : (
              <>
                {tarifas.map((t, idx) => (
                  <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-4 items-center">
                    <div className="font-bold tracking-widest text-slate-700 w-24">{(t.tipo || '').toUpperCase()}</div>
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <div>
                        <span className="block text-xs uppercase text-slate-500 font-semibold mb-1">Hora</span>
                        <input 
                          type="number" 
                          value={t.valorHora || 0} 
                          onChange={e => handleTarifaChange(idx, 'valorHora', Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" 
                        />
                      </div>
                      <div>
                        <span className="block text-xs uppercase text-slate-500 font-semibold mb-1">Día</span>
                        <input 
                          type="number" 
                          value={t.valorDia || 0} 
                          onChange={e => handleTarifaChange(idx, 'valorDia', Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" 
                        />
                      </div>
                      <div>
                        <span className="block text-xs uppercase text-slate-500 font-semibold mb-1">Mes</span>
                        <input 
                          type="number" 
                          value={t.valorMes || 0} 
                          onChange={e => handleTarifaChange(idx, 'valorMes', Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" 
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-4 mt-4 pt-2 border-t border-slate-100">
                  <button 
                    onClick={handleSaveTarifas} 
                    disabled={savingTarifas || loading}
                    className="flex items-center gap-2 bg-emerald-600 text-white font-medium px-4 py-3 rounded-xl hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {savingTarifas ? 'Guardando...' : 'Guardar Tarifas'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Recibo de Parqueadero */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Datos del Recibo Tiquete POS</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            <div>
              <label className="text-sm font-semibold text-slate-500">Nombre del Parqueadero</label>
              <input 
                type="text" 
                value={reciboNombre}
                onChange={e => setReciboNombre(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-500">NIT / Documento</label>
              <input 
                type="text" 
                value={reciboNIT}
                onChange={e => setReciboNIT(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-500">Dirección</label>
              <input 
                type="text" 
                value={reciboDireccion}
                onChange={e => setReciboDireccion(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-500">Teléfono</label>
              <input 
                type="text" 
                value={reciboTelefono}
                onChange={e => setReciboTelefono(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
            <div className="md:col-span-2 lg:col-span-2">
              <label className="text-sm font-semibold text-slate-500">Mensaje de Despedida</label>
              <input 
                type="text" 
                value={reciboMensaje}
                onChange={e => setReciboMensaje(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 mt-1"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-end gap-4 mt-4 pt-4 border-t border-slate-100">
            <button 
              onClick={handleSaveConfig} 
              disabled={savingConfig || loading}
              className="flex items-center gap-2 bg-slate-800 text-white font-medium px-4 py-3 rounded-xl hover:bg-slate-700 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingConfig ? 'Guardando...' : 'Guardar Datos del Tiquete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
