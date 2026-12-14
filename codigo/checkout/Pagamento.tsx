import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { brl } from '../site/data';

/* Telas de pagamento do checkout (mockup): cartão, Pix recorrente (autorização com QR code) e boleto,
   mais a tela de abertura "Compra confirmada". Nada é cobrado: os códigos são fictícios. */

export const maskCartao = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
export const maskValidade = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
export const maskCvv = (v: string) => v.replace(/\D/g, '').slice(0, 4);

export type Cartao = { numero: string; nome: string; validade: string; cvv: string };
export const CARTAO_VAZIO: Cartao = { numero: '', nome: '', validade: '', cvv: '' };

export function errosCartao(c: Cartao) {
  const e: Record<string, string> = {};
  if (c.numero.replace(/\D/g, '').length < 16) e.numero = 'Digite os 16 números do cartão.';
  if (c.nome.trim().length < 3) e.nomeCartao = 'Como está impresso no cartão.';
  const [m, a] = c.validade.split('/').map(Number);
  if (!(m >= 1 && m <= 12 && c.validade.length === 5 && a >= 26)) e.validade = 'Use MM/AA.';
  if (c.cvv.length < 3) e.cvv = '3 ou 4 números no verso.';
  return e;
}

const Copy = () => <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></g></svg>;

function CopyBtn({ texto, rotulo, onCopiar }: { texto: string; rotulo: string; onCopiar?: () => void }) {
  const [ok, setOk] = useState(false);
  useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 2200); return () => clearTimeout(t); }, [ok]);
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); } catch { /* prévia sem área de transferência */ } setOk(true); onCopiar?.(); };
  return (
    <button type="button" className={`ck-copy${ok ? ' ok' : ''}`} onClick={copiar}>
      <Copy />{ok ? 'Copiado!' : rotulo}
      <span className="ck-sr" aria-live="polite">{ok ? 'Código copiado' : ''}</span>
    </button>
  );
}

/* ── Cartão ── */
export function TelaCartao({ c, set, err, valor, children }: {
  c: Cartao; set: (k: keyof Cartao, mask?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  err: (k: string) => string | undefined; valor: number; children: (label: string, error: string | undefined, input: ReactNode, hint?: string) => ReactNode;
}) {
  const num = c.numero.padEnd(19, '•').replace(/(\d{4}|•{4}) ?/g, '$1 ').trim();
  const bandeira = c.numero.startsWith('4') ? 'VISA' : /^5[1-5]/.test(c.numero) ? 'mastercard' : '';
  const [verso, setVerso] = useState(false); // 14/12: o cartão gira para mostrar o verso quando a pessoa vai digitar o CVV
  return (
    <>
      <h1 className="ck-h1">Dados do cartão.</h1>
      <p className="ck-lead">A cobrança de R$ {brl(valor)} se repete todo mês, no mesmo cartão.</p>
      <div className="ck-card-3d" aria-hidden="true">
        <div className={`ck-card-gira${verso ? ' virado' : ''}`}>
          <div className="ck-card">
            <span className="ck-card-chip" />
            <span className="ck-card-brand">{bandeira || 'crédito'}</span>
            <span className="ck-card-num ck-num">{num}</span>
            <span className="ck-card-foot"><span>{c.nome.toUpperCase() || 'NOME NO CARTÃO'}</span><span className="ck-num">{c.validade || 'MM/AA'}</span></span>
          </div>
          <div className="ck-card ck-card-verso">
            <span className="ck-card-tarja" />
            <span className="ck-card-ass"><small>CVV</small><b className="ck-num">{(c.cvv || '').padEnd(3, '•')}</b></span>
            <span className="ck-card-verso-brand">{bandeira || 'crédito'}</span>
          </div>
        </div>
      </div>
      {children('Número do cartão', err('numero'), <input inputMode="numeric" autoComplete="cc-number" value={c.numero} onChange={set('numero', maskCartao)} placeholder="0000 0000 0000 0000" />)}
      {children('Nome impresso no cartão', err('nomeCartao'), <input autoComplete="cc-name" value={c.nome} onChange={set('nome')} placeholder="Como aparece no cartão" />)}
      <div className="ck-row2">
        {children('Validade', err('validade'), <input inputMode="numeric" autoComplete="cc-exp" value={c.validade} onChange={set('validade', maskValidade)} placeholder="MM/AA" />)}
        {children('CVV', err('cvv'), <input inputMode="numeric" autoComplete="cc-csc" value={c.cvv} onChange={set('cvv', maskCvv)} onFocus={() => setVerso(true)} onBlur={() => setVerso(false)} placeholder="123" />)}
      </div>
      <p className="ck-fine ck-fine-lock">Pagamento processado com segurança pela Asaas. A Care não guarda os dados do seu cartão.</p>
    </>
  );
}

/* ── Pix ── */
function Finder({ r, c }: { r: number; c: number }) {
  return <g><rect x={c} y={r} width="7" height="7" rx="1.4" /><rect x={c + 1} y={r + 1} width="5" height="5" rx=".9" fill="#fff" /><rect x={c + 2} y={r + 2} width="3" height="3" rx=".6" /></g>;
}
/** QR code ilustrativo (padrão fixo, não é um Pix de verdade). */
function QR({ seed = 7 }: { seed?: number }) {
  const n = 29;
  const cells = useMemo(() => {
    let x = seed; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
    const out: [number, number][] = [];
    const finder = (r: number, c: number) => [[0, 0], [0, n - 7], [n - 7, 0]].some(([fr, fc]) => r >= fr - 1 && r <= fr + 7 && c >= fc - 1 && c <= fc + 7);
    const centro = (r: number, c: number) => Math.abs(r - 14) <= 3 && Math.abs(c - 14) <= 3;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!finder(r, c) && !centro(r, c) && rnd() > 0.52) out.push([r, c]);
    return out;
  }, [seed]);
  return (
    <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className="ck-qr" role="img" aria-label="QR code da autorização do Pix recorrente">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <g fill="#0F1B69">
        {cells.map(([r, c]) => <rect key={`${r}-${c}`} x={c + .06} y={r + .06} width=".88" height=".88" rx=".22" />)}
        <Finder r={0} c={0} /><Finder r={0} c={n - 7} /><Finder r={n - 7} c={0} />
      </g>
      <rect x="11.2" y="11.2" width="6.6" height="6.6" rx="1.6" fill="#2DB3BC" />
      <path d="M13.3 14.5h2.4M14.5 13.3v2.4" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function TelaPix({ valor, pet, dia, onCopiar }: { valor: number; pet: string; dia: number; onCopiar?: () => void }) {
  const codigo = `00020126580014BR.GOV.BCB.PIX0136care-mockup-${pet.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') || 'pet'}-recorrente520400005303986540${String(valor.toFixed(2)).length}${valor.toFixed(2)}5802BR5913CARE MOCKUP6006RECIFE62070503***6304A1B2`;
  return (
    <>
      <h1 className="ck-h1">Autorize o Pix recorrente.</h1>
      <div className="ck-pix">
        <div className="ck-pix-qr"><QR /></div>
        <div className="ck-pix-cola">
          <span className="ck-label">Pix copia e cola</span>
          <code>{codigo}</code>
        </div>
        <div className="ck-pix-side">
          <span className="ck-pix-valor"><small>Valor mensal</small><b className="ck-num">R$ {brl(valor)}</b></span>
          <span className="ck-pix-data"><small>Data de cobrança</small><b>Todo dia <span className="ck-num">{dia}</span></b></span>
          <span className="ck-pix-wait"><i className="ck-dot" />Aguardando autorização</span>
        </div>
        <div className="ck-pix-btn"><CopyBtn texto={codigo} rotulo="Copiar código Pix" onCopiar={onCopiar} /></div>
      </div>
      <p className="ck-pix-txt">Cole o código no app do seu banco, em <b>Pix copia e cola</b>, ou leia o QR code. Você autoriza <b>uma vez só</b> e a mensalidade é paga sozinha todo dia {dia}.</p>
    </>
  );
}

/* ── Boleto ── */
export function TelaBoleto({ valor, email }: { valor: number; email: string }) {
  const venc = useMemo(() => { const d = new Date(); d.setDate(d.getDate() + 3); return d.toLocaleDateString('pt-BR'); }, []);
  const cents = String(Math.round(valor * 100)).padStart(10, '0');
  const linha = `00190.00009 01234.567004 00000.000000 9 ${'0000'}${cents}`;
  const barras = useMemo(() => { let x = 3; return Array.from({ length: 64 }, () => ((x = (x * 9301 + 49297) % 233280) / 233280 > .5 ? 3 : 1)); }, []);
  return (
    <>
      <h1 className="ck-h1">Seu boleto está pronto.</h1>
      <p className="ck-lead">Pague em qualquer banco, lotérica ou app até <b>{venc}</b>. A compensação leva até 2 dias úteis.</p>
      <div className="ck-boleto">
        <div className="ck-boleto-top">
          <span><small>Valor</small><b className="ck-num">R$ {brl(valor)}</b></span>
          <span><small>Vencimento</small><b className="ck-num">{venc}</b></span>
        </div>
        <div className="ck-barcode" aria-hidden="true">{barras.map((w, i) => <i key={i} style={{ width: w }} />)}</div>
        <span className="ck-label">Linha digitável</span>
        <div className="ck-code"><code className="ck-num">{linha}</code><CopyBtn texto={linha.replace(/\D/g, '')} rotulo="Copiar" /></div>
        <button type="button" className="ck-pdf" onClick={e => e.preventDefault()}>Baixar boleto em PDF</button>
      </div>
      <p className="ck-fine">Também enviamos o boleto para <b>{email}</b> e ele fica no App Care. Protótipo: o código é fictício.</p>
    </>
  );
}

/* ── Abertura: compra confirmada ── */
export function Splash({ plano, valor, onDone }: { plano: string; valor: number; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 4200); return () => clearTimeout(t); }, [onDone]);
  return (
    <div className="ck-splash" role="dialog" aria-modal="true" aria-labelledby="ck-splash-t">
      <div className="ck-splash-ic">
        <span className="ck-splash-ring" /><span className="ck-splash-ring" />
        <svg viewBox="0 0 96 96" aria-hidden="true">
          <circle cx="48" cy="48" r="44" className="ck-splash-circle" />
          <path d="M29 49.5l13 13L68 35" className="ck-splash-check" />
        </svg>
      </div>
      <h1 className="ck-splash-t" id="ck-splash-t">Pagamento confirmado</h1>
      <p className="ck-splash-s">Plano {plano} pago · R$ {brl(valor)}/mês</p>
      <div className="ck-splash-barra" aria-hidden="true"><i /></div>
      <button type="button" className="ck-splash-seguir" onClick={onDone}>Continuar</button>
    </div>
  );
}
