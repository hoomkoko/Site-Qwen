'use client';

import { useCallback, useEffect } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import ListItem from '@tiptap/extension-list-item';
import CharacterCount from '@tiptap/extension-character-count';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Heading1,
  Heading2,
  Heading3,
  Strikethrough,
  Code,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export interface AdminRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  label?: string;
  helperText?: string;
  placeholder?: string;
  id?: string;
  /** Show character count guidance */
  showCount?: boolean;
}

function ToolbarButton({
  onClick,
  isActive,
  children,
  title,
  disabled = false,
}: {
  onClick: () => void;
  isActive?: boolean;
  children: React.ReactNode;
  title: string;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className={cn('size-8 text-slate-600', isActive && 'bg-slate-200 text-slate-900')}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {children}
    </Button>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const setLink = useCallback(() => {
    if (!editor) return;
    const url = window.prompt('Enter URL:');
    if (url) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    }
  }, [editor]);

  const unsetLink = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().unsetLink().run();
  }, [editor]);

  if (!editor) return null;

  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-t-xl border border-b-0 bg-slate-50 px-2 py-1">
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive('bold')}
        title="Bold"
      >
        <Bold className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive('italic')}
        title="Italic"
      >
        <Italic className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        isActive={editor.isActive('underline')}
        title="Underline"
      >
        <UnderlineIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive('strike')}
        title="Strikethrough"
      >
        <Strikethrough className="size-4" />
      </ToolbarButton>

      <div className="mx-1 h-5 w-px bg-slate-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        isActive={editor.isActive('heading', { level: 1 })}
        title="Heading 1"
      >
        <Heading1 className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        isActive={editor.isActive('heading', { level: 2 })}
        title="Heading 2"
      >
        <Heading2 className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        isActive={editor.isActive('heading', { level: 3 })}
        title="Heading 3"
      >
        <Heading3 className="size-4" />
      </ToolbarButton>

      <div className="mx-1 h-5 w-px bg-slate-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive('bulletList')}
        title="Bullet list"
      >
        <List className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive('orderedList')}
        title="Numbered list"
      >
        <ListOrdered className="size-4" />
      </ToolbarButton>

      <div className="mx-1 h-5 w-px bg-slate-200" />

      <ToolbarButton
        onClick={() => editor.chain().focus().toggleCode().run()}
        isActive={editor.isActive('code')}
        title="Inline code"
      >
        <Code className="size-4" />
      </ToolbarButton>

      <div className="mx-1 h-5 w-px bg-slate-200" />

      {editor.isActive('link') ? (
        <ToolbarButton onClick={unsetLink} title="Remove link" isActive>
          <Unlink className="size-4" />
        </ToolbarButton>
      ) : (
        <ToolbarButton onClick={setLink} title="Add link">
          <LinkIcon className="size-4" />
        </ToolbarButton>
      )}

      <div className="ml-auto">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 text-xs text-slate-500"
          onClick={() => editor.chain().focus().clearContent().run()}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}

/**
 * Shared rich text editor component using TipTap.
 *
 * Replaces plain <Textarea> for tour descriptions, post content blocks, etc.
 * Outputs HTML string that can be stored and rendered on the public site.
 */
export function AdminRichTextEditor({
  value,
  onChange,
  label,
  helperText,
  placeholder = 'Start writing...',
  id,
  showCount = false,
}: AdminRichTextEditorProps) {
  const fieldId = id ?? 'admin-rich-text';

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline',
        },
      }),
      ListItem,
      CharacterCount.configure({
        limit: 10000,
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[200px] px-4 py-3 text-sm outline-none',
      },
    },
  });

  // Sync external value changes into editor
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  const wordCount = editor?.storage.characterCount?.words() ?? 0;
  const charCount = editor?.storage.characterCount?.characters() ?? 0;

  return (
    <div className="space-y-2">
      {label && (
        <div className="space-y-1">
          <Label htmlFor={fieldId}>{label}</Label>
          {helperText && <p className="text-muted-foreground text-sm">{helperText}</p>}
        </div>
      )}

      <div
        id={fieldId}
        className="border-input focus-within:border-primary focus-within:ring-primary/20 overflow-hidden rounded-xl border bg-white transition-colors focus-within:ring-2"
      >
        <Toolbar editor={editor} />
        <div className="border-t">
          <EditorContent editor={editor} />
        </div>
      </div>

      {showCount && editor && (
        <p className="text-muted-foreground text-xs">
          {charCount} characters &middot; {wordCount} words
        </p>
      )}
    </div>
  );
}
