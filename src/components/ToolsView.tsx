import { useState } from 'react'
import { hostOf, tileColor, useStore } from '../store/store'
import type { QuickTool } from '../types'
import { Icon } from './Icon'
import { Modal } from './Modal'

export function ToolsView() {
  const { data, addTool, updateTool, deleteTool } = useStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<QuickTool | null>(null)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const startCreate = () => {
    setEditing(null)
    setName('')
    setUrl('')
    setDescription('')
    setError('')
    setOpen(true)
  }

  const startEdit = (tool: QuickTool) => {
    setEditing(tool)
    setName(tool.name)
    setUrl(tool.url)
    setDescription(tool.description)
    setError('')
    setOpen(true)
  }

  const submit = () => {
    if (!name.trim() || !url.trim()) {
      setError('名称和网址都要填写')
      return
    }
    const payload = { name: name.trim(), url: url.trim(), description: description.trim() }
    if (editing) updateTool(editing.id, payload)
    else addTool(payload)
    setOpen(false)
  }

  return (
    <div>
      <div className='toolbar'>
        <span className='grid-meta'>把最常用的站点钉在这里，一键直达。</span>
        <button className='btn btn-primary' style={{ marginLeft: 'auto' }} onClick={startCreate}>
          <Icon name='plus' size={15} /> 添加工具
        </button>
      </div>

      {data.tools.length ? (
        <div className='tools-grid'>
          {data.tools.map((tool) => (
            <div className='tool-tile' key={tool.id}>
              <a
                className='tool-mark'
                href={tool.url}
                target='_blank'
                rel='noreferrer noopener'
                style={{ background: tileColor(tool.name) }}
                title={tool.url}
              >
                {(tool.name || '?').slice(0, 1)}
              </a>
              <div>
                <div className='tool-name'>{tool.name}</div>
                <div className='tool-desc'>{tool.description || hostOf(tool.url)}</div>
              </div>
              <div className='tool-actions'>
                <button className='act' title='打开' onClick={() => window.open(tool.url, '_blank', 'noopener')}>
                  <Icon name='external' size={15} />
                </button>
                <button className='act' title='编辑' onClick={() => startEdit(tool)}>
                  <Icon name='edit' size={15} />
                </button>
                <span style={{ marginLeft: 'auto' }} />
                <button
                  className='act danger'
                  title='删除'
                  onClick={() => {
                    if (window.confirm('删除工具「' + tool.name + '」？')) deleteTool(tool.id)
                  }}
                >
                  <Icon name='trash' size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='grid' size={30} /></div>
          <div className='empty-title'>还没有常用工具</div>
          <div className='empty-text'>点击「添加工具」把日常入口集中起来。</div>
        </div>
      )}

      {open ? (
        <Modal
          title={editing ? '编辑工具' : '添加工具'}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className='btn' onClick={() => setOpen(false)}>取消</button>
              <button className='btn btn-primary' onClick={submit}>保存</button>
            </>
          }
        >
          <div className='field'>
            <label className='field-label'>名称</label>
            <input className='input' autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder='例如：飞书' />
          </div>
          <div className='field'>
            <label className='field-label'>网址</label>
            <input className='input' value={url} onChange={(e) => setUrl(e.target.value)} placeholder='https://' />
          </div>
          <div className='field'>
            <label className='field-label'>说明</label>
            <input className='input' value={description} onChange={(e) => setDescription(e.target.value)} placeholder='一句话说明用途' />
          </div>
          {error ? <div className='error-text'>{error}</div> : null}
        </Modal>
      ) : null}
    </div>
  )
}
