import adapter from '@sveltejs/adapter-vercel';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		// Using adapter-vercel for Vercel deployments. See https://svelte.dev/docs/kit/adapter-vercel for options.
		adapter: adapter()
	}
};

export default config;
