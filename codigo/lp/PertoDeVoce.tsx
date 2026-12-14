/* Clínicas perto de você (pedido de 14/12).
   No celular, o botão pede a localização ao navegador; se a pessoa negar, dá para digitar CEP ou cidade.
   Usa a mesma base e as mesmas funções da página da rede credenciada (src/rede/geo.ts). */
import { useState } from 'react';
import { CLINICAS, TIPO, km, fmtKm, localizar, minhaLocalizacao, rotaUrl, telUrl, enderecoLinha, type Clinica, type Ponto } from '../rede/geo';
import './perto.css';

type Estado = { fase: 'inicio' } | { fase: 'buscando' } | { fase: 'ok'; origem: Ponto; lista: (Clinica & { d: number })[] } | { fase: 'erro'; msg: string };

const TOTAL = CLINICAS.length;
/** Evita "1000 m": a partir de 975 m já mostra em km. */
const dist = (d: number) => fmtKm(d < 0.975 ? d : Math.max(d, 1));

function maisPerto(origem: Ponto) {
  return CLINICAS.map(c => ({ ...c, d: km(origem, c) })).sort((a, b) => a.d - b.d).slice(0, 3);
}

export default function PertoDeVoce() {
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const [texto, setTexto] = useState('');

  const buscar = async (fonte: () => Promise<Ponto>) => {
    setSt({ fase: 'buscando' });
    try {
      const origem = await fonte();
      setSt({ fase: 'ok', origem, lista: maisPerto(origem) });
    } catch (e) {
      setSt({ fase: 'erro', msg: e instanceof Error ? e.message : 'Não deu para buscar agora.' });
    }
  };

  return (
    <section className="pv" id="clinicas-perto" aria-labelledby="pv-t">
      <div className="pv-in">
        <div className="pv-txt">
          <p className="pv-kicker">Rede credenciada</p>
          <h2 id="pv-t">Tem clínica Care perto de você?</h2>
          <p className="pv-lead">São {TOTAL} lugares credenciados. Veja os mais próximos antes de contratar.</p>
        </div>

        <div className="pv-card">
          <button type="button" className="pv-gps" onClick={() => buscar(minhaLocalizacao)} disabled={st.fase === 'buscando'}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
            {st.fase === 'buscando' ? 'Procurando…' : 'Usar minha localização'}
          </button>
          <p className="pv-aviso">O navegador vai pedir sua permissão. A localização serve só para achar as clínicas e não fica salva.</p>

          <form className="pv-busca" onSubmit={e => { e.preventDefault(); if (texto.trim()) buscar(() => localizar(texto)); }}>
            <label htmlFor="pv-cep" className="pv-sr">CEP ou cidade</label>
            <input id="pv-cep" value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ou digite seu CEP ou cidade" inputMode="text" autoComplete="postal-code" />
            <button type="submit" disabled={st.fase === 'buscando'}>Buscar</button>
          </form>

          {st.fase === 'erro' && <p className="pv-erro" role="alert">{st.msg}</p>}

          {st.fase === 'ok' && (
            <div className="pv-res" aria-live="polite">
              <p className="pv-origem">Mais perto de <b>{st.origem.rotulo.toLowerCase() === 'sua localização' ? 'você' : st.origem.rotulo}</b></p>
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
                      <a href={rotaUrl(c)} target="_blank" rel="noopener noreferrer">Ver rota</a>
                      {c.tel && <a href={telUrl(c)}>Ligar</a>}
                    </div>
                  </li>
                ))}
              </ol>
              {st.lista[0] && st.lista[0].d > 50 && <p className="pv-longe">A rede Care ainda está crescendo na sua região. A clínica mais próxima fica a {dist(st.lista[0].d)}.</p>}
            </div>
          )}

          <a className="pv-mapa" href="#rede-credenciada">Ver todas no mapa</a>
        </div>
      </div>
    </section>
  );
}
