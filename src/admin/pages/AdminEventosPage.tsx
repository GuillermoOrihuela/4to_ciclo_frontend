import { useEffect, useState } from 'react';
import PlusIcon from '../../assets/icons/plus.svg';
import {
  getEventos,
  crearEvento,
  actualizarEvento,
  eliminarEvento,
  type Evento,
} from '../../services/eventosService';
import '../components/RelacionModal.css';

const FORM_VACIO: Evento = {
  id_paciente: 0,
  tipo_evento: 'Caída',
  descripcion: '',
  acciones_tomadas: '',
  gravedad: 'Media',
  fecha_evento: '',
  hora_evento: '',
};

import { getPacientes, type Paciente } from '../../services/pacientesService';
export default function AdminEventosPage() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [formulario, setFormulario] = useState<Evento>(FORM_VACIO);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState('');
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  const [mostrarOpciones, setMostrarOpciones] = useState(false);
  // Estado para modal de ver
  const [mostrarVer, setMostrarVer] = useState<{open: boolean, evento?: Evento}>({open: false});

  const cargarEventos = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await getEventos();
      setEventos(res.data);
    } catch {
      setFetchError('No se pudo cargar la lista de eventos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    cargarEventos();
    getPacientes().then(res => setPacientes(res.data)).catch(() => setPacientes([]));
  }, []);

  const abrirCrear = () => {
    setFormulario(FORM_VACIO);
    setEditandoId(null);
    setFormError('');
    setBusquedaPaciente('');
    setMostrarFormulario(true);
  };

  const abrirEditar = (evento: Evento) => {
    setFormulario(evento);
    setEditandoId(evento.id_evento ?? null);
    setFormError('');
    const p = pacientes.find(p => p.id_paciente === evento.id_paciente);
    setBusquedaPaciente(p ? `${p.dni} - ${p.nombres} ${p.apellidos}` : '');
    setMostrarFormulario(true);
  };


  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setEditandoId(null);
    setFormError('');
  };

  const guardar = async () => {
    const pacienteValido = pacientes.some(p => p.id_paciente === formulario.id_paciente);
    if (!pacienteValido || !formulario.tipo_evento || !formulario.descripcion || !formulario.acciones_tomadas || !formulario.gravedad || !formulario.fecha_evento || !formulario.hora_evento) {
      setFormError('Completa todos los campos obligatorios.');
      return;
    }
    setGuardando(true);
    setFormError('');
    try {
      const payload = { ...formulario };
      delete (payload as any).creado_por;
      delete (payload as any).actualizado_por;
      if (editandoId !== null) {
        await actualizarEvento(editandoId, payload);
      } else {
        await crearEvento(payload);
      }
      await cargarEventos();
      cerrarFormulario();
    } catch {
      setFormError('No se pudo guardar el evento.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!window.confirm('¿Eliminar este evento?')) return;
    setEliminandoId(id);
    try {
      await eliminarEvento(id);
      await cargarEventos();
    } catch {
      alert('No se pudo eliminar el evento.');
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Eventos e incidentes</h2>
        <button className="admin-header__logout" onClick={abrirCrear} type="button" title="Nuevo evento">
          <img src={PlusIcon} alt="Crear" style={{ width: 20, marginRight: 6, verticalAlign: 'middle' }} />
          Nuevo evento
        </button>
      </div>
      {isLoading ? (
        <p>Cargando...</p>
      ) : fetchError ? (
        <p style={{ color: 'red' }}>{fetchError}</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Paciente (DNI - Nombre)</th>
              {/* <th>Tipo evento</th> */}
              {/* <th>Descripción</th> */}
              {/* <th>Acciones tomadas</th> */}
              <th>Gravedad</th>
              <th>Fecha</th>
              <th>Hora</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((evento) => (
              <tr key={evento.id_evento}>
                <td>{evento.id_evento}</td>
                <td>{
                  (() => {
                    const paciente = pacientes.find(p => p.id_paciente === evento.id_paciente);
                    return paciente
                      ? `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
                      : evento.id_paciente;
                  })()
                }</td>
                {/* <td>{evento.tipo_evento}</td> */}
                {/* <td>{evento.descripcion}</td> */}
                {/* <td>{evento.acciones_tomadas}</td> */}
                <td>{evento.gravedad}</td>
                <td>{evento.fecha_evento}</td>
                <td>{evento.hora_evento ? evento.hora_evento.slice(0,5) : ''}</td>
                <td className="admin-table-actions">
                  <button
                    title="Ver detalles"
                    className="admin-icon-btn admin-icon-btn--view"
                    type="button"
                    onClick={() => setMostrarVer({open: true, evento})}
                  >
                    <span role="img" aria-label="ver">👁️</span>
                  </button>
                  <button
                    title="Editar evento"
                    className="admin-icon-btn admin-icon-btn--edit"
                    onClick={() => abrirEditar(evento)}
                    type="button"
                  >
                    <span role="img" aria-label="editar">⚙️</span>
                  </button>
                  <button
                    title="Eliminar evento"
                    className={`admin-icon-btn admin-icon-btn--delete${eliminandoId === evento.id_evento ? ' admin-icon-btn--disabled' : ''}`}
                    onClick={() => eliminar(evento.id_evento!)}
                    disabled={eliminandoId === evento.id_evento}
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

      {mostrarVer.open && mostrarVer.evento && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 500 }}>
            <button className="relacion-modal-close" onClick={() => setMostrarVer({open: false})} type="button">✖</button>
            <h3 className="relacion-modal-title">Detalle de evento/incidente</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              <div><b>ID:</b> {mostrarVer.evento.id_evento}</div>
              <div><b>Paciente:</b> {
                (() => {
                  const paciente = pacientes.find(p => p.id_paciente === mostrarVer.evento?.id_paciente);
                  return paciente
                    ? `${paciente.dni} - ${paciente.nombres} ${paciente.apellidos}`
                    : mostrarVer.evento?.id_paciente;
                })()
              }</div>
              <div><b>Tipo de evento:</b> {mostrarVer.evento.tipo_evento}</div>
              <div><b>Descripción:</b> {mostrarVer.evento.descripcion}</div>
              <div><b>Acciones tomadas:</b> {mostrarVer.evento.acciones_tomadas}</div>
              <div><b>Gravedad:</b> {mostrarVer.evento.gravedad}</div>
              <div><b>Fecha:</b> {mostrarVer.evento.fecha_evento}</div>
              <div><b>Hora:</b> {mostrarVer.evento.hora_evento ? mostrarVer.evento.hora_evento.slice(0,5) : ''}</div>
            </div>
          </div>
        </div>
      )}

      {mostrarFormulario && (
        <div className="relacion-modal-overlay">
          <div className="relacion-modal-dialog" style={{ maxWidth: 600 }}>
            <button className="relacion-modal-close" onClick={cerrarFormulario} type="button">✖</button>
            <h3 className="relacion-modal-title">{editandoId !== null ? 'Editar evento' : 'Nuevo evento'}</h3>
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

              {/* Tipo de evento y gravedad en la misma fila */}
              <label className="admin-form-label">Tipo de evento *</label>
              <label className="admin-form-label">Gravedad *</label>
              <select
                value={formulario.tipo_evento}
                onChange={e => setFormulario({ ...formulario, tipo_evento: e.target.value as Evento['tipo_evento'] })}
                className="admin-form-field"
                required
              >
                <option value="Caída">Caída</option>
                <option value="Emergencia Médica">Emergencia Médica</option>
                <option value="Conflicto">Conflicto</option>
                <option value="Otro">Otro</option>
              </select>
              <select
                value={formulario.gravedad}
                onChange={e => setFormulario({ ...formulario, gravedad: e.target.value as Evento['gravedad'] })}
                className="admin-form-field"
                required
              >
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Alta</option>
              </select>

              {/* Fecha y Hora en la misma fila */}
              <label className="admin-form-label">Fecha *</label>
              <label className="admin-form-label">Hora *</label>
              <input
                type="date"
                value={formulario.fecha_evento}
                onChange={e => setFormulario({ ...formulario, fecha_evento: e.target.value })}
                className="admin-form-field"
                required
              />
              <input
                type="time"
                value={formulario.hora_evento}
                onChange={e => setFormulario({ ...formulario, hora_evento: e.target.value })}
                className="admin-form-field"
                required
              />

              {/* Descripción y Acciones tomadas ocupan toda la fila */}
              <label className="admin-form-label admin-form-label--full">Descripción *</label>
              <textarea
                value={formulario.descripcion}
                onChange={e => setFormulario({ ...formulario, descripcion: e.target.value })}
                className="admin-form-field admin-form-field--full"
                required
              />
              <label className="admin-form-label admin-form-label--full">Acciones tomadas *</label>
              <textarea
                value={formulario.acciones_tomadas}
                onChange={e => setFormulario({ ...formulario, acciones_tomadas: e.target.value })}
                className="admin-form-field admin-form-field--full"
                required
              />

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