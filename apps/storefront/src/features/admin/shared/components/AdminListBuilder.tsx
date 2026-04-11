'use client';

import { GripVertical, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface AdminListItem {
  id: string;
  value: string;
}

export interface AdminListBuilderProps {
  items: string[];
  onChange: (items: string[]) => void;
  label?: string;
  placeholder?: string;
  helperText?: string;
  maxItems?: number;
  id?: string;
}

function toItems(values: string[]): AdminListItem[] {
  return values.map((value, index) => ({ id: `item-${index}-${Date.now()}`, value }));
}

function fromItems(items: AdminListItem[]): string[] {
  return items.map((item) => item.value);
}

export function AdminListBuilder({
  items,
  onChange,
  label,
  placeholder = 'Enter one item per row',
  helperText,
  maxItems,
  id,
}: AdminListBuilderProps) {
  const listItems = toItems(items);
  const isFull = maxItems ? items.length >= maxItems : false;

  const handleAdd = () => {
    if (isFull) return;
    onChange([...items, '']);
  };

  const handleRemove = (index: number) => {
    const next = [...items];
    next.splice(index, 1);
    if (next.length === 0) next.push('');
    onChange(next);
  };

  const handleChange = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const next = [...items];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    onChange(next);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const fieldId = id ?? `admin-list-${label?.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="space-y-3">
      {label && (
        <div className="space-y-1">
          <Label htmlFor={fieldId}>{label}</Label>
          {helperText && <p className="text-muted-foreground text-sm">{helperText}</p>}
        </div>
      )}

      <div className="space-y-2" id={fieldId}>
        {listItems.length === 0 && (
          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-500">
            No items yet. Add the first one below.
          </div>
        )}

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId={fieldId}>
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                {listItems.map((item, index) => (
                  <Draggable key={item.id} draggableId={item.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`group flex items-center gap-2 rounded-xl border bg-white p-2 transition-shadow ${
                          snapshot.isDragging
                            ? 'ring-primary/20 shadow-lg ring-2'
                            : 'hover:border-slate-300'
                        }`}
                      >
                        <div
                          {...provided.dragHandleProps}
                          className="flex h-8 w-8 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
                        >
                          <GripVertical className="size-4" />
                        </div>

                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                          {index + 1}
                        </span>

                        <Input
                          value={item.value}
                          onChange={(e) => handleChange(index, e.target.value)}
                          placeholder={placeholder}
                          className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                        />

                        <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => moveItem(index, -1)}
                            disabled={index === 0}
                          >
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-7"
                            onClick={() => moveItem(index, 1)}
                            disabled={index === items.length - 1}
                          >
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="text-destructive hover:text-destructive size-7"
                            onClick={() => handleRemove(index)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>

      {!isFull && (
        <Button type="button" variant="outline" size="sm" onClick={handleAdd} className="mt-1">
          <Plus className="mr-1.5 size-3.5" />
          Add item
        </Button>
      )}
    </div>
  );
}
