import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { useRoleAccess } from '../../auth/useRoleAccess'
import { getMyProfile, updateMyProfile, type MyProfile } from '../../services/profileService'

const EMPTY_PROFILE: MyProfile = {
  usuario: '',
  nombres: '',
  apellidos: '',
  dni: '',
  movil: '',
  direccion: '',
  rol: '',
  cv_documentado: '',
  dni_documento: '',
}

type EditableField = 'movil' | 'direccion' | 'cv_documentado' | 'dni_documento'

export function AdminMyProfilePage() {
  const { canEditProfileField } = useRoleAccess()
  const [profile, setProfile] = useState<MyProfile>(EMPTY_PROFILE)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const editableFields = useMemo(
    () => ({
      movil: canEditProfileField('movil'),
      direccion: canEditProfileField('direccion'),
      cv_documentado: canEditProfileField('cv_documentado'),
      dni_documento: canEditProfileField('dni_documento'),
    }),
    [canEditProfileField],
  )

  const hasEditableFields = Object.values(editableFields).some(Boolean)

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true)
      setFetchError('')

      try {
        const nextProfile = await getMyProfile()
        setProfile(nextProfile)
      } catch (error) {
        if (axios.isAxiosError<{ detail?: string }>(error)) {
          setFetchError(error.response?.data?.detail || 'No se pudo cargar tu perfil.')
        } else {
          setFetchError('No se pudo cargar tu perfil.')
        }
      } finally {
        setIsLoading(false)
      }
    }

    void loadProfile()
  }, [])

  const updateField = (field: EditableField, value: string) => {
    if (!editableFields[field]) {
      return
    }

    setProfile((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const guardar = async () => {
    if (!hasEditableFields) {
      return
    }

    setIsSaving(true)
    setSaveError('')
    setSaveSuccess('')

    try {
      const payload = {
        ...(editableFields.movil ? { movil: profile.movil } : {}),
        ...(editableFields.direccion ? { direccion: profile.direccion } : {}),
        ...(editableFields.cv_documentado ? { cv_documentado: profile.cv_documentado } : {}),
        ...(editableFields.dni_documento ? { dni_documento: profile.dni_documento } : {}),
      }

      const nextProfile = await updateMyProfile(payload)
      setProfile(nextProfile)
      setSaveSuccess('Perfil actualizado correctamente.')
    } catch (error) {
      if (axios.isAxiosError<{ detail?: string }>(error)) {
        setSaveError(error.response?.data?.detail || 'No se pudo actualizar tu perfil.')
      } else {
        setSaveError('No se pudo actualizar tu perfil.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <section className="admin-page">
        <article className="admin-panel">
          <p>Cargando perfil...</p>
        </article>
      </section>
    )
  }

  return (
    <section className="admin-page">
      <div className="admin-crud-header">
        <h2>Mi perfil</h2>
      </div>

      <article className="admin-panel" style={{ maxWidth: 860 }}>
        {fetchError && <p className="login-error">{fetchError}</p>}

        {!fetchError && (
          <div className="admin-form-grid">
            <label className="admin-form-label" htmlFor="perfil-usuario">
              Usuario
            </label>
            <input className="admin-form-field" disabled id="perfil-usuario" value={profile.usuario} />

            <label className="admin-form-label" htmlFor="perfil-rol">
              Rol
            </label>
            <input className="admin-form-field" disabled id="perfil-rol" value={profile.rol} />

            <label className="admin-form-label" htmlFor="perfil-nombres">
              Nombres
            </label>
            <input className="admin-form-field" disabled id="perfil-nombres" value={profile.nombres} />

            <label className="admin-form-label" htmlFor="perfil-apellidos">
              Apellidos
            </label>
            <input className="admin-form-field" disabled id="perfil-apellidos" value={profile.apellidos} />

            <label className="admin-form-label" htmlFor="perfil-dni">
              DNI
            </label>
            <input className="admin-form-field" disabled id="perfil-dni" value={profile.dni} />

            <label className="admin-form-label" htmlFor="perfil-movil">
              Movil
            </label>
            <input
              className="admin-form-field"
              disabled={!editableFields.movil || isSaving}
              id="perfil-movil"
              onChange={(event) => updateField('movil', event.target.value)}
              value={profile.movil}
            />

            <label className="admin-form-label admin-form-label--full" htmlFor="perfil-direccion">
              Direccion
            </label>
            <input
              className="admin-form-field admin-form-field--full"
              disabled={!editableFields.direccion || isSaving}
              id="perfil-direccion"
              onChange={(event) => updateField('direccion', event.target.value)}
              value={profile.direccion}
            />

            <label className="admin-form-label" htmlFor="perfil-cv-documentado">
              CV documentado
            </label>
            <input
              className="admin-form-field"
              disabled={!editableFields.cv_documentado || isSaving}
              id="perfil-cv-documentado"
              onChange={(event) => updateField('cv_documentado', event.target.value)}
              value={profile.cv_documentado}
            />

            <label className="admin-form-label" htmlFor="perfil-dni-documento">
              DNI documento
            </label>
            <input
              className="admin-form-field"
              disabled={!editableFields.dni_documento || isSaving}
              id="perfil-dni-documento"
              onChange={(event) => updateField('dni_documento', event.target.value)}
              value={profile.dni_documento}
            />

            {saveError && <p className="login-error">{saveError}</p>}
            {saveSuccess && <p>{saveSuccess}</p>}

            {hasEditableFields && (
              <div className="admin-actions-row" style={{ gridColumn: '1 / -1' }}>
                <button className="admin-primary-btn" disabled={isSaving} onClick={() => void guardar()} type="button">
                  {isSaving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            )}
          </div>
        )}
      </article>
    </section>
  )
}