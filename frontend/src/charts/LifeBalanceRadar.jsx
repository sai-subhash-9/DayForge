import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export const LifeBalanceRadar = ({ categories = [] }) => {
  const data = categories.slice(0, 7).map((c) => ({
    subject: c.category.length > 16 ? `${c.category.slice(0, 15)}…` : c.category,
    fullName: c.category,
    score: c.status === 'insufficient_data' ? 10 : c.completionRate,
    status: c.label,
  }));

  if (!data.length) {
    return <p className="text-xs text-df-muted py-10 text-center">No category activity recorded yet.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--df-border)" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--df-muted)', fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--df-elevated)',
              border: '1px solid var(--df-border)',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            formatter={(value, _name, item) => [`${value}% (${item.payload.status})`, item.payload.fullName]}
          />
          <Radar
            name="Progress"
            dataKey="score"
            stroke="var(--df-accent)"
            fill="var(--df-accent)"
            fillOpacity={0.22}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
