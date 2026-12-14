import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Clinica, Ponto } from './geo';

const pin = (c: Clinica, ativo: boolean) => L.divIcon({
  className: '',
  html: `<span class="rd-pin${c.h24 ? ' h24' : ''}${ativo ? ' on' : ''}"><i></i></span>`,
  iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28],
});

/** Mapa com as clínicas filtradas, a origem da busca e a clínica selecionada. */
export default function Mapa({ lista, origem, ativa, onPick }: { lista: Clinica[]; origem: Ponto | null; ativa: string | null; onPick: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const marks = useRef(new Map<string, L.Marker>());
  const alvo = useRef<{ b: L.LatLngBounds; z: number } | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    // OpenStreetMap sem chave; o tom cinza claro vem do filtro em rede.css (.rd-map .leaflet-tile-pane)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    m.setView([-12, -42], 4);
    m.on('focus', () => m.scrollWheelZoom.enable());
    m.on('blur', () => m.scrollWheelZoom.disable());
    map.current = m; layer.current = L.layerGroup().addTo(m);
    // a aba Mapa começa escondida no celular: ao aparecer, mede de novo e reenquadra
    let vazio = el.current!.clientWidth === 0;
    const ro = new ResizeObserver(() => {
      m.invalidateSize();
      const agoraVazio = el.current!.clientWidth === 0;
      if (vazio && !agoraVazio && alvo.current) m.fitBounds(alvo.current.b, { maxZoom: alvo.current.z, animate: false });
      vazio = agoraVazio;
    });
    ro.observe(el.current!);
    return () => { ro.disconnect(); m.remove(); map.current = null; };
  }, []);

  // marcadores + enquadramento quando a lista ou a origem mudam
  useEffect(() => {
    const m = map.current, g = layer.current; if (!m || !g) return;
    g.clearLayers(); marks.current.clear();
    for (const c of lista) {
      const mk = L.marker([c.lat, c.lng], { icon: pin(c, c.id === ativa), title: c.nome, keyboard: false })
        .on('click', () => pick.current(c.id));
      mk.addTo(g); marks.current.set(c.id, mk);
    }
    if (origem) {
      L.marker([origem.lat, origem.lng], { icon: L.divIcon({ className: '', html: '<span class="rd-me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, zIndexOffset: 1000 }).addTo(g);
      const perto = lista.slice(0, 5).map(c => [c.lat, c.lng] as [number, number]);
      alvo.current = { b: L.latLngBounds([[origem.lat, origem.lng], ...perto]).pad(0.25), z: 15 };
    } else if (lista.length) {
      alvo.current = { b: L.latLngBounds(lista.map(c => [c.lat, c.lng] as [number, number])).pad(0.1), z: 13 };
    } else alvo.current = null;
    if (alvo.current && el.current!.clientWidth > 0) m.fitBounds(alvo.current.b, { maxZoom: alvo.current.z });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, origem]);

  // destaque da selecionada
  useEffect(() => {
    for (const [id, mk] of marks.current) {
      const c = lista.find(x => x.id === id); if (!c) continue;
      mk.setIcon(pin(c, id === ativa)); mk.setZIndexOffset(id === ativa ? 900 : 0);
    }
    const mk = ativa ? marks.current.get(ativa) : null;
    if (mk && map.current) map.current.panTo(mk.getLatLng(), { animate: true });
  }, [ativa, lista]);

  return <div ref={el} className="rd-map" aria-label="Mapa da rede credenciada" />;
}
