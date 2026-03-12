'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { State } from '@/lib/state';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import {
  ArrowLeft, Save, Eye, Plus, Trash2, ChevronUp, ChevronDown,
  Upload, Type, ImageIcon, Quote, List, HelpCircle, Layers,
  Search, CheckCircle, AlertCircle, XCircle,
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Block {
  type: 'text' | 'heading' | 'image' | 'gallery' | 'slider' | 'faq' | 'quote' | 'list';
  value: any;
}

interface PostData {
  id: string | null;
  title: string;
  slug: string;
  content: string;
  image: string;
  status: string;
  categories: string[];
  meta_description: string;
  focus_keyphrase: string;
  seo_score: string;
  readability_score: string;
  is_cornerstone: boolean;
  author: string;
  date: string;
}

const defaultPost = (): PostData => ({
  id: null, title: '', slug: '', content: '[]', image: '', status: 'draft',
  categories: [], meta_description: '', focus_keyphrase: '',
  seo_score: 'needs_improvement', readability_score: 'needs_improvement',
  is_cornerstone: false, author: 'Admin', date: new Date().toISOString().split('T')[0],
});

const blockTypes = [
  { type: 'text', label: 'Text Block', icon: Type },
  { type: 'heading', label: 'Heading', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'gallery', label: 'Gallery', icon: Layers },
  { type: 'slider', label: 'Slider', icon: Layers },
  { type: 'quote', label: 'Quote', icon: Quote },
  { type: 'list', label: 'List', icon: List },
  { type: 'faq', label: 'FAQ', icon: HelpCircle },
];

export default function AddPostPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAdmin } = useAuth();
  const [post, setPost] = useState<PostData>(defaultPost());
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [seoResults, setSeoResults] = useState<any[]>([]);
  const [readResults, setReadResults] = useState<any[]>([]);
  const [showBlockMenu, setShowBlockMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'seo'>('editor');

  useEffect(() => {
    if (!user || !isAdmin) { router.push('/'); return; }
    const editId = params.get('id');
    if (editId) {
      const posts = State.getPosts();
      const found = posts.find((p: any) => p.id === editId);
      if (found) {
        setPost({
          ...defaultPost(),
          ...found,
          categories: Array.isArray(found.categories) ? found.categories : (found.categories || '').split(',').map((c: string) => c.trim()).filter(Boolean),
        });
        try {
          const parsed = JSON.parse(found.content || '[]');
          setBlocks(Array.isArray(parsed) ? parsed : []);
        } catch { setBlocks([]); }
      }
    }
  }, [user, isAdmin, router, params]);

  const updatePost = useCallback((key: keyof PostData, value: any) => {
    setPost(prev => {
      const updated = { ...prev, [key]: value };
      if (key === 'title' && (!prev.id || !prev.slug)) {
        updated.slug = value.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
      }
      return updated;
    });
  }, []);

  // SEO Analysis
  const runSEO = useCallback((postData: PostData, contentBlocks: Block[]) => {
    const keyphrase = postData.focus_keyphrase.toLowerCase().trim();
    if (!keyphrase) { setSeoResults([]); return; }

    const allText = contentBlocks.map(b => {
      if (typeof b.value === 'string') return b.value;
      if (b.type === 'faq') return (b.value.q || '') + ' ' + (b.value.a || '');
      return '';
    }).join(' ').toLowerCase();

    const checks = [
      { label: 'Keyphrase in title', pass: postData.title.toLowerCase().includes(keyphrase) },
      { label: 'Keyphrase in slug', pass: postData.slug.toLowerCase().includes(keyphrase.replace(/\s+/g, '-')) },
      { label: 'Keyphrase in meta description', pass: postData.meta_description.toLowerCase().includes(keyphrase) },
      { label: 'Keyphrase in content', pass: allText.includes(keyphrase) },
      { label: 'Title length (30-70 chars)', pass: postData.title.length >= 30 && postData.title.length <= 70 },
      { label: 'Meta description length (120-160)', pass: postData.meta_description.length >= 120 && postData.meta_description.length <= 160 },
    ];

    const passed = checks.filter(c => c.pass).length;
    const ratio = passed / checks.length;
    const score = ratio > 0.8 ? 'good' : ratio > 0.4 ? 'ok' : 'needs_improvement';

    setSeoResults(checks);
    setPost(prev => ({ ...prev, seo_score: score }));
  }, []);

  // Readability Analysis
  const runReadability = useCallback((contentBlocks: Block[]) => {
    const allText = contentBlocks.map(b => typeof b.value === 'string' ? b.value : '').join(' ');
    const sentences = allText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const longSentences = sentences.filter(s => s.trim().split(/\s+/).length > 20);
    const wordCount = allText.split(/\s+/).filter(w => w.length > 0).length;
    const hasHeadings = contentBlocks.some(b => b.type === 'heading');

    const checks = [
      { label: `Sentence length (${longSentences.length}/${sentences.length} too long)`, pass: sentences.length === 0 || (longSentences.length / sentences.length) < 0.25 },
      { label: `Word count: ${wordCount} (min 300)`, pass: wordCount >= 300 },
      { label: 'Subheading usage', pass: hasHeadings },
    ];

    const passed = checks.filter(c => c.pass).length;
    const ratio = passed / checks.length;
    const score = ratio > 0.8 ? 'good' : ratio > 0.4 ? 'ok' : 'needs_improvement';

    setReadResults(checks);
    setPost(prev => ({ ...prev, readability_score: score }));
  }, []);

  useEffect(() => {
    runSEO(post, blocks);
    runReadability(blocks);
  }, [post.title, post.slug, post.meta_description, post.focus_keyphrase, blocks, runSEO, runReadability]);

  // Block operations
  const addBlock = (type: Block['type']) => {
    const defaults: Record<string, any> = {
      text: '', heading: '', image: '', gallery: [], slider: [],
      quote: '', list: '', faq: { q: '', a: '' },
    };
    setBlocks(prev => [...prev, { type, value: defaults[type] }]);
    setShowBlockMenu(false);
  };

  const updateBlock = (idx: number, value: any) => {
    setBlocks(prev => prev.map((b, i) => i === idx ? { ...b, value } : b));
  };

  const removeBlock = (idx: number) => {
    setBlocks(prev => prev.filter((_, i) => i !== idx));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= blocks.length) return;
    setBlocks(prev => {
      const copy = [...prev];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  };

  const handleImageUpload = (file: File, callback: (src: string) => void) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const savePost = async (redirect: boolean) => {
    const postData = {
      ...post,
      id: post.id || 'p' + Date.now(),
      content: JSON.stringify(blocks),
      categories: post.categories,
    };
    await State.savePost(postData);
    if (redirect) {
      toast('Post published successfully!', 'success');
      router.push('/admin#posts');
    }
  };

  if (!user || !isAdmin) return null;

  return (
    <div className="post-editor">
      {/* Header */}
      <header className="pe-header">
        <div className="pe-header-left">
          <Link href="/admin#posts" className="back-btn"><ArrowLeft size={18} /></Link>
          <h1>{post.id ? 'Edit Post' : 'New Post'}</h1>
        </div>
        <div className="pe-header-actions">
          <button className="btn btn-ghost" onClick={() => { setPost(p => ({ ...p, status: 'draft' })); savePost(false); }}>
            <Save size={16} /> Save Draft
          </button>
          <button className="btn btn-ghost" onClick={() => {
            savePost(false).then(() => { if (post.slug) window.open(`/blog/${post.slug}`, '_blank'); });
          }}>
            <Eye size={16} /> Preview
          </button>
          <button className="btn btn-primary" onClick={() => { setPost(p => ({ ...p, status: 'published' })); savePost(true); }}>
            Publish
          </button>
        </div>
      </header>

      <div className="pe-layout">
        {/* Main Editor */}
        <main className="pe-main">
          {/* Tab switcher */}
          <div className="pe-tabs">
            <button className={`pe-tab ${activeTab === 'editor' ? 'active' : ''}`} onClick={() => setActiveTab('editor')}>Editor</button>
            <button className={`pe-tab ${activeTab === 'seo' ? 'active' : ''}`} onClick={() => setActiveTab('seo')}>
              SEO &amp; Readability
              <ScoreBadge score={post.seo_score} />
            </button>
          </div>

          {activeTab === 'editor' && (
            <>
              {/* Title */}
              <input
                className="pe-title-input"
                value={post.title}
                onChange={e => updatePost('title', e.target.value)}
                placeholder="Post title…"
              />

              {/* Blocks */}
              <div className="blocks-container">
                {blocks.map((block, idx) => (
                  <div key={idx} className="block-wrapper">
                    <div className="block-toolbar">
                      <span className="block-type-label">{block.type.toUpperCase()}</span>
                      <div className="block-actions">
                        <button onClick={() => moveBlock(idx, -1)} disabled={idx === 0}><ChevronUp size={14} /></button>
                        <button onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1}><ChevronDown size={14} /></button>
                        <button className="delete" onClick={() => removeBlock(idx)}><Trash2 size={14} /></button>
                      </div>
                    </div>

                    {block.type === 'text' && (
                      <textarea
                        className="block-textarea"
                        value={block.value}
                        onChange={e => updateBlock(idx, e.target.value)}
                        placeholder="Write your text…"
                        rows={4}
                      />
                    )}

                    {block.type === 'heading' && (
                      <input
                        className="block-heading-input"
                        value={block.value}
                        onChange={e => updateBlock(idx, e.target.value)}
                        placeholder="Heading text…"
                      />
                    )}

                    {block.type === 'quote' && (
                      <textarea
                        className="block-textarea quote"
                        value={block.value}
                        onChange={e => updateBlock(idx, e.target.value)}
                        placeholder="Quote text…"
                        rows={3}
                      />
                    )}

                    {block.type === 'list' && (
                      <textarea
                        className="block-textarea"
                        value={block.value}
                        onChange={e => updateBlock(idx, e.target.value)}
                        placeholder="One item per line…"
                        rows={4}
                      />
                    )}

                    {block.type === 'image' && (
                      <div className="block-image">
                        {block.value ? (
                          <div className="img-preview">
                            <img src={block.value} alt="" />
                            <button className="remove-img" onClick={() => updateBlock(idx, '')}><Trash2 size={14} /></button>
                          </div>
                        ) : (
                          <label className="upload-zone">
                            <Upload size={28} />
                            <span>Upload image</span>
                            <input type="file" hidden accept="image/*" onChange={e => {
                              const file = e.target.files?.[0];
                              if (file) handleImageUpload(file, (src) => updateBlock(idx, src));
                            }} />
                          </label>
                        )}
                      </div>
                    )}

                    {(block.type === 'gallery' || block.type === 'slider') && (
                      <div className="block-gallery">
                        <div className="bg-grid">
                          {(block.value as string[]).map((src: string, pi: number) => (
                            <div key={pi} className="bg-thumb">
                              <img src={src} alt="" />
                              <button className="remove-img" onClick={() => {
                                const val = [...block.value]; val.splice(pi, 1); updateBlock(idx, val);
                              }}><Trash2 size={12} /></button>
                            </div>
                          ))}
                          <label className="bg-add">
                            <Plus size={20} />
                            <input type="file" hidden accept="image/*" multiple onChange={e => {
                              Array.from(e.target.files || []).forEach(file => {
                                handleImageUpload(file, (src) => {
                                  setBlocks(prev => prev.map((b, i) => i === idx ? { ...b, value: [...(b.value as string[]), src] } : b));
                                });
                              });
                            }} />
                          </label>
                        </div>
                      </div>
                    )}

                    {block.type === 'faq' && (
                      <div className="block-faq">
                        <input
                          value={block.value.q}
                          onChange={e => updateBlock(idx, { ...block.value, q: e.target.value })}
                          placeholder="Question…"
                          className="faq-q"
                        />
                        <textarea
                          value={block.value.a}
                          onChange={e => updateBlock(idx, { ...block.value, a: e.target.value })}
                          placeholder="Answer…"
                          rows={3}
                          className="faq-a"
                        />
                      </div>
                    )}
                  </div>
                ))}

                {/* Add block button */}
                <div className="add-block-area">
                  <button className="add-block-btn" onClick={() => setShowBlockMenu(!showBlockMenu)}>
                    <Plus size={20} /> Add Block
                  </button>
                  {showBlockMenu && (
                    <div className="block-menu">
                      {blockTypes.map(bt => (
                        <button key={bt.type} className="block-menu-item" onClick={() => addBlock(bt.type as Block['type'])}>
                          <bt.icon size={16} />
                          <span>{bt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'seo' && (
            <div className="seo-panel">
              {/* SEO Analysis */}
              <div className="seo-card">
                <h3><Search size={16} /> SEO Analysis <ScoreBadge score={post.seo_score} /></h3>
                {seoResults.length > 0 ? (
                  <div className="check-list">
                    {seoResults.map((check, i) => (
                      <div key={i} className={`check-item ${check.pass ? 'pass' : 'fail'}`}>
                        {check.pass ? <CheckCircle size={16} /> : <XCircle size={16} />}
                        <span>{check.label}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="hint">Enter a focus keyphrase to see SEO analysis.</p>
                )}
              </div>

              {/* Readability */}
              <div className="seo-card">
                <h3><AlertCircle size={16} /> Readability <ScoreBadge score={post.readability_score} /></h3>
                <div className="check-list">
                  {readResults.map((check, i) => (
                    <div key={i} className={`check-item ${check.pass ? 'pass' : 'fail'}`}>
                      {check.pass ? <CheckCircle size={16} /> : <XCircle size={16} />}
                      <span>{check.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Sidebar */}
        <aside className="pe-sidebar">
          {/* Status */}
          <div className="sidebar-card">
            <h3>Status</h3>
            <select value={post.status} onChange={e => updatePost('status', e.target.value)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          {/* Featured Image */}
          <div className="sidebar-card">
            <h3>Featured Image</h3>
            {post.image ? (
              <div className="featured-preview">
                <img src={post.image} alt="" />
                <button onClick={() => updatePost('image', '')}><Trash2 size={14} /></button>
              </div>
            ) : (
              <label className="upload-zone small">
                <Upload size={20} />
                <span>Upload</span>
                <input type="file" hidden accept="image/*" onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file, (src) => updatePost('image', src));
                }} />
              </label>
            )}
          </div>

          {/* Slug */}
          <div className="sidebar-card">
            <h3>Slug</h3>
            <input value={post.slug} onChange={e => updatePost('slug', e.target.value)} placeholder="post-url-slug" />
          </div>

          {/* Categories */}
          <div className="sidebar-card">
            <h3>Categories</h3>
            <input
              value={post.categories.join(', ')}
              onChange={e => updatePost('categories', e.target.value.split(',').map(c => c.trim()).filter(Boolean))}
              placeholder="Travel, Istanbul, Tips"
            />
          </div>

          {/* Focus Keyphrase */}
          <div className="sidebar-card">
            <h3>Focus Keyphrase</h3>
            <input
              value={post.focus_keyphrase}
              onChange={e => updatePost('focus_keyphrase', e.target.value)}
              placeholder="e.g., bosphorus cruise"
            />
          </div>

          {/* Meta Description */}
          <div className="sidebar-card">
            <h3>Meta Description</h3>
            <textarea
              value={post.meta_description}
              onChange={e => updatePost('meta_description', e.target.value)}
              placeholder="120-160 characters recommended"
              rows={3}
            />
            <small style={{
              color: post.meta_description.length >= 120 && post.meta_description.length <= 160 ? '#22c55e' : '#f97316',
              fontWeight: 700,
            }}>
              {post.meta_description.length}/160
            </small>
          </div>

          {/* Cornerstone */}
          <div className="sidebar-card">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={post.is_cornerstone}
                onChange={e => updatePost('is_cornerstone', e.target.checked)}
              />
              Cornerstone content
            </label>
          </div>

          {/* Author / Date */}
          <div className="sidebar-card">
            <h3>Author</h3>
            <input value={post.author} onChange={e => updatePost('author', e.target.value)} />
          </div>
          <div className="sidebar-card">
            <h3>Date</h3>
            <input type="date" value={post.date} onChange={e => updatePost('date', e.target.value)} />
          </div>
        </aside>
      </div>

      <style jsx>{`
        .post-editor { min-height: 100vh; background: #f4f6fa; font-family: var(--font-admin, var(--font-body)); }
        .pe-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: white; border-bottom: 1px solid #eef2f6; position: sticky; top: 0; z-index: 100; }
        .pe-header-left { display: flex; align-items: center; gap: 1rem; }
        .pe-header-left h1 { font-size: 1.3rem; font-weight: 800; color: var(--secondary); }
        .back-btn { width: 38px; height: 38px; border-radius: 12px; border: 1px solid #eef2f6; display: flex; align-items: center; justify-content: center; color: #64748b; text-decoration: none; }
        .pe-header-actions { display: flex; gap: 0.5rem; }
        .pe-layout { display: flex; gap: 2rem; padding: 2rem; max-width: 1400px; margin: 0 auto; }
        .pe-main { flex: 1; min-width: 0; }
        .pe-tabs { display: flex; gap: 0.3rem; margin-bottom: 1.5rem; }
        .pe-tab { padding: 0.7rem 1.3rem; border: 1px solid #eef2f6; background: white; border-radius: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: all 0.2s; }
        .pe-tab.active { background: var(--primary); color: white; border-color: var(--primary); }
        .pe-title-input { width: 100%; padding: 1.2rem 1.5rem; border: 2px solid #eef2f6; border-radius: 18px; font-size: 1.5rem; font-weight: 800; background: white; margin-bottom: 1.5rem; outline: none; font-family: inherit; }
        .pe-title-input:focus { border-color: var(--primary); }
        .blocks-container { display: flex; flex-direction: column; gap: 1rem; }
        .block-wrapper { background: white; border: 2px solid #eef2f6; border-radius: 18px; overflow: hidden; transition: border-color 0.2s; }
        .block-wrapper:focus-within { border-color: var(--primary); }
        .block-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 1rem; background: #fafbfc; border-bottom: 1px solid #f1f5f9; }
        .block-type-label { font-size: 0.7rem; font-weight: 800; color: #94a3b8; letter-spacing: 0.05em; }
        .block-actions { display: flex; gap: 2px; }
        .block-actions button { width: 28px; height: 28px; border: none; background: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
        .block-actions button:hover { background: #f1f5f9; color: var(--primary); }
        .block-actions button.delete:hover { color: #ef4444; }
        .block-actions button:disabled { opacity: 0.3; cursor: not-allowed; }
        .block-textarea { width: 100%; padding: 1.2rem 1.5rem; border: none; font-size: 1rem; line-height: 1.7; resize: vertical; font-family: inherit; outline: none; min-height: 80px; }
        .block-textarea.quote { border-left: 4px solid var(--primary); font-style: italic; background: #faf9ff; }
        .block-heading-input { width: 100%; padding: 1rem 1.5rem; border: none; font-size: 1.5rem; font-weight: 800; font-family: inherit; outline: none; }
        .block-image { padding: 1rem; }
        .img-preview { position: relative; display: inline-block; }
        .img-preview img { max-height: 300px; border-radius: 12px; }
        .remove-img { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); color: white; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .upload-zone { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; padding: 2rem; border: 2px dashed #e2e8f0; border-radius: 14px; cursor: pointer; color: #94a3b8; transition: all 0.2s; }
        .upload-zone:hover { border-color: var(--primary); color: var(--primary); }
        .upload-zone.small { padding: 1.5rem; }
        .block-gallery { padding: 1rem; }
        .bg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 0.75rem; }
        .bg-thumb { position: relative; aspect-ratio: 1; border-radius: 10px; overflow: hidden; }
        .bg-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .bg-add { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border: 2px dashed #e2e8f0; border-radius: 10px; cursor: pointer; color: #94a3b8; }
        .block-faq { padding: 1rem 1.5rem; display: flex; flex-direction: column; gap: 0.75rem; }
        .faq-q { padding: 0.8rem 1rem; border: 2px solid #f1f5f9; border-radius: 12px; font-weight: 700; font-size: 1rem; outline: none; }
        .faq-q:focus { border-color: var(--primary); }
        .faq-a { padding: 0.8rem 1rem; border: 2px solid #f1f5f9; border-radius: 12px; font-size: 0.95rem; outline: none; resize: vertical; font-family: inherit; }
        .faq-a:focus { border-color: var(--primary); }
        .add-block-area { position: relative; display: flex; justify-content: center; margin-top: 1rem; }
        .add-block-btn { display: flex; align-items: center; gap: 8px; padding: 0.8rem 2rem; border: 2px dashed #e2e8f0; border-radius: 14px; background: white; font-weight: 700; font-size: 0.9rem; color: #94a3b8; cursor: pointer; transition: all 0.2s; }
        .add-block-btn:hover { border-color: var(--primary); color: var(--primary); }
        .block-menu { position: absolute; top: 100%; margin-top: 0.5rem; background: white; border: 1px solid #eef2f6; border-radius: 16px; padding: 0.5rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem; z-index: 50; min-width: 300px; }
        .block-menu-item { display: flex; align-items: center; gap: 8px; padding: 0.7rem 1rem; border: none; background: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 0.85rem; color: #64748b; transition: all 0.15s; }
        .block-menu-item:hover { background: rgba(89,69,174,0.06); color: var(--primary); }
        /* SEO Panel */
        .seo-panel { display: flex; flex-direction: column; gap: 1.5rem; }
        .seo-card { background: white; border: 1px solid #eef2f6; border-radius: 18px; padding: 1.5rem; }
        .seo-card h3 { display: flex; align-items: center; gap: 8px; font-size: 1.1rem; margin-bottom: 1rem; }
        .check-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .check-item { display: flex; align-items: center; gap: 8px; padding: 0.6rem 1rem; border-radius: 10px; font-size: 0.9rem; font-weight: 500; }
        .check-item.pass { background: #f0fdf4; color: #166534; }
        .check-item.fail { background: #fef2f2; color: #991b1b; }
        .hint { color: #94a3b8; font-size: 0.9rem; }
        /* Sidebar */
        .pe-sidebar { width: 320px; flex-shrink: 0; }
        .sidebar-card { background: white; border: 1px solid #eef2f6; border-radius: 16px; padding: 1.2rem; margin-bottom: 1rem; }
        .sidebar-card h3 { font-size: 0.85rem; font-weight: 700; color: var(--secondary); margin-bottom: 0.7rem; }
        .sidebar-card input, .sidebar-card select, .sidebar-card textarea { width: 100%; padding: 0.7rem 0.9rem; border: 2px solid #f1f5f9; border-radius: 12px; font-size: 0.87rem; font-weight: 500; outline: none; font-family: inherit; resize: vertical; }
        .sidebar-card input:focus, .sidebar-card select:focus, .sidebar-card textarea:focus { border-color: var(--primary); }
        .featured-preview { position: relative; }
        .featured-preview img { width: 100%; border-radius: 12px; }
        .featured-preview button { position: absolute; top: 6px; right: 6px; width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.5); color: white; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        /* Buttons */
        .btn { display: inline-flex; align-items: center; gap: 6px; padding: 0.65rem 1.2rem; border: none; border-radius: 12px; font-weight: 700; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; text-decoration: none; }
        .btn-primary { background: var(--primary); color: white; }
        .btn-ghost { background: #f8fafc; border: 1px solid #eef2f6; color: #64748b; }
        @media (max-width: 768px) {
          .pe-layout { flex-direction: column; }
          .pe-sidebar { width: 100%; }
        }
      `}</style>
    </div>
  );
}

function ScoreBadge({ score }: { score: string }) {
  const colors: Record<string, { bg: string; color: string }> = {
    good: { bg: '#dcfce7', color: '#166534' },
    ok: { bg: '#fef3c7', color: '#92400e' },
    needs_improvement: { bg: '#fee2e2', color: '#991b1b' },
  };
  const c = colors[score] || colors.needs_improvement;
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 6, fontSize: '0.7rem',
      fontWeight: 800, background: c.bg, color: c.color,
    }}>
      {score === 'needs_improvement' ? 'NEEDS WORK' : score.toUpperCase()}
    </span>
  );
}
