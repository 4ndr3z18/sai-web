// Netlify ejecuta esta función con cada envío verificado de un formulario (por el nombre del archivo).
// Reenvía los mensajes de "contacto" al script de Google que los guarda en la hoja.
// La URL (con su clave) va en la variable de entorno APPS_SCRIPT_URL, nunca en el repositorio.
exports.handler = async (event) => {
  const { payload } = JSON.parse(event.body);
  if (payload.form_name !== 'contacto') return { statusCode: 200, body: 'ignorado' };

  const url = process.env.APPS_SCRIPT_URL;
  if (!url) {
    console.error('Falta la variable de entorno APPS_SCRIPT_URL');
    return { statusCode: 500, body: 'sin configurar' };
  }

  const { nombre, email, telefono, asunto, mensaje } = payload.data || {};
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: payload.id,
      form_name: payload.form_name,
      created_at: payload.created_at,
      data: { nombre, email, telefono, asunto, mensaje }
    })
  });

  const respuesta = (await res.text()).trim();
  if (!res.ok || !['ok', 'duplicado'].includes(respuesta)) {
    console.error(`El script de Google no guardó el envío ${payload.id}: HTTP ${res.status}`);
    return { statusCode: 502, body: 'error' };
  }
  return { statusCode: 200, body: respuesta };
};
