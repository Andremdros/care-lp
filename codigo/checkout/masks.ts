// Máscaras e validações do formulário de contratação (nada é enviado: protótipo).
const dig = (v: string) => v.replace(/\D/g, '');

export const maskCPF = (v: string) => dig(v).slice(0, 11)
  .replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
export const maskPhone = (v: string) => {
  const d = dig(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
export const maskCEP = (v: string) => dig(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2');

export function validCPF(v: string) {
  const c = dig(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    const r = (s * 10) % 11; return r === 10 ? 0 : r;
  };
  return calc(9) === Number(c[9]) && calc(10) === Number(c[10]);
}
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const validPhone = (v: string) => dig(v).length === 11;
export const validCEP = (v: string) => dig(v).length === 8;

/** Nome do pet digitado no hero (só o nome; fica na aba do navegador). */
export const PET_KEY = 'care:pet';
export function readPetName() { try { return sessionStorage.getItem(PET_KEY) ?? ''; } catch { return ''; } }
export function savePetName(n: string) { try { sessionStorage.setItem(PET_KEY, n); } catch { /* sem storage: ignora */ } }
