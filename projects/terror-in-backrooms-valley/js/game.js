(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const bg = $('#sceneBg');
  const loadingScreen = $('#loadingScreen');
  const bootLoadingFill = $('#bootLoadingFill');
  const bootLoadingText = $('#bootLoadingText');
  const titleScreen = $('#titleScreen');
  const gameScreen = $('#gameScreen');
  const hud = $('#hud');
  const portraitWrap = $('#portraitWrap');
  const portrait = $('#portrait');
  const speakerEl = $('#speaker');
  const textEl = $('#dialogueText');
  const choicesEl = $('#choices');
  const continueHint = $('#continueHint');
  const whisperEl = $('#whisper');
  const dangerTag = $('#dangerTag');
  const chapterLabel = $('#chapterLabel');
  const chapterTitle = $('#chapterTitle');
  const sanityFill = $('#sanityFill');
  const sanityText = $('#sanityText');
  const clueCount = $('#clueCount');
  const sigilCount = $('#sigilCount');
  const adCurtain = $('#adCurtain');
  const toastEl = $('#toast');

  const SAVE_KEY = 'terror_backrooms_valley_save_v1';
  const ENDING_KEY = 'terror_backrooms_valley_endings_v1';
  const DAILY_KEY = 'terror_backrooms_valley_daily_v1';
  const FX_KEY = 'terror_backrooms_valley_fx_v1';

  const ASSETS = {
    cover:'assets/cover.webp', motel:'assets/bg_motel.webp', backrooms:'assets/bg_backrooms.webp',
    tunnel:'assets/bg_tunnel.webp', valley:'assets/bg_valley.webp',
    mara:'assets/char_mara_clean.webp', warden:'assets/char_warden_clean.webp',
    hollow:'assets/char_hollow_clean.webp', child:'assets/char_child_clean.webp'
  };

  const CHAPTERS = {
    1:{title:'The Wrong Mile', subtitle:'There is no exit after midnight.'},
    2:{title:'Level Yellow', subtitle:'The valley has a basement.'},
    3:{title:'The Red Service', subtitle:'Every pipe carries a voice.'},
    4:{title:'The Flooded Valley', subtitle:'The sky is another ceiling.'},
    5:{title:'Room Zero', subtitle:'Every way out asks for a price.'},
    6:{title:'The Memory Ward', subtitle:'Some doors remember who opened them.'},
    7:{title:'The Last Mile', subtitle:'Home is the most dangerous imitation.'}
  };

  const CLUES = {
    key13:{name:'ROOM 13 KEY', text:'The brass key is stamped 13, but the motel has only twelve doors.'},
    receipt:{name:'1987 RECEIPT', text:'A motel receipt dated October 13, 1987 carries tonight’s date in fresh ink.'},
    map:{name:'MAINTENANCE MAP', text:'A hand-drawn map links the motel boiler room to corridors labeled LEVEL 0.'},
    tape:{name:'CASSETTE FRAGMENT', text:'A damaged recording repeats: “The valley copies what you remember.”'},
    bell:{name:'SILVER BELL', text:'The raincoat child says the bell can make one false doorway tell the truth.'},
    badge:{name:'WARDEN BADGE', text:'Gideon’s badge reads VALLEY FIRE WATCH — UNIT 0. The metal is always warm.'},
    photo:{name:'FAMILY PHOTO', text:'The woman in the photo has your eyes. Behind her stands the motel before the fire.'},
    code:{name:'ROOM ZERO CODE', text:'Four scratched digits: 1-3-0-0. Beneath them: “Only after the hum stops.”'},
    firelog:{name:'1987 FIRE LOG', text:'A responder named Gideon Vale pulled one unidentified child from Room 13. The child vanished from the hospital six hours later.'},
    wardtape:{name:'WARD TAPE', text:'A clinical voice calls the Backrooms a “memory pressure chamber” and warns that copies eventually seek an exit.'},
    plate:{name:'IMPOSSIBLE LICENSE PLATE', text:'Your car’s plate appears in a 1987 police photograph taken before you were born.'},
    hidden1:{name:'WALLPAPER SEAM', text:'Behind the wallpaper: dozens of names, each followed by the word RETURNED.'},
    hidden2:{name:'BACKWARDS SIGN', text:'A reversed EXIT sign becomes ENTER when viewed through a dead phone camera.'},
    hidden3:{name:'PIPE KNOCKS', text:'The pipe knocks are not random. They spell your name in Morse code.'},
    hidden4:{name:'BLACK WATER', text:'Your reflection in the flood moves half a second before you do.'},
    hidden5:{name:'THE FIFTH DOOR', text:'Room Zero is not a room. It is the memory you refuse to leave.'},
    hidden6:{name:'PATIENT 13', text:'The Memory Ward lists you as Patient 13. Admission date: October 13, 1987.'},
    hidden7:{name:'THE LAST MILE', text:'Every survivor remembers leaving. None of the cameras outside the valley ever show them arriving.'}
  };

  const ENDINGS = {
    home:{no:'01', title:'THE ROAD HOME', desc:'You leave with the truth intact but deny the valley the memory it needs to follow. Dawn feels real because it does not need you to believe in it.'},
    warden:{no:'02', title:'THE NEW WARDEN', desc:'You remain at Mile 13 and become the voice on the radio that turns strangers away. The valley keeps breathing, but the highway stays closed.'},
    loop:{no:'03', title:'CHECK-IN FOREVER', desc:'You choose the comforting version of home. The motel resets around you. Room 13 is ready, and your name is already in the ledger.'},
    hollow:{no:'04', title:'THE HOLLOW SUN', desc:'You refuse to surrender any memory. The Hollow learns your last private thought, steps into your shape, and finally discovers daylight.'}
  };

  const FX_DEFS = [
    ['grain','FILM GRAIN','Adds subtle analog noise to the scene.'],
    ['vignette','VIGNETTE','Darkens the edges for a claustrophobic frame.'],
    ['chroma','CHROMATIC ABERRATION','Adds red/blue separation during unstable moments.'],
    ['shake','SCREEN SHAKE','Camera impact during chases and shocks.'],
    ['flicker','LIGHT FLICKER','Random fluorescent power instability.'],
    ['whispers','HALLUCINATION WHISPERS','Low-sanity messages can appear on screen.'],
    ['stingers','JUMPSCARE STINGERS','Brief flashes and visual pulses on major scares.']
  ];

  const initialState = () => ({
    node:'intro1', chapter:1, sanity:100, clues:[], flags:{}, deaths:0, started:false,
    chapterStart:'intro1', clueRewardedChapters:[], lastSafeNode:'intro1', choicesMade:0
  });

  let state = initialState();
  let typing = false, typeTimer = null, fullText = '', currentNode = null;
  let paused = false, adPaused = false, adBusy = false, pendingReward = null;
  let gdReady = false, gdAdKind = null, gdRewardWatched = false, gdRewardPreloaded = false, gdInterstitialResolve = null;
  let audioOn = true, audio = null, ambienceTimer = null;
  let toastTimer = null, optionsReturnPause = false, transitionBusy = false;
  let fx = loadFx();

  function getDaily(){
    const blank={lastClaim:'',streak:0,sigils:0,lastRewardDate:'',lastRewardAmount:0,doubledDate:''};
    try{return {...blank,...JSON.parse(localStorage.getItem(DAILY_KEY)||'{}')}}catch{return blank}
  }
  function saveDaily(d){ localStorage.setItem(DAILY_KEY,JSON.stringify(d)); }
  function todayKey(){
    const d=new Date(), y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0');
    return `${y}-${m}-${day}`;
  }
  function daySerial(k){ if(!k)return NaN; const [y,m,d]=k.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/86400000); }
  function getSigils(){ return Math.max(0,Number(getDaily().sigils)||0); }
  function spendSigil(){
    const d=getDaily();
    if((d.sigils||0)<1) return false;
    d.sigils--; saveDaily(d); updateHud(); renderDaily(); return true;
  }

  function loadFx(){
    const defaults={grain:true,vignette:true,chroma:false,shake:true,flicker:true,whispers:true,stingers:true};
    try{return {...defaults,...JSON.parse(localStorage.getItem(FX_KEY)||'{}')}}catch{return defaults}
  }
  function saveFx(){ localStorage.setItem(FX_KEY,JSON.stringify(fx)); }
  function applyFx(){
    ['grain','vignette','chroma','shake','flicker','whispers'].forEach(k=>app.classList.toggle(`fx-${k}`,!!fx[k]));
    renderEffects();
  }

  const nodes = {
    intro1:{bg:'motel',speaker:'NARRATOR',text:'At 2:13 A.M., your GPS redraws the highway into a single gray line. Rain swallows the road behind you. Ahead, a red motel sign flickers beneath mountains that should not exist.',next:'introPhone'},
    introPhone:{bg:'motel',speaker:'NARRATOR',text:'Your phone rings from your own number. When you answer, a child whispers through static: “Don’t let it learn what home looks like.” The call log says the call happened thirty-nine years ago.',fx:'stinger',effects:{sanity:-3,flags:{heardCall:true}},next:'intro2'},
    intro2:{bg:'motel',speaker:'MARA',portrait:'mara',text:'“You saw the sign too, right?” The woman beneath the awning grips a flashlight with both hands. “Tell me you didn’t come from Mile 13.”',choices:[
      {label:'Tell her the truth.',hint:'Trust Mara',to:'maraTrust',effects:{flags:{trustMara:true},sanity:-2}},
      {label:'Say you are only lost.',hint:'Keep your distance',to:'maraCold',effects:{flags:{trustMara:false}}}
    ]},
    maraTrust:{bg:'motel',speaker:'MARA',portrait:'mara',text:'Mara exhales. “Then the road picked both of us.” She shows you a brass key. ROOM 13. “The manager gave me this, then walked into a wall.”',effects:{clue:'key13'},next:'warden1'},
    maraCold:{bg:'motel',speaker:'MARA',portrait:'mara',text:'Mara studies you for a long second. “Fine. Be lost.” She hides something brass in her pocket. Somewhere inside the motel, a desk bell rings by itself.',next:'warden1'},
    warden1:{bg:'motel',speaker:'GIDEON',portrait:'warden',text:'“Don’t answer the bell.” An older man steps from the rain. His jacket smells of smoke and wet pine. “Name’s Gideon. If you want sunrise, stay where the lights are warm.”',choices:[
      {label:'Follow Gideon into the lobby.',hint:'Safer route',to:'lobby1',class:'safe'},
      {label:'Inspect the parked car outside.',hint:'Risk / evidence',to:'car1',class:'danger',effects:{sanity:-8}}
    ]},
    car1:{bg:'motel',speaker:'NARRATOR',text:'The sedan’s engine is cold. On the passenger seat sits a receipt from this motel—dated 1987, printed with tonight’s date. In the rearview mirror, someone in a yellow raincoat stands directly behind you.',effects:{clue:'receipt'},next:'childFlash'},
    childFlash:{bg:'motel',speaker:'CHILD',portrait:'child',text:'“You’re late.”',fx:'stinger',choices:[
      {label:'Turn around.',hint:'Face it',to:'childGone',effects:{sanity:-12,flags:{sawChild:true}}},
      {label:'Keep watching the mirror.',hint:'Observe too long',to:'mirrorDeath',class:'danger'}
    ]},
    mirrorDeath:{bg:'motel',speaker:'NARRATOR',portrait:'hollow',text:'The reflection smiles before you do. Something long unfolds from the back seat.',fx:'stinger',death:{title:'THE MIRROR OPENED',text:'You kept looking after the reflection stopped being yours.'}},
    childGone:{bg:'motel',speaker:'NARRATOR',text:'No one is there. Only wet footprints leading through the motel wall. You run for the lobby.',next:'lobby1'},
    lobby1:{bg:'motel',speaker:'GIDEON',portrait:'warden',text:'The lobby clock has no hands. Gideon locks the door. “This place is a skin. Under it is the corridor. Under that… the valley.” He slides a hand-drawn maintenance map across the desk.',effects:{clue:'map'},next:'lobbyLedger'},
    lobbyLedger:{bg:'motel',speaker:'NARRATOR',text:'The guest ledger lies open to tonight. Your name is already written on line thirteen. The ink is dry. Beside it, the same handwriting has written: SECOND ARRIVAL.',fx:'chroma',effects:{sanity:-6,flags:{sawLedger:true}},next:'lobbyChoice'},
    lobbyChoice:{bg:'motel',speaker:'NARRATOR',text:'The lights dim. A low fluorescent hum rises from beneath the floorboards. A door marked BOILER ROOM clicks open.',choices:[
      {label:'Take Mara with you.',hint:'Companion path',to:'chapter2',effects:{flags:{maraWith:true}}},
      {label:'Ask Gideon to lead.',hint:'Warden path',to:'chapter2',effects:{flags:{gideonLead:true},clue:'badge'}}
    ]},

    chapter2:{chapter:2,transition:true,bg:'backrooms',speaker:'NARRATOR',text:'The boiler stairs descend farther than the motel is tall. Warm carpet replaces concrete. The air smells like wet paper. Fluorescent panels buzz in an endless yellow ceiling.',next:'yellow1'},
    yellow1:{bg:'backrooms',speaker:'MARA',portrait:'mara',condition:()=>state.flags.maraWith,text:'Mara whispers, “My brother Jonah vanished near this valley eleven years ago. Last week I got a voicemail from him. Same voice. Same age.”',effects:{flags:{heardMaraBrother:true}},next:'yellowFork',fallback:'yellowGideon'},
    yellowGideon:{bg:'backrooms',speaker:'GIDEON',portrait:'warden',text:'Gideon never looks at the intersecting halls. “Corners are how it edits distance. Pick a line and make the place change its mind before you change yours.”',next:'yellowFork'},
    yellowFork:{bg:'backrooms',speaker:'NARRATOR',text:'Three corridors branch ahead. Left: fresh footprints. Center: a red EXIT sign. Right: complete darkness—and a child humming a nursery rhyme.',choices:[
      {label:'Follow the footprints.',hint:'Evidence route',to:'footprints',effects:{sanity:-4}},
      {label:'Trust the EXIT sign.',hint:'Fast route',to:'exitTrap',class:'danger'},
      {label:'Follow the humming.',hint:'Unknown',to:'child2',effects:{flags:{followedChild:true}}}
    ]},
    footprints:{bg:'backrooms',speaker:'NARRATOR',text:'The prints end at a tape recorder embedded in the wall. A cracked cassette turns without batteries. The voice on it is yours: “This is not my first time here.”',effects:{clue:'tape',sanity:-9,flags:{heardOwnTape:true}},next:'hollowIntro'},
    exitTrap:{bg:'backrooms',speaker:'NARRATOR',text:'The EXIT door opens into the same corridor behind you. Again. Again. Again. Each loop is shorter. On the sixth, something is walking between your footsteps.',choices:[
      {label:'Close your eyes and count backward.',hint:'Break the pattern',to:'hollowIntro',effects:{sanity:-15,flags:{loopBroken:true}}},
      {label:'Run for the EXIT again.',hint:'Panic',to:'loopDeath',class:'danger'}
    ]},
    loopDeath:{bg:'backrooms',speaker:'NARRATOR',portrait:'hollow',text:'On the seventh loop, the corridor ends one step too early.',fx:'stinger',death:{title:'NO MORE CORRIDOR',text:'You ran out of hallway before it ran out of you.'}},
    child2:{bg:'backrooms',speaker:'CHILD',portrait:'child',text:'The raincoat child waits beside a dead vending machine. “The tall one can’t hear bells.” A small silver bell hangs from the child’s fingers.',choices:[
      {label:'Accept the bell.',hint:'Important clue',to:'hollowIntro',effects:{clue:'bell',flags:{hasBell:true}}},
      {label:'Refuse it.',hint:'Keep your hands empty',to:'hollowIntro',effects:{sanity:4}}
    ]},
    hollowIntro:{bg:'backrooms',speaker:'NARRATOR',text:'The fluorescent hum stops.',fx:'humstop',next:'hollow2'},
    hollow2:{bg:'backrooms',speaker:'NARRATOR',portrait:'hollow',text:'At the far end of the hall, a faceless figure unfolds from a doorway. Its arms drag across the carpet. It is not looking for you. It is listening for the memory of you.',danger:true,fx:'stinger',choices:[
      {label:'Ring the silver bell.',hint:'Requires the bell',to:'bellEscape',requires:()=>state.clues.includes('bell'),class:'safe'},
      {label:'Burn a Ward Sigil.',hint:'Daily reward protection',to:'sigilEscape',requires:()=>getSigils()>0,class:'sigil',effects:{useSigil:true}},
      {label:'Freeze beneath the dead light.',hint:'Stay silent',to:'freezeEscape',effects:{sanity:-12}},
      {label:'Run toward the red service door.',hint:'Very risky',to:'runEscape',class:'danger',effects:{sanity:-18}}
    ]},
    sigilEscape:{bg:'backrooms',speaker:'NARRATOR',text:'The sigil turns hot in your palm. For one impossible second every fluorescent tube points toward the same red door. You follow the only geometry that agrees with itself.',fx:'flash',effects:{sanity:6,flags:{usedSigilStory:true}},next:'chapter3'},
    bellEscape:{bg:'backrooms',speaker:'NARRATOR',text:'The bell makes no sound you can hear. The Hollow recoils anyway, bending backward until it disappears into the ceiling tiles. A red steel door appears where the wall was.',next:'chapter3'},
    freezeEscape:{bg:'backrooms',speaker:'NARRATOR',portrait:'hollow',text:'The Hollow passes close enough to fog your skin with cold. It turns toward a distant knock. You slip through a red steel door before the hum returns.',next:'chapter3'},
    runEscape:{bg:'backrooms',speaker:'NARRATOR',portrait:'hollow',text:'You sprint. The carpet bunches like skin beneath your shoes. Fingers brush your shoulder—then Gideon slams the red door between you and the thing.',condition:()=>state.flags.gideonLead,next:'chapter3',fallback:'runMara'},
    runMara:{bg:'backrooms',speaker:'MARA',portrait:'mara',text:'You sprint. The carpet bunches beneath your shoes. Mara yanks you through the red door one heartbeat before the Hollow reaches you.',next:'chapter3'},

    chapter3:{chapter:3,transition:true,bg:'tunnel',speaker:'NARRATOR',text:'Red emergency lights wash over pipes and standing water. The door seals behind you. From somewhere inside the walls, a voice whispers your childhood nickname.',next:'pipe1'},
    pipe1:{bg:'tunnel',speaker:'GIDEON',portrait:'warden',condition:()=>state.flags.gideonLead,text:'Gideon touches a pipe. “It memorizes us. Voices first. Faces later.” His sleeve slips back, revealing a burn shaped like the motel floor plan.',effects:{clue:'badge'},next:'pipeKnock',fallback:'pipeMara'},
    pipeMara:{bg:'tunnel',speaker:'MARA',portrait:'mara',text:'Mara stops beside a sweating pipe. From inside it comes Jonah’s voice: “Mara, I’m cold.” She raises her flashlight, but her hand is trembling.',next:'pipeKnock'},
    pipeKnock:{bg:'tunnel',speaker:'NARRATOR',text:'Three knocks travel through the pipe. Pause. One knock. Pause. Three. The pattern repeats until you realize it is spelling letters, not numbers.',fx:'flicker',choices:[
      {label:'Decode the knocks.',hint:'Stay and listen',to:'knockDecode',effects:{sanity:-7}},
      {label:'Keep moving.',hint:'Do not answer',to:'pipeChoice'}
    ]},
    knockDecode:{bg:'tunnel',speaker:'NARRATOR',text:'The knocks spell your full name. Then a second pattern begins: OPEN THE VALVE. You do not remember ever telling anyone here who you are.',effects:{flags:{decodedKnocks:true}},next:'pipeChoice'},
    pipeChoice:{bg:'tunnel',speaker:'NARRATOR',text:'A maintenance locker hangs open. Inside: an old family photograph and a keypad schematic marked ROOM ZERO.',choices:[
      {label:'Take the photograph.',hint:'Truth path',to:'photo1',effects:{clue:'photo',sanity:-10,flags:{knowsPhoto:true}}},
      {label:'Study the keypad schematic.',hint:'Escape path',to:'code1',effects:{clue:'code',flags:{knowsCode:true}}}
    ]},
    photo1:{bg:'tunnel',speaker:'NARRATOR',text:'The woman in the photo has your eyes. On the back, someone wrote: “YOU LEFT ONCE. IT KEPT THE REST.”',fx:'shake',next:'maraConfession'},
    code1:{bg:'tunnel',speaker:'NARRATOR',text:'The code is 1-3-0-0. Under it: “Only enter after the hum stops.” You memorize the warning.',next:'maraConfession'},
    maraConfession:{bg:'tunnel',speaker:'MARA',portrait:'mara',condition:()=>state.flags.maraWith,text:'Mara stares into the black water. “If Jonah is dead, I can survive that. What I can’t survive is letting this place wear him just because I want one more conversation.”',effects:{flags:{maraResolved:true}},next:'redChoice',fallback:'gideonWarning'},
    gideonWarning:{bg:'tunnel',speaker:'GIDEON',portrait:'warden',text:'Gideon checks the red corridor behind you. “The valley does not lie. Lying needs imagination. It gives you exactly what you remember, then waits for you to call it real.”',next:'redChoice'},
    redChoice:{bg:'tunnel',speaker:'NARRATOR',text:'The tunnel splits at a flooded junction. One passage carries warm air and motel music. The other slopes down toward black water and a distant yellow light.',choices:[
      {label:'Follow the motel music.',hint:'Comfort can be a trap',to:'musicTrap',effects:{sanity:5}},
      {label:'Descend toward the yellow light.',hint:'Face the valley',to:'chapter4',effects:{flags:{choseDepth:true}}}
    ]},
    musicTrap:{bg:'motel',speaker:'NARRATOR',text:'You step through a service door and enter the motel lobby. Dry. Warm. Sunrise glows beyond the windows. The desk clerk smiles with your face.',fx:'chroma',choices:[
      {label:'Walk outside into sunrise.',hint:'It feels real',to:'falseSun',class:'danger'},
      {label:'Ask what room you checked into.',hint:'Test the illusion',to:'breakMotel'}
    ]},
    falseSun:{bg:'motel',speaker:'NARRATOR',text:'The sun is fluorescent. The sky is wallpaper. When you look down, your shadow has too many arms.',fx:'stinger',death:{title:'FALSE MORNING',text:'The valley learned exactly what you wanted to see.'}},
    breakMotel:{bg:'motel',speaker:'NARRATOR',text:'“Thirteen,” the clerk says. The motel only has twelve rooms. The smile falters. You kick through the sunrise like painted glass and fall into black water.',effects:{sanity:-8,flags:{brokeIllusion:true}},next:'chapter4'},

    chapter4:{chapter:4,transition:true,bg:'valley',speaker:'NARRATOR',text:'You surface beneath a vast yellow sky. The valley stretches between impossible concrete pillars. Water covers the earth like a mirror. The motel hangs upside down in the clouds.',next:'valley1'},
    valley1:{bg:'valley',speaker:'CHILD',portrait:'child',text:'The raincoat child stands ankle-deep in the flood. “You keep calling this place a trap. It is a memory with nowhere else to go.”',choices:[
      {label:'Ask who the child is.',hint:'Truth',to:'childTruth'},
      {label:'Demand the way out.',hint:'Escape',to:'wayOut'}
    ]},
    childTruth:{bg:'valley',speaker:'CHILD',portrait:'child',text:'“I’m the part that stayed when you escaped.” The child raises its head. Beneath the hood is not a face, but the motel hallway reflected at impossible depth.',fx:'stinger',effects:{sanity:-15,flags:{knowsChild:true}},next:'childMemory'},
    childMemory:{bg:'valley',speaker:'CHILD',portrait:'child',text:'“You were small. There was fire. A man carried you out. You forgot me so you could keep living. The valley used what you dropped to build the Hollow.”',effects:{flags:{knowsFireHint:true}},next:'wayOut'},
    wayOut:{bg:'valley',speaker:'CHILD',portrait:'child',text:'“Room Zero opens when the humming stops. But the Hollow guards it. You can leave a memory behind… or leave someone.”',next:'valleyChoice'},
    valleyChoice:{bg:'valley',speaker:'NARRATOR',text:'Across the water, three paths rise: the motel door, a fire-watch tower, and a black doorway cut into empty air.',choices:[
      {label:'Choose the motel door.',hint:'Return to the beginning',to:'motelReturn'},
      {label:'Choose the fire-watch tower.',hint:'Gideon’s path',to:'towerReturn',requires:()=>state.clues.includes('badge')},
      {label:'Choose the black doorway.',hint:'Room Zero',to:'chapter5',class:'danger'}
    ]},
    motelReturn:{bg:'motel',speaker:'MARA',portrait:'mara',condition:()=>state.flags.maraWith,text:'Mara catches your wrist before you touch the motel door. “That isn’t outside. That’s the first page.” Her grip is real enough to hurt.',choices:[
      {label:'Believe Mara and turn away.',hint:'Continue to Room Zero',to:'chapter5',effects:{flags:{savedByMara:true}}},
      {label:'Open the door anyway.',hint:'Choose the comforting lie',to:'endingLoop',class:'danger'}
    ],fallback:'motelReturnAlone'},
    motelReturnAlone:{bg:'motel',speaker:'NARRATOR',text:'The motel door stands open. Warm light, clean sheets, a phone with signal. Every detail is exactly what you have been wishing for.',choices:[
      {label:'Reject it. Find Room Zero.',hint:'Reality should resist you',to:'chapter5',effects:{sanity:-4}},
      {label:'Step inside and lock the door.',hint:'End the nightmare',to:'endingLoop',class:'danger'}
    ]},
    towerReturn:{bg:'valley',speaker:'GIDEON',portrait:'warden',text:'Gideon waits at the tower. “Someone has to keep the breach from learning the highway again. I’ve done it long enough.” He offers you his warm metal badge.',choices:[
      {label:'Take his place as Warden.',hint:'Sacrifice ending',to:'endingWarden'},
      {label:'Refuse and go to Room Zero.',hint:'Continue',to:'chapter5',effects:{flags:{refusedWarden:true}}}
    ]},

    chapter5:{chapter:5,transition:true,bg:'tunnel',speaker:'NARRATOR',text:'The black doorway leads to a corridor narrower than a coffin. At its end waits a steel door labeled 0. Behind it, the fluorescent hum grows louder than thought.',next:'room0a'},
    room0a:{bg:'tunnel',speaker:'NARRATOR',text:'The keypad waits. Four digits. Your hands shake. Behind you, something drags one fingertip along the wall, slowly enough to count your breaths.',danger:true,choices:[
      {label:'Enter 1-3-0-0.',hint:'Requires Room Zero code',to:'room0open',requires:()=>state.clues.includes('code'),class:'safe'},
      {label:'Wait for the hum to stop.',hint:'Trust the warning',to:'humWait',class:'safe'},
      {label:'Force the door.',hint:'Desperate',to:'forceDoor',class:'danger'}
    ]},
    humWait:{bg:'tunnel',speaker:'NARRATOR',text:'You wait. Ten seconds. Twenty. The hum stops. In the silence, the keypad displays four digits by itself: 1 3 0 0.',effects:{flags:{waitedHum:true}},next:'room0open'},
    forceDoor:{bg:'tunnel',speaker:'NARRATOR',portrait:'hollow',text:'The steel bends inward like soft skin. Behind you, the Hollow’s footsteps stop pretending to be footsteps.',fx:'stinger',choices:[
      {label:'Ring the bell and enter.',hint:'Requires bell',to:'room0open',requires:()=>state.clues.includes('bell')},
      {label:'Burn a Ward Sigil against the lock.',hint:'Force one true doorway',to:'room0open',requires:()=>getSigils()>0,class:'sigil',effects:{useSigil:true,sanity:-3}},
      {label:'Keep forcing the door.',hint:'No time left',to:'room0ForceDeath',class:'danger'}
    ]},
    room0ForceDeath:{bg:'tunnel',speaker:'NARRATOR',portrait:'hollow',text:'The door finally opens. Not inward. It opens through you.',fx:'stinger',death:{title:'ROOM ZERO OPENED YOU',text:'Some doors do not need hinges when they know your shape.'}},
    room0open:{bg:'backrooms',speaker:'NARRATOR',text:'Room Zero is your childhood bedroom reconstructed inside the Backrooms. Every forgotten object is exactly where you left it. On the bed sits a cassette labeled HOME. In the closet hangs a smoke-blackened firefighter helmet.',next:'room0Choice'},
    room0Choice:{bg:'backrooms',speaker:'NARRATOR',text:'The bedroom feels less like a memory than evidence arranged for a trial.',choices:[
      {label:'Play the cassette marked HOME.',hint:'Hear your own testimony',to:'homeTape',class:'memory'},
      {label:'Search the firefighter helmet.',hint:'Recover the fire record',to:'fireHelmet',class:'memory'}
    ]},
    homeTape:{bg:'backrooms',speaker:'YOUR VOICE',text:'“If I ever come back here, do not trust the version of me that says it wants the truth. Truth is how it gets permission.” The recording pauses. Then your child voice says: “Gideon, don’t leave me.”',fx:'chroma',effects:{clue:'wardtape',sanity:-10,flags:{heardHomeTape:true}},next:'room0Truth'},
    fireHelmet:{bg:'backrooms',speaker:'NARRATOR',text:'Inside the helmet is a folded fire log. October 13, 1987. Gideon Vale carried one unidentified child from Room 13. The child vanished from the hospital before dawn.',effects:{clue:'firelog',sanity:-8,flags:{readFireLog:true}},next:'room0Truth'},
    room0Truth:{bg:'backrooms',speaker:'CHILD',portrait:'child',text:'The child sits on the floor where your bed used to be. “You did escape. Gideon saved your body. But you left the night itself here. The valley has spent thirty-nine years teaching that night how to walk.”',fx:'stinger',effects:{flags:{knowsOrigin:true}},next:'room0Hollow'},
    room0Hollow:{bg:'backrooms',speaker:'THE HOLLOW',portrait:'hollow',text:'For the first time, the Hollow speaks without a stolen voice. “I ONLY WANT THE PART OF YOU THAT KNOWS THE WAY OUT.” The bedroom walls buckle toward it.',danger:true,choices:[
      {label:'Give it a false memory of home.',hint:'Use the motel illusion against it',to:'falseMemory',requires:()=>state.flags.brokeIllusion || state.flags.sawLedger,class:'safe'},
      {label:'Ring the bell and name what it is.',hint:'Requires bell',to:'nameHollow',requires:()=>state.clues.includes('bell'),class:'safe'},
      {label:'Run through the childhood closet.',hint:'There is another corridor behind it',to:'chapter6',effects:{sanity:-14}},
      {label:'Tell it exactly where home is.',hint:'It sounds almost merciful',to:'hollowEarly',class:'danger'}
    ]},
    falseMemory:{bg:'motel',speaker:'NARRATOR',text:'You picture the fake sunrise, the impossible Room 13, the lobby clock without hands. The Hollow lunges into the lie and tears open a corridor behind itself.',effects:{flags:{fooledHollow:true},sanity:5},next:'chapter6'},
    nameHollow:{bg:'backrooms',speaker:'NARRATOR',text:'The bell trembles. “You are the memory I abandoned.” The Hollow folds inward as if the sentence has corners. Behind it appears a hospital corridor that never existed.',effects:{flags:{namedHollow:true},sanity:8},next:'chapter6'},
    hollowEarly:{bg:'backrooms',speaker:'THE HOLLOW',portrait:'hollow',text:'You describe your street, your front door, the exact sound of the lock. The Hollow listens with perfect attention. Then it smiles with a face it did not have one second ago.',fx:'stinger',death:{title:'YOU GAVE IT DIRECTIONS',text:'The Hollow did not need your body. It needed an address.'}},

    chapter6:{chapter:6,transition:true,bg:'backrooms',speaker:'NARRATOR',text:'Beyond Room Zero is a hospital corridor built from motel wallpaper and fluorescent ceiling tiles. Every door has your name on it. The signs call this place THE MEMORY WARD.',next:'ward1'},
    ward1:{bg:'backrooms',speaker:'NARRATOR',text:'Through the first door you see yourself asleep in a hospital bed in 1987. Through the second, you are driving toward Mile 13 tonight. Through the third, you are already home, telling no one what happened.',effects:{clue:'plate'},next:'wardBranch'},
    wardBranch:{bg:'backrooms',speaker:'NARRATOR',text:'A voice calls your name from two rooms at once.',choices:[
      {label:'Follow Mara’s voice.',hint:'Companion memory',to:'maraDouble',requires:()=>state.flags.maraWith},
      {label:'Follow Gideon’s voice.',hint:'The rescuer remembers',to:'gideonSecret',requires:()=>state.flags.gideonLead || state.clues.includes('badge')},
      {label:'Follow the child’s humming.',hint:'The oldest memory',to:'childWard'}
    ]},
    maraDouble:{bg:'backrooms',speaker:'NARRATOR',portrait:'mara',text:'Two Maras stand under the same dead light. One is soaked from the motel rain. The other is completely dry. Both say, “Don’t let her make you choose.”',fx:'chroma',choices:[
      {label:'Ask what happened to Jonah.',hint:'You heard her confession',to:'maraReal',requires:()=>state.flags.heardMaraBrother,class:'safe'},
      {label:'Give the Room 13 key to the wet Mara.',hint:'The key came from her',to:'maraReal',requires:()=>state.clues.includes('key13'),class:'safe'},
      {label:'Listen for which one breathes.',hint:'Slow, dangerous test',to:'maraBreath',effects:{sanity:-10}},
      {label:'Choose the dry Mara.',hint:'She looks calmer',to:'maraCopyDeath',class:'danger'}
    ]},
    maraBreath:{bg:'backrooms',speaker:'NARRATOR',text:'The wet Mara’s breath catches when the pipes knock. The dry one never inhales. You pull the real Mara away just as the copy opens its mouth too wide.',fx:'stinger',effects:{flags:{savedMara:true}},next:'wardCommon'},
    maraReal:{bg:'backrooms',speaker:'MARA',portrait:'mara',text:'The copy answers with Jonah’s exact voice. The real Mara flinches before it finishes the first word. “That,” she says, “is not my brother.” Together you lock the copy behind a door with no handle.',effects:{flags:{savedMara:true},sanity:5},next:'wardCommon'},
    maraCopyDeath:{bg:'backrooms',speaker:'MARA?',portrait:'hollow',text:'The dry Mara takes your hand. Her fingers keep lengthening after they should have stopped.',fx:'stinger',death:{title:'THE COPY KNEW WHAT YOU WANTED',text:'It only had to look less afraid than the real person.'}},
    gideonSecret:{bg:'backrooms',speaker:'GIDEON',portrait:'warden',text:'Gideon stands beside the 1987 hospital bed. “I carried you out of Room 13. I watched you forget the fire before sunrise. Then every thirteen years, the road brought me back here.”',effects:{flags:{gideonConfessed:true},clue:'firelog'},next:'gideonChoice'},
    gideonChoice:{bg:'backrooms',speaker:'GIDEON',portrait:'warden',text:'“The badge never made me Warden. Staying did.” He looks suddenly older. “I kept thinking containment was the same thing as fixing what happened.”',choices:[
      {label:'Tell him he can leave with you.',hint:'Break the ritual',to:'wardCommon',effects:{flags:{freeGideon:true},sanity:4}},
      {label:'Ask him to hold the Hollow one last time.',hint:'Buy time',to:'wardCommon',effects:{flags:{gideonHolds:true},sanity:-4}}
    ]},
    childWard:{bg:'backrooms',speaker:'CHILD',portrait:'child',text:'The child leads you to a room containing nothing but a small yellow raincoat hanging from a nail. “You keep calling me a ghost because ‘memory’ sounds too much like responsibility.”',choices:[
      {label:'Take the child’s hand.',hint:'Accept what you abandoned',to:'childAccepted',class:'memory'},
      {label:'Ask the child to stay behind.',hint:'Keep the past contained',to:'childLeft',effects:{sanity:-9}}
    ]},
    childAccepted:{bg:'backrooms',speaker:'NARRATOR',portrait:'child',text:'The small hand is warm. The corridor stops changing for the first time. Somewhere far away, the Hollow screams in your adult voice.',fx:'flash',effects:{flags:{acceptedChild:true},sanity:12},next:'wardCommon'},
    childLeft:{bg:'backrooms',speaker:'CHILD',portrait:'child',text:'“That is what you said last time.” The child does not follow. The doors begin multiplying behind you.',effects:{flags:{leftChild:true}},next:'wardCommon'},
    wardCommon:{bg:'backrooms',speaker:'NARRATOR',text:'At the end of the ward is a security monitor showing the highway outside Mile 13. Your car is on the screen. The timestamp is 1987. The license plate is yours.',fx:'chroma',effects:{clue:'wardtape'},next:'wardMonitor'},
    wardMonitor:{bg:'backrooms',speaker:'NARRATOR',text:'A typed note beneath the monitor reads: COPIES DO NOT KNOW THEY ARE COPIES UNTIL THEY SEE THE ORIGINAL LEAVE.',choices:[
      {label:'Accept that you might be the copy.',hint:'Identity is not evidence',to:'copyAcceptance',class:'memory'},
      {label:'Reject the note as another manipulation.',hint:'Trust your lived memory',to:'selfTrust'}
    ]},
    copyAcceptance:{bg:'backrooms',speaker:'NARRATOR',text:'The thought should destroy you. Instead it makes the hallway simpler. Original or copy, the fear is yours. The choices are yours. The valley does not get to define personhood by chronology.',effects:{flags:{acceptsPossibility:true},sanity:10},next:'chapter7'},
    selfTrust:{bg:'backrooms',speaker:'NARRATOR',text:'You tear the note in half. Maybe it is true. Maybe it is bait. Either way, a life is more than the first version of a memory.',effects:{flags:{trustsSelf:true},sanity:4},next:'chapter7'},

    chapter7:{chapter:7,transition:true,bg:'valley',speaker:'NARRATOR',text:'The ward doors open onto wet asphalt. Mile 13 stretches through the impossible valley. Ahead is your car. Beyond it, a pale sunrise. Behind you, the motel sign comes alive one letter at a time.',next:'lastMile1'},
    lastMile1:{bg:'valley',speaker:'NARRATOR',text:'Your phone has signal. Twelve missed calls. One new voicemail from your own number says, “If you can hear me, one of us made it out.” The message was recorded one minute from now.',fx:'flicker',next:'lastCompanion'},
    lastCompanion:{bg:'valley',speaker:'MARA',portrait:'mara',condition:()=>state.flags.maraWith && state.flags.savedMara,text:'Mara stands beside your car. “I don’t need Jonah to be alive in there. I need to be alive out here.” She opens the passenger door. “So choose something real.”',effects:{flags:{maraReady:true}},next:'lastGideon',fallback:'lastGideon'},
    lastGideon:{bg:'valley',speaker:'GIDEON',portrait:'warden',condition:()=>state.flags.gideonLead || state.clues.includes('badge'),text:'Gideon’s radio crackles. “Once you cross the mile marker, the valley will ask for one last memory. Give it the wrong one, or give it yourself.”',next:'lastChild',fallback:'lastChild'},
    lastChild:{bg:'valley',speaker:'CHILD',portrait:'child',condition:()=>state.flags.acceptedChild,text:'The child is no longer wearing the hood. You still cannot see the face clearly, but it feels like looking at an old photograph you finally understand. “Don’t forget me again.”',next:'finalChoice',fallback:'finalChoice'},
    finalChoice:{bg:'valley',speaker:'NARRATOR',text:'At the Mile 13 marker, the Hollow rises behind the motel. It has your height now. Your posture. Your voice. The sunrise waits beyond the line, perfectly still.',danger:true,fx:'stinger',choices:[
      {label:'Give the valley the false motel sunrise, then drive.',hint:'Escape without giving it home',to:'endingHome',class:'safe'},
      {label:'Stay at Mile 13 and become the Warden.',hint:'Seal the road from inside',to:'endingWarden',requires:()=>state.clues.includes('badge') || state.flags.gideonConfessed || state.flags.refusedWarden},
      {label:'Turn back and save every voice still inside.',hint:'No one gets left behind',to:'endingLoop',class:'danger'},
      {label:'Keep every memory. Let the Hollow follow.',hint:'Truth at any cost',to:'hollowEnding',class:'danger'}
    ]},

    endingHome:{ending:'home'}, endingWarden:{ending:'warden'}, endingLoop:{ending:'loop'}, hollowEnding:{ending:'hollow'}
  };

  function preload(){
    const sources=[...new Set(Object.values(ASSETS))];
    let done=0;
    const update=()=>{
      done++;
      if(bootLoadingFill) bootLoadingFill.style.width=`${Math.round((done/sources.length)*72)}%`;
    };
    return Promise.all(sources.map(src=>new Promise(resolve=>{
      const i=new Image(); let settled=false;
      const finish=()=>{ if(settled)return; settled=true; update(); resolve(); };
      i.onload=finish; i.onerror=finish; i.src=src;
      if(i.complete) finish();
    })));
  }

  function waitForGdSdk(maxMs=8000){
    return new Promise(resolve=>{
      const started=Date.now();
      const check=()=>{
        const sdk=getGdSdk();
        if(sdk){ gdReady=true; resolve(sdk); return; }
        if(Date.now()-started>=maxMs){ resolve(null); return; }
        setTimeout(check,100);
      };
      check();
    });
  }

  async function bootGame(){
    loadingScreen?.classList.remove('hidden');
    titleScreen.classList.add('hidden');
    if(bootLoadingFill) bootLoadingFill.style.width='4%';
    if(bootLoadingText) bootLoadingText.textContent='LOADING THE VALLEY...';

    await preload();
    if(bootLoadingFill) bootLoadingFill.style.width='78%';
    if(bootLoadingText) bootLoadingText.textContent='CONNECTING TRANSMISSION...';

    const sdk=await waitForGdSdk(8000);
    if(sdk){
      if(bootLoadingFill) bootLoadingFill.style.width='92%';
      if(bootLoadingText) bootLoadingText.textContent='OPENING TRANSMISSION...';
      await showInterstitial('initial-loader-preroll');
    } else {
      console.warn('GameDistribution SDK unavailable during initial preroll window; continuing to menu.');
    }

    if(bootLoadingFill) bootLoadingFill.style.width='100%';
    if(bootLoadingText) bootLoadingText.textContent='ENTERING BACKROOMS VALLEY...';
    await new Promise(r=>setTimeout(r,180));
    loadingScreen?.classList.add('hidden');
    titleScreen.classList.remove('hidden');
  }
  function loadEndings(){ try{return JSON.parse(localStorage.getItem(ENDING_KEY)||'[]')}catch{return[]} }
  function saveEndings(arr){ localStorage.setItem(ENDING_KEY,JSON.stringify([...new Set(arr)])); }
  function hasSave(){ return !!localStorage.getItem(SAVE_KEY); }
  function saveGame(){ if(state.started) localStorage.setItem(SAVE_KEY,JSON.stringify(state)); }
  function loadGame(){
    try{
      const s=JSON.parse(localStorage.getItem(SAVE_KEY));
      if(s){ state={...initialState(),...s,flags:{...(s.flags||{})},clues:Array.isArray(s.clues)?s.clues:[],clueRewardedChapters:Array.isArray(s.clueRewardedChapters)?s.clueRewardedChapters:[]}; return true; }
    }catch(e){ console.warn('Save load failed',e); }
    return false;
  }

  function updateMenu(){
    $('#continueBtn').classList.toggle('hidden',!hasSave());
    $('#endingCount').textContent=`${loadEndings().length}/4`;
    $('#dailyBadge').classList.toggle('hidden',getDaily().lastClaim===todayKey());
  }

  function setBg(name){
    const src=ASSETS[name]||ASSETS.motel;
    if(bg.dataset.current===src) return;
    app.classList.add('scene-fade');
    setTimeout(()=>{ bg.style.backgroundImage=`url('${src}')`; bg.dataset.current=src; app.classList.remove('scene-fade'); },160);
  }

  function setPortrait(name){
    if(!name){ portraitWrap.classList.add('hidden'); portrait.removeAttribute('src'); return; }
    portrait.src=ASSETS[name];
    portrait.alt=name==='mara'?'Mara':name==='warden'?'Gideon':name==='hollow'?'The Hollow':'The raincoat child';
    portraitWrap.classList.remove('hidden');
  }

  function updateHud(){
    const ch=CHAPTERS[state.chapter]||CHAPTERS[1];
    chapterLabel.textContent=String(state.chapter).padStart(2,'0');
    chapterTitle.textContent=ch.title;
    state.sanity=Math.max(0,Math.min(100,Number(state.sanity)||0));
    sanityText.textContent=Math.round(state.sanity);
    sanityFill.style.width=`${state.sanity}%`;
    sanityFill.style.background=state.sanity<30?'#d4574f':state.sanity<60?'#d9a74a':'#d7dc72';
    clueCount.textContent=state.clues.length;
    sigilCount.textContent=getSigils();
    app.classList.toggle('sanity-low',state.sanity<60 && state.sanity>=30);
    app.classList.toggle('sanity-critical',state.sanity<30);
    $('#sanityRewardBtn').disabled=state.sanity>=95;
    $('#clueRewardBtn').disabled=state.clueRewardedChapters.includes(state.chapter);
    $('#sigilHealBtn').disabled=state.sanity>=95 || getSigils()<1;
  }

  function addClue(id){
    if(id && CLUES[id] && !state.clues.includes(id)){
      state.clues.push(id); toast(`CLUE FOUND: ${CLUES[id].name}`); sfx('clue');
    }
  }

  function applyEffects(effects={}){
    if(typeof effects.sanity==='number') state.sanity+=effects.sanity;
    if(effects.clue) addClue(effects.clue);
    if(effects.flags) Object.assign(state.flags,effects.flags);
    if(effects.useSigil && !spendSigil()) toast('NO WARD SIGILS AVAILABLE');
    updateHud();
  }

  function resolveNode(id){
    let n=nodes[id], guard=0;
    while(n && n.condition && !n.condition() && guard++<12){ id=n.fallback||n.next; n=nodes[id]; }
    return {id,n};
  }

  function go(id,opts={}){
    if((paused && !opts.allowPaused) || adPaused) return;
    finishTyping(true);
    const r=resolveNode(id); id=r.id; const n=r.n;
    if(!n){ console.error('Missing story node:',id); return; }
    state.node=id; currentNode=n;
    if(n.chapter && n.chapter!==state.chapter){ state.chapter=n.chapter; state.chapterStart=id; state.lastSafeNode=id; }
    if(n.effects && !opts.skipEffects) applyEffects(n.effects);
    if(n.transition) showChapterTransition(n,()=>renderNode(id,n)); else renderNode(id,n);
    saveGame();
  }

  function renderNode(id,n){
    if(n.ending){ finishEnding(n.ending); return; }
    setBg(n.bg||'motel'); setPortrait(n.portrait||null);
    speakerEl.textContent=n.speaker||'NARRATOR';
    dangerTag.classList.toggle('hidden',!n.danger);
    whisperEl.classList.add('hidden');
    if(fx.whispers && state.sanity<40 && Math.random()<.52){
      const pool=['you have been here before','the door remembers you','do not trust the sunlight','it is wearing your voice','original is only a word','someone already drove home'];
      whisperEl.textContent=pool[Math.floor(Math.random()*pool.length)]; whisperEl.classList.remove('hidden');
    }
    runFx(n.fx);
    choicesEl.innerHTML=''; continueHint.classList.add('hidden');
    typeText(n.text||'',()=>{
      if(n.death){ setTimeout(()=>showDeath(n.death),350); return; }
      if(n.choices) showChoices(n.choices); else if(n.next) continueHint.classList.remove('hidden');
    });
  }

  function typeText(text,done){
    fullText=text; textEl.textContent=''; typing=true; clearInterval(typeTimer);
    let i=0; const speed=Math.max(14,Math.min(27,900/Math.max(1,text.length)));
    typeTimer=setInterval(()=>{
      if(paused||adPaused) return;
      textEl.textContent=text.slice(0,++i);
      if(i%5===0) sfx('tick');
      if(i>=text.length){ clearInterval(typeTimer); typing=false; const cb=typeText.done; typeText.done=null; cb?.(); }
    },speed);
    typeText.done=done;
  }

  function finishTyping(silent=false){
    if(!typing) return false;
    clearInterval(typeTimer); textEl.textContent=fullText; typing=false;
    const done=typeText.done; typeText.done=null;
    if(!silent) done?.();
    return true;
  }

  function showChoices(arr){
    choicesEl.innerHTML=''; continueHint.classList.add('hidden');
    const visible=arr.filter(c=>!c.requires || c.requires());
    if(!visible.length){ console.error('No valid choices at',state.node); toast('THE VALLEY HAS NO VALID PATH — RESTART CHAPTER'); return; }
    visible.forEach((c,i)=>{
      const b=document.createElement('button'); b.className=`choice-btn ${c.class||''}`;
      b.innerHTML=`<span>${String(i+1).padStart(2,'0')} — ${c.hint||'CHOOSE'}</span>${c.label}`;
      b.onclick=()=>{
        if(paused||adPaused) return;
        if(c.effects) applyEffects(c.effects);
        state.choicesMade=(state.choicesMade||0)+1; state.lastSafeNode=state.node; saveGame(); go(c.to);
      };
      choicesEl.appendChild(b);
    });
  }

  function advance(){
    if(paused||adPaused||!currentNode) return;
    if(finishTyping()) return;
    if(currentNode.choices || currentNode.death || currentNode.ending) return;
    if(currentNode.next) go(currentNode.next);
  }

  function showChapterTransition(n,after){
    const ch=n.chapter, card=$('#chapterCard'), nextBtn=$('#nextChapterBtn');
    transitionBusy=true; paused=true;
    $('#cardChapterNo').textContent=`CHAPTER ${ch}`;
    $('#cardChapterTitle').textContent=CHAPTERS[ch].title;
    $('#cardChapterSubtitle').textContent=CHAPTERS[ch].subtitle;
    nextBtn.textContent=ch>1?'NEXT CHAPTER':'START CHAPTER';
    card.classList.remove('hidden'); sfx('chapter');

    // GD midroll requirement: request the ad only after explicit user input
    // on a non-gameplay Next button, between story sessions.
    nextBtn.onclick=async()=>{
      if(adBusy) return;
      nextBtn.disabled=true;
      if(ch>1) await showInterstitial('chapter-next-'+ch);
      card.classList.add('hidden');
      transitionBusy=false; paused=false; nextBtn.disabled=false; nextBtn.onclick=null;
      after();
    };
  }

  function showDeath(info){
    paused=true; state.deaths++; saveGame();
    $('#deathTitle').textContent=info.title; $('#deathText').textContent=info.text; $('#deathScreen').classList.remove('hidden'); sfx('death');
  }

  function finishEnding(id){
    paused=true;
    const e=ENDINGS[id]; if(!e){console.error('Unknown ending',id);return;}
    const got=loadEndings(); if(!got.includes(id)){got.push(id);saveEndings(got)}
    localStorage.removeItem(SAVE_KEY);
    $('#endingBadge').textContent=e.no; $('#endingTitle').textContent=e.title; $('#endingText').textContent=e.desc;
    $('#endingStats').innerHTML=`<span class="stat-pill">SANITY ${Math.round(state.sanity)}</span><span class="stat-pill">CLUES ${state.clues.length}/${Object.keys(CLUES).length}</span><span class="stat-pill">CHOICES ${state.choicesMade||0}</span><span class="stat-pill">DEATHS ${state.deaths}</span>`;
    // Do not auto-trigger an ad on arrival. GD midrolls are requested from PLAY AGAIN / MAIN MENU below.
    $('#endingScreen').classList.remove('hidden'); updateMenu(); sfx('ending');
  }

  function startNew(){
    state=initialState(); state.started=true; localStorage.setItem(SAVE_KEY,JSON.stringify(state));
    titleScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); hud.classList.remove('hidden');
    paused=false; ensureAudio(); updateHud(); go('intro1');
  }

  function continueGame(){
    if(!loadGame()){startNew();return}
    state.started=true; titleScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); hud.classList.remove('hidden');
    paused=false; ensureAudio(); updateHud(); go(state.node,{skipEffects:true});
  }

  function hideAllModals(){ ['#deathScreen','#endingScreen','#pauseScreen','#clueScreen','#dailyScreen','#optionsScreen','#endingsGallery'].forEach(s=>$(s).classList.add('hidden')); }
  function toMenu(){
    finishTyping(true); paused=false; adPaused=false; hideAllModals(); gameScreen.classList.add('hidden'); hud.classList.add('hidden'); titleScreen.classList.remove('hidden');
    setPortrait(null); setBg('cover'); currentNode=null; updateMenu(); renderDaily();
  }

  function pauseGame(){ if(paused||adPaused||transitionBusy) return; paused=true; $('#pauseScreen').classList.remove('hidden'); }
  function resumeGame(){ paused=false; $('#pauseScreen').classList.add('hidden'); }

  function openClues(){ if(paused||adPaused)return; paused=true; renderClues(); $('#clueScreen').classList.remove('hidden'); }
  function closeClues(){ $('#clueScreen').classList.add('hidden'); paused=false; }
  function renderClues(){
    const list=$('#clueList');
    list.innerHTML=state.clues.length?state.clues.map(id=>CLUES[id]?`<div class="clue-entry"><strong>${CLUES[id].name}</strong><p>${CLUES[id].text}</p></div>`:'').join(''):'<div class="empty-log">No evidence recorded yet.</div>';
    $('#clueRewardBtn').disabled=state.clueRewardedChapters.includes(state.chapter);
  }

  function showEndingsGallery(){
    const got=loadEndings();
    $('#endingGrid').innerHTML=Object.entries(ENDINGS).map(([id,e])=>`<div class="ending-tile ${got.includes(id)?'':'locked'}"><span class="eyebrow">ENDING ${e.no}</span><strong>${got.includes(id)?e.title:'???'}</strong><p>${got.includes(id)?e.desc:'Reach this ending to reveal it.'}</p></div>`).join('');
    $('#endingsGallery').classList.remove('hidden');
  }

  function rewardSecondChance(){
    showRewarded('second-chance',()=>{
      $('#deathScreen').classList.add('hidden'); paused=false; state.sanity=Math.max(48,state.sanity); updateHud(); toast('SECOND CHANCE GRANTED'); go(state.lastSafeNode||state.chapterStart||'intro1');
    });
  }
  function rewardSanity(){
    showRewarded('sanity-recovery',()=>{ state.sanity=Math.min(100,state.sanity+30); updateHud(); saveGame(); toast('+30 SANITY'); });
  }
  function rewardClue(){
    const id=`hidden${Math.min(7,Math.max(1,state.chapter))}`;
    if(state.clueRewardedChapters.includes(state.chapter)){toast('BONUS CLUE ALREADY CLAIMED THIS CHAPTER');return}
    showRewarded(`hidden-clue-ch${state.chapter}`,()=>{ state.clueRewardedChapters.push(state.chapter); addClue(id); renderClues(); saveGame(); });
  }
  function sigilHeal(){
    if(state.sanity>=95){toast('SANITY IS ALREADY STABLE');return}
    if(!spendSigil()){toast('CLAIM A DAILY REWARD TO GET WARD SIGILS');return}
    state.sanity=Math.min(100,state.sanity+20); updateHud(); saveGame(); toast('WARD SIGIL USED — +20 SANITY'); sfx('clue');
  }

  function renderDaily(){
    const d=getDaily(), today=todayKey(), claimed=d.lastClaim===today;
    let projected=d.streak||0;
    if(!claimed){ const diff=daySerial(today)-daySerial(d.lastClaim); projected=diff===1?(d.streak||0)+1:1; }
    const cycle=Math.max(1,((projected-1)%7)+1); const rewards=[1,1,2,2,3,3,4];
    $('#dailyTrack').innerHTML=rewards.map((r,i)=>`<div class="daily-day ${i+1===cycle?'current':''} ${claimed && i+1===cycle?'claimed':''}"><span class="day-no">DAY ${i+1}</span><strong>◆ ${r}</strong><span class="day-label">SIGIL${r>1?'S':''}</span></div>`).join('');
    $('#dailyStreak').textContent=`${d.streak||0} day${d.streak===1?'':'s'}`;
    $('#claimDailyBtn').disabled=claimed; $('#claimDailyBtn').textContent=claimed?'CLAIMED TODAY':`CLAIM TODAY — ${rewards[cycle-1]} SIGIL${rewards[cycle-1]>1?'S':''}`;
    const canDouble=claimed && d.lastRewardDate===today && d.doubledDate!==today && (d.lastRewardAmount||0)>0;
    $('#doubleDailyBtn').classList.toggle('hidden',!canDouble);
    $('#dailyNote').textContent=claimed?`You have ${d.sigils||0} Ward Sigil${d.sigils===1?'':'s'}. Come back tomorrow to continue the streak.`:'Daily rewards are free. Watching an ad after claiming is optional and only doubles today’s reward.';
    updateMenu(); updateHud();
  }

  function openDaily(){ renderDaily(); $('#dailyScreen').classList.remove('hidden'); }
  function claimDaily(){
    const d=getDaily(), today=todayKey(); if(d.lastClaim===today){toast('TODAY’S REWARD IS ALREADY CLAIMED');return}
    const diff=daySerial(today)-daySerial(d.lastClaim); d.streak=diff===1?(d.streak||0)+1:1;
    const rewards=[1,1,2,2,3,3,4], cycle=((d.streak-1)%7), amount=rewards[cycle];
    d.lastClaim=today; d.lastRewardDate=today; d.lastRewardAmount=amount; d.doubledDate=''; d.sigils=(d.sigils||0)+amount; saveDaily(d); renderDaily(); toast(`DAILY REWARD: +${amount} WARD SIGIL${amount>1?'S':''}`); sfx('clue');
  }
  function doubleDaily(){
    const d=getDaily(), today=todayKey();
    if(d.lastClaim!==today || d.lastRewardDate!==today || d.doubledDate===today || !d.lastRewardAmount){toast('CLAIM TODAY’S REWARD FIRST');return}
    showRewarded('daily-reward-double',()=>{ const fresh=getDaily(); if(fresh.doubledDate===today)return; fresh.sigils=(fresh.sigils||0)+(fresh.lastRewardAmount||0); fresh.doubledDate=today; saveDaily(fresh); renderDaily(); toast(`DAILY REWARD DOUBLED: +${fresh.lastRewardAmount} SIGIL${fresh.lastRewardAmount>1?'S':''}`); });
  }

  function renderEffects(){
    const list=$('#effectList'); if(!list)return;
    list.innerHTML=FX_DEFS.map(([key,label,desc])=>`<div class="effect-row"><div class="effect-copy"><strong>${label}</strong><span>${desc}</span></div><button class="toggle-btn ${fx[key]?'on':''}" data-fx="${key}">${fx[key]?'ON':'OFF'}</button></div>`).join('');
    list.querySelectorAll('[data-fx]').forEach(b=>b.addEventListener('click',()=>{ const key=b.dataset.fx; fx[key]=!fx[key]; saveFx(); applyFx(); }));
    $('#optionsAudioBtn').textContent=`AUDIO: ${audioOn?'ON':'OFF'}`;
  }
  function openOptions(fromPause=false){ optionsReturnPause=fromPause; renderEffects(); $('#optionsScreen').classList.remove('hidden'); }
  function closeOptions(){ $('#optionsScreen').classList.add('hidden'); optionsReturnPause=false; }

  function runFx(kind){
    if(kind==='humstop'){sfx('humstop');return}
    if(kind==='shake'){shake();return}
    if(kind==='flash'){flash();return}
    if(kind==='chroma'){chroma();return}
    if(kind==='flicker'){flicker();return}
    if(kind==='stinger'){flash();shake();chroma();sfx('impact');}
  }
  function flash(){ if(!fx.stingers)return; const f=$('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); sfx('flash'); }
  function shake(){ if(!fx.shake)return; app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake'); }
  function chroma(){ if(!fx.chroma && !fx.stingers)return; const c=$('#chromaPulse'); c.classList.remove('go'); app.classList.remove('chroma-hit'); void c.offsetWidth; c.classList.add('go'); app.classList.add('chroma-hit'); setTimeout(()=>app.classList.remove('chroma-hit'),260); }
  function flicker(){ if(!fx.flicker)return; app.classList.remove('flicker-hit'); void app.offsetWidth; app.classList.add('flicker-hit'); setTimeout(()=>app.classList.remove('flicker-hit'),260); }

  function pauseForAd(){ adPaused=true; adCurtain.classList.remove('hidden'); setAudioGain(0); }
  function resumeFromAd(){ adPaused=false; adCurtain.classList.add('hidden'); if(audioOn)setAudioGain(.8); }
  function getGdSdk(){ return (window.gdsdk && typeof window.gdsdk.showAd==='function') ? window.gdsdk : null; }

  function preloadRewarded(){
    const sdk=getGdSdk();
    if(!sdk || typeof sdk.preloadAd!=='function'){ gdRewardPreloaded=false; return; }
    sdk.preloadAd('rewarded').then(()=>{gdRewardPreloaded=true;}).catch(()=>{gdRewardPreloaded=false;});
  }

  function finishGdInterstitial(success){
    const resolve=gdInterstitialResolve; gdInterstitialResolve=null;
    adBusy=false; gdAdKind=null; resumeFromAd();
    resolve?.(!!success);
  }

  function finishGdReward(){
    const grant=gdRewardWatched?pendingReward:null;
    pendingReward=null; gdRewardWatched=false; adBusy=false; gdAdKind=null; resumeFromAd();
    if(grant) grant(); else toast('REWARDED AD NOT COMPLETED — NO REWARD');
    preloadRewarded();
  }

  function showInterstitial(name='break'){
    return new Promise(resolve=>{
      const sdk=getGdSdk();
      if(!sdk || adBusy){ resolve(false); return; }
      adBusy=true; gdAdKind='interstitial'; gdInterstitialResolve=resolve;
      sdk.showAd().catch(e=>{
        console.warn('GameDistribution interstitial unavailable:',name,e);
        if(gdAdKind==='interstitial') finishGdInterstitial(false);
      });
    });
  }

  function showRewarded(name,onReward){
    const sdk=getGdSdk();
    if(!sdk || adBusy){ toast('REWARDED AD IS CURRENTLY UNAVAILABLE'); return; }
    adBusy=true; gdAdKind='rewarded'; gdRewardWatched=false; pendingReward=onReward;
    sdk.showAd('rewarded').catch(e=>{
      console.warn('GameDistribution rewarded unavailable:',name,e);
      if(gdAdKind==='rewarded'){ pendingReward=null; gdRewardWatched=false; adBusy=false; gdAdKind=null; resumeFromAd(); toast('REWARDED AD UNAVAILABLE — NO REWARD'); preloadRewarded(); }
    });
  }

  function handleGdEvent(event){
    const name=event?.name;
    if(!name) return;
    switch(name){
      case 'SDK_READY':
        gdReady=true; preloadRewarded(); console.log('GameDistribution SDK ready');
        break;
      case 'SDK_GAME_PAUSE':
        // Mandatory GD behavior: every ad pause signal pauses/mutes the game.
        pauseForAd();
        break;
      case 'SDK_REWARDED_WATCH_COMPLETE':
        if(gdAdKind==='rewarded') gdRewardWatched=true;
        break;
      case 'SDK_GAME_START':
        if(gdAdKind==='rewarded') finishGdReward();
        else if(gdAdKind==='interstitial') finishGdInterstitial(true);
        else resumeFromAd();
        break;
      case 'SDK_ERROR':
        console.warn('GameDistribution SDK error',event);
        break;
    }
  }

  window.addEventListener('terror-gd-event',e=>handleGdEvent(e.detail));

  function toast(msg){ clearTimeout(toastTimer); toastEl.textContent=msg; toastEl.classList.remove('hidden'); toastTimer=setTimeout(()=>toastEl.classList.add('hidden'),2400); }

  function ensureAudio(){
    if(audio){if(audio.ctx.state==='suspended')audio.ctx.resume();return}
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      const ctx=new AC(), master=ctx.createGain(); master.gain.value=audioOn?.8:0; master.connect(ctx.destination);
      const droneGain=ctx.createGain(); droneGain.gain.value=.032; droneGain.connect(master);
      const osc1=ctx.createOscillator(),osc2=ctx.createOscillator(); osc1.type='sine';osc1.frequency.value=47;osc2.type='triangle';osc2.frequency.value=71;osc1.connect(droneGain);osc2.connect(droneGain);osc1.start();osc2.start();
      const lfo=ctx.createOscillator(),lfoGain=ctx.createGain();lfo.frequency.value=.08;lfoGain.gain.value=.012;lfo.connect(lfoGain);lfoGain.connect(droneGain.gain);lfo.start();
      audio={ctx,master,droneGain}; ambienceTimer=setInterval(()=>{if(audioOn&&!paused&&!adPaused&&Math.random()<.34)sfx('knock')},6200);
    }catch(e){console.warn('Audio unavailable',e)}
  }
  function setAudioGain(v){if(audio)audio.master.gain.setTargetAtTime(v,audio.ctx.currentTime,.04)}
  function toggleAudio(){audioOn=!audioOn;setAudioGain(audioOn?.8:0);$('#muteBtn').textContent=`AUDIO: ${audioOn?'ON':'OFF'}`;$('#optionsAudioBtn').textContent=`AUDIO: ${audioOn?'ON':'OFF'}`}
  function sfx(type){
    if(!audioOn||!audio)return; const {ctx,master}=audio; const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(master);const now=ctx.currentTime;let dur=.05;
    if(type==='tick'){o.type='square';o.frequency.value=780;g.gain.setValueAtTime(.005,now);dur=.018}
    else if(type==='clue'){o.type='sine';o.frequency.setValueAtTime(520,now);o.frequency.exponentialRampToValueAtTime(820,now+.18);g.gain.setValueAtTime(.08,now);dur=.22}
    else if(type==='flash'){o.type='sawtooth';o.frequency.setValueAtTime(90,now);o.frequency.exponentialRampToValueAtTime(28,now+.28);g.gain.setValueAtTime(.095,now);dur=.3}
    else if(type==='impact'||type==='death'){o.type='sawtooth';o.frequency.setValueAtTime(type==='death'?56:80,now);o.frequency.exponentialRampToValueAtTime(22,now+.45);g.gain.setValueAtTime(.12,now);dur=.48}
    else if(type==='chapter'||type==='ending'){o.type='sine';o.frequency.value=type==='ending'?196:110;g.gain.setValueAtTime(.08,now);dur=.7}
    else if(type==='humstop'){audio.droneGain.gain.setTargetAtTime(0,now,.08);setTimeout(()=>{if(audioOn&&audio)audio.droneGain.gain.setTargetAtTime(.032,audio.ctx.currentTime,.8)},1100);return}
    else{o.type='triangle';o.frequency.value=42;g.gain.setValueAtTime(.035,now);dur=.16}
    g.gain.exponentialRampToValueAtTime(.0001,now+dur);o.start(now);o.stop(now+dur+.02);
  }

  // GD flow requested for this build:
  // 1) loader completes, then an explicit interstitial is requested before Main Menu is revealed;
  // 2) BEGIN STORY / CONTINUE request another interstitial before gameplay.
  // GameDistribution may still decline an ad due to browser policy, fill, or platform cooldown.
  $('#startBtn').addEventListener('click',async()=>{
    await showInterstitial('begin-story');
    startNew();
  });
  $('#continueBtn').addEventListener('click',async()=>{
    await showInterstitial('continue-story');
    continueGame();
  });
  $('#dailyBtn').addEventListener('click',openDaily);
  $('#optionsBtn').addEventListener('click',()=>openOptions(false));
  $('#pauseBtn').addEventListener('click',pauseGame);
  $('#resumeBtn').addEventListener('click',resumeGame);
  $('#clueBtn').addEventListener('click',openClues);
  $('#closeClues').addEventListener('click',closeClues);
  $('#secondChanceBtn').addEventListener('click',rewardSecondChance);
  $('#sanityRewardBtn').addEventListener('click',rewardSanity);
  $('#sigilHealBtn').addEventListener('click',sigilHeal);
  $('#clueRewardBtn').addEventListener('click',rewardClue);
  // GD midrolls: all calls below are directly behind non-gameplay buttons.
  $('#restartChapterBtn').addEventListener('click',async()=>{ await showInterstitial('death-restart'); $('#deathScreen').classList.add('hidden');paused=false;state.sanity=Math.max(55,state.sanity);go(state.chapterStart||'intro1')});
  $('#deathMenuBtn').addEventListener('click',async()=>{ await showInterstitial('death-menu'); toMenu(); });
  $('#endingMenuBtn').addEventListener('click',async()=>{ await showInterstitial('ending-menu'); toMenu(); });
  $('#pauseMenuBtn').addEventListener('click',async()=>{saveGame(); await showInterstitial('pause-menu'); toMenu()});
  $('#replayBtn').addEventListener('click',async()=>{ await showInterstitial('ending-replay'); $('#endingScreen').classList.add('hidden'); paused=false; startNew(true); });
  $('#muteBtn').addEventListener('click',toggleAudio);
  $('#pauseOptionsBtn').addEventListener('click',()=>openOptions(true));
  $('#endingsBtn').addEventListener('click',showEndingsGallery);
  $('#closeEndings').addEventListener('click',()=>$('#endingsGallery').classList.add('hidden'));
  $('#closeDaily').addEventListener('click',()=>$('#dailyScreen').classList.add('hidden'));
  $('#claimDailyBtn').addEventListener('click',claimDaily);
  $('#doubleDailyBtn').addEventListener('click',doubleDaily);
  $('#closeOptions').addEventListener('click',closeOptions);
  $('#optionsAudioBtn').addEventListener('click',toggleAudio);

  $('#dialoguePanel').addEventListener('click',e=>{if(e.target.closest('button'))return;advance()});
  document.addEventListener('keydown',e=>{
    if((e.code==='Space'||e.code==='Enter') && !titleScreen.classList.contains('hidden')) return;
    if(e.code==='Space'||e.code==='Enter'){e.preventDefault();advance()}
    if(e.code==='Escape' && !$('#optionsScreen').classList.contains('hidden')){closeOptions();return}
    if(e.code==='Escape' && !$('#dailyScreen').classList.contains('hidden')){$('#dailyScreen').classList.add('hidden');return}
    if(e.code==='Escape' && !$('#clueScreen').classList.contains('hidden')){closeClues();return}
    if(e.code==='Escape' && !titleScreen.classList.contains('hidden'))return;
    if(e.code==='Escape' && transitionBusy)return;
    if(e.code==='Escape' && !gameScreen.classList.contains('hidden')){paused?resumeGame():pauseGame()}
    if(/Digit[1-9]/.test(e.code)&&!typing){const idx=Number(e.code.slice(-1))-1;choicesEl.children[idx]?.click()}
  });

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && !gameScreen.classList.contains('hidden') && !paused && !adPaused){paused=true;$('#pauseScreen').classList.remove('hidden')}
  });

  setInterval(()=>{if(fx.flicker && !titleScreen.classList.contains('hidden') && !paused && !adPaused && Math.random()<.33)flicker()},4700);
  window.addEventListener('beforeunload',saveGame);

  if(getGdSdk()){ gdReady=true; preloadRewarded(); }
  applyFx(); updateMenu(); updateHud(); renderDaily(); setBg('cover');
  bootGame();
})();
