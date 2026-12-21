import { Award, Flame, Layers, Trophy } from 'lucide-react';

function StatTile({ icon: Icon, value, label, tone }) {
  return (
    <div className={`tw-stat tw-stat-${tone}`}>
      <div className="tw-stat-icon">
        <Icon size={24} />
      </div>
      <div>
        <strong>{value ?? '—'}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

// The 4 tiles: Certifications · Projects Led · Hackathon Wins · GitHub Commits
export default function StatsRow({ stats }) {
  const s = stats ?? {};
  return (
    <section className="tw-stats-row">
      <StatTile icon={Award} value={s.certifications} label="Certifications" tone="green" />
      <StatTile icon={Layers} value={s.projects_led} label="Projects Led" tone="purple" />
      <StatTile icon={Trophy} value={s.hackathon_wins} label="Hackathon Wins" tone="blue" />
      <StatTile
        icon={Flame}
        value={s.github_commits != null ? `${s.github_commits}+` : null}
        label="GitHub Commits"
        tone="orange"
      />
    </section>
  );
}
