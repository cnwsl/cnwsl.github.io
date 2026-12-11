import { useState } from 'react'
import { useStore } from '../store/store'
import type { Project, ProjectStatus } from '../types'
import { Icon } from './Icon'
import { Modal } from './Modal'

const STATUSES: ProjectStatus[] = ['进行中', '已完成', '规划中']

function statusClass(status: ProjectStatus): string {
  if (status === '已完成') return 'badge badge-done'
  if (status === '进行中') return 'badge badge-doing'
  return 'badge badge-plan'
}

export function ProjectsView() {
  const { data, addProject, updateProject, deleteProject } = useStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('进行中')
  const [error, setError] = useState('')

  const startCreate = () => {
    setEditing(null)
    setName('')
    setUrl('')
    setDescription('')
    setTags('')
    setStatus('进行中')
    setError('')
    setOpen(true)
  }

  const startEdit = (project: Project) => {
    setEditing(project)
    setName(project.name)
    setUrl(project.url)
    setDescription(project.description)
    setTags(project.tags.join(' '))
    setStatus(project.status)
    setError('')
    setOpen(true)
  }

  const submit = () => {
    if (!name.trim()) {
      setError('请填写项目名称')
      return
    }
    const payload = {
      name: name.trim(),
      url: url.trim(),
      description: description.trim(),
      tags: tags.split(/[,，\s]+/).map((t) => t.trim()).filter(Boolean),
      status,
    }
    if (editing) updateProject(editing.id, payload)
    else addProject(payload)
    setOpen(false)
  }

  return (
    <div>
      <div className='toolbar'>
        <span className='grid-meta'>把你的项目、写作与产品放在这里。</span>
        <button className='btn btn-primary' style={{ marginLeft: 'auto' }} onClick={startCreate}>
          <Icon name='plus' size={15} /> 添加项目
        </button>
      </div>

      {data.projects.length ? (
        <div className='project-grid'>
          {data.projects.map((project) => (
            <article className='project-card' key={project.id}>
              <div className='project-head'>
                <div className='project-name'>{project.name}</div>
                <span className={statusClass(project.status)}>{project.status}</span>
              </div>
              <p className='project-desc'>{project.description || '还没有描述，点编辑补上。'}</p>
              {project.tags.length ? (
                <div className='tag-list'>
                  {project.tags.map((tag) => (
                    <span className='tag' key={tag}>#{tag}</span>
                  ))}
                </div>
              ) : null}
              <div className='project-foot'>
                {project.url ? (
                  <a className='btn' href={project.url} target='_blank' rel='noreferrer noopener'>
                    <Icon name='external' size={14} /> 访问
                  </a>
                ) : null}
                <span style={{ marginLeft: 'auto' }} />
                <button className='act' title='编辑' onClick={() => startEdit(project)}>
                  <Icon name='edit' size={15} />
                </button>
                <button
                  className='act danger'
                  title='删除'
                  onClick={() => {
                    if (window.confirm('删除项目「' + project.name + '」？')) deleteProject(project.id)
                  }}
                >
                  <Icon name='trash' size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='layers' size={30} /></div>
          <div className='empty-title'>还没有项目</div>
          <div className='empty-text'>点击「添加项目」记录你的作品与进行中的事情。</div>
        </div>
      )}

      {open ? (
        <Modal
          title={editing ? '编辑项目' : '添加项目'}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className='btn' onClick={() => setOpen(false)}>取消</button>
              <button className='btn btn-primary' onClick={submit}>保存</button>
            </>
          }
        >
          <div className='field'>
            <label className='field-label'>项目名称</label>
            <input className='input' autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder='例如：Webside 个人主页' />
          </div>
          <div className='field-row'>
            <div className='field'>
              <label className='field-label'>状态</label>
              <select className='select' value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className='field'>
              <label className='field-label'>链接</label>
              <input className='input' value={url} onChange={(e) => setUrl(e.target.value)} placeholder='https://' />
            </div>
          </div>
          <div className='field'>
            <label className='field-label'>一句话介绍</label>
            <textarea className='textarea' style={{ minHeight: 88 }} value={description} onChange={(e) => setDescription(e.target.value)} placeholder='这个项目解决了什么问题？' />
          </div>
          <div className='field'>
            <label className='field-label'>标签</label>
            <input className='input' value={tags} onChange={(e) => setTags(e.target.value)} placeholder='用空格或逗号分隔' />
          </div>
          {error ? <div className='error-text'>{error}</div> : null}
        </Modal>
      ) : null}
    </div>
  )
}
