const ROLE_DEFINITIONS = [
  {
    role: 'Super Admin',
    label: 'Super Admin',
    desc: 'Full access to all surfaces and mutations. Assign sparingly.',
  },
  {
    role: 'Catalog Manager',
    label: 'Catalog Manager',
    desc: 'Owns tours, homepage, taxonomy, preview quality, and related publishing workflows.',
  },
  {
    role: 'Media Manager',
    label: 'Media Manager',
    desc: 'Owns the media library, asset health, replacements, and embedded media supply.',
  },
  {
    role: 'Booking Operations',
    label: 'Booking Operations',
    desc: 'Runs booking triage, customer follow-up, and operational queue actions.',
  },
  {
    role: 'Finance / Reporting',
    label: 'Finance / Reporting',
    desc: 'Owns reporting access and revenue visibility across the operating system.',
  },
  {
    role: 'Support / Content Assistant',
    label: 'Support / Content Assistant',
    desc: 'Handles review moderation, support-linked queues, and content cleanup tasks.',
  },
];

interface RolesTabProps {
  rolesBreakdown: { role: string; label: string; count: number }[];
}

export function RolesTab({ rolesBreakdown }: RolesTabProps) {
  return (
    <div id="ua-panel-roles" role="tabpanel" className="ua-tab-panel">
      {rolesBreakdown.length > 0 && (
        <section className="ur-section">
          <div className="ur-section-header">
            <h2 className="ur-section-title">Current role distribution</h2>
          </div>
          <div className="ur-roles-distribution">
            {rolesBreakdown.map((rb) => (
              <div key={rb.role} className="ur-role-dist-item">
                <span className="ur-role-dist-label">{rb.label}</span>
                <strong className="ur-role-dist-count">{rb.count}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Role definitions</h2>
          <p className="ur-section-desc">
            SeaLand uses fixed internal roles. Custom role builders are not supported in V1.
          </p>
        </div>
        <div className="ur-roles-grid">
          {ROLE_DEFINITIONS.map((r) => (
            <div key={r.role} className="ur-role-card">
              <span className="ur-role-card-title">{r.label}</span>
              <p className="ur-role-card-desc">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
