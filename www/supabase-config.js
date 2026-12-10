/*
 * Configuración pública de Supabase para la aplicación.
 * La clave "publishable" no es una contraseña: la protección real está en las funciones
 * y permisos de supabase/migrations (la tabla vive en el esquema privado y no es accesible).
 * NUNCA pongas aquí una clave secreta (sb_secret_…) ni la service_role.
 */
window.VITAL_SUPABASE_CONFIG = {
  url: "https://fftgurirwcbjdrljhqkv.supabase.co",
  publishableKey: "sb_publishable_qTOSxG2M32sMQ1jp9rnaMw_5Ri7UcQg"
};
