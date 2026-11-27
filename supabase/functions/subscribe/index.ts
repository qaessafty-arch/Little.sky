// Saves a device's push subscription and time zone, and returns its "I love you" count.
//
//   POST   { subscription, timeZone }  -> { count }   save or refresh a device
//   GET    ?endpoint=...               -> { count }   read the count
//   DELETE { endpoint }                -> { ok }      stop pushes to a device
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { corsHeaders, localTime } from "../_shared/times.ts";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "content-type": "application/json" },
  });
}

function validEndpoint(endpoint: unknown): endpoint is string {
  return typeof endpoint === "string" && endpoint.startsWith("https://") && endpoint.length < 1000;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (req.method === "GET") {
      const endpoint = new URL(req.url).searchParams.get("endpoint");
      if (!validEndpoint(endpoint)) return json({ error: "bad endpoint" }, 400);
      const { data } = await db.from("push_subscriptions")
        .select("love_count").eq("endpoint", endpoint).maybeSingle();
      return json({ count: data?.love_count ?? 0, subscribed: !!data });
    }

    if (req.method === "POST") {
      const { subscription, timeZone } = await req.json();
      const endpoint = subscription?.endpoint;
      const p256dh = subscription?.keys?.p256dh;
      const auth = subscription?.keys?.auth;
      if (!validEndpoint(endpoint) || typeof p256dh !== "string" || typeof auth !== "string") {
        return json({ error: "bad subscription" }, 400);
      }
      const tz = typeof timeZone === "string" && localTime(new Date(), timeZone) ? timeZone : "UTC";
      const { data, error } = await db.from("push_subscriptions")
        .upsert({ endpoint, p256dh, auth, time_zone: tz, updated_at: new Date().toISOString() },
          { onConflict: "endpoint" })
        .select("love_count").single();
      if (error) throw error;
      return json({ count: data.love_count });
    }

    if (req.method === "DELETE") {
      const { endpoint } = await req.json();
      if (!validEndpoint(endpoint)) return json({ error: "bad endpoint" }, 400);
      await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
      return json({ ok: true });
    }

    return json({ error: "method not allowed" }, 405);
  } catch (err) {
    console.error(err);
    return json({ error: "server error" }, 500);
  }
});
