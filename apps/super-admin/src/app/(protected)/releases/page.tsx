import { StatusBadge } from '@/components/shell/status-badge';
import { releaseQueue } from '@/lib/super-admin-data';

export default function ReleasesPage() {
  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Releases</span>
          <h1>Release management lane</h1>
        </div>
        <p className="workspace-copy">
          Keep publish windows deliberate. This route is where validation, scheduling, and final
          go-live confidence should converge.
        </p>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Queue</span>
            <h2>Packages waiting for movement</h2>
          </div>
        </div>

        <div className="stack-list">
          {releaseQueue.map((item) => (
            <div key={item.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>{item.title}</strong>
                <span>
                  {item.entity} · {item.owner} · {item.window}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                <small>{item.note}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
