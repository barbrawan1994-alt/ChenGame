import React, { useEffect, useRef, useState } from 'react';
import { Apple, Archive, Backpack, BookOpen, Castle, Compass, Dna, Flag, Home, Keyboard, Landmark, Leaf, Library, Map, Medal, Notebook, PanelsTopLeft, Save, Search, Settings, Shield, ShoppingBag, Sparkles, Swords, Target, Trophy, Users, X, Zap } from 'lucide-react';

const icons = {
  save: Save, worldmap: Map, dungeons: Castle, team: Users, bag: Backpack, pvp: Swords, more: PanelsTopLeft,
  adventure: Compass, ecology: Leaf, league: Trophy, activity: Flag, kingdom: Castle,
  'battle-prep': Swords, tactics: Shield, fusion: Dna, skill_dex: Zap, naruto: Target, jutsu_codex: Notebook, fruit_dex: Apple,
  collection: Library, pokedex: BookOpen, ultra: Sparkles, kaiju: Target, general_dex: Landmark, achievements: Medal, card: Notebook,
  world: Home, shop: ShoppingBag, gang: Flag, housing: Home, pc: Archive, help: Settings, guide: BookOpen, keyhelp: Keyboard, settings: Settings,
};
const bindings = { more: '/', worldmap: 'M', team: 'T', bag: 'B' };
function CommandIcon({ id, size = 18 }) {
  const Icon = icons[id] || Compass;
  return <Icon size={size} aria-hidden="true" />;
}

/** A compact map toolbar with the long tail of game systems organized by purpose. */
export default function MapCommandDock({ quickItems, sections, open, setOpen }) {
  const [query, setQuery] = useState('');
  const search = useRef(null);
  const moreButtonRef = useRef(null);
  const term = query.trim().toLowerCase();
  const results = term ? [{ id: 'results', title: '匹配结果', items: [...quickItems, ...sections.flatMap(s => s.items)].filter(item =>
    item.id !== 'more' && `${item.label} ${item.description} ${item.id}`.toLowerCase().includes(term)) }] : sections;

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = event => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      setOpen(false);
      moreButtonRef.current?.focus();
    };
    const handlePointerDown = event => {
      const target = event.target;
      if (target instanceof Element && target.closest('.map-command-shell')) return;
      setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    setQuery('');
    search.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open, setOpen]);

  const runItem = item => {
    if (item.id === 'more') {
      setOpen(value => !value);
      return;
    }
    setOpen(false);
    item.onClick();
  };

  return (
    <div className="map-command-shell">
      {open && (
        <section
          id="map-command-menu"
          className="map-command-menu"
          role="dialog"
          aria-label="游戏系统导航"
          aria-modal="false"
        >
          <header className="map-command-menu-header">
            <h2>冒险手册</h2>
            <label className="map-command-search"><Search size={16}/>
              <input type="search" ref={search} placeholder="搜索系统或玩法" aria-label="搜索系统或玩法" value={query}
                onChange={event => setQuery(event.target.value)} onKeyDown={event => {
                  if (event.nativeEvent.isComposing || event.key !== 'Enter' || !term || event.repeat) return;
                  const first = results[0].items[0];
                  if (first && !first.disabled) { event.preventDefault(); runItem(first); }
                }}/>
            </label>
            <button
              className="map-command-close"
              type="button"
              onClick={() => {
                setOpen(false);
                moreButtonRef.current?.focus();
              }}
              aria-label="关闭系统导航"
            >
              <X size={18}/>
            </button>
          </header>
          <div className="map-command-groups">
            {results.map(section => (
              <section key={section.id} className="map-command-group" aria-labelledby={`map-command-${section.id}`}>
                <div className="map-command-group-heading">
                  <span aria-hidden="true"><CommandIcon id={section.id}/></span>
                  <div>
                    <h3 id={`map-command-${section.id}`}>{section.title}</h3>
                  </div>
                </div>
                <div className="map-command-items">
                  {!section.items.length && <p role="status">没有匹配的玩法</p>}
                  {section.items.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className="map-command-item"
                      disabled={item.disabled}
                      onClick={() => runItem(item)}
                      title={item.description || item.label}
                      aria-label={`${item.label}${item.description ? `：${item.description}` : ''}`}
                    >
                      <span className="map-command-item-icon"><CommandIcon id={item.id}/></span>
                      <span className="map-command-item-copy">
                        <strong>{item.label}</strong>
                        {item.description && <small>{item.description}</small>}
                      </span>
                      {item.badge > 0 && <span className="map-command-badge">{item.badge}</span>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      )}

      <nav className="map-command-dock" aria-label="常用操作">
        {quickItems.map(item => (
          <button
            key={item.id}
            ref={item.id === 'more' ? moreButtonRef : undefined}
            className={`map-command-primary${item.id === 'more' ? ' is-more' : ''}`}
            type="button"
            onClick={() => runItem(item)}
            disabled={item.disabled}
            aria-label={item.accessibleLabel || item.label}
            aria-expanded={item.id === 'more' ? open : undefined}
            aria-controls={item.id === 'more' ? 'map-command-menu' : undefined}
            title={`${item.description || item.label}${bindings[item.id] ? ` (${bindings[item.id]})` : ''}`}
            aria-keyshortcuts={bindings[item.id]}
          >
            <span className="map-command-primary-icon"><CommandIcon id={item.id} size={20}/></span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
