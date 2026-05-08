# Eliminacion de turnos protegidos (frontend)

Este documento explica el cambio en backend para cuando se intenta eliminar un turno que ya esta siendo usado por uno o mas horarios.

## Cambio aplicado

Al eliminar un turno usado en HorarioTrabajo, el backend ya no responde error 500.

Ahora responde de forma controlada:

- Metodo: DELETE
- Ruta: /usuarios/turnos/{id}/
- Status: 400
- Respuesta:

```json
{
  "detail": "No se puede borrar este turno porque hay usuarios usando este turno."
}
```

## Que debe hacer frontend

1. Capturar status 400 en la accion de eliminar turno.
2. Mostrar el valor de detail en un mensaje visible para el usuario.
3. No cerrar la tabla ni remover la fila localmente si la eliminacion falla.
4. Mantener la lista de turnos sin cambios.

## Flujo sugerido de UI

1. Usuario hace clic en eliminar turno.
2. Frontend muestra confirmacion.
3. Si backend devuelve 204: eliminar fila y mostrar mensaje de exito.
4. Si backend devuelve 400 con detail: mostrar alerta de bloqueo.

## Mensaje sugerido en interfaz

No se puede eliminar este turno porque ya esta asignado a usuarios en horarios registrados.

## Ejemplo rapido en frontend

```javascript
async function eliminarTurno(id, accessToken) {
  const res = await fetch(`http://127.0.0.1:8000/usuarios/turnos/${id}/`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 204) {
    return { ok: true };
  }

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    data = {};
  }

  return {
    ok: false,
    status: res.status,
    detail: data.detail || 'No se pudo eliminar el turno.',
  };
}
```

## Checklist

- Manejar status 204 (exito)
- Manejar status 400 con detail (turno protegido)
- Mostrar mensaje amigable al usuario
- Evitar borrar la fila local si la API falla
