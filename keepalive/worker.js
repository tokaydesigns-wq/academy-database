// Keeps the Supabase free project awake. Supabase pauses a free project after about a week with
// no use, which could happen if the gym is closed for a while. This Cloudflare Worker runs on a
// schedule (every 3 days) and makes one tiny request to the database.
//
// It uses the public anon key from config.js. That key can't read any member data (the database
// answers "permission denied"), but the request still reaches the database, which is all that's
// needed. Never put the service_role key here.
//
// Set up by hand in the Cloudflare dashboard as the Worker "academy-keepalive" (not deployed from
// this repo): this file pasted into its code editor, plus a Cron Trigger "0 9 */3 * *" under
// Settings > Trigger events. Opening the Worker's address runs a check-in on the spot.

const SUPABASE_URL = 'https://uyafarruajkltsyofrwq.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5YWZhcnJ1YWprbHRzeW9mcndxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM2NDAyMDUsImV4cCI6MjEwOTIxNjIwNX0.G3ndpqG93lFBlCWgHimpa6w_rbFJ3wrSiddNjwes4sM';

async function checkIn() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/members?select=id&limit=1`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }
  });
  // 401 "permission denied" is expected and fine: the database answered.
  const ok = res.status === 200 || res.status === 401;
  console.log(`Check-in: HTTP ${res.status}${ok ? ' (database is awake)' : ' (unexpected)'}`);
  return { ok, status: res.status };
}

export default {
  // Runs on the cron schedule set in the Worker's Settings > Triggers.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(checkIn());
  },
  // Opening the Worker's address runs a check-in by hand and shows the result.
  async fetch() {
    const { ok, status } = await checkIn();
    return new Response(ok ? `Database is awake (HTTP ${status}).` : `Unexpected answer: HTTP ${status}.`,
      { status: ok ? 200 : 502 });
  }
};
