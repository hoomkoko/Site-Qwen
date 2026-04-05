'use client';

import { useEffect, useState, useCallback } from 'react';
import { categoriesApi, ApiCategory } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Edit3, Trash2, Plus } from 'lucide-react';
import ConfirmModal from '@/components/admin/ConfirmModal';

const DEFAULT_CATEGORY_COLOR = '#64748b';

export default function CategoriesEditor() {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [editId, setEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(DEFAULT_CATEGORY_COLOR);
  const [catDescription, setCatDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMsg, setConfirmMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await categoriesApi.list();
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      toast('Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditId(null);
    setCatName('');
    setCatColor(DEFAULT_CATEGORY_COLOR);
    setCatDescription('');
  };

  const saveCategory = async () => {
    if (!catName.trim()) {
      toast('Category name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        await categoriesApi.update(editId, {
          name: catName.trim(),
          color: catColor,
          description: catDescription.trim() || undefined,
        });
        toast('Category updated!', 'success');
      } else {
        await categoriesApi.create({
          name: catName.trim(),
          color: catColor,
          description: catDescription.trim() || undefined,
        });
        toast('Category added!', 'success');
      }
      resetForm();
      loadCategories();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (cat: ApiCategory) => {
    const tourCount = cat._count?.tours || 0;
    if (tourCount > 0) {
      toast(
        `${tourCount} tour${tourCount > 1 ? 's' : ''} use this category \u2014 reassign before deleting.`,
        'warning'
      );
      return;
    }
    setConfirmTitle('Delete Category?');
    setConfirmMsg(`Are you sure you want to delete "${cat.name}"? This action cannot be undone.`);
    setConfirmAction(() => async () => {
      try {
        await categoriesApi.delete(cat.id);
        toast('Category deleted', 'success');
        loadCategories();
      } catch (err: unknown) {
        toast(err instanceof Error ? err.message : 'Failed to delete category', 'error');
      }
    });
    setConfirmOpen(true);
  };

  const startEdit = (cat: ApiCategory) => {
    setEditId(cat.id);
    setCatName(cat.name);
    setCatColor(cat.color || DEFAULT_CATEGORY_COLOR);
    setCatDescription(cat.description || '');
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: '0.5rem',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#64748b',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.8rem 1rem',
    borderRadius: 12,
    border: '1px solid #eef2f6',
    outline: 'none',
    fontSize: '0.9rem',
  };

  return (
    <section>
      <div className="screen-header row">
        <div>
          <h1>Tour Categories</h1>
          <p>Add and manage tour categories.</p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 300px',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        {/* Table */}
        <div className="data-card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Color</th>
                  <th>Tours</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}
                    >
                      Loading...
                    </td>
                  </tr>
                ) : categories.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}
                    >
                      No categories found.
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            aria-hidden="true"
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: '9999px',
                              flexShrink: 0,
                              background: cat.color || DEFAULT_CATEGORY_COLOR,
                              boxShadow: '0 0 0 1px rgba(148, 163, 184, 0.35)',
                            }}
                          />
                          <strong>{cat.name}</strong>
                        </div>
                        {cat.description && (
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 2 }}>
                            {cat.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{cat.slug}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span
                            aria-hidden="true"
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: 6,
                              flexShrink: 0,
                              background: cat.color || DEFAULT_CATEGORY_COLOR,
                              boxShadow:
                                'inset 0 0 0 1px rgba(255,255,255,0.4), 0 0 0 1px rgba(148, 163, 184, 0.35)',
                            }}
                          />
                          <code style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {(cat.color || DEFAULT_CATEGORY_COLOR).toUpperCase()}
                          </code>
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            background: (cat._count?.tours || 0) > 0 ? '#dbeafe' : '#f1f5f9',
                            color: (cat._count?.tours || 0) > 0 ? '#2563eb' : '#94a3b8',
                          }}
                        >
                          {cat._count?.tours || 0}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          <button className="btn-icon" onClick={() => startEdit(cat)} title="Edit">
                            <Edit3 size={16} />
                          </button>
                          <button
                            className="btn-icon delete"
                            onClick={() => askDelete(cat)}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add / Edit Form */}
        <div className="data-card" style={{ background: '#f8fafc', position: 'sticky', top: 100 }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>
            {editId ? 'Edit Category' : 'Add New Category'}
          </h3>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>Category Name</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. Private Yachts"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>Category Color</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <input
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                aria-label="Category color"
                style={{
                  width: 52,
                  height: 48,
                  padding: 4,
                  borderRadius: 12,
                  border: '1px solid #eef2f6',
                  background: 'white',
                  cursor: 'pointer',
                }}
              />
              <div
                style={{
                  ...inputStyle,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'white',
                }}
              >
                <span style={{ fontFamily: 'monospace', letterSpacing: '0.04em' }}>
                  {catColor.toUpperCase()}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    background: catColor,
                    boxShadow:
                      'inset 0 0 0 1px rgba(255,255,255,0.45), 0 0 0 1px rgba(148, 163, 184, 0.35)',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>Description (optional)</label>
            <textarea
              style={{ ...inputStyle, minHeight: 80, resize: 'vertical', fontFamily: 'inherit' }}
              placeholder="Short description of this category"
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={saveCategory}
              disabled={saving}
              style={{
                flex: 1,
                padding: '0.8rem',
                background: 'var(--primary)',
                color: 'white',
                border: 'none',
                borderRadius: 12,
                fontWeight: 700,
                cursor: saving ? 'wait' : 'pointer',
                opacity: saving ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              {editId ? (
                <>
                  <Edit3 size={16} />
                  {saving ? 'Updating...' : 'Update'}
                </>
              ) : (
                <>
                  <Plus size={16} />
                  {saving ? 'Adding...' : 'Add Category'}
                </>
              )}
            </button>
            {editId && (
              <button
                onClick={resetForm}
                style={{
                  padding: '0.8rem',
                  background: 'white',
                  color: '#64748b',
                  border: '1px solid #eef2f6',
                  borderRadius: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {confirmOpen && confirmAction && (
        <ConfirmModal
          open={confirmOpen}
          title={confirmTitle}
          message={confirmMsg}
          onConfirm={async () => {
            await confirmAction();
            setConfirmOpen(false);
          }}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </section>
  );
}
