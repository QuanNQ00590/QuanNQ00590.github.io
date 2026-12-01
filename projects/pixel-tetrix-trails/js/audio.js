(function () {
  "use strict";
  function AudioManager(muted) {
    this.muted = !!muted;
    this.unlocked = false;
    this.music = null;
    this.musicKey = "";
    this.adMuted = false;
    this.adMusicWasPlaying = false;
    this.activeSfx = [];
    this.sfx = {};
    this.lastPlayed = {};
    var self = this;
    Object.keys(PTT.AUDIO_PATHS).forEach(function (key) {
      if (key === "menuMusic" || key === "gameplayMusic") return;
      var a = new Audio(PTT.AUDIO_PATHS[key]);
      a.preload = "auto";
      self.sfx[key] = a;
    });
  }
  AudioManager.prototype.unlock = function () { this.unlocked = true; };
  AudioManager.prototype.play = function (key, volume) {
    if (this.muted || this.adMuted || !this.unlocked || !this.sfx[key]) return;
    var now = Date.now(), cooldown = key === "score" ? 85 : (key === "button" ? 45 : 25);
    if (now - (this.lastPlayed[key] || 0) < cooldown) return;
    this.lastPlayed[key] = now;
    var source = this.sfx[key];
    var a = source.paused || source.ended ? source : source.cloneNode();
    a.volume = volume == null ? 0.72 : volume;
    a.currentTime = 0;
    var p = a.play();
    this.activeSfx.push(a);
    if(a.addEventListener){
      var manager=this;
      a.addEventListener("ended",function(){var index=manager.activeSfx.indexOf(a);if(index>=0)manager.activeSfx.splice(index,1);},{once:true});
    }
    if (p && p.catch) p.catch(function () {});
  };
  AudioManager.prototype.playMusic = function (key) {
    if (this.musicKey === key) {
      if (!this.muted && !this.adMuted && this.unlocked && this.music && this.music.paused) this.music.play().catch(function () {});
      return;
    }
    if (this.music) { this.music.pause(); this.music = null; }
    this.musicKey = key;
    if (!key) return;
    this.music = new Audio(PTT.AUDIO_PATHS[key]);
    this.music.loop = true;
    this.music.volume = key === "gameplayMusic" ? PTT.CONFIG.AUDIO.gameplayMusic : PTT.CONFIG.AUDIO.menuMusic;
    if (!this.muted && !this.adMuted && this.unlocked) this.music.play().catch(function () {});
  };
  AudioManager.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    if (this.music) {
      if (this.muted) this.music.pause();
      else if (this.unlocked && !this.adMuted) this.music.play().catch(function () {});
    }
  };
  AudioManager.prototype.pauseMusic = function () { if (this.music) this.music.pause(); };
  AudioManager.prototype.resumeMusic = function () {
    if (this.music && !this.muted && !this.adMuted && this.unlocked) this.music.play().catch(function () {});
  };
  AudioManager.prototype.beginAdMute = function () {
    if(this.adMuted)return;
    this.adMuted=true;
    this.adMusicWasPlaying=!!(this.music&&!this.music.paused);
    if(this.music)this.music.pause();
    for(var i=0;i<this.activeSfx.length;i+=1)try{this.activeSfx[i].pause();}catch(error){}
    this.activeSfx.length=0;
  };
  AudioManager.prototype.endAdMute = function () {
    if(!this.adMuted)return;
    this.adMuted=false;
    if(this.adMusicWasPlaying&&this.music&&!this.muted&&this.unlocked)this.music.play().catch(function(){});
    this.adMusicWasPlaying=false;
  };
  PTT.AudioManager = AudioManager;
}());
