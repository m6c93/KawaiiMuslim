package com.kawaiimuslimworld.android;

import java.net.URI;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

final class Routes {
    private static final String PRODUCTION_ORIGIN = "https://www.kawaiimuslimworld.com";
    private static final String PRODUCTION_ALIAS = "https://kawaiimuslimworld.com";
    static final String ORIGIN = BuildConfig.WEB_ORIGIN;

    private static final Set<String> ALLOWED_ORIGINS = PRODUCTION_ORIGIN.equals(ORIGIN)
        ? Collections.unmodifiableSet(new HashSet<>(Arrays.asList(ORIGIN, PRODUCTION_ALIAS)))
        : Collections.singleton(ORIGIN);

    static Set<String> allowedOrigins() {
        return ALLOWED_ORIGINS;
    }
    static final String HOME = ORIGIN+"/Application.dc.html?section=today&kmw_launch=1";
    static boolean trusted(String url) {
        try {
            URI u = URI.create(url);
            if(BuildConfig.QA_LOOPBACK) return "http".equals(u.getScheme()) && u.getUserInfo()==null
                && "127.0.0.1".equals(u.getHost()) && u.getPort()==8765;
            return "https".equals(u.getScheme()) && u.getUserInfo()==null
                && (u.getPort()==-1 || u.getPort()==443)
                && u.getHost()!=null
                && ALLOWED_ORIGINS.contains("https://"+u.getHost().toLowerCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) { return false; }
    }
    static boolean purchase(String path) {
        if (path==null) return false;
        String p = path.toLowerCase(Locale.ROOT);
        return p.contains("/create-checkout-session") || p.contains("/create-portal-session")
            || p.startsWith("/inscription.dc") || p.startsWith("/presentation.html")
            || p.startsWith("/abonnement.dc") || p.startsWith("/tarifs");
    }
}