import { DurableObject } from 'cloudflare:workers';

const port = 3000;
const runtimeKeys = [
  'APP_ORIGIN', 'DATABASE_URL', 'PUBLIC_INDEXING', 'LIVE_INTAKE',
  'R2_ENDPOINT', 'R2_MEDIA_BUCKET', 'R2_QUARANTINE_BUCKET',
  'R2_MEDIA_ACCESS_KEY_ID', 'R2_MEDIA_SECRET_ACCESS_KEY',
  'R2_RESUME_ACCESS_KEY_ID', 'R2_RESUME_SECRET_ACCESS_KEY',
  'CLAMAV_HOST', 'CLAMAV_PORT', 'NOTIFICATIONS_ENABLED', 'RESEND_API_KEY',
  'NOTIFICATION_FROM', 'NOTIFICATION_TO', 'JOB_SECRET',
  'RETENTION_DAYS_APPLICATIONS', 'RETENTION_DAYS_LEADS',
];

export class FMBuildersContainer extends DurableObject {
  ready = false;
  starting;

  async fetch(request) {
    const container = this.ctx.container;
    if (!container.running || !this.ready) {
      this.starting ??= this.startAndWaitForPort().finally(() => { this.starting = undefined; });
      await this.starting;
    }

    const url = new URL(request.url);
    const hostname = url.host;
    const protocol = url.protocol.slice(0, -1);
    url.protocol = 'http:';
    url.host = 'container';

    const forwarded = new Request(url, request);
    for (const name of ['host', 'forwarded', 'x-forwarded-for', 'x-forwarded-port', 'x-real-ip']) {
      forwarded.headers.delete(name);
    }
    forwarded.headers.set('x-forwarded-host', hostname);
    forwarded.headers.set('x-forwarded-proto', protocol);
    const ip = request.headers.get('cf-connecting-ip');
    if (ip) forwarded.headers.set('x-real-ip', ip);
    return container.getTcpPort(port).fetch(forwarded);
  }

  async startAndWaitForPort() {
    const container = this.ctx.container;
    this.ready = false;
    if (!container.running) {
      const env = Object.fromEntries(runtimeKeys.flatMap(key =>
        typeof this.env[key] === 'string' ? [[key, this.env[key]]] : []));
      container.start({image: container.images.base, instance: 'standard-1', enableInternet: true, env});
    }
    await container.setInactivityTimeout(5 * 60_000);

    const http = container.getTcpPort(port);
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        const response = await http.fetch('http://container/robots.txt', {signal: AbortSignal.timeout(1000)});
        await response.body?.cancel();
        if (response.ok) {
          this.ready = true;
          return;
        }
      } catch {
        // The Node server may still be starting.
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error('FM Builders did not become ready on port 3000.');
  }
}

const worker = {
  async fetch(request, env) {
    const configured = URL.parse(env.APP_ORIGIN || '');
    if (configured?.protocol !== 'https:' || configured.origin !== env.APP_ORIGIN || !env.DATABASE_URL) {
      return new Response('FM Builders deployment is not configured.', {status:503});
    }
    if (new URL(request.url).origin !== configured.origin) {
      return new Response('Use the configured FM Builders website address.', {status:421});
    }

    return env.FM_BUILDERS.getByName('website').fetch(request);
  },
};

export default worker;
