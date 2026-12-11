(function (global) {
  'use strict';

  function boot() {
    if (!global.MSGame || !global.MSAudio || !global.MSUI) {
      console.error('[扫雷] 模块加载失败，请检查文件引入顺序。');
      return;
    }
    var game = global.MSGame.createGame();
    var audio = global.MSAudio.createAudio();
    var ui = global.MSUI.createUI(game, audio);

    // 首次用户交互时解锁AudioContext（浏览器自动播放策略）
    function unlockOnce() {
      audio.unlock();
      document.removeEventListener('pointerdown', unlockOnce);
      document.removeEventListener('keydown', unlockOnce);
    }
    document.addEventListener('pointerdown', unlockOnce);
    document.addEventListener('keydown', unlockOnce);

    ui.init('beginner');

    // 暴露到全局便于调试
    global.__ms = { game: game, audio: audio, ui: ui };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : this);
