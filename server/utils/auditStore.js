import crypto from 'crypto';

const auditEvents = [
  {
    id: 'aud_init_1',
    event: 'RBAC Policy Initialized',
    details: 'Zero-Trust Role-Based Access Control enforcement active across all API & Socket routes.',
    actor: 'system@quizbee.com',
    actorRole: 'system',
    timestamp: new Date().toISOString(),
    status: 'success',
    ip: '127.0.0.1',
  },
];

export const recordAuditEvent = ({ event, details, actor = 'anonymous', actorRole = 'unknown', status = 'success', ip = 'unknown' }) => {
  const entry = {
    id: `aud_${crypto.randomBytes(4).toString('hex')}`,
    event,
    details,
    actor,
    actorRole,
    timestamp: new Date().toISOString(),
    status,
    ip,
  };
  auditEvents.unshift(entry);
  if (auditEvents.length > 200) auditEvents.pop();
  return entry;
};

export const getAuditEvents = () => auditEvents;
