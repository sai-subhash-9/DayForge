import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Send, CalendarClock, FileText, ShieldCheck, Check } from 'lucide-react';
import { aiAPI, taskAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { formatMinutes } from '../../utils/formatters';

const QUICK_PROMPTS = [
  'Analyse my productivity this week.',
  'Why am I consistently missing certain tasks?',
  'Which category am I neglecting?',
  'Analyse my habit consistency.',
  'What should I improve next week?',
  'Review my last 30 days.',
];

export const AICoachPage = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [status, setStatus] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [weeklyAI, setWeeklyAI] = useState(null);
  const [monthlyAI, setMonthlyAI] = useState(null);
  const [tomorrowProposal, setTomorrowProposal] = useState(null);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    aiAPI.status().then((r) => setStatus(r.data.data)).catch(() => {});
  }, []);

  const hasReadyKey = status?.credential?.hasKey && status?.settings?.enabled !== false;

  const sendMessage = async (text) => {
    const content = (text ?? input).trim();
    if (!content) return;
    const nextHistory = [...messages, { role: 'user', content }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await aiAPI.chat({ message: content, history: messages.slice(-8) });
      setMessages([...nextHistory, { role: 'assistant', content: res.data.data.reply }]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const runAction = async (type) => {
    setActionLoading(type);
    try {
      if (type === 'weekly') {
        const res = await aiAPI.weeklyReview();
        setWeeklyAI(res.data.data.review);
      } else if (type === 'monthly') {
        const res = await aiAPI.monthlyReview();
        setMonthlyAI(res.data.data.review);
      } else if (type === 'tomorrow') {
        const res = await aiAPI.tomorrowPlan({});
        setTomorrowProposal(res.data.data);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading('');
    }
  };

  const approveTomorrowPlan = async () => {
    if (!tomorrowProposal?.plan?.proposedTasks?.length) return;
    setActionLoading('approve');
    try {
      for (const t of tomorrowProposal.plan.proposedTasks) {
        await taskAPI.create({
          title: t.title,
          category: t.category,
          priority: t.priority,
          estimatedDuration: t.estimatedDuration,
          scheduledDate: tomorrowProposal.targetDateKey,
          scheduledTime: t.scheduledTime || '',
        });
      }
      toast.success(`Approved & created ${tomorrowProposal.plan.proposedTasks.length} tasks for ${tomorrowProposal.targetDateKey}`);
      setTomorrowProposal(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-df-text">Gemini AI Productivity Coach</h1>
          <p className="text-sm text-df-muted">
            Grounded in your actual tasks, habits, goals, and focus records — never fabricated metrics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {status?.settings?.model && <Badge>Model: {status.settings.model}</Badge>}
          <Button variant="secondary" size="sm" onClick={() => navigate('/settings')}>
            AI Settings
          </Button>
        </div>
      </div>

      {!hasReadyKey && (
        <Card className="border-amber-500/30 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-df-text">Add your Google AI Studio API key to activate AI Coaching & Notes</p>
            <p className="text-xs text-df-muted mt-0.5">
              Your key is encrypted with AES-256-GCM on the server and used only when you explicitly request AI insights or study notes.
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/settings')}>Add Gemini API Key</Button>
        </Card>
      )}

      {/* Privacy Notice */}
      <div className="flex items-center gap-2 text-xs text-df-muted">
        <ShieldCheck className="w-4 h-4 text-df-success shrink-0" />
        <span>
          Only relevant productivity summaries are sent to Google AI Studio when you click an AI action. Private journal sharing is{' '}
          <strong>{status?.settings?.shareJournalsWithAI ? 'enabled' : 'disabled'}</strong> in Settings.
        </span>
      </div>

      {/* Structured AI Generators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card padding="p-4" className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-df-text">
            <FileText className="w-4 h-4 text-df-accent" /> AI Weekly Review
          </div>
          <p className="text-xs text-df-muted">Analyze achievements, weak spots, repeated blockers, and next week&apos;s priorities.</p>
          <Button size="sm" variant="secondary" className="w-full" loading={actionLoading === 'weekly'} onClick={() => runAction('weekly')}>
            Generate Weekly Review
          </Button>
        </Card>

        <Card padding="p-4" className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-df-text">
            <Sparkles className="w-4 h-4 text-df-accent" /> AI Monthly Report
          </div>
          <p className="text-xs text-df-muted">Compare month-over-month progress, consistency patterns, and neglected categories.</p>
          <Button size="sm" variant="secondary" className="w-full" loading={actionLoading === 'monthly'} onClick={() => runAction('monthly')}>
            Generate Monthly Report
          </Button>
        </Card>

        <Card padding="p-4" className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-df-text">
            <CalendarClock className="w-4 h-4 text-df-accent" /> AI Tomorrow Planner
          </div>
          <p className="text-xs text-df-muted">Propose a realistic schedule for tomorrow. You review & approve before tasks are created.</p>
          <Button size="sm" variant="secondary" className="w-full" loading={actionLoading === 'tomorrow'} onClick={() => runAction('tomorrow')}>
            Suggest Tomorrow Plan
          </Button>
        </Card>
      </div>

      {/* Proposed Tomorrow Plan Approval Card */}
      {tomorrowProposal && (
        <Card className="border-df-accent/40 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-df-text">
                Proposed Plan for {tomorrowProposal.targetDateKey} ({formatMinutes(tomorrowProposal.plan.estimatedTotalMinutes)})
              </h3>
              <p className="text-xs text-df-muted mt-0.5">{tomorrowProposal.plan.dailyIntention}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setTomorrowProposal(null)}>Dismiss</Button>
              <Button size="sm" loading={actionLoading === 'approve'} onClick={approveTomorrowPlan}>
                <Check className="w-3.5 h-3.5" /> Approve & Create Tasks
              </Button>
            </div>
          </div>
          <p className="text-xs text-df-muted">{tomorrowProposal.plan.rationale}</p>
          <div className="space-y-2">
            {tomorrowProposal.plan.proposedTasks.map((t, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-df-surface border border-df-border flex justify-between text-xs">
                <div>
                  <p className="font-medium text-df-text">{t.title}</p>
                  <p className="text-df-muted">{t.category} · {t.priority} · {t.scheduledTime || 'Flexible'}</p>
                </div>
                <Badge>{formatMinutes(t.estimatedDuration)}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Weekly / Monthly Structured Output */}
      {weeklyAI && (
        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-df-text">AI Weekly Review</h3>
          <p className="text-sm text-df-muted">{weeklyAI.weeklySummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div><strong className="text-df-success">Biggest Achievements</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{weeklyAI.biggestAchievements.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><strong className="text-df-warning">Weakest Areas</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{weeklyAI.weakestAreas.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><strong className="text-df-text">Recommended Adjustments</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{weeklyAI.recommendedAdjustments.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><strong className="text-df-accent">Next Week Priorities</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{weeklyAI.suggestedNextWeekPriorities.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          </div>
        </Card>
      )}

      {monthlyAI && (
        <Card className="space-y-3">
          <h3 className="text-base font-semibold text-df-text">AI Monthly Report</h3>
          <p className="text-sm text-df-muted">{monthlyAI.personalProgress}</p>
          <p className="text-xs text-df-text"><strong>Month-over-Month:</strong> {monthlyAI.monthOverMonthComparison}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div><strong className="text-df-success">Strongest Categories</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{monthlyAI.strongestCategories.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
            <div><strong className="text-df-warning">Neglected Categories</strong><ul className="list-disc pl-4 mt-1 space-y-1 text-df-muted">{monthlyAI.neglectedCategories.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          </div>
        </Card>
      )}

      {/* Interactive Coach Chat */}
      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              disabled={loading}
              className="px-2.5 py-1 rounded-full bg-df-surface border border-df-border text-xs text-df-muted hover:text-df-text hover:border-df-accent/40 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="min-h-[240px] max-h-[420px] overflow-y-auto space-y-3 p-3 rounded-lg bg-df-surface/50 border border-df-border">
          {messages.length === 0 ? (
            <p className="text-xs text-df-muted text-center py-12">
              Ask a question about your tasks, habits, goals, or schedule.
            </p>
          ) : (
            messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-df-accent text-white'
                      : 'bg-df-card border border-df-border text-df-text'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))
          )}
          {loading && <p className="text-xs text-df-muted">Gemini is analyzing your productivity records...</p>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your productivity coach..."
            className="flex-1 h-10 px-3.5 rounded-lg bg-df-surface border border-df-border text-sm text-df-text focus:outline-none focus:border-df-accent"
          />
          <Button type="submit" loading={loading}><Send className="w-4 h-4" /> Send</Button>
        </form>
      </Card>
    </div>
  );
};
