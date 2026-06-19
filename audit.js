
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('data/test_output_utf8.json', 'utf8').trim());

const supportStaff = [
  { nombre: 'Diego Ccallo', dni: '73445951', owner: 'diegof@overskull.pe' },
  { nombre: 'Leonardo Kevin', dni: '78945612', owner: 'leonardo@overskull.pe' },
  { nombre: 'Joaquin Olivares', dni: '78945612', owner: 'joaquinoc@overskull.pe' },
  { nombre: 'Josehp Carbajal', dni: '12345678', owner: 'jhoseph@overskull.pe' },
  { nombre: 'Angel Huarcaya', dni: '12345678', owner: 'angel@overskull.pe' },
  { nombre: 'Cristian Soporte', dni: '12345678', owner: 'cristhianj@overskull.pe' },
  { nombre: 'Rafael Soporte', dni: '12345678', owner: 'andrefh@overskull.pe' }
];

const staffOwners = supportStaff.map(p => p.owner.toLowerCase());

function normalizeText(text = '') {
    return String(text).trim().toLowerCase();
}

function parseDate(raw) {
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

// SIMULATING THE "REDUNDANT" getTicketCreationDate that might be causing issues
function getTicketCreationDate(ticket) {
    return parseDate(
        ticket.creation ||
        ticket.created_at ||
        ticket.fecha_creacion ||
        ticket.creado_en
    );
}

function getTicketAssignedEmails(ticket) {
    if (!ticket) return [];
    const emails = new Set();
    const addText = (value) => {
        if (value === undefined || value === null) return;
        if (typeof value === 'object') {
            if (Array.isArray(value)) {
                value.forEach(item => addText(item));
                return;
            }
            Object.values(value).forEach(item => addText(item));
            return;
        }
        const text = String(value).trim();
        if (!text) return;
        const regex = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
        const matches = text.match(regex);
        if (matches) {
            matches.forEach(match => emails.add(normalizeText(match)));
        }
    };
    const fields = ['_assign', 'gestor', 'owner', 'assigned_to', 'responsible', 'email', 'usuario', 'asignado', 'assigned', 'assigned_to_name', 'asignado_a'];
    fields.forEach(f => addText(ticket[f]));
    return Array.from(emails);
}

const audit = {};

data.forEach(ticket => {
    const created = getTicketCreationDate(ticket);
    if (!created) return;
    
    const month = created.getFullYear() + '-' + String(created.getMonth() + 1).padStart(2, '0');
    if (!audit[month]) audit[month] = { dashboard: {}, excel: {}, erp: 0, discrepancies: [] };
    
    audit[month].erp++;
    
    const assignedEmails = getTicketAssignedEmails(ticket);
    
    // Simulate Joseph's count
    const josephOwner = 'jhoseph@overskull.pe';
    if (assignedEmails.includes(josephOwner)) {
        audit[month].dashboard['Joseph'] = (audit[month].dashboard['Joseph'] || 0) + 1;
        audit[month].excel['Joseph'] = (audit[month].excel['Joseph'] || 0) + 1;
    }
    
    // Simulate Otros
    const isStaff = assignedEmails.some(email => staffOwners.includes(email));
    if (assignedEmails.length === 0 || !isStaff) {
        audit[month].dashboard['Otros'] = (audit[month].dashboard['Otros'] || 0) + 1;
        audit[month].excel['Otros'] = (audit[month].excel['Otros'] || 0) + 1;
    }
});

console.log(JSON.stringify(audit, null, 2));
