// Keeps the Supabase free project awake. Supabase pauses a free project after a week with too
// little database activity, and says "a few requests a day" is typically enough to avoid it.
// This Cloudflare Worker asks the database one tiny question every hour.
//
// It uses the public anon key from config.js and calls is_staff(), which answers "false" to
// anyone not signed in. No member data is read. Never put the service_role key here.
//
// Set up by hand in the Cloudflare dashboard as the Worker "academy-keepalive" (not deployed from
// this repo): this file pasted into its code editor, plus a Cron Trigger "0 * * * *" under
// Settings > Trigger events. Opening the Worker's address runs a check-in on the spot.

const SUPABASE_URL = 'https://uyafarruajkltsyofrwq.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5YWZhcnJ1YWprbHRzeW9mcndxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM2NDAyMDUsImV4cCI6MjEwOTIxNjIwNX0.G3ndpqG93lFBlCWgHimpa6w_rbFJ3wrSiddNjwes4sM';

async function checkIn() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_staff`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
    body: '{}'
  });
  console.log(`Check-in: HTTP ${res.status}`);
  return res;
}

export default {
  // Runs on the cron schedule. A failed check-in throws, so it shows as an error in Cloudflare.
  async scheduled() {
    const res = await checkIn();
    if (!res.ok) throw new Error(`Check-in failed: HTTP ${res.status}`);
  },
  // Opening the Worker's address runs a check-in by hand and shows the result.
  async fetch() {
    const { ok, status } = await checkIn();
    return new Response(ok ? `Database is awake (HTTP ${status}).` : `Check-in failed: HTTP ${status}.`,
      { status: ok ? 200 : 502 });
  }
};
