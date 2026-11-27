// Runs every minute (pg_cron). For each device whose local time is a matching
// time, counts one "I love you" and sends it as a push notification.
// Only callable with the x-cron-secret header.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import webpush from "npm:web-push@3.6.7";
import { localTime, MATCHING_TIMES } from "../_shared/times.ts";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:love@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Sub = { endpoint: string; p256dh: string; auth: string; time_zone: string };

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }

  const now = new Date();
  const { data: subs, error } = await db.from("push_subscriptions")
    .select("endpoint, p256dh, auth, time_zone");
  if (error) {
    console.error(error);
    return new Response("db error", { status: 500 });
  }

  let sent = 0;
  await Promise.allSettled((subs as Sub[]).map(async (sub) => {
    const local = localTime(now, sub.time_zone);
    if (!local || !MATCHING_TIMES.has(local.hm)) return;
    const key = `${local.date} ${local.hm}`;

    // Count it once: only the first run for this minute gets a row back.
    const { data: rows } = await db.rpc("claim_love", { p_endpoint: sub.endpoint, p_key: key });
    const count = rows?.[0]?.love_count;
    if (count == null) return;

    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: "I love you 💙", body: `It's ${local.hm}.`, time: local.hm, count }),
        { TTL: 60 * 10, urgency: "high", topic: "love" },
      );
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        // The device unsubscribed or the subscription expired.
        await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      } else {
        console.error("push failed", status, err);
      }
    }
  }));

  return new Response(JSON.stringify({ checked: subs?.length ?? 0, sent }), {
    headers: { "content-type": "application/json" },
  });
});
