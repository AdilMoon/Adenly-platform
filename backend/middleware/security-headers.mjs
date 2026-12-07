export const CSP_HEADER="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";

export function sanitizeRequestHeaders(rawHeaders){
 const headers=new Headers();
 for(const [name,value] of Object.entries(rawHeaders||{})){
  if(!name.startsWith('oai-')&&value!==undefined)headers.set(name,String(value));
 }
 return headers;
}

export function securityHeaders(responseHeaders,csp=CSP_HEADER){
 return {
  ...Object.fromEntries(responseHeaders),
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Frame-Options':'DENY',
  'Content-Security-Policy':csp
 };
}
