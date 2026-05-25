

import { useEffect, useState } from 'react';
import { getPacientes, type Paciente } from '../../services/pacientesService';
import {
  getHistoriasClinicas,
  crearHistoriaClinica,
  actualizarHistoriaClinica,
  eliminarHistoriaClinica,
  type HistoriaClinica,
} from '../../services/historiasClinicasService';
import { useRoleAccess } from '../../auth/useRoleAccess';
import { exportDetailPdf } from '../../utils/pdf';
import '../pages/style.css/AdminHistoriasClinicasPage.css';

const formatearFechaHora = (valor?: string) => {
  if (!valor) {
    return 'No registrada';
  }

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) {
    return valor;
  }

  return fecha.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const FORM_VACIO: HistoriaClinica = {
  id_paciente: 0,
  diagnostico_inicial: '',
  alergias: '',
  tratamiento_actual: '',
  nutricion_asignada: '',
};

export default function AdminHistoriasClinicasPage() {
  const { can, canViewHistoriaField } = useRoleAccess();
  const [historias, setHistorias] = useState<HistoriaClinica[]>([]);
  const [busquedaTabla, setBusquedaTabla] = useState('');
  const [opcionesBusqueda, setOpcionesBusqueda] = useState<Paciente[]>([]);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState<Paciente|null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [formulario, setFormulario] = useState<HistoriaClinica>(FORM_VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState('');
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  const [mostrarOpciones, setMostrarOpciones] = useState(false);
  // Estado para modal de ver
  const [mostrarVer, setMostrarVer] = useState<{open: boolean, historia?: HistoriaClinica}>({open: false});
  const puedeCrear = can('historias.create');
  const puedeEditar = can('historias.edit');
  const puedeEliminar = can('historias.delete');
  const muestraDiagnostico = canViewHistoriaField('diagnostico_inicial');
  const muestraTratamiento = canViewHistoriaField('tratamiento_actual');
  const muestraNutricion = canViewHistoriaField('nutricion_asignada');
  const muestraAlergias = canViewHistoriaField('alergias');
  const muestraFechaCreacion = canViewHistoriaField('fecha_creacion');
  const muestraFechaActualizacion = canViewHistoriaField('fecha_actualizacion');

  // Cargar todas las historias clínicas de todos los pacientes
  // (Función no usada, eliminada para evitar warnings)

  // Abre el formulario para editar una historia clínica existente
  const abrirEditar = (historia: HistoriaClinica) => {
    if (!puedeEditar) {
      return;
    }

    setFormulario(historia);
    setEditandoId(historia.id_historia ?? null);
    setFormError('');
    const p = pacientes.find(p => p.id_paciente === historia.id_paciente);
    setBusquedaPaciente(p ? `${p.dni} - ${p.nombres} ${p.apellidos}` : '');
    setMostrarFormulario(true);
  };

  const obtenerPacienteHistoria = (historia: HistoriaClinica) => (
    pacientes.find((paciente) => paciente.id_paciente === historia.id_paciente) ?? null
  );

  const exportarHistoriasPacientePdf = () => {
    if (!pacienteSeleccionado || historias.length === 0) {
      return;
    }

    if (!window.confirm('Se descargará el reporte PDF del paciente. ¿Desea continuar?')) {
      return;
    }

    exportDetailPdf({
      fileName: `historial-paciente-${pacienteSeleccionado.id_paciente ?? 'detalle'}.pdf`,
      title: 'Reporte consolidado de historia clínica',
      detailsTitle: 'Identificación del paciente',
      details: [
        { label: 'Paciente', value: `${pacienteSeleccionado.nombres} ${pacienteSeleccionado.apellidos}`.trim() || 'No registrado' },
        { label: 'DNI', value: pacienteSeleccionado.dni || 'No registrado' },
        { label: 'Fecha de nacimiento', value: pacienteSeleccionado.fecha_nacimiento || 'No registrado' },
        { label: 'Sexo', value: pacienteSeleccionado.sexo || 'No registrado' },
        { label: 'Estado civil', value: pacienteSeleccionado.estado_civil || 'No registrado' },
        { label: 'Estado del paciente', value: pacienteSeleccionado.estado_paciente || 'No registrado' },
        { label: 'Dirección', value: pacienteSeleccionado.direccion || 'No registrado' },
        { label: 'Distrito', value: pacienteSeleccionado.distrito || 'No registrado' },
        { label: 'Ciudad', value: pacienteSeleccionado.ciudad || 'No registrado' },
        { label: 'Total de resúmenes clínicos', value: String(historias.length) },
        { label: 'Fecha de emisión del reporte', value: formatearFechaHora(new Date().toISOString()) },
      ],
      relatedTitle: 'Resumen clínico',
      relatedItems: historias.map((historia) => ({
        title: '',
        lines: [],
        sections: [
          {
            title: 'Area de evaluacion clinica',
            lines: [
              ...(muestraFechaCreacion ? [`Fecha de creación: ${formatearFechaHora(historia.fecha_creacion)}`] : []),
              ...(muestraFechaActualizacion ? [`Fecha de actualización: ${formatearFechaHora(historia.fecha_actualizacion)}`] : []),
              ...(muestraDiagnostico ? [`Diagnóstico inicial: ${historia.diagnostico_inicial || 'No registrado'}`] : []),
              ...(muestraAlergias ? [`Alergias: ${historia.alergias || 'No registrado'}`] : []),
            ],
          },
          {
            title: 'Area de tratamiento y cuidados',
            lines: [
              ...(muestraTratamiento ? [`Tratamiento actual: ${historia.tratamiento_actual || 'No registrado'}`] : []),
              ...(muestraNutricion ? [`Nutrición asignada: ${historia.nutricion_asignada || 'No registrado'}`] : []),
            ],
          },
        ],
      })),
      emptyRelatedText: 'No hay datos clínicos disponibles.',
    });
  };

  // Solo carga historias si hay paciente seleccionado
  const cargarHistorias = async (pacienteId?: number) => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await getHistoriasClinicas();
      if (pacienteId) {
        setHistorias(res.data.filter((h: HistoriaClinica) => h.id_paciente === pacienteId));
      } else {
        setHistorias([]);
      }
    } catch {
      setFetchError('No se pudo cargar la lista de historias clínicas.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getPacientes().then(res => setPacientes(res.data)).catch(() => setPacientes([]));
  }, []);

  // Cargar historias solo si hay paciente seleccionado
  useEffect(() => {
    if (pacienteSeleccionado) {
      cargarHistorias(pacienteSeleccionado.id_paciente);
    } else {
      setHistorias([]);
    }
  }, [pacienteSeleccionado]);

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setEditandoId(null);
    setFormError('');
    setBusquedaPaciente('');
  };

  const guardar = async () => {
    if ((editandoId === null && !puedeCrear) || (editandoId !== null && !puedeEditar)) {
      setFormError('No tienes permisos para guardar historias clínicas.');
      return;
    }

    // Validar que el paciente seleccionado existe
    const pacienteValido = pacientes.some(p => p.id_paciente === formulario.id_paciente);
    if (!pacienteValido || (muestraDiagnostico && !formulario.diagnostico_inicial)) {
      setFormError(`Completa los campos obligatorios: Paciente${muestraDiagnostico ? ' y Diagnóstico inicial' : ''}.`);
      return;
    }
    setGuardando(true);
    setFormError('');
    try {
      const payload = { ...formulario };
      // No enviar campos de auditoría si existieran
      delete (payload as Record<string, unknown>)['creado_por'];
      delete (payload as Record<string, unknown>)['actualizado_por'];
      if (editandoId !== null) {
        await actualizarHistoriaClinica(editandoId, payload);
      } else {
        await crearHistoriaClinica(payload);
        // Seleccionar automáticamente el paciente recién creado en el buscador
        const paciente = pacientes.find(p => p.id_paciente === payload.id_paciente);
        if (paciente) {
          setPacienteSeleccionado(paciente);
          setBusquedaTabla(`${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`);
          await cargarHistorias(paciente.id_paciente);
        }
      }
      cerrarFormulario();
    } catch {
      setFormError('No se pudo guardar la historia clínica.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!puedeEliminar) {
      return;
    }

    if (!window.confirm('¿Eliminar esta historia clínica?')) return;
    setEliminandoId(id);
    try {
      await eliminarHistoriaClinica(id);
      await cargarHistorias();
    } catch {
      alert('No se pudo eliminar la historia clínica.');
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <section className="admin-page">
      <div className="admin-historias-header">
        <h2 className="admin-historias-title">Historias clínicas</h2>
        <div className="admin-historias-busqueda">
          <input
            type="text"
            className="admin-form-field admin-historias-busqueda-input"
            placeholder="Buscar paciente por DNI o nombre"
            value={busquedaTabla}
            onChange={e => {
              setBusquedaTabla(e.target.value);
              if (e.target.value.length > 0) {
                const texto = e.target.value.toLowerCase();
                setOpcionesBusqueda(
                  pacientes.filter(p =>
                    (`${p.dni} ${p.nombres} ${p.apellidos}`.toLowerCase().includes(texto))
                  )
                );
              } else {
                setOpcionesBusqueda([]);
              }
            }}
            onFocus={() => {
              if (busquedaTabla.length > 0) {
                const texto = busquedaTabla.toLowerCase();
                setOpcionesBusqueda(
                  pacientes.filter(p =>
                    (`${p.dni} ${p.nombres} ${p.apellidos}`.toLowerCase().includes(texto))
                  )
                );
              }
            }}
            autoComplete="off"
          />
          {opcionesBusqueda.length > 0 && (
            <ul className="admin-historias-busqueda-opciones">
              {opcionesBusqueda.map((p: Paciente) => (
                <li
                  key={p.id_paciente}
                  className="admin-historias-busqueda-opcion"
                  onMouseDown={() => {
                    setPacienteSeleccionado(p);
                    setBusquedaTabla(`${p.dni} - ${p.nombres} ${p.apellidos}`);
                    setOpcionesBusqueda([]);
                  }}
                >
                  {p.dni} - {p.nombres} {p.apellidos}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="admin-historias-toolbar">
        <div className="admin-historias-btn-nuevo">
          {puedeCrear && (
            <button
              type="button"
              className="admin-header__logout admin-historias-create-btn"
              onClick={() => {
                setFormulario(FORM_VACIO);
                setEditandoId(null);
                setFormError('');
                setBusquedaPaciente('');
                setMostrarFormulario(true);
              }}
            >
              Nueva historia
            </button>
          )}
        </div>
        <div className="admin-historias-report-actions">
          <button
            type="button"
            className="admin-export-btn admin-historias-export-btn"
            onClick={exportarHistoriasPacientePdf}
            disabled={!pacienteSeleccionado || historias.length === 0}
            title={!pacienteSeleccionado ? 'Selecciona un paciente para exportar su historial' : undefined}
          >
            Descargar reporte PDF
          </button>
        </div>
      </div>
      {isLoading ? (
        <p>Seleccione un pacientes para ver los registros de dicho paciente.</p>
      ) : fetchError ? (
        <p style={{ color: 'red' }}>{fetchError}</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Paciente (DNI - Nombre)</th>
              {muestraDiagnostico && <th>Diagnóstico inicial</th>}
              {muestraNutricion && <th>Nutrición asignada</th>}
              {muestraFechaCreacion && <th>Fecha creación</th>}
              {muestraFechaActualizacion && <th>Fecha actualización</th>}
              {/* <th>Alergias</th> */}
              {/* <th>Tratamiento actual</th> */}
              {/* <th>Nutrición asignada</th> */}
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {historias.map((historia) => (
              <tr key={historia.id_historia}>
                <td>{historia.id_historia}</td>
                <td>{
                  (() => {
                    const paciente = obtenerPacienteHistoria(historia);
                    return paciente
                      ? `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
                      : historia.id_paciente;
                  })()
                }</td>
                {muestraDiagnostico && <td>{historia.diagnostico_inicial}</td>}
                {muestraNutricion && <td>{historia.nutricion_asignada || 'No registrado'}</td>}
                {muestraFechaCreacion && <td>{formatearFechaHora(historia.fecha_creacion)}</td>}
                {muestraFechaActualizacion && <td>{formatearFechaHora(historia.fecha_actualizacion)}</td>}
                {/* <td>{historia.alergias}</td> */}
                {/* <td>{historia.tratamiento_actual}</td> */}
                {/* <td>{historia.nutricion_asignada}</td> */}
                <td className="admin-table-actions">
                  <button
                    title="Ver detalles"
                    className="admin-icon-btn admin-icon-btn--view"
                    type="button"
                    onClick={() => setMostrarVer({open: true, historia})}
                  >
                    <span role="img" aria-label="ver">👁️</span>
                  </button>
                  {puedeEditar && (
                    <button
                      title="Editar historia clínica"
                      className="admin-icon-btn admin-icon-btn--edit"
                      onClick={() => abrirEditar(historia)}
                      type="button"
                    >
                      <span role="img" aria-label="editar">⚙️</span>
                    </button>
                  )}
                  {puedeEliminar && (
                    <button
                      title="Eliminar historia clínica"
                      className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === historia.id_historia ? ' admin-icon-btn--disabled' : ''}`}
                      onClick={() => eliminar(historia.id_historia!)}
                      disabled={eliminandoId === historia.id_historia}
                      type="button"
                    >
                      <span role="img" aria-label="eliminar">🗑️</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {mostrarVer.open && mostrarVer.historia && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 500 }}>
            <button className="relacion-modal-close" onClick={() => setMostrarVer({open: false})} type="button">✖</button>
            <h3 className="relacion-modal-title">Detalle de historia clínica</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {canViewHistoriaField('id_historia') && <div><b>ID:</b> {mostrarVer.historia.id_historia}</div>}
              {canViewHistoriaField('id_paciente') && <div><b>Paciente:</b> {
                (() => {
                  const paciente = obtenerPacienteHistoria(mostrarVer.historia);
                  return paciente
                    ? `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
                    : mostrarVer.historia?.id_paciente;
                })()
              }</div>}
              {muestraFechaCreacion && <div><b>Fecha de creación:</b> {formatearFechaHora(mostrarVer.historia.fecha_creacion)}</div>}
              {muestraFechaActualizacion && <div><b>Fecha de actualización:</b> {formatearFechaHora(mostrarVer.historia.fecha_actualizacion)}</div>}
              {muestraDiagnostico && <div><b>Diagnóstico inicial:</b> {mostrarVer.historia.diagnostico_inicial}</div>}
              {muestraAlergias && <div><b>Alergias:</b> {mostrarVer.historia.alergias || <span style={{color:'#888'}}>No registrado</span>}</div>}
              {muestraTratamiento && <div><b>Tratamiento actual:</b> {mostrarVer.historia.tratamiento_actual || <span style={{color:'#888'}}>No registrado</span>}</div>}
              {muestraNutricion && <div><b>Nutrición asignada:</b> {mostrarVer.historia.nutricion_asignada || <span style={{color:'#888'}}>No registrado</span>}</div>}
            </div>
          </div>
        </div>
      )}

      {mostrarFormulario && (puedeCrear || puedeEditar) && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar historia clínica' : 'Nueva historia clínica'}</h3>
            <div className="admin-form-grid">
              {/* Paciente ocupa toda la fila */}
              <label className="admin-form-label admin-form-label--full">Paciente *</label>
              <div style={{ position: 'relative', gridColumn: 'span 2' }}>
                <input
                  type="text"
                  className="admin-form-field admin-form-field--full"
                  placeholder="Buscar por DNI, nombre o apellido"
                  value={busquedaPaciente}
                  onChange={e => {
                    setBusquedaPaciente(e.target.value);
                    setMostrarOpciones(true);
                    setFormulario({ ...formulario, id_paciente: 0 });
                  }}
                  onFocus={() => setMostrarOpciones(true)}
                  autoComplete="off"
                  required
                />
                {mostrarOpciones && (busquedaPaciente.length > 0 || formulario.id_paciente === 0) && (
                  <ul style={{
                    position: 'absolute',
                    zIndex: 10,
                    background: '#fff',
                    border: '1px solid #ccc',
                    width: '100%',
                    maxHeight: 180,
                    overflowY: 'auto',
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                  }}>
                    {pacientes
                      .filter(p => {
                        const texto = `${p.dni} ${p.nombres} ${p.apellidos}`.toLowerCase();
                        return texto.includes(busquedaPaciente.toLowerCase());
                      })
                      .map(p => (
                        <li
                          key={p.id_paciente}
                          style={{ padding: '6px 12px', cursor: 'pointer' }}
                          onMouseDown={() => {
                            setFormulario({ ...formulario, id_paciente: p.id_paciente! });
                            setBusquedaPaciente(`${p.dni} - ${p.nombres} ${p.apellidos}`);
                            setMostrarOpciones(false);
                          }}
                        >
                          {p.dni} - {p.nombres} {p.apellidos}
                        </li>
                      ))}
                    {pacientes.filter(p => {
                      const texto = `${p.dni} ${p.nombres} ${p.apellidos}`.toLowerCase();
                      return texto.includes(busquedaPaciente.toLowerCase());
                    }).length === 0 && (
                      <li style={{ padding: '6px 12px', color: '#888' }}>Sin coincidencias</li>
                    )}
                  </ul>
                )}
              </div>

              {/* Diagnóstico inicial ocupa una fila completa */}
              {muestraDiagnostico && (
                <>
                  <label className="admin-form-label admin-form-label--full">Diagnóstico inicial *</label>
                  <input
                    value={formulario.diagnostico_inicial}
                    onChange={e => setFormulario({ ...formulario, diagnostico_inicial: e.target.value })}
                    className="admin-form-field admin-form-field--full"
                    required
                  />
                </>
              )}

              {/* Alergias y Tratamiento actual en la misma fila */}
              {muestraAlergias && <label className="admin-form-label">Alergias</label>}
              {muestraTratamiento && <label className="admin-form-label">Tratamiento actual</label>}
              {muestraAlergias && (
                <input
                  value={formulario.alergias}
                  onChange={e => setFormulario({ ...formulario, alergias: e.target.value })}
                  className="admin-form-field"
                />
              )}
              {muestraTratamiento && (
                <input
                  value={formulario.tratamiento_actual}
                  onChange={e => setFormulario({ ...formulario, tratamiento_actual: e.target.value })}
                  className="admin-form-field"
                />
              )}

              {/* Nutrición asignada ocupa toda la fila */}
              {muestraNutricion && (
                <>
                  <label className="admin-form-label admin-form-label--full">Nutrición asignada</label>
                  <input
                    value={formulario.nutricion_asignada}
                    onChange={e => setFormulario({ ...formulario, nutricion_asignada: e.target.value })}
                    className="admin-form-field admin-form-field--full"
                  />
                </>
              )}

              {formError && <div style={{ color: 'red', gridColumn: '1/3' }}>{formError}</div>}
              <button
                onClick={guardar}
                type="button"
                className="admin-form-submit"
                disabled={guardando}
              >
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}