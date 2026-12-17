/**
 * Keeps a client chunk that fails to load from replacing the whole page with the "This page couldn't load" document.
 *
 * vinext loads each client component through `__webpack_chunk_load__` (vinext/dist/shims/internal/client-reference-loader).
 * When one of those imports rejects, React throws at that component, nothing catches it, and vinext's root error
 * boundary swaps the whole document for `<html id="__next_error__">`: the title, rules and guide text are gone. Search
 * crawlers skip some fetches, so for them this happened on otherwise healthy pages.
 *
 * This inline script (it runs before the app's own scripts, and can't itself fail to load) wraps that loader:
 * - A failed chunk is fetched again twice, with `?retry=n` because the browser remembers a failed module URL for the
 *   life of the page. That rescues the chunk itself; a failed chunk it imports stays failed until a reload.
 * - Still failing while the page is loading: the load never settles instead of rejecting, so the component waits
 *   (suspends) instead of throwing, and React keeps the server HTML on screen as it is: readable and indexable, just not
 *   interactive. A reload notice appears for people, and links do full page loads from then on, so a later page doesn't
 *   wait on the same chunk. (Errors a component throws are kept to its part by src/components/Island.tsx.)
 * - Failing after the page has settled (a client-side navigation): it rejects as before, and the route's error.tsx
 *   shows inside the layout.
 */
export const CHUNK_GUARD = String.raw`(function(){
var inner,settled=false,failed=0,shown=false;
addEventListener('load',function(){setTimeout(function(){settled=true},5000)});
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function bust(id,n){var i=id.indexOf('\n'),h=i<0?id:id.slice(0,i);return h+(h.indexOf('?')<0?'?':'&')+'retry='+n+(i<0?'':id.slice(i))}
function once(id){return new Promise(function(r){r(inner(id))})}
function notice(){if(shown||/bot|crawl|spider|slurp|mediapartners|lighthouse/i.test(navigator.userAgent))return;shown=true;
var ko=document.documentElement.lang!=='en',d=document.createElement('div'),b=document.createElement('button');
d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:2147483000;display:flex;gap:10px;align-items:center;max-width:calc(100vw - 24px);padding:10px 12px 10px 16px;border-radius:999px;background:#17201e;color:#fff;font:700 13px/1.3 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)';
d.textContent=ko?'일부 화면을 불러오지 못했어요.':'Part of this page didn’t load.';
b.type='button';b.textContent=ko?'새로고침':'Reload';b.style.cssText='border:0;border-radius:999px;padding:6px 12px;background:#fff;color:#17201e;font:inherit;cursor:pointer';
b.onclick=function(){location.reload()};d.appendChild(b);(document.body||document.documentElement).appendChild(d)}
function guarded(id){var early=!settled;
return once(id).catch(function(){return wait(400).then(function(){return once(bust(id,1))})})
.catch(function(){return wait(1500).then(function(){return once(bust(id,2))})})
.catch(function(e){if(!early)throw e;failed++;setTimeout(notice,1000);return new Promise(function(){})})}
addEventListener('click',function(e){if(!failed||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
if(new URL(a.href,location.href).origin!==location.origin)return;e.stopImmediatePropagation()},true);
inner=window.__webpack_chunk_load__;
Object.defineProperty(window,'__webpack_chunk_load__',{configurable:true,get:function(){return inner?guarded:undefined},set:function(f){inner=f}});
})();`;
