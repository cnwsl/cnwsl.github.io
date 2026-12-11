/* FC 游戏机：基于 jsnes（Apache-2.0）的网页版红白机 */
(function () {
  'use strict';

  var ROMS = [
    { id: 'lj65', name: '方块乱舞', file: 'roms/lj65_lj65.nes', desc: '俄罗斯方块类，FC 自由软件', note: '作者 Damian Yerrick，自由软件授权' },
    { id: 'croom', name: '记忆翻牌', file: 'roms/croom_croom.nes', desc: '配对记忆玩法，FC 自由软件', note: '作者 Damian Yerrick，GPL-3.0 并附二进制分发例外' },
    { id: 'coin', name: '金币考验', file: 'roms/AccuracyCoin_AccuracyCoin.nes', desc: '街机手感演示，MIT 授权', note: '作者 Chris Siebert，MIT 协议' }
  ]

  var screenEl = document.getElementById('screen')
  var romsEl = document.getElementById('roms')
  var tipEl = document.getElementById('tip')
  var fileInput = document.getElementById('file')
  var browser = null
  var current = null

  function toBinaryString(buffer) {
    var bytes = new Uint8Array(buffer)
    var out = ''
    var chunk = 0x8000
    for (var i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
    }
    return out
  }

  function say(text) {
    if (tipEl) tipEl.textContent = text
  }

  function stop() {
    if (browser) {
      try { browser.stop() } catch (e) {}
      try { browser.destroy() } catch (e) {}
      browser = null
    }
  }

  function start(data, label) {
    stop()
    screenEl.innerHTML = ''
    try {
      browser = new jsnes.Browser({
        container: screenEl,
        romData: data,
        onError: function (err) { say('运行出错：' + (err && err.message ? err.message : err)) }
      })
      browser.start()
      current = label
      say('正在运行「' + label + '」。方向键移动，X = A 键，Z = B 键，Enter 开始。')
      screenEl.focus()
    } catch (err) {
      say('这个卡带无法运行：' + (err && err.message ? err.message : err))
      browser = null
    }
    markActive(label)
  }

  function markActive(label) {
    var buttons = romsEl.querySelectorAll('.fc-cart')
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', buttons[i].getAttribute('data-label') === label)
    }
  }

  function loadRom(rom) {
    say('正在载入「' + rom.name + '」…')
    fetch(rom.file)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.arrayBuffer()
      })
      .then(function (buf) { start(toBinaryString(buf), rom.name) })
      .catch(function (err) { say('卡带载入失败：' + err.message) })
  }

  ROMS.forEach(function (rom) {
    var btn = document.createElement('button')
    btn.className = 'fc-cart'
    btn.type = 'button'
    btn.setAttribute('data-label', rom.name)
    var title = document.createElement('b')
    title.textContent = rom.name
    var sub = document.createElement('span')
    sub.textContent = rom.desc + ' · ' + rom.note
    btn.appendChild(title)
    btn.appendChild(sub)
    btn.addEventListener('click', function () { loadRom(rom) })
    romsEl.appendChild(btn)
  })

  document.getElementById('pickFile').addEventListener('click', function () { fileInput.click() })
  fileInput.addEventListener('change', function () {
    var file = fileInput.files && fileInput.files[0]
    if (!file) return
    var reader = new FileReader()
    reader.onload = function () {
      var bytes = new Uint8Array(reader.result)
      start(toBinaryString(reader.result), file.name)
    }
    reader.onerror = function () { say('读取文件失败') }
    reader.readAsArrayBuffer(file)
    fileInput.value = ''
  })

  // 屏幕按键：直接驱动手柄 1 号位
  var BTN = { A: 0, B: 1, SELECT: 2, START: 3, UP: 4, DOWN: 5, LEFT: 6, RIGHT: 7 }
  var padButtons = document.querySelectorAll('.pad-btn')
  for (var i = 0; i < padButtons.length; i++) {
    padButtons[i].addEventListener('pointerdown', function (event) {
      event.preventDefault()
      if (!browser) { say('先选一个卡带再开始游戏') ; return }
      var code = parseInt(this.getAttribute('data-btn'), 10)
      try { browser.nes.buttonDown(1, code) } catch (e) {}
    })
    padButtons[i].addEventListener('pointerup', function () {
      if (!browser) return
      var code = parseInt(this.getAttribute('data-btn'), 10)
      try { browser.nes.buttonUp(1, code) } catch (e) {}
    })
    padButtons[i].addEventListener('pointercancel', function () {
      if (!browser) return
      var code = parseInt(this.getAttribute('data-btn'), 10)
      try { browser.nes.buttonUp(1, code) } catch (e) {}
    })
  }

  say('选一个卡带开始游戏；手机可以直接用屏幕上的按键。')
})()