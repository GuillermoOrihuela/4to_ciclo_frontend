import { useMemo, useState } from 'react';
import './RelacionModal.css';

export interface FamiliarBasic {
  id_familiar: number;
  dni?: string;
  nombres: string;
  apellidos: string;
  movil?: string;
}

export interface RelacionForm {
  id_familiar: number;
  parentesco: string;
  es_responsable_emergencia: 'SI' | 'NO';
}

export interface NuevoFamiliarForm {
  dni: string;
  nombres: string;
  apellidos: string;
  movil: string;
  sexo: 'M' | 'F';
  direccion: string;
  distrito: string;
  ciudad: string;
}

export interface NuevoPacienteForm {
  dni: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  sexo: 'M' | 'F';
  direccion: string;
  distrito: string;
  ciudad: string;
  estado_civil: 'SOLTERO' | 'SOLTERA' | 'CASADO' | 'CASADA' | 'DIVORCIADO' | 'DIVORCIADA' | 'VIUDO' | 'VIUDA';
  estado_paciente: 'REGISTRADO' | 'ACTIVO' | 'HOSPITALIZADO' | 'EN_TRATAMIENTO' | 'ALTA_MEDICA' | 'REFERIDO' | 'FALLECIDO' | 'INACTIVO';
}

export type NuevoRelacionadoForm = NuevoFamiliarForm | NuevoPacienteForm;

interface RelacionModalProps {
  familiares: FamiliarBasic[];
  onClose: () => void;
  onRelacionar: (relacion: RelacionForm) => void | Promise<void>;
  onCrearFamiliar: (
    nuevoFamiliar: NuevoRelacionadoForm,
    relacion: Omit<RelacionForm, 'id_familiar'>,
  ) => void | Promise<void>;
  titulo?: string;
  labelExistente?: string;
  etiquetaSeleccionado?: string;
  textoCrearNuevo?: string;
  tituloCrearNuevo?: string;
  placeholderBusqueda?: string;
  mostrarCamposRelacion?: boolean;
  modoCreacion?: 'familiar' | 'paciente';
}

const PARENTESCOS = [
  'PADRE', 'MADRE', 'HIJO', 'HIJA', 'CONYUGE', 'HERMANO', 'HERMANA', 'ABUELO', 'ABUELA',
  'NIETO', 'NIETA', 'TIO', 'TIA', 'SOBRINO', 'SOBRINA', 'PRIMO', 'PRIMA', 'OTRO',
];

export default function RelacionModal({
  familiares,
  onClose,
  onRelacionar,
  onCrearFamiliar,
  titulo = 'Relacionar con familiar',
  labelExistente = 'Familiar existente',
  etiquetaSeleccionado = 'Familiar seleccionado',
  textoCrearNuevo = '+ Crear nuevo familiar',
  tituloCrearNuevo = 'Crear nuevo familiar',
  placeholderBusqueda = 'Busca por id, nombre, apellidos, dni o móvil',
  mostrarCamposRelacion = true,
  modoCreacion = 'familiar',
}: RelacionModalProps) {
  const [idFamiliar, setIdFamiliar] = useState<number | ''>('');
  const [busquedaFamiliar, setBusquedaFamiliar] = useState('');
  const [parentesco, setParentesco] = useState('PADRE');
  const [esResponsable, setEsResponsable] = useState<'SI' | 'NO'>('NO');
  const [creandoFamiliar, setCreandoFamiliar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [nuevoFamiliar, setNuevoFamiliar] = useState<NuevoFamiliarForm>({
    dni: '', nombres: '', apellidos: '', movil: '', sexo: 'M', direccion: '', distrito: '', ciudad: ''
  });
  const [nuevoPaciente, setNuevoPaciente] = useState<NuevoPacienteForm>({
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
  });

  const handleRelacionar = async () => {
    if (idFamiliar === '') {
      setError('Selecciona un familiar para crear la relación.');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      await onRelacionar({ id_familiar: idFamiliar, parentesco, es_responsable_emergencia: esResponsable });
      onClose();
    } catch {
      setError('No se pudo registrar la relación.');
    } finally {
      setGuardando(false);
    }
  };

  const handleCrearFamiliar = async () => {
    if (modoCreacion === 'familiar') {
      if (!nuevoFamiliar.dni || !nuevoFamiliar.nombres || !nuevoFamiliar.apellidos) {
        setError('Completa al menos DNI, nombres y apellidos del familiar.');
        return;
      }
    } else if (!nuevoPaciente.dni || !nuevoPaciente.nombres || !nuevoPaciente.apellidos || !nuevoPaciente.fecha_nacimiento) {
      setError('Completa al menos DNI, nombres, apellidos y fecha de nacimiento del paciente.');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      await onCrearFamiliar(modoCreacion === 'familiar' ? nuevoFamiliar : nuevoPaciente, {
        parentesco,
        es_responsable_emergencia: esResponsable,
      });
      onClose();
    } catch {
      setError('No se pudo preparar el nuevo familiar para la relación.');
    } finally {
      setGuardando(false);
    }
  };

  const opcionesFamiliares = useMemo(
    () => familiares.map((familiar) => ({
      ...familiar,
      etiqueta: `${familiar.nombres} ${familiar.apellidos} | ID: ${familiar.id_familiar}${familiar.dni ? ` | DNI: ${familiar.dni}` : ''}${familiar.movil ? ` | Móvil: ${familiar.movil}` : ''}`,
    })),
    [familiares],
  );

  const familiarSeleccionado = idFamiliar === ''
    ? null
    : familiares.find((familiar) => familiar.id_familiar === idFamiliar) ?? null;

  const handleBusquedaChange = (valor: string) => {
    setBusquedaFamiliar(valor);

    if (valor.trim() === '') {
      setIdFamiliar('');
      return;
    }

    const familiarCoincidente = opcionesFamiliares.find((familiar) => familiar.etiqueta === valor);
    if (familiarCoincidente) {
      setIdFamiliar(familiarCoincidente.id_familiar);
      setError('');
      return;
    }

    setIdFamiliar('');
  };

  return (
    <div className="relacion-modal-overlay">
      <div className="relacion-modal-dialog">
        <button className="relacion-modal-close" onClick={onClose}>✖</button>
        <h3 className="relacion-modal-title">{titulo}</h3>
        {!creandoFamiliar ? (
          <>
            <label className="relacion-modal-label relacion-modal-label-spaced">{labelExistente}</label>
            <input
              list="familiares-opciones"
              onChange={(e) => handleBusquedaChange(e.target.value)}
              placeholder={placeholderBusqueda}
              className="relacion-modal-input"
              value={busquedaFamiliar}
            />
            <datalist id="familiares-opciones">
              {opcionesFamiliares.map((familiar) => (
                <option key={familiar.id_familiar} value={familiar.etiqueta} />
              ))}
            </datalist>
            {familiarSeleccionado && (
              <div className="relacion-modal-selected">
                <div className="relacion-modal-selected-kicker">{etiquetaSeleccionado}</div>
                <div className="relacion-modal-selected-name">{familiarSeleccionado.nombres} {familiarSeleccionado.apellidos}</div>
                <div className="relacion-modal-selected-meta">
                  ID: {familiarSeleccionado.id_familiar}
                  {familiarSeleccionado.dni ? ` · DNI: ${familiarSeleccionado.dni}` : ''}
                  {familiarSeleccionado.movil ? ` · Móvil: ${familiarSeleccionado.movil}` : ''}
                </div>
              </div>
            )}
            {!familiarSeleccionado && busquedaFamiliar.trim() !== '' && (
              <p className="relacion-modal-helper">
                Selecciona una opción sugerida de la lista HTML para continuar.
              </p>
            )}
            <button className="relacion-modal-link-create" type="button" onClick={() => setCreandoFamiliar(true)}>{textoCrearNuevo}</button>
            {mostrarCamposRelacion && (
              <>
                <label className="relacion-modal-label relacion-modal-label-spaced">Parentesco</label>
                <select className="relacion-modal-select" value={parentesco} onChange={e => setParentesco(e.target.value)}>
                  {PARENTESCOS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <label className="relacion-modal-label relacion-modal-label-spaced">¿Responsable de emergencia?</label>
                <select className="relacion-modal-select" value={esResponsable} onChange={e => setEsResponsable(e.target.value as 'SI' | 'NO')}>
                  <option value="SI">Sí</option>
                  <option value="NO">No</option>
                </select>
              </>
            )}
            {error && <p className="login-error relacion-modal-error">{error}</p>}
            <div className="relacion-modal-footer">
              <button className="relacion-modal-primary" type="button" onClick={handleRelacionar} disabled={idFamiliar === '' || guardando}>{guardando ? 'Guardando...' : 'Relacionar'}</button>
            </div>
          </>
        ) : (
          <>
            <h4 className="relacion-modal-form-title">{tituloCrearNuevo}</h4>
            {modoCreacion === 'familiar' ? (
              <>
                <label className="relacion-modal-label">DNI</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.dni} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, dni: e.target.value })} />
                <label className="relacion-modal-label">Nombres</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.nombres} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, nombres: e.target.value })} />
                <label className="relacion-modal-label">Apellidos</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.apellidos} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, apellidos: e.target.value })} />
                <label className="relacion-modal-label">Móvil</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.movil} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, movil: e.target.value })} />
                <label className="relacion-modal-label">Sexo</label>
                <select className="relacion-modal-select" value={nuevoFamiliar.sexo} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, sexo: e.target.value as 'M' | 'F' })}>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
                <label className="relacion-modal-label">Dirección</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.direccion} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, direccion: e.target.value })} />
                <label className="relacion-modal-label">Distrito</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.distrito} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, distrito: e.target.value })} />
                <label className="relacion-modal-label">Ciudad</label>
                <input className="relacion-modal-input" value={nuevoFamiliar.ciudad} onChange={e => setNuevoFamiliar({ ...nuevoFamiliar, ciudad: e.target.value })} />
              </>
            ) : (
              <>
                <label className="relacion-modal-label">DNI</label>
                <input className="relacion-modal-input" value={nuevoPaciente.dni} onChange={e => setNuevoPaciente({ ...nuevoPaciente, dni: e.target.value })} />
                <label className="relacion-modal-label">Nombres</label>
                <input className="relacion-modal-input" value={nuevoPaciente.nombres} onChange={e => setNuevoPaciente({ ...nuevoPaciente, nombres: e.target.value })} />
                <label className="relacion-modal-label">Apellidos</label>
                <input className="relacion-modal-input" value={nuevoPaciente.apellidos} onChange={e => setNuevoPaciente({ ...nuevoPaciente, apellidos: e.target.value })} />
                <label className="relacion-modal-label">Fecha de nacimiento</label>
                <input className="relacion-modal-input" type="date" value={nuevoPaciente.fecha_nacimiento} onChange={e => setNuevoPaciente({ ...nuevoPaciente, fecha_nacimiento: e.target.value })} />
                <label className="relacion-modal-label">Sexo</label>
                <select className="relacion-modal-select" value={nuevoPaciente.sexo} onChange={e => setNuevoPaciente({ ...nuevoPaciente, sexo: e.target.value as 'M' | 'F' })}>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
                <label className="relacion-modal-label">Estado civil</label>
                <select className="relacion-modal-select" value={nuevoPaciente.estado_civil} onChange={e => setNuevoPaciente({ ...nuevoPaciente, estado_civil: e.target.value as NuevoPacienteForm['estado_civil'] })}>
                  <option value="SOLTERO">Soltero</option>
                  <option value="SOLTERA">Soltera</option>
                  <option value="CASADO">Casado</option>
                  <option value="CASADA">Casada</option>
                  <option value="DIVORCIADO">Divorciado</option>
                  <option value="DIVORCIADA">Divorciada</option>
                  <option value="VIUDO">Viudo</option>
                  <option value="VIUDA">Viuda</option>
                </select>
                <label className="relacion-modal-label">Estado paciente</label>
                <select className="relacion-modal-select" value={nuevoPaciente.estado_paciente} onChange={e => setNuevoPaciente({ ...nuevoPaciente, estado_paciente: e.target.value as NuevoPacienteForm['estado_paciente'] })}>
                  <option value="REGISTRADO">Registrado</option>
                  <option value="ACTIVO">Activo</option>
                  <option value="HOSPITALIZADO">Hospitalizado</option>
                  <option value="EN_TRATAMIENTO">En tratamiento</option>
                  <option value="ALTA_MEDICA">Alta medica</option>
                  <option value="REFERIDO">Referido</option>
                  <option value="FALLECIDO">Fallecido</option>
                  <option value="INACTIVO">Inactivo</option>
                </select>
                <label className="relacion-modal-label">Dirección</label>
                <input className="relacion-modal-input" value={nuevoPaciente.direccion} onChange={e => setNuevoPaciente({ ...nuevoPaciente, direccion: e.target.value })} />
                <label className="relacion-modal-label">Distrito</label>
                <input className="relacion-modal-input" value={nuevoPaciente.distrito} onChange={e => setNuevoPaciente({ ...nuevoPaciente, distrito: e.target.value })} />
                <label className="relacion-modal-label">Ciudad</label>
                <input className="relacion-modal-input" value={nuevoPaciente.ciudad} onChange={e => setNuevoPaciente({ ...nuevoPaciente, ciudad: e.target.value })} />
              </>
            )}
            {mostrarCamposRelacion && (
              <>
                <label className="relacion-modal-label relacion-modal-label-spaced">Parentesco</label>
                <select className="relacion-modal-select" value={parentesco} onChange={e => setParentesco(e.target.value)}>
                  {PARENTESCOS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <label className="relacion-modal-label relacion-modal-label-spaced">¿Responsable de emergencia?</label>
                <select className="relacion-modal-select" value={esResponsable} onChange={e => setEsResponsable(e.target.value as 'SI' | 'NO')}>
                  <option value="SI">Sí</option>
                  <option value="NO">No</option>
                </select>
              </>
            )}
            {error && <p className="login-error relacion-modal-error">{error}</p>}
            <div className="relacion-modal-footer">
              <button className="relacion-modal-primary" type="button" onClick={handleCrearFamiliar} disabled={guardando}>{guardando ? 'Guardando...' : 'Crear y relacionar'}</button>
              <button className="relacion-modal-secondary" type="button" onClick={() => { setCreandoFamiliar(false); setError(''); }}>Cancelar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
