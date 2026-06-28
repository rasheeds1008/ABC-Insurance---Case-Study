// -----------------------------------------------------------------------------
// Deterministic mock data generator for 20,000+ insurance claim records.
// In production these rows come from a paged/filtered/sorted backend endpoint.
// Here we generate them once so the prototype can demonstrate virtualization,
// client/server trade-offs, and RBAC filtering against a realistic volume.
// -----------------------------------------------------------------------------

const CLAIM_TYPES = ['Auto', 'Home', 'Health', 'Life', 'Travel', 'Liability'];
const STATUSES = ['New', 'In Review', 'Pending Docs', 'Approved', 'Denied', 'Escalated'];
const CHANNELS = ['Email', 'SFTP', 'Web Portal', 'Phone', 'Agent'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ADJUSTERS = [
  'A. Morgan', 'B. Chen', 'C. Patel', 'D. Garcia', 'E. Novak',
  'F. Okoro', 'G. Rossi', 'H. Tanaka', 'I. Khan', 'J. Müller',
];
const FIRST = ['John', 'Mary', 'Sam', 'Lena', 'Omar', 'Priya', 'Wei', 'Ana', 'Tom', 'Nina'];
const LAST = ['Doe', 'Smith', 'Lopez', 'Kim', 'Brown', 'Singh', 'Ali', 'Costa', 'Park', 'Reed'];

// Small seedable PRNG (mulberry32) so the dataset is stable across reloads.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];

export function generateClaims(count = 20000, seed = 42) {
  const rand = mulberry32(seed);
  const rows = new Array(count);
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const filedOffsetDays = Math.floor(rand() * 540);
    const dateFiled = new Date(now - filedOffsetDays * 86400000);
    const amount = Math.round((rand() * 250000 + 500) * 100) / 100;
    const docCount = 1 + Math.floor(rand() * 6);

    rows[i] = {
      id: 100000 + i,
      claimNumber: `CLM-${(100000 + i).toString(36).toUpperCase()}`,
      claimant: `${pick(rand, FIRST)} ${pick(rand, LAST)}`,
      policyNumber: `POL-${Math.floor(rand() * 9000000 + 1000000)}`,
      type: pick(rand, CLAIM_TYPES),
      status: pick(rand, STATUSES),
      channel: pick(rand, CHANNELS),
      priority: pick(rand, PRIORITIES),
      amount,
      assignedTo: rand() > 0.12 ? pick(rand, ADJUSTERS) : null,
      dateFiled: dateFiled.toISOString(),
      docCount,
      region: pick(rand, ['NA', 'EU', 'APAC', 'LATAM']),
    };
  }
  return rows;
}
