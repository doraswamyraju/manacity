/**
 * One-time safe cleanup script to remove leaked/shared LetsTrack tenant keys (e.g. VR Here)
 * from unrelated ManaCity BusinessGroup records.
 *
 * Usage:
 *   node src/scripts/cleanupSharedLetsTrackTenants.js            (dry-run preview — no DB changes)
 *   node src/scripts/cleanupSharedLetsTrackTenants.js --apply    (clears collided/SuperAdmin/unallotted keys)
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { isVrHereBusiness } = require('../services/letsTrackService');

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');

async function run() {
  console.log(`\n=== LetsTrack Tenant Isolation Cleanup (${APPLY ? 'APPLY MODE' : 'DRY-RUN MODE'}) ===\n`);

  const groups = await prisma.businessGroup.findMany({
    select: {
      id: true,
      name: true,
      isAllotted: true,
      letsTrackTenantId: true,
      letsTrackApiKey: true,
      owner: { select: { id: true, email: true, role: true } }
    },
    orderBy: { createdAt: 'asc' }
  });

  // Count how many distinct BusinessGroups share each tenantId or apiKey
  const tenantCounts = {};
  const keyCounts = {};
  for (const bg of groups) {
    if (bg.letsTrackTenantId) {
      tenantCounts[bg.letsTrackTenantId] = (tenantCounts[bg.letsTrackTenantId] || 0) + 1;
    }
    if (bg.letsTrackApiKey) {
      keyCounts[bg.letsTrackApiKey] = (keyCounts[bg.letsTrackApiKey] || 0) + 1;
    }
  }

  const toScrub = [];

  for (const bg of groups) {
    if (!bg.letsTrackApiKey && !bg.letsTrackTenantId) continue;

    const reasons = [];
    const vrHere = isVrHereBusiness(bg.name);

    if (bg.isAllotted === false) {
      reasons.push('Unallotted/unclaimed business');
    }
    if (bg.owner?.role === 'SUPER_ADMIN' && !vrHere) {
      reasons.push(`Owned by SUPER_ADMIN (${bg.owner?.email})`);
    }
    if (bg.letsTrackTenantId && tenantCounts[bg.letsTrackTenantId] > 1 && !vrHere) {
      reasons.push(`Shared letsTrackTenantId (${bg.letsTrackTenantId} used by ${tenantCounts[bg.letsTrackTenantId]} businesses)`);
    }
    if (bg.letsTrackApiKey && keyCounts[bg.letsTrackApiKey] > 1 && !vrHere) {
      reasons.push(`Shared letsTrackApiKey (used by ${keyCounts[bg.letsTrackApiKey]} businesses)`);
    }

    if (reasons.length > 0) {
      toScrub.push({ bg, reasons });
    }
  }

  console.log(`Scanned ${groups.length} BusinessGroups. Found ${toScrub.length} record(s) with leaked/shared LetsTrack bindings:\n`);

  if (toScrub.length === 0) {
    console.log('All BusinessGroups have clean, isolated LetsTrack bindings.');
    return;
  }

  console.table(
    toScrub.map(({ bg, reasons }) => ({
      name: bg.name,
      owner: bg.owner?.email || 'N/A',
      role: bg.owner?.role || 'N/A',
      allotted: bg.isAllotted !== false,
      tenantId: bg.letsTrackTenantId || 'NONE',
      reason: reasons.join('; ')
    }))
  );

  if (!APPLY) {
    console.log('\nDry-run complete. Re-run with `--apply` to clear letsTrackApiKey & letsTrackTenantId on these records.');
    return;
  }

  let updated = 0;
  for (const { bg } of toScrub) {
    await prisma.businessGroup.update({
      where: { id: bg.id },
      data: {
        letsTrackApiKey: null,
        letsTrackTenantId: null
      }
    });
    updated++;
  }

  console.log(`\nSuccessfully cleared leaked/shared LetsTrack keys from ${updated} BusinessGroup(s).`);
}

run()
  .catch((err) => {
    console.error('Cleanup script error:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
