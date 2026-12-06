package com.kawaiimuslimworld.android;

import java.net.URI;
import java.util.Locale;

final class Routes {
    static final String ORIGIN = "https://www.kawaiimuslimworld.com";
    static final String HOME = ORIGIN+"/Application.dc.html?section=today&kmw_launch=1";
    static boolean trusted(String url) {
        try {
            URI u = URI.create(url);
            return "https".equals(u.getScheme()) && u.getUserInfo()==null
                && (u.getPort()==-1 || u.getPort()==443)
                && ("www.kawaiimuslimworld.com".equalsIgnoreCase(u.getHost())
                    || "kawaiimuslimworld.com".equalsIgnoreCase(u.getHost()));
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