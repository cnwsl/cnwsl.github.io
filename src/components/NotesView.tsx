import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/store'
import { Icon } from './Icon'

function formatTime(ts: number): string {
  const diff = Date.now() - ts
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前'
  return new Date(ts).toLocaleDateString('zh-CN')
}

export function NotesView({ focusNoteId }: { focusNoteId?: string | null }) {
  const { data, addNote, updateNote, deleteNote } = useStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState('')
  const lastSynced = useRef<string | null>(null)

  useEffect(() => {
    if (!data.notes.length) {
      setSelectedId(null)
      return
    }
    if (focusNoteId && data.notes.some((n) => n.id === focusNoteId)) {
      setSelectedId(focusNoteId)
      return
    }
    if (!selectedId || !data.notes.some((n) => n.id === selectedId)) {
      setSelectedId(data.notes[0].id)
    }
  }, [data.notes, selectedId, focusNoteId])

  useEffect(() => {
    if (lastSynced.current === selectedId) return
    lastSynced.current = selectedId
    const note = data.notes.find((n) => n.id === selectedId)
    setTitle(note?.title ?? '')
    setContent(note?.content ?? '')
    setStatus('')
  }, [selectedId, data.notes])

  const selected = data.notes.find((n) => n.id === selectedId) ?? null

  const save = () => {
    if (!selectedId) return
    updateNote(selectedId, { title, content })
    setStatus('已保存')
  }

  const handleAdd = () => {
    const id = addNote('未命名便签')
    setSelectedId(id)
  }

  const handleDelete = () => {
    if (!selected) return
    if (!window.confirm('删除便签「' + (selected.title || '未命名便签') + '」？')) return
    deleteNote(selected.id)
  }

  return (
    <div>
      <div className='toolbar'>
        <span className='grid-meta'>随手记点什么，内容保存在本地浏览器。</span>
        <button className='btn btn-primary' style={{ marginLeft: 'auto' }} onClick={handleAdd}>
          <Icon name='plus' size={15} /> 新建便签
        </button>
      </div>

      <div className='notes-layout'>
        <div className='notes-list'>
          {data.notes.length ? (
            data.notes.map((note) => (
              <button
                key={note.id}
                className={'note-item' + (note.id === selectedId ? ' active' : '')}
                onClick={() => setSelectedId(note.id)}
              >
                <span className='note-title'>{note.title || '未命名便签'}</span>
                <span className='note-time'>{formatTime(note.updatedAt)}</span>
              </button>
            ))
          ) : (
            <div className='palette-empty'>还没有便签</div>
          )}
        </div>

        {selected ? (
          <div className='note-editor'>
            <input
              className='note-title-input'
              value={title}
              placeholder='便签标题'
              onChange={(e) => setTitle(e.target.value)}
              onBlur={save}
            />
            <textarea
              className='textarea'
              value={content}
              placeholder='写点什么…'
              onChange={(e) => setContent(e.target.value)}
              onBlur={save}
            />
            <div className='note-meta'>
              <span>{formatTime(selected.updatedAt)}</span>
              {status ? <span>· {status}</span> : null}
              <span className='spacer' />
              <button className='btn' onClick={save}>保存</button>
              <button className='act danger' title='删除便签' onClick={handleDelete}>
                <Icon name='trash' size={15} />
              </button>
            </div>
          </div>
        ) : (
          <div className='empty'>
            <div className='empty-icon'><Icon name='note' size={30} /></div>
            <div className='empty-title'>没有选中的便签</div>
            <div className='empty-text'>新建一条便签开始记录。</div>
          </div>
        )}
      </div>
    </div>
  )
}
