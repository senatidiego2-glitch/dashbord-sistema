const http = require('http');
http.get('http://127.0.0.1:3101/api/tickets', res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const tickets = JSON.parse(data);
    const activeStatuses = ['Abierto', 'Revisando', 'Pendiente de Confirmacion', 'Pendiente de Informacion'];
    let count = 0;
    const rows = [];
    tickets.forEach(t => {
      const estado = t.estado || 'N/A';
      const hasDescarte = t.sin_descarte != 0;
      let gestor = t.gestor;
      if (!gestor && t._assign && typeof t._assign === 'string' && t._assign.startsWith('[')) {
        try { gestor = JSON.parse(t._assign)[0]; } catch (e) {}
      }
      const hasGestor = gestor && gestor.toString().trim().length > 0;
      if (activeStatuses.includes(estado) && (!hasDescarte || (hasDescarte && !hasGestor))) {
        count++;
        if (rows.length < 20) rows.push({ name: t.name, estado, sin_descarte: t.sin_descarte, hasDescarte, gestor: gestor || null, creation: t.creation, estado_tarea: t.estado_tarea });
      }
    });
    console.log('TOTAL', tickets.length, 'ACTIVE', count);
    console.log(JSON.stringify(rows, null, 2));
  });
}).on('error', e => console.error(e));
