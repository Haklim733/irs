// https://authjs.dev/reference/sveltekit
// https://www.youtube.com/watch?v=UbhhJWV3bmI for why hooks is used and not layouts
import { redirect, type Handle, type HandleFetch } from '@sveltejs/kit';
import { config as dotenvConfig } from 'dotenv';
// import { Auth } from 'sst/node/future/auth';

dotenvConfig({ path: '../.env' });

// export const handleFetch = (async ({ request, fetch, event: { cookies } }) => {
//     if (request.url.startsWith('/login')) {
//         request.headers.set('Authorization', `Bearer ${cookies.get('authorization')}`);
//     }
//     return fetch(request);
// }) satisfies HandleFetch;

export const handle: Handle = async ({ event, resolve }) => {
	// read https://kit.svelte.dev/docs/state-management
	// https://blog.logrocket.com/authentication-svelte-using-cookies/
	// This will look for the user's cookies and see if the auth token exists
	// const authorization = event.cookies.get('authorization');
	// console.log(`auth: ${authorization}`);

	// const session = event.cookies.get('session');
	// console.log(event.url.searchParams);
	// console.log(event.params);
	// console.log(`hooks.server.ts - event.url.origin: ${event.url.origin}`);
	// const debug = true; // used to set cookie and show page values if true
	// const AUTH_URL = import.meta.env.VITE_AUTH_URL;
	// const STAGE = import.meta.env.VITE_STAGE;
	// const access_token = event.cookies.get('access_token');

	// if (!debug && !event.route.id?.includes('/login')) {
	// 	// anyhtingbut the login page is not accessible
	// 	// This checks if the requested route falls under a group route
	// 	if (!access_token) {
	// 		throw redirect(302, '/login');
	// 	}
	// 	try {
	// 		console.log(access_token);
	// 		const res = await fetch(`${AUTH_URL}/session`, {
	// 			method: 'GET',
	// 			credentials: 'include',
	// 			headers: {
	// 				Accept: 'application/json',
	// 				'Content-Type': 'application/json',
	// 				Authorization: `Bearer ${access_token}`
	// 			}
	// 		}).then((result) => {
	// 			if (!result.ok) {
	// 				throw new Error(result.statusText);
	// 			}
	// 			return { result };
	// 		});
	// 		const userID = await res.result.json();
	// 		console.log(userID);

	// 		const params = new URLSearchParams({
	// 			client_id: 'local',
	// 			redirect_uri: event.url.origin,
	// 			response_type: 'token',
	// 			provider: 'link'
	// 		});
	// 		event.cookies.set('session', userAuthToken, {
	// 			// send cookie for every page
	// 			path: '/',
	// 			// server side only cookie so you can't use `document.cookie`
	// 			httpOnly: true,
	// 			// only requests from same site can send cookies
	// 			// https://developer.mozilla.org/en-US/docs/Glossary/CSRF
	// 			sameSite: 'strict',
	// 			// only sent over HTTPS in production
	// 			secure: process.env.NODE_ENV === 'production',
	// 			// set cookie to expire after a 1 hr
	// 			maxAge: 60 * 60 * 1 * 1
	// 		});
	// 	} catch (error) {
	// 		console.log(error.message);
	// 		throw redirect(302, '/login');
	// 	} finally {
	// 		return resolve(event);
	// 	}

	// 	// console.log(process.env);
	// 	// event.url.href = Auth.auth.url + '/authorize?' + params.toString();

	// 	// console.log(validateToken(cookies));
	// }
	// event.cookies.set('debug', debug === true ? 'true' : 'false', {
	// 	secure: STAGE === 'dev' ? false : true,
	// 	httpOnly: true,
	// 	path: '/',
	// 	sameSite: STAGE === 'dev' ? 'none' : 'strict'
	// });
	// console.log(event.cookies.getAll());
	return resolve(event);
};
