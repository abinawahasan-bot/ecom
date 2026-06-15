/**
 * ABINAWA — Cloudflare Worker: Origin Authentication
 * 
 * Ensures requests to origin come through Cloudflare.
 * Block direct IP access.
 * 
 * Deploy: wrangler deploy
 */

export default {
  async fetch(request, env, ctx) {
    const cfConnectingIp = request.cf?.connectingIp;
    const visitorLocation = request.cf?.country;

    // Block direct IP access
    if (!request.headers.get('CF-Connecting-IP')) {
      return new Response('Direct access not allowed', { status: 403 });
    }

    // Forward request to origin
    const response = await fetch(request);

    // Add security headers
    const newHeaders = new Headers(response.headers);
    newHeaders.set('X-Content-Type-Options', 'nosniff');
    newHeaders.set('X-Frame-Options', 'SAMEORIGIN');
    newHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Add country header for geo-aware routing
    if (visitorLocation) {
      newHeaders.set('X-Visitor-Country', visitorLocation);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  },
};
