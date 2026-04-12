import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { getCatalogEditorReferenceData } from '@/lib/super-admin-control-data';
import { createEmptyTourStudio } from '@/lib/super-admin-studio-data';

export default async function NewTourStudioPage() {
  const studio = createEmptyTourStudio();
  const referenceData = await getCatalogEditorReferenceData().catch(() => ({
    categories: [],
    locations: [],
  }));

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Catalog · New tour</span>
          <h1>Create tour draft</h1>
        </div>
        <p className="workspace-copy">
          Start with the strategic foundations first: identity, pricing posture, hero media, and the
          first release-safe content package. The deeper studio workflow unlocks after the first
          save creates the catalog entity.
        </p>
      </section>

      <section className="studio-shell">
        <aside className="studio-step-rail workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Workflow</span>
              <h2>Step rail</h2>
            </div>
          </div>

          <div className="studio-step-list">
            {studio.steps.map((step, index) => (
              <div key={step.id} className="studio-step">
                <div className="studio-step-index">{index + 1}</div>
                <div className="studio-step-copy">
                  <strong>{step.label}</strong>
                  <span>{step.summary}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="studio-canvas">
          <section className="workspace-panel studio-section">
            <TourStudioEditorForm
              studio={studio}
              categories={referenceData.categories}
              locations={referenceData.locations}
            />
          </section>
        </div>

        <aside className="studio-sidebar workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Guidance</span>
              <h2>First-save checklist</h2>
            </div>
          </div>

          <ul className="support-list">
            {studio.blockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </aside>
      </section>
    </div>
  );
}
