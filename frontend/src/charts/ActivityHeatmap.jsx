export const ActivityHeatmap = ({ data = [] }) => {
  const getColor = (count) => {
    if (!count) return 'bg-df-surface border-df-border/60';
    if (count === 1) return 'bg-df-accent/25 border-df-accent/30';
    if (count <= 3) return 'bg-df-accent/50 border-df-accent/50';
    if (count <= 5) return 'bg-df-accent/75 border-df-accent/70';
    return 'bg-df-accent border-df-accent';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {data.map((cell) => (
          <div
            key={cell.dateKey}
            title={`${cell.dateKey}: ${cell.tasks} tasks, ${cell.habits} habits, ${cell.focusMinutes}m focus`}
            className={`w-3 h-3 rounded-[3px] border transition-colors ${getColor(cell.count)}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px] text-df-muted">
        <span>Last {data.length} days</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 4, 6].map((n) => (
            <span key={n} className={`w-2.5 h-2.5 rounded-[2px] border ${getColor(n)}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
