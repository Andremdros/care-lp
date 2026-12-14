import { cloneElement, isValidElement, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lockup, Arrow } from '../components/Brand';
import { PLANOS, FAIXAS, brl } from '../site/data';
import { maskCPF, maskPhone, validEmail, validPhone, readPetName, savePetName } from './masks';
import { TelaCartao, TelaPix, TelaBoleto, Splash, CARTAO_VAZIO, errosCartao, type Cartao } from './Pagamento';
import Lojas from './Lojas';

/** Mockup: dados fictícios devolvidos pela "consulta" do CPF (nenhum dado real). */
const DADOS_FICTICIOS = { nome: 'Ana Souza', email: 'ana.souza@exemplo.com', cel: '(81) 99876-5432' };
import './checkout.css';

type Especie = 'cao' | 'gato';
type Pagamento = 'cartao' | 'pix' | 'boleto';
const PASSOS = ['Seu pet', 'Plano', 'Seus dados', 'Pagamento'];
const NOME_PAG: Record<Pagamento, string> = { cartao: 'Cartão de crédito', pix: 'Pix recorrente', boleto: 'Boleto' };
type Fase = 'form' | 'pagar' | 'splash' | 'done';
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Faixa de idade vinda do site (#contratar/plano/faixa), se houver. */
function faixaDoEndereco(): number | null {
  const n = Number(location.hash.split('/')[2]);
  return Number.isInteger(n) && n >= 0 && n < FAIXAS.length ? n : null;
}

/** Espécie vinda da contratação da LP (#contratar/plano/faixa/especie), se houver. */
function especieDoEndereco(): Especie | null {
  const e = location.hash.split('/')[3];
  return e === 'cao' || e === 'gato' ? e : null;
}

function planoDoEndereco() {
  const s = location.hash.split('/')[1];
  const i = PLANOS.findIndex(p => slug(p.nome) === s);
  return i >= 0 ? i : PLANOS.findIndex(p => p.recomendado);
}

const IcCartao = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" /><path d="M2.5 9.5h19" stroke="currentColor" strokeWidth="2.2" /><path d="M6 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const IcBoleto = () => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><path d="M3.5 5v14M6.5 5v14M9 5v14M12.5 5v14M15 5v14M18.5 5v14M20.5 5v14" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 5v14M12.5 5v14M18.5 5v14" stroke="currentColor" strokeWidth="2.6" /></svg>;
/** Símbolo do Pix (marca do Banco Central), desenhado em azul. */
const IcPix = () => <svg viewBox="0 0 512 512" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M242.4 292.5c5.4-5.4 14.7-5.4 20.1 0l77 77c14.2 14.2 33.1 22 53.1 22h15.1l-97.1 97.1c-30.3 29.5-79.5 29.5-109.8 0l-97.5-97.4h9.3c20 0 38.9-7.8 53.1-22l76.7-76.7zm20.1-73.6c-6.4 5.5-14.6 5.6-20.1 0l-76.7-76.7c-14.2-15.1-33.1-22-53.1-22h-9.3l97.4-97.44c30.4-30.346 79.6-30.346 109.9 0l97.2 97.14h-15.2c-20 0-38.9 7.8-53.1 22l-77 77zm-149.9-76.2c13.8 0 26.5 5.6 37.1 15.4l76.7 76.7c7.2 6.3 16.6 10.8 26.1 10.8 9.4 0 18.8-4.5 26-10.8l77-77c9.8-9.7 23.3-15.3 37.1-15.3h37.7l58.3 58.3c30.3 30.3 30.3 79.5 0 109.8l-58.3 58.3h-37.7c-13.8 0-27.3-5.6-37.1-15.4l-77-77c-13.9-13.9-38.2-13.9-52.1.1l-76.7 76.6c-10.6 9.8-23.3 15.4-37.1 15.4H80.78l-58.02-58c-30.346-30.3-30.346-79.5 0-109.8l58.02-58.1h31.82z"/></svg>;
const Check = () => <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Lock = () => <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></g></svg>;

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className={`ck-field${error ? ' err' : ''}`}>
      <span className="ck-label">{label}</span>
      {isValidElement(children) ? cloneElement(children as ReactElement<{ 'aria-label'?: string; 'aria-invalid'?: boolean }>, { 'aria-label': label, 'aria-invalid': !!error }) : children}
      {error ? <span className="ck-error" role="alert">{error}</span> : hint ? <span className="ck-hint">{hint}</span> : null}
    </label>
  );
}

function Option({ on, onClick, children, className = '' }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`ck-opt${on ? ' on' : ''} ${className}`} onClick={onClick}>
      {children}<span className="ck-radio" aria-hidden="true">{on && <Check />}</span>
    </button>
  );
}

/** Página de contratação (venda) em 4 passos. Protótipo: nada é enviado nem cobrado. */
export default function Checkout() {
  // Veio da contratação da LP com o pet e o plano escolhidos: começa direto nos dados do tutor.
  const [passo, setPasso] = useState(() => (especieDoEndereco() && faixaDoEndereco() !== null && readPetName().trim().length >= 2 ? 2 : 0));
  const [fase, setFase] = useState<Fase>('form');
  const [processando, setProcessando] = useState(false);
  const [cartao, setCartao] = useState<Cartao>(CARTAO_VAZIO);
  const done = fase === 'done';
  const [tentou, setTentou] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const [pet, setPet] = useState(readPetName);
  const [especie, setEspecie] = useState<Especie | null>(especieDoEndereco);
  const [faixa, setFaixa] = useState<number | null>(faixaDoEndereco);
  const [plano, setPlano] = useState(planoDoEndereco);
  const [tutor, setTutor] = useState({ nome: '', email: '', cel: '', cpf: '' });
  const [pag, setPag] = useState<Pagamento>('cartao');
  const [dia, setDia] = useState(10);
  const [aceite, setAceite] = useState(false);
  const [copiou, setCopiou] = useState(false);

  useEffect(() => { document.body.classList.add('ck-body'); window.scrollTo(0, 0); return () => document.body.classList.remove('ck-body'); }, []);
  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); setTentou(false); }, [passo, fase]);
  useEffect(() => { setCopiou(false); }, [fase, pag]);

  const p = PLANOS[plano];
  const preco = p.precos[faixa ?? 0];
  const nomePet = pet.trim().replace(/^\p{L}/u, c => c.toUpperCase());

  const erros = useMemo(() => {
    const e: Record<string, string> = {};
    if (passo === 0) {
      if (nomePet.length < 2) e.pet = 'Diga o nome do seu pet.';
      if (!especie) e.especie = 'Escolha cão ou gato.';
      if (faixa === null) e.faixa = 'Escolha a idade.';
    }
    if (passo === 2) {
      if (tutor.nome.trim().split(/\s+/).length < 2) e.nome = 'Informe nome e sobrenome.';
      if (!validEmail(tutor.email)) e.email = 'E-mail inválido.';
      if (!validPhone(tutor.cel)) e.cel = 'Celular com DDD, 11 dígitos.';
      if (tutor.cpf.replace(/\D/g, '').length !== 11) e.cpf = 'Digite os 11 números do CPF.';
    }
    if (passo === 3 && fase === 'form' && !aceite) e.aceite = 'É preciso aceitar o regulamento para continuar.';
    if (fase === 'pagar' && pag === 'cartao') Object.assign(e, errosCartao(cartao));
    return e;
  }, [passo, fase, pag, cartao, nomePet, especie, faixa, tutor, aceite]);
  const err = (k: string) => (tentou ? erros[k] : undefined);

  const avancar = () => {
    if (Object.keys(erros).length) { setTentou(true); return; }
    if (passo === 0) savePetName(nomePet);
    if (passo < 3) { setPasso(passo + 1); return; }
    if (fase === 'form') { setFase('pagar'); return; }
    // mockup: simula a confirmação do pagamento
    setProcessando(true);
    window.setTimeout(() => { setProcessando(false); setFase('splash'); }, 1400);
  };
  const fimSplash = useCallback(() => setFase('done'), []);
  /** Voltar do topo: volta um passo; no primeiro passo (ou depois de pago) volta para a página da LP. */
  const voltar = () => {
    if (done || (passo === 0 && fase === 'form')) { location.hash = '#lp'; return; }
    if (fase === 'pagar') { setFase('form'); return; }
    setPasso(passo - 1);
  };
  const setC = (k: keyof Cartao, mask?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setCartao(c => ({ ...c, [k]: mask ? mask(e.target.value) : e.target.value }));
  const proxCobranca = useMemo(() => { const d = new Date(); if (pag === 'cartao') d.setMonth(d.getMonth() + 1); else d.setMonth(d.getMonth() + 1, dia); return d.toLocaleDateString('pt-BR'); }, [dia, pag]);
  const rotuloPagar = pag === 'cartao' ? <>Pagar<span className="ck-desk"> R$ {brl(preco)}</span></> : pag === 'pix' ? 'Já paguei' : 'Já paguei o boleto';
  const [busca, setBusca] = useState<'' | 'buscando' | 'ok'>('');
  const buscaT = useRef(0);
  useEffect(() => () => clearTimeout(buscaT.current), []);
  /** Mockup: com os 11 números do CPF, "consulta" e preenche os campos vazios com dados fictícios. */
  const onCpf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cpf = maskCPF(e.target.value);
    setTutor(t => ({ ...t, cpf }));
    clearTimeout(buscaT.current);
    if (cpf.replace(/\D/g, '').length !== 11) { setBusca(''); return; }
    setBusca('buscando');
    buscaT.current = window.setTimeout(() => {
      setTutor(t => ({ ...t, nome: t.nome || DADOS_FICTICIOS.nome, email: t.email || DADOS_FICTICIOS.email, cel: t.cel || DADOS_FICTICIOS.cel }));
      setBusca('ok');
    }, 700);
  };
  const set = (k: keyof typeof tutor, mask?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setTutor(t => ({ ...t, [k]: mask ? mask(e.target.value) : e.target.value }));

  return (
    <div className={`ck${done ? '' : ' ck-split'}`}>
      {/* 14/12 · computador (proposta C aprovada): plano à esquerda, formulário à direita */}
      {!done && (
        <aside className="ck-lado" aria-label="Resumo do plano">
          <a href="#lp" className="ck-lado-logo" aria-label="Care, ir para a página inicial"><Lockup variant="white" height={28} /></a>
          <button type="button" className="ck-lado-voltar" onClick={voltar} disabled={processando}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Voltar
          </button>
          <div className="ck-lado-meio">
            <div className="ck-lado-prog" aria-hidden="true">{PASSOS.map((s, i) => <i key={s} className={i <= passo ? 'on' : ''} />)}</div>
            <p className="ck-lado-kick">Passo {passo + 1} de 4 · {PASSOS[passo]}</p>
            <h2 className="ck-lado-h">Falta pouco para {nomePet.length >= 2 ? <em>{nomePet}</em> : 'seu pet'} ficar protegido.</h2>
            {/* 14/12 · proposta 25 aprovada (só computador): carteirinha clara com o pet saindo pela borda de cima; preenche conforme a pessoa responde */}
            <div className={`ck-cart2${especie ? ' tem-pet' : ''}`}>
              {especie
                ? <img key={especie} className="ck-cart2-pet" src={especie === 'cao' ? '/assets/lp/cart-cao.webp' : '/assets/lp/cart-gato.webp'} alt="" />
                : <span className="ck-cart2-vaga" aria-hidden="true">Cão ou gato?</span>}
              <div className="ck-cart2-top">
                <Lockup variant="ink" height={24} />
                {passo >= 1 && <span className="ck-cart2-selo" key={plano}>{p.nome}</span>}
              </div>
              <div className="ck-cart2-dados">
                <p className={`ck-cart2-nome${nomePet.length >= 2 ? '' : ' vz'}`}>{nomePet.length >= 2 ? nomePet : 'Nome do pet'}</p>
                <p className={`ck-cart2-sub${especie || faixa !== null ? '' : ' vz'}`}>{[especie ? (especie === 'cao' ? 'Cão' : 'Gato') : null, faixa !== null ? FAIXAS[faixa] : null].filter(Boolean).join(' · ') || 'Espécie e idade'}</p>
                <div className="ck-cart2-campo">
                  <small>Mensalidade</small>
                  {passo >= 1 ? <b className="ck-num" key={`${plano}-${faixa}`}>R$ {brl(preco)}<i>/mês</i></b> : <b className="vz">Escolha o plano</b>}
                </div>
              </div>
              <p className="ck-cart2-rod">{tutor.nome.trim().length >= 3 ? <>Responsável: <b>{tutor.nome.trim()}</b></> : 'Carteira ativa após o pagamento'}</p>
            </div>
          </div>
          <p className="ck-lado-rod"><Lock /> Pagamento processado com segurança pela Asaas.</p>
        </aside>
      )}
      <header className="ck-top">
        <button type="button" className="ck-voltar" onClick={voltar} disabled={processando}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Voltar
        </button>
        <a href="#lp" className="ck-top-logo" aria-label="Care, ir para a página inicial"><Lockup variant="ink" height={28} /></a>
        <span className="ck-secure" title="Ambiente seguro"><Lock /><span className="ck-secure-t">Ambiente seguro</span></span>
      </header>

      <div className="ck-wrap" ref={top}>
        {fase === 'splash' && <Splash plano={p.nome} valor={preco} onDone={fimSplash} />}
        {!done ? (
          <>
            <main className="ck-main">
              <div className="ck-progress" aria-label={`Passo ${passo + 1} de 4: ${PASSOS[passo]}`}>
                {PASSOS.map((s, i) => <i key={s} className={i <= passo ? 'on' : ''} />)}
              </div>
              <p className="ck-step">Passo {passo + 1} de 4 · {fase === 'pagar' ? `Pagamento com ${({ cartao: 'cartão', pix: 'Pix recorrente', boleto: 'boleto' } as const)[pag]}` : PASSOS[passo]}</p>

              <AnimatePresence mode="wait">
                <motion.section key={fase === 'pagar' ? `pagar-${pag}` : passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ type: 'spring', stiffness: 360, damping: 36 }}>
                  {passo === 0 && (
                    <>
                      <h1 className="ck-h1">Vamos começar pelo seu pet.</h1>
                      <Field label="Nome do pet" error={err('pet')}>
                        <input value={pet} onChange={e => setPet(e.target.value.slice(0, 24))} placeholder="Ex.: Thor" autoComplete="off" />
                      </Field>
                      <fieldset className="ck-group">
                        <legend className="ck-label">É cão ou gato?</legend>
                        <div className="ck-row2" role="radiogroup">
                          <Option on={especie === 'cao'} onClick={() => setEspecie('cao')}><b>Cão</b></Option>
                          <Option on={especie === 'gato'} onClick={() => setEspecie('gato')}><b>Gato</b></Option>
                        </div>
                        {err('especie') && <span className="ck-error" role="alert">{err('especie')}</span>}
                      </fieldset>
                      <fieldset className="ck-group">
                        <legend className="ck-label">Qual a idade{nomePet ? ` de ${nomePet}` : ''}?</legend>
                        <div className="ck-col" role="radiogroup">
                          {FAIXAS.map((f, i) => (
                            <Option key={f} on={faixa === i} onClick={() => setFaixa(i)}><b>{f}</b></Option>
                          ))}
                        </div>
                        {err('faixa') ? <span className="ck-error" role="alert">{err('faixa')}</span> : <span className="ck-hint">Mais de 14 anos? <a href="#">Fale com a gente no WhatsApp</a>.</span>}
                      </fieldset>
                    </>
                  )}

                  {passo === 1 && (
                    <>
                      <h1 className="ck-h1">Escolha o plano{nomePet ? ` de ${nomePet}` : ''}.</h1>
                      <p className="ck-lead">Mesmo preço para qualquer raça. Sem coparticipação.</p>
                      <div className="ck-col" role="radiogroup">
                        {PLANOS.map((pl, i) => (
                          <Option key={pl.nome} on={plano === i} onClick={() => setPlano(i)} className="ck-plan">
                            <span className="ck-plan-top"><b>{pl.nome}</b>{pl.recomendado && <em>Recomendado</em>}{pl.tag && <em>{pl.tag}</em>}</span>
                            <span className="ck-plan-price ck-num">R$ {brl(pl.precos[faixa ?? 0])}<small>/mês</small></span>
                            <small className="ck-plan-items">{pl.itens.join(' · ')}</small>
                          </Option>
                        ))}
                      </div>
                    </>
                  )}

                  {passo === 2 && (
                    <>
                      <h1 className="ck-h1">Agora, seus dados.</h1>
                      <p className="ck-lead">Usamos só para o contrato e para falar com você.</p>
                      <Field label="CPF" error={err('cpf')} hint={busca === 'buscando' ? 'Buscando seus dados…' : busca === 'ok' ? 'Encontramos seus dados. Confira e ajuste se precisar.' : 'Com o CPF, preenchemos o resto para você.'}>
                        <input inputMode="numeric" value={tutor.cpf} onChange={onCpf} placeholder="000.000.000-00" autoFocus />
                      </Field>
                      <Field label="Nome completo" error={err('nome')}><input value={tutor.nome} onChange={set('nome')} autoComplete="name" /></Field>
                      <Field label="E-mail" error={err('email')}><input type="email" inputMode="email" value={tutor.email} onChange={set('email')} autoComplete="email" /></Field>
                      <Field label="Celular" error={err('cel')}><input inputMode="tel" value={tutor.cel} onChange={set('cel', maskPhone)} placeholder="(81) 90000-0000" autoComplete="tel" /></Field>
                    </>
                  )}

                  {fase === 'pagar' && pag === 'cartao' && (
                    <TelaCartao c={cartao} set={setC} err={err} valor={preco}>
                      {(label, error, input) => <Field key={label} label={label} error={error}>{input}</Field>}
                    </TelaCartao>
                  )}
                  {fase === 'pagar' && pag === 'pix' && <><TelaPix valor={preco} pet={nomePet} dia={dia} onCopiar={() => setCopiou(true)} /><button type="button" className="ck-trocar" onClick={() => setFase('form')}>Trocar forma de pagamento</button></>}
                  {fase === 'pagar' && pag === 'boleto' && <TelaBoleto valor={preco} email={tutor.email} />}

                  {passo === 3 && fase === 'form' && (
                    <>
                      <h1 className="ck-h1">Como prefere pagar?</h1>
                      <div className="ck-col ck-pags" role="radiogroup" aria-label="Forma de pagamento">
                        <Option on={pag === 'cartao'} onClick={() => setPag('cartao')} className="ck-pag"><span className="ck-pag-ic"><IcCartao /></span><span className="ck-pag-txt"><b>Cartão de crédito</b><small>Cobrança automática todo mês</small></span></Option>
                        <Option on={pag === 'boleto'} onClick={() => setPag('boleto')} className="ck-pag"><span className="ck-pag-ic"><IcBoleto /></span><span className="ck-pag-txt"><b>Boleto</b><small>Também fica no App Care</small></span></Option>
                        <Option on={pag === 'pix'} onClick={() => setPag('pix')} className="ck-pag"><span className="ck-pag-ic"><IcPix /></span><span className="ck-pag-txt"><b>Pix recorrente</b><small>Autorize uma vez e a mensalidade sai sozinha</small></span></Option>
                      </div>
                      {pag !== 'cartao' && (
                      <fieldset className="ck-group">
                        <legend className="ck-label">Dia do vencimento</legend>
                        <div className="ck-days" role="radiogroup">
                          {[5, 10, 15, 20].map(d => <button type="button" role="radio" aria-checked={dia === d} key={d} className={dia === d ? 'on' : ''} onClick={() => setDia(d)}>{d}</button>)}
                        </div>
                      </fieldset>
                      )}
                      <label className={`ck-check${err('aceite') ? ' err' : ''}`}>
                        <input type="checkbox" checked={aceite} onChange={e => setAceite(e.target.checked)} aria-label="Li e aceito o regulamento do plano, incluindo as carências" />
                        <span>Li e aceito o <a href="#" onClick={e => e.preventDefault()}>regulamento do plano</a>, incluindo as carências.</span>
                      </label>
                      {err('aceite') && <span className="ck-error" role="alert">{err('aceite')}</span>}
                      <p className="ck-fine">No próximo passo você paga com {pag === 'pix' ? 'Pix recorrente' : NOME_PAG[pag].toLowerCase()}, em ambiente seguro do parceiro de cobrança.</p>
                    </>
                  )}
                </motion.section>
              </AnimatePresence>

              <div className={`ck-actions${fase === 'pagar' && pag === 'pix' ? ` is-pix${copiou ? '' : ' is-espera'}` : ''}`}>
                <span className="ck-actions-price"><small>{p.nome}</small><b className="ck-num">R$ {brl(preco)}<i>/mês</i></b></span>
                <button type="button" className={`btn btn-amber ck-next${processando ? ' is-busy' : ''}`} onClick={avancar} disabled={processando} aria-busy={processando}>
                  {processando ? <><span className="ck-spin" aria-hidden="true" />Confirmando…</> : passo < 3 ? <>Continuar <Arrow /></> : fase === 'form' ? <>Ir para o pagamento <Arrow /></> : rotuloPagar}
                </button>
              </div>
            </main>
          </>
        ) : (
          <motion.main className="ck-done" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
            <section className="ck-heroB" aria-labelledby="ck-done-t">
              <span className="ck-heroB-selo"><i><Check /></i>Pagamento concluído</span>
              <h1 className="ck-h1" id="ck-done-t">Agora é só baixar o App Care.</h1>
              <p className="ck-lead">{nomePet} já está protegido. A carteirinha e o atendimento 24h ficam no app.</p>
              <Lojas />
              <div className="ck-heroB-fone"><div><img src="/assets/lp/app-inicio.webp" alt={`Tela inicial do App Care com a carteirinha de ${nomePet}`} loading="lazy" /></div></div>
            </section>
            <ol className="ck-passosB">
              <li><b>Baixe o App Care</b><span>Na App Store ou no Google Play.</span></li>
              <li><b>Entre com seu CPF</b><span>Você cria a senha no primeiro acesso.</span></li>
              <li><b>Veja a carteirinha</b><span>A de {nomePet} já está lá.</span></li>
            </ol>
            <details className="ck-reciboB">
              <summary>Ver recibo do pagamento</summary>
              <section className="ck-recibo" aria-label="Plano pago">
              <header><span className="ck-recibo-ok"><Check /></span><b>Plano pago</b><small>Pagamento confirmado</small></header>
              <dl>
                <div><dt>Plano</dt><dd>{p.nome} · {nomePet}</dd></div>
                <div><dt>Valor</dt><dd className="ck-num">R$ {brl(preco)}/mês</dd></div>
                <div><dt>Forma</dt><dd>{NOME_PAG[pag]}{pag === 'cartao' && cartao.numero ? ` final ${cartao.numero.slice(-4)}` : ''}</dd></div>
                <div><dt>Próxima cobrança</dt><dd className="ck-num">{proxCobranca}</dd></div>
              </dl>
            </section>
              <p>Enviamos o contrato e os próximos passos para <b>{tutor.email}</b>.</p>
            </details>
            <a href="#lp" className="btn btn-ink">Voltar ao site</a>
            <p className="ck-fine">Protótipo: nenhum dado foi enviado e nenhuma cobrança foi feita.</p>
          </motion.main>
        )}
      </div>
    </div>
  );
}
