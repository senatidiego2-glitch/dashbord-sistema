
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('data/test_output.json', 'utf16le').trim());

/**
 * ROBUST DATE PARSING FOR ERP
 * Goal: Handle YYYY-MM-DD or YYYY/MM/DD, with/without time, with/without microseconds.
 * Ensuring it is interpreted as LOCAL TIME (as the ERP displays it).
 */
function robustParseERPDate(raw) {
    if (!raw) return null;
    
    // 1. Normalize separators: YYYY/MM/DD -> YYYY-MM-DD
    let normalized = String(raw).replace(/\//g, '-').trim();
    
    // 2. Handle microseconds: .647008 -> .647 (JS only supports ms)
    // Regex matches the decimal part and captures only the first 3 digits
    normalized = normalized.replace(/\.(\d{3})\d+/, '.$1');
    
    // 3. Format for Date constructor
    // "YYYY-MM-DD HH:MM:SS" is widely supported as local time.
    // However, for maximum safety across browsers, we can manually parse it.
    const parts = normalized.split(/[\sT]/);
    const datePart = parts[0]; // YYYY-MM-DD
    const timePart = parts[1] || "00:00:00";
    
    const [year, month, day] = datePart.split('-').map(Number);
    const timeMatch = timePart.match(/(\d{2}):(\d{2}):(\d{2})(\.(\d{3}))?/);
    
    if (!timeMatch) return new Date(year, month - 1, day);
    
    const hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    const seconds = parseInt(timeMatch[3], 10);
    const ms = timeMatch[5] ? parseInt(timeMatch[5], 10) : 0;
    
    // Using new Date(year, monthIndex, day, hours, minutes, seconds, milliseconds)
    // ALWAYS creates a date in LOCAL TIME.
    const date = new Date(year, month - 1, day, hours, minutes, seconds, ms);
    
    return isNaN(date.getTime()) ? null : date;
}

/**
 * RANGE LOGIC: Robust 00:00:00.000 to 23:59:59.999
 */
function isInRange(ticketDate, startStr, endStr) {
    if (!ticketDate) return false;
    
    const [sy, sm, sd] = startStr.split('-').map(Number);
    const [ey, em, ed] = endStr.split('-').map(Number);
    
    const rangeStart = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
    const rangeEnd = new Date(ey, em - 1, ed, 23, 59, 59, 999);
    
    return ticketDate >= rangeStart && ticketDate <= rangeEnd;
}

// TEST CASES
const ticketsToTest = data.filter(t => t.name === 'INC-010811' || t.name === 'INC-010693');

console.log("=== AUDIT VALIDATION (ROBUST PARSING) ===");
ticketsToTest.forEach(t => {
    const parsed = robustParseERPDate(t.creation);
    const start = "2026-04-01";
    const end = "2026-04-30";
    const included = isInRange(parsed, start, end);
    
    console.log(`Ticket: ${t.name}`);
    console.log(`  Raw ERP:      ${t.creation}`);
    console.log(`  Parsed Local: ${parsed.toString()}`);
    console.log(`  Timestamp MS: ${parsed.getTime()}`);
    console.log(`  In April?     ${included ? "✅ YES" : "❌ NO"}`);
});

// Test additional formats
const formats = [
    "2026-04-30 23:59:59.647008",
    "2026-04-30 23:59:59",
    "2026/04/30 23:59:59"
];

console.log("\n=== FORMAT COMPATIBILITY TEST ===");
formats.forEach(f => {
    const p = robustParseERPDate(f);
    console.log(`Raw: ${f} -> Parsed: ${p ? p.toLocaleString() : 'FAIL'}`);
});
