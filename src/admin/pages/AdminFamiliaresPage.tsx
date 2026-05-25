import RelacionModal, { type NuevoPacienteForm, type NuevoRelacionadoForm, type RelacionForm } from '../components/RelacionModal';
import { createPaciente, getPacientes, type Paciente } from '../../services/pacientesService';
import { crearRelacion, eliminarRelacion, getRelaciones, type Relacion } from '../../services/relacionesService';
// ...existing code...
import { useEffect, useState } from 'react';
import { getFamiliares, createFamiliar, updateFamiliar } from '../../services/familiaresService';
import { exportDetailPdf } from '../../utils/pdf';
import './style.css/AdminFamiliaresPage.css';

export interface Familiar {
  id_familiar: number;
  dni: string;
  nombres: string;
  apellidos: string;
  movil?: string;
  sexo: 'M' | 'F';
  direccion?: string;
  distrito?: string;
  ciudad?: string;
}

const FORM_VACIO: Omit<Familiar, 'id_familiar'> = {
  dni: '',
  nombres: '',
  apellidos: '',
  movil: '',
  sexo: 'M',
  direccion: '',
  distrito: '',
  ciudad: '',
};

interface RelacionPacientePendiente {
  localId: string;
  pacienteNombre: string;
  idPaciente?: number;
  nuevoPaciente?: NuevoPacienteForm;
  idRelacionExistente?: number;
  parentesco: string;
  es_responsable_emergencia: 'SI' | 'NO';
}


export default function AdminFamiliaresPage() {
  // Estado para el modal de ver pacientes relacionados
  const [modalPacientes, setModalPacientes] = useState<{
    open: boolean;
    pacientes: (Paciente & { parentesco?: string; es_responsable_emergencia?: 'SI' | 'NO' })[];
    familiar?: Familiar;
  }>({ open: false, pacientes: [], familiar: undefined });
  const [mostrarRelacionModal, setMostrarRelacionModal] = useState(false);
  const [pacientesDisponibles, setPacientesDisponibles] = useState<{ id_familiar: number; dni?: string; nombres: string; apellidos: string }[]>([]);
  const [relacionesPendientes, setRelacionesPendientes] = useState<RelacionPacientePendiente[]>([]);
  const [relacionesEliminadas, setRelacionesEliminadas] = useState<number[]>([]);
  const [cargandoRelacionesFormulario, setCargandoRelacionesFormulario] = useState(false);

    // Cargar pacientes para el select del modal
  const [familiares, setFamiliares] = useState<Familiar[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string>('');
  const [formulario, setFormulario] = useState<Omit<Familiar, 'id_familiar'>>(FORM_VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState<boolean>(false);
  const [guardando, setGuardando] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const familiaresFiltrados = familiares.filter((familiar) => {
    const termino = busqueda.trim().toLowerCase();

    if (!termino) {
      return true;
    }

    return `${familiar.dni} ${familiar.nombres} ${familiar.apellidos}`.toLowerCase().includes(termino);
  });

  const loadPacientesDisponibles = async () => {
    try {
      const res = await getPacientes();
      setPacientesDisponibles(
        ((res.data || []) as Paciente[])
          .filter((paciente) => typeof paciente.id_paciente === 'number')
          .map((paciente) => ({
            id_familiar: paciente.id_paciente as number,
            dni: paciente.dni,
            nombres: paciente.nombres,
            apellidos: paciente.apellidos,
          }))
      );
    } catch {
      setPacientesDisponibles([]);
    }
  };

  const loadFamiliares = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await getFamiliares();
      setFamiliares(res.data);
    } catch {
      setFetchError('No se pudo cargar la lista de familiares.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFamiliares();
    loadPacientesDisponibles();
  }, []);

  const handleRelacionar = async (relacion: RelacionForm) => {
    const pacienteSeleccionado = pacientesDisponibles.find((paciente) => paciente.id_familiar === relacion.id_familiar);
    if (!pacienteSeleccionado) {
      throw new Error('Paciente no encontrado');
    }

    const relacionDuplicada = relacionesPendientes.some(
      (relacionActual) => relacionActual.idPaciente === relacion.id_familiar,
    );

    if (relacionDuplicada) {
      throw new Error('El paciente ya está relacionado con este familiar.');
    }

    setRelacionesPendientes((prev) => [
      ...prev,
      {
        localId: `${Date.now()}-${relacion.id_familiar}`,
        pacienteNombre: `${pacienteSeleccionado.nombres} ${pacienteSeleccionado.apellidos}`,
        idPaciente: relacion.id_familiar,
        parentesco: 'OTRO',
        es_responsable_emergencia: 'NO',
      },
    ]);
    setMostrarRelacionModal(false);
  };

  const handleCrearPaciente = async (
    nuevoRelacionado: NuevoRelacionadoForm,
    _relacion: Omit<RelacionForm, 'id_familiar'>,
  ) => {
    const nuevoPaciente = nuevoRelacionado as NuevoPacienteForm;
    setRelacionesPendientes((prev) => [
      ...prev,
      {
        localId: `${Date.now()}-${nuevoPaciente.dni}`,
        pacienteNombre: `${nuevoPaciente.nombres} ${nuevoPaciente.apellidos}`,
        nuevoPaciente,
        parentesco: 'OTRO',
        es_responsable_emergencia: 'NO',
      },
    ]);
    setMostrarRelacionModal(false);
  };

  const cargarRelacionesFormulario = async (familiar: Familiar) => {
    setCargandoRelacionesFormulario(true);
    try {
      const [relacionesRes, pacientesRes] = await Promise.all([getRelaciones(), getPacientes()]);
      const relacionesFamiliar: Relacion[] = (relacionesRes.data || []).filter(
        (relacion: Relacion) => relacion.id_familiar === familiar.id_familiar,
      );
      const pacientesMap = new Map<number, Paciente>(
        ((pacientesRes.data || []) as Paciente[])
          .filter((paciente) => typeof paciente.id_paciente === 'number')
          .map((paciente) => [paciente.id_paciente as number, paciente]),
      );

      setRelacionesPendientes(
        relacionesFamiliar.map((relacion) => {
          const paciente = pacientesMap.get(relacion.id_paciente);
          return {
            localId: `existente-${relacion.id_relacion}-${relacion.id_paciente}`,
            pacienteNombre: paciente ? `${paciente.nombres} ${paciente.apellidos}` : `Paciente #${relacion.id_paciente}`,
            idPaciente: relacion.id_paciente,
            idRelacionExistente: relacion.id_relacion,
            parentesco: relacion.parentesco,
            es_responsable_emergencia: relacion.es_responsable_emergencia ?? 'NO',
          };
        }),
      );
    } catch {
      setRelacionesPendientes([]);
      setFormError('No se pudieron cargar las relaciones actuales del familiar.');
    } finally {
      setCargandoRelacionesFormulario(false);
    }
  };

  const abrirCrear = () => {
    setFormulario(FORM_VACIO);
    setEditandoId(null);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
    setMostrarFormulario(true);
  };

  const abrirEditar = async (familiar: Familiar) => {
    setFormulario({ ...FORM_VACIO, ...familiar });
    setEditandoId(familiar.id_familiar);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
    setMostrarFormulario(true);
    await cargarRelacionesFormulario(familiar);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setEditandoId(null);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
  };

  const quitarRelacionPendiente = (localId: string) => {
    setRelacionesPendientes((prev) => {
      const relacionAQuitar = prev.find((relacion) => relacion.localId === localId);
      if (relacionAQuitar?.idRelacionExistente) {
        setRelacionesEliminadas((idsPrevios) => [...idsPrevios, relacionAQuitar.idRelacionExistente as number]);
      }
      return prev.filter((relacion) => relacion.localId !== localId);
    });
  };

  const guardar = async () => {
    if (!formulario.dni || !formulario.nombres || !formulario.apellidos || !formulario.sexo) {
      setFormError('Completa los campos obligatorios: DNI, nombres, apellidos y sexo.');
      return;
    }
    setGuardando(true);
    setFormError('');
    try {
      let idFamiliarGuardado = editandoId;
      if (editandoId !== null) {
        await updateFamiliar(editandoId, formulario);
      } else {
        const response = await createFamiliar(formulario);
        idFamiliarGuardado = response.data?.id_familiar ?? null;
      }

      if (idFamiliarGuardado === null) {
        throw new Error('No se obtuvo el identificador del familiar guardado.');
      }

      for (const idRelacionEliminada of relacionesEliminadas) {
        await eliminarRelacion(idRelacionEliminada);
      }

      for (const relacionPendiente of relacionesPendientes) {
        if (relacionPendiente.idRelacionExistente) {
          continue;
        }

        let idPaciente = relacionPendiente.idPaciente;
        if (relacionPendiente.nuevoPaciente) {
          const pacienteCreado = await createPaciente(relacionPendiente.nuevoPaciente);
          idPaciente = pacienteCreado.data?.id_paciente;
        }

        if (typeof idPaciente !== 'number' || idPaciente <= 0) {
          throw new Error('No se obtuvo el identificador del paciente relacionado.');
        }

        await crearRelacion({
          id_paciente: idPaciente,
          id_familiar: idFamiliarGuardado,
          parentesco: relacionPendiente.parentesco,
          es_responsable_emergencia: relacionPendiente.es_responsable_emergencia,
        });
      }

      await Promise.all([loadFamiliares(), loadPacientesDisponibles()]);
      cerrarFormulario();
    } catch {
      setFormError('No se pudo guardar el familiar o sus relaciones.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!window.confirm('¿Eliminar este familiar?')) return;
    setEliminandoId(id);
    try {
      // Aquí deberías llamar a tu servicio de borrado, por ejemplo: await deleteFamiliar(id);
      // Simulación de borrado:
      setFamiliares((prev) => prev.filter((f) => f.id_familiar !== id));
    } catch {
      alert('No se pudo eliminar el familiar.');
    } finally {
      setEliminandoId(null);
    }
  };

  const exportarFamiliarPdf = () => {
    if (!modalPacientes.familiar) {
      return;
    }

    exportDetailPdf({
      fileName: `familiar-${modalPacientes.familiar.id_familiar}.pdf`,
      title: 'Detalle del familiar',
      detailsTitle: 'Datos del familiar',
      details: [
        { label: 'DNI', value: modalPacientes.familiar.dni || '-' },
        { label: 'Nombres', value: modalPacientes.familiar.nombres || '-' },
        { label: 'Apellidos', value: modalPacientes.familiar.apellidos || '-' },
        { label: 'Movil', value: modalPacientes.familiar.movil || '-' },
        { label: 'Sexo', value: modalPacientes.familiar.sexo || '-' },
        { label: 'Direccion', value: modalPacientes.familiar.direccion || '-' },
        { label: 'Distrito', value: modalPacientes.familiar.distrito || '-' },
        { label: 'Ciudad', value: modalPacientes.familiar.ciudad || '-' },
      ],
      relatedTitle: 'Pacientes relacionados',
      relatedItems: modalPacientes.pacientes.map((paciente) => ({
        title: `${paciente.nombres || '-'} ${paciente.apellidos || ''}`.trim(),
        lines: [
          `DNI: ${paciente.dni || '-'}`,
          `Direccion: ${paciente.direccion || '-'}`,
          `Parentesco: ${paciente.parentesco || '-'}`,
          `Responsable emergencia: ${paciente.es_responsable_emergencia || '-'}`,
        ],
      })),
      emptyRelatedText: 'No hay pacientes relacionados.',
    });
  };

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Listado de familiares</h2>
        <button className="admin-header__logout" onClick={abrirCrear} type="button">
          + Nuevo familiar
        </button>
      </div>
      <div className="admin-crud-search">
        <input
          type="text"
          className="admin-form-field admin-crud-search-input"
          placeholder="Buscar por DNI, nombre o apellido"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>
      {mostrarFormulario && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar familiar' : 'Nuevo familiar'}</h3>
            <div className="admin-form-grid">

              {/* Primera fila: DNI, Nombres */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>DNI *</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Nombres *</label>
              <input
                onChange={(event) => setFormulario({ ...formulario, dni: event.target.value })}
                className="admin-form-field"
                value={formulario.dni}
                style={{ gridColumn: '1/2' }}
              />
              <input
                onChange={(event) => setFormulario({ ...formulario, nombres: event.target.value })}
                className="admin-form-field"
                value={formulario.nombres}
                style={{ gridColumn: '2/3' }}
              />

              {/* Segunda fila: Apellidos, Móvil */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Apellidos *</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Móvil</label>
              <input
                onChange={(event) => setFormulario({ ...formulario, apellidos: event.target.value })}
                className="admin-form-field"
                value={formulario.apellidos}
                style={{ gridColumn: '1/2' }}
              />
              <input
                onChange={(event) => setFormulario({ ...formulario, movil: event.target.value })}
                className="admin-form-field"
                value={formulario.movil}
                style={{ gridColumn: '2/3' }}
              />

              {/* Tercera fila: Sexo, Dirección */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Sexo *</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Dirección</label>
              <select
                onChange={(event) => setFormulario({ ...formulario, sexo: event.target.value as 'M' | 'F' })}
                className="admin-form-field"
                value={formulario.sexo}
                style={{ gridColumn: '1/2' }}
              >
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
              </select>
              <input
                onChange={(event) => setFormulario({ ...formulario, direccion: event.target.value })}
                className="admin-form-field"
                value={formulario.direccion}
                style={{ gridColumn: '2/3' }}
              />

              {/* Cuarta fila: Distrito, Ciudad */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Distrito</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Ciudad</label>
              <input
                onChange={(event) => setFormulario({ ...formulario, distrito: event.target.value })}
                className="admin-form-field"
                value={formulario.distrito}
                style={{ gridColumn: '1/2' }}
              />
              <input
                onChange={(event) => setFormulario({ ...formulario, ciudad: event.target.value })}
                className="admin-form-field"
                value={formulario.ciudad}
                style={{ gridColumn: '2/3' }}
              />
              <div className="admin-relations-toolbar">
                <span className="admin-relations-toolbar-title">Relaciones</span>
                <button className="admin-relations-add-btn" type="button" title="Agregar relación" onClick={() => setMostrarRelacionModal(true)}>➕</button>
              </div>
              {cargandoRelacionesFormulario && <p className="admin-note-inline">Cargando relaciones actuales...</p>}
              {relacionesPendientes.length > 0 && (
                <div className="admin-relations-box" style={{ gridColumn: '1 / -1', width: '100%', maxWidth: '100%' }}>
                  <p className="admin-relations-box-title">{editandoId !== null ? 'Pacientes relacionados' : 'Relaciones por guardar'}</p>
                  <ul className="admin-list-reset">
                    {relacionesPendientes.map((relacion) => (
                      <li key={relacion.localId} className="admin-relation-item-compact">
                        <span>
                          {relacion.pacienteNombre}
                          {relacion.idRelacionExistente ? ' · relación existente' : ' · relación nueva'}
                          {relacion.nuevoPaciente ? ' · nuevo paciente' : ''}
                        </span>
                        <button className="admin-link-danger" type="button" onClick={() => quitarRelacionPendiente(relacion.localId)}>
                          Quitar
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {mostrarRelacionModal && (
                <RelacionModal
                  familiares={pacientesDisponibles}
                  onClose={() => setMostrarRelacionModal(false)}
                  onRelacionar={handleRelacionar}
                  onCrearFamiliar={handleCrearPaciente}
                  titulo="Relacionar con paciente"
                  labelExistente="Paciente existente"
                  etiquetaSeleccionado="Paciente seleccionado"
                  textoCrearNuevo="+ Crear nuevo paciente"
                  tituloCrearNuevo="Crear nuevo paciente"
                  placeholderBusqueda="Busca por id, nombre, apellidos o dni"
                  mostrarCamposRelacion={false}
                  modoCreacion="paciente"
                />
              )}
              {formError && <p className="login-error">{formError}</p>}
              <div className="admin-actions-row">
                <button
                  disabled={guardando}
                  onClick={guardar}
                  className="admin-primary-btn"
                  type="button"
                >
                  {guardando ? 'Guardando...' : 'Guardar'}
                </button>
                <button className="admin-header__logout" disabled={guardando} onClick={cerrarFormulario} type="button">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <article className="admin-panel">
        {isLoading && <p>Cargando familiares...</p>}
        {!isLoading && fetchError && <p className="login-error">{fetchError}</p>}
        {!isLoading && !fetchError && familiares.length === 0 && <p>No hay familiares registrados.</p>}
        {!isLoading && !fetchError && familiares.length > 0 && familiaresFiltrados.length === 0 && (
          <p>No hay familiares que coincidan con la búsqueda.</p>
        )}
        {!isLoading && !fetchError && familiaresFiltrados.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>Nombres</th>
                <th>Apellidos</th>
                <th>Móvil</th>
                <th>Sexo</th>
                {/* <th>Dirección</th>
                <th>Distrito</th>
                <th>Ciudad</th> */}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {familiaresFiltrados.map((familiar: Familiar) => (
                <tr key={familiar.id_familiar}>
                  <td>{familiar.dni}</td>
                  <td>{familiar.nombres}</td>
                  <td>{familiar.apellidos}</td>
                  <td>{familiar.movil}</td>
                  <td>{familiar.sexo}</td>
                  {/* <td>{familiar.direccion}</td>
                  <td>{familiar.distrito}</td>
                  <td>{familiar.ciudad}</td> */}
                  <td className="admin-table-actions">
                    {/* Icono de ojo para ver pacientes relacionados (si aplica) */}
                    <button
                      title="Ver pacientes relacionados"
                      className="admin-icon-btn admin-icon-btn--view"
                      onClick={async () => {
                        try {
                          const res = await getRelaciones();
                          const relaciones: Relacion[] = (res.data || []).filter((rel: Relacion) => rel.id_familiar === familiar.id_familiar);
                          const pacRes = await getPacientes();
                          const pacientesList: Paciente[] = pacRes.data || [];
                          const pacientesRelacionados = relaciones
                            .map((rel) => {
                              const pac = pacientesList.find((p) => p.id_paciente === rel.id_paciente);
                              if (pac && rel.parentesco) {
                                return {
                                  ...pac,
                                  parentesco: rel.parentesco as string,
                                  es_responsable_emergencia: rel.es_responsable_emergencia ?? 'NO',
                                };
                              }
                              return null;
                            })
                            .filter((p): p is Paciente & { parentesco: string; es_responsable_emergencia: 'SI' | 'NO' } => p !== null);
                          setModalPacientes({ open: true, pacientes: pacientesRelacionados, familiar });
                        } catch {
                          setModalPacientes({ open: true, pacientes: [], familiar });
                        }
                      }}
                      type="button"
                    >
                      <span role="img" aria-label="ver">👁️</span>
                    </button>
                          {/* Modal para mostrar pacientes relacionados */}
                          {modalPacientes.open && (
                            <div className="admin-detail-overlay">
                              <div className="admin-detail-modal">
                                <button className="admin-detail-close" onClick={() => setModalPacientes({ open: false, pacientes: [], familiar: undefined })}>✖</button>
                                <h3 className="admin-detail-title">Detalle del familiar</h3>
                                {modalPacientes.familiar && (
                                  <div className="admin-detail-card">
                                    <div><b>DNI:</b> {modalPacientes.familiar.dni || '-'}</div>
                                    <div><b>Sexo:</b> {modalPacientes.familiar.sexo || '-'}</div>
                                    <div><b>Nombres:</b> {modalPacientes.familiar.nombres || '-'}</div>
                                    <div><b>Apellidos:</b> {modalPacientes.familiar.apellidos || '-'}</div>
                                    <div><b>Móvil:</b> {modalPacientes.familiar.movil || '-'}</div>
                                    <div><b>Distrito:</b> {modalPacientes.familiar.distrito || '-'}</div>
                                    <div className="admin-detail-card-full"><b>Dirección:</b> {modalPacientes.familiar.direccion || '-'}</div>
                                    <div className="admin-detail-card-full"><b>Ciudad:</b> {modalPacientes.familiar.ciudad || '-'}</div>
                                  </div>
                                )}
                                <div className="admin-detail-actions">
                                  <button className="admin-export-btn" onClick={exportarFamiliarPdf} type="button">
                                    Exportar PDF
                                  </button>
                                </div>
                                <h4 className="admin-detail-subtitle">Pacientes relacionados</h4>
                                <div>
                                  {modalPacientes.pacientes.length === 0 ? (
                                    <p className="admin-detail-empty">No hay pacientes relacionados.</p>
                                  ) : (
                                    <ul className="admin-list-reset">
                                      {modalPacientes.pacientes.length > 0
                                        ? modalPacientes.pacientes
                                            .map((pac, idx) =>
                                              pac ? (
                                                <li key={pac.id_paciente || idx} className="admin-detail-list-item">
                                                  <b>DNI:</b> {pac.dni || '-'}<br />
                                                  <b>Nombres:</b> {pac.nombres || '-'}<br />
                                                  <b>Apellidos:</b> {pac.apellidos || '-'}<br />
                                                  <b>Dirección:</b> {pac.direccion || '-'}<br />
                                                  <b>Parentesco:</b> {pac.parentesco || '-'}<br />
                                                  <b>Responsable emergencia:</b> {pac.es_responsable_emergencia || '-'}<br />
                                                </li>
                                              ) : null
                                            )
                                            .filter(Boolean)
                                        : null}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                    {/* Icono de engranaje para editar */}
                    <button
                      title="Editar familiar"
                      className="admin-icon-btn admin-icon-btn--edit"
                      onClick={() => abrirEditar(familiar)}
                      type="button"
                    >
                      <span role="img" aria-label="editar">⚙️</span>
                    </button>
                    {/* Icono de tacho para eliminar */}
                    <button
                      title="Eliminar familiar"
                      className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === familiar.id_familiar ? ' admin-icon-btn--disabled' : ''}`}
                      onClick={() => eliminar(familiar.id_familiar)}
                      disabled={eliminandoId === familiar.id_familiar}
                      type="button"
                    >
                      <span role="img" aria-label="eliminar">🗑️</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
    </section>
  );
}
