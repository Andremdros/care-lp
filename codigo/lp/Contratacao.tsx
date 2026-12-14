import { useEffect, useRef, useState } from 'react';
import { PLANOS, FAIXAS, brl } from '../site/data';
import { savePetName } from '../checkout/masks';

/** Opção em cartão com o círculo à direita, igual ao passo 1 da compra. */
function Opcao({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`lp-po${on ? ' on' : ''}`} onClick={e => { const b = e.currentTarget; b.classList.remove('lp-po-pop'); void b.offsetWidth; b.classList.add('lp-po-pop'); onClick(); }}>
      <b>{children}</b>
      <span className="lp-po-radio" aria-hidden="true">{on && <svg width="16" height="16" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
    </button>
  );
}

/** Cão ou gato: ao escolher, o cartão ganha a cor do pet e a ilustração aparece acima do nome. */
function OpcaoPet({ tipo, on, onClick }: { tipo: 'cao' | 'gato'; on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`lp-po lp-pet lp-pet-${tipo}${on ? ' on' : ''}`} onClick={e => { const b = e.currentTarget; b.classList.remove('lp-po-pop'); void b.offsetWidth; b.classList.add('lp-po-pop'); onClick(); }}>
      <span className="lp-pet-ilu">{tipo === 'cao' ? <img src="/assets/lp/sel-cao.webp" alt="" width={72} height={72} /> : <img src="/assets/lp/sel-gato.webp" alt="" width={72} height={72} />}</span>
      <b>{tipo === 'cao' ? 'Cão' : 'Gato'}</b>
      <span className="lp-po-radio" aria-hidden="true">{on && <svg width="16" height="16" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
    </button>
  );
}

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Tela cheia de contratação aberta pelo campo do nome do pet (não é modal: não fecha ao tocar fora).
 *  14/12: primeiro os dados do pet (nome, cão ou gato, idade); depois a escolha do plano, sem a idade na tela.
 *  Segue para o checkout com tudo preenchido (#contratar/<plano>/<faixa>/<especie>). */
export default function Contratacao({ pet: petInicial, faixaInicial, onClose }: { pet: string; faixaInicial: number; onClose: () => void }) {
  const [etapa, setEtapa] = useState<'pet' | 'plano'>('pet');
  const [nome, setNome] = useState(petInicial);
  const [especie, setEspecie] = useState<'cao' | 'gato' | null>(null);
  const [tentou, setTentou] = useState(false);
  const [faixa, setFaixa] = useState(faixaInicial);
  const pet = nome.trim().replace(/^\p{L}/u, c => c.toUpperCase());
  const erroNome = pet.length < 2 ? 'Diga o nome do seu pet.' : '';
  const erroEspecie = especie ? '' : 'Escolha cão ou gato.';
  const verPlanos = () => { if (erroNome || erroEspecie) { setTentou(true); return; } savePetName(pet); setEtapa('plano'); box.current?.querySelector('.lp-sheet-body')?.scrollTo(0, 0); };
  const destino = (nomePlano: string) => `#contratar/${slug(nomePlano)}/${faixa}/${especie ?? ''}`;
  const [plano, setPlano] = useState(() => PLANOS.findIndex(p => p.recomendado));
  const box = useRef<HTMLDivElement>(null);
  const p = PLANOS[plano];

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('#lp-sheet-t')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>('button, a[href]')];
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', onKey); opener?.focus(); };
  }, [onClose]);

  return (
    <div className="lp-sheet-bg">
      <div className="lp-sheet" role="dialog" aria-modal="true" aria-labelledby="lp-sheet-t" ref={box}>
        <div className="lp-sheet-bar">
          <button type="button" className="lp-sheet-back" onClick={etapa === 'plano' ? () => setEtapa('pet') : onClose}>
            <svg viewBox="0 0 18 18" width="18" height="18" fill="none" aria-hidden="true"><path d="M14.625 9H3.375M7.875 13.5L3.375 9L7.875 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Voltar
          </button>
          <img src="/assets/lp/logo.webp" alt="Care" width={88} height={30} className="lp-sheet-logo" />
          <span className="lp-sheet-step" aria-hidden="true" />
        </div>
        <div className="lp-sheet-body">
          {etapa === 'pet' ? (
            <div className="lp-sheet-top lp-sheet-pet">
              <header className="lp-sheet-head">
                <p className="lp-sheet-kicker">Contratação · 1 de 2</p>
                <h2 id="lp-sheet-t" tabIndex={-1}>Conte sobre {pet.length >= 2 ? <span>{pet}</span> : 'o seu pet'}.</h2>
              </header>
              <label className="lp-sheet-campo">
                <span>Nome do pet</span>
                <input value={nome} onChange={e => setNome(e.target.value.slice(0, 24))} placeholder="Ex.: Thor" autoComplete="off" aria-invalid={tentou && !!erroNome} />
                {tentou && erroNome && <small role="alert">{erroNome}</small>}
              </label>
              <fieldset className="lp-po-grupo">
                <legend>É cão ou gato?</legend>
                <div className="lp-po-2" role="radiogroup" aria-label="Espécie">
                  <OpcaoPet tipo="cao" on={especie === 'cao'} onClick={() => setEspecie('cao')} />
                  <OpcaoPet tipo="gato" on={especie === 'gato'} onClick={() => setEspecie('gato')} />
                </div>
                {tentou && erroEspecie && <small className="lp-sheet-erro" role="alert">{erroEspecie}</small>}
              </fieldset>
              <fieldset className="lp-po-grupo">
                <legend>Qual a idade{pet.length >= 2 ? ` de ${pet}` : ' do pet'}?</legend>
                <div className="lp-po-col" role="radiogroup" aria-label="Idade do pet">
                  {FAIXAS.map((f, i) => <Opcao key={f} on={faixa === i} onClick={() => setFaixa(i)}>{f}</Opcao>)}
                </div>
                <p className="lp-po-dica">Mais de 14 anos? <a href="#">Fale com a gente no WhatsApp</a>.</p>
              </fieldset>
            </div>
          ) : (
          <>
          <div className="lp-sheet-top">
          <header className="lp-sheet-head">
            <p className="lp-sheet-kicker">Contratação · 2 de 2</p>
            <h2 id="lp-sheet-t" tabIndex={-1}>Escolha o plano {pet ? <>de <span>{pet}</span></> : 'do seu pet'}.</h2>
            <p className="lp-sheet-note">Mesmo preço para qualquer raça ou porte. Sem coparticipação.</p>
          </header>
          </div>

          <div className="lp-sheet-plans" role="radiogroup" aria-label="Plano">
            {PLANOS.map((pl, i) => (
              <div key={pl.nome} className={`lp-opt ${pl.recomendado ? 'is-destaque' : ''} ${plano === i ? 'is-on' : ''}`}>
                {pl.recomendado && <span className="lp-opt-selo">Recomendado</span>}
                <button type="button" role="radio" aria-checked={plano === i} className="lp-opt-sel" onClick={() => setPlano(i)}>
                  <span className="lp-opt-top">
                    <span className="lp-opt-name"><b>{pl.nome}</b>{pl.tag && <em>{pl.tag}</em>}</span>
                    <span className="lp-opt-price"><small>R$</small>{brl(pl.precos[faixa])}<small>/mês</small></span>
                  </span>
                  <ul className="lp-opt-resumo">{pl.itens.map(it => <li key={it}>{it}</li>)}</ul>
                  <span className="lp-opt-radio" aria-hidden="true" />
                </button>
                {/* atalho para seguir direto com este plano, logo abaixo do texto */}
                <a className="lp-opt-go" href={destino(pl.nome)} onClick={() => setPlano(i)} aria-label={`Continuar com o plano ${pl.nome}`}>
                  Continuar
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
              </div>
            ))}
          </div>
          </>
          )}
        </div>

        <footer className="lp-sheet-foot">
          <div className="lp-sheet-foot-in">
          {etapa === 'pet' ? (
            <button type="button" className="lp-sheet-go lp-sheet-go-full" onClick={verPlanos}>Ver planos
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ) : (<>
          <span className="lp-sheet-total"><small>Plano {p.nome}</small><b>R$ {brl(p.precos[faixa])}<i>/mês</i></b></span>
          <a className="lp-sheet-go" href={destino(p.nome)}>Continuar
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
          </>)}
          </div>
        </footer>
      </div>
    </div>
  );
}
