(function () {
  "use strict";

  function AdAdapter() {
    this.ready=false;
    this.failed=false;
    this.pending=false;
    this.rewardCompleted=false;
    this.pendingType="";
    this.finishPending=null;
    this.readyWaiters=[];
    this.onPause=null;
    this.onResume=null;
    this.adMuted=false;
    var self=this;
    window.__PTT_GD_HANDLER=function(event){self.handleEvent(event||{});};
    var queued=window.__PTT_GD_EVENTS||[];
    for(var i=0;i<queued.length;i+=1)this.handleEvent(queued[i]);
    if(window.gdsdk&&typeof window.gdsdk.showAd==="function")this.markReady();
  }

  AdAdapter.prototype.setLifecycle=function(onPause,onResume){this.onPause=onPause;this.onResume=onResume;};
  AdAdapter.prototype.beginAd=function(){if(this.adMuted)return;this.adMuted=true;if(this.onPause)this.onPause();};
  AdAdapter.prototype.endAd=function(){if(!this.adMuted)return;this.adMuted=false;if(this.onResume)this.onResume();};
  AdAdapter.prototype.flushReady=function(value){
    var waiters=this.readyWaiters.splice(0);
    for(var i=0;i<waiters.length;i+=1)waiters[i](value);
  };
  AdAdapter.prototype.markReady=function(){
    if(this.ready)return;this.ready=true;this.failed=false;this.flushReady(true);
    if(window.gdsdk&&typeof window.gdsdk.preloadAd==="function"){
      try{Promise.resolve(window.gdsdk.preloadAd("rewarded")).catch(function(){});}catch(error){}
    }
  };
  AdAdapter.prototype.handleEvent=function(event){
    switch(event.name){
      case "SDK_READY":this.markReady();break;
      case "SDK_ERROR":this.failed=true;this.flushReady(false);if(this.finishPending)this.finishPending(false,"unavailable");this.endAd();break;
      case "SDK_GAME_PAUSE":this.beginAd();break;
      case "SDK_GAME_START":this.endAd();if(this.finishPending)this.finishPending(this.pendingType==="rewarded"?this.rewardCompleted:true,"complete");break;
      case "SDK_REWARDED_WATCH_COMPLETE":this.rewardCompleted=true;break;
      case "AD_ERROR":if(this.finishPending)this.finishPending(false,"unavailable");break;
    }
  };
  AdAdapter.prototype.waitUntilReady=function(timeoutMs){
    var self=this;if(this.ready)return Promise.resolve(true);if(this.failed)return Promise.resolve(false);
    return new Promise(function(resolve){
      var done=false,timer=setTimeout(function(){if(done)return;done=true;resolve(false);},timeoutMs);
      self.readyWaiters.push(function(value){if(done)return;done=true;clearTimeout(timer);resolve(value);});
    });
  };
  AdAdapter.prototype.request=function(type,timeoutMs,onStatus){
    var self=this;if(this.pending||!this.ready||!window.gdsdk||typeof window.gdsdk.showAd!=="function"){
      if(onStatus)onStatus("unavailable");return Promise.resolve(false);
    }
    this.pending=true;this.rewardCompleted=false;this.beginAd();if(onStatus)onStatus("playing");
    return new Promise(function(resolve){
      var settled=false;
      function finish(success,status){
        if(settled)return;settled=true;clearTimeout(timer);self.pending=false;self.pendingType="";self.finishPending=null;self.endAd();
        if(onStatus)onStatus(status||"complete");resolve(!!success);
      }
      self.pendingType=type;self.finishPending=finish;
      var timer=setTimeout(function(){finish(false,"timeout");},timeoutMs);
      try{
        var result=type==="rewarded"?window.gdsdk.showAd("rewarded"):window.gdsdk.showAd();
        Promise.resolve(result).then(function(){
          setTimeout(function(){finish(type==="rewarded"?self.rewardCompleted:true,"complete");},0);
        },function(){finish(false,"unavailable");});
      }catch(error){finish(false,"unavailable");}
    });
  };
  AdAdapter.prototype.startPreroll=function(timeoutMs){
    var self=this,started=performance.now();
    return this.waitUntilReady(timeoutMs).then(function(ready){
      if(!ready)return false;
      var remaining=Math.max(1,timeoutMs-(performance.now()-started));
      return self.request("interstitial",remaining);
    }).catch(function(){self.endAd();return false;});
  };
  AdAdapter.prototype.showInterstitial=function(){return this.request("interstitial",PTT.CONFIG.AD_TIMEOUT_MS);};
  AdAdapter.prototype.showRewarded=function(onStatus){return this.request("rewarded",PTT.CONFIG.AD_TIMEOUT_MS,onStatus);};

  PTT.AdAdapter=AdAdapter;
}());
