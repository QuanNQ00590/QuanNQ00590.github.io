(function () {
  "use strict";
  var I = "assets/images/";
  var A = "assets/audio/";
  var imageMap = {
    loadingBg: I + "LoadingScreenBackground.jpg",
    titleBg: I + "TittleScreenBackground.jpg",
    selectBg: I + "SelectLevelScreenBackground.jpg",
    gameplayBg: I + "GamePlayScreenBackground.jpg",
    black: I + "BlackScreen.png",
    progressTray: I + "LoadingScreen_ProgressBarTray.png",
    progressFill: I + "LoadingScreen_ProgressBarFillImage.png",
    start: I + "TittleScreen_StartButton.png",
    audioOn: I + "AudioButton.png",
    audioOff: I + "AudioMuteButton.png",
    back: I + "BackButton.png",
    restart: I + "RestartButton.png",
    hint: I + "HintButtonWithBadge.png",
    // Updated art direction: purple = completed, green = current unlocked.
    levelComplete: I + "SelectLevelScreen_UnlcokedButton.png",
    levelUnlocked: I + "SelectLevelScreen_CompletedLevelButton.png",
    levelLocked: I + "SelectLevelScreen_LockedButton.png",
    pagePrev: I + "SelectLevelScreen_PageNoDecreaseButton.png",
    pageNext: I + "SelectLevelScreen_IncreaseButton.png",
    pagePanel: I + "SelectLevelScreen_PageNoPanel.png",
    completePanel: I + "LevelCompletePanel.png",
    completeHome: I + "LevelCompletePanel_HomeButton.png",
    completeNext: I + "LevelCompletePanel_NextButton.png",
    completeRestart: I + "LevelCompletePanel_RetryButton.png",
    overPanel: I + "GameOverPanel.png",
    overHome: I + "GameOverPanel_HomeButton.png",
    overRetry: I + "GameOverPanel_RetryButton.png",
    emptyCell: I + "EmptyCellBlock.png",
    block0: I + "Block_1.png",
    block1: I + "Block_2.png",
    block2: I + "Block_3.png",
    block3: I + "Block_4.png",
    block4: I + "Block_5.png",
    block5: I + "Block_6.png",
    block6: I + "Block_7.png",
    block7: I + "Block_8.png"
  };
  var audioMap = {
    menuMusic: A + "pixel_tetrix_main_menu_music_v1.ogg",
    gameplayMusic: A + "pixel_tetrix_gameplay_music_v1.ogg",
    button: A + "pixel_tetrix_button_click.ogg",
    levelSelect: A + "pixel_tetrix_level_button_selected.ogg",
    pickup: A + "pixel_tetrix_piece_pickup.ogg",
    correct: A + "pixel_tetrix_correct_piece_placed.ogg",
    incorrect: A + "pixel_tetrix_incorrect_placement_return.ogg",
    hint: A + "pixel_tetrix_hint_activated.ogg",
    hintReveal: A + "pixel_tetrix_hint_position_revealed.ogg",
    warning: A + "pixel_tetrix_timer_warning.ogg",
    tick: A + "pixel_tetrix_final_countdown_tick.ogg",
    complete: A + "pixel_tetrix_level_complete.ogg",
    gameOver: A + "pixel_tetrix_game_over.ogg",
    score: A + "pixel_tetrix_score_increase.ogg",
    page: A + "pixel_tetrix_page_change.ogg",
    toggle: A + "pixel_tetrix_audio_toggle.ogg"
  };

  function AssetLoader() {
    this.images = {};
    this.total = Object.keys(imageMap).length;
    this.loaded = 0;
  }
  AssetLoader.prototype.load = function (onProgress) {
    var self = this;
    return Promise.all(Object.keys(imageMap).map(function (key) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () {
          self.images[key] = img;
          self.loaded += 1;
          if (onProgress) onProgress(self.loaded / self.total);
          resolve(img);
        };
        img.onerror = function () { reject(new Error("Missing image: " + imageMap[key])); };
        img.src = imageMap[key];
      });
    }));
  };
  AssetLoader.prototype.get = function (key) { return this.images[key]; };

  PTT.IMAGE_PATHS = imageMap;
  PTT.AUDIO_PATHS = audioMap;
  PTT.AssetLoader = AssetLoader;
}());
