/* Vérification de l’abonnement avant l’ouverture des espaces membres. */
(() => {
  const page = decodeURIComponent(window.location.pathname.split("/").pop() || "").toLowerCase();
  const protectedPages = new Set([
    "aujourd'hui.dc.html", "aujourd-hui.dc.html", "bibliotheque kawaii muslim.dc.html",
    "atelier.dc.html", "safe place.dc.html", "boutique.dc.html", "coloriage.dc.html",
    "livre.dc.html", "livrecoloriage.dc.html"
  ]);
  const localPreview = /^(127\.0\.0\.1|localhost)$/.test(window.location.hostname)
    && new URLSearchParams(window.location.search).get("preview") === "1";
  if (!protectedPages.has(page) || localPreview || window.__kmAccessGateStarted) return;
  document.documentElement.style.visibility = "hidden";
  const script = document.createElement("script");
  script.src = "/km-access-gate.js?v=subscription-live-1";
  script.onerror = () => { document.documentElement.style.visibility = "visible"; };
  document.head.appendChild(script);
})();

/* Kawaii Muslim — authentification Supabase sécurisée */
window.KMAuth = (() => {
  const ACTIVE_PROFILE_KEY = "km-active-profile-v2";
  const quranProgressOnDevice = /\bKMWAndroid\/[\d.]+\b/.test(navigator.userAgent);
  const APPLE_LOGOUT_PENDING = "km-apple-logout-pending";
  const hasPendingAppleLogout = () => {
    try { return Boolean(window.KMApple) && sessionStorage.getItem(APPLE_LOGOUT_PENDING) === "1"; }
    catch { return false; }
  };
  const clearNativeSession = async () => {
    if (!window.KMApple) return;
    await window.KMApple.clear();
    try { sessionStorage.removeItem(APPLE_LOGOUT_PENDING); } catch {}
  };

  const INACTIVITY_LIMIT = 30 * 60 * 1000;
  let clientInstance = null;
  let inactivityTimer = null;
  let inactivityStarted = false;

  const client = () => {
    if (clientInstance) return clientInstance;
    const config = window.KM_CONFIG || {};
    if (!window.supabase?.createClient || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("Le service de connexion n’est pas encore configuré.");
    }
    clientInstance = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return clientInstance;
  };

  const friendlyError = error => {
    const message = String(error?.message || error || "");
    const status = Number(error?.status || error?.statusCode || 0);

    if (["billing_error", "checkout_unknown", "already_subscribed"].includes(error?.code)) return message;
    if (/invalid login|invalid credentials/i.test(message)) return "E-mail ou mot de passe incorrect.";
    if (/email not confirmed/i.test(message)) return "Confirme d’abord ton adresse e-mail grâce au message reçu.";
    if (/already registered|already been registered|user already exists/i.test(message)) return "Un compte existe déjà avec cet e-mail.";
    if (/weak password|password.*(?:6|8) characters|password should be at least/i.test(message)) return "Choisis un mot de passe d’au moins 8 caractères.";
    if (/email rate limit|over_email_send_rate_limit/i.test(message)) return "Trop d’e-mails ont été envoyés. Attends quelques minutes avant de réessayer.";
    if (/rate limit|too many requests/i.test(message) || status === 429) return "Trop de tentatives ont été effectuées. Attends quelques minutes avant de réessayer.";
    if (/expired|invalid.*(?:token|otp)|otp.*invalid/i.test(message)) return "Ce lien ou ce code a expiré. Demande-en un nouveau.";
    if (/signup.*disabled|signups not allowed/i.test(message)) return "Les inscriptions sont momentanément fermées.";
    if (/schema cache|could not find the table|relation .* does not exist/i.test(message)) {
      return "Cette partie de l’espace est momentanément indisponible. Réessaie dans quelques instants.";
    }
    if (/network|fetch|timeout|timed out|load failed|connection refused|service unavailable/i.test(message) || status >= 500) {
      return "Le service de connexion est momentanément indisponible. Réessaie dans quelques minutes.";
    }
    return message || "Une erreur est survenue. Réessaie doucement.";
  };

  const requireSuccess = result => {
    if (result?.error) {
      // Preserve Supabase error codes for login and confirmation recovery.
      const error = new Error(friendlyError(result.error));
      error.code = result.error.code;
      error.status = result.error.status;
      throw error;
    }
    return result?.data;
  };

  const privateStoragePath = (value, bucket) => {
    const source = String(value || "").trim();
    const privatePrefix = `private://${bucket}/`;
    if (source.startsWith(privatePrefix)) return source.slice(privatePrefix.length);
    try {
      const parsed = new URL(source, window.location.href);
      for (const marker of [
        `/storage/v1/object/public/${bucket}/`,
        `/storage/v1/object/sign/${bucket}/`,
        `/storage/v1/object/authenticated/${bucket}/`
      ]) {
        const markerIndex = parsed.pathname.indexOf(marker);
        if (markerIndex >= 0) return decodeURIComponent(parsed.pathname.slice(markerIndex + marker.length));
      }
    } catch {}
    return "";
  };

  const signedPrivateUrl = async (value, bucket, expiresIn = 15 * 60) => {
    const path = privateStoragePath(value, bucket);
    if (!path) return value;
    const signed = requireSuccess(await client().storage.from(bucket).createSignedUrl(path, expiresIn));
    return signed?.signedUrl || "";
  };

  const getSession = async () => {
    const data = requireSuccess(await client().auth.getSession());
    return data.session || null;
  };

  const startInactivityGuard = () => {
    if (inactivityStarted) return;
    inactivityStarted = true;
    const reset = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(async () => {
        localStorage.removeItem(ACTIVE_PROFILE_KEY);
        if (window.KMApple) await window.KMApple.clear().catch(() => {});
        await client().auth.signOut().catch(() => {});
        window.location.href = "Connexion.dc.html?expired=1";
      }, INACTIVITY_LIMIT);
    };
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach(eventName => {
      window.addEventListener(eventName, reset, { passive: true });
    });
    reset();
  };

  const getProfile = async userId => {
    const result = await client().from("profiles").select("*").eq("id", userId).single();
    return requireSuccess(result);
  };

  const getChildren = async parentId => {
    const result = await client()
      .from("child_profiles")
      .select("*")
      .eq("parent_id", parentId)
      .order("created_at", { ascending: true });
    return requireSuccess(result) || [];
  };

  const coranProgressKey = childId => `km-coran-progress-v2:${childId}`;
  const coranValidationsKey = (parentId, childId) => `km-coran-validations-v1:${parentId}:${childId}`;

  const readLocalCoranData = key => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return {};
    }
  };

  const readLocalQuranProgress = (_parentId, childId) => {
    const { completed = {}, treeEarned = [], treeReview = {} } = readLocalCoranData(coranProgressKey(childId));
    const references = new Set([...Object.keys(completed || {}), ...(Array.isArray(treeEarned) ? treeEarned : [])]);
    const rows = [];
    for (const reference of references) {
      if (!/^\d{1,3}:[1-9]\d{0,2}$/.test(reference)) continue;
      const [surah, verse] = reference.split(":").map(Number);
      if (surah < 1 || surah > 114 || verse > 286) continue;
      const practiced = new Date(completed?.[reference]?.last ?? treeReview?.[reference] ?? NaN);
      rows.push({
        child_profile_id: childId,
        surah,
        verse,
        practiced_at: Number.isFinite(practiced.getTime()) ? practiced.toISOString() : null
      });
    }
    return rows;
  };

  const readLocalQuranValidations = (parentId, childId) => {
    const validations = readLocalCoranData(coranValidationsKey(parentId, childId));
    return Object.entries(validations)
      .filter(([surah, date]) => /^\d{1,3}$/.test(surah) && Number(surah) >= 1 && Number(surah) <= 114
        && typeof date === "string")
      .map(([surah, validated_at]) => ({ child_profile_id: childId, surah: Number(surah), validated_at }));
  };

  const listLocalQuranRows = async (parentId, childId, readRows) => {
    const children = await getChildren(parentId);
    return children.filter(child => !childId || child.id === childId)
      .flatMap(child => readRows(parentId, child.id));
  };

  const getPlannerDays = async () => {
    const session = await getSession();
    if (!session) throw new Error("Connexion requise.");
    const result = await client()
      .from("planner_days")
      .select("id,day,content,updated_at")
      .eq("owner_id", session.user.id)
      .is("child_profile_id", null)
      .order("day", { ascending: true });
    return requireSuccess(result) || [];
  };

  const savePlannerDay = async (day, content) => {
    const session = await getSession();
    if (!session) throw new Error("Connexion requise.");

    const existing = await client()
      .from("planner_days")
      .select("id")
      .eq("owner_id", session.user.id)
      .is("child_profile_id", null)
      .eq("day", day)
      .maybeSingle();
    const row = requireSuccess(existing);

    if (row?.id) {
      return requireSuccess(await client()
        .from("planner_days")
        .update({ content })
        .eq("id", row.id)
        .select()
        .single());
    }

    return requireSuccess(await client().from("planner_days").insert({
      owner_id: session.user.id,
      child_profile_id: null,
      day,
      content
    }).select().single());
  };

  const withArtworkUrls = async rows => {
    return Promise.all((rows || []).map(async artwork => {
      if (!artwork.image_path) return { ...artwork, image_url: artwork.source_url || "" };
      const signed = requireSuccess(await client().storage
        .from("child-artworks")
        .createSignedUrl(artwork.image_path, 60 * 60));
      return { ...artwork, image_url: signed?.signedUrl || "" };
    }));
  };

  const validateArtworkChild = async childId => {
    const session = await getSession();
    if (!session) throw new Error("Connexion requise.");
    const child = requireSuccess(await client().from("child_profiles")
      .select("id,name,avatar")
      .eq("id", childId)
      .eq("parent_id", session.user.id)
      .single());
    return { session, child };
  };

  let contextOwnerId = null;
  const getContext = async () => {
    const session = await getSession();
    if (!session) return null;
    const profile = await getProfile(session.user.id);
    if (["admin", "support", "content_admin"].includes(profile.role)) {
      localStorage.setItem("km-site-preview", "staff");
    }
    if (!profile.is_active) {
      await client().auth.signOut();
      throw new Error("Ce compte est actuellement désactivé. Contacte Kawaii Muslim.");
    }
    const children = await getChildren(session.user.id);
    contextOwnerId = session.user.id;
    startInactivityGuard();
    return { session, user: session.user, profile, children };
  };

  const getMFAStatus = async () => {
    const session = await getSession();
    if (!session) throw new Error("Connexion requise.");
    const levels = requireSuccess(await client().auth.mfa.getAuthenticatorAssuranceLevel());
    const factors = requireSuccess(await client().auth.mfa.listFactors());
    const allTotpFactors = factors?.totp || [];
    const totpFactors = allTotpFactors.filter(factor => factor.status === "verified");
    return {
      currentLevel: levels?.currentLevel || "aal1",
      nextLevel: levels?.nextLevel || "aal1",
      factors: totpFactors,
      unverifiedFactors: allTotpFactors.filter(factor => factor.status !== "verified")
    };
  };

  const clearUnverifiedMFAFactors = async factors => {
    for (const factor of factors || []) {
      requireSuccess(await client().auth.mfa.unenroll({ factorId: factor.id }));
    }
  };

  const enrollMFA = async () => {
    const session = await getSession();
    if (!session) throw new Error("Connexion requise.");
    const data = requireSuccess(await client().auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Kawaii Muslim Admin"
    }));
    return {
      factorId: data.id,
      qrCode: data.totp?.qr_code || "",
      secret: data.totp?.secret || "",
      uri: data.totp?.uri || ""
    };
  };

  const verifyMFACode = async ({ factorId, code }) => {
    const cleanCode = String(code || "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error("Entre le code à 6 chiffres de ton application.");
    }
    const challenge = requireSuccess(await client().auth.mfa.challenge({ factorId }));
    return requireSuccess(await client().auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: cleanCode
    }));
  };

  const childGender = selection => selection?.gender === "boy" || selection?.avatar === "👦" ? "boy" : "girl";

  const setActiveProfile = selection => {
    const clean = selection?.type === "child"
      ? { type: "child", id: String(selection.id), name: String(selection.name || ""), avatar: String(selection.avatar || "🐤"), gender: childGender(selection) }
      : { type: "parent", id: null, ownerId: contextOwnerId, name: String(selection?.name || ""), avatar: String(selection?.avatar || "🌸") };
    localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event("km-profile-selected"));
    return clean;
  };

  const getActiveProfile = () => {
    try {
      return JSON.parse(localStorage.getItem(ACTIVE_PROFILE_KEY)) || { type: "parent", id: null };
    } catch {
      return { type: "parent", id: null };
    }
  };

  const clearActiveProfile = () => {
    localStorage.removeItem(ACTIVE_PROFILE_KEY);
  };

  const validateActiveProfile = context => {
    const active = getActiveProfile();
    if (active.type !== "child") {
      return setActiveProfile({
        type: "parent",
        name: context.profile.full_name,
        avatar: context.profile.avatar
      });
    }
    const child = context.children.find(item => item.id === active.id);
    if (!child) {
      return setActiveProfile({
        type: "parent",
        name: context.profile.full_name,
        avatar: context.profile.avatar
      });
    }
    return setActiveProfile({ type: "child", ...child });
  };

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
  const checkoutTarget = (search = window.location.search) => {
    const params = new URLSearchParams(search);
    const path = window.location.pathname;
    const story = "/applications/kawaii-muslim-story/";
    const episode = path === story || path === story + "index.html"
      ? story + (["nuit","photo"].includes(params.get("serie")) ? "?serie="+params.get("serie")+"&episode=" : "?episode=") + params.get("episode")
      : "";
    const next = {
      "/books/tawakkul-decouverte.html": "/books/tawakkul.html?leaf=5",
      "/books/miracles-decouverte.html": "/books/miracles-du-coran.html?leaf=6",
      "/books/hijabi-decouverte.html": "/books/hijabi-girls.html",
    }[path] || episode || params.get("next");
    return destinations.has(next) ? next : "";
  };
  const withCheckoutTarget = url => {
    const next = checkoutTarget();
    // Inline Apple offers also run in subdirectories such as /books/.
    if (!next) return window.location.pathname?.lastIndexOf("/") > 0 && !url.startsWith("/") ? "/" + url : url;
    const target = new URL(url, window.location.origin);
    target.searchParams.set("next", next);
    const urlWithTarget = target.pathname + target.search + target.hash;
    return window.KMAya?.link?.(urlWithTarget) || urlWithTarget;
  };

  let checkoutPending = false;
  const billingRequest = async (endpoint, body) => {
    const checkout = endpoint === "create-checkout-session";
    let result;
    try {
      result = await client().functions.invoke(endpoint, { body });
    } catch (error) { result = {error}; }
    if (result.data?.url && !result.error) return result.data.url;
    const response = result.error?.context;
    const status = Number(response?.status || result.error?.status || 0);
    const detail = await response?.json?.().catch(() => null);
    let code = "billing_error";
    let message = "L’espace de gestion ne peut pas s’ouvrir. Réessaie dans quelques instants.";
    if (status === 401) message = "Ta session a expiré. Reconnecte-toi pour continuer.";
    else if (status === 409) {
      code = "already_subscribed";
      message = detail?.provider === "apple"
        ? "Ton compte dispose déjà d’un accès Apple. Retrouve-le dans ton compte."
        : "Un abonnement existe déjà. Vérifie ton compte avant de continuer.";
    } else if (status === 503) message = "Impossible de vérifier l’abonnement. Réessaie dans quelques instants.";
    else if (status === 403) message = "Utilise un compte parent actif pour continuer.";
    else if (checkout) {
      code = "checkout_unknown";
      message = "Le paiement ne s’est pas ouvert. Vérifie d’abord ton abonnement dans ton compte.";
    }
    throw Object.assign(new Error(message), { status, code });
  };

  return {
    checkoutTarget,
    withCheckoutTarget,
    client,
    friendlyError,
    getSession,
    getContext,
    getMFAStatus,
    enrollMFA,
    verifyMFACode,
    clearUnverifiedMFAFactors,
    getActiveProfile,
    clearActiveProfile,
    validateActiveProfile,
    setActiveProfile,
    getPlannerDays,
    savePlannerDay,
    startInactivityGuard,

    listReadingProgress: async childId => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      let query = client().from("reading_progress")
        .select("*")
        .eq("parent_id", session.user.id)
        .order("last_read_at", { ascending: false });
      if (childId) query = query.eq("child_profile_id", childId);
      return requireSuccess(await query) || [];
    },

    quranProgressOnDevice,
    listQuranProgress: async childId => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (quranProgressOnDevice) return listLocalQuranRows(session.user.id, childId, readLocalQuranProgress);
      let query = client().from("quran_verse_progress").select("child_profile_id,surah,verse,practiced_at").eq("parent_id", session.user.id);
      if (childId) query = query.eq("child_profile_id", childId);
      return requireSuccess(await query) || [];
    },

    saveQuranVerseProgress: async ({ childId, surah, verse }) => {
      // Mon Coran already records each completed verse in this child's on-device progress.
      if (quranProgressOnDevice) return;
      const session = await getSession();
      if (!session || !childId) throw new Error("Profil enfant requis.");
      return requireSuccess(await client().from("quran_verse_progress").upsert({
        child_profile_id: childId,
        parent_id: session.user.id,
        surah: Number(surah),
        verse: Number(verse),
        practiced_at: new Date().toISOString()
      }, { onConflict: "child_profile_id,surah,verse" }).select().single());
    },

    listQuranValidations: async childId => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (quranProgressOnDevice) return listLocalQuranRows(session.user.id, childId, readLocalQuranValidations);
      let query = client().from("quran_surah_validations").select("child_profile_id,surah,validated_at").eq("parent_id", session.user.id);
      if (childId) query = query.eq("child_profile_id", childId);
      return requireSuccess(await query) || [];
    },

    setQuranSurahValidation: async ({ childId, surah, validated }) => {
      const session = await getSession();
      if (!session || !childId) throw new Error("Profil enfant requis.");
      if (quranProgressOnDevice) {
        const chapter = Number(surah);
        const children = await getChildren(session.user.id);
        if (!children.some(child => child.id === childId)) throw new Error("Profil enfant introuvable.");
        if (!Number.isInteger(chapter) || chapter < 1 || chapter > 114) throw new Error("Sourate introuvable.");
        const key = coranValidationsKey(session.user.id, childId);
        const validations = { ...readLocalCoranData(key) };
        if (!validated) {
          delete validations[chapter];
          localStorage.setItem(key, JSON.stringify(validations));
          return [];
        }
        const validatedAt = new Date().toISOString();
        validations[chapter] = validatedAt;
        localStorage.setItem(key, JSON.stringify(validations));
        return { child_profile_id: childId, parent_id: session.user.id, surah: chapter, validated_at: validatedAt };
      }
      const base = client().from("quran_surah_validations");
      if (!validated) return requireSuccess(await base.delete().eq("parent_id", session.user.id).eq("child_profile_id", childId).eq("surah", Number(surah)));
      return requireSuccess(await base.upsert({
        child_profile_id: childId,
        parent_id: session.user.id,
        surah: Number(surah),
        validated_at: new Date().toISOString()
      }, { onConflict: "child_profile_id,surah" }).select().single());
    },

    listArtworks: async childId => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      let query = client().from("child_artworks")
        .select("*")
        .eq("owner_id", session.user.id)
        .order("updated_at", { ascending: false });
      if (childId) query = query.eq("child_profile_id", childId);
      return withArtworkUrls(requireSuccess(await query) || []);
    },

    findArtworkDraft: async ({ childId, sourceUrl }) => {
      await validateArtworkChild(childId);
      const result = await client().from("child_artworks")
        .select("*")
        .eq("child_profile_id", childId)
        .eq("source_url", sourceUrl)
        .eq("status", "in_progress")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return requireSuccess(result);
    },

    saveArtworkDraft: async ({ id, childId, title, sourceUrl, drawingData }) => {
      const { session } = await validateArtworkChild(childId);
      const payload = {
        owner_id: session.user.id,
        child_profile_id: childId,
        title: String(title || "Mon coloriage").trim().slice(0, 160),
        source_url: sourceUrl,
        kind: "digital",
        status: "in_progress",
        drawing_data: drawingData || { strokes: [] }
      };
      if (id) {
        delete payload.owner_id;
        delete payload.child_profile_id;
        return requireSuccess(await client().from("child_artworks")
          .update(payload)
          .eq("id", id)
          .eq("owner_id", session.user.id)
          .select()
          .single());
      }
      return requireSuccess(await client().from("child_artworks")
        .insert(payload)
        .select()
        .single());
    },

    saveArtworkPreview: async ({ id, childId, imageBlob }) => {
      const { session } = await validateArtworkChild(childId);
      if (!id || !imageBlob) throw new Error("Le dessin n’est pas encore prêt.");
      if (imageBlob.size > 10 * 1024 * 1024) throw new Error("Le dessin est trop lourd pour être enregistré.");
      const path = `${session.user.id}/${childId}/${id}-preview.png`;
      requireSuccess(await client().storage.from("child-artworks").upload(path, imageBlob, {
        cacheControl: "0",
        upsert: true,
        contentType: "image/png"
      }));
      return requireSuccess(await client().from("child_artworks")
        .update({ image_path: path })
        .eq("id", id)
        .eq("owner_id", session.user.id)
        .eq("child_profile_id", childId)
        .select()
        .single());
    },

    completeArtwork: async ({ id, childId, imageBlob, drawingData }) => {
      const { session } = await validateArtworkChild(childId);
      if (!id || !imageBlob) throw new Error("Le coloriage n’est pas encore prêt.");
      if (imageBlob.size > 10 * 1024 * 1024) throw new Error("Le coloriage est trop lourd pour être enregistré.");
      const path = `${session.user.id}/${childId}/${id}-${Date.now()}.png`;
      requireSuccess(await client().storage.from("child-artworks").upload(path, imageBlob, {
        cacheControl: "3600",
        upsert: false,
        contentType: "image/png"
      }));
      return requireSuccess(await client().from("child_artworks")
        .update({
          status: "completed",
          image_path: path,
          drawing_data: drawingData || { strokes: [] },
          completed_at: new Date().toISOString()
        })
        .eq("id", id)
        .eq("owner_id", session.user.id)
        .select()
        .single());
    },

    renameCompletedArtwork: async ({ item, childId, title }) => {
      const { session } = await validateArtworkChild(childId);
      const name = String(title || "").trim();
      if (!name || name.length > 160) throw new Error("Choisis un titre de 1 à 160 caractères.");
      const changes = { title:name };
      if (item.drawing_data?.memory) {
        changes.drawing_data = { ...item.drawing_data, memory:{ ...item.drawing_data.memory, title:name } };
      }
      const updated = requireSuccess(await client().from("child_artworks")
        .update(changes)
        .eq("id", item.id)
        .eq("owner_id", session.user.id)
        .eq("child_profile_id", childId)
        .eq("kind", "digital")
        .eq("status", "completed")
        .eq("updated_at", item.updated_at)
        .select("id")
        .maybeSingle());
      if (!updated) throw new Error("Ce dessin a changé. Vérifie le titre, puis réessaie.");
    },

    uploadPaperArtwork: async ({ childId, title, file, password }) => {
      if (getActiveProfile().type !== "parent" || !password) {
        throw new Error("L’ajout de photos est réservé au parent.");
      }
      if (file?.type !== "image/jpeg" || !file.size) {
        throw new Error("Choisis ou photographie une image du coloriage.");
      }
      if (file.size > 10 * 1024 * 1024) throw new Error("La photo doit peser moins de 10 Mo.");

      const { session } = await validateArtworkChild(childId);
      const config = window.KM_CONFIG;
      // Use a temporary auth session so password verification leaves the active family session intact.
      const verification = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: {
          storageKey: "km-paper-parent-verification",
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });
      const confirmed = requireSuccess(await verification.auth.signInWithPassword({
        email: session.user.email,
        password
      }));
      await verification.auth.signOut({ scope: "local" }).catch(() => {});
      const currentSession = await getSession();
      if (confirmed.user?.id !== session.user.id
        || currentSession?.user.id !== session.user.id
        || getActiveProfile().type !== "parent") {
        throw new Error("Reconnecte-toi au compte parent pour ajouter cette photo.");
      }

      const artworkId = crypto.randomUUID();
      const path = `${session.user.id}/${childId}/${artworkId}-${Date.now()}.jpg`;
      requireSuccess(await client().storage.from("child-artworks").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: "image/jpeg"
      }));
      return requireSuccess(await client().from("child_artworks").insert({
        id: artworkId,
        owner_id: session.user.id,
        child_profile_id: childId,
        title: String(title || "Mon coloriage papier").trim().slice(0, 160),
        kind: "paper",
        status: "completed",
        image_path: path,
        completed_at: new Date().toISOString()
      }).select().single());
    },

    deleteArtwork: async id => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      const artwork = requireSuccess(await client().from("child_artworks")
        .select("id,image_path")
        .eq("id", id)
        .eq("owner_id", session.user.id)
        .single());
      if (artwork.image_path) {
        requireSuccess(await client().storage.from("child-artworks").remove([artwork.image_path]));
      }
      return requireSuccess(await client().from("child_artworks")
        .delete().eq("id", id).eq("owner_id", session.user.id));
    },

    signup: async ({ name, email, password, planCode = "" }) => {
      const validPlans = new Set(["family_1_child", "family_2_children", "family_3_children"]);
      const nativeSignup = Boolean(window.KMApple);
      const selectedPlan = !nativeSignup && validPlans.has(planCode) ? planCode : "";
      const confirmationDestination = nativeSignup
        ? `${window.location.origin}/Connexion.dc.html?reason=parent&next=%2FCompte.dc.html`
        : window.location.origin + withCheckoutTarget("/Profils.dc.html" + (selectedPlan ? "?checkout_plan=" + selectedPlan : ""));
      const data = requireSuccess(await client().auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            ...(selectedPlan ? { pending_plan_code: selectedPlan } : {})
          },
          emailRedirectTo: confirmationDestination
        }
      }));
      return data;
    },

    clearPendingPlan: async () => {
      return requireSuccess(await client().auth.updateUser({
        data: { pending_plan_code: null }
      }));
    },

    login: async ({ email, password }) => {
      if (hasPendingAppleLogout()) await clearNativeSession();
      const data = requireSuccess(await client().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      }));
      clearActiveProfile();
      return data;
    },

    reauthenticate: async password => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().auth.signInWithPassword({
        email: session.user.email,
        password
      }));
    },

    hasPendingAppleLogout,
    clearNativeSession,
    logout: async () => {
      let applePending = false;
      try { await clearNativeSession(); }
      catch {
        applePending = true;
        try { sessionStorage.setItem(APPLE_LOGOUT_PENDING, "1"); } catch {}
      }
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
      requireSuccess(await client().auth.signOut());
      return { applePending };
    },

    resetPassword: async email => {
      return requireSuccess(await client().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/Reinitialiser-mot-de-passe.dc.html`
      }));
    },

    getPasswordRecoverySession: async expectedToken => {
      const auth = client().auth;
      let recovered = false;
      const { data: listener } = auth.onAuthStateChange(event => {
        if (event === "PASSWORD_RECOVERY") recovered = true;
      });
      try {
        const session = await getSession();
        if (!session || (!recovered && (!expectedToken || session.access_token !== expectedToken))) {
          throw new Error("Ce lien ne permet pas de changer ton mot de passe. Demande un nouveau lien depuis « Mot de passe oublié ».");
        }
        const data = requireSuccess(await auth.getUser());
        if (!data.user || data.user.id !== session.user.id) throw new Error("Le lien a expiré. Demande un nouveau lien.");
        return { user: data.user };
      } finally { listener.subscription.unsubscribe(); }
    },

    updatePassword: async password => {
      if (typeof password !== "string" || password.length < 8) throw new Error("Choisis un mot de passe d’au moins 8 caractères.");
      return requireSuccess(await client().auth.updateUser({ password }));
    },

    updateParent: async ({ fullName, avatar }) => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().from("profiles")
        .update({ full_name: fullName.trim(), avatar })
        .eq("id", session.user.id)
        .select()
        .single());
    },

    addChild: async ({ name, avatar, ageGroup, gender = "girl" }) => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().from("child_profiles").insert({
        parent_id: session.user.id,
        name: name.trim(),
        avatar,
        age_group: ageGroup,
        gender: gender === "boy" ? "boy" : "girl"
      }).select().single());
    },

    updateChild: async (id, changes) => {
      return requireSuccess(await client().from("child_profiles")
        .update(changes)
        .eq("id", id)
        .select()
        .single());
    },

    removeChild: async id => {
      return requireSuccess(await client().from("child_profiles").delete().eq("id", id));
    },

    getSubscription: async () => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().rpc("get_family_subscription").maybeSingle());
    },

    completeAppleSignup: async () => {
      if (!window.KMApple?.payBeforeAccount) return false;
      const session = await getSession();
      if (!session) return false;
      const pending = await window.KMApple.pending();
      if (!pending.paid) return false;
      const result = await window.KMApple.complete({ userID: session.user.id, accessToken: session.access_token });
      if (!result.verified || !result.active) throw new Error("Ton achat attend encore sa validation. Ne paie pas une deuxième fois.");
      return true;
    },

    startAppleSignup: async planCode => {
      if (!window.KMApple?.payBeforeAccount) throw new Error("Mets à jour Kawaii Muslim World dans l’App Store pour continuer.");
      const ids = { family_1_child: "com.kawaiimuslimworld.family1.monthly", family_2_children: "com.kawaiimuslimworld.family2.monthly", family_3_children: "com.kawaiimuslimworld.family3.monthly" };
      if (!ids[planCode]) throw new Error("Choisis une formule familiale.");
      const result = await window.KMApple.purchaseFirst({ productID: ids[planCode] });
      if (result.cancelled) throw new Error("Achat annulé. La découverte gratuite reste accessible.");
      if (result.pending) throw new Error("Apple attend la confirmation de cet achat. Ne lance pas un autre paiement.");
      if (!result.paid) throw new Error("Apple n’a pas confirmé l’achat.");
      window.location.assign(withCheckoutTarget("Inscription.dc.html?apple_paid=1"));
    },

    startCheckout: async (planCode, {appleOnly = false} = {}) => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (window.KMApple) {
        const ids = { family_1_child: "com.kawaiimuslimworld.family1.monthly", family_2_children: "com.kawaiimuslimworld.family2.monthly", family_3_children: "com.kawaiimuslimworld.family3.monthly" };
        if (!ids[planCode]) throw new Error("Choisis une formule familiale.");
        const existing = await window.KMAuth.getSubscription();
        if (existing) throw new Error("Un abonnement est déjà actif. Gère-le avant de choisir une autre formule pour éviter un double paiement.");
        const result = await window.KMApple.purchase({productID: ids[planCode], userID: session.user.id, accessToken: session.access_token});
        if (result.cancelled) throw new Error("Achat annulé. Tu peux continuer la découverte gratuite.");
        if (result.pending) throw new Error("L’achat attend la confirmation Apple. Ton accès s’activera après sa validation.");
        if (!result.verified || !result.active) throw new Error("Aucun abonnement actif confirmé. Essaie Restaurer mes achats.");
        await window.KMAuth.clearPendingPlan().catch(() => {});
        window.location.assign(withCheckoutTarget("Profils.dc.html"));
        return;
      }
      if (appleOnly || window.webkit?.messageHandlers?.kmShell) throw new Error("Le paiement App Store est indisponible.");
      if (checkoutPending) return;
      checkoutPending = true;
      try {
        const existing = await window.KMAuth.getSubscription();
        if (existing?.status === "past_due" || existing?.provider === "apple" ||
            (existing && Date.parse(existing.current_period_end) > Date.now())) {
          throw Object.assign(new Error("Ton abonnement existe déjà. Retrouve ton accès dans ton compte."), {
            status: 409, code: "already_subscribed"
          });
        }
        const url = await billingRequest("create-checkout-session", { planCode, next: checkoutTarget(), ayaSource: window.KMAya?.source || "" });
        window.location.assign(url);
      } finally { checkoutPending = false; }
    },

    restoreApplePurchases: async () => {
      const session = await getSession();
      if (!session || !window.KMApple) throw new Error("Connecte-toi dans l’application iPhone ou iPad pour restaurer tes achats Apple.");
      return window.KMApple.restore({userID: session.user.id, accessToken: session.access_token});
    },

    openBillingPortal: async () => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      const existing = await window.KMAuth.getSubscription();
      if (existing?.provider === "apple") {
        if (window.KMApple) return window.KMApple.manage();
        window.location.assign("https://apps.apple.com/account/subscriptions");
        return;
      }
      if (window.KMApple || window.webkit?.messageHandlers?.kmShell) {
        throw new Error("Ton abonnement a été souscrit sur le site. Gère-le depuis ton compte sur kawaiimuslimworld.com.");
      }
      window.location.assign(await billingRequest("create-portal-session", {}));
    },

    listFamilies: async () => {
      return requireSuccess(await client().rpc("staff_list_families")) || [];
    },

    setUserStatus: async (userId, enabled) => {
      return requireSuccess(await client().rpc("admin_set_user_status", {
        target_user: userId,
        enabled
      }));
    },

    setUserRole: async (userId, role) => {
      return requireSuccess(await client().rpc("admin_set_user_role", {
        target_user: userId,
        new_role: role
      }));
    },

    setUserPlan: async (userId, plan) => {
      return requireSuccess(await client().rpc("admin_set_user_plan", {
        target_user: userId,
        new_plan: plan
      }));
    },

    bookFileUrl: value => signedPrivateUrl(value, "content-books"),
    listContent: async ({ signBooks = true } = {}) => {
      const items = requireSuccess(await client().from("content_items")
        .select("*")
        .order("sort_order", { ascending: true })) || [];
      return Promise.all(items.map(async item => {
        const path = privateStoragePath(item.url, "content-books");
        if (!path) return item;
        if (!signBooks) return { ...item, url: "private://content-books/" + path };
        try {
          return { ...item, url: await signedPrivateUrl(item.url, "content-books") };
        } catch {
          return item;
        }
      }));
    },

    saveContent: async item => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      const payload = {
        slug: item.slug.trim().toLowerCase(),
        title: item.title.trim(),
        description: item.description.trim(),
        content_type: item.content_type,
        audience: item.audience,
        status: item.status,
        url: item.url.trim(),
        cover_url: item.cover_url.trim(),
        sort_order: Number(item.sort_order) || 0,
        created_by: session.user.id
      };
      if (item.id) {
        delete payload.created_by;
        return requireSuccess(await client().from("content_items")
          .update(payload).eq("id", item.id).select().single());
      }
      return requireSuccess(await client().from("content_items")
        .insert(payload).select().single());
    },

    archiveContent: async (id, restore = false) => {
      return requireSuccess(await client().from("content_items")
        .update({ status: restore ? "draft" : "archived" })
        .eq("id", id).select().single());
    },

    uploadCover: async file => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (!file) throw new Error("Choisis une image de couverture.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Choisis une image JPG, PNG ou WebP.");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("L’image doit peser moins de 5 Mo.");
      }
      const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const uploaded = await client().storage.from("content-covers").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });
      requireSuccess(uploaded);
      const publicUrl = client().storage.from("content-covers").getPublicUrl(path);
      return publicUrl.data.publicUrl;
    },

    uploadBook: async file => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (!file) throw new Error("Choisis le fichier PDF du livre.");
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) throw new Error("Le fichier du livre doit être un PDF.");
      if (file.size > 50 * 1024 * 1024) {
        throw new Error("Le PDF doit peser moins de 50 Mo.");
      }
      const safeName = file.name.replace(/\.pdf$/i, "").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "livre";
      const path = `${session.user.id}/${Date.now()}-${safeName}.pdf`;
      const uploaded = await client().storage.from("content-books").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: "application/pdf"
      });
      requireSuccess(uploaded);
      return `private://content-books/${path}`;
    },

    deleteBook: async url => {
      if (!url) return;
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      let source = url;
      try {
        const readerUrl = new URL(url, window.location.href);
        if (readerUrl.pathname.endsWith("/Livre.dc.html") || readerUrl.pathname.endsWith("Livre.dc.html")) {
          source = readerUrl.searchParams.get("src") || "";
        }
        const path = privateStoragePath(source, "content-books");
        if (!path) return;
        requireSuccess(await client().storage.from("content-books").remove([path]));
      } catch (error) {
        if (error?.message === "Connexion requise.") throw error;
      }
    },

    uploadColoring: async file => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      if (!file) throw new Error("Choisis le fichier du coloriage.");
      const extension = (file.name.split(".").pop() || "").toLowerCase();
      const typeByExtension = {
        jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
        webp: "image/webp", pdf: "application/pdf"
      };
      const contentType = file.type || typeByExtension[extension] || "";
      const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (!allowed.includes(contentType)) {
        throw new Error("Choisis une image JPG, PNG, WebP ou un PDF.");
      }
      if (file.size > 20 * 1024 * 1024) {
        throw new Error("Le coloriage doit peser moins de 20 Mo.");
      }
      const safeName = file.name.replace(/\.[^.]+$/, "").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "coloriage";
      const safeExtension = extension === "jpeg" ? "jpg" : extension;
      const path = `${session.user.id}/${Date.now()}-${safeName}.${safeExtension}`;
      const uploaded = await client().storage.from("content-colorings").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType
      });
      requireSuccess(uploaded);
      const publicUrl = client().storage.from("content-colorings").getPublicUrl(path);
      return {
        url: publicUrl.data.publicUrl,
        kind: contentType === "application/pdf" ? "pdf" : "image"
      };
    },

    deleteColoring: async url => {
      if (!url) return;
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      let source = url;
      try {
        const viewerUrl = new URL(url, window.location.href);
        if (viewerUrl.pathname.endsWith("/Coloriage.dc.html") || viewerUrl.pathname.endsWith("Coloriage.dc.html")) {
          source = viewerUrl.searchParams.get("src") || "";
        }
        const objectUrl = new URL(source);
        const marker = "/storage/v1/object/public/content-colorings/";
        const markerIndex = objectUrl.pathname.indexOf(marker);
        if (objectUrl.hostname !== "pasgxojzybmvbjhuokkk.supabase.co" || markerIndex < 0) return;
        const path = decodeURIComponent(objectUrl.pathname.slice(markerIndex + marker.length));
        if (!path) return;
        requireSuccess(await client().storage.from("content-colorings").remove([path]));
      } catch (error) {
        if (error?.message === "Connexion requise.") throw error;
      }
    },

    listTickets: async () => {
      return requireSuccess(await client().from("support_tickets")
        .select("id,requester_id,subject,category,message,status,priority,staff_note,assigned_to,created_at,updated_at")
        .order("created_at", { ascending: false })) || [];
    },

    createTicket: async ({ subject, category, message }) => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().from("support_tickets").insert({
        requester_id: session.user.id,
        subject: subject.trim(),
        category,
        message: message.trim()
      }).select().single());
    },

    updateTicket: async ({ id, status, priority, note }) => {
      return requireSuccess(await client().rpc("staff_update_ticket", {
        target_ticket: id,
        new_status: status,
        new_priority: priority,
        new_note: note || ""
      }));
    },

    listAuditLogs: async () => {
      return requireSuccess(await client().from("admin_audit_logs")
        .select("id,actor_id,action,target_type,target_id,details,created_at")
        .order("created_at", { ascending: false })
        .limit(200)) || [];
    },

    logExport: async type => {
      return requireSuccess(await client().rpc("staff_log_export", {
        export_type: type
      }));
    },

    getStarShop: async childId => {
      if (!childId) throw new Error("Choisis d’abord un profil enfant.");
      return requireSuccess(await client().rpc("get_child_star_shop", {
        target_child: childId
      }));
    },

    awardChildStars: async ({ childId, eventType, sourceKey, description }) => {
      if (!childId) return { awarded: 0, balance: 0 };
      return requireSuccess(await client().rpc("award_child_stars", {
        target_child: childId,
        event_type: eventType,
        source_key: String(sourceKey || "").slice(0, 200),
        event_description: String(description || "").slice(0, 180)
      }));
    },

    redeemStarItem: async ({ childId, itemId }) => {
      if (!childId) throw new Error("Choisis d’abord un profil enfant.");
      return requireSuccess(await client().rpc("redeem_star_shop_item", {
        target_child: childId,
        target_item: itemId
      }));
    },

    getVisitStats: async () => {
      return requireSuccess(await client().rpc("admin_site_visit_stats")) || {
        today: 0, days7: 0, days30: 0, total: 0
      };
    },

    getSettings: async () => {
      return requireSuccess(await client().from("site_settings")
        .select("*").order("key", { ascending: true })) || [];
    },

    saveSetting: async ({ key, value, description }) => {
      const session = await getSession();
      if (!session) throw new Error("Connexion requise.");
      return requireSuccess(await client().from("site_settings").upsert({
        key,
        value,
        description,
        updated_by: session.user.id
      }, { onConflict: "key" }).select().single());
    }
  };
})();

