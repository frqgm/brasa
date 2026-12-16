// Brasa — "Ouvir": o próprio navegador lê o texto em voz alta (Web Speech API, sem servidor, sem custo).
{
const S = window.speechSynthesis, btn = document.getElementById('ouvir');
if (S && btn && typeof SpeechSynthesisUtterance !== 'undefined') {
  btn.hidden = false;
  const st = document.createElement('style');
  st.textContent = `
  .lendo{background:#fff2a8;box-shadow:0 0 0 6px #fff2a8}
  .ouvindo main p,.ouvindo main h2{cursor:pointer}
  #player{position:fixed;left:0;right:0;bottom:0;z-index:20;background:#111;color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;box-shadow:0 -4px 16px rgba(0,0,0,.3)}
  #player button{font:400 16px Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:.04em;border:2px solid #fff;background:none;color:#fff;padding:8px 14px;min-height:44px;cursor:pointer}
  #player button.p{background:#ED1C24;border-color:#ED1C24}
  #player span{font:italic 15px Crimson,Georgia,serif;opacity:.85;flex-basis:100%;text-align:center}
  body.ouvindo{padding-bottom:110px}`;
  document.head.appendChild(st);

  // o que ler: títulos e parágrafos do texto, sem as notas
  let blocos = [...document.querySelectorAll('main h2, main p')].filter(e => !e.closest('.nota'));
  const iNotas = blocos.findIndex(e => e.tagName === 'H2' && /^notas?$/i.test(e.textContent.trim()));
  if (iNotas >= 0) blocos = blocos.slice(0, iNotas);
  const texto = e => { const c = e.cloneNode(true); c.querySelectorAll('sup').forEach(s => s.remove()); return c.textContent.replace(/\s+/g, ' ').trim() };
  blocos = blocos.filter(e => texto(e));

  // frases de até ~220 caracteres (falas longas travam em alguns navegadores)
  function pedacos(t){
    const fr = t.match(/[^.!?;:…]+[.!?;:…»”"']*\s*/g) || [t], out = [];
    let cur = '';
    for (const f of fr){ if ((cur + f).length > 220 && cur){ out.push(cur); cur = '' } cur += f }
    if (cur.trim()) out.push(cur);
    return out;
  }

  let voz = null;
  function escolheVoz(){
    const vs = S.getVoices();
    voz = vs.find(v => v.lang === 'pt-BR' && /google|luciana|francisca|natural/i.test(v.name)) || vs.find(v => v.lang === 'pt-BR') || vs.find(v => /^pt/i.test(v.lang)) || null;
  }
  escolheVoz(); if (S.onvoiceschanged !== undefined) S.onvoiceschanged = escolheVoz;

  const VEL = [1, 1.25, 1.5, 0.8];
  let iv = 0, atual = 0, tocando = false, geracao = 0, guarda = [];
  const bar = document.createElement('div'); bar.id = 'player';
  bar.innerHTML = '<button type="button" class="p" id="pl-pp">Pausar</button><button type="button" id="pl-vel">Velocidade 1x</button><button type="button" id="pl-stop">Parar</button><span id="pl-info"></span>';
  bar.hidden = true; document.body.appendChild(bar);
  const pp = bar.querySelector('#pl-pp'), vel = bar.querySelector('#pl-vel'), info = bar.querySelector('#pl-info');

  function marca(i){
    document.querySelectorAll('.lendo').forEach(e => e.classList.remove('lendo'));
    if (blocos[i]){ blocos[i].classList.add('lendo'); blocos[i].scrollIntoView({block: 'center', behavior: 'smooth'}) }
    info.textContent = `Parágrafo ${i + 1} de ${blocos.length}. Toque em outro parágrafo para ouvir a partir dele.`;
  }
  function toca(i){
    S.cancel(); const g = ++geracao;
    if (i >= blocos.length){ para(); return }
    atual = i; tocando = true; pp.textContent = 'Pausar'; marca(i);
    const ps = pedacos(texto(blocos[i]));
    guarda = ps.map((t, k) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'pt-BR'; if (voz) u.voice = voz; u.rate = VEL[iv];
      if (k === ps.length - 1) u.onend = () => { if (g === geracao && tocando) toca(i + 1) };
      u.onerror = ev => { if (g === geracao && ev.error !== 'interrupted' && ev.error !== 'canceled') info.textContent = 'Não foi possível ler em voz alta neste navegador.' };
      return u;
    });
    guarda.forEach(u => S.speak(u));
  }
  function para(){
    geracao++; S.cancel(); tocando = false; bar.hidden = true; btn.textContent = '▶ Ouvir';
    document.body.classList.remove('ouvindo');
    document.querySelectorAll('.lendo').forEach(e => e.classList.remove('lendo'));
  }
  btn.onclick = () => {
    if (!bar.hidden){ para(); return }
    bar.hidden = false; document.body.classList.add('ouvindo'); btn.textContent = '■ Parar de ouvir';
    if (!voz && S.getVoices().length && !S.getVoices().some(v => /^pt/i.test(v.lang)))
      info.textContent = 'Este aparelho não tem voz em português instalada; a leitura pode sair com sotaque.';
    toca(atual);
  };
  pp.onclick = () => { if (tocando){ geracao++; S.cancel(); tocando = false; pp.textContent = 'Continuar' } else toca(atual) };
  vel.onclick = () => { iv = (iv + 1) % VEL.length; vel.textContent = 'Velocidade ' + String(VEL[iv]).replace('.', ',') + 'x'; if (tocando) toca(atual) };
  bar.querySelector('#pl-stop').onclick = () => { para(); atual = 0 };
  blocos.forEach((e, i) => e.addEventListener('click', ev => { if (!bar.hidden && !ev.target.closest('a')) toca(i) }));
  addEventListener('pagehide', () => S.cancel());
}
}
