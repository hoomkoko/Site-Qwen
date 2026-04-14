import Link from 'next/link';

import {
  batchPricingRuleAction,
  createPricingRuleAction,
  deletePricingRuleAction,
  updatePricingRuleAction,
} from '@/app/(protected)/pricing-inventory/pricing-rules/actions';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { StatusBadge } from '@/components/shell/status-badge';
import { PricingRuleSimulationPanel } from '@/components/workspace/pricing-rule-simulation-panel';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getPricingRulesWorkspaceData } from '@/lib/super-admin-control-data';
import { listSuperAdminTours } from '@/lib/super-admin-data';

type ScopeFilter = 'all' | 'global' | 'tour';

function formatWindow(rule: { startDate?: string | null; endDate?: string | null }) {
  if (!rule.startDate && !rule.endDate) {
    return 'Always active';
  }

  return `${rule.startDate ? rule.startDate.slice(0, 10) : 'Open'} -> ${rule.endDate ? rule.endDate.slice(0, 10) : 'Open'}`;
}

function normalizeScope(value: string | undefined): ScopeFilter {
  return value === 'global' || value === 'tour' ? value : 'all';
}

function matchesScope(scope: ScopeFilter, value: 'global' | 'tour') {
  return scope === 'all' ? true : scope === value;
}

export default async function PricingRulesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; active?: string; scope?: string }>;
}) {
  const params = await searchParams;
  const activeOnly = params.active === '1';
  const scopeFilter = normalizeScope(params.scope);

  const [workspace, tours] = await Promise.all([
    getPricingRulesWorkspaceData({
      query: params.query,
      activeOnly,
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
        <ControlPageHeader
          eyebrow="Pricing & Inventory / Rules"
          title="Pricing rules workspace"
          description="Pricing policy data is currently unavailable."
        />
        <ErrorState title="Pricing rules unavailable" description={workspace.message} />
      </div>
    );
  }

  const filteredRules = workspace.rules.filter((rule) => matchesScope(scopeFilter, rule.scope));
  const filteredActiveCount = filteredRules.filter((rule) => rule.isActive).length;
  const filteredTourScoped = filteredRules.filter((rule) => rule.scope === 'tour').length;
  const filteredGlobal = filteredRules.filter((rule) => rule.scope === 'global').length;

  return (
    <div className="workspace-page cp-rules-page">
      <ControlPageHeader
        eyebrow="Pricing & Inventory / Rules"
        title="Pricing rules workspace"
        description="Model scenario inputs, inspect rule stacks, and execute controlled updates from one operational pricing surface."
        meta={`${filteredRules.length} rule records in current view`}
        actions={
          <>
            <Link href="/pricing-inventory/availability" className="control-secondary-link">
              Availability
            </Link>
            <Link href="/catalog/options" className="control-secondary-link">
              Options workspace
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Rules in view"
          value={filteredRules.length}
          support="Filtered pricing modifiers"
          tone="info"
        />
        <MetricBlock
          label="Active"
          value={filteredActiveCount}
          support="Currently influencing final prices"
          tone="success"
        />
        <MetricBlock
          label="Global"
          value={filteredGlobal}
          support="Applies without tour override"
          tone="default"
        />
        <MetricBlock
          label="Tour scoped"
          value={filteredTourScoped}
          support="Bound to specific tours"
          tone="warning"
        />
      </section>

      <TableToolbar
        sticky
        leading={
          <form action="/pricing-inventory/pricing-rules" className="cp-governance-toolbar-form">
            <div className="cp-governance-filter-field cp-governance-filter-field-search">
              <label htmlFor="pricing-search">Search</label>
              <input
                id="pricing-search"
                type="text"
                name="query"
                defaultValue={params.query ?? ''}
                placeholder="Search rule, type, or scoped tour"
              />
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="pricing-scope">Scope</label>
              <select id="pricing-scope" name="scope" defaultValue={scopeFilter}>
                <option value="all">All scopes</option>
                <option value="global">Global only</option>
                <option value="tour">Tour-scoped only</option>
              </select>
            </div>
            <label className="studio-checkbox cp-rules-toolbar-check">
              <input type="checkbox" name="active" value="1" defaultChecked={activeOnly} />
              <span>Active only</span>
            </label>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Apply
            </button>
            <Link href="/pricing-inventory/pricing-rules" className="control-secondary-link">
              Reset
            </Link>
          </form>
        }
        trailing={
          <div className="cp-governance-toolbar-actions">
            <a href="#rule-create" className="control-secondary-link">
              Create rule
            </a>
            <a href="#rule-table" className="control-secondary-link">
              Rule table
            </a>
          </div>
        }
      />

      <PricingRuleSimulationPanel
        rules={filteredRules}
        tours={tours.map((tour) => ({ id: tour.id, title: tour.title }))}
      />

      <section className="workspace-grid cp-rules-authoring-grid">
        <article id="rule-create" className="workspace-panel">
          <ControlSectionHeader
            title="Create rule"
            description="Define scope, modifier, and gating windows for a new pricing policy row."
          />
          <form action={createPricingRuleAction} className="studio-form-grid cp-rules-create-form">
            <label className="field">
              <span>Rule name</span>
              <input type="text" name="name" placeholder="Weekend demand lift" required />
            </label>
            <label className="field">
              <span>Modifier type</span>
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
                {tours.slice(0, 120).map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Start window</span>
              <input type="datetime-local" name="startDate" />
            </label>
            <label className="field">
              <span>End window</span>
              <input type="datetime-local" name="endDate" />
            </label>
            <label className="field">
              <span>Min days before</span>
              <input type="number" name="minDaysBefore" step="1" />
            </label>
            <label className="field">
              <span>Max days before</span>
              <input type="number" name="maxDaysBefore" step="1" />
            </label>
            <label className="field">
              <span>Min occupancy %</span>
              <input type="number" name="minOccupancy" step="1" min="0" max="100" />
            </label>
            <label className="field">
              <span>Min group size</span>
              <input type="number" name="minGroupSize" step="1" min="1" />
            </label>
            <label className="field">
              <span>Max group size</span>
              <input type="number" name="maxGroupSize" step="1" min="1" />
            </label>
            <label className="studio-checkbox field-span-full">
              <input type="checkbox" name="isActive" defaultChecked />
              <span>Rule starts active</span>
            </label>
            <div className="field-span-full inspector-actions">
              <button type="submit" className="control-primary-link">
                Create rule
              </button>
            </div>
          </form>
        </article>

        <article id="rule-batch" className="workspace-panel">
          <ControlSectionHeader
            title="Batch actions"
            description="Run one controlled mutation across selected rule rows."
          />
          <form
            id="pricing-batch-form"
            action={batchPricingRuleAction}
            className="studio-form-grid"
          >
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
              <span>Priority (set-priority)</span>
              <input type="number" name="priority" step="1" />
            </label>
            <div className="field-span-full inspector-actions">
              <button type="submit" className="control-secondary-link">
                Run batch action
              </button>
            </div>
          </form>
        </article>
      </section>

      <section id="rule-table" className="workspace-panel">
        <ControlSectionHeader
          title={`Rules table (${filteredRules.length})`}
          description="Status, scope, priority, windows, and modifiers are surfaced in one dense operational grid."
        />

        {filteredRules.length === 0 ? (
          <EmptyState
            title="No pricing rules in this filter slice"
            description="Adjust search/scope filters or create a new rule."
          />
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table cp-rule-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Rule</th>
                  <th>Status</th>
                  <th>Scope</th>
                  <th>Priority</th>
                  <th>Modifier</th>
                  <th>Active window</th>
                  <th>Quick actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRules.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <input
                        form="pricing-batch-form"
                        type="checkbox"
                        name="ruleId"
                        value={rule.id}
                      />
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{rule.name}</strong>
                        <span>{rule.type}</span>
                        <span>{rule.updatedAtLabel}</span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge tone={rule.isActive ? 'ready' : 'watch'}>
                        {rule.isActive ? 'active' : 'inactive'}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{rule.scope}</strong>
                        <span>
                          {rule.scope === 'tour' ? rule.tour?.title || 'Scoped tour' : 'All tours'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">{rule.priority}</span>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{rule.multiplierLabel}</strong>
                        <span>{rule.type}</span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">{formatWindow(rule)}</span>
                    </td>
                    <td>
                      <div className="cp-rule-actions">
                        <form action={updatePricingRuleAction}>
                          <input type="hidden" name="ruleId" value={rule.id} />
                          <input type="hidden" name="name" value={rule.name} />
                          <input type="hidden" name="multiplier" value={String(rule.multiplier)} />
                          <input type="hidden" name="priority" value={String(rule.priority)} />
                          <input
                            type="hidden"
                            name="startDate"
                            value={rule.startDate ? rule.startDate.slice(0, 16) : ''}
                          />
                          <input
                            type="hidden"
                            name="endDate"
                            value={rule.endDate ? rule.endDate.slice(0, 16) : ''}
                          />
                          {typeof rule.minDaysBefore === 'number' ? (
                            <input
                              type="hidden"
                              name="minDaysBefore"
                              value={String(rule.minDaysBefore)}
                            />
                          ) : null}
                          {typeof rule.maxDaysBefore === 'number' ? (
                            <input
                              type="hidden"
                              name="maxDaysBefore"
                              value={String(rule.maxDaysBefore)}
                            />
                          ) : null}
                          {typeof rule.minOccupancy === 'number' ? (
                            <input
                              type="hidden"
                              name="minOccupancy"
                              value={String(rule.minOccupancy)}
                            />
                          ) : null}
                          {typeof rule.minGroupSize === 'number' ? (
                            <input
                              type="hidden"
                              name="minGroupSize"
                              value={String(rule.minGroupSize)}
                            />
                          ) : null}
                          {typeof rule.maxGroupSize === 'number' ? (
                            <input
                              type="hidden"
                              name="maxGroupSize"
                              value={String(rule.maxGroupSize)}
                            />
                          ) : null}
                          {!rule.isActive ? (
                            <input type="hidden" name="isActive" value="on" />
                          ) : null}
                          <button type="submit" className="control-secondary-link">
                            {rule.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </form>

                        <details>
                          <summary className="control-secondary-link cp-rule-summary-btn">
                            Edit
                          </summary>
                          <form action={updatePricingRuleAction} className="cp-rule-inline-editor">
                            <input type="hidden" name="ruleId" value={rule.id} />
                            <label className="field">
                              <span>Name</span>
                              <input type="text" name="name" defaultValue={rule.name} />
                            </label>
                            <label className="field">
                              <span>Multiplier</span>
                              <input
                                type="number"
                                name="multiplier"
                                step="0.01"
                                min="0.01"
                                defaultValue={rule.multiplier}
                              />
                            </label>
                            <label className="field">
                              <span>Priority</span>
                              <input
                                type="number"
                                name="priority"
                                step="1"
                                defaultValue={rule.priority}
                              />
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
                              <input
                                type="checkbox"
                                name="isActive"
                                defaultChecked={rule.isActive}
                              />
                              <span>Active</span>
                            </label>
                            <button type="submit" className="control-secondary-link">
                              Save
                            </button>
                          </form>
                        </details>

                        <form action={deletePricingRuleAction}>
                          <input type="hidden" name="ruleId" value={rule.id} />
                          <button type="submit" className="control-secondary-link">
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
