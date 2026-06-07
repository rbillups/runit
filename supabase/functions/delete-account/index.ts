/**
 * delete-account — Supabase Edge Function
 *
 * Deletes the authenticated user's profile, RSVPs, created runs, and auth record.
 * Requires SUPABASE_SERVICE_ROLE_KEY (Edge Function secret only).
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "Server misconfigured" }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();

  if (userError || !user) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const userId = user.id;

  const { error: rsvpError } = await admin
    .from("rsvps")
    .delete()
    .eq("user_id", userId);

  if (rsvpError) {
    console.error("delete-account rsvps", rsvpError.message);
    return jsonResponse({ error: "Could not delete RSVPs" }, 500);
  }

  const { error: runsError } = await admin
    .from("runs")
    .delete()
    .eq("creator_id", userId);

  if (runsError) {
    console.error("delete-account runs", runsError.message);
    return jsonResponse({ error: "Could not delete runs" }, 500);
  }

  const { error: profileError } = await admin
    .from("profiles")
    .delete()
    .eq("id", userId);

  if (profileError) {
    console.error("delete-account profiles", profileError.message);
    return jsonResponse({ error: "Could not delete profile" }, 500);
  }

  await admin
    .from("account_deletion_requests")
    .update({ status: "completed", processed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "pending");

  const { error: deleteUserError } = await admin.auth.admin.deleteUser(userId);

  if (deleteUserError) {
    console.error("delete-account auth", deleteUserError.message);
    return jsonResponse({ error: "Could not delete auth user" }, 500);
  }

  return jsonResponse({ deleted: true });
});
