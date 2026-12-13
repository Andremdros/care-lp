import { useEffect, useRef, useState } from 'react';
import { PLANOS, FAIXAS, brl } from '../site/data';

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Painel de contratação aberto pelo campo do nome do pet: escolhe idade e plano,
 *  mostra o valor de cada plano para a idade escolhida e segue para o checkout (#contratar/<plano>/<faixa>). */
export default function Contratacao({ pet, faixaInicial, onClose }: { pet: string; faixaInicial: number; onClose: () => void }) {
  const [faixa, setFaixa] = useState(faixaInicial);
  const [plano, setPlano] = useState(() => PLANOS.findIndex(p => p.destaque));
  const box = useRef<HTMLDivElement>(null);
  const p = PLANOS[plano];

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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
    <div className="lp-sheet-bg" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lp-sheet" role="dialog" aria-modal="true" aria-labelledby="lp-sheet-t" ref={box}>
        <header className="lp-sheet-head">
          <div>
            <p className="lp-sheet-kicker">Contratação</p>
            <h2 id="lp-sheet-t">Escolha o plano {pet ? <>de <span>{pet}</span></> : 'do seu pet'}.</h2>
          </div>
          <button type="button" className="lp-sheet-x" aria-label="Fechar" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="lp-sheet-body">
          <fieldset className="lp-sheet-idade">
            <legend>Qual a idade{pet ? ` de ${pet}` : ' do pet'}?</legend>
            <div role="radiogroup" aria-label="Idade do pet">
              {FAIXAS.map((f, i) => (
                <button type="button" role="radio" aria-checked={faixa === i} key={f} onClick={() => setFaixa(i)}>{f}</button>
              ))}
            </div>
            <p className="lp-sheet-note">Mesmo preço para qualquer raça ou porte. Sem coparticipação.</p>
          </fieldset>

          <div className="lp-sheet-plans" role="radiogroup" aria-label="Plano">
            {PLANOS.map((pl, i) => (
              <button type="button" role="radio" aria-checked={plano === i} key={pl.nome} className={`lp-opt ${pl.destaque ? 'is-destaque' : ''}`} onClick={() => setPlano(i)}>
                <span className="lp-opt-top">
                  <span className="lp-opt-name"><b>{pl.nome}</b>{pl.destaque && <em>Cobre cirurgias</em>}</span>
                  <span className="lp-opt-price"><small>R$</small>{brl(pl.precos[faixa])}<small>/mês</small></span>
                </span>
                <span className="lp-opt-resumo">{pl.itens.join(' · ')}</span>
                <span className="lp-opt-radio" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <footer className="lp-sheet-foot">
          <span className="lp-sheet-total"><small>{p.nome} · {FAIXAS[faixa]}</small><b>R$ {brl(p.precos[faixa])}<i>/mês</i></b></span>
          <a className="lp-sheet-go" href={`#contratar/${slug(p.nome)}/${faixa}`}>Continuar
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.375 9H14.625M10.125 13.5L14.625 9L10.125 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </footer>
      </div>
    </div>
  );
}
