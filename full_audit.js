
const fs = require('fs');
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

function parseDate(raw) {
    if (!raw) return null;
    const value = String(raw).replace(' ', 'T');
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

// Logic 1: Strict parse (current)
function getDateStrict(ticket) {
    return parseDate(ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en);
}

// Logic 2: Split parse (the redundant one that was overwritten)
function getDateSplit(ticket) {
    const raw = ticket.creation || ticket.created_at || ticket.fecha_creacion || ticket.creado_en;
    if (!raw) return null;
    const base = raw.split('.')[0];
    return new Date(base.replace(' ', 'T'));
}

function getEmails(ticket) {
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

const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
const report = {};

months.forEach(m => {
    report[m] = { erp_total: 0, Joseph: { strict: 0, split: 0 }, Otros: { strict: 0, split: 0 }, discrepancies: [] };
});

data.forEach(t => {
    const dStrict = getDateStrict(t);
    const dSplit = getDateSplit(t);
    if (!dStrict) return;

    const m = dStrict.getFullYear() + '-' + String(dStrict.getMonth() + 1).padStart(2, '0');
    if (!report[m]) return;

    report[m].erp_total++;
    const emails = getEmails(t);
    const isJoseph = emails.includes('jhoseph@overskull.pe');
    const isStaff = emails.some(e => staffOwners.includes(e));

    // Simulation of date filter for the end of the month
    // Let's assume we filter from 01 to 30/31
    const lastDay = new Date(dStrict.getFullYear(), dStrict.getMonth() + 1, 0);
    const dateTo = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate(), 23, 59, 59);

    if (isJoseph) {
        if (dStrict <= dateTo) report[m].Joseph.strict++;
        if (dSplit <= dateTo) report[m].Joseph.split++;
    }
    
    if (emails.length === 0 || !isStaff) {
        if (dStrict <= dateTo) report[m].Otros.strict++;
        if (dSplit <= dateTo) report[m].Otros.split++;
    }

    if (isJoseph && dStrict > dateTo && dSplit <= dateTo) {
        report[m].discrepancies.push({ id: t.name, reason: 'Date boundary (ms excluded)', type: 'Joseph' });
    }
    if ((emails.length === 0 || !isStaff) && dStrict > dateTo && dSplit <= dateTo) {
        report[m].discrepancies.push({ id: t.name, reason: 'Date boundary (ms excluded)', type: 'Otros' });
    }
});

console.log(JSON.stringify(report, null, 2));
