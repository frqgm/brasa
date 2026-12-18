// Alastra — ajustes de leitura (tamanho da letra, modo noturno), continuar de onde parou e leitura sem internet.
{
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('brasa-' + k); return v === null ? d : JSON.parse(v) }catch(e){ return d } },
  set(k, v){ try{ localStorage.setItem('brasa-' + k, JSON.stringify(v)) }catch(e){} }
};
const st = document.createElement('style');
st.textContent = `
.ajustes{display:flex;gap:6px;align-items:center}
.ajustes button{font:400 17px/1 Anton,Impact,sans-serif;background:none;color:#fff;border:2px solid #fff;min-width:44px;min-height:44px;padding:0 10px;cursor:pointer}
.ajustes button[aria-pressed=true]{background:#fff;color:#ED1C24}
html.noite body{background:#161514;color:#ebe6dc}
html.noite .topo{background:#000}
html.noite main h2{color:#ff6b70}
html.noite .creditos{background:#24221f;color:#ebe6dc}
html.noite .fim .bt a{border-color:#ebe6dc}
html.noite sup a,html.noite a.nn{color:#ff6b70}
html.noite .lendo{background:#4a3c00!important;box-shadow:0 0 0 6px #4a3c00!important}
#continuar{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:30;background:#111;color:#fff;padding:10px 12px 10px 18px;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,.35);font:17px/1.3 Crimson,Georgia,serif;width:calc(100% - 24px);max-width:460px}
#continuar span{flex:1}
#continuar button{font:400 16px Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:.04em;border:2px solid #ED1C24;background:#ED1C24;color:#fff;min-height:44px;padding:0 14px;cursor:pointer}
#continuar button.x{background:none;border-color:#fff;min-width:44px;padding:0}
@media(max-width:560px){.barra nav{display:none}}
.barra{position:sticky;top:0;z-index:25;transition:transform .2s}
.barra.oculta{transform:translateY(-100%)}
#progresso{position:fixed;top:0;left:0;height:4px;width:0;background:#111;z-index:26;pointer-events:none}
html.noite #progresso{background:#ff6b70}
main h2{scroll-margin-top:80px}
.sumario{border:2px solid currentColor;padding:0 16px;margin:0 0 28px}
.sumario summary{cursor:pointer;font:400 18px Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:.04em;padding:12px 0;min-height:44px}
.sumario ul{list-style:none;margin:0 0 14px;padding:0;font-size:17px;line-height:1.35}
.sumario li{margin:0 0 8px}
.sumario a{color:inherit}
@media (prefers-reduced-motion:reduce){.barra{transition:none}}`;
document.head.appendChild(st);

// ---------- tamanho da letra e modo noturno (guardados neste aparelho) ----------
const TAM = [16, 18, 20, 23, 26, 30];
const main = document.querySelector('main');
let it = LS.get('tamanho', -1);
function aplicaTam(){ if (main) main.style.fontSize = it < 0 ? '' : TAM[it] + 'px' }
function aplicaNoite(){ document.documentElement.classList.toggle('noite', !!LS.get('noite', false)) }
aplicaTam(); aplicaNoite();
const barra = document.querySelector('.barra');
if (barra){
  const aj = document.createElement('div'); aj.className = 'ajustes';
  aj.innerHTML = '<button type="button" id="a-menos" aria-label="Letra menor" title="Letra menor">A-</button><button type="button" id="a-mais" aria-label="Letra maior" title="Letra maior">A+</button><button type="button" id="a-noite" aria-label="Modo noturno" title="Modo noturno"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>';
  barra.appendChild(aj);
  const atual = () => it < 0 ? TAM.indexOf(parseInt(getComputedStyle(main).fontSize)) : it;
  aj.querySelector('#a-menos').onclick = () => { let i = atual(); if (i < 0) i = 2; it = Math.max(0, i - 1); LS.set('tamanho', it); aplicaTam() };
  aj.querySelector('#a-mais').onclick = () => { let i = atual(); if (i < 0) i = 2; it = Math.min(TAM.length - 1, i + 1); LS.set('tamanho', it); aplicaTam() };
  const bn = aj.querySelector('#a-noite');
  bn.setAttribute('aria-pressed', String(!!LS.get('noite', false)));
  bn.onclick = () => { const v = !LS.get('noite', false); LS.set('noite', v); bn.setAttribute('aria-pressed', String(v)); aplicaNoite() };
}


// ---------- sumário (textos com várias partes) ----------
{
  const EXTRA = /^(sobre (o|a|os|as) autor(a|es|as)?|o projeto alastra)$/i;   // partes que não são do texto
  const hs = [...document.querySelectorAll('main h2')].filter(h => h.textContent.trim() && !EXTRA.test(h.textContent.trim()));
  if (hs.length >= 3){
    hs.forEach((h, i) => { if (!h.id) h.id = 'parte-' + (i + 1) });
    const d = document.createElement('details'); d.className = 'sumario';
    const lim = s => s.length > 90 ? s.slice(0, 88).trim() + '…' : s;
    d.innerHTML = `<summary>Sumário · ${hs.length} partes</summary><ul>` + hs.map(h => `<li><a href="#${h.id}"></a></li>`).join('') + '</ul>';
    d.querySelectorAll('a').forEach((a, i) => { a.textContent = lim(hs[i].textContent.replace(/\s+/g, ' ').trim()) });
    const w = document.querySelector('main .wrap') || main; w.insertBefore(d, w.firstChild);
  }
}

// ---------- barra de progresso e cabeçalho que volta ao rolar para cima ----------
{
  const pr = document.createElement('div'); pr.id = 'progresso'; document.body.appendChild(pr);
  let ult = scrollY, pend = false;
  function atualiza(){
    pend = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    pr.style.width = (h > 0 ? Math.min(100, 100 * scrollY / h) : 0) + '%';
    if (barra){
      if (scrollY > 200 && scrollY > ult + 4) barra.classList.add('oculta');
      else if (scrollY < ult - 4 || scrollY < 200) barra.classList.remove('oculta');
    }
    ult = scrollY;
  }
  addEventListener('scroll', () => { if (!pend){ pend = true; requestAnimationFrame(atualiza) } }, {passive: true});
  atualiza();
}

// ---------- continuar de onde parou ----------
const blocos = [...document.querySelectorAll('main h2, main p')];
const chave = 'pos:' + location.pathname.split('/').pop();
window.brasaBlocoVisivel = () => { const i = blocos.findIndex(b => b.getBoundingClientRect().bottom > 90); return i < 0 ? 0 : i };
let tm;
addEventListener('scroll', () => {
  clearTimeout(tm);
  tm = setTimeout(() => {
    const i = brasaBlocoVisivel();
    LS.set(chave, i > 3 && i < blocos.length - 3 ? i : null);
    const c = document.getElementById('continuar'); if (c && i > 3) c.remove();
  }, 600);
}, {passive: true});
const salvo = LS.get(chave, null);
if (salvo && blocos[salvo] && !location.hash){
  const pct = Math.round(100 * salvo / blocos.length);
  const c = document.createElement('div'); c.id = 'continuar';
  c.innerHTML = `<span>Você parou em ${pct}% do texto.</span><button type="button">Continuar</button><button type="button" class="x" aria-label="Fechar">✕</button>`;
  c.querySelector('button').onclick = () => { scrollTo({top: blocos[salvo].getBoundingClientRect().top + scrollY - 20, behavior: 'instant'}); c.remove() };
  c.querySelector('.x').onclick = () => c.remove();
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 20000);
}

// ---------- ler sem internet: guarda as páginas abertas neste aparelho ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
}
