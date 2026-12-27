const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PROVISION_SECRET = process.env.LETSTRACK_PROVISION_SECRET || 'letstrack_manacity_internal_secret_2026';

const isVrHereBusiness = (name = '') => /vr\s*here/i.test(String(name));

/**
 * Determines whether a BusinessGroup is eligible for LetsTrack tenant provisioning.
 * Strictly blocks Super Admin accounts, unallotted/unclaimed profiles, and placeholder emails
 * so they can NEVER bind to the VR Here / Super Admin LetsTrack tenant.
 */
function shouldProvisionLetsTrackForBusiness({ businessGroup, ownerUser, ownerEmail, allowSuperAdminExplicit = false }) {
  if (!businessGroup) return { allowed: false, reason: 'Missing businessGroup' };
  if (businessGroup.isAllotted === false) {
    return { allowed: false, reason: 'Business is unallotted/unclaimed' };
  }
  if (!allowSuperAdminExplicit && ownerUser && ownerUser.role === 'SUPER_ADMIN' && !isVrHereBusiness(businessGroup.name)) {
    return { allowed: false, reason: 'Owner is SUPER_ADMIN (blocked to prevent shared VR Here tenant collision)' };
  }

  const email = (ownerEmail || businessGroup.email || ownerUser?.email || '').trim().toLowerCase();
  if (!email || email === 'business@manacity.in') {
    return { allowed: false, reason: 'Missing or placeholder owner email' };
  }

  const excludedEmails = (process.env.LETSTRACK_EXCLUDED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!allowSuperAdminExplicit && excludedEmails.includes(email) && !isVrHereBusiness(businessGroup.name)) {
    return { allowed: false, reason: `Owner email ${email} is in LETSTRACK_EXCLUDED_EMAILS` };
  }

  return { allowed: true, email };
}

/**
 * Verifies that a provisioned LetsTrack apiKey / tenantId is NOT already assigned to another
 * BusinessGroup in ManaCity (prevents cross-tenant push notification leaks).
 */
async function isDuplicateLetsTrackAssignment({ businessGroupId, apiKey, tenantId }) {
  const orConditions = [];
  if (apiKey) orConditions.push({ letsTrackApiKey: apiKey });
  if (tenantId) orConditions.push({ letsTrackTenantId: tenantId });
  if (orConditions.length === 0) return false;

  const conflict = await prisma.businessGroup.findFirst({
    where: {
      OR: orConditions,
      ...(businessGroupId ? { id: { not: businessGroupId } } : {})
    },
    select: { id: true, name: true }
  });

  if (conflict) {
    console.warn(
      `[LetsTrack Isolation] Refused duplicate LetsTrack credentials for BusinessGroup ${businessGroupId || 'NEW'} — already bound to "${conflict.name}" (${conflict.id}).`
    );
    return true;
  }

  return false;
}

/**
 * Provisions an isolated tenant and admin user in LetsTrack for an allotted ManaCity business.
 * @param {Object} params
 * @param {string} [params.businessGroupId]
 * @param {Object} [params.businessGroup]
 * @param {Object} [params.ownerUser]
 * @param {string} params.businessName
 * @param {string} [params.domain]
 * @param {string} params.ownerName
 * @param {string} params.ownerEmail
 * @returns {Promise<{ apiKey: string, tenantId: string } | null>}
 */
async function provisionLetsTrackTenantWithDetails({
  businessGroupId,
  businessGroup,
  ownerUser,
  businessName,
  domain,
  ownerName,
  ownerEmail,
  allowSuperAdminExplicit = false
}) {
  if (!businessName) {
    console.error('[LetsTrack Provisioning] Missing businessName');
    return { ok: false, apiKey: null, tenantId: null, error: 'Missing businessName' };
  }

  const eligibility = shouldProvisionLetsTrackForBusiness({
    businessGroup: businessGroup || { id: businessGroupId, name: businessName, isAllotted: true },
    ownerUser,
    ownerEmail,
    allowSuperAdminExplicit
  });

  if (!eligibility.allowed) {
    console.log(`[LetsTrack Isolation] Skipping provisioning for "${businessName}": ${eligibility.reason}`);
    return { ok: false, apiKey: null, tenantId: null, error: eligibility.reason };
  }

  const resolvedEmail = eligibility.email;
  const normalizedDomain = domain
    ? (domain.startsWith('http') ? domain : `https://${domain}`)
    : (businessGroupId ? `https://manacity.in/site/${businessGroupId}` : 'https://manacity.in');

  const urlsToTry = [
    process.env.LETSTRACK_API_URL,
    'http://127.0.0.1:5004',
    'http://localhost:5004',
    'https://livechat.vrhere.in'
  ].filter(Boolean);

  let lastError = 'Could not reach LetsTrack provisioning API.';

  for (const baseUrl of urlsToTry) {
    try {
      const response = await fetch(`${baseUrl}/api/internal/provision-tenant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-provision-secret': PROVISION_SECRET
        },
        body: JSON.stringify({
          manacityBusinessGroupId: businessGroupId || businessGroup?.id || undefined,
          tenantName: businessName,
          domain: normalizedDomain,
          adminName: ownerName || businessName,
          email: resolvedEmail
        })
      });

      if (response.ok) {
        const data = await response.json();
        const apiKey = data.tenant?.apiKey || null;
        const tenantId = data.tenant?.id || null;

        if (!apiKey || !tenantId) {
          console.warn('[LetsTrack Provisioning] Incomplete response from', baseUrl);
          lastError = 'LetsTrack returned an incomplete tenant response.';
          return { ok: false, apiKey: null, tenantId: null, error: lastError };
        }

        // Strict cross-tenant guard: reject if another ManaCity business already holds this tenant/key
        const isDuplicate = await isDuplicateLetsTrackAssignment({
          businessGroupId: businessGroupId || businessGroup?.id,
          apiKey,
          tenantId
        });
        if (isDuplicate) {
          return {
            ok: false,
            apiKey: null,
            tenantId: null,
            error: `Email "${resolvedEmail}" matched an existing LetsTrack tenant already bound to another ManaCity business. Enter a unique LetsTrack Admin Email for this business (or paste its unique Widget Key).`
          };
        }

        console.log('[LetsTrack Provisioning] Provisioned isolated tenant via', baseUrl, 'Tenant ID:', tenantId);
        return { ok: true, apiKey, tenantId, email: resolvedEmail, error: null };
      }

      const errorText = await response.text();
      lastError = `LetsTrack API (${response.status}): ${errorText.slice(0, 180)}`;
      console.warn('[LetsTrack Provisioning] Attempt at', baseUrl, 'failed:', response.status, errorText);
    } catch (err) {
      lastError = err.message;
      console.warn('[LetsTrack Provisioning] Connection error trying', baseUrl, err.message);
    }
  }

  console.error('[LetsTrack Provisioning] All fallback endpoints failed for owner:', resolvedEmail);
  return { ok: false, apiKey: null, tenantId: null, error: lastError };
}

async function provisionLetsTrackTenant(params) {
  const res = await provisionLetsTrackTenantWithDetails(params);
  return res.ok ? { apiKey: res.apiKey, tenantId: res.tenantId } : null;
}

module.exports = {
  provisionLetsTrackTenant,
  provisionLetsTrackTenantWithDetails,
  shouldProvisionLetsTrackForBusiness,
  isDuplicateLetsTrackAssignment,
  isVrHereBusiness
};
