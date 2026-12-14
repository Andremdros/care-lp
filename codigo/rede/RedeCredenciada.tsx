import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Lockup, Plus, Arrow, WhatsApp } from '../components/Brand';
import { CLINICAS, TIPO, km, fmtKm, localizar, minhaLocalizacao, rotaUrl, telUrl, zapUrl, enderecoLinha, type Clinica, type Ponto } from './geo';
import './rede.css';

const Mapa = lazy(() => import('./Mapa'));

const UFS = [...new Set(CLINICAS.map(c => c.endereco.uf))].sort();
const CIDADES = new Set(CLINICAS.map(c => `${c.endereco.cidade}/${c.endereco.uf}`));
const ESPEC = (() => {
  const n = new Map<string, number>();
  for (const c of CLINICAS) for (const e of c.especialidades) n.set(e, (n.get(e) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([e]) => e).sort((a, b) => a.localeCompare(b, 'pt'));
})();
const PAGINA = 24;

const Pin = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);
const Alvo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="2" fill="currentColor" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const Fone = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 4h3.5l1.6 4.2-2.2 1.4a11 11 0 0 0 6.5 6.5l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export default function RedeCredenciada() {
  const [q, setQ] = useState('');
  const [origem, setOrigem] = useState<Ponto | null>(null);
  const [busy, setBusy] = useState<'' | 'texto' | 'gps'>('');
  const [erro, setErro] = useState('');
  const [uf, setUf] = useState('');
  const [h24, setH24] = useState(false);
  const [esp, setEsp] = useState('');
  const [nome, setNome] = useState('');
  const [ver, setVer] = useState<'lista' | 'mapa'>('lista');
  const [n, setN] = useState(PAGINA);
  const [ativa, setAtiva] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => { document.body.classList.add('rd-page'); document.title = 'Rede credenciada · Care Saúde Animal'; return () => document.body.classList.remove('rd-page'); }, []);

  const lista = useMemo(() => {
    const t = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const f = CLINICAS.filter(c =>
      (!uf || c.endereco.uf === uf) && (!h24 || c.h24) && (!esp || c.especialidades.includes(esp)) &&
      (!t || `${c.nome} ${c.endereco.bairro}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(t)));
    const comD = f.map(c => ({ c, d: origem ? km(origem, c) : null }));
    // posição só pela cidade não é distância real: vai para depois das que têm endereço
    const chave = (x: { c: Clinica; d: number | null }) => x.d! + (x.c.precisao === 'cidade' ? 1e4 : 0);
    comD.sort((a, b) => (a.d != null && b.d != null ? chave(a) - chave(b) :a.c.endereco.uf.localeCompare(b.c.endereco.uf) || a.c.endereco.cidade.localeCompare(b.c.endereco.cidade) || a.c.nome.localeCompare(b.c.nome)));
    return comD;
  }, [uf, h24, esp, nome, origem]);
  const clinicas = useMemo(() => lista.map(x => x.c), [lista]);

  useEffect(() => { setN(PAGINA); }, [uf, h24, esp, nome, origem]);

  async function buscar(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy('texto'); setErro('');
    try { setOrigem(await localizar(q)); setUf(''); } catch (x) { setErro((x as Error).message); } finally { setBusy(''); }
  }
  async function gps() {
    setBusy('gps'); setErro('');
    try { setOrigem(await minhaLocalizacao()); setUf(''); setQ(''); } catch (x) { setErro((x as Error).message); } finally { setBusy(''); }
  }
  function escolher(id: string, rolar: boolean) {
    setAtiva(id);
    if (rolar) {
      const i = clinicas.findIndex(c => c.id === id);
      if (i >= n) setN(i + 1);
      setVer('lista');
      requestAnimationFrame(() => listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  }

  const perto = origem && lista[0]?.d != null ? lista[0] : null;
  const total24 = CLINICAS.filter(c => c.h24).length;

  return (
    <div className="rd">
      <header className="rd-top">
        <a href="#lp" aria-label="Care Saúde Animal, voltar ao início"><Lockup variant="ink" height={28} /></a>
        <a href="#contratar" className="btn btn-sm btn-ink">Contratar</a>
      </header>

      <section className="rd-hero" aria-labelledby="rd-h1">
        <div className="rd-hero-in">
          <p className="rd-kicker"><Plus size={14} /> Rede credenciada</p>
          <h1 id="rd-h1" className="rd-h1">A clínica Care mais perto de você.</h1>
          <form className="rd-search" onSubmit={buscar} role="search">
            <label className="rd-field">
              <Pin />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="CEP, cidade ou bairro" aria-label="CEP, cidade ou bairro" autoComplete="postal-code" enterKeyHint="search" />
              <button type="submit" className="rd-go" aria-label="Buscar" disabled={busy !== ''}>{busy === 'texto' ? <span className="rd-spin" /> : <Arrow />}</button>
            </label>
            <button type="button" className="rd-gps" onClick={gps} disabled={busy !== ''}>
              {busy === 'gps' ? <span className="rd-spin" /> : <Alvo />} Usar minha localização
            </button>
          </form>
          {erro && <p className="rd-erro" role="alert">{erro}</p>}
          <ul className="rd-stats" aria-label="Números da rede">
            <li><b>{CLINICAS.length}</b> locais</li><li><b>{CIDADES.size}</b> cidades</li><li><b>{total24}</b> com 24h</li>
          </ul>
        </div>
      </section>

      {perto && (
        <a className="rd-perto" href={`#${perto.c.id}`} onClick={e => { e.preventDefault(); escolher(perto.c.id, true); }}>
          <span className="rd-perto-k">Mais perto de {origem!.rotulo}</span>
          <b>{perto.c.nome}</b>
          <span className="rd-perto-d">{fmtKm(perto.d!)}</span>
        </a>
      )}

      <div className="rd-filtros" aria-label="Filtros">
        <div className="rd-chips" role="group" aria-label="Estado">
          <button aria-pressed={!uf} onClick={() => setUf('')}>Todos</button>
          {UFS.map(u => <button key={u} aria-pressed={uf === u} onClick={() => setUf(uf === u ? '' : u)}>{u}</button>)}
          <button className="rd-chip-24" aria-pressed={h24} onClick={() => setH24(!h24)}>24h</button>
        </div>
        <div className="rd-filtros-2">
          <label className="rd-select">
            <span className="sr">Especialidade</span>
            <select value={esp} onChange={e => setEsp(e.target.value)}>
              <option value="">Todas as especialidades</option>
              {ESPEC.map(e => <option key={e}>{e}</option>)}
            </select>
          </label>
          <label className="rd-nome">
            <span className="sr">Nome ou bairro</span>
            <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome ou bairro" />
          </label>
        </div>
      </div>

      <div className="rd-tabs" role="tablist" aria-label="Ver como">
        <button role="tab" aria-selected={ver === 'lista'} onClick={() => setVer('lista')}>Lista</button>
        <button role="tab" aria-selected={ver === 'mapa'} onClick={() => setVer('mapa')}>Mapa</button>
      </div>

      <main className={`rd-main ver-${ver}`}>
        <div className="rd-col-lista">
          <p className="rd-count" aria-live="polite">{lista.length} {lista.length === 1 ? 'local' : 'locais'}{origem ? ', do mais perto ao mais longe' : ''}</p>
          {lista.length === 0 ? (
            <div className="rd-vazio">
              <p><b>Nenhum local com esses filtros.</b></p>
              <button className="btn btn-sm btn-ink" onClick={() => { setUf(''); setH24(false); setEsp(''); setNome(''); }}>Limpar filtros</button>
            </div>
          ) : (
            <ol className="rd-lista" ref={listRef}>
              {lista.slice(0, n).map(({ c, d }, i) => (
                <li key={c.id} data-id={c.id} className={`rd-card${ativa === c.id ? ' on' : ''}`} onClick={() => escolher(c.id, false)}>
                  <div className="rd-card-top">
                    <span className="rd-tipo">{TIPO[c.tipo]}</span>
                    {c.h24 && <span className="rd-24">24h</span>}
                    {origem && i === 0 && <span className="rd-mais">Mais perto</span>}
                    {d != null && c.precisao !== 'cidade' && <span className="rd-km">{fmtKm(d)}</span>}
                  </div>
                  <h2 className="rd-nome-c">{c.nome}</h2>
                  <p className="rd-end">{enderecoLinha(c)}<br /><span>{c.endereco.cidade}/{c.endereco.uf}</span>{c.precisao !== 'endereco' && <em> · posição aproximada</em>}</p>
                  {c.especialidades.length > 0 && (
                    <ul className="rd-tags">
                      {c.especialidades.slice(0, 3).map(e => <li key={e}>{e}</li>)}
                      {c.especialidades.length > 3 && <li className="mais">+{c.especialidades.length - 3}</li>}
                    </ul>
                  )}
                  <div className="rd-acoes">
                    <a className="rd-a rd-a-main" href={rotaUrl(c)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}><Pin /> Como chegar</a>
                    {c.tel && <a className="rd-a" href={telUrl(c)} onClick={e => e.stopPropagation()} aria-label={`Ligar para ${c.nome}`}><Fone /> Ligar</a>}
                    {c.whatsapp && <a className="rd-a rd-a-ico" href={zapUrl(c)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} aria-label={`WhatsApp de ${c.nome}`}><WhatsApp /></a>}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {n < lista.length && <button className="rd-mais-btn" onClick={() => setN(n + PAGINA)}>Ver mais {Math.min(PAGINA, lista.length - n)}</button>}
        </div>
        <div className="rd-col-mapa">
          <Suspense fallback={<div className="rd-map rd-map-load" />}>
            <Mapa lista={clinicas} origem={origem} ativa={ativa} onPick={id => escolher(id, true)} />
          </Suspense>
        </div>
      </main>

      <footer className="rd-foot">
        <p>Confirme o atendimento por telefone antes de ir. Em urgência, ligue para a Care: <a href="tel:08000073600">0800 007 3600</a>.</p>
        <p className="rd-fonte">Base montada em 08/12/2026 a partir de caresaudeanimal.com.br/redecredenciada. Mapa: © OpenStreetMap.</p>
      </footer>
    </div>
  );
}
