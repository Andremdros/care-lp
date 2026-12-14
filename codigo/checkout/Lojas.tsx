/* Botões de download do App Care (pedido de 14/12). Links oficiais, tirados do site público da Care. */
import './lojas.css';

export const APP_STORE = 'https://apps.apple.com/us/app/care-plano-de-saude-animal/id6746734717';
export const GOOGLE_PLAY = 'https://play.google.com/store/search?q=care+plano+de+saude+animal&c=apps';

export default function Lojas({ tom = 'escuro' }: { tom?: 'escuro' | 'claro' }) {
  return (
    <div className={`lojas lojas-${tom}`}>
      <a className="loja" href={APP_STORE} target="_blank" rel="noopener noreferrer" aria-label="Baixar o App Care na App Store">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9ZM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4Z" /></svg>
        <span><small>Baixe na</small>App Store</span>
      </a>
      <a className="loja" href={GOOGLE_PLAY} target="_blank" rel="noopener noreferrer" aria-label="Baixar o App Care no Google Play">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="#00D7FE" d="M3.6 2.3c-.3.3-.4.7-.4 1.2v17c0 .5.1.9.4 1.2l9.5-9.7-9.5-9.7Z" /><path fill="#FFCE00" d="m16.3 15.2-3.2-3.2 3.2-3.2 3.7 2.1c1 .6 1 1.6 0 2.2l-3.7 2.1Z" /><path fill="#FF3A44" d="M16.3 15.2 13.1 12l-9.5 9.7c.4.4.9.4 1.6.1l11.1-6.6Z" /><path fill="#00F076" d="M16.3 8.8 5.2 2.2c-.7-.4-1.2-.3-1.6.1l9.5 9.7 3.2-3.2Z" /></svg>
        <span><small>Disponível no</small>Google Play</span>
      </a>
    </div>
  );
}
