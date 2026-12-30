package com.kawaiimuslimworld.android;
import org.junit.Test;
import static org.junit.Assert.*;
public class RoutesTest {
    @Test public void origin() {
        assertTrue(Routes.trusted(Routes.HOME));
        if(BuildConfig.QA_LOOPBACK) {
            assertFalse(Routes.trusted("https://www.kawaiimuslimworld.com"));
            assertFalse(Routes.trusted("http://127.0.0.1:8766"));
            assertFalse(Routes.trusted("http://127.0.0.1:8765@evil.org"));
        } else {
            assertFalse(Routes.trusted("http://127.0.0.1:8765"));
        }
        for (String s : new String[]{"http://kawaiimuslimworld.com","https://kawaiimuslimworld.com.evil.org","https://kawaiimuslimworld.com@evil.org","file:///x","https://www.kawaiimuslimworld.com:9999","intent://x"})
            assertFalse(Routes.trusted(s));
    }
    @Test public void existingAccountsOnly() {
        assertTrue(Routes.purchase("/functions/v1/create-checkout-session"));
        assertTrue(Routes.purchase("/Inscription.dc.html"));
        assertFalse(Routes.purchase("/Compte.dc.html"));
        assertFalse(Routes.purchase("/applications/coran/"));
    }
}