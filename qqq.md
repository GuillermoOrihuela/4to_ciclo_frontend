# Bloqueo de usuario por intentos fallidos de login

Este documento describe el comportamiento que frontend debe considerar cuando un usuario intenta iniciar sesion sin exito multiples veces.

## Regla de negocio

1. Si el nombre de usuario existe y la password es incorrecta, se incrementa un contador de intentos fallidos.
2. Al intento fallido numero 20, el backend cambia automaticamente el estado del usuario a Inactivo.
3. Desde ese punto, el login queda bloqueado para ese usuario.

## Comportamiento del endpoint de login

- Endpoint: POST /usuarios/auth/login/
- Body esperado:

```json
{
  "username": "mi_usuario",
  "password": "mi_password"
}
```

## Respuestas importantes

### Credenciales invalidas (antes de llegar a 20 intentos)

- Status: 401
- Body:

```json
{
  "detail": "Credenciales invalidas."
}
```

### Usuario bloqueado por intentos

- Status: 403
- Body:

```json
{
  "detail": "Usuario inactivo."
}
```

## Recomendaciones para frontend

1. Mostrar mensaje de error claro para status 401: credenciales incorrectas.
2. Mostrar mensaje de bloqueo para status 403: usuario inactivo.
3. Cuando llegue 403 en login, redirigir al flujo de soporte o recuperacion segun su proceso.
4. No asumir que 403 solo ocurre por desactivacion manual; tambien puede ocurrir por bloqueo de 20 intentos.

## Ejemplo de manejo en frontend

```javascript
async function login({ username, password }) {
  const res = await fetch('http://127.0.0.1:8000/usuarios/auth/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json();

  if (res.status === 200) return { ok: true, data };
  if (res.status === 401) return { ok: false, type: 'invalid_credentials', detail: data.detail };
  if (res.status === 403) return { ok: false, type: 'blocked_or_inactive', detail: data.detail };

  return { ok: false, type: 'unknown', detail: data.detail || 'Error inesperado.' };
}
```

## Checklist

1. Manejar status 401 en pantalla de login.
2. Manejar status 403 con mensaje de usuario inactivo.
3. Definir flujo de usuario bloqueado (soporte o recuperacion).
