/* Base da rede credenciada + localização do usuário.
   A base vem de ./clinicas.json (gerada a partir do site público da Care, com coordenadas).
   Para trocar pela planilha oficial, basta gerar um JSON no mesmo formato de `Clinica`. */
import raw from './clinicas.json';

export type Clinica = {
  id: string;
  nome: string;
  especialidades: string[];
  h24: boolean;
  tipo: 'clinica' | 'hospital' | 'laboratorio' | 'imagem' | 'petshop' | 'outro';
  endereco: { logradouro: string; numero: string; bairro: string; cidade: string; uf: string; cep: string };
  tel: string;
  whatsapp: boolean;
  lat: number;
  lng: number;
  precisao: 'endereco' | 'bairro' | 'cidade';
  fonte: string;
};

export type Ponto = { lat: number; lng: number; rotulo: string };

export const CLINICAS = (raw as Clinica[]).filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lng));

export const TIPO: Record<Clinica['tipo'], string> = {
  clinica: 'Clínica', hospital: 'Hospital', laboratorio: 'Laboratório', imagem: 'Exames de imagem', petshop: 'Pet shop', outro: 'Atendimento',
};

/** Distância em km (haversine). */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000 / 50) * 50} m` : d < 20 ? `${d.toFixed(1).replace('.', ',')} km` : `${Math.round(d)} km`);

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Centro das clínicas que batem com o filtro (usado quando a busca é uma cidade ou bairro da própria base). */
function centro(lista: Clinica[], rotulo: string): Ponto | null {
  if (!lista.length) return null;
  return { lat: lista.reduce((s, c) => s + c.lat, 0) / lista.length, lng: lista.reduce((s, c) => s + c.lng, 0) / lista.length, rotulo };
}

async function nominatim(q: string): Promise<{ lat: number; lng: number } | null> {
  const u = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=br&limit=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(u, { headers: { Accept: 'application/json' } });
  if (!r.ok) return null;
  const j = await r.json();
  return j[0] ? { lat: +j[0].lat, lng: +j[0].lon } : null;
}

/** Converte o que a pessoa digitou (CEP, cidade ou bairro) num ponto no mapa. */
export async function localizar(texto: string): Promise<Ponto> {
  const t = texto.trim();
  const cep = t.replace(/\D/g, '');
  if (/^\d{8}$/.test(cep)) {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const v = r.ok ? await r.json() : null;
    if (!v || v.erro) throw new Error('CEP não encontrado.');
    const rotulo = [v.bairro, `${v.localidade}/${v.uf}`].filter(Boolean).join(', ');
    for (const q of [[v.logradouro, v.bairro, v.localidade, v.uf], [v.bairro, v.localidade, v.uf], [v.localidade, v.uf]]) {
      const partes = q.filter(Boolean);
      if (partes.length < 2) continue;
      const p = await nominatim(partes.join(', '));
      if (p) return { ...p, rotulo };
    }
    const c = centro(CLINICAS.filter(x => norm(x.endereco.cidade) === norm(v.localidade)), rotulo);
    if (c) return c;
    throw new Error('Não achamos esse CEP no mapa.');
  }
  const n = norm(t);
  if (n.length < 2) throw new Error('Digite um CEP, cidade ou bairro.');
  const cidade = CLINICAS.filter(c => norm(c.endereco.cidade) === n);
  if (cidade.length) return centro(cidade, cidade[0].endereco.cidade)!;
  const bairro = CLINICAS.filter(c => norm(c.endereco.bairro) === n);
  if (bairro.length) return centro(bairro, `${bairro[0].endereco.bairro}, ${bairro[0].endereco.cidade}`)!;
  const p = await nominatim(`${t}, Brasil`);
  if (p) return { ...p, rotulo: t };
  throw new Error('Não encontramos esse lugar.');
}

export function minhaLocalizacao(): Promise<Ponto> {
  return new Promise((ok, fail) => {
    if (!navigator.geolocation) return fail(new Error('Seu navegador não informa a localização.'));
    navigator.geolocation.getCurrentPosition(
      p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, rotulo: 'Sua localização' }),
      e => fail(new Error(e.code === 1 ? 'Permita o acesso à localização ou digite seu CEP.' : 'Não deu para pegar sua localização. Digite seu CEP.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

export const rotaUrl = (c: Clinica) => `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`;
export const telUrl = (c: Clinica) => `tel:+55${c.tel.replace(/\D/g, '')}`;
export const zapUrl = (c: Clinica) => `https://wa.me/55${c.tel.replace(/\D/g, '')}`;
export const enderecoLinha = (c: Clinica) => {
  const e = c.endereco;
  return [[e.logradouro, e.numero].filter(Boolean).join(', '), e.bairro].filter(Boolean).join(' · ');
};
