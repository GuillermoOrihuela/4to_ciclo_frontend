// src/urls.ts
// Archivo centralizado para manejar las URLs de los diferentes backends.
// En desarrollo se usan rutas proxy de Vite para evitar CORS en el navegador.

// const IS_DEV = import.meta.env.DEV;

// export const BACKEND_1_URL = IS_DEV ? '/api1' : 'https://api.get4buy.com';
// export const BACKEND_2_URL = IS_DEV ? '/api2' : 'https://api2.get4buy.com';


export const BACKEND_1_URL = "http://127.0.0.1:8000"; // Cambia esta URL según tu backend principal
export const BACKEND_2_URL = "http://127.0.0.1:8001";
// Puedes agregar más URLs o endpoints específicos aquí si lo necesitas
// export const OTRO_ENDPOINT = `${BACKEND_1_URL}/otro-endpoint`;
