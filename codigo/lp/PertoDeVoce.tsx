/* Rede credenciada nas LPs (pedidos de 14/12).
   - PertoDeVoce: bloco "Tem clínica Care perto de você?". No celular, o botão pede a localização ao navegador;
     também dá para digitar CEP ou cidade, ou escolher o estado e a cidade em "Onde tem rede Care".
   - BuscaRede: barra curta logo depois do topo da LP. Ao buscar, rola até o bloco e já mostra o resultado.
   Usa a mesma base e as mesmas funções da página da rede credenciada (src/rede/geo.ts). */
import { useEffect, useRef, useState } from 'react';
import { CLINICAS, TIPO, km, fmtKm, localizar, minhaLocalizacao, rotaUrl, telUrl, enderecoLinha, type Clinica, type Ponto } from '../rede/geo';
import './perto.css';

type Estado = { fase: 'inicio' } | { fase: 'buscando' } | { fase: 'ok'; origem: Ponto; lista: (Clinica & { d: number })[]; naCidade?: number } | { fase: 'erro'; msg: string };
type Pedido = { texto?: string; uf?: string; gps?: boolean };

const TOTAL = CLINICAS.length;
const EVENTO = 'care:buscar-rede';
const NOME_UF: Record<string, string> = { AL: 'Alagoas', BA: 'Bahia', CE: 'Ceará', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', RN: 'Rio Grande do Norte', SP: 'São Paulo' };

/** Estados e cidades da base, com quantos lugares credenciados cada um tem (maior primeiro). */
const ESTADOS = (() => {
  const m = new Map<string, Map<string, number>>();
  for (const c of CLINICAS) {
    const uf = c.endereco.uf, ci = c.endereco.cidade;
    if (!uf || !ci) continue;
    if (!m.has(uf)) m.set(uf, new Map());
    m.get(uf)!.set(ci, (m.get(uf)!.get(ci) || 0) + 1);
  }
  return [...m].map(([uf, cid]) => ({
    uf, nome: NOME_UF[uf] || uf,
    total: [...cid.values()].reduce((s, n) => s + n, 0),
    cidades: [...cid].map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome)),
  })).sort((a, b) => b.total - a.total);
})();
const CIDADES = ESTADOS.flatMap(e => e.cidades.map(c => ({ ...c, uf: e.uf })));
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Evita "1000 m": a partir de 975 m já mostra em km. */
const dist = (d: number) => fmtKm(d < 0.975 ? d : Math.max(d, 1));

function maisPerto(origem: Ponto) {
  return CLINICAS.map(c => ({ ...c, d: km(origem, c) })).sort((a, b) => a.d - b.d).slice(0, 3);
}

/** Pede ao bloco que busque (de qualquer lugar da página) e rola até ele. */
export function pedirBusca(p: Pedido) {
  document.getElementById('clinicas-perto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.dispatchEvent(new CustomEvent<Pedido>(EVENTO, { detail: p }));
}

/** Campo de cidade ou CEP com até 5 sugestões da própria base (substitui o <datalist> do navegador). */
function CampoCidade({ id, valor, setValor, onBuscar, placeholder, classe, botao }: { id: string; valor: string; setValor: (v: string) => void; onBuscar: (v: string) => void; placeholder: string; classe: string; botao: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const q = norm(valor);
  const sug = q.length < 2 || /^\d/.test(q) ? [] : CIDADES.filter(c => norm(c.nome).startsWith(q) || norm(c.nome).includes(' ' + q)).slice(0, 5);
  const mostrar = aberto && sug.length > 0 && !(sug.length === 1 && norm(sug[0].nome) === q);
  const escolher = (nome: string) => { setValor(nome); setAberto(false); onBuscar(nome); };
  return (
    <form className={classe} role="search" onSubmit={e => { e.preventDefault(); setAberto(false); if (valor.trim()) onBuscar(valor.trim()); }}>
      <label htmlFor={id} className="pv-sr">Sua cidade ou CEP</label>
      <input id={id} value={valor} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={mostrar} aria-controls={id + '-l'} aria-autocomplete="list"
        onChange={e => { setValor(e.target.value); setAberto(true); setAtivo(-1); }}
        onFocus={() => setAberto(true)} onBlur={() => setTimeout(() => setAberto(false), 120)}
        onKeyDown={e => {
          if (!mostrar) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo(a => (a + 1) % sug.length); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo(a => (a - 1 + sug.length) % sug.length); }
          else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); escolher(sug[ativo].nome); }
          else if (e.key === 'Escape') setAberto(false);
        }} />
      {botao}
      {mostrar && (
        <ul className="pv-sug" id={id + '-l'} role="listbox">
          {sug.map((c, i) => (
            <li key={c.uf + c.nome} role="option" aria-selected={i === ativo} onMouseDown={e => { e.preventDefault(); escolher(c.nome); }}>
              <b>{c.nome}</b><span>{c.uf} · {c.n} {c.n === 1 ? 'lugar' : 'lugares'}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

const IconeRota = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M3 11.5 21 3l-8.5 18-2-7.5L3 11.5Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /></svg>;
const IconeTel = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.2-2.1 1.4a11 11 0 0 0 5.2 5.2l1.4-2.1 4.2 1.6V17a2.5 2.5 0 0 1-2.7 2.5C9.4 18.9 5.1 14.6 4.5 8.2A2.5 2.5 0 0 1 5 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
const Pino = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>;

/** Estado e funções de busca, usados pelo bloco e pela barra do topo. */
function useBusca() {
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const buscar = async (fonte: () => Promise<Ponto>, cidade?: string) => {
    setSt({ fase: 'buscando' });
    try {
      const origem = await fonte();
      const naCidade = cidade ? CIDADES.find(c => norm(c.nome) === norm(cidade))?.n : undefined;
      setSt({ fase: 'ok', origem, lista: maisPerto(origem), naCidade });
    } catch (e) {
      setSt({ fase: 'erro', msg: e instanceof Error ? e.message : 'Não deu para buscar agora.' });
    }
  };
  const buscarTexto = (t: string) => {
    const cidade = CIDADES.find(c => norm(c.nome) === norm(t));
    buscar(() => localizar(t), cidade?.nome);
  };
  return { st, setSt, buscar, buscarTexto };
}

/** Lista das 3 clínicas mais próximas (mesmo visual nos dois lugares). */
function Resultado({ st, refDiv }: { st: Extract<Estado, { fase: 'ok' }>; refDiv?: React.Ref<HTMLDivElement> }) {
  return (
    <div className="pv-res" aria-live="polite" ref={refDiv}>
      <p className="pv-origem">
        {st.naCidade
          ? <>Em <b>{st.origem.rotulo}</b>: {st.naCidade} {st.naCidade === 1 ? 'lugar credenciado' : 'lugares credenciados'}. Os 3 mais centrais:</>
          : <>Mais perto de <b>{st.origem.rotulo.toLowerCase() === 'sua localização' ? 'você' : st.origem.rotulo}</b></>}
      </p>
      <ol className="pv-lista">
        {st.lista.map(c => (
          <li key={c.id}>
            <div className="pv-top">
              <b>{c.nome}</b>
              <span className="pv-km">{dist(c.d)}</span>
            </div>
            <p className="pv-meta">{TIPO[c.tipo]}{c.h24 && <em>24 horas</em>}</p>
            <p className="pv-end">{enderecoLinha(c)} · {c.endereco.cidade}/{c.endereco.uf}</p>
            <div className="pv-acoes">
              <a className="pv-rota" href={rotaUrl(c)} target="_blank" rel="noopener noreferrer"><IconeRota />Ver rota</a>
              {c.tel && <a className="pv-ligar" href={telUrl(c)}><IconeTel />Ligar</a>}
            </div>
          </li>
        ))}
      </ol>
      {st.lista[0] && st.lista[0].d > 50 && <p className="pv-longe">A rede Care ainda está crescendo na sua região. A clínica mais próxima fica a {dist(st.lista[0].d)}.</p>}
    </div>
  );
}

export default function PertoDeVoce() {
  const { st, buscar, buscarTexto } = useBusca();
  const [texto, setTexto] = useState('');
  const [uf, setUf] = useState<string | null>(null);
  const res = useRef<HTMLDivElement>(null);
  const buscarCidade = (nome: string) => { setTexto(nome); buscarTexto(nome); };

  // Pedidos vindos da barra do topo (BuscaRede).
  useEffect(() => {
    const ouvir = (e: Event) => {
      const p = (e as CustomEvent<Pedido>).detail || {};
      if (p.uf) setUf(p.uf);
      if (p.texto) { setTexto(p.texto); buscarTexto(p.texto); }
      else if (p.gps) buscar(minhaLocalizacao);
    };
    window.addEventListener(EVENTO, ouvir);
    return () => window.removeEventListener(EVENTO, ouvir);
  });

  useEffect(() => {
    if (st.fase === 'ok' && res.current && res.current.getBoundingClientRect().top > window.innerHeight) res.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [st]);

  const estado = ESTADOS.find(e => e.uf === uf);

  return (
    <section className="pv" id="clinicas-perto" aria-labelledby="pv-t">
      <div className="pv-in">
        <div className="pv-txt">
          <p className="pv-kicker">Rede credenciada</p>
          <h2 id="pv-t">Tem clínica Care perto de você?</h2>
          <p className="pv-lead">São {TOTAL} lugares credenciados em {ESTADOS.length} estados. Veja os mais próximos antes de contratar.</p>

          <div className="pv-onde">
            <p className="pv-onde-t">Onde tem rede Care</p>
            <div className="pv-ufs" role="group" aria-label="Escolha o estado">
              {ESTADOS.map(e => (
                <button key={e.uf} type="button" className="pv-uf" aria-pressed={uf === e.uf} onClick={() => setUf(uf === e.uf ? null : e.uf)} title={e.nome}>
                  <b>{e.uf}</b><span>{e.total}</span>
                </button>
              ))}
            </div>
            {estado && (
              <div className="pv-cids">
                <p className="pv-cids-t">{estado.nome}: {estado.total} lugares em {estado.cidades.length} {estado.cidades.length === 1 ? 'cidade' : 'cidades'}</p>
                <ul>
                  {estado.cidades.map(c => (
                    <li key={c.nome}><button type="button" onClick={() => buscarCidade(c.nome)}>{c.nome}<span>{c.n}</span></button></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="pv-card">
          <button type="button" className="pv-gps" onClick={() => buscar(minhaLocalizacao)} disabled={st.fase === 'buscando'}>
            <Pino />
            {st.fase === 'buscando' ? 'Procurando…' : 'Usar minha localização'}
          </button>
          <p className="pv-aviso">O navegador vai pedir sua permissão. A localização serve só para achar as clínicas e não fica salva.</p>

          <CampoCidade id="pv-cep" classe="pv-busca" valor={texto} setValor={setTexto} onBuscar={buscarTexto} placeholder="Ou digite sua cidade ou CEP"
            botao={<button type="submit" disabled={st.fase === 'buscando'}>Buscar</button>} />

          {st.fase === 'erro' && <p className="pv-erro" role="alert">{st.msg}</p>}

          {st.fase === 'ok' && <Resultado st={st} refDiv={res} />}

          <a className="pv-mapa" href="#rede-credenciada">Ver todas no mapa</a>
        </div>
      </div>
    </section>
  );
}

/** Barra curta logo depois do topo: um campo só, "Onde tem rede Care?".
    O resultado aparece aqui mesmo, sem rolar a página. */
export function BuscaRede() {
  const [t, setT] = useState('');
  const { st, setSt, buscar, buscarTexto } = useBusca();
  return (
    <section className="br" aria-labelledby="br-t">
      <div className="br-in">
        <p className="br-t" id="br-t"><Pino /><span>Onde tem rede Care?<small>{TOTAL} lugares credenciados em {ESTADOS.length} estados</small></span></p>
        <CampoCidade id="br-q" classe="br-form" valor={t} setValor={setT} onBuscar={buscarTexto} placeholder="Digite sua cidade ou CEP"
          botao={<button type="submit" aria-label="Buscar clínicas" disabled={st.fase === 'buscando'}><svg viewBox="0 0 18 18" width="18" height="18" fill="none" aria-hidden="true"><path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>} />
        <button type="button" className="br-gps" onClick={() => buscar(minhaLocalizacao)} disabled={st.fase === 'buscando'}><Pino />{st.fase === 'buscando' ? 'Procurando…' : 'Perto de mim'}</button>
      </div>
      {(st.fase === 'ok' || st.fase === 'erro') && (
        <div className="br-res">
          {st.fase === 'erro' ? <p className="pv-erro" role="alert">{st.msg}</p> : <Resultado st={st} />}
          <div className="br-res-acoes">
            <a className="pv-mapa" href="#rede-credenciada">Ver todas no mapa</a>
            <button type="button" className="br-fechar" onClick={() => { setSt({ fase: 'inicio' }); setT(''); }}>Fechar</button>
          </div>
        </div>
      )}
    </section>
  );
}
