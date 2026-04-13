import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { PricingRuleSimulationPanel } from '@/components/workspace/pricing-rule-simulation-panel';
import {
  batchPricingRuleAction,
  createPricingRuleAction,
  deletePricingRuleAction,
  updatePricingRuleAction,
} from '@/app/(protected)/pricing-inventory/pricing-rules/actions';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getPricingRulesWorkspaceData } from '@/lib/super-admin-control-data';
import { listSuperAdminTours } from '@/lib/super-admin-data';

function formatWindow(rule: { startDate?: string | null; endDate?: string | null }) {
  if (!rule.startDate && !rule.endDate) {
    return 'Always active';
  }

  return `${rule.startDate ? rule.startDate.slice(0, 10) : 'Open'} -> ${rule.endDate ? rule.endDate.slice(0, 10) : 'Open'}`;
}

export default async function PricingRulesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; active?: string }>;
}) {
  const params = await searchParams;
  const [workspace, tours] = await Promise.all([
    getPricingRulesWorkspaceData({
      query: params.query,
      activeOnly: params.active === '1',
    }).catch((error) => {
      if (error instanceof AdminGatewayError) {
        return error;
      }

      throw error;
    }),
    listSuperAdminTours().catch(() => []),
  ]);

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Pricing & Inventory - Pricing rules</span>
            <h1>Pricing rules</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect rule
            posture and pricing constraints.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Pricing & Inventory - Pricing rules</span>
          <h1>Pricing rules</h1>
        </div>
        <p className="workspace-copy">
          Pricing policy now supports rule creation, inline updates, and batch workflows directly in
          super-admin.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/pricing-inventory/pricing-rules" className="catalog-search-form">
          <input
            type="text"
            name="query"
            defaultValue={params.query ?? ''}
            placeholder="Search rule names or tour titles"
          />
          {params.active === '1' ? <input type="hidden" name="active" value="1" /> : null}
          <button type="submit">Search</button>
        </form>

        <div className="tour-studio-header-links">
          <Link
            href={`/pricing-inventory/pricing-rules?${params.query ? `query=${encodeURIComponent(params.query)}&` : ''}active=1`}
            className="control-secondary-link"
          >
            Active only
          </Link>
          <Link href="/catalog/options" className="control-primary-link">
            Open options
          </Link>
        </div>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total rules</span>
          <strong>{workspace.counts.total}</strong>
          <small>Global and tour-scoped pricing modifiers.</small>
        </article>
        <article className="metric-tile">
          <span>Active rules</span>
          <strong>{workspace.counts.active}</strong>
          <small>Rules currently influencing dynamic pricing calculations.</small>
        </article>
        <article className="metric-tile">
          <span>Global rules</span>
          <strong>{workspace.counts.global}</strong>
          <small>Rules applied when no tour-specific override exists.</small>
        </article>
        <article className="metric-tile">
          <span>Expiring soon</span>
          <strong>{workspace.counts.expiringSoon}</strong>
          <small>Rules ending within seven days.</small>
        </article>
      </section>

      <PricingRuleSimulationPanel
        rules={workspace.rules}
        tours={tours.map((tour) => ({ id: tour.id, title: tour.title }))}
      />

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Authoring</span>
            <h2>Create pricing rule</h2>
          </div>
        </div>

        <form action={createPricingRuleAction} className="studio-form-grid">
          <label className="field">
            <span>Name</span>
            <input type="text" name="name" placeholder="Weekend demand lift" required />
          </label>
          <label className="field">
            <span>Type</span>
            <select name="type" defaultValue="SURGE">
              <option value="SURGE">SURGE</option>
              <option value="EARLY_BIRD">EARLY_BIRD</option>
              <option value="LAST_MINUTE">LAST_MINUTE</option>
              <option value="SEASONAL">SEASONAL</option>
              <option value="GROUP">GROUP</option>
            </select>
          </label>
          <label className="field">
            <span>Multiplier</span>
            <input type="number" name="multiplier" step="0.01" min="0.01" defaultValue="1.00" />
          </label>
          <label className="field">
            <span>Priority</span>
            <input type="number" name="priority" step="1" defaultValue="0" />
          </label>
          <label className="field">
            <span>Scope tour</span>
            <select name="tourId" defaultValue="">
              <option value="">Global</option>
              {tours.slice(0, 80).map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.title}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-checkbox">
            <input type="checkbox" name="isActive" defaultChecked />
            <span>Rule starts active</span>
          </label>
          <div className="field-span-full inspector-actions">
            <button type="submit" className="control-primary-link">
              Create pricing rule
            </button>
          </div>
        </form>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Batch operations</span>
            <h2>Apply one action across selected rules</h2>
          </div>
        </div>

        <form action={batchPricingRuleAction} className="studio-form-grid">
          <label className="field">
            <span>Action</span>
            <select name="action" defaultValue="activate">
              <option value="activate">Activate</option>
              <option value="deactivate">Deactivate</option>
              <option value="set-priority">Set priority</option>
              <option value="delete">Delete</option>
            </select>
          </label>
          <label className="field">
            <span>Priority (for set-priority)</span>
            <input type="number" name="priority" step="1" />
          </label>
          <div className="field-span-full stack-list">
            {workspace.rules.map((rule) => (
              <label key={`batch-${rule.id}`} className="studio-checkbox">
                <input type="checkbox" name="ruleId" value={rule.id} />
                <span>
                  {rule.name} ({rule.type})
                </span>
              </label>
            ))}
          </div>
          <div className="field-span-full inspector-actions">
            <button type="submit" className="control-secondary-link">
              Run batch action
            </button>
          </div>
        </form>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Rule inventory</span>
            <h2>Pricing policy matrix</h2>
          </div>
        </div>

        <div className="stack-list">
          {workspace.rules.map((rule) => (
            <div key={rule.id} className="stack-row">
              <form action={updatePricingRuleAction} className="studio-form-grid field-span-full">
                <input type="hidden" name="ruleId" value={rule.id} />
                <label className="field">
                  <span>Name</span>
                  <input type="text" name="name" defaultValue={rule.name} />
                </label>
                <label className="field">
                  <span>Multiplier</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    name="multiplier"
                    defaultValue={rule.multiplier}
                  />
                </label>
                <label className="field">
                  <span>Priority</span>
                  <input type="number" step="1" name="priority" defaultValue={rule.priority} />
                </label>
                <label className="field">
                  <span>Start</span>
                  <input
                    type="datetime-local"
                    name="startDate"
                    defaultValue={rule.startDate ? rule.startDate.slice(0, 16) : ''}
                  />
                </label>
                <label className="field">
                  <span>End</span>
                  <input
                    type="datetime-local"
                    name="endDate"
                    defaultValue={rule.endDate ? rule.endDate.slice(0, 16) : ''}
                  />
                </label>
                <label className="studio-checkbox">
                  <input type="checkbox" name="isActive" defaultChecked={rule.isActive} />
                  <span>Active</span>
                </label>
                <div className="field-span-full stack-row-copy">
                  <strong>{rule.name}</strong>
                  <span>
                    {rule.type} - {rule.scope === 'global' ? 'Global' : rule.tour?.title || 'Tour'}
                  </span>
                </div>
                <div className="field-span-full stack-row-meta">
                  <StatusBadge tone={rule.isActive ? 'ready' : 'watch'}>
                    {rule.multiplierLabel}
                  </StatusBadge>
                  <small>
                    Priority {rule.priority} - {formatWindow(rule)}
                  </small>
                  <button type="submit" className="control-secondary-link">
                    Save rule
                  </button>
                </div>
              </form>
              <div className="stack-row-meta">
                <form action={deletePricingRuleAction}>
                  <input type="hidden" name="ruleId" value={rule.id} />
                  <button type="submit" className="control-secondary-link">
                    Delete
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
