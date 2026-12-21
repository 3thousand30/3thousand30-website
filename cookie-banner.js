(function () {
    var MEASUREMENT_ID = 'G-8N64KW0ELL';
    var TAG_MANAGER_ID = 'GTM-NZHRGSB4';
    var CONSENT_KEY = 'cookie_consent';
    var AD_CONSENT_KEY = 'advertising_consent';
    var AD_CONSENT_VERSION_KEY = 'advertising_consent_version';
    var AD_CONSENT_VERSION = 'google-microsoft-2026-12-22';
    var analyticsStarted = false;
    var analyticsDisabled = false;
    var uetStarted = false;
    var tagManagerStarted = false;

    function readConsent() {
        try {
            return window.localStorage.getItem(CONSENT_KEY);
        } catch (e) {
            return null;
        }
    }

    function writeConsent(status) {
        try {
            window.localStorage.setItem(CONSENT_KEY, status);
            window.localStorage.setItem(AD_CONSENT_KEY, status);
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

    function canTrackAdvertising() {
        return !analyticsDisabled && readConsent() === 'granted' && readAdvertisingConsent() === 'granted';
    }

    function loadUet() {
        if (uetStarted || !canTrackAdvertising()) return;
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
            analytics_storage: readConsent() === 'granted' && !analyticsDisabled ? 'granted' : 'denied',
            ad_storage: canTrackAdvertising() ? 'granted' : 'denied',
            ad_user_data: canTrackAdvertising() ? 'granted' : 'denied',
            ad_personalization: 'denied'
        });
    }

    function loadTagManager() {
        if (tagManagerStarted || !canTrackAdvertising()) return;
        tagManagerStarted = true;
        defineGtag();

        // Share the existing dataLayer and gtag('js') bootstrap with Analytics.
        var script = document.createElement('script');
        script.id = 'google-tag-manager';
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(TAG_MANAGER_ID);
        script.onerror = function () {
            tagManagerStarted = false;
            script.remove();
        };
        document.head.appendChild(script);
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
        if (analyticsStarted || analyticsDisabled || readConsent() !== 'granted') {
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

    function analyticsCookieNames() {
        return document.cookie.split(';').map(function (part) {
            return part.split('=')[0].trim();
        }).filter(function (name) {
            return /^(_ga|_gid|_gat|_gcl_|_gac_)/.test(name) || /^_uet(?:vid|sid|msclkid)(?:_exp)?$/.test(name);
        });
    }

    function deleteAnalyticsCookies() {
        var host = window.location.hostname;
        var domains = ['', host, '.' + host, '3thousand30.com', '.3thousand30.com'];

        analyticsCookieNames().forEach(function (name) {
            domains.forEach(function (domain) {
                var cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/; SameSite=Lax';
                if (domain) cookie += '; domain=' + domain;
                document.cookie = cookie;
            });
        });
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

    function grantConsent() {
        writeConsent('granted');
        analyticsDisabled = false;
        if (analyticsStarted || tagManagerStarted) updateGoogleConsent();
        loadAnalytics();
        loadTagManager();
        if (uetStarted) window.uetq.push('consent', 'update', { ad_storage: 'granted' });
        loadUet();
        closeBanner();
        notifyConsentUI();
    }

    function denyConsent() {
        writeConsent('denied');
        analyticsDisabled = true;

        if ((analyticsStarted || tagManagerStarted) && typeof window.gtag === 'function') {
            window.gtag('consent', 'update', {
                analytics_storage: 'denied',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
            });
        }

        if (uetStarted) {
            // Drop unsent click events if consent is withdrawn while bat.js is loading.
            if (Array.isArray(window.uetq)) {
                window.uetq.length = 0;
                window.uetq.push('consent', 'default', { ad_storage: 'denied' });
            }
            window.uetq.push('consent', 'update', { ad_storage: 'denied' });
        }

        deleteAnalyticsCookies();
        closeBanner();
        notifyConsentUI();
    }

    function sendAnalyticsEvent(eventName, parameters) {
        if (analyticsDisabled || readConsent() !== 'granted') {
            return;
        }

        loadAnalytics();
        if (typeof window.gtag === 'function') {
            parameters = parameters || {};
            parameters.transport_type = 'beacon';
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
        if (!canTrackAdvertising()) return;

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

            if (url.hostname === 'apps.microsoft.com') {
                sendAnalyticsEvent('store_click', parameters);
            } else if (sameOrigin && /\/(batch[^/]*|key-rush)\.html$/.test(path)) {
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
        if (consent === 'granted') {
            loadAnalytics();
            loadTagManager();
            loadUet();
            if (readAdvertisingConsent() !== null) return;
        }
        if (consent === 'denied' || document.getElementById('cookie-banner')) {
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
                        '<span class="text-retro-green text-xs opacity-60 block mb-1">&gt; measurement_consent.prompt</span>' +
                        '<p class="text-gray-400 text-xs leading-relaxed">We use Google Analytics for site usage, and Google Ads and Microsoft Advertising for ad measurement. We also measure clicks to Microsoft Store and Amazon. Accept to allow these tools and their cookies. Decline to use the site without them. <a href="/privacy.html" class="text-retro-amber hover:text-white transition-colors underline decoration-dotted underline-offset-2">privacy policy →</a></p>' +
                    '</div>' +
                    '<div class="flex gap-3 shrink-0">' +
                        '<button id="cookie-accept" class="border border-retro-green text-retro-green text-xs px-4 py-2 hover:bg-retro-green hover:text-black transition-colors duration-200">accept</button>' +
                        '<button id="cookie-decline" class="border text-gray-500 text-xs px-4 py-2 hover:border-gray-400 hover:text-gray-300 transition-colors duration-200" style="border-color: rgba(168,168,168,0.3);">decline</button>' +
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
        track: sendAnalyticsEvent
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCookieBanner);
    } else {
        initCookieBanner();
    }
}());
