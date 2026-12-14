import React from 'react';
import { Home, CheckSquare, ShieldAlert, TrendingUp, Cpu } from 'lucide-react';
import { sound } from '../core/sound.js';

export default function Navigation({ activeTab, setActiveTab, pendingQuestsCount }) {
  const tabs = [
    { id: 'dashboard', label: 'Accueil', icon: Home },
    { id: 'quests', label: 'Quêtes', icon: CheckSquare, badge: pendingQuestsCount },
    { id: 'curses', label: 'Pureté', icon: ShieldAlert },
    { id: 'business', label: 'Business & Corps', icon: TrendingUp },
    { id: 'system', label: 'Système', icon: Cpu },
  ];

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: 480,
      background: 'rgba(7, 10, 18, 0.95)',
      backdropFilter: 'blur(16px)',
      borderTop: '1px solid var(--border-cyan)',
      boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(0, 217, 255, 0.2)',
      display: 'flex',
      justifyContent: 'space-around',
      padding: '8px 4px',
      zIndex: 100
    }}>
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => {
              sound.playClick();
              setActiveTab(tab.id);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: isActive ? 'var(--border-cyan)' : 'var(--text-dim)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              fontSize: 10,
              fontFamily: 'var(--font-hud)',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
              position: 'relative',
              padding: '4px 8px',
              transition: 'all 0.2s ease',
              transform: isActive ? 'translateY(-2px)' : 'none'
            }}
          >
            <div style={{ position: 'relative' }}>
              <Icon size={20} color={isActive ? 'var(--border-cyan)' : 'var(--text-dim)'} />
              {tab.badge > 0 && (
                <span style={{
                  position: 'absolute',
                  top: -5,
                  right: -8,
                  background: 'var(--alert-red)',
                  color: '#fff',
                  borderRadius: 8,
                  fontSize: 9,
                  fontWeight: 900,
                  padding: '1px 5px',
                  boxShadow: '0 0 8px var(--alert-red)'
                }}>
                  {tab.badge}
                </span>
              )}
            </div>
            <span>{tab.label}</span>
            {isActive && (
              <div style={{
                position: 'absolute',
                bottom: -2,
                width: 16,
                height: 2,
                background: 'var(--border-cyan)',
                boxShadow: 'var(--glow-cyan)',
                borderRadius: 2
              }} />
            )}
          </button>
        );
      })}
    </nav>
  );
}
