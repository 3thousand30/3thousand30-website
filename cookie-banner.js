(function () {
    var MEASUREMENT_ID = 'G-8N64KW0ELL';
    var GOOGLE_ADS_ID = 'AW-18647123848';
    var CONSENT_KEY = 'cookie_consent';
    var AD_CONSENT_KEY = 'advertising_consent';
    var AD_CONSENT_VERSION_KEY = 'advertising_consent_version';
    var AD_CONSENT_VERSION = 'google-microsoft-clarity-2026-12-25';
    // cookie_consent is the Google choice (Analytics and Ads); advertising_consent is the Microsoft choice (Ads and Clarity).
    var analyticsStarted = false;
    var googleDisabled = false;
    var microsoftDisabled = false;
    var uetStarted = false;
    var googleAdsStarted = false;

    function readConsent() {
        try {
            return window.localStorage.getItem(CONSENT_KEY);
        } catch (e) {
            return null;
        }
    }

    function writeConsent(google, microsoft) {
        try {
            window.localStorage.setItem(CONSENT_KEY, google ? 'granted' : 'denied');
            window.localStorage.setItem(AD_CONSENT_KEY, microsoft ? 'granted' : 'denied');
            window.localStorage.setItem(AD_CONSENT_VERSION_KEY, AD_CONSENT_VERSION);
        } catch (e) {}
    }

    function readAdvertisingConsent() {
        try {
            var status = window.localStorage.getItem(AD_CONSENT_KEY);
            if (status === 'granted' && window.localStorage.getItem(AD_CONSENT_VERSION_KEY) !== AD_CONSENT_VERSION) {
                return null;
            }
            return status;
        } catch (e) {
            return null;
        }
    }

    function canUseMicrosoft() {
        return !microsoftDisabled && readAdvertisingConsent() === 'granted';
    }

    // An old Analytics-only acceptance has no current version, so it never enables Google Ads.
    function canUseGoogleAds() {
        try {
            return !googleDisabled && readConsent() === 'granted' &&
                window.localStorage.getItem(AD_CONSENT_VERSION_KEY) === AD_CONSENT_VERSION;
        } catch (e) {
            return false;
        }
    }

    function loadUet() {
        if (uetStarted || !canUseMicrosoft()) return;
        uetStarted = true;
        window.uetq = window.uetq || [];
        window.uetq.push('consent', 'default', { ad_storage: 'denied' });
        window.uetq.push('consent', 'update', { ad_storage: 'granted' });

        // Owner-provided tag. Load only after the updated consent prompt is accepted.
        (function(w, d, t, u, o) {w[u] = w[u] || [], o.ts = (new Date).getTime();var n = d.createElement(t);n.src = "https://bat.bing.net/bat.js?ti=" + o.ti + ("uetq" != u ? "&q=" + u : ""),n.async = 1, n.onload = n.onreadystatechange = function() {var s = this.readyState;s && "loaded" !== s && "complete" !== s ||(o.q = w[u], w[u] = new UET(o), w[u].push("pageLoad"),n.onload = n.onreadystatechange = null)};var i = d.getElementsByTagName(t)[0];i.parentNode.insertBefore(n, i);})(window, document, "script", "uetq", {ti: "343294288",enableAutoSpaTracking: true});
    }

    function defineGtag() {
        window.dataLayer = window.dataLayer || [];
        if (typeof window.gtag !== 'function') {
            window.gtag = function () {
                window.dataLayer.push(arguments);
            };
        }
    }

    function updateGoogleConsent() {
        window.gtag('consent', 'update', {
            analytics_storage: readConsent() === 'granted' && !googleDisabled ? 'granted' : 'denied',
            ad_storage: canUseGoogleAds() ? 'granted' : 'denied',
            ad_user_data: canUseGoogleAds() ? 'granted' : 'denied',
            ad_personalization: 'denied'
        });
    }

    function loadGoogleAds() {
        if (googleAdsStarted || !analyticsStarted || !canUseGoogleAds()) return;
        googleAdsStarted = true;
        // The Analytics gtag.js serves this second destination; no Tag Manager container.
        window.gtag('config', GOOGLE_ADS_ID);
    }

    function getPageType() {
        var bodyType = document.body && document.body.getAttribute('data-page-type');
        if (bodyType) return bodyType;

        var path = window.location.pathname.toLowerCase();

        if (path === '/' || path === '/index.html') return 'home';
        if (path === '/use-cases/' || path === '/use-cases/index.html') return 'use_case_index';
        if (path.indexOf('/use-cases/') === 0) return 'use_case';
        if (path === '/products/' || path === '/products/index.html') return 'product_index';
        if (/\/(batch[^/]*|key-rush)\.html$/.test(path)) return 'product';
        if (path.endsWith('/privacy.html')) return 'privacy';
        if (path.endsWith('/manifesto.html')) return 'manifesto';
        if (path.endsWith('/404.html')) return 'not_found';
        return 'other';
    }

    function loadAnalytics() {
        if (analyticsStarted || googleDisabled || readConsent() !== 'granted') {
            return;
        }

        analyticsStarted = true;
        defineGtag();

        window.gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
        });
        updateGoogleConsent();
        window.gtag('js', new Date());
        window.gtag('config', MEASUREMENT_ID, {
            page_type: getPageType()
        });

        var script = document.createElement('script');
        script.id = 'google-analytics-tag';
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
        script.onerror = function () {
            analyticsStarted = false;
            script.remove();
        };
        document.head.appendChild(script);
    }

    function measurementCookieNames(google, microsoft) {
        return document.cookie.split(';').map(function (part) {
            return part.split('=')[0].trim();
        }).filter(function (name) {
            return (google && /^(_ga|_gid|_gat|_gcl_|_gac_)/.test(name)) ||
                (microsoft && (/^_uet(?:vid|sid|msclkid)(?:_exp)?$/.test(name) || /^_cl(?:ck|sk)$/.test(name)));
        });
    }

    function deleteMeasurementCookies(google, microsoft) {
        var host = window.location.hostname;
        var domains = ['', host, '.' + host, '3thousand30.com', '.3thousand30.com'];

        measurementCookieNames(google, microsoft).forEach(function (name) {
            domains.forEach(function (domain) {
                var cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/; SameSite=Lax';
                if (domain) cookie += '; domain=' + domain;
                document.cookie = cookie;
            });
        });
        if (!microsoft) return;
        ['_uetvid', '_uetvid_exp', '_uetsid', '_uetsid_exp', '_uetmsclkid', '_uetmsclkid_exp'].forEach(function (name) {
            try { window.localStorage.removeItem(name); } catch (e) {}
        });
    }

    function notifyConsentUI() {
        if (typeof window.updateConsentUI === 'function') {
            window.updateConsentUI();
        }
    }

    function closeBanner() {
        var banner = document.getElementById('cookie-banner');
        if (banner) banner.style.display = 'none';
    }

    function setConsent(google, microsoft) {
        writeConsent(google, microsoft);
        googleDisabled = !google;
        microsoftDisabled = !microsoft;

        // Google's own switch: stops tags already running on this page.
        window['ga-disable-' + MEASUREMENT_ID] = !google;
        if (analyticsStarted) updateGoogleConsent();
        loadAnalytics();
        loadGoogleAds();

        if (microsoft) {
            if (uetStarted) window.uetq.push('consent', 'update', { ad_storage: 'granted' });
            loadUet();
        } else if (uetStarted) {
            // Drop unsent click events if consent is withdrawn while bat.js is loading.
            if (Array.isArray(window.uetq)) {
                window.uetq.length = 0;
                window.uetq.push('consent', 'default', { ad_storage: 'denied' });
            }
            window.uetq.push('consent', 'update', { ad_storage: 'denied' });
        }

        deleteMeasurementCookies(!google, !microsoft);
        closeBanner();
        notifyConsentUI();
    }

    function grantConsent() {
        setConsent(true, true);
    }

    function denyConsent() {
        setConsent(false, false);
    }

    function sendAnalyticsEvent(eventName, parameters) {
        if (googleDisabled || readConsent() !== 'granted') {
            return;
        }

        loadAnalytics();
        if (typeof window.gtag === 'function') {
            parameters = parameters || {};
            parameters.transport_type = 'beacon';
            parameters.send_to = MEASUREMENT_ID;
            window.gtag('event', eventName, parameters);
        }
    }

    function linkLabel(link) {
        var container = link.closest('[data-analytics-name], article, .group');
        var namedElement = container && container.querySelector('[data-analytics-name], h1, h2, h3');
        var image = link.querySelector('img[alt]');
        var label = link.getAttribute('data-analytics-name') ||
            (namedElement && (namedElement.getAttribute('data-analytics-name') || namedElement.textContent)) ||
            link.textContent ||
            (image && image.alt) ||
            link.getAttribute('aria-label') ||
            '';

        return label.replace(/\s+/g, ' ').trim().slice(0, 120);
    }

    function trackStoreLinkClick(url) {
        if (!canUseMicrosoft()) return;

        var action;
        var product;
        if (url.hostname === 'apps.microsoft.com') {
            product = url.pathname.match(/\/detail\/(?:[^/]+\/)?([a-z0-9]{12})(?:\/|$)/i);
            if (product) action = 'microsoft_store_click';
        } else if (['amazon.com', 'www.amazon.com', 'amazon.de', 'www.amazon.de'].indexOf(url.hostname) !== -1) {
            product = url.pathname.match(/\/(?:dp|gp\/product)\/([a-z0-9]{10})(?:\/|$)/i);
            if (product) action = 'amazon_click';
        }
        if (!action) return;

        loadUet();
        window.uetq.push('event', action, {
            event_category: 'outbound',
            event_label: product[1].toUpperCase()
        });
    }

    function initLinkTracking() {
        function trackLink(event) {
            if (event.defaultPrevented || (event.type === 'auxclick' ? event.button !== 1 : event.button !== 0)) return;
            var link = event.target.closest && event.target.closest('a[href]');
            if (!link) return;

            var url;
            try {
                url = new URL(link.href, window.location.href);
            } catch (e) {
                return;
            }

            if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
            trackStoreLinkClick(url);
            // GA4 creates ms_store_click from its own outbound click event; do not send a second one.
            if (url.hostname === 'apps.microsoft.com') return;

            var sameOrigin = url.origin === window.location.origin;
            var path = url.pathname.toLowerCase();
            var parameters = {
                link_url: url.href,
                link_text: linkLabel(link),
                source_path: window.location.pathname,
                destination_host: url.hostname
            };

            var explicitEvent = link.getAttribute('data-analytics-event');
            if (explicitEvent) {
                sendAnalyticsEvent(explicitEvent, parameters);
                return;
            }

            if (sameOrigin && /\/(batch[^/]*|key-rush)\.html$/.test(path)) {
                sendAnalyticsEvent('product_click', parameters);
            } else if (sameOrigin && (path === '/products/' || path.endsWith('/products/index.html'))) {
                sendAnalyticsEvent('product_catalog_click', parameters);
            } else if (sameOrigin && path.indexOf('/use-cases/') === 0 && path !== '/use-cases/') {
                sendAnalyticsEvent('use_case_click', parameters);
            } else if (sameOrigin && (path === '/use-cases/' || path.endsWith('/use-cases/index.html'))) {
                sendAnalyticsEvent('use_case_catalog_click', parameters);
            } else if (!sameOrigin) {
                sendAnalyticsEvent('outbound_click', parameters);
            }
        }
        document.addEventListener('click', trackLink);
        document.addEventListener('auxclick', trackLink);
    }

    function initCookieBanner() {
        if (!document.body) {
            return window.requestAnimationFrame(initCookieBanner);
        }

        initLinkTracking();

        var consent = readConsent();
        var microsoftConsent = readAdvertisingConsent();
        loadAnalytics();
        loadGoogleAds();
        loadUet();
        var decided = consent === 'denied' || (consent === 'granted' && microsoftConsent !== null);
        if (decided || document.getElementById('cookie-banner')) {
            return;
        }

        var banner = document.createElement('div');
        banner.id = 'cookie-banner';
        banner.className = 'fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pointer-events-none';
        banner.setAttribute('aria-live', 'polite');
        banner.innerHTML =
            '<div class="max-w-4xl mx-auto pointer-events-auto">' +
                '<div class="border bg-black p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4" style="border-color: rgba(0,255,65,0.3);">' +
                    '<div class="flex-1">' +
                        '<p class="text-white text-sm mb-1">Can we count your visit?</p>' +
                        '<p class="text-gray-400 text-xs leading-relaxed">We use Google and Microsoft analytics, with cookies, to see which pages and ads work. We don\u2019t ask for your name or email, and the site works the same if you say no. <a href="/privacy.html" class="text-retro-amber hover:text-white transition-colors underline decoration-dotted underline-offset-2">Privacy details</a></p>' +
                    '</div>' +
                    '<div class="flex flex-wrap items-center gap-3 shrink-0">' +
                        '<button type="button" id="cookie-accept" class="border border-retro-green text-retro-green text-xs px-4 py-2 hover:bg-retro-green hover:text-black transition-colors duration-200">Yes, that\u2019s fine</button>' +
                        '<button type="button" id="cookie-decline" class="border border-retro-green text-retro-green text-xs px-4 py-2 hover:bg-retro-green hover:text-black transition-colors duration-200">No thanks</button>' +
                        '<a href="/privacy.html#manage-consent" class="text-gray-400 text-xs hover:text-white transition-colors underline decoration-dotted underline-offset-2">Choose</a>' +
                    '</div>' +
                '</div>' +
            '</div>';

        document.body.appendChild(banner);

        document.getElementById('cookie-accept').addEventListener('click', grantConsent);
        document.getElementById('cookie-decline').addEventListener('click', denyConsent);
    }

    window.analyticsConsent = {
        getStatus: readConsent,
        getAdvertisingStatus: readAdvertisingConsent,
        grant: grantConsent,
        deny: denyConsent,
        choose: setConsent,
        track: sendAnalyticsEvent
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCookieBanner);
    } else {
        initCookieBanner();
    }
}());
