import React, { useState, useEffect } from 'react';
import Header from './components/Header.jsx';
import Navigation from './components/Navigation.jsx';
import DashboardView from './components/DashboardView.jsx';
import QuestsView from './components/QuestsView.jsx';
import CurseView from './components/CurseView.jsx';
import BusinessWorkoutView from './components/BusinessWorkoutView.jsx';
import QuranView from './components/QuranView.jsx';
import SystemView from './components/SystemView.jsx';
import PanicModal from './components/PanicModal.jsx';
import LevelUpOverlay from './components/LevelUpOverlay.jsx';
import StatDetailModal from './components/StatDetailModal.jsx';

import {
  loadStoredData,
  saveStoredData,
  calculateLevelAndRank,
  createDefaultData
} from './data/storage.js';
import { sound } from './core/sound.js';
import './core/theme.css';

export default function App() {
  const [data, setData] = useState(() => loadStoredData());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isPanicOpen, setIsPanicOpen] = useState(false);
  const [levelUpInfo, setLevelUpInfo] = useState(null); // { level, rank }
  const [selectedStatCode, setSelectedStatCode] = useState(null);

  // Auto-save whenever data changes
  useEffect(() => {
    saveStoredData(data);
  }, [data]);

  // Check Level Up helper
  const addExperience = (amount, statCode) => {
    setData(prev => {
      const nextXpTotal = Math.max(0, prev.player.xpTotal + amount);
      const calc = calculateLevelAndRank(nextXpTotal);

      // Check if leveled up
      if (calc.level > prev.player.level) {
        sound.playLevelUp();
        setLevelUpInfo({ level: calc.level, rank: calc.rank });
      }

      // Update stat xp
      const nextStats = { ...prev.stats };
      if (statCode && nextStats[statCode]) {
        nextStats[statCode] = {
          ...nextStats[statCode],
          xp: Math.max(0, nextStats[statCode].xp + amount)
        };
      }

      return {
        ...prev,
        player: {
          ...prev.player,
          xpTotal: nextXpTotal,
          level: calc.level,
          rank: calc.rank
        },
        stats: nextStats
      };
    });
  };

  // Daily Quest toggle
  const handleToggleDailyQuest = (questId) => {
    setData(prev => {
      const target = prev.dailyQuests.find(q => q.id === questId);
      if (!target) return prev;

      const isNowCompleted = !target.completed;
      if (isNowCompleted) {
        sound.playQuestComplete();
      } else {
        sound.playClick();
      }

      const xpDelta = isNowCompleted ? target.xp : -target.xp;
      const nextXpTotal = Math.max(0, prev.player.xpTotal + xpDelta);
      const calc = calculateLevelAndRank(nextXpTotal);

      if (isNowCompleted && calc.level > prev.player.level) {
        sound.playLevelUp();
        setLevelUpInfo({ level: calc.level, rank: calc.rank });
      }

      const nextQuests = prev.dailyQuests.map(q => {
        if (q.id === questId) {
          return {
            ...q,
            completed: isNowCompleted,
            subtasks: q.subtasks ? q.subtasks.map(st => ({ ...st, completed: isNowCompleted })) : []
          };
        }
        return q;
      });

      const nextStats = { ...prev.stats };
      if (target.stat && nextStats[target.stat]) {
        nextStats[target.stat] = {
          ...nextStats[target.stat],
          xp: Math.max(0, nextStats[target.stat].xp + xpDelta)
        };
      }

      return {
        ...prev,
        dailyQuests: nextQuests,
        stats: nextStats,
        player: {
          ...prev.player,
          xpTotal: nextXpTotal,
          level: calc.level,
          rank: calc.rank
        }
      };
    });
  };

  // Subtask toggle
  const handleToggleDailySubtask = (questId, subtaskId) => {
    sound.playClick();
    setData(prev => {
      const nextQuests = prev.dailyQuests.map(q => {
        if (q.id === questId && q.subtasks) {
          const nextSubs = q.subtasks.map(st => st.id === subtaskId ? { ...st, completed: !st.completed } : st);
          const allDone = nextSubs.every(st => st.completed);
          return { ...q, subtasks: nextSubs, completed: allDone };
        }
        return q;
      });
      return { ...prev, dailyQuests: nextQuests };
    });
  };

  // Weekly Quest toggle
  const handleToggleWeeklyQuest = (questId) => {
    setData(prev => {
      const target = prev.weeklyQuests.find(q => q.id === questId);
      if (!target) return prev;

      const isNowCompleted = !target.completed;
      if (isNowCompleted) {
        sound.playQuestComplete();
      } else {
        sound.playClick();
      }

      const xpDelta = isNowCompleted ? target.xp : -target.xp;
      const nextXpTotal = Math.max(0, prev.player.xpTotal + xpDelta);
      const calc = calculateLevelAndRank(nextXpTotal);

      if (isNowCompleted && calc.level > prev.player.level) {
        sound.playLevelUp();
        setLevelUpInfo({ level: calc.level, rank: calc.rank });
      }

      const nextWeekly = prev.weeklyQuests.map(q => q.id === questId ? { ...q, completed: isNowCompleted } : q);
      const nextStats = { ...prev.stats };
      if (target.stat && nextStats[target.stat]) {
        nextStats[target.stat] = {
          ...nextStats[target.stat],
          xp: Math.max(0, nextStats[target.stat].xp + xpDelta)
        };
      }

      return {
        ...prev,
        weeklyQuests: nextWeekly,
        stats: nextStats,
        player: {
          ...prev.player,
          xpTotal: nextXpTotal,
          level: calc.level,
          rank: calc.rank
        }
      };
    });
  };

  // Boss Target increment
  const handleUpdateBossTarget = (targetId, delta) => {
    sound.playClick();
    setData(prev => {
      const nextTargets = prev.monthlyBoss.targets.map(t => {
        if (t.id === targetId) {
          const nextVal = Math.max(0, Math.min(t.max, t.current + delta));
          return { ...t, current: nextVal };
        }
        return t;
      });
      return {
        ...prev,
        monthlyBoss: { ...prev.monthlyBoss, targets: nextTargets }
      };
    });
  };

  // Emergency Panic resisted
  const handleResistedPanic = () => {
    addExperience(15, 'DSC');
    setData(prev => ({
      ...prev,
      player: {
        ...prev.player,
        streakNoFap: prev.player.streakNoFap + 1,
        recordNoFap: Math.max(prev.player.recordNoFap, prev.player.streakNoFap + 1)
      }
    }));
  };

  // Relapse declaration
  const handleDeclareRelapse = () => {
    const reason = window.prompt("Quel a été le déclencheur de la rechute ? (Note-le pour l'analyser) :");
    if (reason !== null) {
      sound.playPenalty();
      addExperience(-50, 'DSC');
      setData(prev => ({
        ...prev,
        player: {
          ...prev.player,
          streakNoFap: 0
        }
      }));
      alert("Le Système ne juge pas la chute. Il juge le refus de se relever. Jour 1 recommence MAINTENANT.");
    }
  };

  // Convert captured idea into daily quest
  const handleAddCapturedTask = (idea) => {
    setData(prev => ({
      ...prev,
      dailyQuests: [
        ...prev.dailyQuests,
        {
          id: `q_custom_${Date.now()}`,
          emoji: '⚡',
          title: idea,
          bloc: 'journee',
          timeSlot: 'Aujourd’hui',
          stat: 'DSC',
          xp: 5,
          completed: false,
          subtasks: []
        }
      ]
    }));
  };

  // Parole d'Or toggle
  const handleToggleParoleOr = () => {
    sound.playQuestComplete();
    addExperience(3, 'CHA');
    setData(prev => ({
      ...prev,
      player: {
        ...prev.player,
        streakParoleOr: prev.player.streakParoleOr + 1
      }
    }));
    alert('Protocole Parole d’Or validé aujourd’hui ! +3 XP Charisme');
  };

  // Business project step toggle
  const handleToggleProjectStep = (projId, stepId) => {
    sound.playClick();
    setData(prev => {
      const nextProjs = prev.businessProjects.map(p => {
        if (p.id === projId) {
          const nextSteps = p.steps.map(s => s.id === stepId ? { ...s, completed: !s.completed } : s);
          return { ...p, steps: nextSteps };
        }
        return p;
      });
      return { ...prev, businessProjects: nextProjs };
    });
  };

  // Workout set toggle
  const handleToggleWorkoutSet = (day, exoIdx, setIdx) => {
    sound.playClick();
    setData(prev => {
      const dayData = { ...prev.workouts[day] };
      const exo = { ...dayData.exercises[exoIdx] };
      const nextDone = [...exo.done];
      nextDone[setIdx] = !nextDone[setIdx];
      exo.done = nextDone;
      dayData.exercises[exoIdx] = exo;

      // If all sets done
      if (nextDone[setIdx] && nextDone.every(d => d)) {
        sound.playQuestComplete();
        addExperience(5, 'STR');
      }

      return {
        ...prev,
        workouts: {
          ...prev.workouts,
          [day]: dayData
        }
      };
    });
  };

  // Handstand level toggle
  const handleToggleHandstandLevel = (level) => {
    sound.playQuestComplete();
    setData(prev => {
      const nextHs = prev.handstandLevels.map(h => h.level === level ? { ...h, completed: !h.completed } : h);
      return { ...prev, handstandLevels: nextHs };
    });
  };

  // Update Weight
  const handleUpdateWeight = (newW) => {
    setData(prev => ({
      ...prev,
      player: { ...prev.player, weight: newW }
    }));
  };

  // Prayer toggle
  const handleTogglePrayer = (prayerId) => {
    setData(prev => {
      const isDone = !prev.prayers[prayerId];
      if (isDone) addExperience(1, 'SPI');
      return {
        ...prev,
        prayers: {
          ...prev.prayers,
          [prayerId]: isDone
        }
      };
    });
  };

  // Tasbih count
  const handleIncrementTasbih = () => {
    setData(prev => {
      const nextCount = prev.tasbihCount + 1;
      if (nextCount % 33 === 0) {
        sound.playQuestComplete();
        addExperience(1, 'SPI');
      }
      return { ...prev, tasbihCount: nextCount };
    });
  };

  const handleResetTasbih = () => {
    setData(prev => ({ ...prev, tasbihCount: 0 }));
  };

  // Add Quran Verse
  const handleAddVerse = (v) => {
    addExperience(5, 'SPI');
    setData(prev => ({
      ...prev,
      quranVerses: [v, ...prev.quranVerses]
    }));
  };

  // Claim reward
  const handleClaimReward = (rewardId, cost) => {
    sound.playLevelUp();
    setData(prev => ({
      ...prev,
      player: { ...prev.player, xpSpent: prev.player.xpSpent + cost },
      rewards: prev.rewards.map(r => r.id === rewardId ? { ...r, claimed: true } : r)
    }));
    alert('Récompense réclamée avec succès ! Savoure ce moment mérité.');
  };

  // Update book pages
  const handleUpdateBookProgress = (bookId, newPages) => {
    sound.playClick();
    setData(prev => ({
      ...prev,
      books: prev.books.map(b => b.id === bookId ? { ...b, pagesRead: Math.min(b.totalPages, newPages) } : b)
    }));
  };

  // Reset All
  const handleResetAll = () => {
    sound.playPenalty();
    const defaults = createDefaultData();
    setData(defaults);
    alert('Système réinitialisé aux valeurs initiales d’usine.');
  };

  // Import Backup
  const handleImportBackup = (imported) => {
    setData(imported);
    alert('Sauvegarde importée avec succès !');
  };

  const pendingQuestsCount = data.dailyQuests.filter(q => !q.completed).length;

  return (
    <div className="app-container">
      {/* Sticky Header with Level, Rank, XP and Sound */}
      <Header
        player={data.player}
        setPlayer={(updater) => setData(prev => ({ ...prev, player: typeof updater === 'function' ? updater(prev.player) : updater }))}
        onOpenPanic={() => setIsPanicOpen(true)}
      />

      {/* Main Screen Content */}
      <main style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <DashboardView
            player={data.player}
            stats={data.stats}
            dailyQuests={data.dailyQuests}
            monthlyBoss={data.monthlyBoss}
            lastPenaltyNotice={data.lastPenaltyNotice}
            setActiveTab={setActiveTab}
            onSelectStat={(code) => setSelectedStatCode(code)}
            onOpenPanic={() => setIsPanicOpen(true)}
          />
        )}

        {activeTab === 'quests' && (
          <QuestsView
            dailyQuests={data.dailyQuests}
            weeklyQuests={data.weeklyQuests}
            monthlyBoss={data.monthlyBoss}
            onToggleDailyQuest={handleToggleDailyQuest}
            onToggleDailySubtask={handleToggleDailySubtask}
            onToggleWeeklyQuest={handleToggleWeeklyQuest}
            onUpdateBossTarget={handleUpdateBossTarget}
          />
        )}

        {activeTab === 'curses' && (
          <CurseView
            player={data.player}
            onOpenPanic={() => setIsPanicOpen(true)}
            onDeclareRelapse={handleDeclareRelapse}
            onAddCapturedTask={handleAddCapturedTask}
            onToggleParoleOr={handleToggleParoleOr}
          />
        )}

        {activeTab === 'business' && (
          <BusinessWorkoutView
            player={data.player}
            businessProjects={data.businessProjects}
            workouts={data.workouts}
            handstandLevels={data.handstandLevels}
            budget={data.budget}
            onToggleProjectStep={handleToggleProjectStep}
            onToggleWorkoutSet={handleToggleWorkoutSet}
            onToggleHandstandLevel={handleToggleHandstandLevel}
            onUpdateWeight={handleUpdateWeight}
          />
        )}

        {activeTab === 'system' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Quick Quran & Prayers widget inside System Tab */}
            <QuranView
              prayers={data.prayers}
              onTogglePrayer={handleTogglePrayer}
              tasbihCount={data.tasbihCount}
              onIncrementTasbih={handleIncrementTasbih}
              onResetTasbih={handleResetTasbih}
              quranVerses={data.quranVerses}
              onAddVerse={handleAddVerse}
            />

            <SystemView
              player={data.player}
              setPlayer={(updater) => setData(prev => ({ ...prev, player: typeof updater === 'function' ? updater(prev.player) : updater }))}
              titles={data.titles}
              rewards={data.rewards}
              books={data.books}
              onClaimReward={handleClaimReward}
              onUpdateBookProgress={handleUpdateBookProgress}
              onResetAll={handleResetAll}
              allData={data}
              onImportBackup={handleImportBackup}
            />
          </div>
        )}
      </main>

      {/* Solo Leveling Bottom Navigation */}
      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingQuestsCount={pendingQuestsCount}
      />

      {/* Emergency Panic Modal */}
      <PanicModal
        isOpen={isPanicOpen}
        onClose={() => setIsPanicOpen(false)}
        onResisted={handleResistedPanic}
        currentStreak={data.player.streakNoFap}
      />

      {/* Level Up Celebration Holographic Overlay */}
      {levelUpInfo && (
        <LevelUpOverlay
          level={levelUpInfo.level}
          rank={levelUpInfo.rank}
          onClose={() => setLevelUpInfo(null)}
        />
      )}

      {/* Stat Detail Modal */}
      {selectedStatCode && (
        <StatDetailModal
          stat={data.stats[selectedStatCode]}
          onClose={() => setSelectedStatCode(null)}
        />
      )}
    </div>
  );
}
