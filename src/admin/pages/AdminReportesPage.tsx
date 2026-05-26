import { useState } from 'react'
import * as XLSX from 'xlsx'
import { getAdministraciones } from '../../services/administracionesMedicacionService'
import { getEventos } from '../../services/eventosService'
import { getFamiliares } from '../../services/familiaresService'
import { getHistoriasClinicas } from '../../services/historiasClinicasService'
import { listHorarios } from '../../services/horariosService'
import { getMedicaciones } from '../../services/medicacionesService'
import { getPacientes } from '../../services/pacientesService'
import { getRecetas } from '../../services/recetasService'
import { listTurnos } from '../../services/turnosService'
import { listUsuarios } from '../../services/usuariosService'

type ExportFetcher = () => Promise<unknown>

type ExportDefinition = {
  key: string
  label: string
  description: string
  fileName: string
  fetchData: ExportFetcher
}

type ExportRow = Record<string, unknown>

const REPORT_EXPORTS: ExportDefinition[] = [
  {
    key: 'usuarios',
    label: 'Exportar usuarios',
    description: 'Descarga la tabla del módulo de usuarios del personal.',
    fileName: 'usuarios',
    fetchData: () => listUsuarios({ forceRefresh: true }),
  },
  {
    key: 'turnos',
    label: 'Exportar turnos',
    description: 'Descarga la tabla completa de turnos.',
    fileName: 'turnos',
    fetchData: () => listTurnos({ forceRefresh: true }),
  },
  {
    key: 'horarios',
    label: 'Exportar horarios',
    description: 'Descarga la tabla registrada de horarios del personal.',
    fileName: 'horarios',
    fetchData: () => listHorarios(undefined, { forceRefresh: true }),
  },
  {
    key: 'pacientes',
    label: 'Exportar pacientes',
    description: 'Descarga la tabla general de pacientes.',
    fileName: 'pacientes',
    fetchData: getPacientes,
  },
  {
    key: 'familiares',
    label: 'Exportar familiares',
    description: 'Descarga la tabla general de familiares.',
    fileName: 'familiares',
    fetchData: getFamiliares,
  },
  {
    key: 'historias-clinicas',
    label: 'Exportar historias clinicas',
    description: 'Descarga la tabla de historias clínicas.',
    fileName: 'historias_clinicas',
    fetchData: getHistoriasClinicas,
  },
  {
    key: 'eventos',
    label: 'Exportar eventos',
    description: 'Descarga la tabla de eventos e incidentes.',
    fileName: 'eventos',
    fetchData: getEventos,
  },
  {
    key: 'recetas',
    label: 'Exportar recetas',
    description: 'Descarga la tabla de recetas.',
    fileName: 'recetas',
    fetchData: getRecetas,
  },
  {
    key: 'medicaciones',
    label: 'Exportar medicaciones',
    description: 'Descarga la tabla de medicaciones de pacientes.',
    fileName: 'medicaciones',
    fetchData: getMedicaciones,
  },
  {
    key: 'administraciones',
    label: 'Exportar administraciones',
    description: 'Descarga la tabla de administraciones de medicación.',
    fileName: 'administraciones',
    fetchData: getAdministraciones,
  },
]

function toExportRows(value: unknown): ExportRow[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is ExportRow => typeof item === 'object' && item !== null)
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>

    if ('data' in record) {
      return toExportRows(record.data)
    }

    if ('results' in record) {
      return toExportRows(record.results)
    }

    return [record]
  }

  return []
}

function normalizeCellValue(value: unknown): string | number | boolean {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeCellValue(item)).join(', ')
  }

  if (value && typeof value === 'object') {
    return JSON.stringify(value)
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }

  return ''
}

function sanitizeRows(rows: ExportRow[]) {
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, normalizeCellValue(value)])),
  )
}

function buildFileName(baseName: string) {
  const date = new Date().toISOString().slice(0, 10)
  return `${baseName}_${date}.xlsx`
}

export function AdminReportesPage() {
  const [exportingKey, setExportingKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const exportTable = async (definition: ExportDefinition) => {
    setExportingKey(definition.key)
    setFeedback('')
    setError('')

    try {
      const response = await definition.fetchData()
      const rows = sanitizeRows(toExportRows(response))

      if (rows.length === 0) {
        setError(`No hay datos disponibles para exportar en ${definition.label.toLowerCase()}.`)
        return
      }

      const worksheet = XLSX.utils.json_to_sheet(rows)
      const workbook = XLSX.utils.book_new()

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Datos')
      XLSX.writeFile(workbook, buildFileName(definition.fileName))

      setFeedback(`${definition.label} completado correctamente.`)
    } catch {
      setError(`No se pudo completar ${definition.label.toLowerCase()}.`)
    } finally {
      setExportingKey(null)
    }
  }

  return (
    <section className="admin-page">
      <article className="admin-panel" style={{ maxWidth: 980 }}>
        <h2>Reportes</h2>
        <p>
          Desde aquí puedes exportar en formato .xlsx las principales tablas del sistema sin entrar a cada módulo.
        </p>

        {feedback && <p className="admin-success">{feedback}</p>}
        {error && <p className="login-error">{error}</p>}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 16,
            marginTop: 24,
          }}
        >
          {REPORT_EXPORTS.map((definition) => {
            const isExporting = exportingKey === definition.key

            return (
              <article
                key={definition.key}
                className="admin-panel"
                style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <h3 style={{ margin: 0 }}>{definition.label.replace('Exportar ', '')}</h3>
                <p style={{ margin: 0, color: '#52606d' }}>{definition.description}</p>
                <button
                  className="admin-header__logout"
                  disabled={Boolean(exportingKey)}
                  onClick={() => void exportTable(definition)}
                  type="button"
                >
                  {isExporting ? 'Exportando...' : definition.label}
                </button>
              </article>
            )
          })}
        </div>
      </article>
    </section>
  )
}