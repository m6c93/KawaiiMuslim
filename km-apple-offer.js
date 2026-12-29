// Show the offer in the current WKWebView: account-page links open the native parent menu.
let currentOffer;

async function loadAccountTools() {
  const sources = [
    ["supabase", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"],
    ["KM_CONFIG", "/km-config.js"],
    ["KMAuth", "/km-auth.js?v=family-flow-3"]
  ];
  for (const [name, src] of sources) {
    if (window[name]) continue;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Connexion indisponible. Réessaie dans un instant."));
      document.head.append(script);
    });
  }
  return window.KMAuth;
}

const plans = ["family_1_child", "family_2_children", "family_3_children"];

export async function openAppleOffer() {
  if (currentOffer) return;
  const dialog = document.createElement("dialog");
  currentOffer = dialog;
  dialog.className = "km-apple-offer";
  dialog.setAttribute("aria-labelledby", "km-apple-offer-title");
  dialog.innerHTML = `<button type="button" class="km-offer-close" aria-label="Fermer">×</button>
    <h2 id="km-apple-offer-title">Choisis ta formule</h2>
    <p>Pour les nouveaux abonnés éligibles, les 7 premiers jours sont gratuits.</p>
    <a class="km-offer-signin" href="/Connexion.dc.html" hidden>Déjà un compte ? Se connecter</a>
    <div class="km-offer-plans"></div>
    <p role="status" aria-live="polite">Chargement des formules Apple…</p>
    <button class="km-offer-retry" type="button" hidden>Réessayer</button>
    <button class="km-offer-restore" type="button" hidden>Restaurer mes achats Apple</button>
    <p class="km-offer-terms">Renouvellement mensuel automatique après l’essai. Annulation dans les réglages Apple.
    <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Conditions</a> · <a href="/Confidentialite.dc.html">Confidentialité</a></p>`;
  const status = dialog.querySelector('[role="status"]');
  const choices = dialog.querySelector(".km-offer-plans");
  const close = dialog.querySelector(".km-offer-close");
  const retry = dialog.querySelector(".km-offer-retry");
  const signin = dialog.querySelector(".km-offer-signin");
  const restore = dialog.querySelector(".km-offer-restore");
  let busy = false;
  signin.onclick = event => { if (busy) event.preventDefault(); };
  close.onclick = () => { if (!busy) dialog.close(); };
  dialog.addEventListener("cancel", e => { if (busy) e.preventDefault(); });
  dialog.addEventListener("close", () => { dialog.remove(); currentOffer = null; }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
  const apple = window.KMApple;
  if (!apple?.products) {
    signin.hidden = false;
    status.textContent = "Le paiement App Store est indisponible. Rouvre Kawaii Muslim World sur ton iPhone.";
    return;
  }

  async function load() {
    retry.hidden = true;
    restore.hidden = true;
    signin.hidden = true;
    choices.replaceChildren();
    status.textContent = "Chargement des formules Apple…";
    try {
      const auth = await loadAccountTools();
      const session = await auth.getSession();
      if (!dialog.open) return;
      const resume = url => auth.withCheckoutTarget?.(url) || url;
      const showProfiles = () => {
        signin.href = resume("/Profils.dc.html");
        signin.textContent = "Retrouver mes profils";
        signin.hidden = false;
      };
      signin.href = resume("/Connexion.dc.html");
      signin.hidden = Boolean(session);
      if (session) {
        const subscription = await auth.getSubscription();
        if (["active", "trialing", "past_due"].includes(subscription?.status)) {
          status.textContent = subscription.status === "past_due"
            ? "Un paiement est à régulariser dans ton compte. Ne souscris pas à nouveau."
            : "Ton compte possède déjà un abonnement.";
          showProfiles();
          return;
        }
      }
      if (!session && !apple.payBeforeAccount) {
        status.textContent = "Cette version demande une connexion avant le paiement Apple.";
        signin.hidden = false;
        return;
      }
      if (apple.payBeforeAccount && (await apple.pending()).paid) {
        if (!dialog.open) return;
        status.textContent = "Ton achat est déjà enregistré.";
        if (session) await auth.completeAppleSignup();
        if (dialog.open) location.assign(resume(session ? "/Profils.dc.html" : "/Inscription.dc.html?apple_paid=1"));
        return;
      }
      restore.hidden = !session;
      restore.onclick = async () => {
        if (busy) return;
        busy = true;
        choices.inert = true;
        close.disabled = true;
        try {
          const result = await auth.restoreApplePurchases();
          if (result.active) { choices.replaceChildren(); showProfiles(); restore.hidden = true; }
          status.textContent = result.active ? "Ton abonnement est restauré." : "Aucun abonnement actif à restaurer.";
        } catch (error) {
          status.textContent = auth.friendlyError(error);
        } finally {
          close.disabled = false;
          choices.inert = false;
          busy = false;
        }
      };
      const {products} = await apple.products();
      if (!dialog.open) return;
      plans.forEach((plan, index) => {
        const count = index + 1;
        const product = products.find(p => p.id === "com.kawaiimuslimworld.family" + count + ".monthly");
        if (!product?.price) return;
        const button = document.createElement("button");
        button.type = "button";
        const trial = product.isEligibleForIntroOffer !== false;
        const caption = document.createElement("span");
        const price = document.createElement("strong");
        caption.textContent = count + (count === 1 ? " enfant" : " enfants") + (trial ? " · 7 jours gratuits si éligible" : "");
        price.textContent = (trial ? "Puis " : "") + product.price + " / mois";
        button.append(caption, price);
        button.onclick = async () => {
          if (busy) return;
          busy = true;
          close.disabled = true;
          choices.inert = true;
          status.textContent = "Ouverture de la confirmation Apple…";
          try {
            if (!window.KMApple?.products) throw new Error("Le paiement App Store est indisponible.");
            if (session) await auth.startCheckout(plan, {appleOnly: true});
            else await auth.startAppleSignup(plan);
          } catch (error) {
            status.textContent = auth.friendlyError(error);
          } finally {
            busy = false;
            choices.inert = false;
            close.disabled = false;
          }
        };
        choices.append(button);
      });
      if (!choices.childElementCount) throw new Error("Les formules Apple sont momentanément indisponibles.");
      status.textContent = "";
    } catch (error) {
      status.textContent = error.message || "Les formules Apple sont momentanément indisponibles.";
      retry.hidden = false;
    }
  }
  retry.onclick = load;
  await load();
}
