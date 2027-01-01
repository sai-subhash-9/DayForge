import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { extrasAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge, Skeleton } from '../../components/ui/Card';

export const AchievementsPage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    extrasAPI.achievements().then((r) => setData(r.data.data)).catch((e) => toast.error(e.message));
  }, [toast]);

  if (!data) return <Skeleton className="h-72 w-full" />;

  const { levelInfo, personalBests, achievements } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-df-text">Achievements & Milestones</h1>
        <p className="text-sm text-df-muted">Subtle, meaningful recognition of sustained progress — never punitive.</p>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-df-muted">Current Standing</p>
            <h2 className="text-xl font-semibold text-df-text">Level {levelInfo.level}</h2>
          </div>
          <span className="font-mono text-sm text-df-accent">{levelInfo.xp} Total XP</span>
        </div>
        <div className="h-2.5 rounded-full bg-df-surface overflow-hidden">
          <div className="h-full bg-df-accent transition-all" style={{ width: `${levelInfo.progressPercent}%` }} />
        </div>
        <p className="text-xs text-df-muted">
          {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP toward Level {levelInfo.level + 1}
        </p>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="p-4"><p className="text-xs text-df-muted">Most Tasks in One Day</p><p className="text-xl font-semibold text-df-text mt-1">{personalBests?.mostTasksInOneDay || 0}</p></Card>
        <Card padding="p-4"><p className="text-xs text-df-muted">Longest Habit Streak</p><p className="text-xl font-semibold text-df-text mt-1">{personalBests?.longestHabitStreak || 0}d</p></Card>
        <Card padding="p-4"><p className="text-xs text-df-muted">Best Weekly Focus</p><p className="text-xl font-semibold text-df-text mt-1">{Math.round((personalBests?.mostFocusMinutesInWeek || 0) / 60)}h</p></Card>
        <Card padding="p-4"><p className="text-xs text-df-muted">Best Monthly Consistency</p><p className="text-xl font-semibold text-df-text mt-1">{personalBests?.bestMonthlyConsistency || 0}%</p></Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {achievements.map((a) => (
          <Card key={a.code} padding="p-4" className={`space-y-2 ${a.unlocked ? 'border-df-accent/40' : 'opacity-70'}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Award className={`w-5 h-5 ${a.unlocked ? 'text-df-accent' : 'text-df-muted'}`} />
                <h3 className="text-sm font-semibold text-df-text">{a.title}</h3>
              </div>
              {a.unlocked ? <CheckCircle2 className="w-4 h-4 text-df-success" /> : <Lock className="w-4 h-4 text-df-muted" />}
            </div>
            <p className="text-xs text-df-muted">{a.description}</p>
            <div className="flex items-center justify-between pt-1">
              <Badge>{a.category}</Badge>
              <span className="text-xs font-mono text-df-accent">+{a.xpReward} XP</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
