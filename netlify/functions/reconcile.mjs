export const config = { schedule: "*/10 * * * *" };
export default async () => {
  const base=process.env.NEXT_PUBLIC_APP_URL;
  const secret=process.env.CRON_SECRET;
  if(!base||!secret)return new Response("Disabled");
  const response=await fetch(new URL('/api/cron/reconcile',base),{headers:{Authorization:`Bearer ${secret}`},signal:AbortSignal.timeout(24000)});
  if(!response.ok)throw new Error(`Reconciliation returned ${response.status}`);
  return new Response(await response.text(),{status:200});
};
