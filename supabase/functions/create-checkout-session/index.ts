import Stripe from "npm:stripe@22.5.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { PLANS, SITE_URL, type PlanCode } from "../_shared/billing.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://www.kawaiimuslimworld.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
});
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2026-07-29.dahlia",
});

// Only content routes are allowed. Never redirect a family to a URL supplied by the browser.
const destinations = new Set([
  "/applications/kawaii-muslim-story/?episode=4", "/applications/kawaii-muslim-story/?episode=5",
  "/applications/kawaii-muslim-story/?serie=nuit&episode=4",
  "/applications/kawaii-muslim-story/?serie=photo&episode=4",
  "/applications/kawaii-muslim-story/?serie=nuit&episode=5",
  "/applications/kawaii-muslim-story/?serie=photo&episode=5",
  "/applications/kawaii-muslim-story/?serie=nuit&episode=6",
  "/applications/kawaii-muslim-story/?serie=photo&episode=6",
  "/books/tawakkul.html?leaf=5", "/books/miracles-du-coran.html?leaf=6", "/books/hijabi-girls.html",
]);

// Simultaneous taps and retries for the same offer must return the same Stripe session.
// The time window is shorter than the life of a hosted Checkout session.
async function requestKey(scope: string) {
  const bucket = Math.floor(Date.now() / 1800000);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(scope + ":" + bucket));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Méthode non autorisée." }, 405);

  try {
    const authorization = request.headers.get("Authorization") || "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_ANON_KEY") || "",
      { global: { headers: { Authorization: authorization } } },
    );
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return jsonResponse({ error: "Connecte-toi pour choisir une offre." }, 401);

    const body = await request.json().catch(() => ({}));
    const planCode = String(body?.planCode || "") as PlanCode;
    const selectedPlan = PLANS[planCode];
    if (!Object.hasOwn(PLANS, planCode) || !selectedPlan) return jsonResponse({ error: "Cette offre n’existe pas." }, 400);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    );
    const [parent, billing, apple] = await Promise.all([
      admin.from("profiles").select("full_name,email,is_active,role").eq("id", user.id).single(),
      admin.from("subscriptions").select("stripe_customer_id,stripe_subscription_id,status")
        .eq("user_id", user.id).maybeSingle(),
      admin.from("apple_subscriptions").select("user_id").eq("user_id", user.id)
        .eq("environment", "Production").in("apple_status", [1, 4]).is("revoked_at", null)
        .gt("expires_at", new Date().toISOString()).limit(1),
    ]);
    if (parent.error || !parent.data || billing.error || apple.error || !Array.isArray(apple.data)) {
      return jsonResponse({ error: "Vérification de l’abonnement indisponible. Réessaie dans quelques instants." }, 503);
    }
    const profile = parent.data;
    const currentBilling = billing.data;
    if (!profile.is_active || profile.role !== "parent") {
      return jsonResponse({ error: "Connecte-toi avec un compte parent actif." }, 403);
    }
    if (apple.data.length) {
      return jsonResponse({ error: "Ton accès Apple est déjà ouvert. Retrouve-le dans ton compte.", provider: "apple" }, 409);
    }
    if (currentBilling?.stripe_subscription_id && ["active", "trialing", "past_due", "unpaid", "paused"].includes(currentBilling.status)) {
      return jsonResponse({ error: "Un abonnement existe sur le site. Ouvre « Gérer mon abonnement » pour le retrouver.", provider: "stripe" }, 409);
    }
    const next = destinations.has(body.next) ? "&next=" + encodeURIComponent(body.next) : "";
    // Only classify a checkout opened from a locked Aya episode. No client-supplied free text.
    const sources = ["instagram","tiktok","youtube","bio","accueil","boutique","partenaire","qr","direct","partage","appli"];
    const source = next && body.next.startsWith("/applications/kawaii-muslim-story/") && sources.includes(body.ayaSource) ? body.ayaSource : "";
    const campaign = source ? "&aya_source=" + source : "";
    const key = await requestKey([user.id, planCode, next + campaign].join(":"));
    let customerId = currentBilling?.stripe_customer_id || "";
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || profile?.email || undefined,
        name: profile?.full_name || undefined,
        metadata: { supabase_user_id: user.id, app: "kawaii_muslim_world" },
      }, { idempotencyKey: "kmw-customer-" + await requestKey(user.id) });
      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      integration_identifier: "kmw_checkout_" + key.slice(0, 8).replace(/[0-9]/g, digit => String.fromCharCode(103 + Number(digit))),
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: selectedPlan.priceId, quantity: 1 }],
      locale: "fr",
      payment_method_collection: "always",
      success_url: `${SITE_URL}/Profils.dc.html?abonnement=confirme&setup=1&session_id={CHECKOUT_SESSION_ID}${next}`,
      cancel_url: `${SITE_URL}/Compte.dc.html?paiement=annule&plan=${planCode}${next}${campaign}#planOptions`,
      metadata: { supabase_user_id: user.id, plan_code: planCode, ...(source ? {aya_source:source} : {}) },
      subscription_data: {
        trial_period_days: 7,
        trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
        metadata: { supabase_user_id: user.id, plan_code: planCode },
      },
    }, { idempotencyKey: "kmw-session-" + key });

    return jsonResponse({ url: session.url });
  } catch (error) {
    console.error("Checkout unavailable", error instanceof Error ? error.name : "unknown");
    return jsonResponse({ error: "Le paiement ne peut pas s’ouvrir pour le moment. Réessaie dans quelques instants." }, 500);
  }
});
