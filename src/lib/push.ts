import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT || "mailto:trackmate@nextstepai.me";

export function pushConfigured() {
  return Boolean(PUBLIC_KEY && PRIVATE_KEY);
}

interface StoredSubscription { id: string; endpoint: string; p256dh: string; auth: string }

/**
 * Sends a web push to every browser this user has enabled. Dead subscriptions
 * (404 / 410 from the push service) are removed. Missing tables or keys are not
 * errors: the Inbox notification still lands.
 */
export async function sendPushToUser(
  client: SupabaseClient,
  userId: string,
  payload: { title: string; body: string; url?: string; tag?: string },
): Promise<{ sent: number; removed: number }> {
  if (!pushConfigured()) return { sent: 0, removed: 0 };
  webpush.setVapidDetails(SUBJECT, PUBLIC_KEY as string, PRIVATE_KEY as string);

  const { data, error } = await client
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth")
    .eq("user_id", userId);
  if (error) return { sent: 0, removed: 0 };

  let sent = 0;
  let removed = 0;
  for (const row of (data || []) as StoredSubscription[]) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(payload),
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      console.warn("web-push send failed", status, (e as { message?: string }).message);
      if (status === 404 || status === 410) {
        await client.from("push_subscriptions").delete().eq("id", row.id);
        removed++;
      }
    }
  }
  return { sent, removed };
}
