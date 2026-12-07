export const roles = ['OWNER', 'CONTENT_EDITOR', 'LEAD_MANAGER', 'RECRUITER'] as const;
export type Role = typeof roles[number];
export type Permission = 'content' | 'publish' | 'leads' | 'export' | 'jobs' | 'media' | 'company' | 'rates' | 'staff' | 'audit';
const grants: Record<Role, Permission[]> = {
  OWNER: ['content','publish','leads','export','jobs','media','company','rates','staff','audit'],
  CONTENT_EDITOR: ['content','media'],
  LEAD_MANAGER: ['leads'],
  RECRUITER: ['jobs'],
};
export const permits = (role: Role, permission: Permission) => grants[role].includes(permission);
