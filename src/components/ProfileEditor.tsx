import { useState } from 'react'
import { useStore } from '../store/store'
import { Modal } from './Modal'

type Props = { onClose: () => void }

export function ProfileEditor({ onClose }: Props) {
  const { data, setProfile, addProfileLink, updateProfileLink, deleteProfileLink } = useStore()
  const [name, setName] = useState(data.profile.name)
  const [bio, setBio] = useState(data.profile.bio)
  const [emoji, setEmoji] = useState(data.profile.emoji)

  const save = () => {
    setProfile({ name: name.trim() || data.profile.name, bio: bio.trim(), emoji: emoji.trim() || '🌐' })
    onClose()
  }

  return (
    <Modal
      title='编辑资料'
      onClose={onClose}
      footer={
        <>
          <button className='btn' onClick={onClose}>取消</button>
          <button className='btn btn-primary' onClick={save}>保存</button>
        </>
      }
    >
      <div className='field-row'>
        <div className='field' style={{ flex: '0 0 96px' }}>
          <label className='field-label'>头像</label>
          <input
            className='input'
            value={emoji}
            maxLength={4}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder='🚀'
          />
        </div>
        <div className='field'>
          <label className='field-label'>名称</label>
          <input
            className='input'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='你的名字或昵称'
          />
        </div>
      </div>

      <div className='field'>
        <label className='field-label'>一句话介绍</label>
        <textarea
          className='textarea'
          style={{ minHeight: 70 }}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder='让别人一眼知道你是做什么的'
        />
      </div>

      <div className='field'>
        <label className='field-label'>常用链接</label>
        <div className='profile-links'>
          {data.profile.links.map((link) => (
            <div className='profile-link-row' key={link.id}>
              <input
                className='input'
                value={link.label}
                placeholder='名称'
                onChange={(e) => updateProfileLink(link.id, { label: e.target.value })}
              />
              <input
                className='input'
                value={link.url}
                placeholder='https://'
                onChange={(e) => updateProfileLink(link.id, { url: e.target.value })}
              />
              <button className='act danger' title='删除' onClick={() => deleteProfileLink(link.id)}>
                ✕
              </button>
            </div>
          ))}
          <button className='btn' onClick={addProfileLink}>
            + 添加链接
          </button>
        </div>
      </div>
    </Modal>
  )
}
