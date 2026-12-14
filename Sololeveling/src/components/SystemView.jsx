import React, { useState } from 'react';
import { Trophy, Gift, Book, FileText, Settings, Download, Upload, RotateCcw, Check, Sparkles } from 'lucide-react';
import { sound } from '../core/sound.js';
import { exportBackupJSON, isValidMonarchData, mergeWithDefaults } from '../data/storage.js';
import confetti from 'canvas-confetti';

export default function SystemView({
  player,
  setPlayer,
  titles,
  rewards,
  books,
  onClaimReward,
  onUpdateBookProgress,
  onResetAll,
  allData,
  onImportBackup
}) {
  const [subTab, setSubTab] = useState('titles'); // 'titles', 'books', 'journal', 'settings'

  // Journal form state
  const [morningIntentions, setMorningIntentions] = useState(['', '', '']);
  const [morningGratitudes, setMorningGratitudes] = useState(['', '', '']);
  const [eveningAccomplishment, setEveningAccomplishment] = useState('');
  const [dayRating, setDayRating] = useState(8);

  const handleExport = () => {
    sound.playQuestComplete();
    exportBackupJSON(allData);
  };

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        // Validation avant import : refuse un JSON qui n'est pas une
        // sauvegarde Silent Monarch (évite de corrompre l'état de l'app).
        if (!isValidMonarchData(parsed)) {
          alert('Fichier invalide : ce JSON n\'est pas une sauvegarde Silent Monarch reconnue. Import annulé.');
          return;
        }
        onImportBackup(mergeWithDefaults(parsed));
        sound.playLevelUp();
      } catch (err) {
        alert('Erreur lors de la lecture du fichier de sauvegarde JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-float">
      
      {/* Sub Tabs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        background: 'rgba(0,0,0,0.5)',
        border: '1px solid var(--border-cyan-dim)',
        borderRadius: 8,
        padding: 3,
        gap: 2
      }}>
        {[
          { id: 'titles', label: '🏆 Titres', icon: Trophy },
          { id: 'books', label: '📚 Livres', icon: Book },
          { id: 'journal', label: '📓 Journal', icon: FileText },
          { id: 'settings', label: '⚙️ Config', icon: Settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { sound.playClick(); setSubTab(tab.id); }}
            style={{
              padding: '8px 2px',
              background: subTab === tab.id ? 'var(--border-cyan)' : 'none',
              border: 'none',
              borderRadius: 6,
              color: subTab === tab.id ? '#000' : 'var(--text-dim)',
              fontFamily: 'var(--font-hud)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================= TITRES & BOUTIQUE ================= */}
      {subTab === 'titles' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Titles Gallery */}
          <div className="system-window" style={{ padding: '14px' }}>
            <span className="system-window-title" style={{ marginBottom: 12, display: 'block' }}>
              GALERIE DES TITRES (10 TITRES DU SYSTÈME)
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {titles.map(t => (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: t.unlocked ? 'rgba(255, 215, 0, 0.1)' : 'rgba(0,0,0,0.3)',
                    border: t.unlocked ? '1px solid var(--gold)' : '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8,
                    boxShadow: t.unlocked ? '0 0 10px rgba(255, 215, 0, 0.3)' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{t.emoji}</span>
                    <div>
                      <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: t.unlocked ? 'var(--gold)' : '#fff'
                      }}>
                        {t.name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {t.condition}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontFamily: 'var(--font-hud)', color: t.unlocked ? 'var(--gold)' : 'var(--text-dim)' }}>
                    {t.unlocked ? '✨ DÉBLOQUÉ' : '🔒 VERROUILLÉ'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Boutique de Récompenses XP */}
          <div className="system-window" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="system-window-title">BOUTIQUE DE RÉCOMPENSES</span>
              <span style={{ fontSize: 11, color: 'var(--border-cyan)', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                XP DISPONIBLE : {player.xpTotal - player.xpSpent} XP
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rewards.map(r => {
                const canAfford = (player.xpTotal - player.xpSpent) >= r.cost;
                return (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-cyan-dim)',
                      borderRadius: 8
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{r.title}</div>
                      <div style={{ fontSize: 10, color: 'var(--gold)', fontFamily: 'var(--font-hud)', fontWeight: 700 }}>
                        {r.cost} XP REQUIS
                      </div>
                    </div>

                    <button
                      onClick={() => onClaimReward(r.id, r.cost)}
                      disabled={!canAfford}
                      className="btn-monarch"
                      style={{
                        padding: '6px 12px',
                        fontSize: 10,
                        opacity: canAfford ? 1 : 0.3
                      }}
                    >
                      RÉCLAMER
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= LIVRES ================= */}
      {subTab === 'books' && (
        <div className="system-window" style={{ padding: '14px' }}>
          <span className="system-window-title" style={{ marginBottom: 12, display: 'block' }}>
            BIBLIOTHÈQUE DU MONARQUE
          </span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {books.map(book => {
              const percent = Math.min(100, Math.round((book.pagesRead / book.totalPages) * 100));

              return (
                <div
                  key={book.id}
                  style={{
                    background: 'rgba(0,0,0,0.4)',
                    border: '1px solid var(--border-cyan-dim)',
                    borderRadius: 8,
                    padding: '12px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{book.title}</span>
                    <span style={{ fontSize: 11, color: 'var(--border-cyan)', fontFamily: 'var(--font-hud)' }}>
                      {book.pagesRead} / {book.totalPages} p. ({percent}%)
                    </span>
                  </div>

                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {book.author} • {book.category}
                  </div>

                  <div className="hud-bar-container" style={{ height: 6, marginBottom: 10 }}>
                    <div className="hud-bar-fill green" style={{ width: `${percent}%` }} />
                  </div>

                  {/* Quick Page Updater */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>Ajouter pages :</span>
                    {[10, 20, 30].map(p => (
                      <button
                        key={p}
                        onClick={() => onUpdateBookProgress(book.id, book.pagesRead + p)}
                        style={{
                          background: 'rgba(0, 217, 255, 0.15)',
                          border: '1px solid var(--border-cyan)',
                          color: '#fff',
                          borderRadius: 4,
                          padding: '3px 8px',
                          fontSize: 10,
                          cursor: 'pointer'
                        }}
                      >
                        +{p}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= JOURNAL ================= */}
      {subTab === 'journal' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Morning Journal */}
          <div className="system-window" style={{ padding: '14px' }}>
            <span className="system-window-title" style={{ marginBottom: 10, display: 'block' }}>
              🌅 JOURNAL DU MATIN (3 INTENTIONS & 3 GRATITUDES)
            </span>

            <div style={{ fontSize: 11, color: 'var(--border-cyan)', marginBottom: 6 }}>3 Intentions du jour :</div>
            {[0, 1, 2].map(i => (
              <input
                key={i}
                type="text"
                placeholder={`Intention #${i + 1}...`}
                value={morningIntentions[i]}
                onChange={(e) => {
                  const copy = [...morningIntentions];
                  copy[i] = e.target.value;
                  setMorningIntentions(copy);
                }}
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid var(--border-cyan-dim)',
                  borderRadius: 6,
                  padding: '6px 10px',
                  color: '#fff',
                  fontSize: 11,
                  marginBottom: 6
                }}
              />
            ))}

            <div style={{ fontSize: 11, color: 'var(--gold)', marginTop: 8, marginBottom: 6 }}>3 Gratitudes sincères :</div>
            {[0, 1, 2].map(i => (
              <input
                key={i}
                type="text"
                placeholder={`Gratitude #${i + 1}...`}
                value={morningGratitudes[i]}
                onChange={(e) => {
                  const copy = [...morningGratitudes];
                  copy[i] = e.target.value;
                  setMorningGratitudes(copy);
                }}
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid var(--border-cyan-dim)',
                  borderRadius: 6,
                  padding: '6px 10px',
                  color: '#fff',
                  fontSize: 11,
                  marginBottom: 6
                }}
              />
            ))}

            <button
              onClick={() => {
                sound.playQuestComplete();
                confetti({ particleCount: 30, spread: 50 });
                alert('Journal du matin sauvegardé avec succès ! +3 XP Discipline');
              }}
              className="btn-monarch"
              style={{ width: '100%', marginTop: 8, padding: '8px' }}
            >
              ENREGISTRER LE MATIN (+3 XP DSC)
            </button>
          </div>

          {/* Evening Journal */}
          <div className="system-window" style={{ padding: '14px' }}>
            <span className="system-window-title" style={{ marginBottom: 10, display: 'block' }}>
              🌙 JOURNAL DU SOIR (REVUE DE LA JOURNÉE)
            </span>

            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
              Qu'ai-je accompli aujourd'hui avec discipline ?
            </div>
            <textarea
              rows={3}
              placeholder="Ex: Entraînement validé, avancé sur les 2 premières fables, esprit clair..."
              value={eveningAccomplishment}
              onChange={(e) => setEveningAccomplishment(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid var(--border-cyan-dim)',
                borderRadius: 6,
                padding: '8px 10px',
                color: '#fff',
                fontSize: 11,
                marginBottom: 10,
                resize: 'none'
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--border-cyan)' }}>Note de la journée :</span>
              <span style={{ fontFamily: 'var(--font-title)', fontSize: 16, color: '#fff' }}>{dayRating} / 10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={dayRating}
              onChange={(e) => setDayRating(parseInt(e.target.value))}
              style={{ width: '100%', marginBottom: 12 }}
            />

            <button
              onClick={() => {
                sound.playQuestComplete();
                confetti({ particleCount: 30, spread: 50 });
                alert('Journal du soir validé ! Dors en paix, Guerrier. +3 XP Discipline');
              }}
              className="btn-monarch"
              style={{ width: '100%', padding: '8px' }}
            >
              VALIDER LA JOURNÉE (+3 XP DSC)
            </button>
          </div>
        </div>
      )}

      {/* ================= CONFIGURATION & SAUVEGARDE ================= */}
      {subTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Player Name */}
          <div className="system-window" style={{ padding: '14px' }}>
            <span className="system-window-title" style={{ marginBottom: 10, display: 'block' }}>
              NOM DE CODE DU JOUEUR
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={player.codename}
                onChange={(e) => setPlayer(prev => ({ ...prev, codename: e.target.value }))}
                style={{
                  flex: 1,
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid var(--border-cyan-dim)',
                  borderRadius: 6,
                  padding: '8px 10px',
                  color: '#fff',
                  fontSize: 13,
                  fontFamily: 'var(--font-title)'
                }}
              />
            </div>
          </div>

          {/* Backup / Export / Import */}
          <div className="system-window" style={{ padding: '14px' }}>
            <span className="system-window-title" style={{ marginBottom: 10, display: 'block' }}>
              SAUVEGARDE & RESTAURATION (100% LOCAL)
            </span>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
              Toutes vos données restent sur votre appareil. Vous pouvez exporter un fichier de sauvegarde JSON à tout moment.
            </p>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handleExport}
                className="btn-monarch"
                style={{ flex: 1, padding: '10px' }}
              >
                <Download size={14} /> EXPORTER JSON
              </button>

              <label
                className="btn-monarch"
                style={{
                  flex: 1,
                  padding: '10px',
                  background: 'rgba(255,255,255,0.1)',
                  cursor: 'pointer'
                }}
              >
                <Upload size={14} /> IMPORTER JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>

          {/* Reset All */}
          <div className="system-window" style={{ padding: '14px', borderColor: 'var(--alert-red)' }}>
            <span style={{ fontFamily: 'var(--font-title)', fontSize: 12, fontWeight: 700, color: 'var(--alert-red)', marginBottom: 8, display: 'block' }}>
              ZONE DE DANGER
            </span>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>
              Réinitialise toutes les stats, quêtes et historiques aux valeurs initiales d'usine.
            </p>
            <button
              onClick={() => {
                if (window.confirm('Es-tu certain de vouloir réinitialiser tout le Système à zéro ?')) {
                  onResetAll();
                }
              }}
              className="btn-monarch btn-danger"
              style={{ width: '100%', padding: '8px' }}
            >
              <RotateCcw size={14} /> RÉINITIALISATION COMPLÈTE
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
