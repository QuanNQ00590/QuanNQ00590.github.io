const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./main-BpsX7J-_.js","./preload-helper-kNaey6uv.js","./AdManager-DzaJWa-g.js","./main-DaXFlvQz.css"])))=>i.map(i=>d[i]);
import{t as e}from"./preload-helper-kNaey6uv.js";if((function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),e.crossOrigin===`use-credentials`?t.credentials=`include`:e.crossOrigin===`anonymous`?t.credentials=`omit`:t.credentials=`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})(),window.location.protocol===`file:`){document.body.innerHTML=`
          <main class="local-help">
            <div class="local-help__pot">♨</div>
            <h1>沸腾火锅</h1>
            <p>游戏需要通过本地服务器运行，不能直接双击 index.html。</p>
            <p>请关闭本页，然后双击项目目录里的<br><strong>启动游戏.cmd</strong></p>
          </main>
        `;let e=document.createElement(`style`);e.textContent=`
          html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
          body { display: grid; place-items: center; background: linear-gradient(#17105f, #5b3bd4); color: #fff; font-family: Arial, 'Microsoft YaHei', sans-serif; }
          .local-help { width: min(560px, calc(100vw - 64px)); box-sizing: border-box; padding: 54px 42px; text-align: center; border: 4px solid #927cf3; border-radius: 36px; background: rgba(45, 29, 117, .96); box-shadow: 0 18px 50px rgba(8, 3, 42, .42); }
          .local-help__pot { font-size: 80px; color: #fff0a6; }
          .local-help h1 { margin: 4px 0 24px; font-size: 52px; color: #fff0a6; }
          .local-help p { margin: 14px 0; font-size: 23px; line-height: 1.7; color: #e1d9ff; }
          .local-help strong { color: #fff0a6; font-size: 27px; }
        `,document.head.appendChild(e)}else await e(()=>import(`./main-BpsX7J-_.js`),__vite__mapDeps([0,1,2,3]),import.meta.url);