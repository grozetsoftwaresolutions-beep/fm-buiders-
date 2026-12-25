import {afterEach,describe,expect,it,vi} from 'vitest';
import {sameOrigin} from '../src/lib/http';

function request(host: string, origin?: string) {
  const headers = new Headers({host});
  if (origin) headers.set('origin', origin);
  return new Request('http://'+host+'/api/admin/login', {method:'POST',headers});
}

afterEach(()=>vi.unstubAllEnvs());

describe('POST origin verification',()=>{
  it('accepts loopback aliases on the configured preview port',()=>{
    vi.stubEnv('NODE_ENV','production');
    vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3210');
    expect(()=>sameOrigin(request('localhost:3210','http://localhost:3210'))).not.toThrow();
    expect(()=>sameOrigin(request('localhost:3211','http://localhost:3211'))).toThrow();
  });

  it('accepts the active local port in development only for matching loopback requests',()=>{
    vi.stubEnv('NODE_ENV','development');
    vi.stubEnv('APP_ORIGIN','http://127.0.0.1:3001');
    expect(()=>sameOrigin(request('localhost:3000','http://localhost:3000'))).not.toThrow();
    expect(()=>sameOrigin(request('127.0.0.1:3000','http://localhost:3000'))).toThrow();
    expect(()=>sameOrigin(request('example.test','http://example.test'))).toThrow();
    expect(()=>sameOrigin(request('localhost:3000'))).toThrow();
  });

  it('keeps hosted requests restricted to the configured origin',()=>{
    vi.stubEnv('APP_ORIGIN','https://builders.example');
    expect(()=>sameOrigin(request('builders.example','https://builders.example'))).not.toThrow();
    expect(()=>sameOrigin(request('localhost:3210','http://localhost:3210'))).toThrow();
    expect(()=>sameOrigin(request('builders.example','https://other.example'))).toThrow();
  });

  it('accepts same-host HTTPS requests on deployed FM Builders domains',()=>{
    vi.stubEnv('APP_ORIGIN','https://fm-builders-workers-preview.grozetsoftwaresolutions.workers.dev');
    expect(()=>sameOrigin(request('myfmbuilders.site','https://myfmbuilders.site'))).not.toThrow();
    expect(()=>sameOrigin(request('www.myfmbuilders.site','https://www.myfmbuilders.site'))).not.toThrow();
    expect(()=>sameOrigin(request('myfmbuilders.site','https://evil.example'))).toThrow();
  });
});
