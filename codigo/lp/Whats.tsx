/* Botão flutuante do WhatsApp (pedido de 14/12), igual em todas as LPs.
   NUMERO: o WhatsApp oficial da Care, só dígitos com DDI e DDD (ex.: 5581999999999).
   Enquanto estiver vazio, o link abre o WhatsApp com a mensagem pronta para a pessoa escolher o contato. */
import './whats.css';

export const NUMERO = '';
const MSG = 'Olá! Vim pelo site e quero saber mais sobre os planos da Care.';

export default function Whats() {
  const href = `https://wa.me/${NUMERO}?text=${encodeURIComponent(MSG)}`;
  return (
    <a className="wpp" href={href} target="_blank" rel="noopener noreferrer" aria-label="Falar com a Care no WhatsApp">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.7-5.7C5.1 9.9 10 5.1 16 5.1s10.9 4.8 10.9 10.7S22 26.4 16 26.4Zm6-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.7-.4Z" />
      </svg>
      <span className="wpp-dica">Fale com a gente</span>
    </a>
  );
}
