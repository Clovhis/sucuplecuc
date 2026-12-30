(() => {
	const siteOrigin = document.getElementById('analytics-preferences')?.dataset.siteOrigin;
	if (window.location.origin !== siteOrigin || window.cinepostaAnalyticsPreferences) return;
	window.cinepostaAnalyticsPreferences = true;

	const measurementId = 'G-8DS67D8JRQ';
	const storageKey = 'cineposta.analytics-consent.v1';
	const disableKey = 'ga-disable-' + measurementId;
	const banner = document.getElementById('analytics-preferences');
	const settings = document.querySelector('[data-analytics-settings]');
	const canonical = new URL(document.querySelector('link[rel="canonical"]').href);
	const adConsent = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
	let initialized = false;
	let choice;

	function storedChoice() {
		try {
			return localStorage.getItem(storageKey);
		} catch {
			return choice;
		}
	}

	function socialCampaign() {
		const params = new URLSearchParams(window.location.search);
		const [source, extraSource] = params.getAll('utm_source');
		const [medium, extraMedium] = params.getAll('utm_medium');
		if (extraSource !== undefined || extraMedium !== undefined) return {};
		if (!['instagram', 'x', 'twitter', 'tiktok'].includes(source) || medium !== 'social') return {};

		const campaign = { campaign_source: source, campaign_medium: medium };
		// Campaign names must be explicit public labels from our links, never free text.
		const names = params.getAll('utm_campaign');
		if (names.length === 1) {
			if (names[0] === 'diaria') campaign.campaign_name = 'diaria';
			if (source === 'tiktok' && names[0] === 'perfil') campaign.campaign_name = 'perfil';
		}
		return campaign;
	}

	function referringSource() {
		if (!document.referrer) return {};
		const referrer = new URL(document.referrer);
		if (!['https:', 'http:'].includes(referrer.protocol)) return {};
		const host = referrer.hostname.toLowerCase().replace(/\.$/, '');
		const matches = domain => host === domain || host.endsWith('.' + domain);
		if (matches('cineposta.com.ar')) return {};

		// Send fixed source labels only. Never pass the original URL or hostname.
		const search = [
			['google', ['google.com', 'google.com.ar', 'google.es', 'google.com.mx', 'google.cl']],
			['bing', ['bing.com']],
			['duckduckgo', ['duckduckgo.com']],
		];
		const social = [
			['instagram', ['instagram.com']],
			['x', ['x.com', 'twitter.com', 't.co']],
			['facebook', ['facebook.com', 'fb.com']],
			['reddit', ['reddit.com']],
			['tiktok', ['tiktok.com']],
			['youtube', ['youtube.com', 'youtu.be']],
		];
		const searchMatch = search.find(([, domains]) => domains.some(domain => host === domain || host === 'www.' + domain));
		if (searchMatch) return { campaign_source: searchMatch[0], campaign_medium: 'organic' };
		const socialMatch = social.find(([, domains]) => domains.some(matches));
		if (socialMatch) return { campaign_source: socialMatch[0], campaign_medium: 'social' };
		return { campaign_source: 'external', campaign_medium: 'referral' };
	}

	function applyChoice(nextChoice) {
		const wasGranted = choice === 'granted';
		choice = nextChoice;
		const granted = choice === 'granted';
		window[disableKey] = !granted;

		if (!granted) {
			if (wasGranted && initialized) window.gtag('consent', 'update', { ...adConsent, analytics_storage: 'denied' });
			for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
				const expired = name + '=; Max-Age=0; Path=/; Secure';
				document.cookie = expired;
				// Also clear the parent-domain variant that Google uses by default.
				document.cookie = expired + '; Domain=cineposta.com.ar';
			}
			return;
		}

		if (initialized) {
			if (!wasGranted) window.gtag('consent', 'update', { ...adConsent, analytics_storage: 'granted' });
			return;
		}
		initialized = true;
		window.dataLayer = window.dataLayer || [];
		window.gtag = function () { window.dataLayer.push(arguments); };
		window.gtag('consent', 'default', { ...adConsent, analytics_storage: 'denied' });
		window.gtag('consent', 'update', { ...adConsent, analytics_storage: 'granted' });
		const campaign = socialCampaign();
		const pageContext = {
			page_location: siteOrigin + canonical.pathname,
			// A blank referrer falls back to document.referrer in the Google tag.
			page_referrer: siteOrigin + '/',
			ignore_referrer: true,
			...(campaign.campaign_source ? campaign : referringSource()),
		};
		const cookieSettings = {
			cookie_domain: 'none',
			cookie_expires: 60 * 24 * 60 * 60,
			cookie_update: false,
			cookie_flags: 'SameSite=Lax;Secure',
		};
		window.gtag('set', { ...pageContext, ...cookieSettings });
		window.gtag('js', new Date());
		// One automatic page view per document. The stream disables history-based views.
		window.gtag('config', measurementId, {
			...pageContext,
			...cookieSettings,
			allow_google_signals: false,
			allow_ad_personalization_signals: false,
		});

		const tag = document.createElement('script');
		tag.async = true;
		tag.referrerPolicy = 'no-referrer';
		tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
		document.head.append(tag);
	}

	function syncPreference() {
		applyChoice(storedChoice());
		banner.hidden = choice === 'granted' || choice === 'denied';
	}

	settings.hidden = false;
	settings.setAttribute('aria-controls', banner.id);
	settings.addEventListener('click', () => {
		banner.hidden = false;
		banner.querySelector('h2').focus();
	});
	banner.querySelectorAll('[data-analytics-choice]').forEach(button => {
		button.addEventListener('click', () => {
			const nextChoice = button.dataset.analyticsChoice;
			try {
				localStorage.setItem(storageKey, nextChoice);
			} catch {
				// The choice still applies on this page if browser storage is unavailable.
			}
			applyChoice(nextChoice);
			const focusWasInBanner = banner.contains(document.activeElement);
			banner.hidden = true;
			if (focusWasInBanner && settings.getClientRects().length) settings.focus({ preventScroll: true });
		});
	});
	window.addEventListener('storage', event => {
		if (event.key === storageKey || event.key === null) syncPreference();
	});
	window.addEventListener('pageshow', event => {
		if (event.persisted) syncPreference();
	});
	syncPreference();
})();
