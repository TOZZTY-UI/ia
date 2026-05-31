const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/REPLACE_SCRIPT_ID/exec';
const N8N_WEBHOOK_URL = 'https://n8n.saxeventos.cl/webhook-test/6fc8f0db-b88a-42a9-912a-99290ec521d2';

// Envío: si no has reemplazado APPS_SCRIPT_URL, usamos el webhook de n8n
const SUBMIT_URL = (APPS_SCRIPT_URL && !APPS_SCRIPT_URL.includes('REPLACE_SCRIPT_ID')) ? APPS_SCRIPT_URL : N8N_WEBHOOK_URL;

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.textContent = 'Enviando...';
    const formData = new FormData(form);
    const honeypot = formData.get('hp_website');
    if (honeypot) {
      feedback.textContent = 'Detectado como spam.';
      return;
    }

    try {
      const payload = {
        nombre: formData.get('nombre'),
        apellido: formData.get('apellido'),
        telefono: formData.get('telefono'),
        email: formData.get('email'),
        empresa: formData.get('empresa'),
        cargo: formData.get('cargo'),
        consent: !!formData.get('consent'),
        hp_website: honeypot || '',
        // Removed extra closing brace
      };

      // Enviar como application/x-www-form-urlencoded para evitar preflight CORS
      const body = new URLSearchParams();
      Object.keys(payload).forEach((k) => {
        const v = payload[k];
        body.append(k, v === undefined || v === null ? '' : String(v));
      });

      const res = await fetch(SUBMIT_URL, {
        method: 'POST',
        body: body
      });

      if (res.ok) {
        // Aceptamos cualquier 2xx como éxito (n8n puede no devolver JSON {success:true})
        let isSuccess = true;
        try {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('application/json')) {
            const json = await res.json();
            if (json && json.success === false) isSuccess = false;
          }
        } catch (err) {
          // ignore parse errors
        }
        if (isSuccess) {
          feedback.textContent = 'Gracias — tus datos fueron enviados.';
          form.reset();
        } else {
          feedback.textContent = 'Error: respuesta negativa del servidor.';
        }
      } else {
        feedback.textContent = 'Error de envío (' + res.status + ').';
      }
    } catch (err) {
      feedback.textContent = 'Error de red.';
      console.error(err);
    }
  });
});
