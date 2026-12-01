'use strict';

// DOM references, constants, and runtime state.
const menuScreen = document.getElementById('menuScreen');
const gameScreen = document.getElementById('gameScreen');
const canvas = document.getElementById('gameCanvas');
const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:true});
if (!gl) throw new Error('WebGL2 is required for Sweep Maze 3D renderer.');
const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d');
const levelDisplay = document.getElementById('levelDisplay');
const modeDisplay = document.getElementById('modeDisplay');
const progressBar = document.getElementById('progressBar');
const statusText = document.getElementById('statusText');
const undoBtn = document.getElementById('undoBtn');
const hintBtn = document.getElementById('hintBtn');
const saveNote = document.getElementById('saveNote');

const PALETTES = [
  // V26 curated high-satisfaction palette.
  // Ordered so neighboring levels feel clearly different from one another.
  { ball:'#AEB5BE', paint:'#FF4F81', wall:'#F5EFDF', floor:'#596C7D' }, // candy coral
  { ball:'#AEB5BE', paint:'#24D8C7', wall:'#F5EFDF', floor:'#596C7D' }, // tropical aqua
  { ball:'#AEB5BE', paint:'#A65CF3', wall:'#F5EFDF', floor:'#596C7D' }, // juicy violet
  { ball:'#AEB5BE', paint:'#FFB52E', wall:'#F5EFDF', floor:'#596C7D' }, // mango gold
  { ball:'#AEB5BE', paint:'#4B9DFF', wall:'#F5EFDF', floor:'#596C7D' }, // bright sky blue
  { ball:'#AEB5BE', paint:'#91E23E', wall:'#F5EFDF', floor:'#596C7D' }, // fresh lime
  { ball:'#AEB5BE', paint:'#FF7048', wall:'#F5EFDF', floor:'#596C7D' }, // tangerine coral
  { ball:'#AEB5BE', paint:'#E858C8', wall:'#F5EFDF', floor:'#596C7D' }  // candy magenta
];

function paletteForLevel(difficulty,level){
  // Difficulty offsets prevent the same numbered level in each mode from always
  // sharing a color, while every consecutive level still advances to a new color.
  const offset=difficulty==='medium'?2:(difficulty==='hard'?4:0);
  return PALETTES[((Math.max(1,level)-1)+offset)%PALETTES.length];
}


const CELL_FLOOR = 0;
const CELL_WALL = 1;
const CELL_PAINTED = 2;
const CELL_VOID = 3;
const CELL_BLOCKER = 4; // collision-only stopper; never rendered as a wall

const DIRS = [
  {dx:0,dy:-1,name:'UP',arrow:'↑'},
  {dx:0,dy:1,name:'DOWN',arrow:'↓'},
  {dx:-1,dy:0,name:'LEFT',arrow:'←'},
  {dx:1,dy:0,name:'RIGHT',arrow:'→'}
];

const DIFFICULTY = {
  easy:   { label:'EASY',   seed:0x13579BDF, maxGrid:8, baseMoves:4,  moveGrowth:8, maxFloors:36, branchBias:0.24 },
  medium: { label:'NORMAL', seed:0x2468ACE1, maxGrid:9, baseMoves:7,  moveGrowth:5, maxFloors:43, branchBias:0.48 },
  hard:   { label:'HARD',   seed:0x7F4A7C15, maxGrid:10, baseMoves:10, moveGrowth:3, maxFloors:50, branchBias:0.76 }
};

const SAVE_KEY = 'colorPathProgressFrozen';
let storage = window.localStorage;
let usingCrazyData = false;
let progress = { easy:1, medium:1, hard:1, selected:'easy', totalCompleted:0 };

let currentDifficulty = 'easy';
let currentLevel = 1;
let mapWidth = 5;
let mapHeight = 5;
let innerSize = 5;
let gridCount = 7;
let tileSize = canvas.width / gridCount;
let grid = [];
let palette = PALETTES[0];
let totalFloorTiles = 0;
let paintedTiles = 0;
let player = {x:1,y:1,px:0,py:0,vx:0,vy:0,isMoving:false,previousHint:null};
let particles = [];
let history = [];
let deadEnd = false;
let levelTransitioning = false;

// Step-by-step guided hint state.
let hintPath = [];
let hintStepNumber = 0;
let hintTotalSteps = 0;
let activeHint = null;
let arrowAnimOffset = 0;
let guidedHintMode = false;

// V4 runtime caches / feedback state.
let generatedLevelCache = new Map();
let exactSolutionCache = new Map();
let levelGenerationInfo = null;
let completionBurst = 0;
let completionStartedAt = 0;
const COMPLETION_SWEEP_MS = 760;
let moveEasePhase = 0;

let stoppingGraphCache = new Map();

let recentLevelSignatures = new Map();

// V25 game-feel state.
let paintFlashTimes = new Map();
let moveSoundStep = 0;

let ballTrailParticles = [];
let ballTrailAccumulator = 0;
