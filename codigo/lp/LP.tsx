import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { PLANOS, FAIXAS, brl } from '../site/data';
import { savePetName } from '../checkout/masks';
import Contratacao from './Contratacao';
import './lp.css';
import PertoDeVoce from './PertoDeVoce';
// Rede credenciada em página própria (14/12): arquivo care-rede.html, ao lado da LP.
const REDE = 'care-rede.html';
import Whats from './Whats';

/* Landing page aprovada (Figma "care", frame 157:876, modelo B). Rota #lp. */

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Plus({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" className="lp-plus">
      <rect x="6.12" width="5.76" height="18" rx="2.88" fill={color} />
      <rect y="6.12" width="18" height="5.76" rx="2.88" fill={color} />
    </svg>
  );
}
function Arrow({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const Check = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M6 12.5l4 4 8-9" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/* ── Header ─────────────────────────────────────────────── */
function Header() {
  return (
    <header className="lp-header">
      <div className="lp-bar">
        <a href="#lp" className="lp-logo" aria-label="Care Saúde Animal, início" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <img src="/assets/lp/logo.webp" alt="Care" width={88} height={30} />
        </a>
        <nav className="lp-nav" aria-label="Principal">
          <button type="button" onClick={() => scrollTo('lp-planos')}>Planos</button>
          <a href="#como-funciona">Como funciona</a>
          <a href={REDE}>Rede credenciada</a>
          <a href="#empresas">Para empresas</a>
          <a href="#duvidas">Dúvidas</a>
        </nav>
        <div className="lp-actions">
          <a href="#contratar" className="lp-cta">Contratar</a>
        </div>
      </div>
    </header>
  );
}

/* ── Hero ───────────────────────────────────────────────── */
function NameField({ onOpen }: { onOpen: (pet: string) => void }) {
  const [nome, setNome] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const valid = nome.trim().length >= 2;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) { input.current?.focus(); return; }
    const pet = nome.trim().replace(/^\p{L}/u, c => c.toUpperCase());
    savePetName(pet); onOpen(pet);
  };
  return (
    <form className={`lp-field ${valid ? 'is-ready' : ''}`} onSubmit={submit}>
      <img src="/assets/lp/symbol.webp" alt="" className="lp-field-mark" width={30} height={33} />
      <label className="lp-field-label">
        <span className="lp-sr">Nome do seu pet</span>
        <input ref={input} value={nome} onChange={e => setNome(e.target.value.slice(0, 20))} placeholder="Como se chama seu pet?" autoComplete="off" spellCheck={false} enterKeyHint="go" />
      </label>
      <button type="submit" className="lp-field-go" aria-label={valid ? undefined : 'Continuar'} aria-disabled={!valid}>
        <span className="lp-field-go-t" aria-hidden={!valid}>Ver planos</span><Arrow />
      </button>
    </form>
  );
}

/* ── Selo "A partir de R$ 29,90/mês": etiqueta de preço (escolhida pelo usuário) ── */
const PRECO_MIN = brl(Math.min(...PLANOS.map(p => p.precos[0])));

function Selo() {
  return (
    <div className="lp-selo" role="img" aria-label={`A partir de R$ ${PRECO_MIN} por mês`}>
      {/* etiqueta presa no quadrado: ilhós + cordão até o furo */}
      <span className="lp-selo-pino" aria-hidden="true" />
      <svg className="lp-selo-fio" viewBox="0 0 24 10" aria-hidden="true"><path d="M3.3 3.3Q12 8 21.8 3.2" /></svg>
      <span className="lp-selo-tag"><span className="lp-selo-furo" /><span><small>A partir de</small><b>R$ {PRECO_MIN}<i>/mês</i></b></span></span>
    </div>
  );
}

function Hero({ onOpen }: { onOpen: (pet: string) => void }) {
  return (
    <section className="lp-hero lp-wrap" id="lp-topo">
      <div className="lp-hero-copy">
        <p className="lp-eyebrow">Plano de saúde pet para cães e gatos</p>
        <h1 className="lp-h1">O melhor plano <em>de saúde pet</em></h1>
        <p className="lp-hero-sub"><b>Sem coparticipação</b> e com o mesmo preço<br />para qualquer raça ou porte.</p>
        <NameField onOpen={onOpen} />
      </div>
      <div className="lp-hero-art">
        <img src="/assets/lp/paw-teal.svg" alt="" className="lp-paw lp-paw-a" />
        <img src="/assets/lp/paw-teal.svg" alt="" className="lp-paw lp-paw-b" />
        <Selo />
        <div className="lp-hero-card">
          <div className="lp-hero-clip"><img src="/assets/lp/hero-pets.webp" alt="Filhote de cachorro e gatinho, nariz com nariz" width={1400} height={885} /></div>
        </div>
      </div>
    </section>
  );
}

/* ── Faixa que rola ─────────────────────────────────────── */
const DIFS = ['Sem coparticipação', 'Mesmo preço para qualquer raça', 'Telemedicina 24h', 'Vacinas', 'Cirurgias e internação', 'Cuidar é amar'];
function Marquee() {
  const row = (k: string) => (
    <div className="lp-mq-row" aria-hidden={k === 'b'} key={k}>
      {DIFS.map(d => <span key={d}><Plus color="#FFBE00" />{d}</span>)}
    </div>
  );
  return (
    <div className="lp-mq" role="region" aria-label="Diferenciais">
      <div className="lp-mq-track">{row('a')}{row('b')}</div>
    </div>
  );
}

/* ── Bento ──────────────────────────────────────────────── */
function Bento() {
  const stats = [['+300', 'Clínicas credenciadas'], ['24h', 'Telemedicina e urgência'], ['8', 'Estados com rede Care'], ['0%', 'De coparticipação']];
  return (
    <section className="lp-bento lp-wrap" aria-label="Por que Care">
      <div className="lp-stats">
        {stats.map(([n, l]) => <div className="lp-stat" key={n}><strong>{n}</strong><span>{l}</span></div>)}
      </div>
      <div className="lp-protegido">
        <p className="lp-protegido-t">Seu Pet<br /><span>+ Protegido</span></p>
        <img src="/assets/lp/pets-peek.webp" alt="Gato e cachorro espiando por cima do cartão" width={1248} height={519} />
      </div>
    </section>
  );
}

/* ── Planos ─────────────────────────────────────────────── */
function Planos({ faixa, setFaixa }: { faixa: number; setFaixa: (n: number) => void }) {
  const [especie, setEspecie] = useState<'cao' | 'gato'>('cao');
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = track.current; if (!t || t.scrollWidth <= t.clientWidth) return;
    const rec = t.querySelector<HTMLElement>('.is-destaque');
    if (rec) t.scrollLeft = rec.offsetLeft - (t.clientWidth - rec.offsetWidth) / 2;
  }, []);
  const avatar = especie === 'cao' ? '/assets/lp/avatar-dog.webp' : '/assets/lp/avatar-cat.webp';
  return (
    <section className="lp-band lp-planos" id="lp-planos" aria-labelledby="lp-planos-t">
      <div className="lp-planos-head">
        <h2 id="lp-planos-t" className="lp-h2">Escolha o tamanho do cuidado.</h2>
        <p className="lp-planos-sub">Escolha a idade do seu pet e veja o valor.</p>
      </div>
      <div className="lp-toggles">
        <div className="lp-seg lp-especie" role="radiogroup" aria-label="Espécie">
          {([['cao', 'Cachorro'], ['gato', 'Gato']] as const).map(([v, l]) => (
            <button type="button" role="radio" aria-checked={especie === v} key={v} onClick={() => setEspecie(v)}>{l}</button>
          ))}
        </div>
        <div className="lp-seg lp-idade" role="radiogroup" aria-label="Idade do pet">
          {FAIXAS.map((f, i) => (
            <button type="button" role="radio" aria-checked={faixa === i} key={f} onClick={() => setFaixa(i)}>
              <span className="lp-dot">{faixa === i && <img src={avatar} alt="" />}</span>{f}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-cards" ref={track}>
        {PLANOS.map(p => (
          <article className={`lp-card ${p.recomendado ? 'is-destaque' : ''} ${p.tag ? 'has-tag' : ''}`} key={p.nome}>
            {p.recomendado && <span className="lp-card-selo">Recomendado</span>}
            <h3>{p.nome}{p.tag && <em className="lp-card-tag">{p.tag}</em>}</h3>
            <p className="lp-card-resumo">{p.resumo}</p>
            <p className="lp-price"><small>R$</small>{brl(p.precos[faixa])}</p>
            <ul>{p.itens.map(it => <li key={it}><Plus size={12} />{it}</li>)}</ul>
            <a className="lp-card-go" href={`#contratar/${slug(p.nome)}/${faixa}`} aria-label={`Contratar o plano ${p.nome}`}>Contratar <Arrow size={17} /></a>
          </article>
        ))}
      </div>
      <button type="button" className="lp-down" aria-label="Ver o que cada plano cobre" onClick={() => scrollTo('lp-compare')}>
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" aria-hidden="true"><path d="M6 6l6 6 6-6M6 12l6 6 6-6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </section>
  );
}

/* ── Tabela de coberturas ───────────────────────────────── */
// 1 = a partir de qual plano (0 Fast … 4 Max) o item está coberto. Carências do site da Care.
const COBERTURAS: { nome: string; carencia: string; desde: number; busca?: string }[] = [
  { nome: 'Teleatendimento 24h', carencia: '24 horas', desde: 0, busca: 'telemedicina veterinario online' },
  { nome: 'Vacinas', carencia: '30 dias', desde: 0, busca: 'antirrabica v4 v10 polivalente' },
  { nome: 'Urgência e emergências', carencia: '24 horas', desde: 1 },
  { nome: 'Consultas clínicas', carencia: '30 dias', desde: 1 },
  { nome: 'Exames laboratoriais', carencia: '30 dias', desde: 1, busca: 'hemograma sangue' },
  { nome: 'Exames de imagem', carencia: '-', desde: 1, busca: 'raio x ultrassom eletro' },
  { nome: 'Internação e cirurgias', carencia: '-', desde: 2, busca: 'castracao especialistas' },
  { nome: 'Tomografia e odontologia', carencia: '-', desde: 3, busca: 'tartaro ortopedia oftalmologia' },
  { nome: 'Fisioterapia', carencia: '-', desde: 3 },
  { nome: 'Acupuntura e reembolso internacional', carencia: '-', desde: 4, busca: 'endoscopia' },
];

function Compare({ faixa }: { faixa: number }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(true);
  const [wide, setWide] = useState(() => matchMedia('(min-width: 900px)').matches);
  useEffect(() => {
    const m = matchMedia('(min-width: 900px)'); const on = () => setWide(m.matches);
    m.addEventListener('change', on); return () => m.removeEventListener('change', on);
  }, []);
  const rows = useMemo(() => {
    const s = slug(q.trim());
    return s ? COBERTURAS.filter(c => slug(`${c.nome} ${c.busca ?? ''}`).includes(s)) : COBERTURAS;
  }, [q]);
  return (
    <section className="lp-compare lp-wrap" id="lp-compare" aria-labelledby="lp-compare-t">
      <h2 id="lp-compare-t" className="lp-h2 lp-ink">Compare o que <em>cada plano cobre.</em></h2>
      <label className="lp-search">
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="#0F1B69" strokeWidth="2.4" /><path d="M15.5 15.5L20 20" stroke="#0F1B69" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <span className="lp-sr">Buscar cobertura</span>
        <input type="search" value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} placeholder={wide ? 'Buscar cobertura: castração, raio X, hemograma...' : 'Buscar: castração, raio X...'} />
      </label>

      <div className="lp-table" role="table" aria-label="Coberturas por plano">
        <div className="lp-tr lp-thead" role="row">
          <span role="columnheader" className="lp-th-cob">Cobertura</span>
          <span role="columnheader" className="lp-th-car">Carência</span>
          {PLANOS.map(p => (
            <span role="columnheader" key={p.nome} className={`lp-th-plan ${p.recomendado ? 'is-hl' : ''}`}>
              <b>{p.nome}</b><small>R$ {brl(p.precos[faixa])}/mês</small>
            </span>
          ))}
        </div>
        <div className="lp-tbox">
          <button type="button" className="lp-cat" aria-expanded={open} onClick={() => setOpen(o => !o)}>
            Consultas e telemedicinas
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {open && (
            <div role="rowgroup" className="lp-tbody">
              {rows.map(c => (
                <div className="lp-tr" role="row" key={c.nome}>
                  <span role="rowheader" className="lp-td-cob">{c.nome}<small className="lp-td-car-m">Carência: {c.carencia === '-' ? 'ver contrato' : c.carencia}</small></span>
                  <span role="cell" className="lp-td-car">{c.carencia}</span>
                  {PLANOS.map((p, i) => (
                    <span role="cell" key={p.nome} className={`lp-td-plan ${p.recomendado ? 'is-hl' : ''}`}>
                      {i >= c.desde
                        ? <span className="lp-ok"><Check /><span className="lp-sr">Coberto no {p.nome}</span></span>
                        : <span className="lp-no"><span className="lp-sr">Não coberto no {p.nome}</span></span>}
                    </span>
                  ))}
                </div>
              ))}
              {!rows.length && <p className="lp-empty">Nada encontrado para “{q}”. Tente outra palavra, como “consulta” ou “cirurgia”.</p>}
            </div>
          )}
        </div>
      </div>
      <a className="lp-more" href="#contratar">Ver tabela completa com carências e limites <Arrow size={22} /></a>
    </section>
  );
}

/* ── Depoimentos ────────────────────────────────────────── */
const LONGO = 'Extremamente satisfeito com o plano e indico para todo mundo. Atendimento de primeira, humanizado, prático e rápido. Ampla cobertura e grande quantidade de clínicas parceiras. Nota 100000';
const MEDIO = 'Atendimento de primeira, humanizado, prático e rápido. Ampla cobertura e grande quantidade de clínicas parceiras. Nota 100000';
const CURTO = 'Extremamente satisfeito com o plano e indico para todo mundo.';
const DEPOIMENTOS = [LONGO, LONGO, MEDIO, CURTO, CURTO, MEDIO];

function Stars() {
  return (
    <span className="lp-stars" aria-label="Nota 5 de 5">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M13.47 1.47c.18-.5.88-.5 1.06 0l2.7 7.55c.08.21.28.36.51.37l8.01.24c.53.01.74.68.33 1L19.73 15.53a.56.56 0 00-.19.6l2.25 7.69c.15.5-.42.92-.85.62l-6.62-4.52a.56.56 0 00-.63 0l-6.62 4.52c-.43.3-1-.12-.85-.62l2.25-7.69a.56.56 0 00-.19-.6L1.92 10.63c-.41-.32-.2-.99.33-1l8.01-.24c.23-.01.43-.16.51-.37l2.7-7.55z" fill="#2DB3BC" /></svg>
      ))}
    </span>
  );
}

/** Rastro de patinhas que vão se formando, uma a uma, como se o pet andasse.
 *  Direção, passo e ângulo vêm do CSS de cada rastro (--dx, --dy, --ox, --oy, --r, --w, --d0). */
function PawTrail({ src = '/assets/lp/paw-amber.svg', n = 6, className = '' }: { src?: string; n?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.1 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <div className={`lp-trail ${className} ${on ? 'is-on' : ''}`} ref={ref} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <img key={i} src={src} alt="" style={{ '--i': i } as CSSProperties} />
      ))}
    </div>
  );
}

function Depoimentos() {
  return (
    <section className="lp-depo lp-wrap" aria-labelledby="lp-depo-t">
      <img src="/assets/lp/paw-amber.svg" alt="" className="lp-paw lp-paw-c" />
      <img src="/assets/lp/paw-amber.svg" alt="" className="lp-paw lp-paw-d" />
      <h2 id="lp-depo-t" className="lp-h2 lp-ink lp-center">Confiaram na <span className="lp-care">Care:<img src="/assets/lp/scribble.svg" alt="" /></span></h2>
      <p className="lp-depo-sub">Veja o que nossos clientes acham</p>
      <svg className="lp-depo-arrow" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6" stroke="#0F1B69" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <PawTrail className="lp-trail-depo" />
      <div className="lp-depo-grid">
        {DEPOIMENTOS.map((t, i) => (
          <figure className="lp-depo-card" key={i}>
            <figcaption><img src="/assets/lp/avatar-cat.webp" alt="" width={50} height={50} /><span><b>Bruno Rodrigues</b>Tutor da Amora</span></figcaption>
            <blockquote>{t}</blockquote>
            <Stars />
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ── Rodapé (não existe no Figma; fechamento mínimo) ───── */
function Footer() {
  return (
    <footer className="lp-footer lp-wrap">
      <img src="/assets/lp/logo.webp" alt="Care Saúde Animal" width={88} height={30} />
      <p className="lp-footer-sign">Cuidar é Amar!</p>
      <nav aria-label="Rodapé">
        <button type="button" onClick={() => scrollTo('lp-planos')}>Planos</button>
        <a href={REDE}>Rede credenciada</a>
        <a href="#duvidas">Dúvidas</a>
        <a href="#contratar">Contratar</a>
      </nav>
      <p className="lp-footer-legal">Care Saúde Animal · Recife, PE · Pagamento por cartão de crédito ou boleto.</p>
    </footer>
  );
}

export default function LP() {
  const [faixa, setFaixa] = useState(0);
  const [pet, setPet] = useState<string | null>(null);
  const fechar = useCallback(() => setPet(null), []);
  useEffect(() => {
    const prev = { bg: document.body.style.background, title: document.title };
    document.body.style.background = '#fff';
    document.title = 'Care Saúde Animal · O melhor plano de saúde pet';
    window.scrollTo(0, 0);
    return () => { document.body.style.background = prev.bg; document.title = prev.title; };
  }, []);
  return (
    <div className="lp">
      <Header />
      <main>
        <Hero onOpen={setPet} />
        <Marquee />
        <Bento />
        <hr className="lp-rule" />
        <Planos faixa={faixa} setFaixa={setFaixa} />
        <Compare faixa={faixa} />
        <hr className="lp-rule" />
        <Depoimentos />
      </main>
      <PertoDeVoce />
      <Footer />
      <Whats />
      {pet !== null && <Contratacao pet={pet} faixaInicial={faixa} onClose={fechar} />}
    </div>
  );
}
