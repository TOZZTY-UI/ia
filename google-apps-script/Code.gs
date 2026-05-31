function doPost(e) {
  try {
    var raw = e.postData && e.postData.contents ? e.postData.contents : null;
    var data = raw ? JSON.parse(raw) : e.parameter;

    // Honeypot
    if (data.hp_website && data.hp_website !== '') return jsonResponse(400, { success: false, error: 'spam' });

    // Mapear campos (se aceptan claves en español o fallback en inglés)
    var nombre = data.nombre || data.name || data.firstName || '';
    var apellido = data.apellido || data.lastName || data.lastname || '';
    var telefono = data.telefono || data.phone || '';
    var correo = data.email || data.correo || data['Correo Electrónico'] || '';
    var empresa = data.empresa || data.company || '';
    var cargo = data.cargo || data.position || '';

    if (!nombre || !correo) {
      return jsonResponse(400, { success: false, error: 'missing_fields' });
    }

    // reCAPTCHA verification removed — project uses honeypot + n8n/AppScript protections.

    var sheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if (!sheetId) return jsonResponse(500, { success: false, error: 'no_sheet' });

    var ss = SpreadsheetApp.openById(sheetId);
    var sheet = ss.getSheets()[0];

    var now = new Date();
    // Normalizar consentimiento (Apps Script puede recibir strings en e.parameter)
    var consentVal = data.consent;
    var consent = (consentVal === true || consentVal === 'true' || consentVal === 'on');

    // Añadir fila en el orden de tu hoja: Nombre, Apellido, Teléfono, Correo Electrónico, Empresa, Cargo
    sheet.appendRow([ nombre, apellido, telefono, correo, empresa, cargo ]);

    // Reenviar a n8n si está configurado (opcional)
    var n8nUrl = PropertiesService.getScriptProperties().getProperty('N8N_WEBHOOK_URL') || 'https://n8n.saxeventos.cl/webhook-test/6fc8f0db-b88a-42a9-912a-99290ec521d2';
    var forwarded = false;
    if (n8nUrl) {
      try {
        var n8nPayload = {
          timestamp: now.toISOString(),
          nombre: nombre,
          apellido: apellido,
          telefono: telefono,
          correo: correo,
          empresa: empresa,
          cargo: cargo,
          message: data.message || '',
          consent: consent
        };

        var n8nSecret = PropertiesService.getScriptProperties().getProperty('N8N_SECRET');
        var fetchOptions = {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify(n8nPayload),
          muteHttpExceptions: true
        };
        if (n8nSecret) {
          fetchOptions.headers = { 'X-N8N-SIGNATURE': n8nSecret };
        }

        var n8nResp = UrlFetchApp.fetch(n8nUrl, fetchOptions);
        var codeN8n = n8nResp.getResponseCode();
        if (codeN8n >= 200 && codeN8n < 300) {
          forwarded = true;
        } else {
          Logger.log('n8n webhook returned ' + codeN8n + ': ' + n8nResp.getContentText());
        }
      } catch (err2) {
        Logger.log('n8n forward error: ' + err2.toString());
      }
    }

    return jsonResponse(200, { success: true, forwarded: forwarded });
  } catch (err) {
    return jsonResponse(500, { success: false, error: err.toString() });
  }
}

function jsonResponse(code, obj) {
  var output = ContentService.createTextOutput(JSON.stringify(obj));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
