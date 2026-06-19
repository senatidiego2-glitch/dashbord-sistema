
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

// SIMULATING THE "REDUNDANT" getTicketCreationDate that might be causing issues
function getTicketCreationDate_L272(ticket) {
    const fechaStr = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
    if (!fechaStr) return null;
    const fechaBase = fechaStr.split('.')[0]; 
    const date = new Date(fechaBase.replace(' ', 'T'));
    return isNaN(date.getTime()) ? null : date;
}

function parseDate(raw) {
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

function getTicketCreationDate_L304(ticket) {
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

const audit = [];

data.forEach(ticket => {
    const date1 = getTicketCreationDate_L272(ticket);
    const date2 = getTicketCreationDate_L304(ticket);
    const assignedEmails = getTicketAssignedEmails(ticket);
    
    const josephOwner = 'jhoseph@overskull.pe';
    const isJoseph = assignedEmails.includes(josephOwner);
    const isStaff = assignedEmails.some(email => staffOwners.includes(email));
    
    const info = {
        id: ticket.name,
        creation: ticket.creation,
        date_L272: date1 ? date1.toISOString() : 'null',
        date_L304: date2 ? date2.toISOString() : 'null',
        dateDiff: date1 && date2 ? date1.getTime() !== date2.getTime() : false,
        assignedEmails,
        isJoseph,
        isStaff,
        multiAssigned: assignedEmails.filter(e => staffOwners.includes(e)).length > 1
    };
    
    if (info.dateDiff || info.multiAssigned || (assignedEmails.length > 0 && !isStaff)) {
        audit.push(info);
    }
});

console.log(JSON.stringify(audit, null, 2));
