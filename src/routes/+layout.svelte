<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/stores';

	let { children } = $props();

	const currentYear = new Date().getFullYear();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header>
	<div class="header-inner">
		<a href="/" class="brand">
			<svg class="brand-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
				<rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.9"/>
				<rect x="13" y="3" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.6"/>
				<rect x="3" y="13" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.6"/>
				<rect x="13" y="13" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.9"/>
			</svg>
			BestBlock
		</a>
		<nav>
			<a href="/" class:active={$page.url.pathname === '/'}>Vote</a>
			<a href="/leaderboard" class:active={$page.url.pathname === '/leaderboard'}>Leaderboard</a>
			<a href="/browse" class:active={$page.url.pathname.startsWith('/browse')}>Browse</a>
		</nav>
	</div>
</header>

<div class="page-wrapper">
	{@render children()}
</div>

<footer>
	<div class="footer-inner">
		<div class="about">
			<p class="about-name">nefv</p>
			<p class="about-bio">
				 Hi, I'm nefv and I love vocaloids and do most things for fun. Follow me on YouTube and TikTok
			</p>
		</div>
		<div class="socials">
			<!-- TikTok -->
			<a href="https://www.tiktok.com/@_nefv" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
				<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
					<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/>
				</svg>
			</a>
			<!-- YouTube -->
			<a href="https://youtube.com/@nefv1" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
				<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
					<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
				</svg>
			</a>
			<!-- GitHub -->
			<a href="https://github.com/nefvv" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
				<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
					<path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
				</svg>
			</a>
			<!-- Discord -->
			<a href="https://discord.com/users/324222575876243456" target="_blank" rel="noopener noreferrer" aria-label="Discord">
				<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
					<path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026c.462-.62.874-1.275 1.226-1.963a.074.074 0 0 0-.041-.104 13.2 13.2 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.028zM8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38zm7.975 0c-1.183 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z"/>
				</svg>
			</a>
			<!-- Ko-fi -->
			<a href="https://ko-fi.com/nefv1" target="_blank" rel="noopener noreferrer" aria-label="Ko-fi">
				<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
					<path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.494 3.468-.963 1.904.531 2.463 2.048 1.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z"/>
				</svg>
			</a>
		</div>
	</div>
	<p class="footer-copy">© {currentYear} nefv · Built with SvelteKit · <a href="/privacy">Datenschutz / Privacy</a></p>
</footer>

<style>
	:global(*, *::before, *::after) { box-sizing: border-box; }
	:global(body) {
		margin: 0;
		background: #f8f8f8;
		color: #1a1a1a;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	/* ── Header ── */
	header {
		position: sticky;
		top: 0;
		z-index: 100;
		background: rgba(15, 15, 15, 0.92);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		border-bottom: 1px solid rgba(255,255,255,0.06);
	}

	.header-inner {
		max-width: 900px;
		margin: 0 auto;
		padding: 0 1.5rem;
		height: 60px;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		color: #fff;
		text-decoration: none;
		font-size: 1.1rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.brand-icon {
		width: 22px;
		height: 22px;
		color: #4ade80;
		flex-shrink: 0;
	}

	nav {
		display: flex;
		gap: 0.25rem;
	}

	nav a {
		color: #aaa;
		text-decoration: none;
		font-size: 0.875rem;
		font-weight: 500;
		padding: 0.4rem 0.75rem;
		border-radius: 6px;
		transition: color 0.15s, background 0.15s;
	}

	nav a:hover {
		color: #fff;
		background: rgba(255,255,255,0.07);
	}

	nav a.active {
		color: #fff;
		background: rgba(255,255,255,0.1);
	}

	/* ── Page content ── */
	.page-wrapper {
		flex: 1;
	}

	/* ── Footer ── */
	footer {
		background: #111;
		color: #ccc;
		border-top: 1px solid rgba(255,255,255,0.06);
		padding: 2.5rem 1.5rem 1.5rem;
		margin-top: 4rem;
	}

	.footer-inner {
		max-width: 900px;
		margin: 0 auto;
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 2rem;
		flex-wrap: wrap;
		padding-bottom: 2rem;
		border-bottom: 1px solid rgba(255,255,255,0.06);
	}

	.about-name {
		margin: 0 0 0.4rem;
		font-size: 1rem;
		font-weight: 600;
		color: #fff;
	}

	.about-bio {
		margin: 0;
		font-size: 0.875rem;
		color: #888;
		max-width: 380px;
		line-height: 1.6;
	}

	.socials {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		flex-shrink: 0;
	}

	.socials a {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
		border-radius: 8px;
		background: rgba(255,255,255,0.05);
		color: #888;
		transition: background 0.15s, color 0.15s;
	}

	.socials a:hover {
		background: rgba(255,255,255,0.12);
		color: #fff;
	}

	.socials svg {
		width: 18px;
		height: 18px;
	}

	.footer-copy {
		max-width: 900px;
		margin: 1rem auto 0;
		font-size: 0.78rem;
		color: #555;
		text-align: center;
	}

	.footer-copy a {
		color: inherit;
	}

	.footer-copy a:hover {
		color: #aaa;
	}

	@media (max-width: 480px) {
		.header-inner { padding: 0 1rem; }

		nav a {
			font-size: 0.8rem;
			padding: 0.35rem 0.5rem;
		}

		.footer-inner { justify-content: center; text-align: center; }
		.about-bio { max-width: 100%; }
		.socials { justify-content: center; }
	}
</style>
