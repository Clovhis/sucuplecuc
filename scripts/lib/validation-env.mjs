// Validation children need the toolchain and public site configuration.
// Git and gh operations retain their own credentials in the parent.
const allowed = new Set([
	'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR',
	'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'XDG_CACHE_HOME', 'USER', 'USERNAME',
	'LANG', 'LC_ALL', 'LC_CTYPE', 'TZ', 'CI', 'GITHUB_ACTIONS', 'TERM', 'NO_COLOR', 'FORCE_COLOR',
	'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_PORT', 'NPM_CONFIG_CACHE', 'NODE_EXTRA_CA_CERTS',
	'SSL_CERT_FILE', 'SSL_CERT_DIR', 'PUBLIC_SUPABASE_URL', 'PUBLIC_SUPABASE_ANON_KEY',
	// The editorial test harness runs local stand-ins for npm, npx and curl.
	'TEST_COMMAND_LOG', 'TEST_DEPENDENCIES', 'TEST_FAIL_VALIDATION', 'TEST_FAIL_BROWSERS', 'TEST_PUBLISHED_SLUG',
]);

export function validationEnv(command, args, source = process.env) {
	const env = Object.fromEntries(Object.entries(source).filter(([key]) => allowed.has(key.toUpperCase())));
	if (command === 'npm' && args[0] === 'run') env.NODE_OPTIONS = '--max-old-space-size=6144';
	return env;
}
