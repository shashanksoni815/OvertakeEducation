import React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import type { ContentBlock } from '@/types/content'
import { SortableBlockItem } from './SortableBlockItem'
import { TextBlockEditor } from './TextBlockEditor'
import { MathBlockEditor } from './MathBlockEditor'
import { ImageBlockEditor } from './ImageBlockEditor'
import { TableBlockEditor } from './TableBlockEditor'
import { VideoBlockEditor } from './VideoBlockEditor'
import { FinalAnswerBlockEditor } from './FinalAnswerBlockEditor'
import { Type, Sigma, Image as ImageIcon, Table, Video, CheckCircle2 } from 'lucide-react'

interface BlockEditorProps {
  blocks: ContentBlock[]
  onChange: (blocks: ContentBlock[]) => void
}

export const BlockEditor: React.FC<BlockEditorProps> = ({ blocks, onChange }) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const ensureBlockIds = (rawBlocks: ContentBlock[]): ContentBlock[] => {
    return rawBlocks.map((b, i) => ({
      ...b,
      id: b.id || `blk-${i}-${Date.now()}`,
    }))
  }

  const itemsWithIds = ensureBlockIds(blocks)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = itemsWithIds.findIndex((item) => item.id === active.id)
      const newIndex = itemsWithIds.findIndex((item) => item.id === over.id)
      onChange(arrayMove(itemsWithIds, oldIndex, newIndex))
    }
  }

  const handleAddBlock = (type: ContentBlock['type']) => {
    const newId = `blk-${Date.now()}`
    let newBlock: ContentBlock

    switch (type) {
      case 'text':
        newBlock = { id: newId, type: 'text', markdown: '' }
        break
      case 'math':
        newBlock = { id: newId, type: 'math', latex: '', displayMode: true }
        break
      case 'image':
        newBlock = { id: newId, type: 'image', src: '', alt: '', width: 600, height: 400 }
        break
      case 'table':
        newBlock = {
          id: newId,
          type: 'table',
          headers: ['Quantity', 'Value / Unit'],
          rows: [['', '']],
        }
        break
      case 'video':
        newBlock = { id: newId, type: 'video', youtubeId: '', title: '' }
        break
      case 'finalAnswer':
        newBlock = { id: newId, type: 'finalAnswer', markdown: '' }
        break
      default:
        return
    }

    onChange([...itemsWithIds, newBlock])
  }

  const handleUpdateBlock = (index: number, updated: ContentBlock) => {
    const next = [...itemsWithIds]
    next[index] = { ...updated, id: next[index].id }
    onChange(next)
  }

  const handleDeleteBlock = (index: number) => {
    const next = itemsWithIds.filter((_, i) => i !== index)
    onChange(next)
  }

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= itemsWithIds.length) return
    onChange(arrayMove(itemsWithIds, fromIndex, toIndex))
  }

  return (
    <div className="space-y-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={itemsWithIds.map((b) => b.id!)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {itemsWithIds.map((block, index) => (
              <SortableBlockItem
                key={block.id!}
                id={block.id!}
                index={index}
                total={itemsWithIds.length}
                type={block.type}
                onDelete={() => handleDeleteBlock(index)}
                onMoveUp={() => handleMove(index, index - 1)}
                onMoveDown={() => handleMove(index, index + 1)}
              >
                {block.type === 'text' && (
                  <TextBlockEditor
                    value={block.markdown || block.content || ''}
                    onChange={(val) =>
                      handleUpdateBlock(index, { ...block, markdown: val, content: val })
                    }
                  />
                )}

                {block.type === 'math' && (
                  <MathBlockEditor
                    latex={block.latex}
                    displayMode={block.displayMode ?? true}
                    onChange={(latex, displayMode) =>
                      handleUpdateBlock(index, { ...block, latex, displayMode })
                    }
                  />
                )}

                {block.type === 'image' && (
                  <ImageBlockEditor
                    src={block.src}
                    alt={block.alt}
                    caption={block.caption}
                    width={block.width || 600}
                    height={block.height || 400}
                    onChange={(fields) => handleUpdateBlock(index, { ...block, ...fields })}
                  />
                )}

                {block.type === 'table' && (
                  <TableBlockEditor
                    headers={block.headers}
                    rows={block.rows}
                    onChange={(headers, rows) =>
                      handleUpdateBlock(index, { ...block, headers, rows })
                    }
                  />
                )}

                {block.type === 'video' && (
                  <VideoBlockEditor
                    youtubeId={block.youtubeId}
                    title={block.title}
                    onChange={(youtubeId, title) =>
                      handleUpdateBlock(index, { ...block, youtubeId, title })
                    }
                  />
                )}

                {block.type === 'finalAnswer' && (
                  <FinalAnswerBlockEditor
                    markdown={block.markdown || block.answer || ''}
                    onChange={(markdown) =>
                      handleUpdateBlock(index, { ...block, markdown, answer: markdown })
                    }
                  />
                )}
              </SortableBlockItem>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add Block Action Menu */}
      <div className="rounded-2xl border-2 border-dashed border-slate-200 p-4 text-center dark:border-slate-800">
        <p className="mb-3 text-xs font-semibold text-slate-500">Insert Content Block:</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleAddBlock('text')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-400"
          >
            <Type className="h-3.5 w-3.5 text-blue-500" />
            <span>+ Text Step</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddBlock('math')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-400"
          >
            <Sigma className="h-3.5 w-3.5 text-purple-500" />
            <span>+ Formula (KaTeX)</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddBlock('image')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-400"
          >
            <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />
            <span>+ Diagram / Image</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddBlock('table')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-400"
          >
            <Table className="h-3.5 w-3.5 text-amber-500" />
            <span>+ Table</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddBlock('video')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-400"
          >
            <Video className="h-3.5 w-3.5 text-rose-500" />
            <span>+ Video Step</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddBlock('finalAnswer')}
            className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-bold text-teal-800 shadow-xs hover:border-teal-500 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:border-teal-400"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
            <span>+ Final Answer</span>
          </button>
        </div>
      </div>
    </div>
  )
}
