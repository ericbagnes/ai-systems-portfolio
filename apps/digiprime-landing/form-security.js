const MAX_BYTES = 10000;
const PATHS = new Set(['/api/lead', '/api/dental-pricing', '/api/client-audit-intake', '/api/security-check']);
const reject = (error, status) => Response.json({ok:false,error}, {status,headers:{'Cache-Control':'no-store'}});

export async function guardForm(request, env) {
  if (request.method !== 'POST' || !PATHS.has(new URL(request.url).pathname)) return null;
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reject('invalid_origin',403);
  if (!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) return reject('invalid_content_type',415);
  const size = request.headers.get('Content-Length');
  if (size && (!/^\d+$/.test(size) || Number(size)>MAX_BYTES)) return reject('body_too_large',413);
  // Cloudflare supplies this header; never trust X-Forwarded-For as the key.
  const ip = request.headers.get('CF-Connecting-IP');
  if (!env.FORM_RATE_LIMITER || !ip) return reject('form_temporarily_unavailable',503);
  try {
    const {success} = await env.FORM_RATE_LIMITER.limit({key:ip});
    if (!success) return reject('too_many_requests',429);
  } catch { return reject('form_temporarily_unavailable',503); }
  return null;
}

export async function readFormJson(request) {
  const reader = request.body?.getReader();
  if (!reader) return {error:reject('invalid_json',400)};
  let size=0;const chunks=[];
  try {
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>MAX_BYTES) {await reader.cancel();return {error:reject('body_too_large',413)};}
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);let offset=0;
    for (const chunk of chunks) {bytes.set(chunk,offset);offset+=chunk.length;}
    const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if (!body || typeof body!=='object' || Array.isArray(body)) throw Error('not an object');
    return {body};
  } catch {return {error:reject('invalid_json',400)};}
}
