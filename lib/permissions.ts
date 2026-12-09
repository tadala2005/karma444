export const permissions=['catalog','finance','support','content','checkin','staff'] as const;
export type Permission=typeof permissions[number];
// Empty list preserves existing administrator access. Restricted staff never use legacy full-access pages.
export function permits(role:string, grants:string[], scope?:Permission){return role==='ADMIN'&&(grants.length===0||!!scope&&grants.includes(scope));}
