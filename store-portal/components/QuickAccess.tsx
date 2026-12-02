"use client";
import { useNavMem } from "@/lib/ui";
import { NAV } from "@/lib/nav";
import { Icon } from "./Icon";

const META: Record<string, { t: string; icon: string }> = Object.fromEntries(
  NAV.filter((n): n is Extract<(typeof NAV)[number], { k: string }> => "k" in n).map((n) => [n.k, { t: n.t, icon: n.icon }])
);

function Row({ title, icon, keys, onGo, onUnfav }: { title: string; icon: string; keys: string[]; onGo: (k: string) => void; onUnfav?: (k: string) => void }) {
  if (!keys.length) return null;
  return (
    <div className="qa-row">
      <span className="qa-cap"><Icon name={icon} size={13} />{title}</span>
      <div className="qa-chips">
        {keys.map((k) => {
          const m = META[k];
          if (!m) return null;
          return (
            <span key={k} className="qa-chip">
              <button className="qa-chip-go" onClick={() => onGo(k)}>
                <Icon name={m.icon} size={14} />{m.t}
              </button>
              {onUnfav && (
                <button className="qa-chip-x" title="お気に入り解除" onClick={() => onUnfav(k)}><Icon name="X" size={11} /></button>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function QuickAccess() {
  const favorites = useNavMem((s) => s.favorites);
  const recents = useNavMem((s) => s.recents);
  const toggleFav = useNavMem((s) => s.toggleFav);
  const go = (k: string) => { try { location.hash = k; } catch { /* no-op */ } };

  // お気に入りに入っているものは「最近見た」から除外して重複を避ける
  const recentsFiltered = recents.filter((k) => !favorites.includes(k));
  if (!favorites.length && !recentsFiltered.length) return null;

  return (
    <div className="card qa">
      <Row title="よく見る" icon="Star" keys={favorites} onGo={go} onUnfav={toggleFav} />
      <Row title="最近見た" icon="Clock3" keys={recentsFiltered} onGo={go} />
    </div>
  );
}
