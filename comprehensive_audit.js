
const fs = require('fs');
// Using the UTF-8 file to avoid BOM issues
const data = JSON.parse(fs.readFileSync('data/test_output_utf8.json', 'utf8').trim());

const supportStaff = [
  { nombre: 'Diego Ccallo', owner: 'diegof@overskull.pe' },
  { nombre: 'Leonardo Kevin', owner: 'leonardo@overskull.pe' },
  { nombre: 'Joaquin Olivares', owner: 'joaquinoc@overskull.pe' },
  { nombre: 'Josehp Carbajal', owner: 'jhoseph@overskull.pe' },
  { nombre: 'Angel Huarcaya', owner: 'angel@overskull.pe' },
  { nombre: 'Cristian Soporte', owner: 'cristhianj@overskull.pe' },
  { nombre: 'Rafael Soporte', owner: 'andrefh@overskull.pe' }
];

const staffOwners = supportStaff.map(p => p.owner.toLowerCase());

function normalizeText(text = '') {
    return String(text).trim().toLowerCase();
}

// Current Dashboard Date Logic (Strict - might exclude ms)
function getCreationDateDashboard(ticket) {
    const raw = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

// Current Excel Date Logic (More permissive - usually split by space)
function getCreationDateExcel(ticket) {
    const raw = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
    if (!raw) return null;
    const base = raw.split(' ')[0]; // YYYY-MM-DD
    return new Date(base + 'T00:00:00');
}

function getAssignedEmails(ticket) {
    const emails = new Set();
    const fields = ['_assign', 'gestor', 'owner', 'assigned_to', 'responsible', 'email', 'usuario', 'asignado', 'assigned', 'assigned_to_name', 'asignado_a'];
    fields.forEach(f => {
        const val = ticket[f];
        if (!val) return;
        const text = (typeof val === 'object') ? JSON.stringify(val) : String(val);
        const matches = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g);
        if (matches) matches.forEach(m => emails.add(normalizeText(m)));
    });
    return Array.from(emails);
}

// Global Filter Range
const dateFrom = new Date('2026-01-01T00:00:00');
const dateToDashboard = new Date('2026-12-31T23:59:59'); // Simulating "to date"

const report = {};

supportStaff.forEach(p => {
    report[p.nombre] = { dashboard: 0, excel: 0, erp: 0, differences: [] };
});
report['Otros'] = { dashboard: 0, excel: 0, erp: 0, differences: [] };

data.forEach(t => {
    const dDash = getCreationDateDashboard(t);
    const dExcel = getCreationDateExcel(t);
    const emails = getAssignedEmails(t);
    
    // Check for each staff member
    let isAnyStaff = false;
    supportStaff.forEach(p => {
        const isAssigned = emails.includes(p.owner.toLowerCase());
        if (isAssigned) {
            isAnyStaff = true;
            report[p.nombre].erp++;
            
            // Excel logic: matches if date part matches month (or range)
            // Dashboard logic: matches if full date including ms <= 23:59:59.000
            const inDash = dDash && dDash >= dateFrom && dDash <= dateToDashboard;
            const inExcel = dExcel && dExcel >= dateFrom && dExcel <= dateToDashboard;
            
            if (inDash) report[p.nombre].dashboard++;
            if (inExcel) report[p.nombre].excel++;
            
            if (inDash !== inExcel) {
                report[p.nombre].differences.push({ id: t.name, creation: t.creation, inDash, inExcel });
            }
        }
    });
    
    // Check for Otros
    if (emails.length === 0 || !isAnyStaff) {
        report['Otros'].erp++;
        const inDash = dDash && dDash >= dateFrom && dDash <= dateToDashboard;
        const inExcel = dExcel && dExcel >= dateFrom && dExcel <= dateToDashboard;
        
        if (inDash) report['Otros'].dashboard++;
        if (inExcel) report['Otros'].excel++;
        
        if (inDash !== inExcel) {
            report['Otros'].differences.push({ id: t.name, creation: t.creation, inDash, inExcel });
        }
    }
});

console.log(JSON.stringify(report, null, 2));
