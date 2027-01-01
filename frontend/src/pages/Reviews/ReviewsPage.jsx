import { useCallback, useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { extrasAPI, journalAPI, reviewAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { addDaysKey, getTodayKey } from '../../utils/formatters';

export const ReviewsPage = () => {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('daily');

  const [reviews, setReviews] = useState({ daily: [], weekly: [], monthly: [] });
  const [journals, setJournals] = useState([]);
  const [capsules, setCapsules] = useState([]);

  const [dailyForm, setDailyForm] = useState({
    dateKey: getTodayKey(),
    biggestAchievement: '',
    biggestMistake: '',
    lessonLearned: '',
    dailyIntention: '',
    notes: '',
  });
  const [weeklyForm, setWeeklyForm] = useState({
    wentWell: '',
    wentWrong: '',
    learned: '',
    stopDoing: '',
    continueDoing: '',
  });
  const [monthlyForm, setMonthlyForm] = useState({
    overallPerformance: '',
    majorAchievements: '',
    missedGoals: '',
    personalDevelopment: '',
    categoryAnalysis: '',
  });
  const [journalForm, setJournalForm] = useState({
    dateKey: getTodayKey(),
    mood: 4,
    energyLevel: 4,
    productivityRating: 4,
    biggestAchievement: '',
    biggestChallenge: '',
    lessonsLearned: '',
    distractions: '',
    tomorrowImprovements: '',
    freeFormNotes: '',
  });
  const [capsuleForm, setCapsuleForm] = useState({
    title: '',
    message: '',
    unlockDate: addDaysKey(getTodayKey(), 90),
  });

  const load = useCallback(async () => {
    try {
      const [rRes, jRes, cRes] = await Promise.all([
        reviewAPI.list(),
        journalAPI.list(),
        extrasAPI.timeCapsules(),
      ]);
      setReviews(rRes.data.data);
      setJournals(jRes.data.data.entries);
      setCapsules(cRes.data.data.capsules);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Reviews, Journal & Time Capsule</h1>
          <p className="text-sm text-df-muted">Reflect daily, recalibrate weekly, and keep private journals completely under your control.</p>
        </div>
        <div className="inline-flex flex-wrap rounded-lg bg-df-surface border border-df-border p-0.5">
          {[
            ['daily', 'Daily Review'],
            ['weekly', 'Weekly'],
            ['monthly', 'Monthly'],
            ['journal', 'Private Journal'],
            ['capsule', 'Time Capsule'],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === k ? 'bg-df-card text-df-text shadow-sm' : 'text-df-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-df-text">End-of-Day Review (+15 XP)</h2>
            <Input label="Date" type="date" value={dailyForm.dateKey} onChange={(e) => setDailyForm({ ...dailyForm, dateKey: e.target.value })} />
            <Textarea label="Biggest Achievement" rows={2} value={dailyForm.biggestAchievement} onChange={(e) => setDailyForm({ ...dailyForm, biggestAchievement: e.target.value })} />
            <Textarea label="Biggest Mistake or Blocker" rows={2} value={dailyForm.biggestMistake} onChange={(e) => setDailyForm({ ...dailyForm, biggestMistake: e.target.value })} />
            <Textarea label="Lesson Learned" rows={2} value={dailyForm.lessonLearned} onChange={(e) => setDailyForm({ ...dailyForm, lessonLearned: e.target.value })} />
            <Input label="Tomorrow's Intention" value={dailyForm.dailyIntention} onChange={(e) => setDailyForm({ ...dailyForm, dailyIntention: e.target.value })} />
            <Button
              onClick={async () => {
                await reviewAPI.saveDaily(dailyForm);
                toast.success('Daily review saved');
                await Promise.all([load(), refreshUser()]);
              }}
            >
              Save Daily Review
            </Button>
          </Card>
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-df-text">Recent Daily Reviews</h2>
            {reviews.daily.map((r) => (
              <div key={r._id} className="p-3 rounded-lg bg-df-surface border border-df-border text-xs space-y-1">
                <div className="flex justify-between font-medium text-df-text">
                  <span>{r.dateKey}</span>
                  <span>{r.snapshot?.tasksCompleted || 0} tasks · {r.snapshot?.habitsCompleted || 0} habits</span>
                </div>
                {r.biggestAchievement && <p className="text-df-muted">Win: {r.biggestAchievement}</p>}
                {r.lessonLearned && <p className="text-df-muted">Lesson: {r.lessonLearned}</p>}
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'weekly' && (
        <Card className="space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold text-df-text">Weekly Review (+50 XP)</h2>
          <Textarea label="What went well?" value={weeklyForm.wentWell} onChange={(e) => setWeeklyForm({ ...weeklyForm, wentWell: e.target.value })} />
          <Textarea label="What went wrong?" value={weeklyForm.wentWrong} onChange={(e) => setWeeklyForm({ ...weeklyForm, wentWrong: e.target.value })} />
          <Textarea label="What did I learn?" value={weeklyForm.learned} onChange={(e) => setWeeklyForm({ ...weeklyForm, learned: e.target.value })} />
          <Textarea label="What should I stop doing?" value={weeklyForm.stopDoing} onChange={(e) => setWeeklyForm({ ...weeklyForm, stopDoing: e.target.value })} />
          <Textarea label="What should I continue?" value={weeklyForm.continueDoing} onChange={(e) => setWeeklyForm({ ...weeklyForm, continueDoing: e.target.value })} />
          <Button
            onClick={async () => {
              await reviewAPI.saveWeekly(weeklyForm);
              toast.success('Weekly review saved');
              await Promise.all([load(), refreshUser()]);
            }}
          >
            Save Weekly Review
          </Button>
        </Card>
      )}

      {tab === 'monthly' && (
        <Card className="space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold text-df-text">Monthly Review (+100 XP)</h2>
          <Textarea label="Overall Performance" value={monthlyForm.overallPerformance} onChange={(e) => setMonthlyForm({ ...monthlyForm, overallPerformance: e.target.value })} />
          <Textarea label="Major Achievements" value={monthlyForm.majorAchievements} onChange={(e) => setMonthlyForm({ ...monthlyForm, majorAchievements: e.target.value })} />
          <Textarea label="Missed Goals" value={monthlyForm.missedGoals} onChange={(e) => setMonthlyForm({ ...monthlyForm, missedGoals: e.target.value })} />
          <Textarea label="Personal Development & Category Analysis" value={monthlyForm.personalDevelopment} onChange={(e) => setMonthlyForm({ ...monthlyForm, personalDevelopment: e.target.value })} />
          <Button
            onClick={async () => {
              await reviewAPI.saveMonthly(monthlyForm);
              toast.success('Monthly review saved');
              await Promise.all([load(), refreshUser()]);
            }}
          >
            Save Monthly Review
          </Button>
        </Card>
      )}

      {tab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-df-text">Private Daily Journal</h2>
              <Badge><Lock className="w-3 h-3" /> Private</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input label="Date" type="date" value={journalForm.dateKey} onChange={(e) => setJournalForm({ ...journalForm, dateKey: e.target.value })} />
              <Input label="Mood (1-5)" type="number" min={1} max={5} value={journalForm.mood} onChange={(e) => setJournalForm({ ...journalForm, mood: Number(e.target.value) })} />
              <Input label="Energy (1-5)" type="number" min={1} max={5} value={journalForm.energyLevel} onChange={(e) => setJournalForm({ ...journalForm, energyLevel: Number(e.target.value) })} />
              <Input label="Focus (1-5)" type="number" min={1} max={5} value={journalForm.productivityRating} onChange={(e) => setJournalForm({ ...journalForm, productivityRating: Number(e.target.value) })} />
            </div>
            <Textarea label="Biggest Achievement" rows={2} value={journalForm.biggestAchievement} onChange={(e) => setJournalForm({ ...journalForm, biggestAchievement: e.target.value })} />
            <Textarea label="Biggest Challenge & Distractions" rows={2} value={journalForm.biggestChallenge} onChange={(e) => setJournalForm({ ...journalForm, biggestChallenge: e.target.value })} />
            <Textarea label="Free-form Notes" rows={4} value={journalForm.freeFormNotes} onChange={(e) => setJournalForm({ ...journalForm, freeFormNotes: e.target.value })} />
            <Button
              onClick={async () => {
                await journalAPI.upsert(journalForm);
                toast.success('Journal entry saved privately');
                load();
              }}
            >
              Save Journal Entry
            </Button>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-df-text">Journal History</h2>
            {journals.map((j) => (
              <div key={j._id} className="p-3 rounded-lg bg-df-surface border border-df-border text-xs space-y-1">
                <div className="flex justify-between font-medium text-df-text">
                  <span>{j.dateKey}</span>
                  <span>Mood {j.mood}/5 · Energy {j.energyLevel}/5 · Focus {j.productivityRating}/5</span>
                </div>
                {j.freeFormNotes && <p className="text-df-muted whitespace-pre-wrap">{j.freeFormNotes}</p>}
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'capsule' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-df-text">Seal a Time Capsule</h2>
            <p className="text-xs text-df-muted">Write a message to your future self. Its content stays sealed until the unlock date.</p>
            <Input label="Title" value={capsuleForm.title} onChange={(e) => setCapsuleForm({ ...capsuleForm, title: e.target.value })} />
            <Input label="Unlock Date" type="date" value={capsuleForm.unlockDate} onChange={(e) => setCapsuleForm({ ...capsuleForm, unlockDate: e.target.value })} />
            <Textarea label="Message" rows={4} value={capsuleForm.message} onChange={(e) => setCapsuleForm({ ...capsuleForm, message: e.target.value })} />
            <Button
              onClick={async () => {
                await extrasAPI.createTimeCapsule(capsuleForm);
                toast.success('Time capsule sealed');
                setCapsuleForm({ ...capsuleForm, title: '', message: '' });
                load();
              }}
            >
              Seal Capsule
            </Button>
          </Card>
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-df-text">Your Time Capsules</h2>
            {capsules.map((c) => (
              <div key={c._id} className="p-3.5 rounded-lg bg-df-surface border border-df-border text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-df-text">{c.title}</span>
                  <Badge>
                    {c.isUnlocked ? <><Unlock className="w-3 h-3" /> Unlocked</> : <><Lock className="w-3 h-3" /> Unlocks {c.unlockDate}</>}
                  </Badge>
                </div>
                {c.isUnlocked ? (
                  <p className="text-df-muted whitespace-pre-wrap">{c.message}</p>
                ) : (
                  <p className="text-df-muted italic">Sealed until {c.unlockDate}</p>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
};
