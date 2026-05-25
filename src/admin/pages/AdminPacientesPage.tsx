import type { NuevoFamiliarForm, NuevoRelacionadoForm, RelacionForm } from '../components/RelacionModal';
import { actualizarRelacion, crearRelacion, eliminarRelacion, getRelaciones } from '../../services/relacionesService';
import type { Relacion } from '../../services/relacionesService';
import RelacionModal from '../components/RelacionModal';
import { createFamiliar, getFamiliares } from '../../services/familiaresService';
import { exportDetailPdf } from '../../utils/pdf';

import { useEffect, useState } from 'react';
import { getPacientes, createPaciente, updatePaciente } from '../../services/pacientesService';
import type { Paciente } from '../../services/pacientesService';
import { useRoleAccess } from '../../auth/useRoleAccess';
import './style.css/AdminPacientesPage.css';

const FORM_VACIO: Paciente = {
  dni: '',
  nombres: '',
  apellidos: '',
  fecha_nacimiento: '',
  sexo: 'M',
  direccion: '',
  distrito: '',
  ciudad: '',
  estado_civil: 'SOLTERO',
  estado_paciente: 'REGISTRADO',
};

interface RelacionPendiente {
  localId: string;
  familiarNombre: string;
  relacion: RelacionForm;
  nuevoFamiliar?: NuevoFamiliarForm;
  idRelacionExistente?: number;
}

export default function AdminPacientesPage() {
  const { can } = useRoleAccess();
  const [mostrarRelacionModal, setMostrarRelacionModal] = useState(false);
  const [familiares, setFamiliares] = useState<{ id_familiar: number; dni?: string; nombres: string; apellidos: string; movil?: string }[]>([]);
  const [relacionesPendientes, setRelacionesPendientes] = useState<RelacionPendiente[]>([]);
  const [relacionesEliminadas, setRelacionesEliminadas] = useState<number[]>([]);
  // Estado para el modal de ver familiares relacionados
  const [modalFamiliares, setModalFamiliares] = useState<{
    open: boolean;
    familiares: (Relacion & { familiarData?: {
      dni: string;
      nombres: string;
      apellidos: string;
      movil?: string;
      direccion?: string;
    } })[];
    paciente?: Paciente;
  }>({ open: false, familiares: [], paciente: undefined });
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string>('');
  const [formulario, setFormulario] = useState<Paciente>(FORM_VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState<boolean>(false);
  const [guardando, setGuardando] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [cargandoRelacionesFormulario, setCargandoRelacionesFormulario] = useState<boolean>(false);
  const [busqueda, setBusqueda] = useState('');
  const puedeCrearPaciente = can('pacientes.create');
  const puedeEditarPaciente = can('pacientes.edit');
  const puedeEliminarPaciente = can('pacientes.delete');
  const puedeCrearRelacion = can('relaciones.create');
  const puedeEditarRelacion = can('relaciones.edit');
  const puedeEliminarRelacion = can('relaciones.delete');

  const pacientesFiltrados = pacientes.filter((paciente) => {
    const termino = busqueda.trim().toLowerCase();

    if (!termino) {
      return true;
    }

    return `${paciente.dni} ${paciente.nombres} ${paciente.apellidos}`.toLowerCase().includes(termino);
  });

  const loadFamiliares = async () => {
    try {
      const res = await getFamiliares();
      setFamiliares(
        (res.data || [])
          .filter((f: { id_familiar?: number }) => typeof f.id_familiar === 'number')
          .map((f: { id_familiar: number; dni?: string; nombres: string; apellidos: string; movil?: string }) => ({
            id_familiar: f.id_familiar,
            dni: f.dni,
            nombres: f.nombres,
            apellidos: f.apellidos,
            movil: f.movil,
          }))
      );
    } catch {
      setFamiliares([]);
    }
  };

  const loadPacientes = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await getPacientes();
      setPacientes(res.data);
    } catch {
      setFetchError('No se pudo cargar la lista de pacientes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPacientes();
    loadFamiliares();
  }, []);

  const handleRelacionar = async (relacion: RelacionForm) => {
    if (!puedeCrearRelacion) {
      throw new Error('No tienes permisos para crear relaciones.');
    }

    const familiarSeleccionado = familiares.find((familiar) => familiar.id_familiar === relacion.id_familiar);
    if (!familiarSeleccionado) {
      throw new Error('Familiar no encontrado');
    }

    const relacionDuplicada = relacionesPendientes.some(
      (relacionActual) =>
        !relacionActual.nuevoFamiliar &&
        relacionActual.relacion.id_familiar === relacion.id_familiar &&
        relacionActual.idRelacionExistente !== undefined,
    );

    if (relacionDuplicada) {
      throw new Error('El familiar ya está relacionado con este paciente.');
    }

    setRelacionesPendientes((prev) => [
      ...prev,
      {
        localId: `${Date.now()}-${relacion.id_familiar}`,
        familiarNombre: `${familiarSeleccionado.nombres} ${familiarSeleccionado.apellidos}`,
        relacion,
      },
    ]);
    setMostrarRelacionModal(false);
  };

  const handleCrearFamiliar = async (
    nuevoRelacionado: NuevoRelacionadoForm,
    relacion: Omit<RelacionForm, 'id_familiar'>,
  ) => {
    if (!puedeCrearRelacion) {
      throw new Error('No tienes permisos para crear relaciones.');
    }

    const nuevoFamiliar = nuevoRelacionado as NuevoFamiliarForm;
    setRelacionesPendientes((prev) => [
      ...prev,
      {
        localId: `${Date.now()}-${nuevoFamiliar.dni}`,
        familiarNombre: `${nuevoFamiliar.nombres} ${nuevoFamiliar.apellidos}`,
        relacion: {
          id_familiar: -1,
          parentesco: relacion.parentesco,
          es_responsable_emergencia: relacion.es_responsable_emergencia,
        },
        nuevoFamiliar,
      },
    ]);
    setMostrarRelacionModal(false);
  };

  const abrirCrear = () => {
    if (!puedeCrearPaciente) {
      return;
    }

    setFormulario(FORM_VACIO);
    setEditandoId(null);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
    setMostrarFormulario(true);
  };

  const cargarRelacionesFormulario = async (paciente: Paciente) => {
    if (typeof paciente.id_paciente !== 'number') {
      setRelacionesPendientes([]);
      return;
    }

    setCargandoRelacionesFormulario(true);
    try {
      const [relacionesRes, familiaresRes] = await Promise.all([getRelaciones(), getFamiliares()]);
      const relacionesPaciente: Relacion[] = (relacionesRes.data || []).filter(
        (relacion: Relacion) => relacion.id_paciente === paciente.id_paciente,
      );
      const familiaresMap = new Map<number, string>(
        (familiaresRes.data || []).map((familiar: { id_familiar: number; nombres: string; apellidos: string }) => [
          familiar.id_familiar,
          `${familiar.nombres} ${familiar.apellidos}`,
        ]),
      );

      setRelacionesPendientes(
        relacionesPaciente.map((relacion) => ({
          localId: `existente-${relacion.id_relacion}-${relacion.id_familiar}`,
          idRelacionExistente: relacion.id_relacion,
          familiarNombre: familiaresMap.get(relacion.id_familiar) ?? `Familiar #${relacion.id_familiar}`,
          relacion: {
            id_familiar: relacion.id_familiar,
            parentesco: relacion.parentesco,
            es_responsable_emergencia: relacion.es_responsable_emergencia ?? 'NO',
          },
        })),
      );
    } catch {
      setRelacionesPendientes([]);
      setFormError('No se pudieron cargar las relaciones actuales del paciente.');
    } finally {
      setCargandoRelacionesFormulario(false);
    }
  };

  const abrirEditar = async (paciente: Paciente) => {
    if (!puedeEditarPaciente) {
      return;
    }

    setFormulario({ ...FORM_VACIO, ...paciente });
    setEditandoId(paciente.id_paciente ?? null);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
    setMostrarFormulario(true);
    await cargarRelacionesFormulario(paciente);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setEditandoId(null);
    setRelacionesPendientes([]);
    setRelacionesEliminadas([]);
    setMostrarRelacionModal(false);
    setFormError('');
  };

  const actualizarRelacionPendiente = (localId: string, cambios: Partial<RelacionForm>) => {
    setRelacionesPendientes((prev) =>
      prev.map((relacionPendiente) =>
        relacionPendiente.localId === localId
          ? {
              ...relacionPendiente,
              relacion: {
                ...relacionPendiente.relacion,
                ...cambios,
              },
            }
          : relacionPendiente,
      ),
    );
  };

  const quitarRelacionPendiente = (localId: string) => {
    setRelacionesPendientes((prev) => {
      const relacionAQuitar = prev.find((relacion) => relacion.localId === localId);
      if (relacionAQuitar?.idRelacionExistente && !puedeEliminarRelacion) {
        return prev;
      }
      if (relacionAQuitar?.idRelacionExistente) {
        setRelacionesEliminadas((idsPrevios) => [...idsPrevios, relacionAQuitar.idRelacionExistente as number]);
      }
      return prev.filter((relacion) => relacion.localId !== localId);
    });
  };

  const guardar = async () => {
    if ((editandoId === null && !puedeCrearPaciente) || (editandoId !== null && !puedeEditarPaciente)) {
      setFormError('No tienes permisos para guardar pacientes.');
      return;
    }

    if (!formulario.dni || !formulario.nombres || !formulario.apellidos || !formulario.fecha_nacimiento || !formulario.sexo) {
      setFormError('Completa los campos obligatorios: DNI, nombres, apellidos, fecha de nacimiento y sexo.');
      return;
    }
    setGuardando(true);
    setFormError('');
    try {
      let idPacienteGuardado = editandoId;
      if (editandoId !== null) {
        await updatePaciente(editandoId, formulario);
      } else {
        const response = await createPaciente(formulario);
        idPacienteGuardado = response.data?.id_paciente ?? null;
      }

      if (idPacienteGuardado === null) {
        throw new Error('No se obtuvo el identificador del paciente guardado.');
      }

      for (const idRelacionEliminada of relacionesEliminadas) {
        if (puedeEliminarRelacion) {
          await eliminarRelacion(idRelacionEliminada);
        }
      }

      for (const relacionPendiente of relacionesPendientes) {
        let idFamiliar = relacionPendiente.relacion.id_familiar;

        if (relacionPendiente.nuevoFamiliar) {
          const familiarCreado = await createFamiliar(relacionPendiente.nuevoFamiliar);
          idFamiliar = familiarCreado.data?.id_familiar;
        }

        if (typeof idFamiliar !== 'number' || idFamiliar <= 0) {
          throw new Error('No se obtuvo el identificador del familiar relacionado.');
        }

        const dataRelacion = {
          id_paciente: idPacienteGuardado,
          id_familiar: idFamiliar,
          parentesco: relacionPendiente.relacion.parentesco,
          es_responsable_emergencia: relacionPendiente.relacion.es_responsable_emergencia,
        };

        if (relacionPendiente.idRelacionExistente && puedeEditarRelacion) {
          await actualizarRelacion(relacionPendiente.idRelacionExistente, dataRelacion);
        } else if (!relacionPendiente.idRelacionExistente && puedeCrearRelacion) {
          await crearRelacion(dataRelacion);
        }
      }

      await Promise.all([loadPacientes(), loadFamiliares()]);
      cerrarFormulario();
    } catch {
      setFormError('No se pudo guardar el paciente o sus relaciones.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!puedeEliminarPaciente) {
      return;
    }

    if (!window.confirm('¿Eliminar este paciente?')) return;
    setEliminandoId(id);
    try {
      // Aquí deberías llamar a tu servicio de borrado, por ejemplo: await deletePaciente(id);
      // Simulación de borrado:
      setPacientes((prev) => prev.filter((p) => p.id_paciente !== id));
    } catch {
      alert('No se pudo eliminar el paciente.');
    } finally {
      setEliminandoId(null);
    }
  };

  const exportarPacientePdf = () => {
    if (!modalFamiliares.paciente) {
      return;
    }

    exportDetailPdf({
      fileName: `paciente-${modalFamiliares.paciente.id_paciente ?? 'detalle'}.pdf`,
      title: 'Detalle del paciente',
      detailsTitle: 'Datos del paciente',
      details: [
        { label: 'DNI', value: modalFamiliares.paciente.dni || '-' },
        { label: 'Nombres', value: modalFamiliares.paciente.nombres || '-' },
        { label: 'Apellidos', value: modalFamiliares.paciente.apellidos || '-' },
        { label: 'Fecha de nacimiento', value: modalFamiliares.paciente.fecha_nacimiento || '-' },
        { label: 'Sexo', value: modalFamiliares.paciente.sexo || '-' },
        { label: 'Estado civil', value: modalFamiliares.paciente.estado_civil || '-' },
        { label: 'Estado', value: modalFamiliares.paciente.estado_paciente || '-' },
        { label: 'Direccion', value: modalFamiliares.paciente.direccion || '-' },
        { label: 'Distrito', value: modalFamiliares.paciente.distrito || '-' },
        { label: 'Ciudad', value: modalFamiliares.paciente.ciudad || '-' },
      ],
      relatedTitle: 'Familiares relacionados',
      relatedItems: modalFamiliares.familiares.map((relacion) => ({
        title: `${relacion.familiarData?.nombres || '-'} ${relacion.familiarData?.apellidos || ''}`.trim(),
        lines: [
          `DNI: ${relacion.familiarData?.dni || '-'}`,
          `Movil: ${relacion.familiarData?.movil || '-'}`,
          `Direccion: ${relacion.familiarData?.direccion || '-'}`,
          `Parentesco: ${relacion.parentesco || '-'}`,
          `Responsable emergencia: ${relacion.es_responsable_emergencia || '-'}`,
        ],
      })),
      emptyRelatedText: 'No hay familiares relacionados.',
    });
  };

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Listado de pacientes</h2>
        {puedeCrearPaciente && (
          <button className="admin-header__logout" onClick={abrirCrear} type="button">
            + Nuevo paciente
          </button>
        )}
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
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar paciente' : 'Nuevo paciente'}</h3>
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

              {/* Segunda fila: Apellidos, Fecha de nacimiento */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Apellidos *</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Fecha de nacimiento *</label>
              <input
                onChange={(event) => setFormulario({ ...formulario, apellidos: event.target.value })}
                className="admin-form-field"
                value={formulario.apellidos}
                style={{ gridColumn: '1/2' }}
              />
              <input
                type="date"
                onChange={(event) => setFormulario({ ...formulario, fecha_nacimiento: event.target.value })}
                className="admin-form-field"
                value={formulario.fecha_nacimiento}
                style={{ gridColumn: '2/3' }}
              />

              {/* Tercera fila: Sexo, Estado civil */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Sexo *</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Estado civil</label>
              <select
                onChange={(event) => setFormulario({ ...formulario, sexo: event.target.value as 'M' | 'F' })}
                className="admin-form-field"
                value={formulario.sexo}
                style={{ gridColumn: '1/2' }}
              >
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
              </select>
              <select
                onChange={(event) => setFormulario({ ...formulario, estado_civil: event.target.value as Paciente['estado_civil'] })}
                className="admin-form-field"
                value={formulario.estado_civil}
                style={{ gridColumn: '2/3' }}
              >
                <option value="SOLTERO">Soltero</option>
                <option value="SOLTERA">Soltera</option>
                <option value="CASADO">Casado</option>
                <option value="CASADA">Casada</option>
                <option value="DIVORCIADO">Divorciado</option>
                <option value="DIVORCIADA">Divorciada</option>
                <option value="VIUDO">Viudo</option>
                <option value="VIUDA">Viuda</option>
              </select>

              {/* Cuarta fila: Estado paciente, Dirección */}
              <label className="admin-form-label" style={{ gridColumn: '1/2' }}>Estado paciente</label>
              <label className="admin-form-label" style={{ gridColumn: '2/3' }}>Dirección</label>
              <select
                onChange={(event) => setFormulario({ ...formulario, estado_paciente: event.target.value as Paciente['estado_paciente'] })}
                className="admin-form-field"
                value={formulario.estado_paciente}
                style={{ gridColumn: '1/2' }}
              >
                <option value="REGISTRADO">Registrado</option>
                <option value="ACTIVO">Activo</option>
                <option value="HOSPITALIZADO">Hospitalizado</option>
                <option value="EN_TRATAMIENTO">En tratamiento</option>
                <option value="ALTA_MEDICA">Alta médica</option>
                <option value="REFERIDO">Referido</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
              <input
                onChange={(event) => setFormulario({ ...formulario, direccion: event.target.value })}
                className="admin-form-field"
                value={formulario.direccion}
                style={{ gridColumn: '2/3' }}
              />

              {/* Quinta fila: Distrito, Ciudad */}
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
                {puedeCrearRelacion && <button className="admin-relations-add-btn" type="button" title="Agregar relación" onClick={() => setMostrarRelacionModal(true)}>➕</button>}
              </div>
              {cargandoRelacionesFormulario && <p className="admin-note-inline">Cargando relaciones actuales...</p>}
              {relacionesPendientes.length > 0 && (
                <div className="admin-relations-box" style={{ gridColumn: '1 / -1', width: '100%', maxWidth: '100%' }}>
                  <p className="admin-relations-box-title">{editandoId !== null ? 'Relaciones del paciente' : 'Relaciones por guardar'}</p>
                  <ul className="admin-list-reset">
                    {relacionesPendientes.map((relacion) => (
                      <li key={relacion.localId} className="admin-relation-item">
                        <div className="admin-relation-item-header">
                          <span>
                            {relacion.familiarNombre}
                            {relacion.nuevoFamiliar ? ' · nuevo familiar' : ''}
                            {relacion.idRelacionExistente ? ' · relación existente' : ' · relación nueva'}
                          </span>
                          {(!relacion.idRelacionExistente || puedeEliminarRelacion) && (
                            <button className="admin-link-danger" type="button" onClick={() => quitarRelacionPendiente(relacion.localId)}>
                              Quitar
                            </button>
                          )}
                        </div>
                        <div className="admin-relation-controls">
                          <select
                            onChange={(event) => actualizarRelacionPendiente(relacion.localId, { parentesco: event.target.value })}
                            className="admin-form-field-compact"
                            disabled={relacion.idRelacionExistente ? !puedeEditarRelacion : !puedeCrearRelacion}
                            value={relacion.relacion.parentesco}
                          >
                            <option value="PADRE">PADRE</option>
                            <option value="MADRE">MADRE</option>
                            <option value="HIJO">HIJO</option>
                            <option value="HIJA">HIJA</option>
                            <option value="CONYUGE">CONYUGE</option>
                            <option value="HERMANO">HERMANO</option>
                            <option value="HERMANA">HERMANA</option>
                            <option value="ABUELO">ABUELO</option>
                            <option value="ABUELA">ABUELA</option>
                            <option value="NIETO">NIETO</option>
                            <option value="NIETA">NIETA</option>
                            <option value="TIO">TIO</option>
                            <option value="TIA">TIA</option>
                            <option value="SOBRINO">SOBRINO</option>
                            <option value="SOBRINA">SOBRINA</option>
                            <option value="PRIMO">PRIMO</option>
                            <option value="PRIMA">PRIMA</option>
                            <option value="OTRO">OTRO</option>
                          </select>
                          <select
                            onChange={(event) => actualizarRelacionPendiente(relacion.localId, { es_responsable_emergencia: event.target.value as 'SI' | 'NO' })}
                            className="admin-form-field-compact"
                            disabled={relacion.idRelacionExistente ? !puedeEditarRelacion : !puedeCrearRelacion}
                            value={relacion.relacion.es_responsable_emergencia}
                          >
                            <option value="SI">Responsable: Sí</option>
                            <option value="NO">Responsable: No</option>
                          </select>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {mostrarRelacionModal && puedeCrearRelacion && (
                <RelacionModal
                  familiares={familiares}
                  onClose={() => setMostrarRelacionModal(false)}
                  onRelacionar={handleRelacionar}
                  onCrearFamiliar={handleCrearFamiliar}
                />
              )}
              {formError && <p className="login-error">{formError}</p>}
              <div className="admin-actions-row">
                {(editandoId === null ? puedeCrearPaciente : puedeEditarPaciente) && (
                  <button
                    disabled={guardando}
                    onClick={guardar}
                    className="admin-primary-btn"
                    type="button"
                  >
                    {guardando ? 'Guardando...' : 'Guardar'}
                  </button>
                )}
                <button className="admin-header__logout" disabled={guardando} onClick={cerrarFormulario} type="button">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <article className="admin-panel">
        {isLoading && <p>Cargando pacientes...</p>}
        {!isLoading && fetchError && <p className="login-error">{fetchError}</p>}
        {!isLoading && !fetchError && pacientes.length === 0 && <p>No hay pacientes registrados.</p>}
        {!isLoading && !fetchError && pacientes.length > 0 && pacientesFiltrados.length === 0 && (
          <p>No hay pacientes que coincidan con la búsqueda.</p>
        )}
        {!isLoading && !fetchError && pacientesFiltrados.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>Nombres</th>
                <th>Apellidos</th>
                <th>Fecha Nac.</th>
                <th>Sexo</th>
                {/* <th>Dirección</th>
                <th>Distrito</th>
                <th>Ciudad</th> */}
                <th>Estado Civil</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pacientesFiltrados.map((paciente: Paciente) => (
                <tr key={paciente.id_paciente}>
                  <td>{paciente.dni}</td>
                  <td>{paciente.nombres}</td>
                  <td>{paciente.apellidos}</td>
                  <td>{paciente.fecha_nacimiento}</td>
                  <td>{paciente.sexo}</td>
                  {/* <td>{paciente.direccion}</td>
                  <td>{paciente.distrito}</td>
                  <td>{paciente.ciudad}</td> */}
                  <td>{paciente.estado_civil}</td>
                  <td>{paciente.estado_paciente}</td>
                  <td className="admin-table-actions">
                    {/* Icono de ojo para ver familiares relacionados */}
                    <button
                      title="Ver familiares relacionados"
                      className="admin-icon-btn admin-icon-btn--view"
                      onClick={async () => {
                        try {
                          const res = await getRelaciones();
                          const relaciones: Relacion[] = (res.data || []).filter((rel: Relacion) => rel.id_paciente === paciente.id_paciente);
                          // Obtener todos los familiares para mapear los datos completos
                          const famRes = await getFamiliares();
                          const familiaresList = famRes.data || [];
                          const relacionesConDatos = relaciones.map(rel => {
                            const fam = familiaresList.find((f: { id_familiar: number; dni: string; nombres: string; apellidos: string; movil?: string; direccion?: string }) => f.id_familiar === rel.id_familiar);
                            return {
                              ...rel,
                              familiarData: fam ? {
                                dni: fam.dni,
                                nombres: fam.nombres,
                                apellidos: fam.apellidos,
                                movil: fam.movil,
                                direccion: fam.direccion,
                              } : undefined,
                            };
                          });
                          setModalFamiliares({ open: true, familiares: relacionesConDatos, paciente });
                        } catch {
                          setModalFamiliares({ open: true, familiares: [], paciente });
                        }
                      }}
                      type="button"
                    >
                      <span role="img" aria-label="ver">👁️</span>
                    </button>
                                {/* Modal para mostrar familiares relacionados */}
                                {modalFamiliares.open && (
                                  <div className="admin-detail-overlay">
                                    <div className="admin-detail-modal">
                                      <button className="admin-detail-close" onClick={() => setModalFamiliares({ open: false, familiares: [], paciente: undefined })}>✖</button>
                                      <h3 className="admin-detail-title">Detalle del paciente</h3>
                                      {modalFamiliares.paciente && (
                                        <div className="admin-detail-card">
                                          <div><b>DNI:</b> {modalFamiliares.paciente.dni || '-'}</div>
                                          <div><b>Sexo:</b> {modalFamiliares.paciente.sexo || '-'}</div>
                                          <div><b>Nombres:</b> {modalFamiliares.paciente.nombres || '-'}</div>
                                          <div><b>Apellidos:</b> {modalFamiliares.paciente.apellidos || '-'}</div>
                                          <div><b>Fecha nac.:</b> {modalFamiliares.paciente.fecha_nacimiento || '-'}</div>
                                          <div><b>Estado civil:</b> {modalFamiliares.paciente.estado_civil || '-'}</div>
                                          <div><b>Estado:</b> {modalFamiliares.paciente.estado_paciente || '-'}</div>
                                          <div><b>Distrito:</b> {modalFamiliares.paciente.distrito || '-'}</div>
                                          <div className="admin-detail-card-full"><b>Dirección:</b> {modalFamiliares.paciente.direccion || '-'}</div>
                                          <div className="admin-detail-card-full"><b>Ciudad:</b> {modalFamiliares.paciente.ciudad || '-'}</div>
                                        </div>
                                      )}
                                      <div className="admin-detail-actions">
                                        <button className="admin-export-btn" onClick={exportarPacientePdf} type="button">
                                          Exportar PDF
                                        </button>
                                      </div>
                                      <h4 className="admin-detail-subtitle">Familiares relacionados</h4>
                                      <div>
                                        {modalFamiliares.familiares.length === 0 ? (
                                          <p className="admin-detail-empty">No hay familiares relacionados.</p>
                                        ) : (
                                          <ul className="admin-list-reset">
                                            {modalFamiliares.familiares.map((rel, idx) => (
                                              <li key={rel.id_relacion || idx} className="admin-detail-list-item">
                                                <b>DNI:</b> {rel.familiarData?.dni || '-'}<br />
                                                <b>Nombres:</b> {rel.familiarData?.nombres || '-'}<br />
                                                <b>Apellidos:</b> {rel.familiarData?.apellidos || '-'}<br />
                                                <b>Móvil:</b> {rel.familiarData?.movil || '-'}<br />
                                                <b>Dirección:</b> {rel.familiarData?.direccion || '-'}<br />
                                                <b>Parentesco:</b> {rel.parentesco} <br />
                                                <b>Responsable emergencia:</b> {rel.es_responsable_emergencia}
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                    {/* Icono de engranaje para editar */}
                    {puedeEditarPaciente && (
                      <button
                        title="Editar paciente"
                        className="admin-icon-btn admin-icon-btn--edit"
                        onClick={() => abrirEditar(paciente)}
                        type="button"
                      >
                        <span role="img" aria-label="editar">⚙️</span>
                      </button>
                    )}
                    {/* Icono de tacho para eliminar */}
                    {puedeEliminarPaciente && typeof paciente.id_paciente === 'number' && (
                      <button
                        title="Eliminar paciente"
                        className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === paciente.id_paciente ? ' admin-icon-btn--disabled' : ''}`}
                        onClick={() => eliminar(paciente.id_paciente as number)}
                        disabled={eliminandoId === paciente.id_paciente}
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
      </article>
    </section>
  );
}
