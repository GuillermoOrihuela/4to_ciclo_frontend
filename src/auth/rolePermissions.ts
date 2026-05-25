export const APP_ROLES = [
  'administrador',
  'enfermero jefe',
  'tecnico enfermero',
  'nutricionista',
  'cocineros',
  'mantenimiento',
] as const

export type AppRole = (typeof APP_ROLES)[number]

export const APP_ROUTE_KEYS = [
  'dashboard',
  'usuarios',
  'turnos',
  'horarios',
  'actividades',
  'historiasClinicas',
  'eventos',
  'pacientes',
  'familiares',
  'recetas',
  'medicaciones',
  'administraciones',
  'reportes',
  'miPerfil',
  'accesoDenegado',
] as const

export type AppRouteKey = (typeof APP_ROUTE_KEYS)[number]

const APP_ROUTE_PATHS: Record<AppRouteKey, string> = {
  dashboard: '/gestion/dashboard',
  usuarios: '/gestion/residentes',
  turnos: '/gestion/turnos',
  horarios: '/gestion/horarios',
  actividades: '/gestion/actividades',
  historiasClinicas: '/gestion/historias-clinicas',
  eventos: '/gestion/eventos',
  pacientes: '/gestion/pacientes',
  familiares: '/gestion/familiares',
  recetas: '/gestion/recetas',
  medicaciones: '/gestion/medicaciones',
  administraciones: '/gestion/administraciones',
  reportes: '/gestion/reportes',
  miPerfil: '/gestion/mi-perfil',
  accesoDenegado: '/gestion/acceso-denegado',
}

export const APP_ACTION_KEYS = [
  'dashboard.view',
  'users.view',
  'users.create',
  'users.editAny',
  'users.delete',
  'turnos.view',
  'turnos.create',
  'turnos.edit',
  'turnos.delete',
  'horarios.view',
  'horarios.create',
  'horarios.edit',
  'horarios.delete',
  'pacientes.view',
  'pacientes.create',
  'pacientes.edit',
  'pacientes.delete',
  'familiares.view',
  'familiares.create',
  'familiares.edit',
  'familiares.delete',
  'relaciones.view',
  'relaciones.create',
  'relaciones.edit',
  'relaciones.delete',
  'historias.view',
  'historias.create',
  'historias.edit',
  'historias.delete',
  'eventos.view',
  'eventos.create',
  'eventos.edit',
  'eventos.delete',
  'recetas.view',
  'recetas.create',
  'recetas.edit',
  'recetas.delete',
  'medicaciones.view',
  'medicaciones.create',
  'medicaciones.edit',
  'medicaciones.delete',
  'administraciones.view',
  'administraciones.create',
  'administraciones.edit',
  'administraciones.delete',
  'profile.view',
  'profile.editSelf',
  'password.change',
] as const

export type AppActionKey = (typeof APP_ACTION_KEYS)[number]

export const PROFILE_EDITABLE_FIELDS = ['movil', 'direccion', 'cv_documentado', 'dni_documento'] as const

export type ProfileEditableField = (typeof PROFILE_EDITABLE_FIELDS)[number]

type RolePermissionConfig = {
  routes: AppRouteKey[]
  actions: AppActionKey[]
  profileEditableFields: ProfileEditableField[]
  historiaVisibleFields: HistoriaFieldKey[]
}

export const HISTORIA_FIELD_KEYS = [
  'id_historia',
  'id_paciente',
  'diagnostico_inicial',
  'alergias',
  'tratamiento_actual',
  'nutricion_asignada',
  'fecha_creacion',
  'fecha_actualizacion',
] as const

export type HistoriaFieldKey = (typeof HISTORIA_FIELD_KEYS)[number]

const ADMIN_ROUTES: AppRouteKey[] = [
  'dashboard',
  'usuarios',
  'turnos',
  'horarios',
  'actividades',
  'historiasClinicas',
  'eventos',
  'pacientes',
  'familiares',
  'recetas',
  'medicaciones',
  'administraciones',
  'reportes',
  'accesoDenegado',
]

const ADMIN_ACTIONS: AppActionKey[] = [
  'dashboard.view',
  'users.view',
  'users.create',
  'users.editAny',
  'users.delete',
  'turnos.view',
  'turnos.create',
  'turnos.edit',
  'turnos.delete',
  'horarios.view',
  'horarios.create',
  'horarios.edit',
  'horarios.delete',
  'pacientes.view',
  'pacientes.create',
  'pacientes.edit',
  'pacientes.delete',
  'familiares.view',
  'familiares.create',
  'familiares.edit',
  'familiares.delete',
  'relaciones.view',
  'relaciones.create',
  'relaciones.edit',
  'relaciones.delete',
  'historias.view',
  'historias.create',
  'historias.edit',
  'historias.delete',
  'eventos.view',
  'eventos.create',
  'eventos.edit',
  'eventos.delete',
  'recetas.view',
  'recetas.create',
  'recetas.edit',
  'recetas.delete',
  'medicaciones.view',
  'medicaciones.create',
  'medicaciones.edit',
  'medicaciones.delete',
  'administraciones.view',
  'administraciones.create',
  'administraciones.edit',
  'administraciones.delete',
  'profile.view',
  'profile.editSelf',
  'password.change',
]

const USER_ROUTES: AppRouteKey[] = ['reportes', 'accesoDenegado']
const USER_ACTIONS: AppActionKey[] = ['profile.view', 'profile.editSelf', 'password.change']
const ALL_HISTORIA_FIELDS: HistoriaFieldKey[] = [...HISTORIA_FIELD_KEYS]

const ENFERMERO_JEFE_ROUTES: AppRouteKey[] = [
  ...USER_ROUTES,
  'pacientes',
  'historiasClinicas',
  'eventos',
  'recetas',
  'medicaciones',
  'administraciones',
]

const ENFERMERO_JEFE_ACTIONS: AppActionKey[] = [
  ...USER_ACTIONS,
  'pacientes.view',
  'pacientes.create',
  'pacientes.edit',
  'relaciones.view',
  'relaciones.create',
  'relaciones.edit',
  'historias.view',
  'historias.create',
  'historias.edit',
  'eventos.view',
  'eventos.create',
  'eventos.edit',
  'recetas.view',
  'recetas.create',
  'recetas.edit',
  'medicaciones.view',
  'medicaciones.create',
  'medicaciones.edit',
  'administraciones.view',
  'administraciones.create',
  'administraciones.edit',
]

const TECNICO_ENFERMERO_ROUTES: AppRouteKey[] = ENFERMERO_JEFE_ROUTES
const TECNICO_ENFERMERO_ACTIONS: AppActionKey[] = [
  ...USER_ACTIONS,
  'pacientes.view',
  'pacientes.create',
  'relaciones.view',
  'relaciones.create',
  'historias.view',
  'historias.create',
  'eventos.view',
  'eventos.create',
  'recetas.view',
  'recetas.create',
  'medicaciones.view',
  'medicaciones.create',
  'medicaciones.edit',
  'administraciones.view',
  'administraciones.create',
]

const NUTRICIONISTA_ROUTES: AppRouteKey[] = ENFERMERO_JEFE_ROUTES
const NUTRICIONISTA_ACTIONS: AppActionKey[] = [
  ...USER_ACTIONS,
  'pacientes.view',
  'relaciones.view',
  'historias.view',
  'historias.edit',
  'eventos.view',
  'recetas.view',
  'medicaciones.view',
  'administraciones.view',
]

const SOLO_HISTORIAS_ROUTES: AppRouteKey[] = [...USER_ROUTES, 'historiasClinicas']
const SOLO_HISTORIAS_ACTIONS: AppActionKey[] = [...USER_ACTIONS, 'historias.view']

export const rolePermissions: Record<AppRole, RolePermissionConfig> = {
  administrador: {
    routes: ADMIN_ROUTES,
    actions: ADMIN_ACTIONS,
    profileEditableFields: [...PROFILE_EDITABLE_FIELDS],
    historiaVisibleFields: ALL_HISTORIA_FIELDS,
  },
  'enfermero jefe': {
    routes: ENFERMERO_JEFE_ROUTES,
    actions: ENFERMERO_JEFE_ACTIONS,
    profileEditableFields: ['movil', 'direccion', 'cv_documentado', 'dni_documento'],
    historiaVisibleFields: ALL_HISTORIA_FIELDS,
  },
  'tecnico enfermero': {
    routes: TECNICO_ENFERMERO_ROUTES,
    actions: TECNICO_ENFERMERO_ACTIONS,
    profileEditableFields: ['movil', 'direccion', 'cv_documentado', 'dni_documento'],
    historiaVisibleFields: ALL_HISTORIA_FIELDS.filter((field) => field !== 'nutricion_asignada'),
  },
  nutricionista: {
    routes: NUTRICIONISTA_ROUTES,
    actions: NUTRICIONISTA_ACTIONS,
    profileEditableFields: ['movil', 'direccion', 'cv_documentado', 'dni_documento'],
    historiaVisibleFields: ALL_HISTORIA_FIELDS.filter(
      (field) => field !== 'diagnostico_inicial' && field !== 'tratamiento_actual',
    ),
  },
  cocineros: {
    routes: SOLO_HISTORIAS_ROUTES,
    actions: SOLO_HISTORIAS_ACTIONS,
    profileEditableFields: ['movil', 'direccion'],
    historiaVisibleFields: ['id_historia', 'id_paciente', 'nutricion_asignada', 'fecha_creacion', 'fecha_actualizacion'],
  },
  mantenimiento: {
    routes: SOLO_HISTORIAS_ROUTES,
    actions: SOLO_HISTORIAS_ACTIONS,
    profileEditableFields: ['movil', 'direccion'],
    historiaVisibleFields: ['id_historia', 'id_paciente', 'fecha_creacion', 'fecha_actualizacion'],
  },
}

function normalizeRoleValue(value?: string | null) {
  return (
    value
      ?.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase() ?? ''
  )
}

const ROLE_ALIASES: Record<string, AppRole> = {
  administrador: 'administrador',
  'role administrador': 'administrador',
  'enfermero jefe': 'enfermero jefe',
  enfermerojefe: 'enfermero jefe',
  'role enfermero jefe': 'enfermero jefe',
  'tecnico enfermero': 'tecnico enfermero',
  tecnicoenfermero: 'tecnico enfermero',
  'role tecnico enfermero': 'tecnico enfermero',
  nutricionista: 'nutricionista',
  'role nutricionista': 'nutricionista',
  cocineros: 'cocineros',
  cocinero: 'cocineros',
  'role cocineros': 'cocineros',
  'role cocinero': 'cocineros',
  mantenimiento: 'mantenimiento',
  'role mantenimiento': 'mantenimiento',
}

export function resolveUserRole(role?: string | null): AppRole | null {
  const normalizedRole = normalizeRoleValue(role)

  if (ROLE_ALIASES[normalizedRole]) {
    return ROLE_ALIASES[normalizedRole]
  }

  if (normalizedRole.includes('administrador')) {
    return 'administrador'
  }

  if (normalizedRole.includes('enfermero') && normalizedRole.includes('jefe')) {
    return 'enfermero jefe'
  }

  if (normalizedRole.includes('tecnico') && normalizedRole.includes('enfermero')) {
    return 'tecnico enfermero'
  }

  if (normalizedRole.includes('nutricionista')) {
    return 'nutricionista'
  }

  if (normalizedRole.includes('cocinero')) {
    return 'cocineros'
  }

  if (normalizedRole.includes('mantenimiento')) {
    return 'mantenimiento'
  }

  return null
}

export function getRolePermissions(role?: string | null) {
  const resolvedRole = resolveUserRole(role)

  if (!resolvedRole) {
    return null
  }

  return rolePermissions[resolvedRole]
}

export function canAccessRoute(role: string | null | undefined, routeKey: AppRouteKey) {
  if (routeKey === 'accesoDenegado') {
    return true
  }

  return Boolean(getRolePermissions(role)?.routes.includes(routeKey))
}

export function hasPermission(role: string | null | undefined, actionKey: AppActionKey) {
  return Boolean(getRolePermissions(role)?.actions.includes(actionKey))
}

export function canEditProfileField(role: string | null | undefined, field: ProfileEditableField) {
  return Boolean(getRolePermissions(role)?.profileEditableFields.includes(field))
}

export function canViewHistoriaField(role: string | null | undefined, field: HistoriaFieldKey) {
  return Boolean(getRolePermissions(role)?.historiaVisibleFields.includes(field))
}

export function getRouteKeyFromPath(pathname: string | null | undefined): AppRouteKey | null {
  if (!pathname) {
    return null
  }

  const normalizedPath = pathname.trim().toLowerCase()

  return (
    APP_ROUTE_KEYS.find((routeKey) => APP_ROUTE_PATHS[routeKey].toLowerCase() === normalizedPath) ?? null
  )
}

export function getAllowedPath(role: string | null | undefined, pathname?: string | null) {
  const requestedRouteKey = getRouteKeyFromPath(pathname)

  if (requestedRouteKey && canAccessRoute(role, requestedRouteKey)) {
    return APP_ROUTE_PATHS[requestedRouteKey]
  }

  return getFirstAllowedPath(role)
}

export function getFirstAllowedPath(role: string | null | undefined) {
  const firstAllowedRoute = getRolePermissions(role)?.routes.find((routeKey) => routeKey !== 'accesoDenegado')

  if (firstAllowedRoute) {
    return APP_ROUTE_PATHS[firstAllowedRoute]
  }

  return '/gestion/login'
}