import { GameApp } from "./GameApp.js";
const app = new GameApp(document.getElementById('arena'), document.getElementById('name-input'));
void app.boot();
