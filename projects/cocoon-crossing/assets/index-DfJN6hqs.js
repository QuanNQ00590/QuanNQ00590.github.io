const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./EffectComposer-C4atVw5Q.js","./ShaderPass-Be1fnOm6.js","./Pass-BMoXPTDb.js","./RenderPass-KQhw2aXB.js","./OutputPass-DCX_F2An.js"])))=>i.map(i=>d[i]);
(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const o of s)if(o.type==="childList")for(const r of o.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&n(r)}).observe(document,{childList:!0,subtree:!0});function t(s){const o={};return s.integrity&&(o.integrity=s.integrity),s.referrerPolicy&&(o.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?o.credentials="include":s.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function n(s){if(s.ep)return;s.ep=!0;const o=t(s);fetch(s.href,o)}})();const Ad="modulepreload",Cd=function(i,e){return new URL(i,e).href},El={},zs=function(e,t,n){let s=Promise.resolve();if(t&&t.length>0){let r=function(h){return Promise.all(h.map(p=>Promise.resolve(p).then(f=>({status:"fulfilled",value:f}),f=>({status:"rejected",reason:f}))))};const a=document.getElementsByTagName("link"),c=document.querySelector("meta[property=csp-nonce]"),l=c?.nonce||c?.getAttribute("nonce");s=r(t.map(h=>{if(h=Cd(h,n),h in El)return;El[h]=!0;const p=h.endsWith(".css"),f=p?'[rel="stylesheet"]':"";if(!!n)for(let _=a.length-1;_>=0;_--){const d=a[_];if(d.href===h&&(!p||d.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${h}"]${f}`))return;const g=document.createElement("link");if(g.rel=p?"stylesheet":Ad,p||(g.as="script"),g.crossOrigin="",g.href=h,l&&g.setAttribute("nonce",l),document.head.appendChild(g),p)return new Promise((_,d)=>{g.addEventListener("load",_),g.addEventListener("error",()=>d(new Error(`Unable to preload CSS for ${h}`)))})}))}function o(r){const a=new Event("vite:preloadError",{cancelable:!0});if(a.payload=r,window.dispatchEvent(a),!a.defaultPrevented)throw r}return s.then(r=>{for(const a of r||[])a.status==="rejected"&&o(a.reason);return e().catch(o)})};/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const kc="169",Rd=0,Tl=1,Pd=2,tu=1,nu=2,Vn=3,di=0,un=1,zt=2,ci=0,ds=1,Al=2,Cl=3,Rl=4,kd=5,Ri=100,Ld=101,Dd=102,Id=103,Nd=104,Ud=200,Fd=201,Od=202,Bd=203,Pa=204,ka=205,zd=206,Hd=207,Gd=208,Vd=209,Wd=210,Xd=211,qd=212,$d=213,Yd=214,La=0,Da=1,Ia=2,vs=3,Na=4,Ua=5,Fa=6,Oa=7,iu=0,Kd=1,Zd=2,li=0,jd=1,Jd=2,Qd=3,su=4,e0=5,t0=6,n0=7,ou=300,_s=301,xs=302,Ba=303,za=304,Sr=306,Ha=1e3,ki=1001,Ga=1002,hn=1003,i0=1004,yo=1005,Tn=1006,Wr=1007,Li=1008,$n=1009,ru=1010,au=1011,Js=1012,Lc=1013,Ii=1014,Dn=1015,so=1016,Dc=1017,Ic=1018,Ms=1020,cu=35902,lu=1021,hu=1022,Cn=1023,uu=1024,du=1025,fs=1026,ys=1027,Nc=1028,Uc=1029,fu=1030,Fc=1031,Oc=1033,Ko=33776,Zo=33777,jo=33778,Jo=33779,Va=35840,Wa=35841,Xa=35842,qa=35843,$a=36196,Ya=37492,Ka=37496,Za=37808,ja=37809,Ja=37810,Qa=37811,ec=37812,tc=37813,nc=37814,ic=37815,sc=37816,oc=37817,rc=37818,ac=37819,cc=37820,lc=37821,Qo=36492,hc=36494,uc=36495,pu=36283,dc=36284,fc=36285,pc=36286,s0=3200,mu=3201,gu=0,o0=1,oi="",kn="srgb",fi="srgb-linear",Bc="display-p3",wr="display-p3-linear",sr="linear",Tt="srgb",or="rec709",rr="p3",Wi=7680,Pl=519,r0=512,a0=513,c0=514,vu=515,l0=516,h0=517,u0=518,d0=519,kl=35044,mc=35048,Ll="300 es",Wn=2e3,ar=2001;class ws{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;const n=this._listeners;return n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;const s=this._listeners[e];if(s!==void 0){const o=s.indexOf(t);o!==-1&&s.splice(o,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const n=this._listeners[e.type];if(n!==void 0){e.target=this;const s=n.slice(0);for(let o=0,r=s.length;o<r;o++)s[o].call(this,e);e.target=null}}}const tn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let Dl=1234567;const Vs=Math.PI/180,Qs=180/Math.PI;function Fi(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(tn[i&255]+tn[i>>8&255]+tn[i>>16&255]+tn[i>>24&255]+"-"+tn[e&255]+tn[e>>8&255]+"-"+tn[e>>16&15|64]+tn[e>>24&255]+"-"+tn[t&63|128]+tn[t>>8&255]+"-"+tn[t>>16&255]+tn[t>>24&255]+tn[n&255]+tn[n>>8&255]+tn[n>>16&255]+tn[n>>24&255]).toLowerCase()}function Wt(i,e,t){return Math.max(e,Math.min(t,i))}function zc(i,e){return(i%e+e)%e}function f0(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function p0(i,e,t){return i!==e?(t-i)/(e-i):0}function Ws(i,e,t){return(1-t)*i+t*e}function m0(i,e,t,n){return Ws(i,e,1-Math.exp(-t*n))}function g0(i,e=1){return e-Math.abs(zc(i,e*2)-e)}function v0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function _0(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function x0(i,e){return i+Math.floor(Math.random()*(e-i+1))}function M0(i,e){return i+Math.random()*(e-i)}function y0(i){return i*(.5-Math.random())}function S0(i){i!==void 0&&(Dl=i);let e=Dl+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function w0(i){return i*Vs}function b0(i){return i*Qs}function E0(i){return(i&i-1)===0&&i!==0}function T0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function A0(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function C0(i,e,t,n,s){const o=Math.cos,r=Math.sin,a=o(t/2),c=r(t/2),l=o((e+n)/2),h=r((e+n)/2),p=o((e-n)/2),f=r((e-n)/2),u=o((n-e)/2),g=r((n-e)/2);switch(s){case"XYX":i.set(a*h,c*p,c*f,a*l);break;case"YZY":i.set(c*f,a*h,c*p,a*l);break;case"ZXZ":i.set(c*p,c*f,a*h,a*l);break;case"XZX":i.set(a*h,c*g,c*u,a*l);break;case"YXY":i.set(c*u,a*h,c*g,a*l);break;case"ZYZ":i.set(c*g,c*u,a*h,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function rs(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function on(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}const R0={DEG2RAD:Vs,RAD2DEG:Qs,generateUUID:Fi,clamp:Wt,euclideanModulo:zc,mapLinear:f0,inverseLerp:p0,lerp:Ws,damp:m0,pingpong:g0,smoothstep:v0,smootherstep:_0,randInt:x0,randFloat:M0,randFloatSpread:y0,seededRandom:S0,degToRad:w0,radToDeg:b0,isPowerOfTwo:E0,ceilPowerOfTwo:T0,floorPowerOfTwo:A0,setQuaternionFromProperEuler:C0,normalize:on,denormalize:rs};class Se{constructor(e=0,t=0){Se.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Wt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),s=Math.sin(t),o=this.x-e.x,r=this.y-e.y;return this.x=o*n-r*s+e.x,this.y=o*s+r*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class ot{constructor(e,t,n,s,o,r,a,c,l){ot.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,o,r,a,c,l)}set(e,t,n,s,o,r,a,c,l){const h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=o,h[5]=c,h[6]=n,h[7]=r,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,o=this.elements,r=n[0],a=n[3],c=n[6],l=n[1],h=n[4],p=n[7],f=n[2],u=n[5],g=n[8],_=s[0],d=s[3],m=s[6],v=s[1],x=s[4],M=s[7],P=s[2],T=s[5],R=s[8];return o[0]=r*_+a*v+c*P,o[3]=r*d+a*x+c*T,o[6]=r*m+a*M+c*R,o[1]=l*_+h*v+p*P,o[4]=l*d+h*x+p*T,o[7]=l*m+h*M+p*R,o[2]=f*_+u*v+g*P,o[5]=f*d+u*x+g*T,o[8]=f*m+u*M+g*R,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],s=e[2],o=e[3],r=e[4],a=e[5],c=e[6],l=e[7],h=e[8];return t*r*h-t*a*l-n*o*h+n*a*c+s*o*l-s*r*c}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],o=e[3],r=e[4],a=e[5],c=e[6],l=e[7],h=e[8],p=h*r-a*l,f=a*c-h*o,u=l*o-r*c,g=t*p+n*f+s*u;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/g;return e[0]=p*_,e[1]=(s*l-h*n)*_,e[2]=(a*n-s*r)*_,e[3]=f*_,e[4]=(h*t-s*c)*_,e[5]=(s*o-a*t)*_,e[6]=u*_,e[7]=(n*c-l*t)*_,e[8]=(r*t-n*o)*_,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,o,r,a){const c=Math.cos(o),l=Math.sin(o);return this.set(n*c,n*l,-n*(c*r+l*a)+r+e,-s*l,s*c,-s*(-l*r+c*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(Xr.makeScale(e,t)),this}rotate(e){return this.premultiply(Xr.makeRotation(-e)),this}translate(e,t){return this.premultiply(Xr.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Xr=new ot;function _u(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function cr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function P0(){const i=cr("canvas");return i.style.display="block",i}const Il={};function er(i){i in Il||(Il[i]=!0,console.warn(i))}function k0(i,e,t){return new Promise(function(n,s){function o(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(o,t);break;default:n()}}setTimeout(o,t)})}function L0(i){const e=i.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function D0(i){const e=i.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}const Nl=new ot().set(.8224621,.177538,0,.0331941,.9668058,0,.0170827,.0723974,.9105199),Ul=new ot().set(1.2249401,-.2249404,0,-.0420569,1.0420571,0,-.0196376,-.0786361,1.0982735),ks={[fi]:{transfer:sr,primaries:or,luminanceCoefficients:[.2126,.7152,.0722],toReference:i=>i,fromReference:i=>i},[kn]:{transfer:Tt,primaries:or,luminanceCoefficients:[.2126,.7152,.0722],toReference:i=>i.convertSRGBToLinear(),fromReference:i=>i.convertLinearToSRGB()},[wr]:{transfer:sr,primaries:rr,luminanceCoefficients:[.2289,.6917,.0793],toReference:i=>i.applyMatrix3(Ul),fromReference:i=>i.applyMatrix3(Nl)},[Bc]:{transfer:Tt,primaries:rr,luminanceCoefficients:[.2289,.6917,.0793],toReference:i=>i.convertSRGBToLinear().applyMatrix3(Ul),fromReference:i=>i.applyMatrix3(Nl).convertLinearToSRGB()}},I0=new Set([fi,wr]),_t={enabled:!0,_workingColorSpace:fi,get workingColorSpace(){return this._workingColorSpace},set workingColorSpace(i){if(!I0.has(i))throw new Error(`Unsupported working color space, "${i}".`);this._workingColorSpace=i},convert:function(i,e,t){if(this.enabled===!1||e===t||!e||!t)return i;const n=ks[e].toReference,s=ks[t].fromReference;return s(n(i))},fromWorkingColorSpace:function(i,e){return this.convert(i,this._workingColorSpace,e)},toWorkingColorSpace:function(i,e){return this.convert(i,e,this._workingColorSpace)},getPrimaries:function(i){return ks[i].primaries},getTransfer:function(i){return i===oi?sr:ks[i].transfer},getLuminanceCoefficients:function(i,e=this._workingColorSpace){return i.fromArray(ks[e].luminanceCoefficients)}};function ps(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function qr(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let Xi;class N0{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{Xi===void 0&&(Xi=cr("canvas")),Xi.width=e.width,Xi.height=e.height;const n=Xi.getContext("2d");e instanceof ImageData?n.putImageData(e,0,0):n.drawImage(e,0,0,e.width,e.height),t=Xi}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=cr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const s=n.getImageData(0,0,e.width,e.height),o=s.data;for(let r=0;r<o.length;r++)o[r]=ps(o[r]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ps(t[n]/255)*255):t[n]=ps(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let U0=0;class xu{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:U0++}),this.uuid=Fi(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let o;if(Array.isArray(s)){o=[];for(let r=0,a=s.length;r<a;r++)s[r].isDataTexture?o.push($r(s[r].image)):o.push($r(s[r]))}else o=$r(s);n.url=o}return t||(e.images[this.uuid]=n),n}}function $r(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?N0.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let F0=0;class cn extends ws{constructor(e=cn.DEFAULT_IMAGE,t=cn.DEFAULT_MAPPING,n=ki,s=ki,o=Tn,r=Li,a=Cn,c=$n,l=cn.DEFAULT_ANISOTROPY,h=oi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:F0++}),this.uuid=Fi(),this.name="",this.source=new xu(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=o,this.minFilter=r,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Se(0,0),this.repeat=new Se(1,1),this.center=new Se(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ot,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==ou)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ha:e.x=e.x-Math.floor(e.x);break;case ki:e.x=e.x<0?0:1;break;case Ga:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ha:e.y=e.y-Math.floor(e.y);break;case ki:e.y=e.y<0?0:1;break;case Ga:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}cn.DEFAULT_IMAGE=null;cn.DEFAULT_MAPPING=ou;cn.DEFAULT_ANISOTROPY=1;class It{constructor(e=0,t=0,n=0,s=1){It.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,o=this.w,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s+r[12]*o,this.y=r[1]*t+r[5]*n+r[9]*s+r[13]*o,this.z=r[2]*t+r[6]*n+r[10]*s+r[14]*o,this.w=r[3]*t+r[7]*n+r[11]*s+r[15]*o,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,o;const c=e.elements,l=c[0],h=c[4],p=c[8],f=c[1],u=c[5],g=c[9],_=c[2],d=c[6],m=c[10];if(Math.abs(h-f)<.01&&Math.abs(p-_)<.01&&Math.abs(g-d)<.01){if(Math.abs(h+f)<.1&&Math.abs(p+_)<.1&&Math.abs(g+d)<.1&&Math.abs(l+u+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const x=(l+1)/2,M=(u+1)/2,P=(m+1)/2,T=(h+f)/4,R=(p+_)/4,k=(g+d)/4;return x>M&&x>P?x<.01?(n=0,s=.707106781,o=.707106781):(n=Math.sqrt(x),s=T/n,o=R/n):M>P?M<.01?(n=.707106781,s=0,o=.707106781):(s=Math.sqrt(M),n=T/s,o=k/s):P<.01?(n=.707106781,s=.707106781,o=0):(o=Math.sqrt(P),n=R/o,s=k/o),this.set(n,s,o,t),this}let v=Math.sqrt((d-g)*(d-g)+(p-_)*(p-_)+(f-h)*(f-h));return Math.abs(v)<.001&&(v=1),this.x=(d-g)/v,this.y=(p-_)/v,this.z=(f-h)/v,this.w=Math.acos((l+u+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class O0 extends ws{constructor(e=1,t=1,n={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new It(0,0,e,t),this.scissorTest=!1,this.viewport=new It(0,0,e,t);const s={width:e,height:t,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Tn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const o=new cn(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);o.flipY=!1,o.generateMipmaps=n.generateMipmaps,o.internalFormat=n.internalFormat,this.textures=[];const r=n.count;for(let a=0;a<r;a++)this.textures[a]=o.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,o=this.textures.length;s<o;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let n=0,s=e.textures.length;n<s;n++)this.textures[n]=e.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const t=Object.assign({},e.texture.image);return this.texture.source=new xu(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Ni extends O0{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Mu extends cn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=hn,this.minFilter=hn,this.wrapR=ki,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class B0 extends cn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=hn,this.minFilter=hn,this.wrapR=ki,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class oo{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,o,r,a){let c=n[s+0],l=n[s+1],h=n[s+2],p=n[s+3];const f=o[r+0],u=o[r+1],g=o[r+2],_=o[r+3];if(a===0){e[t+0]=c,e[t+1]=l,e[t+2]=h,e[t+3]=p;return}if(a===1){e[t+0]=f,e[t+1]=u,e[t+2]=g,e[t+3]=_;return}if(p!==_||c!==f||l!==u||h!==g){let d=1-a;const m=c*f+l*u+h*g+p*_,v=m>=0?1:-1,x=1-m*m;if(x>Number.EPSILON){const P=Math.sqrt(x),T=Math.atan2(P,m*v);d=Math.sin(d*T)/P,a=Math.sin(a*T)/P}const M=a*v;if(c=c*d+f*M,l=l*d+u*M,h=h*d+g*M,p=p*d+_*M,d===1-a){const P=1/Math.sqrt(c*c+l*l+h*h+p*p);c*=P,l*=P,h*=P,p*=P}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=p}static multiplyQuaternionsFlat(e,t,n,s,o,r){const a=n[s],c=n[s+1],l=n[s+2],h=n[s+3],p=o[r],f=o[r+1],u=o[r+2],g=o[r+3];return e[t]=a*g+h*p+c*u-l*f,e[t+1]=c*g+h*f+l*p-a*u,e[t+2]=l*g+h*u+a*f-c*p,e[t+3]=h*g-a*p-c*f-l*u,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,s=e._y,o=e._z,r=e._order,a=Math.cos,c=Math.sin,l=a(n/2),h=a(s/2),p=a(o/2),f=c(n/2),u=c(s/2),g=c(o/2);switch(r){case"XYZ":this._x=f*h*p+l*u*g,this._y=l*u*p-f*h*g,this._z=l*h*g+f*u*p,this._w=l*h*p-f*u*g;break;case"YXZ":this._x=f*h*p+l*u*g,this._y=l*u*p-f*h*g,this._z=l*h*g-f*u*p,this._w=l*h*p+f*u*g;break;case"ZXY":this._x=f*h*p-l*u*g,this._y=l*u*p+f*h*g,this._z=l*h*g+f*u*p,this._w=l*h*p-f*u*g;break;case"ZYX":this._x=f*h*p-l*u*g,this._y=l*u*p+f*h*g,this._z=l*h*g-f*u*p,this._w=l*h*p+f*u*g;break;case"YZX":this._x=f*h*p+l*u*g,this._y=l*u*p+f*h*g,this._z=l*h*g-f*u*p,this._w=l*h*p-f*u*g;break;case"XZY":this._x=f*h*p-l*u*g,this._y=l*u*p-f*h*g,this._z=l*h*g+f*u*p,this._w=l*h*p+f*u*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+r)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],s=t[4],o=t[8],r=t[1],a=t[5],c=t[9],l=t[2],h=t[6],p=t[10],f=n+a+p;if(f>0){const u=.5/Math.sqrt(f+1);this._w=.25/u,this._x=(h-c)*u,this._y=(o-l)*u,this._z=(r-s)*u}else if(n>a&&n>p){const u=2*Math.sqrt(1+n-a-p);this._w=(h-c)/u,this._x=.25*u,this._y=(s+r)/u,this._z=(o+l)/u}else if(a>p){const u=2*Math.sqrt(1+a-n-p);this._w=(o-l)/u,this._x=(s+r)/u,this._y=.25*u,this._z=(c+h)/u}else{const u=2*Math.sqrt(1+p-n-a);this._w=(r-s)/u,this._x=(o+l)/u,this._y=(c+h)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<Number.EPSILON?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Wt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,s=e._y,o=e._z,r=e._w,a=t._x,c=t._y,l=t._z,h=t._w;return this._x=n*h+r*a+s*l-o*c,this._y=s*h+r*c+o*a-n*l,this._z=o*h+r*l+n*c-s*a,this._w=r*h-n*a-s*c-o*l,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const n=this._x,s=this._y,o=this._z,r=this._w;let a=r*e._w+n*e._x+s*e._y+o*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=r,this._x=n,this._y=s,this._z=o,this;const c=1-a*a;if(c<=Number.EPSILON){const u=1-t;return this._w=u*r+t*this._w,this._x=u*n+t*this._x,this._y=u*s+t*this._y,this._z=u*o+t*this._z,this.normalize(),this}const l=Math.sqrt(c),h=Math.atan2(l,a),p=Math.sin((1-t)*h)/l,f=Math.sin(t*h)/l;return this._w=r*p+this._w*f,this._x=n*p+this._x*f,this._y=s*p+this._y*f,this._z=o*p+this._z*f,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),o=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),o*Math.sin(t),o*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class I{constructor(e=0,t=0,n=0){I.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Fl.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Fl.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,s=this.z,o=e.elements;return this.x=o[0]*t+o[3]*n+o[6]*s,this.y=o[1]*t+o[4]*n+o[7]*s,this.z=o[2]*t+o[5]*n+o[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,o=e.elements,r=1/(o[3]*t+o[7]*n+o[11]*s+o[15]);return this.x=(o[0]*t+o[4]*n+o[8]*s+o[12])*r,this.y=(o[1]*t+o[5]*n+o[9]*s+o[13])*r,this.z=(o[2]*t+o[6]*n+o[10]*s+o[14])*r,this}applyQuaternion(e){const t=this.x,n=this.y,s=this.z,o=e.x,r=e.y,a=e.z,c=e.w,l=2*(r*s-a*n),h=2*(a*t-o*s),p=2*(o*n-r*t);return this.x=t+c*l+r*p-a*h,this.y=n+c*h+a*l-o*p,this.z=s+c*p+o*h-r*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,s=this.z,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s,this.y=o[1]*t+o[5]*n+o[9]*s,this.z=o[2]*t+o[6]*n+o[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,s=e.y,o=e.z,r=t.x,a=t.y,c=t.z;return this.x=s*c-o*a,this.y=o*r-n*c,this.z=n*a-s*r,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Yr.copy(this).projectOnVector(e),this.sub(Yr)}reflect(e){return this.sub(Yr.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Wt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Yr=new I,Fl=new oo;class Oi{constructor(e=new I(1/0,1/0,1/0),t=new I(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Sn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Sn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Sn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const o=n.getAttribute("position");if(t===!0&&o!==void 0&&e.isInstancedMesh!==!0)for(let r=0,a=o.count;r<a;r++)e.isMesh===!0?e.getVertexPosition(r,Sn):Sn.fromBufferAttribute(o,r),Sn.applyMatrix4(e.matrixWorld),this.expandByPoint(Sn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),So.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),So.copy(n.boundingBox)),So.applyMatrix4(e.matrixWorld),this.union(So)}const s=e.children;for(let o=0,r=s.length;o<r;o++)this.expandByObject(s[o],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Sn),Sn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ls),wo.subVectors(this.max,Ls),qi.subVectors(e.a,Ls),$i.subVectors(e.b,Ls),Yi.subVectors(e.c,Ls),Jn.subVectors($i,qi),Qn.subVectors(Yi,$i),yi.subVectors(qi,Yi);let t=[0,-Jn.z,Jn.y,0,-Qn.z,Qn.y,0,-yi.z,yi.y,Jn.z,0,-Jn.x,Qn.z,0,-Qn.x,yi.z,0,-yi.x,-Jn.y,Jn.x,0,-Qn.y,Qn.x,0,-yi.y,yi.x,0];return!Kr(t,qi,$i,Yi,wo)||(t=[1,0,0,0,1,0,0,0,1],!Kr(t,qi,$i,Yi,wo))?!1:(bo.crossVectors(Jn,Qn),t=[bo.x,bo.y,bo.z],Kr(t,qi,$i,Yi,wo))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Sn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Sn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(On[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),On[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),On[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),On[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),On[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),On[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),On[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),On[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(On),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const On=[new I,new I,new I,new I,new I,new I,new I,new I],Sn=new I,So=new Oi,qi=new I,$i=new I,Yi=new I,Jn=new I,Qn=new I,yi=new I,Ls=new I,wo=new I,bo=new I,Si=new I;function Kr(i,e,t,n,s){for(let o=0,r=i.length-3;o<=r;o+=3){Si.fromArray(i,o);const a=s.x*Math.abs(Si.x)+s.y*Math.abs(Si.y)+s.z*Math.abs(Si.z),c=e.dot(Si),l=t.dot(Si),h=n.dot(Si);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}const z0=new Oi,Ds=new I,Zr=new I;class ro{constructor(e=new I,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):z0.setFromPoints(e).getCenter(n);let s=0;for(let o=0,r=e.length;o<r;o++)s=Math.max(s,n.distanceToSquared(e[o]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ds.subVectors(e,this.center);const t=Ds.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Ds,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Zr.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ds.copy(e.center).add(Zr)),this.expandByPoint(Ds.copy(e.center).sub(Zr))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Bn=new I,jr=new I,Eo=new I,ei=new I,Jr=new I,To=new I,Qr=new I;class yu{constructor(e=new I,t=new I(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Bn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=Bn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Bn.copy(this.origin).addScaledVector(this.direction,t),Bn.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){jr.copy(e).add(t).multiplyScalar(.5),Eo.copy(t).sub(e).normalize(),ei.copy(this.origin).sub(jr);const o=e.distanceTo(t)*.5,r=-this.direction.dot(Eo),a=ei.dot(this.direction),c=-ei.dot(Eo),l=ei.lengthSq(),h=Math.abs(1-r*r);let p,f,u,g;if(h>0)if(p=r*c-a,f=r*a-c,g=o*h,p>=0)if(f>=-g)if(f<=g){const _=1/h;p*=_,f*=_,u=p*(p+r*f+2*a)+f*(r*p+f+2*c)+l}else f=o,p=Math.max(0,-(r*f+a)),u=-p*p+f*(f+2*c)+l;else f=-o,p=Math.max(0,-(r*f+a)),u=-p*p+f*(f+2*c)+l;else f<=-g?(p=Math.max(0,-(-r*o+a)),f=p>0?-o:Math.min(Math.max(-o,-c),o),u=-p*p+f*(f+2*c)+l):f<=g?(p=0,f=Math.min(Math.max(-o,-c),o),u=f*(f+2*c)+l):(p=Math.max(0,-(r*o+a)),f=p>0?o:Math.min(Math.max(-o,-c),o),u=-p*p+f*(f+2*c)+l);else f=r>0?-o:o,p=Math.max(0,-(r*f+a)),u=-p*p+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,p),s&&s.copy(jr).addScaledVector(Eo,f),u}intersectSphere(e,t){Bn.subVectors(e.center,this.origin);const n=Bn.dot(this.direction),s=Bn.dot(Bn)-n*n,o=e.radius*e.radius;if(s>o)return null;const r=Math.sqrt(o-s),a=n-r,c=n+r;return c<0?null:a<0?this.at(c,t):this.at(a,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,o,r,a,c;const l=1/this.direction.x,h=1/this.direction.y,p=1/this.direction.z,f=this.origin;return l>=0?(n=(e.min.x-f.x)*l,s=(e.max.x-f.x)*l):(n=(e.max.x-f.x)*l,s=(e.min.x-f.x)*l),h>=0?(o=(e.min.y-f.y)*h,r=(e.max.y-f.y)*h):(o=(e.max.y-f.y)*h,r=(e.min.y-f.y)*h),n>r||o>s||((o>n||isNaN(n))&&(n=o),(r<s||isNaN(s))&&(s=r),p>=0?(a=(e.min.z-f.z)*p,c=(e.max.z-f.z)*p):(a=(e.max.z-f.z)*p,c=(e.min.z-f.z)*p),n>c||a>s)||((a>n||n!==n)&&(n=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Bn)!==null}intersectTriangle(e,t,n,s,o){Jr.subVectors(t,e),To.subVectors(n,e),Qr.crossVectors(Jr,To);let r=this.direction.dot(Qr),a;if(r>0){if(s)return null;a=1}else if(r<0)a=-1,r=-r;else return null;ei.subVectors(this.origin,e);const c=a*this.direction.dot(To.crossVectors(ei,To));if(c<0)return null;const l=a*this.direction.dot(Jr.cross(ei));if(l<0||c+l>r)return null;const h=-a*ei.dot(Qr);return h<0?null:this.at(h/r,o)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class St{constructor(e,t,n,s,o,r,a,c,l,h,p,f,u,g,_,d){St.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,o,r,a,c,l,h,p,f,u,g,_,d)}set(e,t,n,s,o,r,a,c,l,h,p,f,u,g,_,d){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=o,m[5]=r,m[9]=a,m[13]=c,m[2]=l,m[6]=h,m[10]=p,m[14]=f,m[3]=u,m[7]=g,m[11]=_,m[15]=d,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new St().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,n=e.elements,s=1/Ki.setFromMatrixColumn(e,0).length(),o=1/Ki.setFromMatrixColumn(e,1).length(),r=1/Ki.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*o,t[5]=n[5]*o,t[6]=n[6]*o,t[7]=0,t[8]=n[8]*r,t[9]=n[9]*r,t[10]=n[10]*r,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,s=e.y,o=e.z,r=Math.cos(n),a=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(o),p=Math.sin(o);if(e.order==="XYZ"){const f=r*h,u=r*p,g=a*h,_=a*p;t[0]=c*h,t[4]=-c*p,t[8]=l,t[1]=u+g*l,t[5]=f-_*l,t[9]=-a*c,t[2]=_-f*l,t[6]=g+u*l,t[10]=r*c}else if(e.order==="YXZ"){const f=c*h,u=c*p,g=l*h,_=l*p;t[0]=f+_*a,t[4]=g*a-u,t[8]=r*l,t[1]=r*p,t[5]=r*h,t[9]=-a,t[2]=u*a-g,t[6]=_+f*a,t[10]=r*c}else if(e.order==="ZXY"){const f=c*h,u=c*p,g=l*h,_=l*p;t[0]=f-_*a,t[4]=-r*p,t[8]=g+u*a,t[1]=u+g*a,t[5]=r*h,t[9]=_-f*a,t[2]=-r*l,t[6]=a,t[10]=r*c}else if(e.order==="ZYX"){const f=r*h,u=r*p,g=a*h,_=a*p;t[0]=c*h,t[4]=g*l-u,t[8]=f*l+_,t[1]=c*p,t[5]=_*l+f,t[9]=u*l-g,t[2]=-l,t[6]=a*c,t[10]=r*c}else if(e.order==="YZX"){const f=r*c,u=r*l,g=a*c,_=a*l;t[0]=c*h,t[4]=_-f*p,t[8]=g*p+u,t[1]=p,t[5]=r*h,t[9]=-a*h,t[2]=-l*h,t[6]=u*p+g,t[10]=f-_*p}else if(e.order==="XZY"){const f=r*c,u=r*l,g=a*c,_=a*l;t[0]=c*h,t[4]=-p,t[8]=l*h,t[1]=f*p+_,t[5]=r*h,t[9]=u*p-g,t[2]=g*p-u,t[6]=a*h,t[10]=_*p+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(H0,e,G0)}lookAt(e,t,n){const s=this.elements;return dn.subVectors(e,t),dn.lengthSq()===0&&(dn.z=1),dn.normalize(),ti.crossVectors(n,dn),ti.lengthSq()===0&&(Math.abs(n.z)===1?dn.x+=1e-4:dn.z+=1e-4,dn.normalize(),ti.crossVectors(n,dn)),ti.normalize(),Ao.crossVectors(dn,ti),s[0]=ti.x,s[4]=Ao.x,s[8]=dn.x,s[1]=ti.y,s[5]=Ao.y,s[9]=dn.y,s[2]=ti.z,s[6]=Ao.z,s[10]=dn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,o=this.elements,r=n[0],a=n[4],c=n[8],l=n[12],h=n[1],p=n[5],f=n[9],u=n[13],g=n[2],_=n[6],d=n[10],m=n[14],v=n[3],x=n[7],M=n[11],P=n[15],T=s[0],R=s[4],k=s[8],H=s[12],y=s[1],w=s[5],G=s[9],z=s[13],B=s[2],ie=s[6],V=s[10],ce=s[14],ee=s[3],Te=s[7],Re=s[11],Me=s[15];return o[0]=r*T+a*y+c*B+l*ee,o[4]=r*R+a*w+c*ie+l*Te,o[8]=r*k+a*G+c*V+l*Re,o[12]=r*H+a*z+c*ce+l*Me,o[1]=h*T+p*y+f*B+u*ee,o[5]=h*R+p*w+f*ie+u*Te,o[9]=h*k+p*G+f*V+u*Re,o[13]=h*H+p*z+f*ce+u*Me,o[2]=g*T+_*y+d*B+m*ee,o[6]=g*R+_*w+d*ie+m*Te,o[10]=g*k+_*G+d*V+m*Re,o[14]=g*H+_*z+d*ce+m*Me,o[3]=v*T+x*y+M*B+P*ee,o[7]=v*R+x*w+M*ie+P*Te,o[11]=v*k+x*G+M*V+P*Re,o[15]=v*H+x*z+M*ce+P*Me,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],s=e[8],o=e[12],r=e[1],a=e[5],c=e[9],l=e[13],h=e[2],p=e[6],f=e[10],u=e[14],g=e[3],_=e[7],d=e[11],m=e[15];return g*(+o*c*p-s*l*p-o*a*f+n*l*f+s*a*u-n*c*u)+_*(+t*c*u-t*l*f+o*r*f-s*r*u+s*l*h-o*c*h)+d*(+t*l*p-t*a*u-o*r*p+n*r*u+o*a*h-n*l*h)+m*(-s*a*h-t*c*p+t*a*f+s*r*p-n*r*f+n*c*h)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],o=e[3],r=e[4],a=e[5],c=e[6],l=e[7],h=e[8],p=e[9],f=e[10],u=e[11],g=e[12],_=e[13],d=e[14],m=e[15],v=p*d*l-_*f*l+_*c*u-a*d*u-p*c*m+a*f*m,x=g*f*l-h*d*l-g*c*u+r*d*u+h*c*m-r*f*m,M=h*_*l-g*p*l+g*a*u-r*_*u-h*a*m+r*p*m,P=g*p*c-h*_*c-g*a*f+r*_*f+h*a*d-r*p*d,T=t*v+n*x+s*M+o*P;if(T===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const R=1/T;return e[0]=v*R,e[1]=(_*f*o-p*d*o-_*s*u+n*d*u+p*s*m-n*f*m)*R,e[2]=(a*d*o-_*c*o+_*s*l-n*d*l-a*s*m+n*c*m)*R,e[3]=(p*c*o-a*f*o-p*s*l+n*f*l+a*s*u-n*c*u)*R,e[4]=x*R,e[5]=(h*d*o-g*f*o+g*s*u-t*d*u-h*s*m+t*f*m)*R,e[6]=(g*c*o-r*d*o-g*s*l+t*d*l+r*s*m-t*c*m)*R,e[7]=(r*f*o-h*c*o+h*s*l-t*f*l-r*s*u+t*c*u)*R,e[8]=M*R,e[9]=(g*p*o-h*_*o-g*n*u+t*_*u+h*n*m-t*p*m)*R,e[10]=(r*_*o-g*a*o+g*n*l-t*_*l-r*n*m+t*a*m)*R,e[11]=(h*a*o-r*p*o-h*n*l+t*p*l+r*n*u-t*a*u)*R,e[12]=P*R,e[13]=(h*_*s-g*p*s+g*n*f-t*_*f-h*n*d+t*p*d)*R,e[14]=(g*a*s-r*_*s-g*n*c+t*_*c+r*n*d-t*a*d)*R,e[15]=(r*p*s-h*a*s+h*n*c-t*p*c-r*n*f+t*a*f)*R,this}scale(e){const t=this.elements,n=e.x,s=e.y,o=e.z;return t[0]*=n,t[4]*=s,t[8]*=o,t[1]*=n,t[5]*=s,t[9]*=o,t[2]*=n,t[6]*=s,t[10]*=o,t[3]*=n,t[7]*=s,t[11]*=o,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),s=Math.sin(t),o=1-n,r=e.x,a=e.y,c=e.z,l=o*r,h=o*a;return this.set(l*r+n,l*a-s*c,l*c+s*a,0,l*a+s*c,h*a+n,h*c-s*r,0,l*c-s*a,h*c+s*r,o*c*c+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,o,r){return this.set(1,n,o,0,e,1,r,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){const s=this.elements,o=t._x,r=t._y,a=t._z,c=t._w,l=o+o,h=r+r,p=a+a,f=o*l,u=o*h,g=o*p,_=r*h,d=r*p,m=a*p,v=c*l,x=c*h,M=c*p,P=n.x,T=n.y,R=n.z;return s[0]=(1-(_+m))*P,s[1]=(u+M)*P,s[2]=(g-x)*P,s[3]=0,s[4]=(u-M)*T,s[5]=(1-(f+m))*T,s[6]=(d+v)*T,s[7]=0,s[8]=(g+x)*R,s[9]=(d-v)*R,s[10]=(1-(f+_))*R,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){const s=this.elements;let o=Ki.set(s[0],s[1],s[2]).length();const r=Ki.set(s[4],s[5],s[6]).length(),a=Ki.set(s[8],s[9],s[10]).length();this.determinant()<0&&(o=-o),e.x=s[12],e.y=s[13],e.z=s[14],wn.copy(this);const l=1/o,h=1/r,p=1/a;return wn.elements[0]*=l,wn.elements[1]*=l,wn.elements[2]*=l,wn.elements[4]*=h,wn.elements[5]*=h,wn.elements[6]*=h,wn.elements[8]*=p,wn.elements[9]*=p,wn.elements[10]*=p,t.setFromRotationMatrix(wn),n.x=o,n.y=r,n.z=a,this}makePerspective(e,t,n,s,o,r,a=Wn){const c=this.elements,l=2*o/(t-e),h=2*o/(n-s),p=(t+e)/(t-e),f=(n+s)/(n-s);let u,g;if(a===Wn)u=-(r+o)/(r-o),g=-2*r*o/(r-o);else if(a===ar)u=-r/(r-o),g=-r*o/(r-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=p,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=u,c[14]=g,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,o,r,a=Wn){const c=this.elements,l=1/(t-e),h=1/(n-s),p=1/(r-o),f=(t+e)*l,u=(n+s)*h;let g,_;if(a===Wn)g=(r+o)*p,_=-2*p;else if(a===ar)g=o*p,_=-1*p;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*h,c[9]=0,c[13]=-u,c[2]=0,c[6]=0,c[10]=_,c[14]=-g,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const Ki=new I,wn=new St,H0=new I(0,0,0),G0=new I(1,1,1),ti=new I,Ao=new I,dn=new I,Ol=new St,Bl=new oo;class In{constructor(e=0,t=0,n=0,s=In.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const s=e.elements,o=s[0],r=s[4],a=s[8],c=s[1],l=s[5],h=s[9],p=s[2],f=s[6],u=s[10];switch(t){case"XYZ":this._y=Math.asin(Wt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,u),this._z=Math.atan2(-r,o)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Wt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,u),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-p,o),this._z=0);break;case"ZXY":this._x=Math.asin(Wt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-p,u),this._z=Math.atan2(-r,l)):(this._y=0,this._z=Math.atan2(c,o));break;case"ZYX":this._y=Math.asin(-Wt(p,-1,1)),Math.abs(p)<.9999999?(this._x=Math.atan2(f,u),this._z=Math.atan2(c,o)):(this._x=0,this._z=Math.atan2(-r,l));break;case"YZX":this._z=Math.asin(Wt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-p,o)):(this._x=0,this._y=Math.atan2(a,u));break;case"XZY":this._z=Math.asin(-Wt(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,o)):(this._x=Math.atan2(-h,u),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Ol.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Ol,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Bl.setFromEuler(this),this.setFromQuaternion(Bl,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}In.DEFAULT_ORDER="XYZ";class Hc{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let V0=0;const zl=new I,Zi=new oo,zn=new St,Co=new I,Is=new I,W0=new I,X0=new oo,Hl=new I(1,0,0),Gl=new I(0,1,0),Vl=new I(0,0,1),Wl={type:"added"},q0={type:"removed"},ji={type:"childadded",child:null},ea={type:"childremoved",child:null};class Mt extends ws{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:V0++}),this.uuid=Fi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Mt.DEFAULT_UP.clone();const e=new I,t=new In,n=new oo,s=new I(1,1,1);function o(){n.setFromEuler(t,!1)}function r(){t.setFromQuaternion(n,void 0,!1)}t._onChange(o),n._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new St},normalMatrix:{value:new ot}}),this.matrix=new St,this.matrixWorld=new St,this.matrixAutoUpdate=Mt.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Mt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Hc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.multiply(Zi),this}rotateOnWorldAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.premultiply(Zi),this}rotateX(e){return this.rotateOnAxis(Hl,e)}rotateY(e){return this.rotateOnAxis(Gl,e)}rotateZ(e){return this.rotateOnAxis(Vl,e)}translateOnAxis(e,t){return zl.copy(e).applyQuaternion(this.quaternion),this.position.add(zl.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Hl,e)}translateY(e){return this.translateOnAxis(Gl,e)}translateZ(e){return this.translateOnAxis(Vl,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(zn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Co.copy(e):Co.set(e,t,n);const s=this.parent;this.updateWorldMatrix(!0,!1),Is.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?zn.lookAt(Is,Co,this.up):zn.lookAt(Co,Is,this.up),this.quaternion.setFromRotationMatrix(zn),s&&(zn.extractRotation(s.matrixWorld),Zi.setFromRotationMatrix(zn),this.quaternion.premultiply(Zi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Wl),ji.child=e,this.dispatchEvent(ji),ji.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(q0),ea.child=e,this.dispatchEvent(ea),ea.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),zn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),zn.multiply(e.parent.matrixWorld)),e.applyMatrix4(zn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Wl),ji.child=e,this.dispatchEvent(ji),ji.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){const r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const s=this.children;for(let o=0,r=s.length;o<r;o++)s[o].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Is,e,W0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Is,X0,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const s=this.children;for(let o=0,r=s.length;o<r;o++)s[o].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function o(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=o(e.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){const p=c[l];o(e.shapes,p)}else o(e.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(o(e.materials,this.material[c]));s.material=a}else s.material=o(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];s.animations.push(o(e.animations,c))}}if(t){const a=r(e.geometries),c=r(e.materials),l=r(e.textures),h=r(e.images),p=r(e.shapes),f=r(e.skeletons),u=r(e.animations),g=r(e.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),p.length>0&&(n.shapes=p),f.length>0&&(n.skeletons=f),u.length>0&&(n.animations=u),g.length>0&&(n.nodes=g)}return n.object=s,n;function r(a){const c=[];for(const l in a){const h=a[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const s=e.children[n];this.add(s.clone())}return this}}Mt.DEFAULT_UP=new I(0,1,0);Mt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Mt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const bn=new I,Hn=new I,ta=new I,Gn=new I,Ji=new I,Qi=new I,Xl=new I,na=new I,ia=new I,sa=new I,oa=new It,ra=new It,aa=new It;class An{constructor(e=new I,t=new I,n=new I){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),bn.subVectors(e,t),s.cross(bn);const o=s.lengthSq();return o>0?s.multiplyScalar(1/Math.sqrt(o)):s.set(0,0,0)}static getBarycoord(e,t,n,s,o){bn.subVectors(s,t),Hn.subVectors(n,t),ta.subVectors(e,t);const r=bn.dot(bn),a=bn.dot(Hn),c=bn.dot(ta),l=Hn.dot(Hn),h=Hn.dot(ta),p=r*l-a*a;if(p===0)return o.set(0,0,0),null;const f=1/p,u=(l*c-a*h)*f,g=(r*h-a*c)*f;return o.set(1-u-g,g,u)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Gn)===null?!1:Gn.x>=0&&Gn.y>=0&&Gn.x+Gn.y<=1}static getInterpolation(e,t,n,s,o,r,a,c){return this.getBarycoord(e,t,n,s,Gn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(o,Gn.x),c.addScaledVector(r,Gn.y),c.addScaledVector(a,Gn.z),c)}static getInterpolatedAttribute(e,t,n,s,o,r){return oa.setScalar(0),ra.setScalar(0),aa.setScalar(0),oa.fromBufferAttribute(e,t),ra.fromBufferAttribute(e,n),aa.fromBufferAttribute(e,s),r.setScalar(0),r.addScaledVector(oa,o.x),r.addScaledVector(ra,o.y),r.addScaledVector(aa,o.z),r}static isFrontFacing(e,t,n,s){return bn.subVectors(n,t),Hn.subVectors(e,t),bn.cross(Hn).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return bn.subVectors(this.c,this.b),Hn.subVectors(this.a,this.b),bn.cross(Hn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return An.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return An.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,o){return An.getInterpolation(e,this.a,this.b,this.c,t,n,s,o)}containsPoint(e){return An.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return An.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,s=this.b,o=this.c;let r,a;Ji.subVectors(s,n),Qi.subVectors(o,n),na.subVectors(e,n);const c=Ji.dot(na),l=Qi.dot(na);if(c<=0&&l<=0)return t.copy(n);ia.subVectors(e,s);const h=Ji.dot(ia),p=Qi.dot(ia);if(h>=0&&p<=h)return t.copy(s);const f=c*p-h*l;if(f<=0&&c>=0&&h<=0)return r=c/(c-h),t.copy(n).addScaledVector(Ji,r);sa.subVectors(e,o);const u=Ji.dot(sa),g=Qi.dot(sa);if(g>=0&&u<=g)return t.copy(o);const _=u*l-c*g;if(_<=0&&l>=0&&g<=0)return a=l/(l-g),t.copy(n).addScaledVector(Qi,a);const d=h*g-u*p;if(d<=0&&p-h>=0&&u-g>=0)return Xl.subVectors(o,s),a=(p-h)/(p-h+(u-g)),t.copy(s).addScaledVector(Xl,a);const m=1/(d+_+f);return r=_*m,a=f*m,t.copy(n).addScaledVector(Ji,r).addScaledVector(Qi,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const Su={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ni={h:0,s:0,l:0},Ro={h:0,s:0,l:0};function ca(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class qe{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=kn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,_t.toWorkingColorSpace(this,t),this}setRGB(e,t,n,s=_t.workingColorSpace){return this.r=e,this.g=t,this.b=n,_t.toWorkingColorSpace(this,s),this}setHSL(e,t,n,s=_t.workingColorSpace){if(e=zc(e,1),t=Wt(t,0,1),n=Wt(n,0,1),t===0)this.r=this.g=this.b=n;else{const o=n<=.5?n*(1+t):n+t-n*t,r=2*n-o;this.r=ca(r,o,e+1/3),this.g=ca(r,o,e),this.b=ca(r,o,e-1/3)}return _t.toWorkingColorSpace(this,s),this}setStyle(e,t=kn){function n(o){o!==void 0&&parseFloat(o)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let o;const r=s[1],a=s[2];switch(r){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,t);if(o=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(o[4]),this.setRGB(Math.min(100,parseInt(o[1],10))/100,Math.min(100,parseInt(o[2],10))/100,Math.min(100,parseInt(o[3],10))/100,t);break;case"hsl":case"hsla":if(o=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const o=s[1],r=o.length;if(r===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,t);if(r===6)return this.setHex(parseInt(o,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=kn){const n=Su[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ps(e.r),this.g=ps(e.g),this.b=ps(e.b),this}copyLinearToSRGB(e){return this.r=qr(e.r),this.g=qr(e.g),this.b=qr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=kn){return _t.fromWorkingColorSpace(nn.copy(this),e),Math.round(Wt(nn.r*255,0,255))*65536+Math.round(Wt(nn.g*255,0,255))*256+Math.round(Wt(nn.b*255,0,255))}getHexString(e=kn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=_t.workingColorSpace){_t.fromWorkingColorSpace(nn.copy(this),t);const n=nn.r,s=nn.g,o=nn.b,r=Math.max(n,s,o),a=Math.min(n,s,o);let c,l;const h=(a+r)/2;if(a===r)c=0,l=0;else{const p=r-a;switch(l=h<=.5?p/(r+a):p/(2-r-a),r){case n:c=(s-o)/p+(s<o?6:0);break;case s:c=(o-n)/p+2;break;case o:c=(n-s)/p+4;break}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=_t.workingColorSpace){return _t.fromWorkingColorSpace(nn.copy(this),t),e.r=nn.r,e.g=nn.g,e.b=nn.b,e}getStyle(e=kn){_t.fromWorkingColorSpace(nn.copy(this),e);const t=nn.r,n=nn.g,s=nn.b;return e!==kn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(ni),this.setHSL(ni.h+e,ni.s+t,ni.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ni),e.getHSL(Ro);const n=Ws(ni.h,Ro.h,t),s=Ws(ni.s,Ro.s,t),o=Ws(ni.l,Ro.l,t);return this.setHSL(n,s,o),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,s=this.b,o=e.elements;return this.r=o[0]*t+o[3]*n+o[6]*s,this.g=o[1]*t+o[4]*n+o[7]*s,this.b=o[2]*t+o[5]*n+o[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const nn=new qe;qe.NAMES=Su;let $0=0;class ao extends ws{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:$0++}),this.uuid=Fi(),this.name="",this.type="Material",this.blending=ds,this.side=di,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Pa,this.blendDst=ka,this.blendEquation=Ri,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new qe(0,0,0),this.blendAlpha=0,this.depthFunc=vs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Pl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Wi,this.stencilZFail=Wi,this.stencilZPass=Wi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==ds&&(n.blending=this.blending),this.side!==di&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Pa&&(n.blendSrc=this.blendSrc),this.blendDst!==ka&&(n.blendDst=this.blendDst),this.blendEquation!==Ri&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==vs&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Pl&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Wi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Wi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Wi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(o){const r=[];for(const a in o){const c=o[a];delete c.metadata,r.push(c)}return r}if(t){const o=s(e.textures),r=s(e.images);o.length>0&&(n.textures=o),r.length>0&&(n.images=r)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const s=t.length;n=new Array(s);for(let o=0;o!==s;++o)n[o]=t[o].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class ri extends ao{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new qe(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new In,this.combine=iu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Bt=new I,Po=new Se;class xn{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=kl,this.updateRanges=[],this.gpuType=Dn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,o=this.itemSize;s<o;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Po.fromBufferAttribute(this,t),Po.applyMatrix3(e),this.setXY(t,Po.x,Po.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyMatrix3(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyMatrix4(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyNormalMatrix(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.transformDirection(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=rs(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=on(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=rs(t,this.array)),t}setX(e,t){return this.normalized&&(t=on(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=rs(t,this.array)),t}setY(e,t){return this.normalized&&(t=on(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=rs(t,this.array)),t}setZ(e,t){return this.normalized&&(t=on(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=rs(t,this.array)),t}setW(e,t){return this.normalized&&(t=on(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=on(t,this.array),n=on(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=on(t,this.array),n=on(n,this.array),s=on(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,o){return e*=this.itemSize,this.normalized&&(t=on(t,this.array),n=on(n,this.array),s=on(s,this.array),o=on(o,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=o,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==kl&&(e.usage=this.usage),e}}class wu extends xn{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class bu extends xn{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class dt extends xn{constructor(e,t,n){super(new Float32Array(e),t,n)}}let Y0=0;const mn=new St,la=new Mt,es=new I,fn=new Oi,Ns=new Oi,$t=new I;class jt extends ws{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Y0++}),this.uuid=Fi(),this.name="",this.type="BufferGeometry",this.index=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(_u(e)?bu:wu)(e,1):this.index=e,this}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const o=new ot().getNormalMatrix(e);n.applyNormalMatrix(o),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return mn.makeRotationFromQuaternion(e),this.applyMatrix4(mn),this}rotateX(e){return mn.makeRotationX(e),this.applyMatrix4(mn),this}rotateY(e){return mn.makeRotationY(e),this.applyMatrix4(mn),this}rotateZ(e){return mn.makeRotationZ(e),this.applyMatrix4(mn),this}translate(e,t,n){return mn.makeTranslation(e,t,n),this.applyMatrix4(mn),this}scale(e,t,n){return mn.makeScale(e,t,n),this.applyMatrix4(mn),this}lookAt(e){return la.lookAt(e),la.updateMatrix(),this.applyMatrix4(la.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(es).negate(),this.translate(es.x,es.y,es.z),this}setFromPoints(e){const t=[];for(let n=0,s=e.length;n<s;n++){const o=e[n];t.push(o.x,o.y,o.z||0)}return this.setAttribute("position",new dt(t,3)),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Oi);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new I(-1/0,-1/0,-1/0),new I(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){const o=t[n];fn.setFromBufferAttribute(o),this.morphTargetsRelative?($t.addVectors(this.boundingBox.min,fn.min),this.boundingBox.expandByPoint($t),$t.addVectors(this.boundingBox.max,fn.max),this.boundingBox.expandByPoint($t)):(this.boundingBox.expandByPoint(fn.min),this.boundingBox.expandByPoint(fn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ro);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new I,1/0);return}if(e){const n=this.boundingSphere.center;if(fn.setFromBufferAttribute(e),t)for(let o=0,r=t.length;o<r;o++){const a=t[o];Ns.setFromBufferAttribute(a),this.morphTargetsRelative?($t.addVectors(fn.min,Ns.min),fn.expandByPoint($t),$t.addVectors(fn.max,Ns.max),fn.expandByPoint($t)):(fn.expandByPoint(Ns.min),fn.expandByPoint(Ns.max))}fn.getCenter(n);let s=0;for(let o=0,r=e.count;o<r;o++)$t.fromBufferAttribute(e,o),s=Math.max(s,n.distanceToSquared($t));if(t)for(let o=0,r=t.length;o<r;o++){const a=t[o],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)$t.fromBufferAttribute(a,l),c&&(es.fromBufferAttribute(e,l),$t.add(es)),s=Math.max(s,n.distanceToSquared($t))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,s=t.normal,o=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new xn(new Float32Array(4*n.count),4));const r=this.getAttribute("tangent"),a=[],c=[];for(let k=0;k<n.count;k++)a[k]=new I,c[k]=new I;const l=new I,h=new I,p=new I,f=new Se,u=new Se,g=new Se,_=new I,d=new I;function m(k,H,y){l.fromBufferAttribute(n,k),h.fromBufferAttribute(n,H),p.fromBufferAttribute(n,y),f.fromBufferAttribute(o,k),u.fromBufferAttribute(o,H),g.fromBufferAttribute(o,y),h.sub(l),p.sub(l),u.sub(f),g.sub(f);const w=1/(u.x*g.y-g.x*u.y);isFinite(w)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(p,-u.y).multiplyScalar(w),d.copy(p).multiplyScalar(u.x).addScaledVector(h,-g.x).multiplyScalar(w),a[k].add(_),a[H].add(_),a[y].add(_),c[k].add(d),c[H].add(d),c[y].add(d))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let k=0,H=v.length;k<H;++k){const y=v[k],w=y.start,G=y.count;for(let z=w,B=w+G;z<B;z+=3)m(e.getX(z+0),e.getX(z+1),e.getX(z+2))}const x=new I,M=new I,P=new I,T=new I;function R(k){P.fromBufferAttribute(s,k),T.copy(P);const H=a[k];x.copy(H),x.sub(P.multiplyScalar(P.dot(H))).normalize(),M.crossVectors(T,H);const w=M.dot(c[k])<0?-1:1;r.setXYZW(k,x.x,x.y,x.z,w)}for(let k=0,H=v.length;k<H;++k){const y=v[k],w=y.start,G=y.count;for(let z=w,B=w+G;z<B;z+=3)R(e.getX(z+0)),R(e.getX(z+1)),R(e.getX(z+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new xn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,u=n.count;f<u;f++)n.setXYZ(f,0,0,0);const s=new I,o=new I,r=new I,a=new I,c=new I,l=new I,h=new I,p=new I;if(e)for(let f=0,u=e.count;f<u;f+=3){const g=e.getX(f+0),_=e.getX(f+1),d=e.getX(f+2);s.fromBufferAttribute(t,g),o.fromBufferAttribute(t,_),r.fromBufferAttribute(t,d),h.subVectors(r,o),p.subVectors(s,o),h.cross(p),a.fromBufferAttribute(n,g),c.fromBufferAttribute(n,_),l.fromBufferAttribute(n,d),a.add(h),c.add(h),l.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(d,l.x,l.y,l.z)}else for(let f=0,u=t.count;f<u;f+=3)s.fromBufferAttribute(t,f+0),o.fromBufferAttribute(t,f+1),r.fromBufferAttribute(t,f+2),h.subVectors(r,o),p.subVectors(s,o),h.cross(p),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)$t.fromBufferAttribute(e,t),$t.normalize(),e.setXYZ(t,$t.x,$t.y,$t.z)}toNonIndexed(){function e(a,c){const l=a.array,h=a.itemSize,p=a.normalized,f=new l.constructor(c.length*h);let u=0,g=0;for(let _=0,d=c.length;_<d;_++){a.isInterleavedBufferAttribute?u=c[_]*a.data.stride+a.offset:u=c[_]*h;for(let m=0;m<h;m++)f[g++]=l[u++]}return new xn(f,h,p)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new jt,n=this.index.array,s=this.attributes;for(const a in s){const c=s[a],l=e(c,n);t.setAttribute(a,l)}const o=this.morphAttributes;for(const a in o){const c=[],l=o[a];for(let h=0,p=l.length;h<p;h++){const f=l[h],u=e(f,n);c.push(u)}t.morphAttributes[a]=c}t.morphTargetsRelative=this.morphTargetsRelative;const r=this.groups;for(let a=0,c=r.length;a<c;a++){const l=r[a];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const c in n){const l=n[c];e.data.attributes[c]=l.toJSON(e.data)}const s={};let o=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],h=[];for(let p=0,f=l.length;p<f;p++){const u=l[p];h.push(u.toJSON(e.data))}h.length>0&&(s[c]=h,o=!0)}o&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const r=this.groups;r.length>0&&(e.data.groups=JSON.parse(JSON.stringify(r)));const a=this.boundingSphere;return a!==null&&(e.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone(t));const s=e.attributes;for(const l in s){const h=s[l];this.setAttribute(l,h.clone(t))}const o=e.morphAttributes;for(const l in o){const h=[],p=o[l];for(let f=0,u=p.length;f<u;f++)h.push(p[f].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;const r=e.groups;for(let l=0,h=r.length;l<h;l++){const p=r[l];this.addGroup(p.start,p.count,p.materialIndex)}const a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const ql=new St,wi=new yu,ko=new ro,$l=new I,Lo=new I,Do=new I,Io=new I,ha=new I,No=new I,Yl=new I,Uo=new I;class ze extends Mt{constructor(e=new jt,t=new ri){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let o=0,r=s.length;o<r;o++){const a=s[o].name||String(o);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=o}}}}getVertexPosition(e,t){const n=this.geometry,s=n.attributes.position,o=n.morphAttributes.position,r=n.morphTargetsRelative;t.fromBufferAttribute(s,e);const a=this.morphTargetInfluences;if(o&&a){No.set(0,0,0);for(let c=0,l=o.length;c<l;c++){const h=a[c],p=o[c];h!==0&&(ha.fromBufferAttribute(p,e),r?No.addScaledVector(ha,h):No.addScaledVector(ha.sub(t),h))}t.add(No)}return t}raycast(e,t){const n=this.geometry,s=this.material,o=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ko.copy(n.boundingSphere),ko.applyMatrix4(o),wi.copy(e.ray).recast(e.near),!(ko.containsPoint(wi.origin)===!1&&(wi.intersectSphere(ko,$l)===null||wi.origin.distanceToSquared($l)>(e.far-e.near)**2))&&(ql.copy(o).invert(),wi.copy(e.ray).applyMatrix4(ql),!(n.boundingBox!==null&&wi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,wi)))}_computeIntersections(e,t,n){let s;const o=this.geometry,r=this.material,a=o.index,c=o.attributes.position,l=o.attributes.uv,h=o.attributes.uv1,p=o.attributes.normal,f=o.groups,u=o.drawRange;if(a!==null)if(Array.isArray(r))for(let g=0,_=f.length;g<_;g++){const d=f[g],m=r[d.materialIndex],v=Math.max(d.start,u.start),x=Math.min(a.count,Math.min(d.start+d.count,u.start+u.count));for(let M=v,P=x;M<P;M+=3){const T=a.getX(M),R=a.getX(M+1),k=a.getX(M+2);s=Fo(this,m,e,n,l,h,p,T,R,k),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=d.materialIndex,t.push(s))}}else{const g=Math.max(0,u.start),_=Math.min(a.count,u.start+u.count);for(let d=g,m=_;d<m;d+=3){const v=a.getX(d),x=a.getX(d+1),M=a.getX(d+2);s=Fo(this,r,e,n,l,h,p,v,x,M),s&&(s.faceIndex=Math.floor(d/3),t.push(s))}}else if(c!==void 0)if(Array.isArray(r))for(let g=0,_=f.length;g<_;g++){const d=f[g],m=r[d.materialIndex],v=Math.max(d.start,u.start),x=Math.min(c.count,Math.min(d.start+d.count,u.start+u.count));for(let M=v,P=x;M<P;M+=3){const T=M,R=M+1,k=M+2;s=Fo(this,m,e,n,l,h,p,T,R,k),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=d.materialIndex,t.push(s))}}else{const g=Math.max(0,u.start),_=Math.min(c.count,u.start+u.count);for(let d=g,m=_;d<m;d+=3){const v=d,x=d+1,M=d+2;s=Fo(this,r,e,n,l,h,p,v,x,M),s&&(s.faceIndex=Math.floor(d/3),t.push(s))}}}}function K0(i,e,t,n,s,o,r,a){let c;if(e.side===un?c=n.intersectTriangle(r,o,s,!0,a):c=n.intersectTriangle(s,o,r,e.side===di,a),c===null)return null;Uo.copy(a),Uo.applyMatrix4(i.matrixWorld);const l=t.ray.origin.distanceTo(Uo);return l<t.near||l>t.far?null:{distance:l,point:Uo.clone(),object:i}}function Fo(i,e,t,n,s,o,r,a,c,l){i.getVertexPosition(a,Lo),i.getVertexPosition(c,Do),i.getVertexPosition(l,Io);const h=K0(i,e,t,n,Lo,Do,Io,Yl);if(h){const p=new I;An.getBarycoord(Yl,Lo,Do,Io,p),s&&(h.uv=An.getInterpolatedAttribute(s,a,c,l,p,new Se)),o&&(h.uv1=An.getInterpolatedAttribute(o,a,c,l,p,new Se)),r&&(h.normal=An.getInterpolatedAttribute(r,a,c,l,p,new I),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const f={a,b:c,c:l,normal:new I,materialIndex:0};An.getNormal(Lo,Do,Io,f.normal),h.face=f,h.barycoord=p}return h}class Ut extends jt{constructor(e=1,t=1,n=1,s=1,o=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:o,depthSegments:r};const a=this;s=Math.floor(s),o=Math.floor(o),r=Math.floor(r);const c=[],l=[],h=[],p=[];let f=0,u=0;g("z","y","x",-1,-1,n,t,e,r,o,0),g("z","y","x",1,-1,n,t,-e,r,o,1),g("x","z","y",1,1,e,n,t,s,r,2),g("x","z","y",1,-1,e,n,-t,s,r,3),g("x","y","z",1,-1,e,t,n,s,o,4),g("x","y","z",-1,-1,e,t,-n,s,o,5),this.setIndex(c),this.setAttribute("position",new dt(l,3)),this.setAttribute("normal",new dt(h,3)),this.setAttribute("uv",new dt(p,2));function g(_,d,m,v,x,M,P,T,R,k,H){const y=M/R,w=P/k,G=M/2,z=P/2,B=T/2,ie=R+1,V=k+1;let ce=0,ee=0;const Te=new I;for(let Re=0;Re<V;Re++){const Me=Re*w-z;for(let $e=0;$e<ie;$e++){const ve=$e*y-G;Te[_]=ve*v,Te[d]=Me*x,Te[m]=B,l.push(Te.x,Te.y,Te.z),Te[_]=0,Te[d]=0,Te[m]=T>0?1:-1,h.push(Te.x,Te.y,Te.z),p.push($e/R),p.push(1-Re/k),ce+=1}}for(let Re=0;Re<k;Re++)for(let Me=0;Me<R;Me++){const $e=f+Me+ie*Re,ve=f+Me+ie*(Re+1),ne=f+(Me+1)+ie*(Re+1),me=f+(Me+1)+ie*Re;c.push($e,ve,me),c.push(ve,ne,me),ee+=6}a.addGroup(u,ee,H),u+=ee,f+=ce}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ut(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function Ss(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const s=i[t][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone():Array.isArray(s)?e[t][n]=s.slice():e[t][n]=s}}return e}function rn(i){const e={};for(let t=0;t<i.length;t++){const n=Ss(i[t]);for(const s in n)e[s]=n[s]}return e}function Z0(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function Eu(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:_t.workingColorSpace}const j0={clone:Ss,merge:rn};var J0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Q0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Yn extends ao{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=J0,this.fragmentShader=Q0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Ss(e.uniforms),this.uniformsGroups=Z0(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const r=this.uniforms[s].value;r&&r.isTexture?t.uniforms[s]={type:"t",value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[s]={type:"c",value:r.getHex()}:r&&r.isVector2?t.uniforms[s]={type:"v2",value:r.toArray()}:r&&r.isVector3?t.uniforms[s]={type:"v3",value:r.toArray()}:r&&r.isVector4?t.uniforms[s]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?t.uniforms[s]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?t.uniforms[s]={type:"m4",value:r.toArray()}:t.uniforms[s]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class Tu extends Mt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new St,this.projectionMatrix=new St,this.projectionMatrixInverse=new St,this.coordinateSystem=Wn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const ii=new I,Kl=new Se,Zl=new Se;class _n extends Tu{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Qs*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Vs*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Qs*2*Math.atan(Math.tan(Vs*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ii.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ii.x,ii.y).multiplyScalar(-e/ii.z),ii.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ii.x,ii.y).multiplyScalar(-e/ii.z)}getViewSize(e,t){return this.getViewBounds(e,Kl,Zl),t.subVectors(Zl,Kl)}setViewOffset(e,t,n,s,o,r){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=o,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Vs*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,o=-.5*s;const r=this.view;if(this.view!==null&&this.view.enabled){const c=r.fullWidth,l=r.fullHeight;o+=r.offsetX*s/c,t-=r.offsetY*n/l,s*=r.width/c,n*=r.height/l}const a=this.filmOffset;a!==0&&(o+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(o,o+s,t,t-n,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const ts=-90,ns=1;class ef extends Mt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new _n(ts,ns,e,t);s.layers=this.layers,this.add(s);const o=new _n(ts,ns,e,t);o.layers=this.layers,this.add(o);const r=new _n(ts,ns,e,t);r.layers=this.layers,this.add(r);const a=new _n(ts,ns,e,t);a.layers=this.layers,this.add(a);const c=new _n(ts,ns,e,t);c.layers=this.layers,this.add(c);const l=new _n(ts,ns,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,s,o,r,a,c]=t;for(const l of t)this.remove(l);if(e===Wn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),o.up.set(0,0,-1),o.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===ar)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),o.up.set(0,0,1),o.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[o,r,a,c,l,h]=this.children,p=e.getRenderTarget(),f=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,e.setRenderTarget(n,0,s),e.render(t,o),e.setRenderTarget(n,1,s),e.render(t,r),e.setRenderTarget(n,2,s),e.render(t,a),e.setRenderTarget(n,3,s),e.render(t,c),e.setRenderTarget(n,4,s),e.render(t,l),n.texture.generateMipmaps=_,e.setRenderTarget(n,5,s),e.render(t,h),e.setRenderTarget(p,f,u),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Au extends cn{constructor(e,t,n,s,o,r,a,c,l,h){e=e!==void 0?e:[],t=t!==void 0?t:_s,super(e,t,n,s,o,r,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class tf extends Ni{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Au(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Tn}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Ut(5,5,5),o=new Yn({name:"CubemapFromEquirect",uniforms:Ss(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:un,blending:ci});o.uniforms.tEquirect.value=t;const r=new ze(s,o),a=t.minFilter;return t.minFilter===Li&&(t.minFilter=Tn),new ef(1,10,this).update(e,r),t.minFilter=a,r.geometry.dispose(),r.material.dispose(),this}clear(e,t,n,s){const o=e.getRenderTarget();for(let r=0;r<6;r++)e.setRenderTarget(this,r),e.clear(t,n,s);e.setRenderTarget(o)}}const ua=new I,nf=new I,sf=new ot;class si{constructor(e=new I(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const s=ua.subVectors(n,t).cross(nf.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(ua),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const o=-(e.start.dot(this.normal)+this.constant)/s;return o<0||o>1?null:t.copy(e.start).addScaledVector(n,o)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||sf.getNormalMatrix(e),s=this.coplanarPoint(ua).applyMatrix4(e),o=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(o),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const bi=new ro,Oo=new I;class Gc{constructor(e=new si,t=new si,n=new si,s=new si,o=new si,r=new si){this.planes=[e,t,n,s,o,r]}set(e,t,n,s,o,r){const a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(o),a[5].copy(r),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Wn){const n=this.planes,s=e.elements,o=s[0],r=s[1],a=s[2],c=s[3],l=s[4],h=s[5],p=s[6],f=s[7],u=s[8],g=s[9],_=s[10],d=s[11],m=s[12],v=s[13],x=s[14],M=s[15];if(n[0].setComponents(c-o,f-l,d-u,M-m).normalize(),n[1].setComponents(c+o,f+l,d+u,M+m).normalize(),n[2].setComponents(c+r,f+h,d+g,M+v).normalize(),n[3].setComponents(c-r,f-h,d-g,M-v).normalize(),n[4].setComponents(c-a,f-p,d-_,M-x).normalize(),t===Wn)n[5].setComponents(c+a,f+p,d+_,M+x).normalize();else if(t===ar)n[5].setComponents(a,p,_,x).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),bi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),bi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(bi)}intersectsSprite(e){return bi.center.set(0,0,0),bi.radius=.7071067811865476,bi.applyMatrix4(e.matrixWorld),this.intersectsSphere(bi)}intersectsSphere(e){const t=this.planes,n=e.center,s=-e.radius;for(let o=0;o<6;o++)if(t[o].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const s=t[n];if(Oo.x=s.normal.x>0?e.max.x:e.min.x,Oo.y=s.normal.y>0?e.max.y:e.min.y,Oo.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Oo)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Cu(){let i=null,e=!1,t=null,n=null;function s(o,r){t(o,r),n=i.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(o){t=o},setContext:function(o){i=o}}}function of(i){const e=new WeakMap;function t(a,c){const l=a.array,h=a.usage,p=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),a.onUploadCallback();let u;if(l instanceof Float32Array)u=i.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?u=i.HALF_FLOAT:u=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)u=i.SHORT;else if(l instanceof Uint32Array)u=i.UNSIGNED_INT;else if(l instanceof Int32Array)u=i.INT;else if(l instanceof Int8Array)u=i.BYTE;else if(l instanceof Uint8Array)u=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)u=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:u,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:p}}function n(a,c,l){const h=c.array,p=c.updateRanges;if(i.bindBuffer(l,a),p.length===0)i.bufferSubData(l,0,h);else{p.sort((u,g)=>u.start-g.start);let f=0;for(let u=1;u<p.length;u++){const g=p[f],_=p[u];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++f,p[f]=_)}p.length=f+1;for(let u=0,g=p.length;u<g;u++){const _=p[u];i.bufferSubData(l,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function o(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=e.get(a);c&&(i.deleteBuffer(c.buffer),e.delete(a))}function r(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=e.get(a);if(l===void 0)e.set(a,t(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:s,remove:o,update:r}}class co extends jt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};const o=e/2,r=t/2,a=Math.floor(n),c=Math.floor(s),l=a+1,h=c+1,p=e/a,f=t/c,u=[],g=[],_=[],d=[];for(let m=0;m<h;m++){const v=m*f-r;for(let x=0;x<l;x++){const M=x*p-o;g.push(M,-v,0),_.push(0,0,1),d.push(x/a),d.push(1-m/c)}}for(let m=0;m<c;m++)for(let v=0;v<a;v++){const x=v+l*m,M=v+l*(m+1),P=v+1+l*(m+1),T=v+1+l*m;u.push(x,M,T),u.push(M,P,T)}this.setIndex(u),this.setAttribute("position",new dt(g,3)),this.setAttribute("normal",new dt(_,3)),this.setAttribute("uv",new dt(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new co(e.width,e.height,e.widthSegments,e.heightSegments)}}var rf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,af=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,cf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,lf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,hf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,uf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,df=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,ff=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,pf=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,mf=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,gf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,vf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,_f=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,xf=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Mf=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,yf=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Sf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,wf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,bf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Ef=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Tf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Af=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Cf=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Rf=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Pf=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,kf=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Lf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Df=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,If=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Nf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Uf="gl_FragColor = linearToOutputTexel( gl_FragColor );",Ff=`
const mat3 LINEAR_SRGB_TO_LINEAR_DISPLAY_P3 = mat3(
	vec3( 0.8224621, 0.177538, 0.0 ),
	vec3( 0.0331941, 0.9668058, 0.0 ),
	vec3( 0.0170827, 0.0723974, 0.9105199 )
);
const mat3 LINEAR_DISPLAY_P3_TO_LINEAR_SRGB = mat3(
	vec3( 1.2249401, - 0.2249404, 0.0 ),
	vec3( - 0.0420569, 1.0420571, 0.0 ),
	vec3( - 0.0196376, - 0.0786361, 1.0982735 )
);
vec4 LinearSRGBToLinearDisplayP3( in vec4 value ) {
	return vec4( value.rgb * LINEAR_SRGB_TO_LINEAR_DISPLAY_P3, value.a );
}
vec4 LinearDisplayP3ToLinearSRGB( in vec4 value ) {
	return vec4( value.rgb * LINEAR_DISPLAY_P3_TO_LINEAR_SRGB, value.a );
}
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Of=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Bf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,zf=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Hf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Gf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Vf=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Wf=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Xf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,qf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,$f=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Yf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Kf=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Zf=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,jf=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Jf=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Qf=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ep=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,tp=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,np=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,ip=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,sp=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,op=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,rp=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,ap=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,cp=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,lp=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,hp=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,up=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,dp=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
	
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,fp=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,pp=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,mp=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,gp=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,vp=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,_p=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,xp=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Mp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,yp=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Sp=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,wp=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,bp=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Ep=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Tp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ap=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Cp=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Rp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Pp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,kp=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Lp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Dp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ip=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Np=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Up=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Fp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Op=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Bp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,zp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Hp=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Gp=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Vp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Wp=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Xp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,qp=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,$p=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Yp=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Kp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Zp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,jp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Jp=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Qp=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,em=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,tm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,nm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,im=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,sm=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const om=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,rm=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,am=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cm=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,lm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,hm=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,um=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,dm=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,fm=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,pm=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,mm=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,gm=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,vm=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,_m=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,xm=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Mm=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ym=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Sm=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wm=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,bm=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Em=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Tm=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Am=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Cm=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Rm=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Pm=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,km=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Lm=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Dm=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Im=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Nm=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Um=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Fm=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Om=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,st={alphahash_fragment:rf,alphahash_pars_fragment:af,alphamap_fragment:cf,alphamap_pars_fragment:lf,alphatest_fragment:hf,alphatest_pars_fragment:uf,aomap_fragment:df,aomap_pars_fragment:ff,batching_pars_vertex:pf,batching_vertex:mf,begin_vertex:gf,beginnormal_vertex:vf,bsdfs:_f,iridescence_fragment:xf,bumpmap_pars_fragment:Mf,clipping_planes_fragment:yf,clipping_planes_pars_fragment:Sf,clipping_planes_pars_vertex:wf,clipping_planes_vertex:bf,color_fragment:Ef,color_pars_fragment:Tf,color_pars_vertex:Af,color_vertex:Cf,common:Rf,cube_uv_reflection_fragment:Pf,defaultnormal_vertex:kf,displacementmap_pars_vertex:Lf,displacementmap_vertex:Df,emissivemap_fragment:If,emissivemap_pars_fragment:Nf,colorspace_fragment:Uf,colorspace_pars_fragment:Ff,envmap_fragment:Of,envmap_common_pars_fragment:Bf,envmap_pars_fragment:zf,envmap_pars_vertex:Hf,envmap_physical_pars_fragment:Jf,envmap_vertex:Gf,fog_vertex:Vf,fog_pars_vertex:Wf,fog_fragment:Xf,fog_pars_fragment:qf,gradientmap_pars_fragment:$f,lightmap_pars_fragment:Yf,lights_lambert_fragment:Kf,lights_lambert_pars_fragment:Zf,lights_pars_begin:jf,lights_toon_fragment:Qf,lights_toon_pars_fragment:ep,lights_phong_fragment:tp,lights_phong_pars_fragment:np,lights_physical_fragment:ip,lights_physical_pars_fragment:sp,lights_fragment_begin:op,lights_fragment_maps:rp,lights_fragment_end:ap,logdepthbuf_fragment:cp,logdepthbuf_pars_fragment:lp,logdepthbuf_pars_vertex:hp,logdepthbuf_vertex:up,map_fragment:dp,map_pars_fragment:fp,map_particle_fragment:pp,map_particle_pars_fragment:mp,metalnessmap_fragment:gp,metalnessmap_pars_fragment:vp,morphinstance_vertex:_p,morphcolor_vertex:xp,morphnormal_vertex:Mp,morphtarget_pars_vertex:yp,morphtarget_vertex:Sp,normal_fragment_begin:wp,normal_fragment_maps:bp,normal_pars_fragment:Ep,normal_pars_vertex:Tp,normal_vertex:Ap,normalmap_pars_fragment:Cp,clearcoat_normal_fragment_begin:Rp,clearcoat_normal_fragment_maps:Pp,clearcoat_pars_fragment:kp,iridescence_pars_fragment:Lp,opaque_fragment:Dp,packing:Ip,premultiplied_alpha_fragment:Np,project_vertex:Up,dithering_fragment:Fp,dithering_pars_fragment:Op,roughnessmap_fragment:Bp,roughnessmap_pars_fragment:zp,shadowmap_pars_fragment:Hp,shadowmap_pars_vertex:Gp,shadowmap_vertex:Vp,shadowmask_pars_fragment:Wp,skinbase_vertex:Xp,skinning_pars_vertex:qp,skinning_vertex:$p,skinnormal_vertex:Yp,specularmap_fragment:Kp,specularmap_pars_fragment:Zp,tonemapping_fragment:jp,tonemapping_pars_fragment:Jp,transmission_fragment:Qp,transmission_pars_fragment:em,uv_pars_fragment:tm,uv_pars_vertex:nm,uv_vertex:im,worldpos_vertex:sm,background_vert:om,background_frag:rm,backgroundCube_vert:am,backgroundCube_frag:cm,cube_vert:lm,cube_frag:hm,depth_vert:um,depth_frag:dm,distanceRGBA_vert:fm,distanceRGBA_frag:pm,equirect_vert:mm,equirect_frag:gm,linedashed_vert:vm,linedashed_frag:_m,meshbasic_vert:xm,meshbasic_frag:Mm,meshlambert_vert:ym,meshlambert_frag:Sm,meshmatcap_vert:wm,meshmatcap_frag:bm,meshnormal_vert:Em,meshnormal_frag:Tm,meshphong_vert:Am,meshphong_frag:Cm,meshphysical_vert:Rm,meshphysical_frag:Pm,meshtoon_vert:km,meshtoon_frag:Lm,points_vert:Dm,points_frag:Im,shadow_vert:Nm,shadow_frag:Um,sprite_vert:Fm,sprite_frag:Om},Le={common:{diffuse:{value:new qe(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ot},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ot}},envmap:{envMap:{value:null},envMapRotation:{value:new ot},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ot}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ot}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ot},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ot},normalScale:{value:new Se(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ot},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ot}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ot}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ot}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new qe(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new qe(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0},uvTransform:{value:new ot}},sprite:{diffuse:{value:new qe(16777215)},opacity:{value:1},center:{value:new Se(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ot},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0}}},Ln={basic:{uniforms:rn([Le.common,Le.specularmap,Le.envmap,Le.aomap,Le.lightmap,Le.fog]),vertexShader:st.meshbasic_vert,fragmentShader:st.meshbasic_frag},lambert:{uniforms:rn([Le.common,Le.specularmap,Le.envmap,Le.aomap,Le.lightmap,Le.emissivemap,Le.bumpmap,Le.normalmap,Le.displacementmap,Le.fog,Le.lights,{emissive:{value:new qe(0)}}]),vertexShader:st.meshlambert_vert,fragmentShader:st.meshlambert_frag},phong:{uniforms:rn([Le.common,Le.specularmap,Le.envmap,Le.aomap,Le.lightmap,Le.emissivemap,Le.bumpmap,Le.normalmap,Le.displacementmap,Le.fog,Le.lights,{emissive:{value:new qe(0)},specular:{value:new qe(1118481)},shininess:{value:30}}]),vertexShader:st.meshphong_vert,fragmentShader:st.meshphong_frag},standard:{uniforms:rn([Le.common,Le.envmap,Le.aomap,Le.lightmap,Le.emissivemap,Le.bumpmap,Le.normalmap,Le.displacementmap,Le.roughnessmap,Le.metalnessmap,Le.fog,Le.lights,{emissive:{value:new qe(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:st.meshphysical_vert,fragmentShader:st.meshphysical_frag},toon:{uniforms:rn([Le.common,Le.aomap,Le.lightmap,Le.emissivemap,Le.bumpmap,Le.normalmap,Le.displacementmap,Le.gradientmap,Le.fog,Le.lights,{emissive:{value:new qe(0)}}]),vertexShader:st.meshtoon_vert,fragmentShader:st.meshtoon_frag},matcap:{uniforms:rn([Le.common,Le.bumpmap,Le.normalmap,Le.displacementmap,Le.fog,{matcap:{value:null}}]),vertexShader:st.meshmatcap_vert,fragmentShader:st.meshmatcap_frag},points:{uniforms:rn([Le.points,Le.fog]),vertexShader:st.points_vert,fragmentShader:st.points_frag},dashed:{uniforms:rn([Le.common,Le.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:st.linedashed_vert,fragmentShader:st.linedashed_frag},depth:{uniforms:rn([Le.common,Le.displacementmap]),vertexShader:st.depth_vert,fragmentShader:st.depth_frag},normal:{uniforms:rn([Le.common,Le.bumpmap,Le.normalmap,Le.displacementmap,{opacity:{value:1}}]),vertexShader:st.meshnormal_vert,fragmentShader:st.meshnormal_frag},sprite:{uniforms:rn([Le.sprite,Le.fog]),vertexShader:st.sprite_vert,fragmentShader:st.sprite_frag},background:{uniforms:{uvTransform:{value:new ot},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:st.background_vert,fragmentShader:st.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ot}},vertexShader:st.backgroundCube_vert,fragmentShader:st.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:st.cube_vert,fragmentShader:st.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:st.equirect_vert,fragmentShader:st.equirect_frag},distanceRGBA:{uniforms:rn([Le.common,Le.displacementmap,{referencePosition:{value:new I},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:st.distanceRGBA_vert,fragmentShader:st.distanceRGBA_frag},shadow:{uniforms:rn([Le.lights,Le.fog,{color:{value:new qe(0)},opacity:{value:1}}]),vertexShader:st.shadow_vert,fragmentShader:st.shadow_frag}};Ln.physical={uniforms:rn([Ln.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ot},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ot},clearcoatNormalScale:{value:new Se(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ot},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ot},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ot},sheen:{value:0},sheenColor:{value:new qe(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ot},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ot},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ot},transmissionSamplerSize:{value:new Se},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ot},attenuationDistance:{value:0},attenuationColor:{value:new qe(0)},specularColor:{value:new qe(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ot},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ot},anisotropyVector:{value:new Se},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ot}}]),vertexShader:st.meshphysical_vert,fragmentShader:st.meshphysical_frag};const Bo={r:0,b:0,g:0},Ei=new In,Bm=new St;function zm(i,e,t,n,s,o,r){const a=new qe(0);let c=o===!0?0:1,l,h,p=null,f=0,u=null;function g(v){let x=v.isScene===!0?v.background:null;return x&&x.isTexture&&(x=(v.backgroundBlurriness>0?t:e).get(x)),x}function _(v){let x=!1;const M=g(v);M===null?m(a,c):M&&M.isColor&&(m(M,1),x=!0);const P=i.xr.getEnvironmentBlendMode();P==="additive"?n.buffers.color.setClear(0,0,0,1,r):P==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,r),(i.autoClear||x)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function d(v,x){const M=g(x);M&&(M.isCubeTexture||M.mapping===Sr)?(h===void 0&&(h=new ze(new Ut(1,1,1),new Yn({name:"BackgroundCubeMaterial",uniforms:Ss(Ln.backgroundCube.uniforms),vertexShader:Ln.backgroundCube.vertexShader,fragmentShader:Ln.backgroundCube.fragmentShader,side:un,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(P,T,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Ei.copy(x.backgroundRotation),Ei.x*=-1,Ei.y*=-1,Ei.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Ei.y*=-1,Ei.z*=-1),h.material.uniforms.envMap.value=M,h.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(Bm.makeRotationFromEuler(Ei)),h.material.toneMapped=_t.getTransfer(M.colorSpace)!==Tt,(p!==M||f!==M.version||u!==i.toneMapping)&&(h.material.needsUpdate=!0,p=M,f=M.version,u=i.toneMapping),h.layers.enableAll(),v.unshift(h,h.geometry,h.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new ze(new co(2,2),new Yn({name:"BackgroundMaterial",uniforms:Ss(Ln.background.uniforms),vertexShader:Ln.background.vertexShader,fragmentShader:Ln.background.fragmentShader,side:di,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,l.material.toneMapped=_t.getTransfer(M.colorSpace)!==Tt,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(p!==M||f!==M.version||u!==i.toneMapping)&&(l.material.needsUpdate=!0,p=M,f=M.version,u=i.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function m(v,x){v.getRGB(Bo,Eu(i)),n.buffers.color.setClear(Bo.r,Bo.g,Bo.b,x,r)}return{getClearColor:function(){return a},setClearColor:function(v,x=1){a.set(v),c=x,m(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(v){c=v,m(a,c)},render:_,addToRenderList:d}}function Hm(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null);let o=s,r=!1;function a(y,w,G,z,B){let ie=!1;const V=p(z,G,w);o!==V&&(o=V,l(o.object)),ie=u(y,z,G,B),ie&&g(y,z,G,B),B!==null&&e.update(B,i.ELEMENT_ARRAY_BUFFER),(ie||r)&&(r=!1,M(y,w,G,z),B!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(B).buffer))}function c(){return i.createVertexArray()}function l(y){return i.bindVertexArray(y)}function h(y){return i.deleteVertexArray(y)}function p(y,w,G){const z=G.wireframe===!0;let B=n[y.id];B===void 0&&(B={},n[y.id]=B);let ie=B[w.id];ie===void 0&&(ie={},B[w.id]=ie);let V=ie[z];return V===void 0&&(V=f(c()),ie[z]=V),V}function f(y){const w=[],G=[],z=[];for(let B=0;B<t;B++)w[B]=0,G[B]=0,z[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:w,enabledAttributes:G,attributeDivisors:z,object:y,attributes:{},index:null}}function u(y,w,G,z){const B=o.attributes,ie=w.attributes;let V=0;const ce=G.getAttributes();for(const ee in ce)if(ce[ee].location>=0){const Re=B[ee];let Me=ie[ee];if(Me===void 0&&(ee==="instanceMatrix"&&y.instanceMatrix&&(Me=y.instanceMatrix),ee==="instanceColor"&&y.instanceColor&&(Me=y.instanceColor)),Re===void 0||Re.attribute!==Me||Me&&Re.data!==Me.data)return!0;V++}return o.attributesNum!==V||o.index!==z}function g(y,w,G,z){const B={},ie=w.attributes;let V=0;const ce=G.getAttributes();for(const ee in ce)if(ce[ee].location>=0){let Re=ie[ee];Re===void 0&&(ee==="instanceMatrix"&&y.instanceMatrix&&(Re=y.instanceMatrix),ee==="instanceColor"&&y.instanceColor&&(Re=y.instanceColor));const Me={};Me.attribute=Re,Re&&Re.data&&(Me.data=Re.data),B[ee]=Me,V++}o.attributes=B,o.attributesNum=V,o.index=z}function _(){const y=o.newAttributes;for(let w=0,G=y.length;w<G;w++)y[w]=0}function d(y){m(y,0)}function m(y,w){const G=o.newAttributes,z=o.enabledAttributes,B=o.attributeDivisors;G[y]=1,z[y]===0&&(i.enableVertexAttribArray(y),z[y]=1),B[y]!==w&&(i.vertexAttribDivisor(y,w),B[y]=w)}function v(){const y=o.newAttributes,w=o.enabledAttributes;for(let G=0,z=w.length;G<z;G++)w[G]!==y[G]&&(i.disableVertexAttribArray(G),w[G]=0)}function x(y,w,G,z,B,ie,V){V===!0?i.vertexAttribIPointer(y,w,G,B,ie):i.vertexAttribPointer(y,w,G,z,B,ie)}function M(y,w,G,z){_();const B=z.attributes,ie=G.getAttributes(),V=w.defaultAttributeValues;for(const ce in ie){const ee=ie[ce];if(ee.location>=0){let Te=B[ce];if(Te===void 0&&(ce==="instanceMatrix"&&y.instanceMatrix&&(Te=y.instanceMatrix),ce==="instanceColor"&&y.instanceColor&&(Te=y.instanceColor)),Te!==void 0){const Re=Te.normalized,Me=Te.itemSize,$e=e.get(Te);if($e===void 0)continue;const ve=$e.buffer,ne=$e.type,me=$e.bytesPerElement,we=ne===i.INT||ne===i.UNSIGNED_INT||Te.gpuType===Lc;if(Te.isInterleavedBufferAttribute){const xe=Te.data,He=xe.stride,Ue=Te.offset;if(xe.isInstancedInterleavedBuffer){for(let je=0;je<ee.locationSize;je++)m(ee.location+je,xe.meshPerAttribute);y.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=xe.meshPerAttribute*xe.count)}else for(let je=0;je<ee.locationSize;je++)d(ee.location+je);i.bindBuffer(i.ARRAY_BUFFER,ve);for(let je=0;je<ee.locationSize;je++)x(ee.location+je,Me/ee.locationSize,ne,Re,He*me,(Ue+Me/ee.locationSize*je)*me,we)}else{if(Te.isInstancedBufferAttribute){for(let xe=0;xe<ee.locationSize;xe++)m(ee.location+xe,Te.meshPerAttribute);y.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=Te.meshPerAttribute*Te.count)}else for(let xe=0;xe<ee.locationSize;xe++)d(ee.location+xe);i.bindBuffer(i.ARRAY_BUFFER,ve);for(let xe=0;xe<ee.locationSize;xe++)x(ee.location+xe,Me/ee.locationSize,ne,Re,Me*me,Me/ee.locationSize*xe*me,we)}}else if(V!==void 0){const Re=V[ce];if(Re!==void 0)switch(Re.length){case 2:i.vertexAttrib2fv(ee.location,Re);break;case 3:i.vertexAttrib3fv(ee.location,Re);break;case 4:i.vertexAttrib4fv(ee.location,Re);break;default:i.vertexAttrib1fv(ee.location,Re)}}}}v()}function P(){k();for(const y in n){const w=n[y];for(const G in w){const z=w[G];for(const B in z)h(z[B].object),delete z[B];delete w[G]}delete n[y]}}function T(y){if(n[y.id]===void 0)return;const w=n[y.id];for(const G in w){const z=w[G];for(const B in z)h(z[B].object),delete z[B];delete w[G]}delete n[y.id]}function R(y){for(const w in n){const G=n[w];if(G[y.id]===void 0)continue;const z=G[y.id];for(const B in z)h(z[B].object),delete z[B];delete G[y.id]}}function k(){H(),r=!0,o!==s&&(o=s,l(o.object))}function H(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:k,resetDefaultState:H,dispose:P,releaseStatesOfGeometry:T,releaseStatesOfProgram:R,initAttributes:_,enableAttribute:d,disableUnusedAttributes:v}}function Gm(i,e,t){let n;function s(l){n=l}function o(l,h){i.drawArrays(n,l,h),t.update(h,n,1)}function r(l,h,p){p!==0&&(i.drawArraysInstanced(n,l,h,p),t.update(h,n,p))}function a(l,h,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,p);let u=0;for(let g=0;g<p;g++)u+=h[g];t.update(u,n,1)}function c(l,h,p,f){if(p===0)return;const u=e.get("WEBGL_multi_draw");if(u===null)for(let g=0;g<l.length;g++)r(l[g],h[g],f[g]);else{u.multiDrawArraysInstancedWEBGL(n,l,0,h,0,f,0,p);let g=0;for(let _=0;_<p;_++)g+=h[_];for(let _=0;_<f.length;_++)t.update(g,n,f[_])}}this.setMode=s,this.render=o,this.renderInstances=r,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function Vm(i,e,t,n){let s;function o(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){const R=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function r(R){return!(R!==Cn&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(R){const k=R===so&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(R!==$n&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==Dn&&!k)}function c(R){if(R==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=t.precision!==void 0?t.precision:"highp";const h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);const p=t.logarithmicDepthBuffer===!0,f=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control");if(f===!0){const R=e.get("EXT_clip_control");R.clipControlEXT(R.LOWER_LEFT_EXT,R.ZERO_TO_ONE_EXT)}const u=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),d=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),v=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),x=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),P=g>0,T=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:o,getMaxPrecision:c,textureFormatReadable:r,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:p,reverseDepthBuffer:f,maxTextures:u,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:d,maxAttributes:m,maxVertexUniforms:v,maxVaryings:x,maxFragmentUniforms:M,vertexTextures:P,maxSamples:T}}function Wm(i){const e=this;let t=null,n=0,s=!1,o=!1;const r=new si,a=new ot,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(p,f){const u=p.length!==0||f||n!==0||s;return s=f,n=p.length,u},this.beginShadows=function(){o=!0,h(null)},this.endShadows=function(){o=!1},this.setGlobalState=function(p,f){t=h(p,f,0)},this.setState=function(p,f,u){const g=p.clippingPlanes,_=p.clipIntersection,d=p.clipShadows,m=i.get(p);if(!s||g===null||g.length===0||o&&!d)o?h(null):l();else{const v=o?0:n,x=v*4;let M=m.clippingState||null;c.value=M,M=h(g,f,x,u);for(let P=0;P!==x;++P)M[P]=t[P];m.clippingState=M,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=v}};function l(){c.value!==t&&(c.value=t,c.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(p,f,u,g){const _=p!==null?p.length:0;let d=null;if(_!==0){if(d=c.value,g!==!0||d===null){const m=u+_*4,v=f.matrixWorldInverse;a.getNormalMatrix(v),(d===null||d.length<m)&&(d=new Float32Array(m));for(let x=0,M=u;x!==_;++x,M+=4)r.copy(p[x]).applyMatrix4(v,a),r.normal.toArray(d,M),d[M+3]=r.constant}c.value=d,c.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,d}}function Xm(i){let e=new WeakMap;function t(r,a){return a===Ba?r.mapping=_s:a===za&&(r.mapping=xs),r}function n(r){if(r&&r.isTexture){const a=r.mapping;if(a===Ba||a===za)if(e.has(r)){const c=e.get(r).texture;return t(c,r.mapping)}else{const c=r.image;if(c&&c.height>0){const l=new tf(c.height);return l.fromEquirectangularTexture(i,r),e.set(r,l),r.addEventListener("dispose",s),t(l.texture,r.mapping)}else return null}}return r}function s(r){const a=r.target;a.removeEventListener("dispose",s);const c=e.get(a);c!==void 0&&(e.delete(a),c.dispose())}function o(){e=new WeakMap}return{get:n,dispose:o}}class Ru extends Tu{constructor(e=-1,t=1,n=1,s=-1,o=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=o,this.far=r,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,o,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=o,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let o=n-e,r=n+e,a=s+t,c=s-t;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;o+=l*this.view.offsetX,r=o+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(o,r,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}const cs=4,jl=[.125,.215,.35,.446,.526,.582],Pi=20,da=new Ru,Jl=new qe;let fa=null,pa=0,ma=0,ga=!1;const Ci=(1+Math.sqrt(5))/2,is=1/Ci,Ql=[new I(-Ci,is,0),new I(Ci,is,0),new I(-is,0,Ci),new I(is,0,Ci),new I(0,Ci,-is),new I(0,Ci,is),new I(-1,1,-1),new I(1,1,-1),new I(-1,1,1),new I(1,1,1)];class eh{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,s=100){fa=this._renderer.getRenderTarget(),pa=this._renderer.getActiveCubeFace(),ma=this._renderer.getActiveMipmapLevel(),ga=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const o=this._allocateTargets();return o.depthBuffer=!0,this._sceneToCubeUV(e,n,s,o),t>0&&this._blur(o,0,0,t),this._applyPMREM(o),this._cleanup(o),o}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ih(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=nh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(fa,pa,ma),this._renderer.xr.enabled=ga,e.scissorTest=!1,zo(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===_s||e.mapping===xs?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),fa=this._renderer.getRenderTarget(),pa=this._renderer.getActiveCubeFace(),ma=this._renderer.getActiveMipmapLevel(),ga=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Tn,minFilter:Tn,generateMipmaps:!1,type:so,format:Cn,colorSpace:fi,depthBuffer:!1},s=th(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=th(e,t,n);const{_lodMax:o}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=qm(o)),this._blurMaterial=$m(o,e,t)}return s}_compileMaterial(e){const t=new ze(this._lodPlanes[0],e);this._renderer.compile(t,da)}_sceneToCubeUV(e,t,n,s){const a=new _n(90,1,t,n),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],h=this._renderer,p=h.autoClear,f=h.toneMapping;h.getClearColor(Jl),h.toneMapping=li,h.autoClear=!1;const u=new ri({name:"PMREM.Background",side:un,depthWrite:!1,depthTest:!1}),g=new ze(new Ut,u);let _=!1;const d=e.background;d?d.isColor&&(u.color.copy(d),e.background=null,_=!0):(u.color.copy(Jl),_=!0);for(let m=0;m<6;m++){const v=m%3;v===0?(a.up.set(0,c[m],0),a.lookAt(l[m],0,0)):v===1?(a.up.set(0,0,c[m]),a.lookAt(0,l[m],0)):(a.up.set(0,c[m],0),a.lookAt(0,0,l[m]));const x=this._cubeSize;zo(s,v*x,m>2?x:0,x,x),h.setRenderTarget(s),_&&h.render(g,a),h.render(e,a)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=p,e.background=d}_textureToCubeUV(e,t){const n=this._renderer,s=e.mapping===_s||e.mapping===xs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=ih()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=nh());const o=s?this._cubemapMaterial:this._equirectMaterial,r=new ze(this._lodPlanes[0],o),a=o.uniforms;a.envMap.value=e;const c=this._cubeSize;zo(t,0,0,3*c,2*c),n.setRenderTarget(t),n.render(r,da)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const s=this._lodPlanes.length;for(let o=1;o<s;o++){const r=Math.sqrt(this._sigmas[o]*this._sigmas[o]-this._sigmas[o-1]*this._sigmas[o-1]),a=Ql[(s-o-1)%Ql.length];this._blur(e,o-1,o,r,a)}t.autoClear=n}_blur(e,t,n,s,o){const r=this._pingPongRenderTarget;this._halfBlur(e,r,t,n,s,"latitudinal",o),this._halfBlur(r,e,n,n,s,"longitudinal",o)}_halfBlur(e,t,n,s,o,r,a){const c=this._renderer,l=this._blurMaterial;r!=="latitudinal"&&r!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,p=new ze(this._lodPlanes[s],l),f=l.uniforms,u=this._sizeLods[n]-1,g=isFinite(o)?Math.PI/(2*u):2*Math.PI/(2*Pi-1),_=o/g,d=isFinite(o)?1+Math.floor(h*_):Pi;d>Pi&&console.warn(`sigmaRadians, ${o}, is too large and will clip, as it requested ${d} samples when the maximum is set to ${Pi}`);const m=[];let v=0;for(let R=0;R<Pi;++R){const k=R/_,H=Math.exp(-k*k/2);m.push(H),R===0?v+=H:R<d&&(v+=2*H)}for(let R=0;R<m.length;R++)m[R]=m[R]/v;f.envMap.value=e.texture,f.samples.value=d,f.weights.value=m,f.latitudinal.value=r==="latitudinal",a&&(f.poleAxis.value=a);const{_lodMax:x}=this;f.dTheta.value=g,f.mipInt.value=x-n;const M=this._sizeLods[s],P=3*M*(s>x-cs?s-x+cs:0),T=4*(this._cubeSize-M);zo(t,P,T,3*M,2*M),c.setRenderTarget(t),c.render(p,da)}}function qm(i){const e=[],t=[],n=[];let s=i;const o=i-cs+1+jl.length;for(let r=0;r<o;r++){const a=Math.pow(2,s);t.push(a);let c=1/a;r>i-cs?c=jl[r-i+cs-1]:r===0&&(c=0),n.push(c);const l=1/(a-2),h=-l,p=1+l,f=[h,h,p,h,p,p,h,h,p,p,h,p],u=6,g=6,_=3,d=2,m=1,v=new Float32Array(_*g*u),x=new Float32Array(d*g*u),M=new Float32Array(m*g*u);for(let T=0;T<u;T++){const R=T%3*2/3-1,k=T>2?0:-1,H=[R,k,0,R+2/3,k,0,R+2/3,k+1,0,R,k,0,R+2/3,k+1,0,R,k+1,0];v.set(H,_*g*T),x.set(f,d*g*T);const y=[T,T,T,T,T,T];M.set(y,m*g*T)}const P=new jt;P.setAttribute("position",new xn(v,_)),P.setAttribute("uv",new xn(x,d)),P.setAttribute("faceIndex",new xn(M,m)),e.push(P),s>cs&&s--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function th(i,e,t){const n=new Ni(i,e,t);return n.texture.mapping=Sr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function zo(i,e,t,n,s){i.viewport.set(e,t,n,s),i.scissor.set(e,t,n,s)}function $m(i,e,t){const n=new Float32Array(Pi),s=new I(0,1,0);return new Yn({name:"SphericalGaussianBlur",defines:{n:Pi,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Vc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:ci,depthTest:!1,depthWrite:!1})}function nh(){return new Yn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Vc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:ci,depthTest:!1,depthWrite:!1})}function ih(){return new Yn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Vc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:ci,depthTest:!1,depthWrite:!1})}function Vc(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Ym(i){let e=new WeakMap,t=null;function n(a){if(a&&a.isTexture){const c=a.mapping,l=c===Ba||c===za,h=c===_s||c===xs;if(l||h){let p=e.get(a);const f=p!==void 0?p.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return t===null&&(t=new eh(i)),p=l?t.fromEquirectangular(a,p):t.fromCubemap(a,p),p.texture.pmremVersion=a.pmremVersion,e.set(a,p),p.texture;if(p!==void 0)return p.texture;{const u=a.image;return l&&u&&u.height>0||h&&u&&s(u)?(t===null&&(t=new eh(i)),p=l?t.fromEquirectangular(a):t.fromCubemap(a),p.texture.pmremVersion=a.pmremVersion,e.set(a,p),a.addEventListener("dispose",o),p.texture):null}}}return a}function s(a){let c=0;const l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function o(a){const c=a.target;c.removeEventListener("dispose",o);const l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function r(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:r}}function Km(i){const e={};function t(n){if(e[n]!==void 0)return e[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const s=t(n);return s===null&&er("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function Zm(i,e,t,n){const s={},o=new WeakMap;function r(p){const f=p.target;f.index!==null&&e.remove(f.index);for(const g in f.attributes)e.remove(f.attributes[g]);for(const g in f.morphAttributes){const _=f.morphAttributes[g];for(let d=0,m=_.length;d<m;d++)e.remove(_[d])}f.removeEventListener("dispose",r),delete s[f.id];const u=o.get(f);u&&(e.remove(u),o.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,t.memory.geometries--}function a(p,f){return s[f.id]===!0||(f.addEventListener("dispose",r),s[f.id]=!0,t.memory.geometries++),f}function c(p){const f=p.attributes;for(const g in f)e.update(f[g],i.ARRAY_BUFFER);const u=p.morphAttributes;for(const g in u){const _=u[g];for(let d=0,m=_.length;d<m;d++)e.update(_[d],i.ARRAY_BUFFER)}}function l(p){const f=[],u=p.index,g=p.attributes.position;let _=0;if(u!==null){const v=u.array;_=u.version;for(let x=0,M=v.length;x<M;x+=3){const P=v[x+0],T=v[x+1],R=v[x+2];f.push(P,T,T,R,R,P)}}else if(g!==void 0){const v=g.array;_=g.version;for(let x=0,M=v.length/3-1;x<M;x+=3){const P=x+0,T=x+1,R=x+2;f.push(P,T,T,R,R,P)}}else return;const d=new(_u(f)?bu:wu)(f,1);d.version=_;const m=o.get(p);m&&e.remove(m),o.set(p,d)}function h(p){const f=o.get(p);if(f){const u=p.index;u!==null&&f.version<u.version&&l(p)}else l(p);return o.get(p)}return{get:a,update:c,getWireframeAttribute:h}}function jm(i,e,t){let n;function s(f){n=f}let o,r;function a(f){o=f.type,r=f.bytesPerElement}function c(f,u){i.drawElements(n,u,o,f*r),t.update(u,n,1)}function l(f,u,g){g!==0&&(i.drawElementsInstanced(n,u,o,f*r,g),t.update(u,n,g))}function h(f,u,g){if(g===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,o,f,0,g);let d=0;for(let m=0;m<g;m++)d+=u[m];t.update(d,n,1)}function p(f,u,g,_){if(g===0)return;const d=e.get("WEBGL_multi_draw");if(d===null)for(let m=0;m<f.length;m++)l(f[m]/r,u[m],_[m]);else{d.multiDrawElementsInstancedWEBGL(n,u,0,o,f,0,_,0,g);let m=0;for(let v=0;v<g;v++)m+=u[v];for(let v=0;v<_.length;v++)t.update(m,n,_[v])}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=p}function Jm(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(o,r,a){switch(t.calls++,r){case i.TRIANGLES:t.triangles+=a*(o/3);break;case i.LINES:t.lines+=a*(o/2);break;case i.LINE_STRIP:t.lines+=a*(o-1);break;case i.LINE_LOOP:t.lines+=a*o;break;case i.POINTS:t.points+=a*o;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",r);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function Qm(i,e,t){const n=new WeakMap,s=new It;function o(r,a,c){const l=r.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,p=h!==void 0?h.length:0;let f=n.get(a);if(f===void 0||f.count!==p){let H=function(){R.dispose(),n.delete(a),a.removeEventListener("dispose",H)};f!==void 0&&f.texture.dispose();const u=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,d=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],v=a.morphAttributes.color||[];let x=0;u===!0&&(x=1),g===!0&&(x=2),_===!0&&(x=3);let M=a.attributes.position.count*x,P=1;M>e.maxTextureSize&&(P=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);const T=new Float32Array(M*P*4*p),R=new Mu(T,M,P,p);R.type=Dn,R.needsUpdate=!0;const k=x*4;for(let y=0;y<p;y++){const w=d[y],G=m[y],z=v[y],B=M*P*4*y;for(let ie=0;ie<w.count;ie++){const V=ie*k;u===!0&&(s.fromBufferAttribute(w,ie),T[B+V+0]=s.x,T[B+V+1]=s.y,T[B+V+2]=s.z,T[B+V+3]=0),g===!0&&(s.fromBufferAttribute(G,ie),T[B+V+4]=s.x,T[B+V+5]=s.y,T[B+V+6]=s.z,T[B+V+7]=0),_===!0&&(s.fromBufferAttribute(z,ie),T[B+V+8]=s.x,T[B+V+9]=s.y,T[B+V+10]=s.z,T[B+V+11]=z.itemSize===4?s.w:1)}}f={count:p,texture:R,size:new Se(M,P)},n.set(a,f),a.addEventListener("dispose",H)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",r.morphTexture,t);else{let u=0;for(let _=0;_<l.length;_++)u+=l[_];const g=a.morphTargetsRelative?1:1-u;c.getUniforms().setValue(i,"morphTargetBaseInfluence",g),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,t),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:o}}function eg(i,e,t,n){let s=new WeakMap;function o(c){const l=n.render.frame,h=c.geometry,p=e.get(c,h);if(s.get(p)!==l&&(e.update(p),s.set(p,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){const f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return p}function r(){s=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),t.remove(l.instanceMatrix),l.instanceColor!==null&&t.remove(l.instanceColor)}return{update:o,dispose:r}}class Pu extends cn{constructor(e,t,n,s,o,r,a,c,l,h=fs){if(h!==fs&&h!==ys)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===fs&&(n=Ii),n===void 0&&h===ys&&(n=Ms),super(null,s,o,r,a,c,h,n,l),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=a!==void 0?a:hn,this.minFilter=c!==void 0?c:hn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const ku=new cn,sh=new Pu(1,1),Lu=new Mu,Du=new B0,Iu=new Au,oh=[],rh=[],ah=new Float32Array(16),ch=new Float32Array(9),lh=new Float32Array(4);function bs(i,e,t){const n=i[0];if(n<=0||n>0)return i;const s=e*t;let o=oh[s];if(o===void 0&&(o=new Float32Array(s),oh[s]=o),e!==0){n.toArray(o,0);for(let r=1,a=0;r!==e;++r)a+=t,i[r].toArray(o,a)}return o}function Xt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function qt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function br(i,e){let t=rh[e];t===void 0&&(t=new Int32Array(e),rh[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function tg(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function ng(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;i.uniform2fv(this.addr,e),qt(t,e)}}function ig(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Xt(t,e))return;i.uniform3fv(this.addr,e),qt(t,e)}}function sg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;i.uniform4fv(this.addr,e),qt(t,e)}}function og(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Xt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,n))return;lh.set(n),i.uniformMatrix2fv(this.addr,!1,lh),qt(t,n)}}function rg(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Xt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,n))return;ch.set(n),i.uniformMatrix3fv(this.addr,!1,ch),qt(t,n)}}function ag(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Xt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),qt(t,e)}else{if(Xt(t,n))return;ah.set(n),i.uniformMatrix4fv(this.addr,!1,ah),qt(t,n)}}function cg(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function lg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;i.uniform2iv(this.addr,e),qt(t,e)}}function hg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;i.uniform3iv(this.addr,e),qt(t,e)}}function ug(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;i.uniform4iv(this.addr,e),qt(t,e)}}function dg(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function fg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Xt(t,e))return;i.uniform2uiv(this.addr,e),qt(t,e)}}function pg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Xt(t,e))return;i.uniform3uiv(this.addr,e),qt(t,e)}}function mg(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Xt(t,e))return;i.uniform4uiv(this.addr,e),qt(t,e)}}function gg(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let o;this.type===i.SAMPLER_2D_SHADOW?(sh.compareFunction=vu,o=sh):o=ku,t.setTexture2D(e||o,s)}function vg(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Du,s)}function _g(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTextureCube(e||Iu,s)}function xg(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Lu,s)}function Mg(i){switch(i){case 5126:return tg;case 35664:return ng;case 35665:return ig;case 35666:return sg;case 35674:return og;case 35675:return rg;case 35676:return ag;case 5124:case 35670:return cg;case 35667:case 35671:return lg;case 35668:case 35672:return hg;case 35669:case 35673:return ug;case 5125:return dg;case 36294:return fg;case 36295:return pg;case 36296:return mg;case 35678:case 36198:case 36298:case 36306:case 35682:return gg;case 35679:case 36299:case 36307:return vg;case 35680:case 36300:case 36308:case 36293:return _g;case 36289:case 36303:case 36311:case 36292:return xg}}function yg(i,e){i.uniform1fv(this.addr,e)}function Sg(i,e){const t=bs(e,this.size,2);i.uniform2fv(this.addr,t)}function wg(i,e){const t=bs(e,this.size,3);i.uniform3fv(this.addr,t)}function bg(i,e){const t=bs(e,this.size,4);i.uniform4fv(this.addr,t)}function Eg(i,e){const t=bs(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Tg(i,e){const t=bs(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function Ag(i,e){const t=bs(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Cg(i,e){i.uniform1iv(this.addr,e)}function Rg(i,e){i.uniform2iv(this.addr,e)}function Pg(i,e){i.uniform3iv(this.addr,e)}function kg(i,e){i.uniform4iv(this.addr,e)}function Lg(i,e){i.uniform1uiv(this.addr,e)}function Dg(i,e){i.uniform2uiv(this.addr,e)}function Ig(i,e){i.uniform3uiv(this.addr,e)}function Ng(i,e){i.uniform4uiv(this.addr,e)}function Ug(i,e,t){const n=this.cache,s=e.length,o=br(t,s);Xt(n,o)||(i.uniform1iv(this.addr,o),qt(n,o));for(let r=0;r!==s;++r)t.setTexture2D(e[r]||ku,o[r])}function Fg(i,e,t){const n=this.cache,s=e.length,o=br(t,s);Xt(n,o)||(i.uniform1iv(this.addr,o),qt(n,o));for(let r=0;r!==s;++r)t.setTexture3D(e[r]||Du,o[r])}function Og(i,e,t){const n=this.cache,s=e.length,o=br(t,s);Xt(n,o)||(i.uniform1iv(this.addr,o),qt(n,o));for(let r=0;r!==s;++r)t.setTextureCube(e[r]||Iu,o[r])}function Bg(i,e,t){const n=this.cache,s=e.length,o=br(t,s);Xt(n,o)||(i.uniform1iv(this.addr,o),qt(n,o));for(let r=0;r!==s;++r)t.setTexture2DArray(e[r]||Lu,o[r])}function zg(i){switch(i){case 5126:return yg;case 35664:return Sg;case 35665:return wg;case 35666:return bg;case 35674:return Eg;case 35675:return Tg;case 35676:return Ag;case 5124:case 35670:return Cg;case 35667:case 35671:return Rg;case 35668:case 35672:return Pg;case 35669:case 35673:return kg;case 5125:return Lg;case 36294:return Dg;case 36295:return Ig;case 36296:return Ng;case 35678:case 36198:case 36298:case 36306:case 35682:return Ug;case 35679:case 36299:case 36307:return Fg;case 35680:case 36300:case 36308:case 36293:return Og;case 36289:case 36303:case 36311:case 36292:return Bg}}class Hg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Mg(t.type)}}class Gg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=zg(t.type)}}class Vg{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const s=this.seq;for(let o=0,r=s.length;o!==r;++o){const a=s[o];a.setValue(e,t[a.id],n)}}}const va=/(\w+)(\])?(\[|\.)?/g;function hh(i,e){i.seq.push(e),i.map[e.id]=e}function Wg(i,e,t){const n=i.name,s=n.length;for(va.lastIndex=0;;){const o=va.exec(n),r=va.lastIndex;let a=o[1];const c=o[2]==="]",l=o[3];if(c&&(a=a|0),l===void 0||l==="["&&r+2===s){hh(t,l===void 0?new Hg(a,i,e):new Gg(a,i,e));break}else{let p=t.map[a];p===void 0&&(p=new Vg(a),hh(t,p)),t=p}}}class tr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){const o=e.getActiveUniform(t,s),r=e.getUniformLocation(t,o.name);Wg(o,r,this)}}setValue(e,t,n,s){const o=this.map[t];o!==void 0&&o.setValue(e,n,s)}setOptional(e,t,n){const s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let o=0,r=t.length;o!==r;++o){const a=t[o],c=n[a.id];c.needsUpdate!==!1&&a.setValue(e,c.value,s)}}static seqWithValue(e,t){const n=[];for(let s=0,o=e.length;s!==o;++s){const r=e[s];r.id in t&&n.push(r)}return n}}function uh(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const Xg=37297;let qg=0;function $g(i,e){const t=i.split(`
`),n=[],s=Math.max(e-6,0),o=Math.min(e+6,t.length);for(let r=s;r<o;r++){const a=r+1;n.push(`${a===e?">":" "} ${a}: ${t[r]}`)}return n.join(`
`)}function Yg(i){const e=_t.getPrimaries(_t.workingColorSpace),t=_t.getPrimaries(i);let n;switch(e===t?n="":e===rr&&t===or?n="LinearDisplayP3ToLinearSRGB":e===or&&t===rr&&(n="LinearSRGBToLinearDisplayP3"),i){case fi:case wr:return[n,"LinearTransferOETF"];case kn:case Bc:return[n,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space:",i),[n,"LinearTransferOETF"]}}function dh(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),s=i.getShaderInfoLog(e).trim();if(n&&s==="")return"";const o=/ERROR: 0:(\d+)/.exec(s);if(o){const r=parseInt(o[1]);return t.toUpperCase()+`

`+s+`

`+$g(i.getShaderSource(e),r)}else return s}function Kg(i,e){const t=Yg(e);return`vec4 ${i}( vec4 value ) { return ${t[0]}( ${t[1]}( value ) ); }`}function Zg(i,e){let t;switch(e){case jd:t="Linear";break;case Jd:t="Reinhard";break;case Qd:t="Cineon";break;case su:t="ACESFilmic";break;case t0:t="AgX";break;case n0:t="Neutral";break;case e0:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Ho=new I;function jg(){_t.getLuminanceCoefficients(Ho);const i=Ho.x.toFixed(4),e=Ho.y.toFixed(4),t=Ho.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Jg(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Hs).join(`
`)}function Qg(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function e1(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const o=i.getActiveAttrib(e,s),r=o.name;let a=1;o.type===i.FLOAT_MAT2&&(a=2),o.type===i.FLOAT_MAT3&&(a=3),o.type===i.FLOAT_MAT4&&(a=4),t[r]={type:o.type,location:i.getAttribLocation(e,r),locationSize:a}}return t}function Hs(i){return i!==""}function fh(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function ph(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const t1=/^[ \t]*#include +<([\w\d./]+)>/gm;function gc(i){return i.replace(t1,i1)}const n1=new Map;function i1(i,e){let t=st[e];if(t===void 0){const n=n1.get(e);if(n!==void 0)t=st[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return gc(t)}const s1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function mh(i){return i.replace(s1,o1)}function o1(i,e,t,n){let s="";for(let o=parseInt(e);o<parseInt(t);o++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+o+" ]").replace(/UNROLLED_LOOP_INDEX/g,o);return s}function gh(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function r1(i){let e="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===tu?e="SHADOWMAP_TYPE_PCF":i.shadowMapType===nu?e="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Vn&&(e="SHADOWMAP_TYPE_VSM"),e}function a1(i){let e="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case _s:case xs:e="ENVMAP_TYPE_CUBE";break;case Sr:e="ENVMAP_TYPE_CUBE_UV";break}return e}function c1(i){let e="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case xs:e="ENVMAP_MODE_REFRACTION";break}return e}function l1(i){let e="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case iu:e="ENVMAP_BLENDING_MULTIPLY";break;case Kd:e="ENVMAP_BLENDING_MIX";break;case Zd:e="ENVMAP_BLENDING_ADD";break}return e}function h1(i){const e=i.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function u1(i,e,t,n){const s=i.getContext(),o=t.defines;let r=t.vertexShader,a=t.fragmentShader;const c=r1(t),l=a1(t),h=c1(t),p=l1(t),f=h1(t),u=Jg(t),g=Qg(o),_=s.createProgram();let d,m,v=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(d=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(Hs).join(`
`),d.length>0&&(d+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(Hs).join(`
`),m.length>0&&(m+=`
`)):(d=[gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Hs).join(`
`),m=[gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+p:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==li?"#define TONE_MAPPING":"",t.toneMapping!==li?st.tonemapping_pars_fragment:"",t.toneMapping!==li?Zg("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",st.colorspace_pars_fragment,Kg("linearToOutputTexel",t.outputColorSpace),jg(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Hs).join(`
`)),r=gc(r),r=fh(r,t),r=ph(r,t),a=gc(a),a=fh(a,t),a=ph(a,t),r=mh(r),a=mh(a),t.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,d=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+d,m=["#define varying in",t.glslVersion===Ll?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Ll?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const x=v+d+r,M=v+m+a,P=uh(s,s.VERTEX_SHADER,x),T=uh(s,s.FRAGMENT_SHADER,M);s.attachShader(_,P),s.attachShader(_,T),t.index0AttributeName!==void 0?s.bindAttribLocation(_,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function R(w){if(i.debug.checkShaderErrors){const G=s.getProgramInfoLog(_).trim(),z=s.getShaderInfoLog(P).trim(),B=s.getShaderInfoLog(T).trim();let ie=!0,V=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(ie=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,_,P,T);else{const ce=dh(s,P,"vertex"),ee=dh(s,T,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+w.name+`
Material Type: `+w.type+`

Program Info Log: `+G+`
`+ce+`
`+ee)}else G!==""?console.warn("THREE.WebGLProgram: Program Info Log:",G):(z===""||B==="")&&(V=!1);V&&(w.diagnostics={runnable:ie,programLog:G,vertexShader:{log:z,prefix:d},fragmentShader:{log:B,prefix:m}})}s.deleteShader(P),s.deleteShader(T),k=new tr(s,_),H=e1(s,_)}let k;this.getUniforms=function(){return k===void 0&&R(this),k};let H;this.getAttributes=function(){return H===void 0&&R(this),H};let y=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(_,Xg)),y},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=qg++,this.cacheKey=e,this.usedTimes=1,this.program=_,this.vertexShader=P,this.fragmentShader=T,this}let d1=0;class f1{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,s=this._getShaderStage(t),o=this._getShaderStage(n),r=this._getShaderCacheForMaterial(e);return r.has(s)===!1&&(r.add(s),s.usedTimes++),r.has(o)===!1&&(r.add(o),o.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new p1(e),t.set(e,n)),n}}class p1{constructor(e){this.id=d1++,this.code=e,this.usedTimes=0}}function m1(i,e,t,n,s,o,r){const a=new Hc,c=new f1,l=new Set,h=[],p=s.logarithmicDepthBuffer,f=s.reverseDepthBuffer,u=s.vertexTextures;let g=s.precision;const _={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(y){return l.add(y),y===0?"uv":`uv${y}`}function m(y,w,G,z,B){const ie=z.fog,V=B.geometry,ce=y.isMeshStandardMaterial?z.environment:null,ee=(y.isMeshStandardMaterial?t:e).get(y.envMap||ce),Te=ee&&ee.mapping===Sr?ee.image.height:null,Re=_[y.type];y.precision!==null&&(g=s.getMaxPrecision(y.precision),g!==y.precision&&console.warn("THREE.WebGLProgram.getParameters:",y.precision,"not supported, using",g,"instead."));const Me=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,$e=Me!==void 0?Me.length:0;let ve=0;V.morphAttributes.position!==void 0&&(ve=1),V.morphAttributes.normal!==void 0&&(ve=2),V.morphAttributes.color!==void 0&&(ve=3);let ne,me,we,xe;if(Re){const Jt=Ln[Re];ne=Jt.vertexShader,me=Jt.fragmentShader}else ne=y.vertexShader,me=y.fragmentShader,c.update(y),we=c.getVertexShaderID(y),xe=c.getFragmentShaderID(y);const He=i.getRenderTarget(),Ue=B.isInstancedMesh===!0,je=B.isBatchedMesh===!0,fe=!!y.map,q=!!y.matcap,A=!!ee,oe=!!y.aoMap,$=!!y.lightMap,X=!!y.bumpMap,j=!!y.normalMap,ue=!!y.displacementMap,ae=!!y.emissiveMap,C=!!y.metalnessMap,S=!!y.roughnessMap,F=y.anisotropy>0,W=y.clearcoat>0,Y=y.dispersion>0,te=y.iridescence>0,Ce=y.sheen>0,ge=y.transmission>0,pe=F&&!!y.anisotropyMap,Ne=W&&!!y.clearcoatMap,de=W&&!!y.clearcoatNormalMap,Pe=W&&!!y.clearcoatRoughnessMap,Ze=te&&!!y.iridescenceMap,Ye=te&&!!y.iridescenceThicknessMap,Ee=Ce&&!!y.sheenColorMap,Ve=Ce&&!!y.sheenRoughnessMap,Ke=!!y.specularMap,ht=!!y.specularColorMap,N=!!y.specularIntensityMap,_e=ge&&!!y.transmissionMap,Z=ge&&!!y.thicknessMap,re=!!y.gradientMap,ke=!!y.alphaMap,De=y.alphaTest>0,rt=!!y.alphaHash,Ct=!!y.extensions;let Yt=li;y.toneMapped&&(He===null||He.isXRRenderTarget===!0)&&(Yt=i.toneMapping);const ut={shaderID:Re,shaderType:y.type,shaderName:y.name,vertexShader:ne,fragmentShader:me,defines:y.defines,customVertexShaderID:we,customFragmentShaderID:xe,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:g,batching:je,batchingColor:je&&B._colorsTexture!==null,instancing:Ue,instancingColor:Ue&&B.instanceColor!==null,instancingMorph:Ue&&B.morphTexture!==null,supportsVertexTextures:u,outputColorSpace:He===null?i.outputColorSpace:He.isXRRenderTarget===!0?He.texture.colorSpace:fi,alphaToCoverage:!!y.alphaToCoverage,map:fe,matcap:q,envMap:A,envMapMode:A&&ee.mapping,envMapCubeUVHeight:Te,aoMap:oe,lightMap:$,bumpMap:X,normalMap:j,displacementMap:u&&ue,emissiveMap:ae,normalMapObjectSpace:j&&y.normalMapType===o0,normalMapTangentSpace:j&&y.normalMapType===gu,metalnessMap:C,roughnessMap:S,anisotropy:F,anisotropyMap:pe,clearcoat:W,clearcoatMap:Ne,clearcoatNormalMap:de,clearcoatRoughnessMap:Pe,dispersion:Y,iridescence:te,iridescenceMap:Ze,iridescenceThicknessMap:Ye,sheen:Ce,sheenColorMap:Ee,sheenRoughnessMap:Ve,specularMap:Ke,specularColorMap:ht,specularIntensityMap:N,transmission:ge,transmissionMap:_e,thicknessMap:Z,gradientMap:re,opaque:y.transparent===!1&&y.blending===ds&&y.alphaToCoverage===!1,alphaMap:ke,alphaTest:De,alphaHash:rt,combine:y.combine,mapUv:fe&&d(y.map.channel),aoMapUv:oe&&d(y.aoMap.channel),lightMapUv:$&&d(y.lightMap.channel),bumpMapUv:X&&d(y.bumpMap.channel),normalMapUv:j&&d(y.normalMap.channel),displacementMapUv:ue&&d(y.displacementMap.channel),emissiveMapUv:ae&&d(y.emissiveMap.channel),metalnessMapUv:C&&d(y.metalnessMap.channel),roughnessMapUv:S&&d(y.roughnessMap.channel),anisotropyMapUv:pe&&d(y.anisotropyMap.channel),clearcoatMapUv:Ne&&d(y.clearcoatMap.channel),clearcoatNormalMapUv:de&&d(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Pe&&d(y.clearcoatRoughnessMap.channel),iridescenceMapUv:Ze&&d(y.iridescenceMap.channel),iridescenceThicknessMapUv:Ye&&d(y.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&d(y.sheenColorMap.channel),sheenRoughnessMapUv:Ve&&d(y.sheenRoughnessMap.channel),specularMapUv:Ke&&d(y.specularMap.channel),specularColorMapUv:ht&&d(y.specularColorMap.channel),specularIntensityMapUv:N&&d(y.specularIntensityMap.channel),transmissionMapUv:_e&&d(y.transmissionMap.channel),thicknessMapUv:Z&&d(y.thicknessMap.channel),alphaMapUv:ke&&d(y.alphaMap.channel),vertexTangents:!!V.attributes.tangent&&(j||F),vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,pointsUvs:B.isPoints===!0&&!!V.attributes.uv&&(fe||ke),fog:!!ie,useFog:y.fog===!0,fogExp2:!!ie&&ie.isFogExp2,flatShading:y.flatShading===!0,sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:p,reverseDepthBuffer:f,skinning:B.isSkinnedMesh===!0,morphTargets:V.morphAttributes.position!==void 0,morphNormals:V.morphAttributes.normal!==void 0,morphColors:V.morphAttributes.color!==void 0,morphTargetsCount:$e,morphTextureStride:ve,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbes:w.numLightProbes,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:i.shadowMap.enabled&&G.length>0,shadowMapType:i.shadowMap.type,toneMapping:Yt,decodeVideoTexture:fe&&y.map.isVideoTexture===!0&&_t.getTransfer(y.map.colorSpace)===Tt,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===zt,flipSided:y.side===un,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:Ct&&y.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ct&&y.extensions.multiDraw===!0||je)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return ut.vertexUv1s=l.has(1),ut.vertexUv2s=l.has(2),ut.vertexUv3s=l.has(3),l.clear(),ut}function v(y){const w=[];if(y.shaderID?w.push(y.shaderID):(w.push(y.customVertexShaderID),w.push(y.customFragmentShaderID)),y.defines!==void 0)for(const G in y.defines)w.push(G),w.push(y.defines[G]);return y.isRawShaderMaterial===!1&&(x(w,y),M(w,y),w.push(i.outputColorSpace)),w.push(y.customProgramCacheKey),w.join()}function x(y,w){y.push(w.precision),y.push(w.outputColorSpace),y.push(w.envMapMode),y.push(w.envMapCubeUVHeight),y.push(w.mapUv),y.push(w.alphaMapUv),y.push(w.lightMapUv),y.push(w.aoMapUv),y.push(w.bumpMapUv),y.push(w.normalMapUv),y.push(w.displacementMapUv),y.push(w.emissiveMapUv),y.push(w.metalnessMapUv),y.push(w.roughnessMapUv),y.push(w.anisotropyMapUv),y.push(w.clearcoatMapUv),y.push(w.clearcoatNormalMapUv),y.push(w.clearcoatRoughnessMapUv),y.push(w.iridescenceMapUv),y.push(w.iridescenceThicknessMapUv),y.push(w.sheenColorMapUv),y.push(w.sheenRoughnessMapUv),y.push(w.specularMapUv),y.push(w.specularColorMapUv),y.push(w.specularIntensityMapUv),y.push(w.transmissionMapUv),y.push(w.thicknessMapUv),y.push(w.combine),y.push(w.fogExp2),y.push(w.sizeAttenuation),y.push(w.morphTargetsCount),y.push(w.morphAttributeCount),y.push(w.numDirLights),y.push(w.numPointLights),y.push(w.numSpotLights),y.push(w.numSpotLightMaps),y.push(w.numHemiLights),y.push(w.numRectAreaLights),y.push(w.numDirLightShadows),y.push(w.numPointLightShadows),y.push(w.numSpotLightShadows),y.push(w.numSpotLightShadowsWithMaps),y.push(w.numLightProbes),y.push(w.shadowMapType),y.push(w.toneMapping),y.push(w.numClippingPlanes),y.push(w.numClipIntersection),y.push(w.depthPacking)}function M(y,w){a.disableAll(),w.supportsVertexTextures&&a.enable(0),w.instancing&&a.enable(1),w.instancingColor&&a.enable(2),w.instancingMorph&&a.enable(3),w.matcap&&a.enable(4),w.envMap&&a.enable(5),w.normalMapObjectSpace&&a.enable(6),w.normalMapTangentSpace&&a.enable(7),w.clearcoat&&a.enable(8),w.iridescence&&a.enable(9),w.alphaTest&&a.enable(10),w.vertexColors&&a.enable(11),w.vertexAlphas&&a.enable(12),w.vertexUv1s&&a.enable(13),w.vertexUv2s&&a.enable(14),w.vertexUv3s&&a.enable(15),w.vertexTangents&&a.enable(16),w.anisotropy&&a.enable(17),w.alphaHash&&a.enable(18),w.batching&&a.enable(19),w.dispersion&&a.enable(20),w.batchingColor&&a.enable(21),y.push(a.mask),a.disableAll(),w.fog&&a.enable(0),w.useFog&&a.enable(1),w.flatShading&&a.enable(2),w.logarithmicDepthBuffer&&a.enable(3),w.reverseDepthBuffer&&a.enable(4),w.skinning&&a.enable(5),w.morphTargets&&a.enable(6),w.morphNormals&&a.enable(7),w.morphColors&&a.enable(8),w.premultipliedAlpha&&a.enable(9),w.shadowMapEnabled&&a.enable(10),w.doubleSided&&a.enable(11),w.flipSided&&a.enable(12),w.useDepthPacking&&a.enable(13),w.dithering&&a.enable(14),w.transmission&&a.enable(15),w.sheen&&a.enable(16),w.opaque&&a.enable(17),w.pointsUvs&&a.enable(18),w.decodeVideoTexture&&a.enable(19),w.alphaToCoverage&&a.enable(20),y.push(a.mask)}function P(y){const w=_[y.type];let G;if(w){const z=Ln[w];G=j0.clone(z.uniforms)}else G=y.uniforms;return G}function T(y,w){let G;for(let z=0,B=h.length;z<B;z++){const ie=h[z];if(ie.cacheKey===w){G=ie,++G.usedTimes;break}}return G===void 0&&(G=new u1(i,w,y,o),h.push(G)),G}function R(y){if(--y.usedTimes===0){const w=h.indexOf(y);h[w]=h[h.length-1],h.pop(),y.destroy()}}function k(y){c.remove(y)}function H(){c.dispose()}return{getParameters:m,getProgramCacheKey:v,getUniforms:P,acquireProgram:T,releaseProgram:R,releaseShaderCache:k,programs:h,dispose:H}}function g1(){let i=new WeakMap;function e(r){return i.has(r)}function t(r){let a=i.get(r);return a===void 0&&(a={},i.set(r,a)),a}function n(r){i.delete(r)}function s(r,a,c){i.get(r)[a]=c}function o(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:o}}function v1(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.z!==e.z?i.z-e.z:i.id-e.id}function vh(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function _h(){const i=[];let e=0;const t=[],n=[],s=[];function o(){e=0,t.length=0,n.length=0,s.length=0}function r(p,f,u,g,_,d){let m=i[e];return m===void 0?(m={id:p.id,object:p,geometry:f,material:u,groupOrder:g,renderOrder:p.renderOrder,z:_,group:d},i[e]=m):(m.id=p.id,m.object=p,m.geometry=f,m.material=u,m.groupOrder=g,m.renderOrder=p.renderOrder,m.z=_,m.group=d),e++,m}function a(p,f,u,g,_,d){const m=r(p,f,u,g,_,d);u.transmission>0?n.push(m):u.transparent===!0?s.push(m):t.push(m)}function c(p,f,u,g,_,d){const m=r(p,f,u,g,_,d);u.transmission>0?n.unshift(m):u.transparent===!0?s.unshift(m):t.unshift(m)}function l(p,f){t.length>1&&t.sort(p||v1),n.length>1&&n.sort(f||vh),s.length>1&&s.sort(f||vh)}function h(){for(let p=e,f=i.length;p<f;p++){const u=i[p];if(u.id===null)break;u.id=null,u.object=null,u.geometry=null,u.material=null,u.group=null}}return{opaque:t,transmissive:n,transparent:s,init:o,push:a,unshift:c,finish:h,sort:l}}function _1(){let i=new WeakMap;function e(n,s){const o=i.get(n);let r;return o===void 0?(r=new _h,i.set(n,[r])):s>=o.length?(r=new _h,o.push(r)):r=o[s],r}function t(){i=new WeakMap}return{get:e,dispose:t}}function x1(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new I,color:new qe};break;case"SpotLight":t={position:new I,direction:new I,color:new qe,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new I,color:new qe,distance:0,decay:0};break;case"HemisphereLight":t={direction:new I,skyColor:new qe,groundColor:new qe};break;case"RectAreaLight":t={color:new qe,position:new I,halfWidth:new I,halfHeight:new I};break}return i[e.id]=t,t}}}function M1(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Se};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Se};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Se,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let y1=0;function S1(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function w1(i){const e=new x1,t=M1(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new I);const s=new I,o=new St,r=new St;function a(l){let h=0,p=0,f=0;for(let H=0;H<9;H++)n.probe[H].set(0,0,0);let u=0,g=0,_=0,d=0,m=0,v=0,x=0,M=0,P=0,T=0,R=0;l.sort(S1);for(let H=0,y=l.length;H<y;H++){const w=l[H],G=w.color,z=w.intensity,B=w.distance,ie=w.shadow&&w.shadow.map?w.shadow.map.texture:null;if(w.isAmbientLight)h+=G.r*z,p+=G.g*z,f+=G.b*z;else if(w.isLightProbe){for(let V=0;V<9;V++)n.probe[V].addScaledVector(w.sh.coefficients[V],z);R++}else if(w.isDirectionalLight){const V=e.get(w);if(V.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){const ce=w.shadow,ee=t.get(w);ee.shadowIntensity=ce.intensity,ee.shadowBias=ce.bias,ee.shadowNormalBias=ce.normalBias,ee.shadowRadius=ce.radius,ee.shadowMapSize=ce.mapSize,n.directionalShadow[u]=ee,n.directionalShadowMap[u]=ie,n.directionalShadowMatrix[u]=w.shadow.matrix,v++}n.directional[u]=V,u++}else if(w.isSpotLight){const V=e.get(w);V.position.setFromMatrixPosition(w.matrixWorld),V.color.copy(G).multiplyScalar(z),V.distance=B,V.coneCos=Math.cos(w.angle),V.penumbraCos=Math.cos(w.angle*(1-w.penumbra)),V.decay=w.decay,n.spot[_]=V;const ce=w.shadow;if(w.map&&(n.spotLightMap[P]=w.map,P++,ce.updateMatrices(w),w.castShadow&&T++),n.spotLightMatrix[_]=ce.matrix,w.castShadow){const ee=t.get(w);ee.shadowIntensity=ce.intensity,ee.shadowBias=ce.bias,ee.shadowNormalBias=ce.normalBias,ee.shadowRadius=ce.radius,ee.shadowMapSize=ce.mapSize,n.spotShadow[_]=ee,n.spotShadowMap[_]=ie,M++}_++}else if(w.isRectAreaLight){const V=e.get(w);V.color.copy(G).multiplyScalar(z),V.halfWidth.set(w.width*.5,0,0),V.halfHeight.set(0,w.height*.5,0),n.rectArea[d]=V,d++}else if(w.isPointLight){const V=e.get(w);if(V.color.copy(w.color).multiplyScalar(w.intensity),V.distance=w.distance,V.decay=w.decay,w.castShadow){const ce=w.shadow,ee=t.get(w);ee.shadowIntensity=ce.intensity,ee.shadowBias=ce.bias,ee.shadowNormalBias=ce.normalBias,ee.shadowRadius=ce.radius,ee.shadowMapSize=ce.mapSize,ee.shadowCameraNear=ce.camera.near,ee.shadowCameraFar=ce.camera.far,n.pointShadow[g]=ee,n.pointShadowMap[g]=ie,n.pointShadowMatrix[g]=w.shadow.matrix,x++}n.point[g]=V,g++}else if(w.isHemisphereLight){const V=e.get(w);V.skyColor.copy(w.color).multiplyScalar(z),V.groundColor.copy(w.groundColor).multiplyScalar(z),n.hemi[m]=V,m++}}d>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Le.LTC_FLOAT_1,n.rectAreaLTC2=Le.LTC_FLOAT_2):(n.rectAreaLTC1=Le.LTC_HALF_1,n.rectAreaLTC2=Le.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=p,n.ambient[2]=f;const k=n.hash;(k.directionalLength!==u||k.pointLength!==g||k.spotLength!==_||k.rectAreaLength!==d||k.hemiLength!==m||k.numDirectionalShadows!==v||k.numPointShadows!==x||k.numSpotShadows!==M||k.numSpotMaps!==P||k.numLightProbes!==R)&&(n.directional.length=u,n.spot.length=_,n.rectArea.length=d,n.point.length=g,n.hemi.length=m,n.directionalShadow.length=v,n.directionalShadowMap.length=v,n.pointShadow.length=x,n.pointShadowMap.length=x,n.spotShadow.length=M,n.spotShadowMap.length=M,n.directionalShadowMatrix.length=v,n.pointShadowMatrix.length=x,n.spotLightMatrix.length=M+P-T,n.spotLightMap.length=P,n.numSpotLightShadowsWithMaps=T,n.numLightProbes=R,k.directionalLength=u,k.pointLength=g,k.spotLength=_,k.rectAreaLength=d,k.hemiLength=m,k.numDirectionalShadows=v,k.numPointShadows=x,k.numSpotShadows=M,k.numSpotMaps=P,k.numLightProbes=R,n.version=y1++)}function c(l,h){let p=0,f=0,u=0,g=0,_=0;const d=h.matrixWorldInverse;for(let m=0,v=l.length;m<v;m++){const x=l[m];if(x.isDirectionalLight){const M=n.directional[p];M.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(d),p++}else if(x.isSpotLight){const M=n.spot[u];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(d),M.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(d),u++}else if(x.isRectAreaLight){const M=n.rectArea[g];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(d),r.identity(),o.copy(x.matrixWorld),o.premultiply(d),r.extractRotation(o),M.halfWidth.set(x.width*.5,0,0),M.halfHeight.set(0,x.height*.5,0),M.halfWidth.applyMatrix4(r),M.halfHeight.applyMatrix4(r),g++}else if(x.isPointLight){const M=n.point[f];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(d),f++}else if(x.isHemisphereLight){const M=n.hemi[_];M.direction.setFromMatrixPosition(x.matrixWorld),M.direction.transformDirection(d),_++}}}return{setup:a,setupView:c,state:n}}function xh(i){const e=new w1(i),t=[],n=[];function s(h){l.camera=h,t.length=0,n.length=0}function o(h){t.push(h)}function r(h){n.push(h)}function a(){e.setup(t)}function c(h){e.setupView(t,h)}const l={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:o,pushShadow:r}}function b1(i){let e=new WeakMap;function t(s,o=0){const r=e.get(s);let a;return r===void 0?(a=new xh(i),e.set(s,[a])):o>=r.length?(a=new xh(i),r.push(a)):a=r[o],a}function n(){e=new WeakMap}return{get:t,dispose:n}}class Nu extends ao{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=s0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class E1 extends ao{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const T1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,A1=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function C1(i,e,t){let n=new Gc;const s=new Se,o=new Se,r=new It,a=new Nu({depthPacking:mu}),c=new E1,l={},h=t.maxTextureSize,p={[di]:un,[un]:di,[zt]:zt},f=new Yn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Se},radius:{value:4}},vertexShader:T1,fragmentShader:A1}),u=f.clone();u.defines.HORIZONTAL_PASS=1;const g=new jt;g.setAttribute("position",new xn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new ze(g,f),d=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=tu;let m=this.type;this.render=function(T,R,k){if(d.enabled===!1||d.autoUpdate===!1&&d.needsUpdate===!1||T.length===0)return;const H=i.getRenderTarget(),y=i.getActiveCubeFace(),w=i.getActiveMipmapLevel(),G=i.state;G.setBlending(ci),G.buffers.color.setClear(1,1,1,1),G.buffers.depth.setTest(!0),G.setScissorTest(!1);const z=m!==Vn&&this.type===Vn,B=m===Vn&&this.type!==Vn;for(let ie=0,V=T.length;ie<V;ie++){const ce=T[ie],ee=ce.shadow;if(ee===void 0){console.warn("THREE.WebGLShadowMap:",ce,"has no shadow.");continue}if(ee.autoUpdate===!1&&ee.needsUpdate===!1)continue;s.copy(ee.mapSize);const Te=ee.getFrameExtents();if(s.multiply(Te),o.copy(ee.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(o.x=Math.floor(h/Te.x),s.x=o.x*Te.x,ee.mapSize.x=o.x),s.y>h&&(o.y=Math.floor(h/Te.y),s.y=o.y*Te.y,ee.mapSize.y=o.y)),ee.map===null||z===!0||B===!0){const Me=this.type!==Vn?{minFilter:hn,magFilter:hn}:{};ee.map!==null&&ee.map.dispose(),ee.map=new Ni(s.x,s.y,Me),ee.map.texture.name=ce.name+".shadowMap",ee.camera.updateProjectionMatrix()}i.setRenderTarget(ee.map),i.clear();const Re=ee.getViewportCount();for(let Me=0;Me<Re;Me++){const $e=ee.getViewport(Me);r.set(o.x*$e.x,o.y*$e.y,o.x*$e.z,o.y*$e.w),G.viewport(r),ee.updateMatrices(ce,Me),n=ee.getFrustum(),M(R,k,ee.camera,ce,this.type)}ee.isPointLightShadow!==!0&&this.type===Vn&&v(ee,k),ee.needsUpdate=!1}m=this.type,d.needsUpdate=!1,i.setRenderTarget(H,y,w)};function v(T,R){const k=e.update(_);f.defines.VSM_SAMPLES!==T.blurSamples&&(f.defines.VSM_SAMPLES=T.blurSamples,u.defines.VSM_SAMPLES=T.blurSamples,f.needsUpdate=!0,u.needsUpdate=!0),T.mapPass===null&&(T.mapPass=new Ni(s.x,s.y)),f.uniforms.shadow_pass.value=T.map.texture,f.uniforms.resolution.value=T.mapSize,f.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(R,null,k,f,_,null),u.uniforms.shadow_pass.value=T.mapPass.texture,u.uniforms.resolution.value=T.mapSize,u.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(R,null,k,u,_,null)}function x(T,R,k,H){let y=null;const w=k.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(w!==void 0)y=w;else if(y=k.isPointLight===!0?c:a,i.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){const G=y.uuid,z=R.uuid;let B=l[G];B===void 0&&(B={},l[G]=B);let ie=B[z];ie===void 0&&(ie=y.clone(),B[z]=ie,R.addEventListener("dispose",P)),y=ie}if(y.visible=R.visible,y.wireframe=R.wireframe,H===Vn?y.side=R.shadowSide!==null?R.shadowSide:R.side:y.side=R.shadowSide!==null?R.shadowSide:p[R.side],y.alphaMap=R.alphaMap,y.alphaTest=R.alphaTest,y.map=R.map,y.clipShadows=R.clipShadows,y.clippingPlanes=R.clippingPlanes,y.clipIntersection=R.clipIntersection,y.displacementMap=R.displacementMap,y.displacementScale=R.displacementScale,y.displacementBias=R.displacementBias,y.wireframeLinewidth=R.wireframeLinewidth,y.linewidth=R.linewidth,k.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const G=i.properties.get(y);G.light=k}return y}function M(T,R,k,H,y){if(T.visible===!1)return;if(T.layers.test(R.layers)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&y===Vn)&&(!T.frustumCulled||n.intersectsObject(T))){T.modelViewMatrix.multiplyMatrices(k.matrixWorldInverse,T.matrixWorld);const z=e.update(T),B=T.material;if(Array.isArray(B)){const ie=z.groups;for(let V=0,ce=ie.length;V<ce;V++){const ee=ie[V],Te=B[ee.materialIndex];if(Te&&Te.visible){const Re=x(T,Te,H,y);T.onBeforeShadow(i,T,R,k,z,Re,ee),i.renderBufferDirect(k,null,z,Re,T,ee),T.onAfterShadow(i,T,R,k,z,Re,ee)}}}else if(B.visible){const ie=x(T,B,H,y);T.onBeforeShadow(i,T,R,k,z,ie,null),i.renderBufferDirect(k,null,z,ie,T,null),T.onAfterShadow(i,T,R,k,z,ie,null)}}const G=T.children;for(let z=0,B=G.length;z<B;z++)M(G[z],R,k,H,y)}function P(T){T.target.removeEventListener("dispose",P);for(const k in l){const H=l[k],y=T.target.uuid;y in H&&(H[y].dispose(),delete H[y])}}}const R1={[La]:Da,[Ia]:Fa,[Na]:Oa,[vs]:Ua,[Da]:La,[Fa]:Ia,[Oa]:Na,[Ua]:vs};function P1(i){function e(){let N=!1;const _e=new It;let Z=null;const re=new It(0,0,0,0);return{setMask:function(ke){Z!==ke&&!N&&(i.colorMask(ke,ke,ke,ke),Z=ke)},setLocked:function(ke){N=ke},setClear:function(ke,De,rt,Ct,Yt){Yt===!0&&(ke*=Ct,De*=Ct,rt*=Ct),_e.set(ke,De,rt,Ct),re.equals(_e)===!1&&(i.clearColor(ke,De,rt,Ct),re.copy(_e))},reset:function(){N=!1,Z=null,re.set(-1,0,0,0)}}}function t(){let N=!1,_e=!1,Z=null,re=null,ke=null;return{setReversed:function(De){_e=De},setTest:function(De){De?we(i.DEPTH_TEST):xe(i.DEPTH_TEST)},setMask:function(De){Z!==De&&!N&&(i.depthMask(De),Z=De)},setFunc:function(De){if(_e&&(De=R1[De]),re!==De){switch(De){case La:i.depthFunc(i.NEVER);break;case Da:i.depthFunc(i.ALWAYS);break;case Ia:i.depthFunc(i.LESS);break;case vs:i.depthFunc(i.LEQUAL);break;case Na:i.depthFunc(i.EQUAL);break;case Ua:i.depthFunc(i.GEQUAL);break;case Fa:i.depthFunc(i.GREATER);break;case Oa:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}re=De}},setLocked:function(De){N=De},setClear:function(De){ke!==De&&(i.clearDepth(De),ke=De)},reset:function(){N=!1,Z=null,re=null,ke=null}}}function n(){let N=!1,_e=null,Z=null,re=null,ke=null,De=null,rt=null,Ct=null,Yt=null;return{setTest:function(ut){N||(ut?we(i.STENCIL_TEST):xe(i.STENCIL_TEST))},setMask:function(ut){_e!==ut&&!N&&(i.stencilMask(ut),_e=ut)},setFunc:function(ut,Jt,Mn){(Z!==ut||re!==Jt||ke!==Mn)&&(i.stencilFunc(ut,Jt,Mn),Z=ut,re=Jt,ke=Mn)},setOp:function(ut,Jt,Mn){(De!==ut||rt!==Jt||Ct!==Mn)&&(i.stencilOp(ut,Jt,Mn),De=ut,rt=Jt,Ct=Mn)},setLocked:function(ut){N=ut},setClear:function(ut){Yt!==ut&&(i.clearStencil(ut),Yt=ut)},reset:function(){N=!1,_e=null,Z=null,re=null,ke=null,De=null,rt=null,Ct=null,Yt=null}}}const s=new e,o=new t,r=new n,a=new WeakMap,c=new WeakMap;let l={},h={},p=new WeakMap,f=[],u=null,g=!1,_=null,d=null,m=null,v=null,x=null,M=null,P=null,T=new qe(0,0,0),R=0,k=!1,H=null,y=null,w=null,G=null,z=null;const B=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let ie=!1,V=0;const ce=i.getParameter(i.VERSION);ce.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(ce)[1]),ie=V>=1):ce.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(ce)[1]),ie=V>=2);let ee=null,Te={};const Re=i.getParameter(i.SCISSOR_BOX),Me=i.getParameter(i.VIEWPORT),$e=new It().fromArray(Re),ve=new It().fromArray(Me);function ne(N,_e,Z,re){const ke=new Uint8Array(4),De=i.createTexture();i.bindTexture(N,De),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let rt=0;rt<Z;rt++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(_e,0,i.RGBA,1,1,re,0,i.RGBA,i.UNSIGNED_BYTE,ke):i.texImage2D(_e+rt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ke);return De}const me={};me[i.TEXTURE_2D]=ne(i.TEXTURE_2D,i.TEXTURE_2D,1),me[i.TEXTURE_CUBE_MAP]=ne(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),me[i.TEXTURE_2D_ARRAY]=ne(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),me[i.TEXTURE_3D]=ne(i.TEXTURE_3D,i.TEXTURE_3D,1,1),s.setClear(0,0,0,1),o.setClear(1),r.setClear(0),we(i.DEPTH_TEST),o.setFunc(vs),$(!1),X(Tl),we(i.CULL_FACE),A(ci);function we(N){l[N]!==!0&&(i.enable(N),l[N]=!0)}function xe(N){l[N]!==!1&&(i.disable(N),l[N]=!1)}function He(N,_e){return h[N]!==_e?(i.bindFramebuffer(N,_e),h[N]=_e,N===i.DRAW_FRAMEBUFFER&&(h[i.FRAMEBUFFER]=_e),N===i.FRAMEBUFFER&&(h[i.DRAW_FRAMEBUFFER]=_e),!0):!1}function Ue(N,_e){let Z=f,re=!1;if(N){Z=p.get(_e),Z===void 0&&(Z=[],p.set(_e,Z));const ke=N.textures;if(Z.length!==ke.length||Z[0]!==i.COLOR_ATTACHMENT0){for(let De=0,rt=ke.length;De<rt;De++)Z[De]=i.COLOR_ATTACHMENT0+De;Z.length=ke.length,re=!0}}else Z[0]!==i.BACK&&(Z[0]=i.BACK,re=!0);re&&i.drawBuffers(Z)}function je(N){return u!==N?(i.useProgram(N),u=N,!0):!1}const fe={[Ri]:i.FUNC_ADD,[Ld]:i.FUNC_SUBTRACT,[Dd]:i.FUNC_REVERSE_SUBTRACT};fe[Id]=i.MIN,fe[Nd]=i.MAX;const q={[Ud]:i.ZERO,[Fd]:i.ONE,[Od]:i.SRC_COLOR,[Pa]:i.SRC_ALPHA,[Wd]:i.SRC_ALPHA_SATURATE,[Gd]:i.DST_COLOR,[zd]:i.DST_ALPHA,[Bd]:i.ONE_MINUS_SRC_COLOR,[ka]:i.ONE_MINUS_SRC_ALPHA,[Vd]:i.ONE_MINUS_DST_COLOR,[Hd]:i.ONE_MINUS_DST_ALPHA,[Xd]:i.CONSTANT_COLOR,[qd]:i.ONE_MINUS_CONSTANT_COLOR,[$d]:i.CONSTANT_ALPHA,[Yd]:i.ONE_MINUS_CONSTANT_ALPHA};function A(N,_e,Z,re,ke,De,rt,Ct,Yt,ut){if(N===ci){g===!0&&(xe(i.BLEND),g=!1);return}if(g===!1&&(we(i.BLEND),g=!0),N!==kd){if(N!==_||ut!==k){if((d!==Ri||x!==Ri)&&(i.blendEquation(i.FUNC_ADD),d=Ri,x=Ri),ut)switch(N){case ds:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Al:i.blendFunc(i.ONE,i.ONE);break;case Cl:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Rl:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}else switch(N){case ds:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Al:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case Cl:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Rl:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}m=null,v=null,M=null,P=null,T.set(0,0,0),R=0,_=N,k=ut}return}ke=ke||_e,De=De||Z,rt=rt||re,(_e!==d||ke!==x)&&(i.blendEquationSeparate(fe[_e],fe[ke]),d=_e,x=ke),(Z!==m||re!==v||De!==M||rt!==P)&&(i.blendFuncSeparate(q[Z],q[re],q[De],q[rt]),m=Z,v=re,M=De,P=rt),(Ct.equals(T)===!1||Yt!==R)&&(i.blendColor(Ct.r,Ct.g,Ct.b,Yt),T.copy(Ct),R=Yt),_=N,k=!1}function oe(N,_e){N.side===zt?xe(i.CULL_FACE):we(i.CULL_FACE);let Z=N.side===un;_e&&(Z=!Z),$(Z),N.blending===ds&&N.transparent===!1?A(ci):A(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),s.setMask(N.colorWrite);const re=N.stencilWrite;r.setTest(re),re&&(r.setMask(N.stencilWriteMask),r.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),r.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),ue(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?we(i.SAMPLE_ALPHA_TO_COVERAGE):xe(i.SAMPLE_ALPHA_TO_COVERAGE)}function $(N){H!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),H=N)}function X(N){N!==Rd?(we(i.CULL_FACE),N!==y&&(N===Tl?i.cullFace(i.BACK):N===Pd?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):xe(i.CULL_FACE),y=N}function j(N){N!==w&&(ie&&i.lineWidth(N),w=N)}function ue(N,_e,Z){N?(we(i.POLYGON_OFFSET_FILL),(G!==_e||z!==Z)&&(i.polygonOffset(_e,Z),G=_e,z=Z)):xe(i.POLYGON_OFFSET_FILL)}function ae(N){N?we(i.SCISSOR_TEST):xe(i.SCISSOR_TEST)}function C(N){N===void 0&&(N=i.TEXTURE0+B-1),ee!==N&&(i.activeTexture(N),ee=N)}function S(N,_e,Z){Z===void 0&&(ee===null?Z=i.TEXTURE0+B-1:Z=ee);let re=Te[Z];re===void 0&&(re={type:void 0,texture:void 0},Te[Z]=re),(re.type!==N||re.texture!==_e)&&(ee!==Z&&(i.activeTexture(Z),ee=Z),i.bindTexture(N,_e||me[N]),re.type=N,re.texture=_e)}function F(){const N=Te[ee];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function W(){try{i.compressedTexImage2D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Y(){try{i.compressedTexImage3D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function te(){try{i.texSubImage2D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ce(){try{i.texSubImage3D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function ge(){try{i.compressedTexSubImage2D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function pe(){try{i.compressedTexSubImage3D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ne(){try{i.texStorage2D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function de(){try{i.texStorage3D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Pe(){try{i.texImage2D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ze(){try{i.texImage3D.apply(i,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ye(N){$e.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),$e.copy(N))}function Ee(N){ve.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),ve.copy(N))}function Ve(N,_e){let Z=c.get(_e);Z===void 0&&(Z=new WeakMap,c.set(_e,Z));let re=Z.get(N);re===void 0&&(re=i.getUniformBlockIndex(_e,N.name),Z.set(N,re))}function Ke(N,_e){const re=c.get(_e).get(N);a.get(_e)!==re&&(i.uniformBlockBinding(_e,re,N.__bindingPointIndex),a.set(_e,re))}function ht(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),l={},ee=null,Te={},h={},p=new WeakMap,f=[],u=null,g=!1,_=null,d=null,m=null,v=null,x=null,M=null,P=null,T=new qe(0,0,0),R=0,k=!1,H=null,y=null,w=null,G=null,z=null,$e.set(0,0,i.canvas.width,i.canvas.height),ve.set(0,0,i.canvas.width,i.canvas.height),s.reset(),o.reset(),r.reset()}return{buffers:{color:s,depth:o,stencil:r},enable:we,disable:xe,bindFramebuffer:He,drawBuffers:Ue,useProgram:je,setBlending:A,setMaterial:oe,setFlipSided:$,setCullFace:X,setLineWidth:j,setPolygonOffset:ue,setScissorTest:ae,activeTexture:C,bindTexture:S,unbindTexture:F,compressedTexImage2D:W,compressedTexImage3D:Y,texImage2D:Pe,texImage3D:Ze,updateUBOMapping:Ve,uniformBlockBinding:Ke,texStorage2D:Ne,texStorage3D:de,texSubImage2D:te,texSubImage3D:Ce,compressedTexSubImage2D:ge,compressedTexSubImage3D:pe,scissor:Ye,viewport:Ee,reset:ht}}function Mh(i,e,t,n){const s=k1(n);switch(t){case lu:return i*e;case uu:return i*e;case du:return i*e*2;case Nc:return i*e/s.components*s.byteLength;case Uc:return i*e/s.components*s.byteLength;case fu:return i*e*2/s.components*s.byteLength;case Fc:return i*e*2/s.components*s.byteLength;case hu:return i*e*3/s.components*s.byteLength;case Cn:return i*e*4/s.components*s.byteLength;case Oc:return i*e*4/s.components*s.byteLength;case Ko:case Zo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case jo:case Jo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Wa:case qa:return Math.max(i,16)*Math.max(e,8)/4;case Va:case Xa:return Math.max(i,8)*Math.max(e,8)/2;case $a:case Ya:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ka:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Za:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case ja:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Ja:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Qa:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case ec:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case tc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case nc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case ic:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case sc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case oc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case rc:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case ac:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case cc:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case lc:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Qo:case hc:case uc:return Math.ceil(i/4)*Math.ceil(e/4)*16;case pu:case dc:return Math.ceil(i/4)*Math.ceil(e/4)*8;case fc:case pc:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function k1(i){switch(i){case $n:case ru:return{byteLength:1,components:1};case Js:case au:case so:return{byteLength:2,components:1};case Dc:case Ic:return{byteLength:2,components:4};case Ii:case Lc:case Dn:return{byteLength:4,components:1};case cu:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}function L1(i,e,t,n,s,o,r){const a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Se,h=new WeakMap;let p;const f=new WeakMap;let u=!1;try{u=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(C,S){return u?new OffscreenCanvas(C,S):cr("canvas")}function _(C,S,F){let W=1;const Y=ae(C);if((Y.width>F||Y.height>F)&&(W=F/Math.max(Y.width,Y.height)),W<1)if(typeof HTMLImageElement<"u"&&C instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&C instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&C instanceof ImageBitmap||typeof VideoFrame<"u"&&C instanceof VideoFrame){const te=Math.floor(W*Y.width),Ce=Math.floor(W*Y.height);p===void 0&&(p=g(te,Ce));const ge=S?g(te,Ce):p;return ge.width=te,ge.height=Ce,ge.getContext("2d").drawImage(C,0,0,te,Ce),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Y.width+"x"+Y.height+") to ("+te+"x"+Ce+")."),ge}else return"data"in C&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Y.width+"x"+Y.height+")."),C;return C}function d(C){return C.generateMipmaps&&C.minFilter!==hn&&C.minFilter!==Tn}function m(C){i.generateMipmap(C)}function v(C,S,F,W,Y=!1){if(C!==null){if(i[C]!==void 0)return i[C];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+C+"'")}let te=S;if(S===i.RED&&(F===i.FLOAT&&(te=i.R32F),F===i.HALF_FLOAT&&(te=i.R16F),F===i.UNSIGNED_BYTE&&(te=i.R8)),S===i.RED_INTEGER&&(F===i.UNSIGNED_BYTE&&(te=i.R8UI),F===i.UNSIGNED_SHORT&&(te=i.R16UI),F===i.UNSIGNED_INT&&(te=i.R32UI),F===i.BYTE&&(te=i.R8I),F===i.SHORT&&(te=i.R16I),F===i.INT&&(te=i.R32I)),S===i.RG&&(F===i.FLOAT&&(te=i.RG32F),F===i.HALF_FLOAT&&(te=i.RG16F),F===i.UNSIGNED_BYTE&&(te=i.RG8)),S===i.RG_INTEGER&&(F===i.UNSIGNED_BYTE&&(te=i.RG8UI),F===i.UNSIGNED_SHORT&&(te=i.RG16UI),F===i.UNSIGNED_INT&&(te=i.RG32UI),F===i.BYTE&&(te=i.RG8I),F===i.SHORT&&(te=i.RG16I),F===i.INT&&(te=i.RG32I)),S===i.RGB_INTEGER&&(F===i.UNSIGNED_BYTE&&(te=i.RGB8UI),F===i.UNSIGNED_SHORT&&(te=i.RGB16UI),F===i.UNSIGNED_INT&&(te=i.RGB32UI),F===i.BYTE&&(te=i.RGB8I),F===i.SHORT&&(te=i.RGB16I),F===i.INT&&(te=i.RGB32I)),S===i.RGBA_INTEGER&&(F===i.UNSIGNED_BYTE&&(te=i.RGBA8UI),F===i.UNSIGNED_SHORT&&(te=i.RGBA16UI),F===i.UNSIGNED_INT&&(te=i.RGBA32UI),F===i.BYTE&&(te=i.RGBA8I),F===i.SHORT&&(te=i.RGBA16I),F===i.INT&&(te=i.RGBA32I)),S===i.RGB&&F===i.UNSIGNED_INT_5_9_9_9_REV&&(te=i.RGB9_E5),S===i.RGBA){const Ce=Y?sr:_t.getTransfer(W);F===i.FLOAT&&(te=i.RGBA32F),F===i.HALF_FLOAT&&(te=i.RGBA16F),F===i.UNSIGNED_BYTE&&(te=Ce===Tt?i.SRGB8_ALPHA8:i.RGBA8),F===i.UNSIGNED_SHORT_4_4_4_4&&(te=i.RGBA4),F===i.UNSIGNED_SHORT_5_5_5_1&&(te=i.RGB5_A1)}return(te===i.R16F||te===i.R32F||te===i.RG16F||te===i.RG32F||te===i.RGBA16F||te===i.RGBA32F)&&e.get("EXT_color_buffer_float"),te}function x(C,S){let F;return C?S===null||S===Ii||S===Ms?F=i.DEPTH24_STENCIL8:S===Dn?F=i.DEPTH32F_STENCIL8:S===Js&&(F=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):S===null||S===Ii||S===Ms?F=i.DEPTH_COMPONENT24:S===Dn?F=i.DEPTH_COMPONENT32F:S===Js&&(F=i.DEPTH_COMPONENT16),F}function M(C,S){return d(C)===!0||C.isFramebufferTexture&&C.minFilter!==hn&&C.minFilter!==Tn?Math.log2(Math.max(S.width,S.height))+1:C.mipmaps!==void 0&&C.mipmaps.length>0?C.mipmaps.length:C.isCompressedTexture&&Array.isArray(C.image)?S.mipmaps.length:1}function P(C){const S=C.target;S.removeEventListener("dispose",P),R(S),S.isVideoTexture&&h.delete(S)}function T(C){const S=C.target;S.removeEventListener("dispose",T),H(S)}function R(C){const S=n.get(C);if(S.__webglInit===void 0)return;const F=C.source,W=f.get(F);if(W){const Y=W[S.__cacheKey];Y.usedTimes--,Y.usedTimes===0&&k(C),Object.keys(W).length===0&&f.delete(F)}n.remove(C)}function k(C){const S=n.get(C);i.deleteTexture(S.__webglTexture);const F=C.source,W=f.get(F);delete W[S.__cacheKey],r.memory.textures--}function H(C){const S=n.get(C);if(C.depthTexture&&C.depthTexture.dispose(),C.isWebGLCubeRenderTarget)for(let W=0;W<6;W++){if(Array.isArray(S.__webglFramebuffer[W]))for(let Y=0;Y<S.__webglFramebuffer[W].length;Y++)i.deleteFramebuffer(S.__webglFramebuffer[W][Y]);else i.deleteFramebuffer(S.__webglFramebuffer[W]);S.__webglDepthbuffer&&i.deleteRenderbuffer(S.__webglDepthbuffer[W])}else{if(Array.isArray(S.__webglFramebuffer))for(let W=0;W<S.__webglFramebuffer.length;W++)i.deleteFramebuffer(S.__webglFramebuffer[W]);else i.deleteFramebuffer(S.__webglFramebuffer);if(S.__webglDepthbuffer&&i.deleteRenderbuffer(S.__webglDepthbuffer),S.__webglMultisampledFramebuffer&&i.deleteFramebuffer(S.__webglMultisampledFramebuffer),S.__webglColorRenderbuffer)for(let W=0;W<S.__webglColorRenderbuffer.length;W++)S.__webglColorRenderbuffer[W]&&i.deleteRenderbuffer(S.__webglColorRenderbuffer[W]);S.__webglDepthRenderbuffer&&i.deleteRenderbuffer(S.__webglDepthRenderbuffer)}const F=C.textures;for(let W=0,Y=F.length;W<Y;W++){const te=n.get(F[W]);te.__webglTexture&&(i.deleteTexture(te.__webglTexture),r.memory.textures--),n.remove(F[W])}n.remove(C)}let y=0;function w(){y=0}function G(){const C=y;return C>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+C+" texture units while this GPU supports only "+s.maxTextures),y+=1,C}function z(C){const S=[];return S.push(C.wrapS),S.push(C.wrapT),S.push(C.wrapR||0),S.push(C.magFilter),S.push(C.minFilter),S.push(C.anisotropy),S.push(C.internalFormat),S.push(C.format),S.push(C.type),S.push(C.generateMipmaps),S.push(C.premultiplyAlpha),S.push(C.flipY),S.push(C.unpackAlignment),S.push(C.colorSpace),S.join()}function B(C,S){const F=n.get(C);if(C.isVideoTexture&&j(C),C.isRenderTargetTexture===!1&&C.version>0&&F.__version!==C.version){const W=C.image;if(W===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(W.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{ve(F,C,S);return}}t.bindTexture(i.TEXTURE_2D,F.__webglTexture,i.TEXTURE0+S)}function ie(C,S){const F=n.get(C);if(C.version>0&&F.__version!==C.version){ve(F,C,S);return}t.bindTexture(i.TEXTURE_2D_ARRAY,F.__webglTexture,i.TEXTURE0+S)}function V(C,S){const F=n.get(C);if(C.version>0&&F.__version!==C.version){ve(F,C,S);return}t.bindTexture(i.TEXTURE_3D,F.__webglTexture,i.TEXTURE0+S)}function ce(C,S){const F=n.get(C);if(C.version>0&&F.__version!==C.version){ne(F,C,S);return}t.bindTexture(i.TEXTURE_CUBE_MAP,F.__webglTexture,i.TEXTURE0+S)}const ee={[Ha]:i.REPEAT,[ki]:i.CLAMP_TO_EDGE,[Ga]:i.MIRRORED_REPEAT},Te={[hn]:i.NEAREST,[i0]:i.NEAREST_MIPMAP_NEAREST,[yo]:i.NEAREST_MIPMAP_LINEAR,[Tn]:i.LINEAR,[Wr]:i.LINEAR_MIPMAP_NEAREST,[Li]:i.LINEAR_MIPMAP_LINEAR},Re={[r0]:i.NEVER,[d0]:i.ALWAYS,[a0]:i.LESS,[vu]:i.LEQUAL,[c0]:i.EQUAL,[u0]:i.GEQUAL,[l0]:i.GREATER,[h0]:i.NOTEQUAL};function Me(C,S){if(S.type===Dn&&e.has("OES_texture_float_linear")===!1&&(S.magFilter===Tn||S.magFilter===Wr||S.magFilter===yo||S.magFilter===Li||S.minFilter===Tn||S.minFilter===Wr||S.minFilter===yo||S.minFilter===Li)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(C,i.TEXTURE_WRAP_S,ee[S.wrapS]),i.texParameteri(C,i.TEXTURE_WRAP_T,ee[S.wrapT]),(C===i.TEXTURE_3D||C===i.TEXTURE_2D_ARRAY)&&i.texParameteri(C,i.TEXTURE_WRAP_R,ee[S.wrapR]),i.texParameteri(C,i.TEXTURE_MAG_FILTER,Te[S.magFilter]),i.texParameteri(C,i.TEXTURE_MIN_FILTER,Te[S.minFilter]),S.compareFunction&&(i.texParameteri(C,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(C,i.TEXTURE_COMPARE_FUNC,Re[S.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(S.magFilter===hn||S.minFilter!==yo&&S.minFilter!==Li||S.type===Dn&&e.has("OES_texture_float_linear")===!1)return;if(S.anisotropy>1||n.get(S).__currentAnisotropy){const F=e.get("EXT_texture_filter_anisotropic");i.texParameterf(C,F.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(S.anisotropy,s.getMaxAnisotropy())),n.get(S).__currentAnisotropy=S.anisotropy}}}function $e(C,S){let F=!1;C.__webglInit===void 0&&(C.__webglInit=!0,S.addEventListener("dispose",P));const W=S.source;let Y=f.get(W);Y===void 0&&(Y={},f.set(W,Y));const te=z(S);if(te!==C.__cacheKey){Y[te]===void 0&&(Y[te]={texture:i.createTexture(),usedTimes:0},r.memory.textures++,F=!0),Y[te].usedTimes++;const Ce=Y[C.__cacheKey];Ce!==void 0&&(Y[C.__cacheKey].usedTimes--,Ce.usedTimes===0&&k(S)),C.__cacheKey=te,C.__webglTexture=Y[te].texture}return F}function ve(C,S,F){let W=i.TEXTURE_2D;(S.isDataArrayTexture||S.isCompressedArrayTexture)&&(W=i.TEXTURE_2D_ARRAY),S.isData3DTexture&&(W=i.TEXTURE_3D);const Y=$e(C,S),te=S.source;t.bindTexture(W,C.__webglTexture,i.TEXTURE0+F);const Ce=n.get(te);if(te.version!==Ce.__version||Y===!0){t.activeTexture(i.TEXTURE0+F);const ge=_t.getPrimaries(_t.workingColorSpace),pe=S.colorSpace===oi?null:_t.getPrimaries(S.colorSpace),Ne=S.colorSpace===oi||ge===pe?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,S.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,S.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ne);let de=_(S.image,!1,s.maxTextureSize);de=ue(S,de);const Pe=o.convert(S.format,S.colorSpace),Ze=o.convert(S.type);let Ye=v(S.internalFormat,Pe,Ze,S.colorSpace,S.isVideoTexture);Me(W,S);let Ee;const Ve=S.mipmaps,Ke=S.isVideoTexture!==!0,ht=Ce.__version===void 0||Y===!0,N=te.dataReady,_e=M(S,de);if(S.isDepthTexture)Ye=x(S.format===ys,S.type),ht&&(Ke?t.texStorage2D(i.TEXTURE_2D,1,Ye,de.width,de.height):t.texImage2D(i.TEXTURE_2D,0,Ye,de.width,de.height,0,Pe,Ze,null));else if(S.isDataTexture)if(Ve.length>0){Ke&&ht&&t.texStorage2D(i.TEXTURE_2D,_e,Ye,Ve[0].width,Ve[0].height);for(let Z=0,re=Ve.length;Z<re;Z++)Ee=Ve[Z],Ke?N&&t.texSubImage2D(i.TEXTURE_2D,Z,0,0,Ee.width,Ee.height,Pe,Ze,Ee.data):t.texImage2D(i.TEXTURE_2D,Z,Ye,Ee.width,Ee.height,0,Pe,Ze,Ee.data);S.generateMipmaps=!1}else Ke?(ht&&t.texStorage2D(i.TEXTURE_2D,_e,Ye,de.width,de.height),N&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,de.width,de.height,Pe,Ze,de.data)):t.texImage2D(i.TEXTURE_2D,0,Ye,de.width,de.height,0,Pe,Ze,de.data);else if(S.isCompressedTexture)if(S.isCompressedArrayTexture){Ke&&ht&&t.texStorage3D(i.TEXTURE_2D_ARRAY,_e,Ye,Ve[0].width,Ve[0].height,de.depth);for(let Z=0,re=Ve.length;Z<re;Z++)if(Ee=Ve[Z],S.format!==Cn)if(Pe!==null)if(Ke){if(N)if(S.layerUpdates.size>0){const ke=Mh(Ee.width,Ee.height,S.format,S.type);for(const De of S.layerUpdates){const rt=Ee.data.subarray(De*ke/Ee.data.BYTES_PER_ELEMENT,(De+1)*ke/Ee.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Z,0,0,De,Ee.width,Ee.height,1,Pe,rt,0,0)}S.clearLayerUpdates()}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,Z,0,0,0,Ee.width,Ee.height,de.depth,Pe,Ee.data,0,0)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,Z,Ye,Ee.width,Ee.height,de.depth,0,Ee.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ke?N&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,Z,0,0,0,Ee.width,Ee.height,de.depth,Pe,Ze,Ee.data):t.texImage3D(i.TEXTURE_2D_ARRAY,Z,Ye,Ee.width,Ee.height,de.depth,0,Pe,Ze,Ee.data)}else{Ke&&ht&&t.texStorage2D(i.TEXTURE_2D,_e,Ye,Ve[0].width,Ve[0].height);for(let Z=0,re=Ve.length;Z<re;Z++)Ee=Ve[Z],S.format!==Cn?Pe!==null?Ke?N&&t.compressedTexSubImage2D(i.TEXTURE_2D,Z,0,0,Ee.width,Ee.height,Pe,Ee.data):t.compressedTexImage2D(i.TEXTURE_2D,Z,Ye,Ee.width,Ee.height,0,Ee.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ke?N&&t.texSubImage2D(i.TEXTURE_2D,Z,0,0,Ee.width,Ee.height,Pe,Ze,Ee.data):t.texImage2D(i.TEXTURE_2D,Z,Ye,Ee.width,Ee.height,0,Pe,Ze,Ee.data)}else if(S.isDataArrayTexture)if(Ke){if(ht&&t.texStorage3D(i.TEXTURE_2D_ARRAY,_e,Ye,de.width,de.height,de.depth),N)if(S.layerUpdates.size>0){const Z=Mh(de.width,de.height,S.format,S.type);for(const re of S.layerUpdates){const ke=de.data.subarray(re*Z/de.data.BYTES_PER_ELEMENT,(re+1)*Z/de.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,re,de.width,de.height,1,Pe,Ze,ke)}S.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,de.width,de.height,de.depth,Pe,Ze,de.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,Ye,de.width,de.height,de.depth,0,Pe,Ze,de.data);else if(S.isData3DTexture)Ke?(ht&&t.texStorage3D(i.TEXTURE_3D,_e,Ye,de.width,de.height,de.depth),N&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,de.width,de.height,de.depth,Pe,Ze,de.data)):t.texImage3D(i.TEXTURE_3D,0,Ye,de.width,de.height,de.depth,0,Pe,Ze,de.data);else if(S.isFramebufferTexture){if(ht)if(Ke)t.texStorage2D(i.TEXTURE_2D,_e,Ye,de.width,de.height);else{let Z=de.width,re=de.height;for(let ke=0;ke<_e;ke++)t.texImage2D(i.TEXTURE_2D,ke,Ye,Z,re,0,Pe,Ze,null),Z>>=1,re>>=1}}else if(Ve.length>0){if(Ke&&ht){const Z=ae(Ve[0]);t.texStorage2D(i.TEXTURE_2D,_e,Ye,Z.width,Z.height)}for(let Z=0,re=Ve.length;Z<re;Z++)Ee=Ve[Z],Ke?N&&t.texSubImage2D(i.TEXTURE_2D,Z,0,0,Pe,Ze,Ee):t.texImage2D(i.TEXTURE_2D,Z,Ye,Pe,Ze,Ee);S.generateMipmaps=!1}else if(Ke){if(ht){const Z=ae(de);t.texStorage2D(i.TEXTURE_2D,_e,Ye,Z.width,Z.height)}N&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,Pe,Ze,de)}else t.texImage2D(i.TEXTURE_2D,0,Ye,Pe,Ze,de);d(S)&&m(W),Ce.__version=te.version,S.onUpdate&&S.onUpdate(S)}C.__version=S.version}function ne(C,S,F){if(S.image.length!==6)return;const W=$e(C,S),Y=S.source;t.bindTexture(i.TEXTURE_CUBE_MAP,C.__webglTexture,i.TEXTURE0+F);const te=n.get(Y);if(Y.version!==te.__version||W===!0){t.activeTexture(i.TEXTURE0+F);const Ce=_t.getPrimaries(_t.workingColorSpace),ge=S.colorSpace===oi?null:_t.getPrimaries(S.colorSpace),pe=S.colorSpace===oi||Ce===ge?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,S.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,S.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,pe);const Ne=S.isCompressedTexture||S.image[0].isCompressedTexture,de=S.image[0]&&S.image[0].isDataTexture,Pe=[];for(let re=0;re<6;re++)!Ne&&!de?Pe[re]=_(S.image[re],!0,s.maxCubemapSize):Pe[re]=de?S.image[re].image:S.image[re],Pe[re]=ue(S,Pe[re]);const Ze=Pe[0],Ye=o.convert(S.format,S.colorSpace),Ee=o.convert(S.type),Ve=v(S.internalFormat,Ye,Ee,S.colorSpace),Ke=S.isVideoTexture!==!0,ht=te.__version===void 0||W===!0,N=Y.dataReady;let _e=M(S,Ze);Me(i.TEXTURE_CUBE_MAP,S);let Z;if(Ne){Ke&&ht&&t.texStorage2D(i.TEXTURE_CUBE_MAP,_e,Ve,Ze.width,Ze.height);for(let re=0;re<6;re++){Z=Pe[re].mipmaps;for(let ke=0;ke<Z.length;ke++){const De=Z[ke];S.format!==Cn?Ye!==null?Ke?N&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke,0,0,De.width,De.height,Ye,De.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke,Ve,De.width,De.height,0,De.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ke?N&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke,0,0,De.width,De.height,Ye,Ee,De.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke,Ve,De.width,De.height,0,Ye,Ee,De.data)}}}else{if(Z=S.mipmaps,Ke&&ht){Z.length>0&&_e++;const re=ae(Pe[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,_e,Ve,re.width,re.height)}for(let re=0;re<6;re++)if(de){Ke?N&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0,0,0,Pe[re].width,Pe[re].height,Ye,Ee,Pe[re].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0,Ve,Pe[re].width,Pe[re].height,0,Ye,Ee,Pe[re].data);for(let ke=0;ke<Z.length;ke++){const rt=Z[ke].image[re].image;Ke?N&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke+1,0,0,rt.width,rt.height,Ye,Ee,rt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke+1,Ve,rt.width,rt.height,0,Ye,Ee,rt.data)}}else{Ke?N&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0,0,0,Ye,Ee,Pe[re]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0,Ve,Ye,Ee,Pe[re]);for(let ke=0;ke<Z.length;ke++){const De=Z[ke];Ke?N&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke+1,0,0,Ye,Ee,De.image[re]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ke+1,Ve,Ye,Ee,De.image[re])}}}d(S)&&m(i.TEXTURE_CUBE_MAP),te.__version=Y.version,S.onUpdate&&S.onUpdate(S)}C.__version=S.version}function me(C,S,F,W,Y,te){const Ce=o.convert(F.format,F.colorSpace),ge=o.convert(F.type),pe=v(F.internalFormat,Ce,ge,F.colorSpace);if(!n.get(S).__hasExternalTextures){const de=Math.max(1,S.width>>te),Pe=Math.max(1,S.height>>te);Y===i.TEXTURE_3D||Y===i.TEXTURE_2D_ARRAY?t.texImage3D(Y,te,pe,de,Pe,S.depth,0,Ce,ge,null):t.texImage2D(Y,te,pe,de,Pe,0,Ce,ge,null)}t.bindFramebuffer(i.FRAMEBUFFER,C),X(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,W,Y,n.get(F).__webglTexture,0,$(S)):(Y===i.TEXTURE_2D||Y>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Y<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,W,Y,n.get(F).__webglTexture,te),t.bindFramebuffer(i.FRAMEBUFFER,null)}function we(C,S,F){if(i.bindRenderbuffer(i.RENDERBUFFER,C),S.depthBuffer){const W=S.depthTexture,Y=W&&W.isDepthTexture?W.type:null,te=x(S.stencilBuffer,Y),Ce=S.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ge=$(S);X(S)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ge,te,S.width,S.height):F?i.renderbufferStorageMultisample(i.RENDERBUFFER,ge,te,S.width,S.height):i.renderbufferStorage(i.RENDERBUFFER,te,S.width,S.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Ce,i.RENDERBUFFER,C)}else{const W=S.textures;for(let Y=0;Y<W.length;Y++){const te=W[Y],Ce=o.convert(te.format,te.colorSpace),ge=o.convert(te.type),pe=v(te.internalFormat,Ce,ge,te.colorSpace),Ne=$(S);F&&X(S)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ne,pe,S.width,S.height):X(S)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ne,pe,S.width,S.height):i.renderbufferStorage(i.RENDERBUFFER,pe,S.width,S.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function xe(C,S){if(S&&S.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(i.FRAMEBUFFER,C),!(S.depthTexture&&S.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");(!n.get(S.depthTexture).__webglTexture||S.depthTexture.image.width!==S.width||S.depthTexture.image.height!==S.height)&&(S.depthTexture.image.width=S.width,S.depthTexture.image.height=S.height,S.depthTexture.needsUpdate=!0),B(S.depthTexture,0);const W=n.get(S.depthTexture).__webglTexture,Y=$(S);if(S.depthTexture.format===fs)X(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,W,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,W,0);else if(S.depthTexture.format===ys)X(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,W,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,W,0);else throw new Error("Unknown depthTexture format")}function He(C){const S=n.get(C),F=C.isWebGLCubeRenderTarget===!0;if(S.__boundDepthTexture!==C.depthTexture){const W=C.depthTexture;if(S.__depthDisposeCallback&&S.__depthDisposeCallback(),W){const Y=()=>{delete S.__boundDepthTexture,delete S.__depthDisposeCallback,W.removeEventListener("dispose",Y)};W.addEventListener("dispose",Y),S.__depthDisposeCallback=Y}S.__boundDepthTexture=W}if(C.depthTexture&&!S.__autoAllocateDepthBuffer){if(F)throw new Error("target.depthTexture not supported in Cube render targets");xe(S.__webglFramebuffer,C)}else if(F){S.__webglDepthbuffer=[];for(let W=0;W<6;W++)if(t.bindFramebuffer(i.FRAMEBUFFER,S.__webglFramebuffer[W]),S.__webglDepthbuffer[W]===void 0)S.__webglDepthbuffer[W]=i.createRenderbuffer(),we(S.__webglDepthbuffer[W],C,!1);else{const Y=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,te=S.__webglDepthbuffer[W];i.bindRenderbuffer(i.RENDERBUFFER,te),i.framebufferRenderbuffer(i.FRAMEBUFFER,Y,i.RENDERBUFFER,te)}}else if(t.bindFramebuffer(i.FRAMEBUFFER,S.__webglFramebuffer),S.__webglDepthbuffer===void 0)S.__webglDepthbuffer=i.createRenderbuffer(),we(S.__webglDepthbuffer,C,!1);else{const W=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Y=S.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Y),i.framebufferRenderbuffer(i.FRAMEBUFFER,W,i.RENDERBUFFER,Y)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function Ue(C,S,F){const W=n.get(C);S!==void 0&&me(W.__webglFramebuffer,C,C.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),F!==void 0&&He(C)}function je(C){const S=C.texture,F=n.get(C),W=n.get(S);C.addEventListener("dispose",T);const Y=C.textures,te=C.isWebGLCubeRenderTarget===!0,Ce=Y.length>1;if(Ce||(W.__webglTexture===void 0&&(W.__webglTexture=i.createTexture()),W.__version=S.version,r.memory.textures++),te){F.__webglFramebuffer=[];for(let ge=0;ge<6;ge++)if(S.mipmaps&&S.mipmaps.length>0){F.__webglFramebuffer[ge]=[];for(let pe=0;pe<S.mipmaps.length;pe++)F.__webglFramebuffer[ge][pe]=i.createFramebuffer()}else F.__webglFramebuffer[ge]=i.createFramebuffer()}else{if(S.mipmaps&&S.mipmaps.length>0){F.__webglFramebuffer=[];for(let ge=0;ge<S.mipmaps.length;ge++)F.__webglFramebuffer[ge]=i.createFramebuffer()}else F.__webglFramebuffer=i.createFramebuffer();if(Ce)for(let ge=0,pe=Y.length;ge<pe;ge++){const Ne=n.get(Y[ge]);Ne.__webglTexture===void 0&&(Ne.__webglTexture=i.createTexture(),r.memory.textures++)}if(C.samples>0&&X(C)===!1){F.__webglMultisampledFramebuffer=i.createFramebuffer(),F.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,F.__webglMultisampledFramebuffer);for(let ge=0;ge<Y.length;ge++){const pe=Y[ge];F.__webglColorRenderbuffer[ge]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,F.__webglColorRenderbuffer[ge]);const Ne=o.convert(pe.format,pe.colorSpace),de=o.convert(pe.type),Pe=v(pe.internalFormat,Ne,de,pe.colorSpace,C.isXRRenderTarget===!0),Ze=$(C);i.renderbufferStorageMultisample(i.RENDERBUFFER,Ze,Pe,C.width,C.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ge,i.RENDERBUFFER,F.__webglColorRenderbuffer[ge])}i.bindRenderbuffer(i.RENDERBUFFER,null),C.depthBuffer&&(F.__webglDepthRenderbuffer=i.createRenderbuffer(),we(F.__webglDepthRenderbuffer,C,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(te){t.bindTexture(i.TEXTURE_CUBE_MAP,W.__webglTexture),Me(i.TEXTURE_CUBE_MAP,S);for(let ge=0;ge<6;ge++)if(S.mipmaps&&S.mipmaps.length>0)for(let pe=0;pe<S.mipmaps.length;pe++)me(F.__webglFramebuffer[ge][pe],C,S,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,pe);else me(F.__webglFramebuffer[ge],C,S,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0);d(S)&&m(i.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(Ce){for(let ge=0,pe=Y.length;ge<pe;ge++){const Ne=Y[ge],de=n.get(Ne);t.bindTexture(i.TEXTURE_2D,de.__webglTexture),Me(i.TEXTURE_2D,Ne),me(F.__webglFramebuffer,C,Ne,i.COLOR_ATTACHMENT0+ge,i.TEXTURE_2D,0),d(Ne)&&m(i.TEXTURE_2D)}t.unbindTexture()}else{let ge=i.TEXTURE_2D;if((C.isWebGL3DRenderTarget||C.isWebGLArrayRenderTarget)&&(ge=C.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ge,W.__webglTexture),Me(ge,S),S.mipmaps&&S.mipmaps.length>0)for(let pe=0;pe<S.mipmaps.length;pe++)me(F.__webglFramebuffer[pe],C,S,i.COLOR_ATTACHMENT0,ge,pe);else me(F.__webglFramebuffer,C,S,i.COLOR_ATTACHMENT0,ge,0);d(S)&&m(ge),t.unbindTexture()}C.depthBuffer&&He(C)}function fe(C){const S=C.textures;for(let F=0,W=S.length;F<W;F++){const Y=S[F];if(d(Y)){const te=C.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:i.TEXTURE_2D,Ce=n.get(Y).__webglTexture;t.bindTexture(te,Ce),m(te),t.unbindTexture()}}}const q=[],A=[];function oe(C){if(C.samples>0){if(X(C)===!1){const S=C.textures,F=C.width,W=C.height;let Y=i.COLOR_BUFFER_BIT;const te=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Ce=n.get(C),ge=S.length>1;if(ge)for(let pe=0;pe<S.length;pe++)t.bindFramebuffer(i.FRAMEBUFFER,Ce.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+pe,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,Ce.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+pe,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,Ce.__webglMultisampledFramebuffer),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ce.__webglFramebuffer);for(let pe=0;pe<S.length;pe++){if(C.resolveDepthBuffer&&(C.depthBuffer&&(Y|=i.DEPTH_BUFFER_BIT),C.stencilBuffer&&C.resolveStencilBuffer&&(Y|=i.STENCIL_BUFFER_BIT)),ge){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Ce.__webglColorRenderbuffer[pe]);const Ne=n.get(S[pe]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,Ne,0)}i.blitFramebuffer(0,0,F,W,0,0,F,W,Y,i.NEAREST),c===!0&&(q.length=0,A.length=0,q.push(i.COLOR_ATTACHMENT0+pe),C.depthBuffer&&C.resolveDepthBuffer===!1&&(q.push(te),A.push(te),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,A)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,q))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ge)for(let pe=0;pe<S.length;pe++){t.bindFramebuffer(i.FRAMEBUFFER,Ce.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+pe,i.RENDERBUFFER,Ce.__webglColorRenderbuffer[pe]);const Ne=n.get(S[pe]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,Ce.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+pe,i.TEXTURE_2D,Ne,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ce.__webglMultisampledFramebuffer)}else if(C.depthBuffer&&C.resolveDepthBuffer===!1&&c){const S=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[S])}}}function $(C){return Math.min(s.maxSamples,C.samples)}function X(C){const S=n.get(C);return C.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&S.__useRenderToTexture!==!1}function j(C){const S=r.render.frame;h.get(C)!==S&&(h.set(C,S),C.update())}function ue(C,S){const F=C.colorSpace,W=C.format,Y=C.type;return C.isCompressedTexture===!0||C.isVideoTexture===!0||F!==fi&&F!==oi&&(_t.getTransfer(F)===Tt?(W!==Cn||Y!==$n)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",F)),S}function ae(C){return typeof HTMLImageElement<"u"&&C instanceof HTMLImageElement?(l.width=C.naturalWidth||C.width,l.height=C.naturalHeight||C.height):typeof VideoFrame<"u"&&C instanceof VideoFrame?(l.width=C.displayWidth,l.height=C.displayHeight):(l.width=C.width,l.height=C.height),l}this.allocateTextureUnit=G,this.resetTextureUnits=w,this.setTexture2D=B,this.setTexture2DArray=ie,this.setTexture3D=V,this.setTextureCube=ce,this.rebindTextures=Ue,this.setupRenderTarget=je,this.updateRenderTargetMipmap=fe,this.updateMultisampleRenderTarget=oe,this.setupDepthRenderbuffer=He,this.setupFrameBufferTexture=me,this.useMultisampledRTT=X}function D1(i,e){function t(n,s=oi){let o;const r=_t.getTransfer(s);if(n===$n)return i.UNSIGNED_BYTE;if(n===Dc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Ic)return i.UNSIGNED_SHORT_5_5_5_1;if(n===cu)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===ru)return i.BYTE;if(n===au)return i.SHORT;if(n===Js)return i.UNSIGNED_SHORT;if(n===Lc)return i.INT;if(n===Ii)return i.UNSIGNED_INT;if(n===Dn)return i.FLOAT;if(n===so)return i.HALF_FLOAT;if(n===lu)return i.ALPHA;if(n===hu)return i.RGB;if(n===Cn)return i.RGBA;if(n===uu)return i.LUMINANCE;if(n===du)return i.LUMINANCE_ALPHA;if(n===fs)return i.DEPTH_COMPONENT;if(n===ys)return i.DEPTH_STENCIL;if(n===Nc)return i.RED;if(n===Uc)return i.RED_INTEGER;if(n===fu)return i.RG;if(n===Fc)return i.RG_INTEGER;if(n===Oc)return i.RGBA_INTEGER;if(n===Ko||n===Zo||n===jo||n===Jo)if(r===Tt)if(o=e.get("WEBGL_compressed_texture_s3tc_srgb"),o!==null){if(n===Ko)return o.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Zo)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===jo)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Jo)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(o=e.get("WEBGL_compressed_texture_s3tc"),o!==null){if(n===Ko)return o.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Zo)return o.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===jo)return o.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Jo)return o.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Va||n===Wa||n===Xa||n===qa)if(o=e.get("WEBGL_compressed_texture_pvrtc"),o!==null){if(n===Va)return o.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Wa)return o.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Xa)return o.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===qa)return o.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===$a||n===Ya||n===Ka)if(o=e.get("WEBGL_compressed_texture_etc"),o!==null){if(n===$a||n===Ya)return r===Tt?o.COMPRESSED_SRGB8_ETC2:o.COMPRESSED_RGB8_ETC2;if(n===Ka)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:o.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Za||n===ja||n===Ja||n===Qa||n===ec||n===tc||n===nc||n===ic||n===sc||n===oc||n===rc||n===ac||n===cc||n===lc)if(o=e.get("WEBGL_compressed_texture_astc"),o!==null){if(n===Za)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:o.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ja)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:o.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Ja)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:o.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Qa)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:o.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===ec)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:o.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===tc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:o.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===nc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:o.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===ic)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:o.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===sc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:o.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===oc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:o.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===rc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:o.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ac)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:o.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===cc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:o.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===lc)return r===Tt?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:o.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Qo||n===hc||n===uc)if(o=e.get("EXT_texture_compression_bptc"),o!==null){if(n===Qo)return r===Tt?o.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:o.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===hc)return o.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===uc)return o.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===pu||n===dc||n===fc||n===pc)if(o=e.get("EXT_texture_compression_rgtc"),o!==null){if(n===Qo)return o.COMPRESSED_RED_RGTC1_EXT;if(n===dc)return o.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===fc)return o.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===pc)return o.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Ms?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}class I1 extends _n{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class Ot extends Mt{constructor(){super(),this.isGroup=!0,this.type="Group"}}const N1={type:"move"};class _a{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ot,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ot,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new I,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new I),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ot,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new I,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new I),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,o=null,r=null;const a=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){r=!0;for(const _ of e.hand.values()){const d=t.getJointPose(_,n),m=this._getHandJoint(l,_);d!==null&&(m.matrix.fromArray(d.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=d.radius),m.visible=d!==null}const h=l.joints["index-finger-tip"],p=l.joints["thumb-tip"],f=h.position.distanceTo(p.position),u=.02,g=.005;l.inputState.pinching&&f>u+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&f<=u-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(o=t.getPose(e.gripSpace,n),o!==null&&(c.matrix.fromArray(o.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,o.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(o.linearVelocity)):c.hasLinearVelocity=!1,o.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(o.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&o!==null&&(s=o),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(N1)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=o!==null),l!==null&&(l.visible=r!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Ot;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const U1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,F1=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class O1{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,n){if(this.texture===null){const s=new cn,o=e.properties.get(s);o.__webglTexture=t.texture,(t.depthNear!=n.depthNear||t.depthFar!=n.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new Yn({vertexShader:U1,fragmentShader:F1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ze(new co(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class B1 extends ws{constructor(e,t){super();const n=this;let s=null,o=1,r=null,a="local-floor",c=1,l=null,h=null,p=null,f=null,u=null,g=null;const _=new O1,d=t.getContextAttributes();let m=null,v=null;const x=[],M=[],P=new Se;let T=null;const R=new _n;R.layers.enable(1),R.viewport=new It;const k=new _n;k.layers.enable(2),k.viewport=new It;const H=[R,k],y=new I1;y.layers.enable(1),y.layers.enable(2);let w=null,G=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(ne){let me=x[ne];return me===void 0&&(me=new _a,x[ne]=me),me.getTargetRaySpace()},this.getControllerGrip=function(ne){let me=x[ne];return me===void 0&&(me=new _a,x[ne]=me),me.getGripSpace()},this.getHand=function(ne){let me=x[ne];return me===void 0&&(me=new _a,x[ne]=me),me.getHandSpace()};function z(ne){const me=M.indexOf(ne.inputSource);if(me===-1)return;const we=x[me];we!==void 0&&(we.update(ne.inputSource,ne.frame,l||r),we.dispatchEvent({type:ne.type,data:ne.inputSource}))}function B(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",B),s.removeEventListener("inputsourceschange",ie);for(let ne=0;ne<x.length;ne++){const me=M[ne];me!==null&&(M[ne]=null,x[ne].disconnect(me))}w=null,G=null,_.reset(),e.setRenderTarget(m),u=null,f=null,p=null,s=null,v=null,ve.stop(),n.isPresenting=!1,e.setPixelRatio(T),e.setSize(P.width,P.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(ne){o=ne,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(ne){a=ne,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||r},this.setReferenceSpace=function(ne){l=ne},this.getBaseLayer=function(){return f!==null?f:u},this.getBinding=function(){return p},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(ne){if(s=ne,s!==null){if(m=e.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",B),s.addEventListener("inputsourceschange",ie),d.xrCompatible!==!0&&await t.makeXRCompatible(),T=e.getPixelRatio(),e.getSize(P),s.renderState.layers===void 0){const me={antialias:d.antialias,alpha:!0,depth:d.depth,stencil:d.stencil,framebufferScaleFactor:o};u=new XRWebGLLayer(s,t,me),s.updateRenderState({baseLayer:u}),e.setPixelRatio(1),e.setSize(u.framebufferWidth,u.framebufferHeight,!1),v=new Ni(u.framebufferWidth,u.framebufferHeight,{format:Cn,type:$n,colorSpace:e.outputColorSpace,stencilBuffer:d.stencil})}else{let me=null,we=null,xe=null;d.depth&&(xe=d.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,me=d.stencil?ys:fs,we=d.stencil?Ms:Ii);const He={colorFormat:t.RGBA8,depthFormat:xe,scaleFactor:o};p=new XRWebGLBinding(s,t),f=p.createProjectionLayer(He),s.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),v=new Ni(f.textureWidth,f.textureHeight,{format:Cn,type:$n,depthTexture:new Pu(f.textureWidth,f.textureHeight,we,void 0,void 0,void 0,void 0,void 0,void 0,me),stencilBuffer:d.stencil,colorSpace:e.outputColorSpace,samples:d.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,r=await s.requestReferenceSpace(a),ve.setContext(s),ve.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function ie(ne){for(let me=0;me<ne.removed.length;me++){const we=ne.removed[me],xe=M.indexOf(we);xe>=0&&(M[xe]=null,x[xe].disconnect(we))}for(let me=0;me<ne.added.length;me++){const we=ne.added[me];let xe=M.indexOf(we);if(xe===-1){for(let Ue=0;Ue<x.length;Ue++)if(Ue>=M.length){M.push(we),xe=Ue;break}else if(M[Ue]===null){M[Ue]=we,xe=Ue;break}if(xe===-1)break}const He=x[xe];He&&He.connect(we)}}const V=new I,ce=new I;function ee(ne,me,we){V.setFromMatrixPosition(me.matrixWorld),ce.setFromMatrixPosition(we.matrixWorld);const xe=V.distanceTo(ce),He=me.projectionMatrix.elements,Ue=we.projectionMatrix.elements,je=He[14]/(He[10]-1),fe=He[14]/(He[10]+1),q=(He[9]+1)/He[5],A=(He[9]-1)/He[5],oe=(He[8]-1)/He[0],$=(Ue[8]+1)/Ue[0],X=je*oe,j=je*$,ue=xe/(-oe+$),ae=ue*-oe;if(me.matrixWorld.decompose(ne.position,ne.quaternion,ne.scale),ne.translateX(ae),ne.translateZ(ue),ne.matrixWorld.compose(ne.position,ne.quaternion,ne.scale),ne.matrixWorldInverse.copy(ne.matrixWorld).invert(),He[10]===-1)ne.projectionMatrix.copy(me.projectionMatrix),ne.projectionMatrixInverse.copy(me.projectionMatrixInverse);else{const C=je+ue,S=fe+ue,F=X-ae,W=j+(xe-ae),Y=q*fe/S*C,te=A*fe/S*C;ne.projectionMatrix.makePerspective(F,W,Y,te,C,S),ne.projectionMatrixInverse.copy(ne.projectionMatrix).invert()}}function Te(ne,me){me===null?ne.matrixWorld.copy(ne.matrix):ne.matrixWorld.multiplyMatrices(me.matrixWorld,ne.matrix),ne.matrixWorldInverse.copy(ne.matrixWorld).invert()}this.updateCamera=function(ne){if(s===null)return;let me=ne.near,we=ne.far;_.texture!==null&&(_.depthNear>0&&(me=_.depthNear),_.depthFar>0&&(we=_.depthFar)),y.near=k.near=R.near=me,y.far=k.far=R.far=we,(w!==y.near||G!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),w=y.near,G=y.far);const xe=ne.parent,He=y.cameras;Te(y,xe);for(let Ue=0;Ue<He.length;Ue++)Te(He[Ue],xe);He.length===2?ee(y,R,k):y.projectionMatrix.copy(R.projectionMatrix),Re(ne,y,xe)};function Re(ne,me,we){we===null?ne.matrix.copy(me.matrixWorld):(ne.matrix.copy(we.matrixWorld),ne.matrix.invert(),ne.matrix.multiply(me.matrixWorld)),ne.matrix.decompose(ne.position,ne.quaternion,ne.scale),ne.updateMatrixWorld(!0),ne.projectionMatrix.copy(me.projectionMatrix),ne.projectionMatrixInverse.copy(me.projectionMatrixInverse),ne.isPerspectiveCamera&&(ne.fov=Qs*2*Math.atan(1/ne.projectionMatrix.elements[5]),ne.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(f===null&&u===null))return c},this.setFoveation=function(ne){c=ne,f!==null&&(f.fixedFoveation=ne),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=ne)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(y)};let Me=null;function $e(ne,me){if(h=me.getViewerPose(l||r),g=me,h!==null){const we=h.views;u!==null&&(e.setRenderTargetFramebuffer(v,u.framebuffer),e.setRenderTarget(v));let xe=!1;we.length!==y.cameras.length&&(y.cameras.length=0,xe=!0);for(let Ue=0;Ue<we.length;Ue++){const je=we[Ue];let fe=null;if(u!==null)fe=u.getViewport(je);else{const A=p.getViewSubImage(f,je);fe=A.viewport,Ue===0&&(e.setRenderTargetTextures(v,A.colorTexture,f.ignoreDepthValues?void 0:A.depthStencilTexture),e.setRenderTarget(v))}let q=H[Ue];q===void 0&&(q=new _n,q.layers.enable(Ue),q.viewport=new It,H[Ue]=q),q.matrix.fromArray(je.transform.matrix),q.matrix.decompose(q.position,q.quaternion,q.scale),q.projectionMatrix.fromArray(je.projectionMatrix),q.projectionMatrixInverse.copy(q.projectionMatrix).invert(),q.viewport.set(fe.x,fe.y,fe.width,fe.height),Ue===0&&(y.matrix.copy(q.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),xe===!0&&y.cameras.push(q)}const He=s.enabledFeatures;if(He&&He.includes("depth-sensing")){const Ue=p.getDepthInformation(we[0]);Ue&&Ue.isValid&&Ue.texture&&_.init(e,Ue,s.renderState)}}for(let we=0;we<x.length;we++){const xe=M[we],He=x[we];xe!==null&&He!==void 0&&He.update(xe,me,l||r)}Me&&Me(ne,me),me.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:me}),g=null}const ve=new Cu;ve.setAnimationLoop($e),this.setAnimationLoop=function(ne){Me=ne},this.dispose=function(){}}}const Ti=new In,z1=new St;function H1(i,e){function t(d,m){d.matrixAutoUpdate===!0&&d.updateMatrix(),m.value.copy(d.matrix)}function n(d,m){m.color.getRGB(d.fogColor.value,Eu(i)),m.isFog?(d.fogNear.value=m.near,d.fogFar.value=m.far):m.isFogExp2&&(d.fogDensity.value=m.density)}function s(d,m,v,x,M){m.isMeshBasicMaterial||m.isMeshLambertMaterial?o(d,m):m.isMeshToonMaterial?(o(d,m),p(d,m)):m.isMeshPhongMaterial?(o(d,m),h(d,m)):m.isMeshStandardMaterial?(o(d,m),f(d,m),m.isMeshPhysicalMaterial&&u(d,m,M)):m.isMeshMatcapMaterial?(o(d,m),g(d,m)):m.isMeshDepthMaterial?o(d,m):m.isMeshDistanceMaterial?(o(d,m),_(d,m)):m.isMeshNormalMaterial?o(d,m):m.isLineBasicMaterial?(r(d,m),m.isLineDashedMaterial&&a(d,m)):m.isPointsMaterial?c(d,m,v,x):m.isSpriteMaterial?l(d,m):m.isShadowMaterial?(d.color.value.copy(m.color),d.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function o(d,m){d.opacity.value=m.opacity,m.color&&d.diffuse.value.copy(m.color),m.emissive&&d.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(d.map.value=m.map,t(m.map,d.mapTransform)),m.alphaMap&&(d.alphaMap.value=m.alphaMap,t(m.alphaMap,d.alphaMapTransform)),m.bumpMap&&(d.bumpMap.value=m.bumpMap,t(m.bumpMap,d.bumpMapTransform),d.bumpScale.value=m.bumpScale,m.side===un&&(d.bumpScale.value*=-1)),m.normalMap&&(d.normalMap.value=m.normalMap,t(m.normalMap,d.normalMapTransform),d.normalScale.value.copy(m.normalScale),m.side===un&&d.normalScale.value.negate()),m.displacementMap&&(d.displacementMap.value=m.displacementMap,t(m.displacementMap,d.displacementMapTransform),d.displacementScale.value=m.displacementScale,d.displacementBias.value=m.displacementBias),m.emissiveMap&&(d.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,d.emissiveMapTransform)),m.specularMap&&(d.specularMap.value=m.specularMap,t(m.specularMap,d.specularMapTransform)),m.alphaTest>0&&(d.alphaTest.value=m.alphaTest);const v=e.get(m),x=v.envMap,M=v.envMapRotation;x&&(d.envMap.value=x,Ti.copy(M),Ti.x*=-1,Ti.y*=-1,Ti.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Ti.y*=-1,Ti.z*=-1),d.envMapRotation.value.setFromMatrix4(z1.makeRotationFromEuler(Ti)),d.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,d.reflectivity.value=m.reflectivity,d.ior.value=m.ior,d.refractionRatio.value=m.refractionRatio),m.lightMap&&(d.lightMap.value=m.lightMap,d.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,d.lightMapTransform)),m.aoMap&&(d.aoMap.value=m.aoMap,d.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,d.aoMapTransform))}function r(d,m){d.diffuse.value.copy(m.color),d.opacity.value=m.opacity,m.map&&(d.map.value=m.map,t(m.map,d.mapTransform))}function a(d,m){d.dashSize.value=m.dashSize,d.totalSize.value=m.dashSize+m.gapSize,d.scale.value=m.scale}function c(d,m,v,x){d.diffuse.value.copy(m.color),d.opacity.value=m.opacity,d.size.value=m.size*v,d.scale.value=x*.5,m.map&&(d.map.value=m.map,t(m.map,d.uvTransform)),m.alphaMap&&(d.alphaMap.value=m.alphaMap,t(m.alphaMap,d.alphaMapTransform)),m.alphaTest>0&&(d.alphaTest.value=m.alphaTest)}function l(d,m){d.diffuse.value.copy(m.color),d.opacity.value=m.opacity,d.rotation.value=m.rotation,m.map&&(d.map.value=m.map,t(m.map,d.mapTransform)),m.alphaMap&&(d.alphaMap.value=m.alphaMap,t(m.alphaMap,d.alphaMapTransform)),m.alphaTest>0&&(d.alphaTest.value=m.alphaTest)}function h(d,m){d.specular.value.copy(m.specular),d.shininess.value=Math.max(m.shininess,1e-4)}function p(d,m){m.gradientMap&&(d.gradientMap.value=m.gradientMap)}function f(d,m){d.metalness.value=m.metalness,m.metalnessMap&&(d.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,d.metalnessMapTransform)),d.roughness.value=m.roughness,m.roughnessMap&&(d.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,d.roughnessMapTransform)),m.envMap&&(d.envMapIntensity.value=m.envMapIntensity)}function u(d,m,v){d.ior.value=m.ior,m.sheen>0&&(d.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),d.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(d.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,d.sheenColorMapTransform)),m.sheenRoughnessMap&&(d.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,d.sheenRoughnessMapTransform))),m.clearcoat>0&&(d.clearcoat.value=m.clearcoat,d.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(d.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,d.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(d.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,d.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(d.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,d.clearcoatNormalMapTransform),d.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===un&&d.clearcoatNormalScale.value.negate())),m.dispersion>0&&(d.dispersion.value=m.dispersion),m.iridescence>0&&(d.iridescence.value=m.iridescence,d.iridescenceIOR.value=m.iridescenceIOR,d.iridescenceThicknessMinimum.value=m.iridescenceThicknessRange[0],d.iridescenceThicknessMaximum.value=m.iridescenceThicknessRange[1],m.iridescenceMap&&(d.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,d.iridescenceMapTransform)),m.iridescenceThicknessMap&&(d.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,d.iridescenceThicknessMapTransform))),m.transmission>0&&(d.transmission.value=m.transmission,d.transmissionSamplerMap.value=v.texture,d.transmissionSamplerSize.value.set(v.width,v.height),m.transmissionMap&&(d.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,d.transmissionMapTransform)),d.thickness.value=m.thickness,m.thicknessMap&&(d.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,d.thicknessMapTransform)),d.attenuationDistance.value=m.attenuationDistance,d.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(d.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(d.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,d.anisotropyMapTransform))),d.specularIntensity.value=m.specularIntensity,d.specularColor.value.copy(m.specularColor),m.specularColorMap&&(d.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,d.specularColorMapTransform)),m.specularIntensityMap&&(d.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,d.specularIntensityMapTransform))}function g(d,m){m.matcap&&(d.matcap.value=m.matcap)}function _(d,m){const v=e.get(m).light;d.referencePosition.value.setFromMatrixPosition(v.matrixWorld),d.nearDistance.value=v.shadow.camera.near,d.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function G1(i,e,t,n){let s={},o={},r=[];const a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(v,x){const M=x.program;n.uniformBlockBinding(v,M)}function l(v,x){let M=s[v.id];M===void 0&&(g(v),M=h(v),s[v.id]=M,v.addEventListener("dispose",d));const P=x.program;n.updateUBOMapping(v,P);const T=e.render.frame;o[v.id]!==T&&(f(v),o[v.id]=T)}function h(v){const x=p();v.__bindingPointIndex=x;const M=i.createBuffer(),P=v.__size,T=v.usage;return i.bindBuffer(i.UNIFORM_BUFFER,M),i.bufferData(i.UNIFORM_BUFFER,P,T),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,x,M),M}function p(){for(let v=0;v<a;v++)if(r.indexOf(v)===-1)return r.push(v),v;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(v){const x=s[v.id],M=v.uniforms,P=v.__cache;i.bindBuffer(i.UNIFORM_BUFFER,x);for(let T=0,R=M.length;T<R;T++){const k=Array.isArray(M[T])?M[T]:[M[T]];for(let H=0,y=k.length;H<y;H++){const w=k[H];if(u(w,T,H,P)===!0){const G=w.__offset,z=Array.isArray(w.value)?w.value:[w.value];let B=0;for(let ie=0;ie<z.length;ie++){const V=z[ie],ce=_(V);typeof V=="number"||typeof V=="boolean"?(w.__data[0]=V,i.bufferSubData(i.UNIFORM_BUFFER,G+B,w.__data)):V.isMatrix3?(w.__data[0]=V.elements[0],w.__data[1]=V.elements[1],w.__data[2]=V.elements[2],w.__data[3]=0,w.__data[4]=V.elements[3],w.__data[5]=V.elements[4],w.__data[6]=V.elements[5],w.__data[7]=0,w.__data[8]=V.elements[6],w.__data[9]=V.elements[7],w.__data[10]=V.elements[8],w.__data[11]=0):(V.toArray(w.__data,B),B+=ce.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,G,w.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function u(v,x,M,P){const T=v.value,R=x+"_"+M;if(P[R]===void 0)return typeof T=="number"||typeof T=="boolean"?P[R]=T:P[R]=T.clone(),!0;{const k=P[R];if(typeof T=="number"||typeof T=="boolean"){if(k!==T)return P[R]=T,!0}else if(k.equals(T)===!1)return k.copy(T),!0}return!1}function g(v){const x=v.uniforms;let M=0;const P=16;for(let R=0,k=x.length;R<k;R++){const H=Array.isArray(x[R])?x[R]:[x[R]];for(let y=0,w=H.length;y<w;y++){const G=H[y],z=Array.isArray(G.value)?G.value:[G.value];for(let B=0,ie=z.length;B<ie;B++){const V=z[B],ce=_(V),ee=M%P,Te=ee%ce.boundary,Re=ee+Te;M+=Te,Re!==0&&P-Re<ce.storage&&(M+=P-Re),G.__data=new Float32Array(ce.storage/Float32Array.BYTES_PER_ELEMENT),G.__offset=M,M+=ce.storage}}}const T=M%P;return T>0&&(M+=P-T),v.__size=M,v.__cache={},this}function _(v){const x={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(x.boundary=4,x.storage=4):v.isVector2?(x.boundary=8,x.storage=8):v.isVector3||v.isColor?(x.boundary=16,x.storage=12):v.isVector4?(x.boundary=16,x.storage=16):v.isMatrix3?(x.boundary=48,x.storage=48):v.isMatrix4?(x.boundary=64,x.storage=64):v.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",v),x}function d(v){const x=v.target;x.removeEventListener("dispose",d);const M=r.indexOf(x.__bindingPointIndex);r.splice(M,1),i.deleteBuffer(s[x.id]),delete s[x.id],delete o[x.id]}function m(){for(const v in s)i.deleteBuffer(s[v]);r=[],s={},o={}}return{bind:c,update:l,dispose:m}}class V1{constructor(e={}){const{canvas:t=P0(),context:n=null,depth:s=!0,stencil:o=!1,alpha:r=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:p=!1}=e;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=r;const u=new Uint32Array(4),g=new Int32Array(4);let _=null,d=null;const m=[],v=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=kn,this.toneMapping=li,this.toneMappingExposure=1;const x=this;let M=!1,P=0,T=0,R=null,k=-1,H=null;const y=new It,w=new It;let G=null;const z=new qe(0);let B=0,ie=t.width,V=t.height,ce=1,ee=null,Te=null;const Re=new It(0,0,ie,V),Me=new It(0,0,ie,V);let $e=!1;const ve=new Gc;let ne=!1,me=!1;const we=new St,xe=new St,He=new I,Ue=new It,je={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let fe=!1;function q(){return R===null?ce:1}let A=n;function oe(E,U){return t.getContext(E,U)}try{const E={alpha:!0,depth:s,stencil:o,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:p};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${kc}`),t.addEventListener("webglcontextlost",re,!1),t.addEventListener("webglcontextrestored",ke,!1),t.addEventListener("webglcontextcreationerror",De,!1),A===null){const U="webgl2";if(A=oe(U,E),A===null)throw oe(U)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(E){throw console.error("THREE.WebGLRenderer: "+E.message),E}let $,X,j,ue,ae,C,S,F,W,Y,te,Ce,ge,pe,Ne,de,Pe,Ze,Ye,Ee,Ve,Ke,ht,N;function _e(){$=new Km(A),$.init(),Ke=new D1(A,$),X=new Vm(A,$,e,Ke),j=new P1(A),X.reverseDepthBuffer&&j.buffers.depth.setReversed(!0),ue=new Jm(A),ae=new g1,C=new L1(A,$,j,ae,X,Ke,ue),S=new Xm(x),F=new Ym(x),W=new of(A),ht=new Hm(A,W),Y=new Zm(A,W,ue,ht),te=new eg(A,Y,W,ue),Ye=new Qm(A,X,C),de=new Wm(ae),Ce=new m1(x,S,F,$,X,ht,de),ge=new H1(x,ae),pe=new _1,Ne=new b1($),Ze=new zm(x,S,F,j,te,f,c),Pe=new C1(x,te,X),N=new G1(A,ue,X,j),Ee=new Gm(A,$,ue),Ve=new jm(A,$,ue),ue.programs=Ce.programs,x.capabilities=X,x.extensions=$,x.properties=ae,x.renderLists=pe,x.shadowMap=Pe,x.state=j,x.info=ue}_e();const Z=new B1(x,A);this.xr=Z,this.getContext=function(){return A},this.getContextAttributes=function(){return A.getContextAttributes()},this.forceContextLoss=function(){const E=$.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){const E=$.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return ce},this.setPixelRatio=function(E){E!==void 0&&(ce=E,this.setSize(ie,V,!1))},this.getSize=function(E){return E.set(ie,V)},this.setSize=function(E,U,K=!0){if(Z.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}ie=E,V=U,t.width=Math.floor(E*ce),t.height=Math.floor(U*ce),K===!0&&(t.style.width=E+"px",t.style.height=U+"px"),this.setViewport(0,0,E,U)},this.getDrawingBufferSize=function(E){return E.set(ie*ce,V*ce).floor()},this.setDrawingBufferSize=function(E,U,K){ie=E,V=U,ce=K,t.width=Math.floor(E*K),t.height=Math.floor(U*K),this.setViewport(0,0,E,U)},this.getCurrentViewport=function(E){return E.copy(y)},this.getViewport=function(E){return E.copy(Re)},this.setViewport=function(E,U,K,L){E.isVector4?Re.set(E.x,E.y,E.z,E.w):Re.set(E,U,K,L),j.viewport(y.copy(Re).multiplyScalar(ce).round())},this.getScissor=function(E){return E.copy(Me)},this.setScissor=function(E,U,K,L){E.isVector4?Me.set(E.x,E.y,E.z,E.w):Me.set(E,U,K,L),j.scissor(w.copy(Me).multiplyScalar(ce).round())},this.getScissorTest=function(){return $e},this.setScissorTest=function(E){j.setScissorTest($e=E)},this.setOpaqueSort=function(E){ee=E},this.setTransparentSort=function(E){Te=E},this.getClearColor=function(E){return E.copy(Ze.getClearColor())},this.setClearColor=function(){Ze.setClearColor.apply(Ze,arguments)},this.getClearAlpha=function(){return Ze.getClearAlpha()},this.setClearAlpha=function(){Ze.setClearAlpha.apply(Ze,arguments)},this.clear=function(E=!0,U=!0,K=!0){let L=0;if(E){let O=!1;if(R!==null){const ye=R.texture.format;O=ye===Oc||ye===Fc||ye===Uc}if(O){const ye=R.texture.type,Ae=ye===$n||ye===Ii||ye===Js||ye===Ms||ye===Dc||ye===Ic,Ie=Ze.getClearColor(),Fe=Ze.getClearAlpha(),Je=Ie.r,tt=Ie.g,Ge=Ie.b;Ae?(u[0]=Je,u[1]=tt,u[2]=Ge,u[3]=Fe,A.clearBufferuiv(A.COLOR,0,u)):(g[0]=Je,g[1]=tt,g[2]=Ge,g[3]=Fe,A.clearBufferiv(A.COLOR,0,g))}else L|=A.COLOR_BUFFER_BIT}U&&(L|=A.DEPTH_BUFFER_BIT,A.clearDepth(this.capabilities.reverseDepthBuffer?0:1)),K&&(L|=A.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),A.clear(L)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",re,!1),t.removeEventListener("webglcontextrestored",ke,!1),t.removeEventListener("webglcontextcreationerror",De,!1),pe.dispose(),Ne.dispose(),ae.dispose(),S.dispose(),F.dispose(),te.dispose(),ht.dispose(),N.dispose(),Ce.dispose(),Z.dispose(),Z.removeEventListener("sessionstart",pi),Z.removeEventListener("sessionend",Bi),wt.stop()};function re(E){E.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),M=!0}function ke(){console.log("THREE.WebGLRenderer: Context Restored."),M=!1;const E=ue.autoReset,U=Pe.enabled,K=Pe.autoUpdate,L=Pe.needsUpdate,O=Pe.type;_e(),ue.autoReset=E,Pe.enabled=U,Pe.autoUpdate=K,Pe.needsUpdate=L,Pe.type=O}function De(E){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function rt(E){const U=E.target;U.removeEventListener("dispose",rt),Ct(U)}function Ct(E){Yt(E),ae.remove(E)}function Yt(E){const U=ae.get(E).programs;U!==void 0&&(U.forEach(function(K){Ce.releaseProgram(K)}),E.isShaderMaterial&&Ce.releaseShaderCache(E))}this.renderBufferDirect=function(E,U,K,L,O,ye){U===null&&(U=je);const Ae=O.isMesh&&O.matrixWorld.determinant()<0,Ie=ho(E,U,K,L,O);j.setMaterial(L,Ae);let Fe=K.index,Je=1;if(L.wireframe===!0){if(Fe=Y.getWireframeAttribute(K),Fe===void 0)return;Je=2}const tt=K.drawRange,Ge=K.attributes.position;let pt=tt.start*Je,yt=(tt.start+tt.count)*Je;ye!==null&&(pt=Math.max(pt,ye.start*Je),yt=Math.min(yt,(ye.start+ye.count)*Je)),Fe!==null?(pt=Math.max(pt,0),yt=Math.min(yt,Fe.count)):Ge!=null&&(pt=Math.max(pt,0),yt=Math.min(yt,Ge.count));const Et=yt-pt;if(Et<0||Et===1/0)return;ht.setup(O,L,Ie,K,Fe);let Qt,it=Ee;if(Fe!==null&&(Qt=W.get(Fe),it=Ve,it.setIndex(Qt)),O.isMesh)L.wireframe===!0?(j.setLineWidth(L.wireframeLinewidth*q()),it.setMode(A.LINES)):it.setMode(A.TRIANGLES);else if(O.isLine){let We=L.linewidth;We===void 0&&(We=1),j.setLineWidth(We*q()),O.isLineSegments?it.setMode(A.LINES):O.isLineLoop?it.setMode(A.LINE_LOOP):it.setMode(A.LINE_STRIP)}else O.isPoints?it.setMode(A.POINTS):O.isSprite&&it.setMode(A.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)it.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if($.get("WEBGL_multi_draw"))it.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const We=O._multiDrawStarts,Nt=O._multiDrawCounts,vt=O._multiDrawCount,kt=Fe?W.get(Fe).bytesPerElement:1,Zn=ae.get(L).currentProgram.getUniforms();for(let At=0;At<vt;At++)Zn.setValue(A,"_gl_DrawID",At),it.render(We[At]/kt,Nt[At])}else if(O.isInstancedMesh)it.renderInstances(pt,Et,O.count);else if(K.isInstancedBufferGeometry){const We=K._maxInstanceCount!==void 0?K._maxInstanceCount:1/0,Nt=Math.min(K.instanceCount,We);it.renderInstances(pt,Et,Nt)}else it.render(pt,Et)};function ut(E,U,K){E.transparent===!0&&E.side===zt&&E.forceSinglePass===!1?(E.side=un,E.needsUpdate=!0,gi(E,U,K),E.side=di,E.needsUpdate=!0,gi(E,U,K),E.side=zt):gi(E,U,K)}this.compile=function(E,U,K=null){K===null&&(K=E),d=Ne.get(K),d.init(U),v.push(d),K.traverseVisible(function(O){O.isLight&&O.layers.test(U.layers)&&(d.pushLight(O),O.castShadow&&d.pushShadow(O))}),E!==K&&E.traverseVisible(function(O){O.isLight&&O.layers.test(U.layers)&&(d.pushLight(O),O.castShadow&&d.pushShadow(O))}),d.setupLights();const L=new Set;return E.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const ye=O.material;if(ye)if(Array.isArray(ye))for(let Ae=0;Ae<ye.length;Ae++){const Ie=ye[Ae];ut(Ie,K,O),L.add(Ie)}else ut(ye,K,O),L.add(ye)}),v.pop(),d=null,L},this.compileAsync=function(E,U,K=null){const L=this.compile(E,U,K);return new Promise(O=>{function ye(){if(L.forEach(function(Ae){ae.get(Ae).currentProgram.isReady()&&L.delete(Ae)}),L.size===0){O(E);return}setTimeout(ye,10)}$.get("KHR_parallel_shader_compile")!==null?ye():setTimeout(ye,10)})};let Jt=null;function Mn(E){Jt&&Jt(E)}function pi(){wt.stop()}function Bi(){wt.start()}const wt=new Cu;wt.setAnimationLoop(Mn),typeof self<"u"&&wt.setContext(self),this.setAnimationLoop=function(E){Jt=E,Z.setAnimationLoop(E),E===null?wt.stop():wt.start()},Z.addEventListener("sessionstart",pi),Z.addEventListener("sessionend",Bi),this.render=function(E,U){if(U!==void 0&&U.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(M===!0)return;if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),U.parent===null&&U.matrixWorldAutoUpdate===!0&&U.updateMatrixWorld(),Z.enabled===!0&&Z.isPresenting===!0&&(Z.cameraAutoUpdate===!0&&Z.updateCamera(U),U=Z.getCamera()),E.isScene===!0&&E.onBeforeRender(x,E,U,R),d=Ne.get(E,v.length),d.init(U),v.push(d),xe.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse),ve.setFromProjectionMatrix(xe),me=this.localClippingEnabled,ne=de.init(this.clippingPlanes,me),_=pe.get(E,m.length),_.init(),m.push(_),Z.enabled===!0&&Z.isPresenting===!0){const ye=x.xr.getDepthSensingMesh();ye!==null&&ft(ye,U,-1/0,x.sortObjects)}ft(E,U,0,x.sortObjects),_.finish(),x.sortObjects===!0&&_.sort(ee,Te),fe=Z.enabled===!1||Z.isPresenting===!1||Z.hasDepthSensing()===!1,fe&&Ze.addToRenderList(_,E),this.info.render.frame++,ne===!0&&de.beginShadows();const K=d.state.shadowsArray;Pe.render(K,E,U),ne===!0&&de.endShadows(),this.info.autoReset===!0&&this.info.reset();const L=_.opaque,O=_.transmissive;if(d.setupLights(),U.isArrayCamera){const ye=U.cameras;if(O.length>0)for(let Ae=0,Ie=ye.length;Ae<Ie;Ae++){const Fe=ye[Ae];mi(L,O,E,Fe)}fe&&Ze.render(E);for(let Ae=0,Ie=ye.length;Ae<Ie;Ae++){const Fe=ye[Ae];et(_,E,Fe,Fe.viewport)}}else O.length>0&&mi(L,O,E,U),fe&&Ze.render(E),et(_,E,U);R!==null&&(C.updateMultisampleRenderTarget(R),C.updateRenderTargetMipmap(R)),E.isScene===!0&&E.onAfterRender(x,E,U),ht.resetDefaultState(),k=-1,H=null,v.pop(),v.length>0?(d=v[v.length-1],ne===!0&&de.setGlobalState(x.clippingPlanes,d.state.camera)):d=null,m.pop(),m.length>0?_=m[m.length-1]:_=null};function ft(E,U,K,L){if(E.visible===!1)return;if(E.layers.test(U.layers)){if(E.isGroup)K=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(U);else if(E.isLight)d.pushLight(E),E.castShadow&&d.pushShadow(E);else if(E.isSprite){if(!E.frustumCulled||ve.intersectsSprite(E)){L&&Ue.setFromMatrixPosition(E.matrixWorld).applyMatrix4(xe);const Ae=te.update(E),Ie=E.material;Ie.visible&&_.push(E,Ae,Ie,K,Ue.z,null)}}else if((E.isMesh||E.isLine||E.isPoints)&&(!E.frustumCulled||ve.intersectsObject(E))){const Ae=te.update(E),Ie=E.material;if(L&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),Ue.copy(E.boundingSphere.center)):(Ae.boundingSphere===null&&Ae.computeBoundingSphere(),Ue.copy(Ae.boundingSphere.center)),Ue.applyMatrix4(E.matrixWorld).applyMatrix4(xe)),Array.isArray(Ie)){const Fe=Ae.groups;for(let Je=0,tt=Fe.length;Je<tt;Je++){const Ge=Fe[Je],pt=Ie[Ge.materialIndex];pt&&pt.visible&&_.push(E,Ae,pt,K,Ue.z,Ge)}}else Ie.visible&&_.push(E,Ae,Ie,K,Ue.z,null)}}const ye=E.children;for(let Ae=0,Ie=ye.length;Ae<Ie;Ae++)ft(ye[Ae],U,K,L)}function et(E,U,K,L){const O=E.opaque,ye=E.transmissive,Ae=E.transparent;d.setupLightsView(K),ne===!0&&de.setGlobalState(x.clippingPlanes,K),L&&j.viewport(y.copy(L)),O.length>0&&Kn(O,U,K),ye.length>0&&Kn(ye,U,K),Ae.length>0&&Kn(Ae,U,K),j.buffers.depth.setTest(!0),j.buffers.depth.setMask(!0),j.buffers.color.setMask(!0),j.setPolygonOffset(!1)}function mi(E,U,K,L){if((K.isScene===!0?K.overrideMaterial:null)!==null)return;d.state.transmissionRenderTarget[L.id]===void 0&&(d.state.transmissionRenderTarget[L.id]=new Ni(1,1,{generateMipmaps:!0,type:$.has("EXT_color_buffer_half_float")||$.has("EXT_color_buffer_float")?so:$n,minFilter:Li,samples:4,stencilBuffer:o,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:_t.workingColorSpace}));const ye=d.state.transmissionRenderTarget[L.id],Ae=L.viewport||y;ye.setSize(Ae.z,Ae.w);const Ie=x.getRenderTarget();x.setRenderTarget(ye),x.getClearColor(z),B=x.getClearAlpha(),B<1&&x.setClearColor(16777215,.5),x.clear(),fe&&Ze.render(K);const Fe=x.toneMapping;x.toneMapping=li;const Je=L.viewport;if(L.viewport!==void 0&&(L.viewport=void 0),d.setupLightsView(L),ne===!0&&de.setGlobalState(x.clippingPlanes,L),Kn(E,K,L),C.updateMultisampleRenderTarget(ye),C.updateRenderTargetMipmap(ye),$.has("WEBGL_multisampled_render_to_texture")===!1){let tt=!1;for(let Ge=0,pt=U.length;Ge<pt;Ge++){const yt=U[Ge],Et=yt.object,Qt=yt.geometry,it=yt.material,We=yt.group;if(it.side===zt&&Et.layers.test(L.layers)){const Nt=it.side;it.side=un,it.needsUpdate=!0,Ht(Et,K,L,Qt,it,We),it.side=Nt,it.needsUpdate=!0,tt=!0}}tt===!0&&(C.updateMultisampleRenderTarget(ye),C.updateRenderTargetMipmap(ye))}x.setRenderTarget(Ie),x.setClearColor(z,B),Je!==void 0&&(L.viewport=Je),x.toneMapping=Fe}function Kn(E,U,K){const L=U.isScene===!0?U.overrideMaterial:null;for(let O=0,ye=E.length;O<ye;O++){const Ae=E[O],Ie=Ae.object,Fe=Ae.geometry,Je=L===null?Ae.material:L,tt=Ae.group;Ie.layers.test(K.layers)&&Ht(Ie,U,K,Fe,Je,tt)}}function Ht(E,U,K,L,O,ye){E.onBeforeRender(x,U,K,L,O,ye),E.modelViewMatrix.multiplyMatrices(K.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),O.onBeforeRender(x,U,K,L,E,ye),O.transparent===!0&&O.side===zt&&O.forceSinglePass===!1?(O.side=un,O.needsUpdate=!0,x.renderBufferDirect(K,U,L,O,E,ye),O.side=di,O.needsUpdate=!0,x.renderBufferDirect(K,U,L,O,E,ye),O.side=zt):x.renderBufferDirect(K,U,L,O,E,ye),E.onAfterRender(x,U,K,L,O,ye)}function gi(E,U,K){U.isScene!==!0&&(U=je);const L=ae.get(E),O=d.state.lights,ye=d.state.shadowsArray,Ae=O.state.version,Ie=Ce.getParameters(E,O.state,ye,U,K),Fe=Ce.getProgramCacheKey(Ie);let Je=L.programs;L.environment=E.isMeshStandardMaterial?U.environment:null,L.fog=U.fog,L.envMap=(E.isMeshStandardMaterial?F:S).get(E.envMap||L.environment),L.envMapRotation=L.environment!==null&&E.envMap===null?U.environmentRotation:E.envMapRotation,Je===void 0&&(E.addEventListener("dispose",rt),Je=new Map,L.programs=Je);let tt=Je.get(Fe);if(tt!==void 0){if(L.currentProgram===tt&&L.lightsStateVersion===Ae)return lo(E,Ie),tt}else Ie.uniforms=Ce.getUniforms(E),E.onBeforeCompile(Ie,x),tt=Ce.acquireProgram(Ie,Fe),Je.set(Fe,tt),L.uniforms=Ie.uniforms;const Ge=L.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(Ge.clippingPlanes=de.uniform),lo(E,Ie),L.needsLights=Es(E),L.lightsStateVersion=Ae,L.needsLights&&(Ge.ambientLightColor.value=O.state.ambient,Ge.lightProbe.value=O.state.probe,Ge.directionalLights.value=O.state.directional,Ge.directionalLightShadows.value=O.state.directionalShadow,Ge.spotLights.value=O.state.spot,Ge.spotLightShadows.value=O.state.spotShadow,Ge.rectAreaLights.value=O.state.rectArea,Ge.ltc_1.value=O.state.rectAreaLTC1,Ge.ltc_2.value=O.state.rectAreaLTC2,Ge.pointLights.value=O.state.point,Ge.pointLightShadows.value=O.state.pointShadow,Ge.hemisphereLights.value=O.state.hemi,Ge.directionalShadowMap.value=O.state.directionalShadowMap,Ge.directionalShadowMatrix.value=O.state.directionalShadowMatrix,Ge.spotShadowMap.value=O.state.spotShadowMap,Ge.spotLightMatrix.value=O.state.spotLightMatrix,Ge.spotLightMap.value=O.state.spotLightMap,Ge.pointShadowMap.value=O.state.pointShadowMap,Ge.pointShadowMatrix.value=O.state.pointShadowMatrix),L.currentProgram=tt,L.uniformsList=null,tt}function Un(E){if(E.uniformsList===null){const U=E.currentProgram.getUniforms();E.uniformsList=tr.seqWithValue(U.seq,E.uniforms)}return E.uniformsList}function lo(E,U){const K=ae.get(E);K.outputColorSpace=U.outputColorSpace,K.batching=U.batching,K.batchingColor=U.batchingColor,K.instancing=U.instancing,K.instancingColor=U.instancingColor,K.instancingMorph=U.instancingMorph,K.skinning=U.skinning,K.morphTargets=U.morphTargets,K.morphNormals=U.morphNormals,K.morphColors=U.morphColors,K.morphTargetsCount=U.morphTargetsCount,K.numClippingPlanes=U.numClippingPlanes,K.numIntersection=U.numClipIntersection,K.vertexAlphas=U.vertexAlphas,K.vertexTangents=U.vertexTangents,K.toneMapping=U.toneMapping}function ho(E,U,K,L,O){U.isScene!==!0&&(U=je),C.resetTextureUnits();const ye=U.fog,Ae=L.isMeshStandardMaterial?U.environment:null,Ie=R===null?x.outputColorSpace:R.isXRRenderTarget===!0?R.texture.colorSpace:fi,Fe=(L.isMeshStandardMaterial?F:S).get(L.envMap||Ae),Je=L.vertexColors===!0&&!!K.attributes.color&&K.attributes.color.itemSize===4,tt=!!K.attributes.tangent&&(!!L.normalMap||L.anisotropy>0),Ge=!!K.morphAttributes.position,pt=!!K.morphAttributes.normal,yt=!!K.morphAttributes.color;let Et=li;L.toneMapped&&(R===null||R.isXRRenderTarget===!0)&&(Et=x.toneMapping);const Qt=K.morphAttributes.position||K.morphAttributes.normal||K.morphAttributes.color,it=Qt!==void 0?Qt.length:0,We=ae.get(L),Nt=d.state.lights;if(ne===!0&&(me===!0||E!==H)){const ln=E===H&&L.id===k;de.setState(L,E,ln)}let vt=!1;L.version===We.__version?(We.needsLights&&We.lightsStateVersion!==Nt.state.version||We.outputColorSpace!==Ie||O.isBatchedMesh&&We.batching===!1||!O.isBatchedMesh&&We.batching===!0||O.isBatchedMesh&&We.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&We.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&We.instancing===!1||!O.isInstancedMesh&&We.instancing===!0||O.isSkinnedMesh&&We.skinning===!1||!O.isSkinnedMesh&&We.skinning===!0||O.isInstancedMesh&&We.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&We.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&We.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&We.instancingMorph===!1&&O.morphTexture!==null||We.envMap!==Fe||L.fog===!0&&We.fog!==ye||We.numClippingPlanes!==void 0&&(We.numClippingPlanes!==de.numPlanes||We.numIntersection!==de.numIntersection)||We.vertexAlphas!==Je||We.vertexTangents!==tt||We.morphTargets!==Ge||We.morphNormals!==pt||We.morphColors!==yt||We.toneMapping!==Et||We.morphTargetsCount!==it)&&(vt=!0):(vt=!0,We.__version=L.version);let kt=We.currentProgram;vt===!0&&(kt=gi(L,U,O));let Zn=!1,At=!1,Ts=!1;const bt=kt.getUniforms(),pn=We.uniforms;if(j.useProgram(kt.program)&&(Zn=!0,At=!0,Ts=!0),L.id!==k&&(k=L.id,At=!0),Zn||H!==E){X.reverseDepthBuffer?(we.copy(E.projectionMatrix),L0(we),D0(we),bt.setValue(A,"projectionMatrix",we)):bt.setValue(A,"projectionMatrix",E.projectionMatrix),bt.setValue(A,"viewMatrix",E.matrixWorldInverse);const ln=bt.map.cameraPosition;ln!==void 0&&ln.setValue(A,He.setFromMatrixPosition(E.matrixWorld)),X.logarithmicDepthBuffer&&bt.setValue(A,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(L.isMeshPhongMaterial||L.isMeshToonMaterial||L.isMeshLambertMaterial||L.isMeshBasicMaterial||L.isMeshStandardMaterial||L.isShaderMaterial)&&bt.setValue(A,"isOrthographic",E.isOrthographicCamera===!0),H!==E&&(H=E,At=!0,Ts=!0)}if(O.isSkinnedMesh){bt.setOptional(A,O,"bindMatrix"),bt.setOptional(A,O,"bindMatrixInverse");const ln=O.skeleton;ln&&(ln.boneTexture===null&&ln.computeBoneTexture(),bt.setValue(A,"boneTexture",ln.boneTexture,C))}O.isBatchedMesh&&(bt.setOptional(A,O,"batchingTexture"),bt.setValue(A,"batchingTexture",O._matricesTexture,C),bt.setOptional(A,O,"batchingIdTexture"),bt.setValue(A,"batchingIdTexture",O._indirectTexture,C),bt.setOptional(A,O,"batchingColorTexture"),O._colorsTexture!==null&&bt.setValue(A,"batchingColorTexture",O._colorsTexture,C));const vi=K.morphAttributes;if((vi.position!==void 0||vi.normal!==void 0||vi.color!==void 0)&&Ye.update(O,K,kt),(At||We.receiveShadow!==O.receiveShadow)&&(We.receiveShadow=O.receiveShadow,bt.setValue(A,"receiveShadow",O.receiveShadow)),L.isMeshGouraudMaterial&&L.envMap!==null&&(pn.envMap.value=Fe,pn.flipEnvMap.value=Fe.isCubeTexture&&Fe.isRenderTargetTexture===!1?-1:1),L.isMeshStandardMaterial&&L.envMap===null&&U.environment!==null&&(pn.envMapIntensity.value=U.environmentIntensity),At&&(bt.setValue(A,"toneMappingExposure",x.toneMappingExposure),We.needsLights&&Fn(pn,Ts),ye&&L.fog===!0&&ge.refreshFogUniforms(pn,ye),ge.refreshMaterialUniforms(pn,L,ce,V,d.state.transmissionRenderTarget[E.id]),tr.upload(A,Un(We),pn,C)),L.isShaderMaterial&&L.uniformsNeedUpdate===!0&&(tr.upload(A,Un(We),pn,C),L.uniformsNeedUpdate=!1),L.isSpriteMaterial&&bt.setValue(A,"center",O.center),bt.setValue(A,"modelViewMatrix",O.modelViewMatrix),bt.setValue(A,"normalMatrix",O.normalMatrix),bt.setValue(A,"modelMatrix",O.matrixWorld),L.isShaderMaterial||L.isRawShaderMaterial){const ln=L.uniformsGroups;for(let _i=0,As=ln.length;_i<As;_i++){const uo=ln[_i];N.update(uo,kt),N.bind(uo,kt)}}return kt}function Fn(E,U){E.ambientLightColor.needsUpdate=U,E.lightProbe.needsUpdate=U,E.directionalLights.needsUpdate=U,E.directionalLightShadows.needsUpdate=U,E.pointLights.needsUpdate=U,E.pointLightShadows.needsUpdate=U,E.spotLights.needsUpdate=U,E.spotLightShadows.needsUpdate=U,E.rectAreaLights.needsUpdate=U,E.hemisphereLights.needsUpdate=U}function Es(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return P},this.getActiveMipmapLevel=function(){return T},this.getRenderTarget=function(){return R},this.setRenderTargetTextures=function(E,U,K){ae.get(E.texture).__webglTexture=U,ae.get(E.depthTexture).__webglTexture=K;const L=ae.get(E);L.__hasExternalTextures=!0,L.__autoAllocateDepthBuffer=K===void 0,L.__autoAllocateDepthBuffer||$.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),L.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(E,U){const K=ae.get(E);K.__webglFramebuffer=U,K.__useDefaultFramebuffer=U===void 0},this.setRenderTarget=function(E,U=0,K=0){R=E,P=U,T=K;let L=!0,O=null,ye=!1,Ae=!1;if(E){const Fe=ae.get(E);if(Fe.__useDefaultFramebuffer!==void 0)j.bindFramebuffer(A.FRAMEBUFFER,null),L=!1;else if(Fe.__webglFramebuffer===void 0)C.setupRenderTarget(E);else if(Fe.__hasExternalTextures)C.rebindTextures(E,ae.get(E.texture).__webglTexture,ae.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){const Ge=E.depthTexture;if(Fe.__boundDepthTexture!==Ge){if(Ge!==null&&ae.has(Ge)&&(E.width!==Ge.image.width||E.height!==Ge.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");C.setupDepthRenderbuffer(E)}}const Je=E.texture;(Je.isData3DTexture||Je.isDataArrayTexture||Je.isCompressedArrayTexture)&&(Ae=!0);const tt=ae.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(tt[U])?O=tt[U][K]:O=tt[U],ye=!0):E.samples>0&&C.useMultisampledRTT(E)===!1?O=ae.get(E).__webglMultisampledFramebuffer:Array.isArray(tt)?O=tt[K]:O=tt,y.copy(E.viewport),w.copy(E.scissor),G=E.scissorTest}else y.copy(Re).multiplyScalar(ce).floor(),w.copy(Me).multiplyScalar(ce).floor(),G=$e;if(j.bindFramebuffer(A.FRAMEBUFFER,O)&&L&&j.drawBuffers(E,O),j.viewport(y),j.scissor(w),j.setScissorTest(G),ye){const Fe=ae.get(E.texture);A.framebufferTexture2D(A.FRAMEBUFFER,A.COLOR_ATTACHMENT0,A.TEXTURE_CUBE_MAP_POSITIVE_X+U,Fe.__webglTexture,K)}else if(Ae){const Fe=ae.get(E.texture),Je=U||0;A.framebufferTextureLayer(A.FRAMEBUFFER,A.COLOR_ATTACHMENT0,Fe.__webglTexture,K||0,Je)}k=-1},this.readRenderTargetPixels=function(E,U,K,L,O,ye,Ae){if(!(E&&E.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ie=ae.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Ae!==void 0&&(Ie=Ie[Ae]),Ie){j.bindFramebuffer(A.FRAMEBUFFER,Ie);try{const Fe=E.texture,Je=Fe.format,tt=Fe.type;if(!X.textureFormatReadable(Je)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!X.textureTypeReadable(tt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}U>=0&&U<=E.width-L&&K>=0&&K<=E.height-O&&A.readPixels(U,K,L,O,Ke.convert(Je),Ke.convert(tt),ye)}finally{const Fe=R!==null?ae.get(R).__webglFramebuffer:null;j.bindFramebuffer(A.FRAMEBUFFER,Fe)}}},this.readRenderTargetPixelsAsync=async function(E,U,K,L,O,ye,Ae){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ie=ae.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Ae!==void 0&&(Ie=Ie[Ae]),Ie){const Fe=E.texture,Je=Fe.format,tt=Fe.type;if(!X.textureFormatReadable(Je))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!X.textureTypeReadable(tt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(U>=0&&U<=E.width-L&&K>=0&&K<=E.height-O){j.bindFramebuffer(A.FRAMEBUFFER,Ie);const Ge=A.createBuffer();A.bindBuffer(A.PIXEL_PACK_BUFFER,Ge),A.bufferData(A.PIXEL_PACK_BUFFER,ye.byteLength,A.STREAM_READ),A.readPixels(U,K,L,O,Ke.convert(Je),Ke.convert(tt),0);const pt=R!==null?ae.get(R).__webglFramebuffer:null;j.bindFramebuffer(A.FRAMEBUFFER,pt);const yt=A.fenceSync(A.SYNC_GPU_COMMANDS_COMPLETE,0);return A.flush(),await k0(A,yt,4),A.bindBuffer(A.PIXEL_PACK_BUFFER,Ge),A.getBufferSubData(A.PIXEL_PACK_BUFFER,0,ye),A.deleteBuffer(Ge),A.deleteSync(yt),ye}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(E,U=null,K=0){E.isTexture!==!0&&(er("WebGLRenderer: copyFramebufferToTexture function signature has changed."),U=arguments[0]||null,E=arguments[1]);const L=Math.pow(2,-K),O=Math.floor(E.image.width*L),ye=Math.floor(E.image.height*L),Ae=U!==null?U.x:0,Ie=U!==null?U.y:0;C.setTexture2D(E,0),A.copyTexSubImage2D(A.TEXTURE_2D,K,0,0,Ae,Ie,O,ye),j.unbindTexture()},this.copyTextureToTexture=function(E,U,K=null,L=null,O=0){E.isTexture!==!0&&(er("WebGLRenderer: copyTextureToTexture function signature has changed."),L=arguments[0]||null,E=arguments[1],U=arguments[2],O=arguments[3]||0,K=null);let ye,Ae,Ie,Fe,Je,tt;K!==null?(ye=K.max.x-K.min.x,Ae=K.max.y-K.min.y,Ie=K.min.x,Fe=K.min.y):(ye=E.image.width,Ae=E.image.height,Ie=0,Fe=0),L!==null?(Je=L.x,tt=L.y):(Je=0,tt=0);const Ge=Ke.convert(U.format),pt=Ke.convert(U.type);C.setTexture2D(U,0),A.pixelStorei(A.UNPACK_FLIP_Y_WEBGL,U.flipY),A.pixelStorei(A.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),A.pixelStorei(A.UNPACK_ALIGNMENT,U.unpackAlignment);const yt=A.getParameter(A.UNPACK_ROW_LENGTH),Et=A.getParameter(A.UNPACK_IMAGE_HEIGHT),Qt=A.getParameter(A.UNPACK_SKIP_PIXELS),it=A.getParameter(A.UNPACK_SKIP_ROWS),We=A.getParameter(A.UNPACK_SKIP_IMAGES),Nt=E.isCompressedTexture?E.mipmaps[O]:E.image;A.pixelStorei(A.UNPACK_ROW_LENGTH,Nt.width),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,Nt.height),A.pixelStorei(A.UNPACK_SKIP_PIXELS,Ie),A.pixelStorei(A.UNPACK_SKIP_ROWS,Fe),E.isDataTexture?A.texSubImage2D(A.TEXTURE_2D,O,Je,tt,ye,Ae,Ge,pt,Nt.data):E.isCompressedTexture?A.compressedTexSubImage2D(A.TEXTURE_2D,O,Je,tt,Nt.width,Nt.height,Ge,Nt.data):A.texSubImage2D(A.TEXTURE_2D,O,Je,tt,ye,Ae,Ge,pt,Nt),A.pixelStorei(A.UNPACK_ROW_LENGTH,yt),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,Et),A.pixelStorei(A.UNPACK_SKIP_PIXELS,Qt),A.pixelStorei(A.UNPACK_SKIP_ROWS,it),A.pixelStorei(A.UNPACK_SKIP_IMAGES,We),O===0&&U.generateMipmaps&&A.generateMipmap(A.TEXTURE_2D),j.unbindTexture()},this.copyTextureToTexture3D=function(E,U,K=null,L=null,O=0){E.isTexture!==!0&&(er("WebGLRenderer: copyTextureToTexture3D function signature has changed."),K=arguments[0]||null,L=arguments[1]||null,E=arguments[2],U=arguments[3],O=arguments[4]||0);let ye,Ae,Ie,Fe,Je,tt,Ge,pt,yt;const Et=E.isCompressedTexture?E.mipmaps[O]:E.image;K!==null?(ye=K.max.x-K.min.x,Ae=K.max.y-K.min.y,Ie=K.max.z-K.min.z,Fe=K.min.x,Je=K.min.y,tt=K.min.z):(ye=Et.width,Ae=Et.height,Ie=Et.depth,Fe=0,Je=0,tt=0),L!==null?(Ge=L.x,pt=L.y,yt=L.z):(Ge=0,pt=0,yt=0);const Qt=Ke.convert(U.format),it=Ke.convert(U.type);let We;if(U.isData3DTexture)C.setTexture3D(U,0),We=A.TEXTURE_3D;else if(U.isDataArrayTexture||U.isCompressedArrayTexture)C.setTexture2DArray(U,0),We=A.TEXTURE_2D_ARRAY;else{console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: only supports THREE.DataTexture3D and THREE.DataTexture2DArray.");return}A.pixelStorei(A.UNPACK_FLIP_Y_WEBGL,U.flipY),A.pixelStorei(A.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),A.pixelStorei(A.UNPACK_ALIGNMENT,U.unpackAlignment);const Nt=A.getParameter(A.UNPACK_ROW_LENGTH),vt=A.getParameter(A.UNPACK_IMAGE_HEIGHT),kt=A.getParameter(A.UNPACK_SKIP_PIXELS),Zn=A.getParameter(A.UNPACK_SKIP_ROWS),At=A.getParameter(A.UNPACK_SKIP_IMAGES);A.pixelStorei(A.UNPACK_ROW_LENGTH,Et.width),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,Et.height),A.pixelStorei(A.UNPACK_SKIP_PIXELS,Fe),A.pixelStorei(A.UNPACK_SKIP_ROWS,Je),A.pixelStorei(A.UNPACK_SKIP_IMAGES,tt),E.isDataTexture||E.isData3DTexture?A.texSubImage3D(We,O,Ge,pt,yt,ye,Ae,Ie,Qt,it,Et.data):U.isCompressedArrayTexture?A.compressedTexSubImage3D(We,O,Ge,pt,yt,ye,Ae,Ie,Qt,Et.data):A.texSubImage3D(We,O,Ge,pt,yt,ye,Ae,Ie,Qt,it,Et),A.pixelStorei(A.UNPACK_ROW_LENGTH,Nt),A.pixelStorei(A.UNPACK_IMAGE_HEIGHT,vt),A.pixelStorei(A.UNPACK_SKIP_PIXELS,kt),A.pixelStorei(A.UNPACK_SKIP_ROWS,Zn),A.pixelStorei(A.UNPACK_SKIP_IMAGES,At),O===0&&U.generateMipmaps&&A.generateMipmap(We),j.unbindTexture()},this.initRenderTarget=function(E){ae.get(E).__webglFramebuffer===void 0&&C.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?C.setTextureCube(E,0):E.isData3DTexture?C.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?C.setTexture2DArray(E,0):C.setTexture2D(E,0),j.unbindTexture()},this.resetState=function(){P=0,T=0,R=null,j.reset(),ht.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Wn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=e===Bc?"display-p3":"srgb",t.unpackColorSpace=_t.workingColorSpace===wr?"display-p3":"srgb"}}class W1 extends Mt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new In,this.environmentIntensity=1,this.environmentRotation=new In,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}class X1 extends cn{constructor(e=null,t=1,n=1,s,o,r,a,c,l=hn,h=hn,p,f){super(null,r,a,c,l,h,s,o,p,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class ai extends xn{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const ss=new St,yh=new St,Go=[],Sh=new Oi,q1=new St,Us=new ze,Fs=new ro;class vn extends ze{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new ai(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,q1)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Oi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ss),Sh.copy(e.boundingBox).applyMatrix4(ss),this.boundingBox.union(Sh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ro),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ss),Fs.copy(e.boundingSphere).applyMatrix4(ss),this.boundingSphere.union(Fs)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,o=n.length+1,r=e*o+1;for(let a=0;a<n.length;a++)n[a]=s[r+a]}raycast(e,t){const n=this.matrixWorld,s=this.count;if(Us.geometry=this.geometry,Us.material=this.material,Us.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Fs.copy(this.boundingSphere),Fs.applyMatrix4(n),e.ray.intersectsSphere(Fs)!==!1))for(let o=0;o<s;o++){this.getMatrixAt(o,ss),yh.multiplyMatrices(n,ss),Us.matrixWorld=yh,Us.raycast(e,Go);for(let r=0,a=Go.length;r<a;r++){const c=Go[r];c.instanceId=o,c.object=this,t.push(c)}Go.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new ai(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new X1(new Float32Array(s*this.count),s,this.count,Nc,Dn));const o=this.morphTexture.source.data.data;let r=0;for(let l=0;l<n.length;l++)r+=n[l];const a=this.geometry.morphTargetsRelative?1:1-r,c=s*e;o[c]=a,o.set(n,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class Nn{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(e,t){const n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let n,s=this.getPoint(0),o=0;t.push(0);for(let r=1;r<=e;r++)n=this.getPoint(r/e),o+=n.distanceTo(s),t.push(o),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t){const n=this.getLengths();let s=0;const o=n.length;let r;t?r=t:r=e*n[o-1];let a=0,c=o-1,l;for(;a<=c;)if(s=Math.floor(a+(c-a)/2),l=n[s]-r,l<0)a=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===r)return s/(o-1);const h=n[s],f=n[s+1]-h,u=(r-h)/f;return(s+u)/(o-1)}getTangent(e,t){let s=e-1e-4,o=e+1e-4;s<0&&(s=0),o>1&&(o=1);const r=this.getPoint(s),a=this.getPoint(o),c=t||(r.isVector2?new Se:new I);return c.copy(a).sub(r).normalize(),c}getTangentAt(e,t){const n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t){const n=new I,s=[],o=[],r=[],a=new I,c=new St;for(let u=0;u<=e;u++){const g=u/e;s[u]=this.getTangentAt(g,new I)}o[0]=new I,r[0]=new I;let l=Number.MAX_VALUE;const h=Math.abs(s[0].x),p=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),p<=l&&(l=p,n.set(0,1,0)),f<=l&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),o[0].crossVectors(s[0],a),r[0].crossVectors(s[0],o[0]);for(let u=1;u<=e;u++){if(o[u]=o[u-1].clone(),r[u]=r[u-1].clone(),a.crossVectors(s[u-1],s[u]),a.length()>Number.EPSILON){a.normalize();const g=Math.acos(Wt(s[u-1].dot(s[u]),-1,1));o[u].applyMatrix4(c.makeRotationAxis(a,g))}r[u].crossVectors(s[u],o[u])}if(t===!0){let u=Math.acos(Wt(o[0].dot(o[e]),-1,1));u/=e,s[0].dot(a.crossVectors(o[0],o[e]))>0&&(u=-u);for(let g=1;g<=e;g++)o[g].applyMatrix4(c.makeRotationAxis(s[g],u*g)),r[g].crossVectors(s[g],o[g])}return{tangents:s,normals:o,binormals:r}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){const e={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}}class Wc extends Nn{constructor(e=0,t=0,n=1,s=1,o=0,r=Math.PI*2,a=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=o,this.aEndAngle=r,this.aClockwise=a,this.aRotation=c}getPoint(e,t=new Se){const n=t,s=Math.PI*2;let o=this.aEndAngle-this.aStartAngle;const r=Math.abs(o)<Number.EPSILON;for(;o<0;)o+=s;for(;o>s;)o-=s;o<Number.EPSILON&&(r?o=0:o=s),this.aClockwise===!0&&!r&&(o===s?o=-s:o=o-s);const a=this.aStartAngle+e*o;let c=this.aX+this.xRadius*Math.cos(a),l=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const h=Math.cos(this.aRotation),p=Math.sin(this.aRotation),f=c-this.aX,u=l-this.aY;c=f*h-u*p+this.aX,l=f*p+u*h+this.aY}return n.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class $1 extends Wc{constructor(e,t,n,s,o,r){super(e,t,n,n,s,o,r),this.isArcCurve=!0,this.type="ArcCurve"}}function Xc(){let i=0,e=0,t=0,n=0;function s(o,r,a,c){i=o,e=a,t=-3*o+3*r-2*a-c,n=2*o-2*r+a+c}return{initCatmullRom:function(o,r,a,c,l){s(r,a,l*(a-o),l*(c-r))},initNonuniformCatmullRom:function(o,r,a,c,l,h,p){let f=(r-o)/l-(a-o)/(l+h)+(a-r)/h,u=(a-r)/h-(c-r)/(h+p)+(c-a)/p;f*=h,u*=h,s(r,a,f,u)},calc:function(o){const r=o*o,a=r*o;return i+e*o+t*r+n*a}}}const Vo=new I,xa=new Xc,Ma=new Xc,ya=new Xc;class lr extends Nn{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new I){const n=t,s=this.points,o=s.length,r=(o-(this.closed?0:1))*e;let a=Math.floor(r),c=r-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/o)+1)*o:c===0&&a===o-1&&(a=o-2,c=1);let l,h;this.closed||a>0?l=s[(a-1)%o]:(Vo.subVectors(s[0],s[1]).add(s[0]),l=Vo);const p=s[a%o],f=s[(a+1)%o];if(this.closed||a+2<o?h=s[(a+2)%o]:(Vo.subVectors(s[o-1],s[o-2]).add(s[o-1]),h=Vo),this.curveType==="centripetal"||this.curveType==="chordal"){const u=this.curveType==="chordal"?.5:.25;let g=Math.pow(l.distanceToSquared(p),u),_=Math.pow(p.distanceToSquared(f),u),d=Math.pow(f.distanceToSquared(h),u);_<1e-4&&(_=1),g<1e-4&&(g=_),d<1e-4&&(d=_),xa.initNonuniformCatmullRom(l.x,p.x,f.x,h.x,g,_,d),Ma.initNonuniformCatmullRom(l.y,p.y,f.y,h.y,g,_,d),ya.initNonuniformCatmullRom(l.z,p.z,f.z,h.z,g,_,d)}else this.curveType==="catmullrom"&&(xa.initCatmullRom(l.x,p.x,f.x,h.x,this.tension),Ma.initCatmullRom(l.y,p.y,f.y,h.y,this.tension),ya.initCatmullRom(l.z,p.z,f.z,h.z,this.tension));return n.set(xa.calc(c),Ma.calc(c),ya.calc(c)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(new I().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function wh(i,e,t,n,s){const o=(n-e)*.5,r=(s-t)*.5,a=i*i,c=i*a;return(2*t-2*n+o+r)*c+(-3*t+3*n-2*o-r)*a+o*i+t}function Y1(i,e){const t=1-i;return t*t*e}function K1(i,e){return 2*(1-i)*i*e}function Z1(i,e){return i*i*e}function Xs(i,e,t,n){return Y1(i,e)+K1(i,t)+Z1(i,n)}function j1(i,e){const t=1-i;return t*t*t*e}function J1(i,e){const t=1-i;return 3*t*t*i*e}function Q1(i,e){return 3*(1-i)*i*i*e}function ev(i,e){return i*i*i*e}function qs(i,e,t,n,s){return j1(i,e)+J1(i,t)+Q1(i,n)+ev(i,s)}class Uu extends Nn{constructor(e=new Se,t=new Se,n=new Se,s=new Se){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Se){const n=t,s=this.v0,o=this.v1,r=this.v2,a=this.v3;return n.set(qs(e,s.x,o.x,r.x,a.x),qs(e,s.y,o.y,r.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class tv extends Nn{constructor(e=new I,t=new I,n=new I,s=new I){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new I){const n=t,s=this.v0,o=this.v1,r=this.v2,a=this.v3;return n.set(qs(e,s.x,o.x,r.x,a.x),qs(e,s.y,o.y,r.y,a.y),qs(e,s.z,o.z,r.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class Fu extends Nn{constructor(e=new Se,t=new Se){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Se){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Se){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class nv extends Nn{constructor(e=new I,t=new I){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new I){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new I){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Ou extends Nn{constructor(e=new Se,t=new Se,n=new Se){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Se){const n=t,s=this.v0,o=this.v1,r=this.v2;return n.set(Xs(e,s.x,o.x,r.x),Xs(e,s.y,o.y,r.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Bu extends Nn{constructor(e=new I,t=new I,n=new I){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new I){const n=t,s=this.v0,o=this.v1,r=this.v2;return n.set(Xs(e,s.x,o.x,r.x),Xs(e,s.y,o.y,r.y),Xs(e,s.z,o.z,r.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class zu extends Nn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Se){const n=t,s=this.points,o=(s.length-1)*e,r=Math.floor(o),a=o-r,c=s[r===0?r:r-1],l=s[r],h=s[r>s.length-2?s.length-1:r+1],p=s[r>s.length-3?s.length-1:r+2];return n.set(wh(a,c.x,l.x,h.x,p.x),wh(a,c.y,l.y,h.y,p.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(s.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(new Se().fromArray(s))}return this}}var hr=Object.freeze({__proto__:null,ArcCurve:$1,CatmullRomCurve3:lr,CubicBezierCurve:Uu,CubicBezierCurve3:tv,EllipseCurve:Wc,LineCurve:Fu,LineCurve3:nv,QuadraticBezierCurve:Ou,QuadraticBezierCurve3:Bu,SplineCurve:zu});class iv extends Nn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){const e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){const n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new hr[n](t,e))}return this}getPoint(e,t){const n=e*this.getLength(),s=this.getCurveLengths();let o=0;for(;o<s.length;){if(s[o]>=n){const r=s[o]-n,a=this.curves[o],c=a.getLength(),l=c===0?0:1-r/c;return a.getPointAt(l,t)}o++}return null}getLength(){const e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const e=[];let t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){const t=[];let n;for(let s=0,o=this.curves;s<o.length;s++){const r=o[s],a=r.isEllipseCurve?e*2:r.isLineCurve||r.isLineCurve3?1:r.isSplineCurve?e*r.points.length:e,c=r.getPoints(a);for(let l=0;l<c.length;l++){const h=c[l];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this}toJSON(){const e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){const s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const s=e.curves[t];this.curves.push(new hr[s.type]().fromJSON(s))}return this}}class ur extends iv{constructor(e){super(),this.type="Path",this.currentPoint=new Se,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){const n=new Fu(this.currentPoint.clone(),new Se(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){const o=new Ou(this.currentPoint.clone(),new Se(e,t),new Se(n,s));return this.curves.push(o),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,o,r){const a=new Uu(this.currentPoint.clone(),new Se(e,t),new Se(n,s),new Se(o,r));return this.curves.push(a),this.currentPoint.set(o,r),this}splineThru(e){const t=[this.currentPoint.clone()].concat(e),n=new zu(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,o,r){const a=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+a,t+c,n,s,o,r),this}absarc(e,t,n,s,o,r){return this.absellipse(e,t,n,n,s,o,r),this}ellipse(e,t,n,s,o,r,a,c){const l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,n,s,o,r,a,c),this}absellipse(e,t,n,s,o,r,a,c){const l=new Wc(e,t,n,s,o,r,a,c);if(this.curves.length>0){const p=l.getPoint(0);p.equals(this.currentPoint)||this.lineTo(p.x,p.y)}this.curves.push(l);const h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){const e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}}class qc extends jt{constructor(e=[new Se(0,-.5),new Se(.5,0),new Se(0,.5)],t=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:n,phiLength:s},t=Math.floor(t),s=Wt(s,0,Math.PI*2);const o=[],r=[],a=[],c=[],l=[],h=1/t,p=new I,f=new Se,u=new I,g=new I,_=new I;let d=0,m=0;for(let v=0;v<=e.length-1;v++)switch(v){case 0:d=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,u.x=m*1,u.y=-d,u.z=m*0,_.copy(u),u.normalize(),c.push(u.x,u.y,u.z);break;case e.length-1:c.push(_.x,_.y,_.z);break;default:d=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,u.x=m*1,u.y=-d,u.z=m*0,g.copy(u),u.x+=_.x,u.y+=_.y,u.z+=_.z,u.normalize(),c.push(u.x,u.y,u.z),_.copy(g)}for(let v=0;v<=t;v++){const x=n+v*h*s,M=Math.sin(x),P=Math.cos(x);for(let T=0;T<=e.length-1;T++){p.x=e[T].x*M,p.y=e[T].y,p.z=e[T].x*P,r.push(p.x,p.y,p.z),f.x=v/t,f.y=T/(e.length-1),a.push(f.x,f.y);const R=c[3*T+0]*M,k=c[3*T+1],H=c[3*T+0]*P;l.push(R,k,H)}}for(let v=0;v<t;v++)for(let x=0;x<e.length-1;x++){const M=x+v*e.length,P=M,T=M+e.length,R=M+e.length+1,k=M+1;o.push(P,T,k),o.push(R,k,T)}this.setIndex(o),this.setAttribute("position",new dt(r,3)),this.setAttribute("uv",new dt(a,2)),this.setAttribute("normal",new dt(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new qc(e.points,e.segments,e.phiStart,e.phiLength)}}class $c extends qc{constructor(e=1,t=1,n=4,s=8){const o=new ur;o.absarc(0,-t/2,e,Math.PI*1.5,0),o.absarc(0,t/2,e,0,Math.PI*.5),super(o.getPoints(n),s),this.type="CapsuleGeometry",this.parameters={radius:e,length:t,capSegments:n,radialSegments:s}}static fromJSON(e){return new $c(e.radius,e.length,e.capSegments,e.radialSegments)}}class dr extends jt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);const o=[],r=[],a=[],c=[],l=new I,h=new Se;r.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let p=0,f=3;p<=t;p++,f+=3){const u=n+p/t*s;l.x=e*Math.cos(u),l.y=e*Math.sin(u),r.push(l.x,l.y,l.z),a.push(0,0,1),h.x=(r[f]/e+1)/2,h.y=(r[f+1]/e+1)/2,c.push(h.x,h.y)}for(let p=1;p<=t;p++)o.push(p,p+1,0);this.setIndex(o),this.setAttribute("position",new dt(r,3)),this.setAttribute("normal",new dt(a,3)),this.setAttribute("uv",new dt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new dr(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class an extends jt{constructor(e=1,t=1,n=1,s=32,o=1,r=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:o,openEnded:r,thetaStart:a,thetaLength:c};const l=this;s=Math.floor(s),o=Math.floor(o);const h=[],p=[],f=[],u=[];let g=0;const _=[],d=n/2;let m=0;v(),r===!1&&(e>0&&x(!0),t>0&&x(!1)),this.setIndex(h),this.setAttribute("position",new dt(p,3)),this.setAttribute("normal",new dt(f,3)),this.setAttribute("uv",new dt(u,2));function v(){const M=new I,P=new I;let T=0;const R=(t-e)/n;for(let k=0;k<=o;k++){const H=[],y=k/o,w=y*(t-e)+e;for(let G=0;G<=s;G++){const z=G/s,B=z*c+a,ie=Math.sin(B),V=Math.cos(B);P.x=w*ie,P.y=-y*n+d,P.z=w*V,p.push(P.x,P.y,P.z),M.set(ie,R,V).normalize(),f.push(M.x,M.y,M.z),u.push(z,1-y),H.push(g++)}_.push(H)}for(let k=0;k<s;k++)for(let H=0;H<o;H++){const y=_[H][k],w=_[H+1][k],G=_[H+1][k+1],z=_[H][k+1];e>0&&(h.push(y,w,z),T+=3),t>0&&(h.push(w,G,z),T+=3)}l.addGroup(m,T,0),m+=T}function x(M){const P=g,T=new Se,R=new I;let k=0;const H=M===!0?e:t,y=M===!0?1:-1;for(let G=1;G<=s;G++)p.push(0,d*y,0),f.push(0,y,0),u.push(.5,.5),g++;const w=g;for(let G=0;G<=s;G++){const B=G/s*c+a,ie=Math.cos(B),V=Math.sin(B);R.x=H*V,R.y=d*y,R.z=H*ie,p.push(R.x,R.y,R.z),f.push(0,y,0),T.x=ie*.5+.5,T.y=V*.5*y+.5,u.push(T.x,T.y),g++}for(let G=0;G<s;G++){const z=P+G,B=w+G;M===!0?h.push(B,B+1,z):h.push(B+1,B,z),k+=3}l.addGroup(m,k,M===!0?1:2),m+=k}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new an(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class $s extends an{constructor(e=1,t=1,n=32,s=1,o=!1,r=0,a=Math.PI*2){super(0,e,t,n,s,o,r,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:o,thetaStart:r,thetaLength:a}}static fromJSON(e){return new $s(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Er extends jt{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};const o=[],r=[];a(s),l(n),h(),this.setAttribute("position",new dt(o,3)),this.setAttribute("normal",new dt(o.slice(),3)),this.setAttribute("uv",new dt(r,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(v){const x=new I,M=new I,P=new I;for(let T=0;T<t.length;T+=3)u(t[T+0],x),u(t[T+1],M),u(t[T+2],P),c(x,M,P,v)}function c(v,x,M,P){const T=P+1,R=[];for(let k=0;k<=T;k++){R[k]=[];const H=v.clone().lerp(M,k/T),y=x.clone().lerp(M,k/T),w=T-k;for(let G=0;G<=w;G++)G===0&&k===T?R[k][G]=H:R[k][G]=H.clone().lerp(y,G/w)}for(let k=0;k<T;k++)for(let H=0;H<2*(T-k)-1;H++){const y=Math.floor(H/2);H%2===0?(f(R[k][y+1]),f(R[k+1][y]),f(R[k][y])):(f(R[k][y+1]),f(R[k+1][y+1]),f(R[k+1][y]))}}function l(v){const x=new I;for(let M=0;M<o.length;M+=3)x.x=o[M+0],x.y=o[M+1],x.z=o[M+2],x.normalize().multiplyScalar(v),o[M+0]=x.x,o[M+1]=x.y,o[M+2]=x.z}function h(){const v=new I;for(let x=0;x<o.length;x+=3){v.x=o[x+0],v.y=o[x+1],v.z=o[x+2];const M=d(v)/2/Math.PI+.5,P=m(v)/Math.PI+.5;r.push(M,1-P)}g(),p()}function p(){for(let v=0;v<r.length;v+=6){const x=r[v+0],M=r[v+2],P=r[v+4],T=Math.max(x,M,P),R=Math.min(x,M,P);T>.9&&R<.1&&(x<.2&&(r[v+0]+=1),M<.2&&(r[v+2]+=1),P<.2&&(r[v+4]+=1))}}function f(v){o.push(v.x,v.y,v.z)}function u(v,x){const M=v*3;x.x=e[M+0],x.y=e[M+1],x.z=e[M+2]}function g(){const v=new I,x=new I,M=new I,P=new I,T=new Se,R=new Se,k=new Se;for(let H=0,y=0;H<o.length;H+=9,y+=6){v.set(o[H+0],o[H+1],o[H+2]),x.set(o[H+3],o[H+4],o[H+5]),M.set(o[H+6],o[H+7],o[H+8]),T.set(r[y+0],r[y+1]),R.set(r[y+2],r[y+3]),k.set(r[y+4],r[y+5]),P.copy(v).add(x).add(M).divideScalar(3);const w=d(P);_(T,y+0,v,w),_(R,y+2,x,w),_(k,y+4,M,w)}}function _(v,x,M,P){P<0&&v.x===1&&(r[x]=v.x-1),M.x===0&&M.z===0&&(r[x]=P/2/Math.PI+.5)}function d(v){return Math.atan2(v.z,-v.x)}function m(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Er(e.vertices,e.indices,e.radius,e.details)}}class Yc extends Er{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,s=1/n,o=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],r=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(o,r,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new Yc(e.radius,e.detail)}}class fr extends ur{constructor(e){super(e),this.uuid=Fi(),this.type="Shape",this.holes=[]}getPointsHoles(e){const t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){const e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){const s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const s=e.holes[t];this.holes.push(new ur().fromJSON(s))}return this}}const sv={triangulate:function(i,e,t=2){const n=e&&e.length,s=n?e[0]*t:i.length;let o=Hu(i,0,s,t,!0);const r=[];if(!o||o.next===o.prev)return r;let a,c,l,h,p,f,u;if(n&&(o=lv(i,e,o,t)),i.length>80*t){a=l=i[0],c=h=i[1];for(let g=t;g<s;g+=t)p=i[g],f=i[g+1],p<a&&(a=p),f<c&&(c=f),p>l&&(l=p),f>h&&(h=f);u=Math.max(l-a,h-c),u=u!==0?32767/u:0}return eo(o,r,t,a,c,u,0),r}};function Hu(i,e,t,n,s){let o,r;if(s===Mv(i,e,t,n)>0)for(o=e;o<t;o+=n)r=bh(o,i[o],i[o+1],r);else for(o=t-n;o>=e;o-=n)r=bh(o,i[o],i[o+1],r);return r&&Tr(r,r.next)&&(no(r),r=r.next),r}function Ui(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(Tr(t,t.next)||Pt(t.prev,t,t.next)===0)){if(no(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function eo(i,e,t,n,s,o,r){if(!i)return;!r&&o&&pv(i,n,s,o);let a=i,c,l;for(;i.prev!==i.next;){if(c=i.prev,l=i.next,o?rv(i,n,s,o):ov(i)){e.push(c.i/t|0),e.push(i.i/t|0),e.push(l.i/t|0),no(i),i=l.next,a=l.next;continue}if(i=l,i===a){r?r===1?(i=av(Ui(i),e,t),eo(i,e,t,n,s,o,2)):r===2&&cv(i,e,t,n,s,o):eo(Ui(i),e,t,n,s,o,1);break}}}function ov(i){const e=i.prev,t=i,n=i.next;if(Pt(e,t,n)>=0)return!1;const s=e.x,o=t.x,r=n.x,a=e.y,c=t.y,l=n.y,h=s<o?s<r?s:r:o<r?o:r,p=a<c?a<l?a:l:c<l?c:l,f=s>o?s>r?s:r:o>r?o:r,u=a>c?a>l?a:l:c>l?c:l;let g=n.next;for(;g!==e;){if(g.x>=h&&g.x<=f&&g.y>=p&&g.y<=u&&ls(s,a,o,c,r,l,g.x,g.y)&&Pt(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function rv(i,e,t,n){const s=i.prev,o=i,r=i.next;if(Pt(s,o,r)>=0)return!1;const a=s.x,c=o.x,l=r.x,h=s.y,p=o.y,f=r.y,u=a<c?a<l?a:l:c<l?c:l,g=h<p?h<f?h:f:p<f?p:f,_=a>c?a>l?a:l:c>l?c:l,d=h>p?h>f?h:f:p>f?p:f,m=vc(u,g,e,t,n),v=vc(_,d,e,t,n);let x=i.prevZ,M=i.nextZ;for(;x&&x.z>=m&&M&&M.z<=v;){if(x.x>=u&&x.x<=_&&x.y>=g&&x.y<=d&&x!==s&&x!==r&&ls(a,h,c,p,l,f,x.x,x.y)&&Pt(x.prev,x,x.next)>=0||(x=x.prevZ,M.x>=u&&M.x<=_&&M.y>=g&&M.y<=d&&M!==s&&M!==r&&ls(a,h,c,p,l,f,M.x,M.y)&&Pt(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;x&&x.z>=m;){if(x.x>=u&&x.x<=_&&x.y>=g&&x.y<=d&&x!==s&&x!==r&&ls(a,h,c,p,l,f,x.x,x.y)&&Pt(x.prev,x,x.next)>=0)return!1;x=x.prevZ}for(;M&&M.z<=v;){if(M.x>=u&&M.x<=_&&M.y>=g&&M.y<=d&&M!==s&&M!==r&&ls(a,h,c,p,l,f,M.x,M.y)&&Pt(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function av(i,e,t){let n=i;do{const s=n.prev,o=n.next.next;!Tr(s,o)&&Gu(s,n,n.next,o)&&to(s,o)&&to(o,s)&&(e.push(s.i/t|0),e.push(n.i/t|0),e.push(o.i/t|0),no(n),no(n.next),n=i=o),n=n.next}while(n!==i);return Ui(n)}function cv(i,e,t,n,s,o){let r=i;do{let a=r.next.next;for(;a!==r.prev;){if(r.i!==a.i&&vv(r,a)){let c=Vu(r,a);r=Ui(r,r.next),c=Ui(c,c.next),eo(r,e,t,n,s,o,0),eo(c,e,t,n,s,o,0);return}a=a.next}r=r.next}while(r!==i)}function lv(i,e,t,n){const s=[];let o,r,a,c,l;for(o=0,r=e.length;o<r;o++)a=e[o]*n,c=o<r-1?e[o+1]*n:i.length,l=Hu(i,a,c,n,!1),l===l.next&&(l.steiner=!0),s.push(gv(l));for(s.sort(hv),o=0;o<s.length;o++)t=uv(s[o],t);return t}function hv(i,e){return i.x-e.x}function uv(i,e){const t=dv(i,e);if(!t)return e;const n=Vu(t,i);return Ui(n,n.next),Ui(t,t.next)}function dv(i,e){let t=e,n=-1/0,s;const o=i.x,r=i.y;do{if(r<=t.y&&r>=t.next.y&&t.next.y!==t.y){const f=t.x+(r-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(f<=o&&f>n&&(n=f,s=t.x<t.next.x?t:t.next,f===o))return s}t=t.next}while(t!==e);if(!s)return null;const a=s,c=s.x,l=s.y;let h=1/0,p;t=s;do o>=t.x&&t.x>=c&&o!==t.x&&ls(r<l?o:n,r,c,l,r<l?n:o,r,t.x,t.y)&&(p=Math.abs(r-t.y)/(o-t.x),to(t,i)&&(p<h||p===h&&(t.x>s.x||t.x===s.x&&fv(s,t)))&&(s=t,h=p)),t=t.next;while(t!==a);return s}function fv(i,e){return Pt(i.prev,i,e.prev)<0&&Pt(e.next,i,i.next)<0}function pv(i,e,t,n){let s=i;do s.z===0&&(s.z=vc(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,mv(s)}function mv(i){let e,t,n,s,o,r,a,c,l=1;do{for(t=i,i=null,o=null,r=0;t;){for(r++,n=t,a=0,e=0;e<l&&(a++,n=n.nextZ,!!n);e++);for(c=l;a>0||c>0&&n;)a!==0&&(c===0||!n||t.z<=n.z)?(s=t,t=t.nextZ,a--):(s=n,n=n.nextZ,c--),o?o.nextZ=s:i=s,s.prevZ=o,o=s;t=n}o.nextZ=null,l*=2}while(r>1);return i}function vc(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function gv(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function ls(i,e,t,n,s,o,r,a){return(s-r)*(e-a)>=(i-r)*(o-a)&&(i-r)*(n-a)>=(t-r)*(e-a)&&(t-r)*(o-a)>=(s-r)*(n-a)}function vv(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!_v(i,e)&&(to(i,e)&&to(e,i)&&xv(i,e)&&(Pt(i.prev,i,e.prev)||Pt(i,e.prev,e))||Tr(i,e)&&Pt(i.prev,i,i.next)>0&&Pt(e.prev,e,e.next)>0)}function Pt(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function Tr(i,e){return i.x===e.x&&i.y===e.y}function Gu(i,e,t,n){const s=Xo(Pt(i,e,t)),o=Xo(Pt(i,e,n)),r=Xo(Pt(t,n,i)),a=Xo(Pt(t,n,e));return!!(s!==o&&r!==a||s===0&&Wo(i,t,e)||o===0&&Wo(i,n,e)||r===0&&Wo(t,i,n)||a===0&&Wo(t,e,n))}function Wo(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Xo(i){return i>0?1:i<0?-1:0}function _v(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&Gu(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function to(i,e){return Pt(i.prev,i,i.next)<0?Pt(i,e,i.next)>=0&&Pt(i,i.prev,e)>=0:Pt(i,e,i.prev)<0||Pt(i,i.next,e)<0}function xv(i,e){let t=i,n=!1;const s=(i.x+e.x)/2,o=(i.y+e.y)/2;do t.y>o!=t.next.y>o&&t.next.y!==t.y&&s<(t.next.x-t.x)*(o-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function Vu(i,e){const t=new _c(i.i,i.x,i.y),n=new _c(e.i,e.x,e.y),s=i.next,o=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,o.next=n,n.prev=o,n}function bh(i,e,t,n){const s=new _c(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function no(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function _c(i,e,t){this.i=i,this.x=e,this.y=t,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function Mv(i,e,t,n){let s=0;for(let o=e,r=t-n;o<t;o+=n)s+=(i[r]-i[o])*(i[o+1]+i[r+1]),r=o;return s}class hi{static area(e){const t=e.length;let n=0;for(let s=t-1,o=0;o<t;s=o++)n+=e[s].x*e[o].y-e[o].x*e[s].y;return n*.5}static isClockWise(e){return hi.area(e)<0}static triangulateShape(e,t){const n=[],s=[],o=[];Eh(e),Th(n,e);let r=e.length;t.forEach(Eh);for(let c=0;c<t.length;c++)s.push(r),r+=t[c].length,Th(n,t[c]);const a=sv.triangulate(n,s);for(let c=0;c<a.length;c+=3)o.push(a.slice(c,c+3));return o}}function Eh(i){const e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Th(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}class Kc extends jt{constructor(e=new fr([new Se(.5,.5),new Se(-.5,.5),new Se(-.5,-.5),new Se(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];const n=this,s=[],o=[];for(let a=0,c=e.length;a<c;a++){const l=e[a];r(l)}this.setAttribute("position",new dt(s,3)),this.setAttribute("uv",new dt(o,2)),this.computeVertexNormals();function r(a){const c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,p=t.depth!==void 0?t.depth:1;let f=t.bevelEnabled!==void 0?t.bevelEnabled:!0,u=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:u-.1,_=t.bevelOffset!==void 0?t.bevelOffset:0,d=t.bevelSegments!==void 0?t.bevelSegments:3;const m=t.extrudePath,v=t.UVGenerator!==void 0?t.UVGenerator:yv;let x,M=!1,P,T,R,k;m&&(x=m.getSpacedPoints(h),M=!0,f=!1,P=m.computeFrenetFrames(h,!1),T=new I,R=new I,k=new I),f||(d=0,u=0,g=0,_=0);const H=a.extractPoints(l);let y=H.shape;const w=H.holes;if(!hi.isClockWise(y)){y=y.reverse();for(let q=0,A=w.length;q<A;q++){const oe=w[q];hi.isClockWise(oe)&&(w[q]=oe.reverse())}}const z=hi.triangulateShape(y,w),B=y;for(let q=0,A=w.length;q<A;q++){const oe=w[q];y=y.concat(oe)}function ie(q,A,oe){return A||console.error("THREE.ExtrudeGeometry: vec does not exist"),q.clone().addScaledVector(A,oe)}const V=y.length,ce=z.length;function ee(q,A,oe){let $,X,j;const ue=q.x-A.x,ae=q.y-A.y,C=oe.x-q.x,S=oe.y-q.y,F=ue*ue+ae*ae,W=ue*S-ae*C;if(Math.abs(W)>Number.EPSILON){const Y=Math.sqrt(F),te=Math.sqrt(C*C+S*S),Ce=A.x-ae/Y,ge=A.y+ue/Y,pe=oe.x-S/te,Ne=oe.y+C/te,de=((pe-Ce)*S-(Ne-ge)*C)/(ue*S-ae*C);$=Ce+ue*de-q.x,X=ge+ae*de-q.y;const Pe=$*$+X*X;if(Pe<=2)return new Se($,X);j=Math.sqrt(Pe/2)}else{let Y=!1;ue>Number.EPSILON?C>Number.EPSILON&&(Y=!0):ue<-Number.EPSILON?C<-Number.EPSILON&&(Y=!0):Math.sign(ae)===Math.sign(S)&&(Y=!0),Y?($=-ae,X=ue,j=Math.sqrt(F)):($=ue,X=ae,j=Math.sqrt(F/2))}return new Se($/j,X/j)}const Te=[];for(let q=0,A=B.length,oe=A-1,$=q+1;q<A;q++,oe++,$++)oe===A&&(oe=0),$===A&&($=0),Te[q]=ee(B[q],B[oe],B[$]);const Re=[];let Me,$e=Te.concat();for(let q=0,A=w.length;q<A;q++){const oe=w[q];Me=[];for(let $=0,X=oe.length,j=X-1,ue=$+1;$<X;$++,j++,ue++)j===X&&(j=0),ue===X&&(ue=0),Me[$]=ee(oe[$],oe[j],oe[ue]);Re.push(Me),$e=$e.concat(Me)}for(let q=0;q<d;q++){const A=q/d,oe=u*Math.cos(A*Math.PI/2),$=g*Math.sin(A*Math.PI/2)+_;for(let X=0,j=B.length;X<j;X++){const ue=ie(B[X],Te[X],$);xe(ue.x,ue.y,-oe)}for(let X=0,j=w.length;X<j;X++){const ue=w[X];Me=Re[X];for(let ae=0,C=ue.length;ae<C;ae++){const S=ie(ue[ae],Me[ae],$);xe(S.x,S.y,-oe)}}}const ve=g+_;for(let q=0;q<V;q++){const A=f?ie(y[q],$e[q],ve):y[q];M?(R.copy(P.normals[0]).multiplyScalar(A.x),T.copy(P.binormals[0]).multiplyScalar(A.y),k.copy(x[0]).add(R).add(T),xe(k.x,k.y,k.z)):xe(A.x,A.y,0)}for(let q=1;q<=h;q++)for(let A=0;A<V;A++){const oe=f?ie(y[A],$e[A],ve):y[A];M?(R.copy(P.normals[q]).multiplyScalar(oe.x),T.copy(P.binormals[q]).multiplyScalar(oe.y),k.copy(x[q]).add(R).add(T),xe(k.x,k.y,k.z)):xe(oe.x,oe.y,p/h*q)}for(let q=d-1;q>=0;q--){const A=q/d,oe=u*Math.cos(A*Math.PI/2),$=g*Math.sin(A*Math.PI/2)+_;for(let X=0,j=B.length;X<j;X++){const ue=ie(B[X],Te[X],$);xe(ue.x,ue.y,p+oe)}for(let X=0,j=w.length;X<j;X++){const ue=w[X];Me=Re[X];for(let ae=0,C=ue.length;ae<C;ae++){const S=ie(ue[ae],Me[ae],$);M?xe(S.x,S.y+x[h-1].y,x[h-1].x+oe):xe(S.x,S.y,p+oe)}}}ne(),me();function ne(){const q=s.length/3;if(f){let A=0,oe=V*A;for(let $=0;$<ce;$++){const X=z[$];He(X[2]+oe,X[1]+oe,X[0]+oe)}A=h+d*2,oe=V*A;for(let $=0;$<ce;$++){const X=z[$];He(X[0]+oe,X[1]+oe,X[2]+oe)}}else{for(let A=0;A<ce;A++){const oe=z[A];He(oe[2],oe[1],oe[0])}for(let A=0;A<ce;A++){const oe=z[A];He(oe[0]+V*h,oe[1]+V*h,oe[2]+V*h)}}n.addGroup(q,s.length/3-q,0)}function me(){const q=s.length/3;let A=0;we(B,A),A+=B.length;for(let oe=0,$=w.length;oe<$;oe++){const X=w[oe];we(X,A),A+=X.length}n.addGroup(q,s.length/3-q,1)}function we(q,A){let oe=q.length;for(;--oe>=0;){const $=oe;let X=oe-1;X<0&&(X=q.length-1);for(let j=0,ue=h+d*2;j<ue;j++){const ae=V*j,C=V*(j+1),S=A+$+ae,F=A+X+ae,W=A+X+C,Y=A+$+C;Ue(S,F,W,Y)}}}function xe(q,A,oe){c.push(q),c.push(A),c.push(oe)}function He(q,A,oe){je(q),je(A),je(oe);const $=s.length/3,X=v.generateTopUV(n,s,$-3,$-2,$-1);fe(X[0]),fe(X[1]),fe(X[2])}function Ue(q,A,oe,$){je(q),je(A),je($),je(A),je(oe),je($);const X=s.length/3,j=v.generateSideWallUV(n,s,X-6,X-3,X-2,X-1);fe(j[0]),fe(j[1]),fe(j[3]),fe(j[1]),fe(j[2]),fe(j[3])}function je(q){s.push(c[q*3+0]),s.push(c[q*3+1]),s.push(c[q*3+2])}function fe(q){o.push(q.x),o.push(q.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Sv(t,n,e)}static fromJSON(e,t){const n=[];for(let o=0,r=e.shapes.length;o<r;o++){const a=t[e.shapes[o]];n.push(a)}const s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new hr[s.type]().fromJSON(s)),new Kc(n,e.options)}}const yv={generateTopUV:function(i,e,t,n,s){const o=e[t*3],r=e[t*3+1],a=e[n*3],c=e[n*3+1],l=e[s*3],h=e[s*3+1];return[new Se(o,r),new Se(a,c),new Se(l,h)]},generateSideWallUV:function(i,e,t,n,s,o){const r=e[t*3],a=e[t*3+1],c=e[t*3+2],l=e[n*3],h=e[n*3+1],p=e[n*3+2],f=e[s*3],u=e[s*3+1],g=e[s*3+2],_=e[o*3],d=e[o*3+1],m=e[o*3+2];return Math.abs(a-h)<Math.abs(r-l)?[new Se(r,1-c),new Se(l,1-p),new Se(f,1-g),new Se(_,1-m)]:[new Se(a,1-c),new Se(h,1-p),new Se(u,1-g),new Se(d,1-m)]}};function Sv(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){const o=i[n];t.shapes.push(o.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}class hs extends Er{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,o,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new hs(e.radius,e.detail)}}class Zc extends jt{constructor(e=new fr([new Se(0,.5),new Se(-.5,-.5),new Se(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};const n=[],s=[],o=[],r=[];let a=0,c=0;if(Array.isArray(e)===!1)l(e);else for(let h=0;h<e.length;h++)l(e[h]),this.addGroup(a,c,h),a+=c,c=0;this.setIndex(n),this.setAttribute("position",new dt(s,3)),this.setAttribute("normal",new dt(o,3)),this.setAttribute("uv",new dt(r,2));function l(h){const p=s.length/3,f=h.extractPoints(t);let u=f.shape;const g=f.holes;hi.isClockWise(u)===!1&&(u=u.reverse());for(let d=0,m=g.length;d<m;d++){const v=g[d];hi.isClockWise(v)===!0&&(g[d]=v.reverse())}const _=hi.triangulateShape(u,g);for(let d=0,m=g.length;d<m;d++){const v=g[d];u=u.concat(v)}for(let d=0,m=u.length;d<m;d++){const v=u[d];s.push(v.x,v.y,0),o.push(0,0,1),r.push(v.x,v.y)}for(let d=0,m=_.length;d<m;d++){const v=_[d],x=v[0]+p,M=v[1]+p,P=v[2]+p;n.push(x,M,P),c+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes;return wv(t,e)}static fromJSON(e,t){const n=[];for(let s=0,o=e.shapes.length;s<o;s++){const r=t[e.shapes[s]];n.push(r)}return new Zc(n,e.curveSegments)}}function wv(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){const s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}class Dt extends jt{constructor(e=1,t=32,n=16,s=0,o=Math.PI*2,r=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:o,thetaStart:r,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const c=Math.min(r+a,Math.PI);let l=0;const h=[],p=new I,f=new I,u=[],g=[],_=[],d=[];for(let m=0;m<=n;m++){const v=[],x=m/n;let M=0;m===0&&r===0?M=.5/t:m===n&&c===Math.PI&&(M=-.5/t);for(let P=0;P<=t;P++){const T=P/t;p.x=-e*Math.cos(s+T*o)*Math.sin(r+x*a),p.y=e*Math.cos(r+x*a),p.z=e*Math.sin(s+T*o)*Math.sin(r+x*a),g.push(p.x,p.y,p.z),f.copy(p).normalize(),_.push(f.x,f.y,f.z),d.push(T+M,1-x),v.push(l++)}h.push(v)}for(let m=0;m<n;m++)for(let v=0;v<t;v++){const x=h[m][v+1],M=h[m][v],P=h[m+1][v],T=h[m+1][v+1];(m!==0||r>0)&&u.push(x,M,T),(m!==n-1||c<Math.PI)&&u.push(M,P,T)}this.setIndex(u),this.setAttribute("position",new dt(g,3)),this.setAttribute("normal",new dt(_,3)),this.setAttribute("uv",new dt(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Dt(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class En extends jt{constructor(e=1,t=.4,n=12,s=48,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:o},n=Math.floor(n),s=Math.floor(s);const r=[],a=[],c=[],l=[],h=new I,p=new I,f=new I;for(let u=0;u<=n;u++)for(let g=0;g<=s;g++){const _=g/s*o,d=u/n*Math.PI*2;p.x=(e+t*Math.cos(d))*Math.cos(_),p.y=(e+t*Math.cos(d))*Math.sin(_),p.z=t*Math.sin(d),a.push(p.x,p.y,p.z),h.x=e*Math.cos(_),h.y=e*Math.sin(_),f.subVectors(p,h).normalize(),c.push(f.x,f.y,f.z),l.push(g/s),l.push(u/n)}for(let u=1;u<=n;u++)for(let g=1;g<=s;g++){const _=(s+1)*u+g-1,d=(s+1)*(u-1)+g-1,m=(s+1)*(u-1)+g,v=(s+1)*u+g;r.push(_,d,v),r.push(d,m,v)}this.setIndex(r),this.setAttribute("position",new dt(a,3)),this.setAttribute("normal",new dt(c,3)),this.setAttribute("uv",new dt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new En(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}}class jc extends jt{constructor(e=new Bu(new I(-1,-1,0),new I(-1,1,0),new I(1,1,0)),t=64,n=1,s=8,o=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:o};const r=e.computeFrenetFrames(t,o);this.tangents=r.tangents,this.normals=r.normals,this.binormals=r.binormals;const a=new I,c=new I,l=new Se;let h=new I;const p=[],f=[],u=[],g=[];_(),this.setIndex(g),this.setAttribute("position",new dt(p,3)),this.setAttribute("normal",new dt(f,3)),this.setAttribute("uv",new dt(u,2));function _(){for(let x=0;x<t;x++)d(x);d(o===!1?t:0),v(),m()}function d(x){h=e.getPointAt(x/t,h);const M=r.normals[x],P=r.binormals[x];for(let T=0;T<=s;T++){const R=T/s*Math.PI*2,k=Math.sin(R),H=-Math.cos(R);c.x=H*M.x+k*P.x,c.y=H*M.y+k*P.y,c.z=H*M.z+k*P.z,c.normalize(),f.push(c.x,c.y,c.z),a.x=h.x+n*c.x,a.y=h.y+n*c.y,a.z=h.z+n*c.z,p.push(a.x,a.y,a.z)}}function m(){for(let x=1;x<=t;x++)for(let M=1;M<=s;M++){const P=(s+1)*(x-1)+(M-1),T=(s+1)*x+(M-1),R=(s+1)*x+M,k=(s+1)*(x-1)+M;g.push(P,T,k),g.push(T,R,k)}}function v(){for(let x=0;x<=t;x++)for(let M=0;M<=s;M++)l.x=x/t,l.y=M/s,u.push(l.x,l.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new jc(new hr[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}}class Z_ extends Yn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class Xe extends ao{constructor(e){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.type="MeshStandardMaterial",this.color=new qe(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new qe(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=gu,this.normalScale=new Se(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new In,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class ms extends Xe{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Se(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Wt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new qe(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new qe(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new qe(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class Wu extends Mt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new qe(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}}class bv extends Wu{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Mt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new qe(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}}const Sa=new St,Ah=new I,Ch=new I;class Ev{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Se(512,512),this.map=null,this.mapPass=null,this.matrix=new St,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Gc,this._frameExtents=new Se(1,1),this._viewportCount=1,this._viewports=[new It(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;Ah.setFromMatrixPosition(e.matrixWorld),t.position.copy(Ah),Ch.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Ch),t.updateMatrixWorld(),Sa.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Sa),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Sa)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class Tv extends Ev{constructor(){super(new Ru(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Rh extends Wu{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Mt.DEFAULT_UP),this.updateMatrix(),this.target=new Mt,this.shadow=new Tv}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class Av{constructor(e=!0){this.autoStart=e,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1}start(){this.startTime=Ph(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let e=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){const t=Ph();e=(t-this.oldTime)/1e3,this.oldTime=t,this.elapsedTime+=e}return e}}function Ph(){return performance.now()}const kh=new St;class Cv{constructor(e,t,n=0,s=1/0){this.ray=new yu(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new Hc,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return kh.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(kh),this}intersectObject(e,t=!0,n=[]){return xc(e,this,n,t),n.sort(Lh),n}intersectObjects(e,t=!0,n=[]){for(let s=0,o=e.length;s<o;s++)xc(e[s],this,n,t);return n.sort(Lh),n}}function Lh(i,e){return i.distance-e.distance}function xc(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){const o=i.children;for(let r=0,a=o.length;r<a;r++)xc(o[r],e,t,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:kc}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=kc);class Rv{constructor(){this.name="web"}async init(){console.info("[platform] web (dev / no portal SDK)")}ready(){}happytime(){}async showRewardedAd(){return console.warn("[ads] no ad platform — rewarded denied"),!1}async showInterstitialAd(){console.info("[ads] (web stub) interstitial")}gameplayStart(){}gameplayStop(){}}const Dh=3e3;class Pv{constructor(e){this.leaderboardKey=e,this.name="crazygames"}get sdk(){return window.CrazyGames?.SDK}async init(){try{const e=this.sdk?.init?.();if(e){let t;const n=new Promise(o=>{t=setTimeout(()=>o("timeout"),Dh)}),s=await Promise.race([e.then(()=>"sdk"),n]);if(t!==void 0&&clearTimeout(t),s==="timeout"){console.warn(`[platform] CrazyGames SDK init timed out after ${Dh}ms — continuing degraded`);return}}this.sdk?.game?.loadingStart?.(),console.info("[platform] CrazyGames SDK ready")}catch(e){console.warn("[platform] CrazyGames init failed",e)}}ready(){try{this.sdk?.game?.loadingStop?.()}catch{}}getStorage(){const e=this.sdk?.data;if(e)return{getItem:t=>{try{return e.getItem(t)}catch{return null}},setItem:(t,n)=>{try{e.setItem(t,n)}catch{}},removeItem:t=>{try{e.removeItem?.(t)}catch{}}}}happytime(){try{this.sdk?.game?.happytime?.()}catch{}}onMuteChange(e){const t=this.sdk?.game;if(!t?.addSettingsChangeListener)return;const n=()=>{try{e(!!t.settings?.muteAudio)}catch{}};try{n(),t.addSettingsChangeListener(n)}catch{}}async getUser(){try{const e=await this.sdk?.user?.getUser?.();return e?.username?{username:e.username,avatarUrl:e.profilePictureUrl}:null}catch{return null}}onAuthChange(e){const t=this.sdk?.user;if(t?.addAuthListener)try{t.addAuthListener(n=>{try{e(n?.username?{username:n.username,avatarUrl:n.profilePictureUrl}:null)}catch(s){console.warn("[platform] onAuthChange handler failed",s)}})}catch{}}leaderboardReady(){return!!this.leaderboardKey&&!!this.sdk?.user?.submitScore&&!!globalThis.crypto?.subtle}async submitScore(e){if(!this.leaderboardReady())return!1;try{const t=Uint8Array.from(atob(this.leaderboardKey),c=>c.charCodeAt(0)),n=await crypto.subtle.importKey("raw",t,"AES-GCM",!1,["encrypt"]),s=crypto.getRandomValues(new Uint8Array(12)),o=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:s},n,new TextEncoder().encode(String(e)))),r=new Uint8Array(s.length+o.length);r.set(s,0),r.set(o,s.length);let a="";for(const c of r)a+=String.fromCharCode(c);return await this.sdk.user.submitScore({encryptedScore:btoa(a),score:e}),!0}catch(t){return console.warn("[platform] submitScore failed",t),!1}}runAd(e,t){const n=this.sdk?.ad;return n?.requestAd?new Promise(s=>{const o=Date.now();let r=!1,a=!1,c;const l=h=>{a||(a=!0,c!==void 0&&clearTimeout(c),s(h))};c=setTimeout(()=>l(!1),t);try{const h=n.requestAd(e,{adStarted:()=>{r=!0},adFinished:()=>l(r||Date.now()-o>=2500),adError:()=>l(!1)});h&&typeof h.then=="function"&&h.then(void 0,()=>l(!1))}catch{l(!1)}}):Promise.resolve(!1)}showRewardedAd(){return this.runAd("rewarded",6e4)}async showInterstitialAd(){await this.runAd("midgame",12e3)}gameplayStart(){try{this.sdk?.game?.gameplayStart?.()}catch{}}gameplayStop(){try{this.sdk?.game?.gameplayStop?.()}catch{}}}class kv{constructor(){this.name="gamedistribution",this.rewardEarned=!1}get sdk(){return window.gdsdk}async init(){window.addEventListener("gd_sdk_event",t=>{t.detail?.name==="SDK_REWARDED_WATCH_COMPLETE"&&(this.rewardEarned=!0)});const e=Date.now();for(;!this.sdk&&Date.now()-e<3e3;)await new Promise(t=>setTimeout(t,100));console.info(this.sdk?"[platform] GameDistribution SDK ready":"[platform] GameDistribution SDK not present (ads disabled)")}ready(){}happytime(){}async showRewardedAd(){const e=this.sdk;if(!e?.showAd)return!1;const t=e.AdType?.Rewarded??"rewarded";this.rewardEarned=!1;try{e.preloadAd&&await wa(e.preloadAd(t),15e3),await wa(e.showAd(t),6e4)}catch{return!1}return await new Promise(n=>setTimeout(n,300)),this.rewardEarned}async showInterstitialAd(){const e=this.sdk;if(e?.showAd)try{await wa(e.showAd(e.AdType?.Interstitial??"interstitial"),15e3)}catch{}}gameplayStart(){}gameplayStop(){}}function wa(i,e){return Promise.race([Promise.resolve(i),new Promise(t=>setTimeout(t,e))])}class Ys{constructor(e){this.leaderboardName=e,this.name="yandex",this.lbAvailable=!1}async init(){const e=window.YaGames;if(!e?.init){console.info("[platform] Yandex SDK not present (ads/save disabled)");return}try{this.ysdk=await e.init(),this.lang=this.ysdk.environment?.i18n?.lang||void 0,console.info("[platform] Yandex lang =",this.lang??"(none)");try{this.safeStorage=await this.ysdk.getStorage?.()}catch{}try{this.player=await this.ysdk.getPlayer?.({scopes:!1})}catch{}if(this.leaderboardName)try{this.lbAvailable=!!await this.ysdk.isAvailableMethod?.("leaderboards.setScore")}catch{this.lbAvailable=!1}console.info("[platform] Yandex SDK ready")}catch(t){console.warn("[platform] Yandex init failed",t)}}static swallow(e){e&&typeof e.then=="function"&&Promise.resolve(e).catch(()=>{})}ready(){try{Ys.swallow(this.ysdk?.features?.LoadingAPI?.ready?.())}catch{}}happytime(){}getLang(){return this.lang}getStorage(){const e=this.safeStorage;if(e)return{getItem:t=>{try{return e.getItem(t)}catch{return null}},setItem:(t,n)=>{try{e.setItem(t,n)}catch{}},removeItem:t=>{try{e.removeItem(t)}catch{}}}}async getUser(){const e=this.player;if(!e)return null;try{if(e.getMode?.()==="lite")return null;const t=e.getName?.()??"";return t?{username:t,avatarUrl:e.getPhoto?.("medium")}:null}catch{return null}}leaderboardReady(){return this.lbAvailable&&!!this.leaderboardName}async submitScore(e){if(!this.leaderboardReady())return!1;try{return await this.ysdk.leaderboards.setScore(this.leaderboardName,Math.floor(e)),!0}catch(t){return console.warn("[platform] submitScore failed",t),!1}}showRewardedAd(){const e=this.ysdk?.adv?.showRewardedVideo;return e?new Promise(t=>{let n=!1,s=!1,o;const r=a=>{s||(s=!0,o!==void 0&&clearTimeout(o),t(a))};o=setTimeout(()=>r(n),6e4);try{e({callbacks:{onRewarded:()=>{n=!0},onClose:()=>r(n),onError:()=>r(!1)}})}catch{r(!1)}}):Promise.resolve(!1)}showInterstitialAd(){const e=this.ysdk?.adv?.showFullscreenAdv;return e?new Promise(t=>{let n=!1,s;const o=()=>{n||(n=!0,s!==void 0&&clearTimeout(s),t())};s=setTimeout(o,15e3);try{e({callbacks:{onClose:o,onError:o}})}catch{o()}}):Promise.resolve()}gameplayStart(){try{Ys.swallow(this.ysdk?.features?.GameplayAPI?.start?.())}catch{}}gameplayStop(){try{Ys.swallow(this.ysdk?.features?.GameplayAPI?.stop?.())}catch{}}}class Lv{constructor(){this.name="y8"}get sdk(){return window.__y8sdk}async init(){const e=Date.now();for(;!this.sdk&&Date.now()-e<3e3;)await new Promise(t=>setTimeout(t,100));console.info(this.sdk?"[platform] Y8 SDK ready":"[platform] Y8 SDK not present (ads disabled)")}ready(){}happytime(){}async showRewardedAd(){const e=this.sdk;if(!e?.showAd)return!1;let t=!1;try{await Ih(e.showAd({type:"reward",name:"reward",beforeReward:n=>{try{n()}catch{}},adViewed:()=>{t=!0},adDismissed:()=>{t=!1},adBreakDone:()=>{}}),6e4)}catch{return!1}return await new Promise(n=>setTimeout(n,200)),t}async showInterstitialAd(){const e=this.sdk;if(e?.showAd)try{await Ih(e.showAd({type:"next",name:"level-complete",adBreakDone:()=>{}}),15e3)}catch{}}gameplayStart(){}gameplayStop(){}}function Ih(i,e){return Promise.race([Promise.resolve(i),new Promise(t=>setTimeout(t,e))])}const Nh="rewarded_state_changed",Uh="interstitial_state_changed";class Dv{constructor(){this.name="playgama"}get bridge(){const e=window;return e.bridge??e.playgamaBridge}async init(){const e=Date.now();for(;!this.bridge&&Date.now()-e<3e3;)await new Promise(n=>setTimeout(n,100));const t=this.bridge;if(!t){console.info("[platform] Playgama bridge not present (ads disabled)");return}try{await Iv(t.initialize(),8e3)}catch{}console.info(`[platform] Playgama bridge ready — platform=${t.platform?.id??"?"}`)}ready(){}happytime(){}async showRewardedAd(){const e=this.bridge?.advertisement;return e?.showRewarded?new Promise(t=>{let n=!1;const s=r=>{if(!n){n=!0;try{e.off?.(Nh,o)}catch{}t(r)}},o=r=>{r==="rewarded"?s(!0):(r==="closed"||r==="failed")&&s(!1)};try{e.on(Nh,o),e.showRewarded()}catch{s(!1)}setTimeout(()=>s(!1),6e4)}):!1}async showInterstitialAd(){const e=this.bridge?.advertisement;e?.showInterstitial&&await new Promise(t=>{let n=!1;const s=()=>{if(!n){n=!0;try{e.off?.(Uh,o)}catch{}t()}},o=r=>{(r==="closed"||r==="failed")&&s()};try{e.on(Uh,o),e.showInterstitial()}catch{s()}setTimeout(s,2e4)})}gameplayStart(){}gameplayStop(){}}function Iv(i,e){return Promise.race([Promise.resolve(i),new Promise(t=>setTimeout(t,e))])}const qo="gm_sdk_event";class Nv{constructor(){this.name="gamemonetize"}get sdk(){return window.sdk}async init(){const e=Date.now();for(;!this.sdk?.showBanner&&Date.now()-e<3e3;)await new Promise(t=>setTimeout(t,100));console.info(this.sdk?.showBanner?"[platform] GameMonetize SDK ready":"[platform] GameMonetize SDK not present (ads disabled)")}ready(){}happytime(){}async showRewardedAd(){const e=this.sdk;if(!e?.showBanner)return!1;const t=e.showBanner.bind(e);return new Promise(n=>{let s=!1,o=!1;const r=c=>{s||(s=!0,window.removeEventListener(qo,a),n(c))},a=c=>{const l=c.detail?.name;l==="SDK_GAME_PAUSE"?o=!0:l==="SDK_GAME_START"&&r(o)};window.addEventListener(qo,a);try{t()}catch{r(!1)}setTimeout(()=>r(!1),6e4)})}async showInterstitialAd(){const e=this.sdk;if(!e?.showBanner)return;const t=e.showBanner.bind(e);await new Promise(n=>{let s=!1;const o=()=>{s||(s=!0,window.removeEventListener(qo,r),n())},r=a=>{a.detail?.name==="SDK_GAME_START"&&o()};window.addEventListener(qo,r);try{t()}catch{o()}setTimeout(o,2e4)})}gameplayStart(){}gameplayStop(){}}class Uv{constructor(){this.name="mobile"}async init(){console.info("[platform] mobile (Capacitor)")}ready(){}happytime(){}async showRewardedAd(){return console.warn("[ads] no ad platform — rewarded denied"),!1}async showInterstitialAd(){console.info("[ads] (mobile stub) interstitial")}gameplayStart(){}gameplayStop(){}}function Fv(i={}){const e=window;return e.Capacitor?.isNativePlatform?.()?new Uv:e.PLAYGAMA_OPTIONS?new Dv:e.CrazyGames?.SDK?new Pv(i.leaderboardKey):e.GD_OPTIONS||e.gdsdk?new kv:e.YaGames?new Ys(i.yandexLeaderboardName):e.Y8_OPTIONS||e.y8?new Lv:e.SDK_OPTIONS?new Nv:new Rv}class Ov{constructor(e){this.platform=e,this.listeners=[],this.showing=0,this.gameplayLive=()=>!0,this.startShown=!1}onAdChange(e){this.listeners.push(e)}emit(e){if(this.showing+=e?1:-1,this.showing<0&&(this.showing=0),!(e?this.showing!==1:this.showing!==0))for(const t of this.listeners)try{t(e)}catch(n){console.warn("[ads] onAdChange listener failed",n)}}async run(e,t,n){const s=this.gameplayLive();s&&this.platform.gameplayStop(),this.emit(!0);try{return await e()}catch(o){return console.warn(`[ads] ${n} failed`,o),t}finally{this.emit(!1),s&&this.platform.gameplayStart()}}rewarded(){return this.run(()=>this.platform.showRewardedAd(),!1,"rewarded")}async interstitial(){await this.run(()=>this.platform.showInterstitialAd(),void 0,"interstitial")}async startInterstitial(){this.startShown||(this.startShown=!0,!new Set(["gamedistribution","gamemonetize"]).has(this.platform.name))||await this.interstitial()}}class Bv{constructor(e,t,n=2e4){if(this.namespace=e,this.flushMs=n,this.cache=new Map,this.pending=new Set,this.timer=null,this.storage=t??localStorage,this.lastFlush=Date.now(),typeof window<"u"){const s=()=>this.flush();window.addEventListener("pagehide",s),window.addEventListener("beforeunload",s),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&this.flush()})}}key(e){return`${this.namespace}:${e}`}get(e,t){const n=this.key(e);let s;if(this.cache.has(n))s=this.cache.get(n)??null;else{try{s=this.storage.getItem(n)}catch{s=null}this.cache.set(n,s)}if(s===null)return t;try{return JSON.parse(s)}catch{return t}}set(e,t){const n=this.key(e);let s;try{s=JSON.stringify(t)}catch(o){console.warn("[save] set failed",o);return}this.cache.get(n)!==s&&(this.cache.set(n,s),this.pending.add(n),this.schedule())}remove(e){const t=this.key(e);this.cache.get(t)!==null&&(this.cache.set(t,null),this.pending.add(t),this.schedule())}schedule(){if(this.timer!==null)return;const e=Math.max(0,this.flushMs-(Date.now()-this.lastFlush));this.timer=setTimeout(()=>{this.timer=null,this.flush()},e)}invalidate(){this.timer!==null&&(clearTimeout(this.timer),this.timer=null),this.pending.clear(),this.cache.clear(),this.lastFlush=Date.now()}flush(){if(this.timer!==null&&(clearTimeout(this.timer),this.timer=null),this.lastFlush=Date.now(),this.pending.size!==0){for(const e of this.pending){const t=this.cache.get(e)??null;try{t===null?this.storage.removeItem(e):this.storage.setItem(e,t)}catch(n){console.warn("[save] flush failed",n)}}this.pending.clear()}}}async function zv(i){const e=Fv({leaderboardKey:i.leaderboardKey});await e.init();const t=new Bv(i.saveNamespace,e.getStorage?.()),n=new Ov(e);return{platform:e,ads:n,save:t}}async function Hv(i){const e=await zv({saveNamespace:i.saveNamespace,leaderboardKey:i.leaderboardKey}),t=document.getElementById(i.parent??"game")??document.body;let n;try{n=new V1({antialias:!0,alpha:!!i.transparent,preserveDrawingBuffer:!!i.preserveDrawingBuffer})}catch(_){throw t.innerHTML='<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,-apple-system,sans-serif;color:#e9eef2;background:#0a0f1c;line-height:1.5"><div><div style="font-size:40px;margin-bottom:12px">🧩</div><div style="font-weight:800;font-size:16px;margin-bottom:6px">This game needs WebGL</div><div style="font-size:13px;color:#8fa3b5;max-width:320px">Please update your browser or turn on hardware acceleration, then reload the page.</div></div></div>',_ instanceof Error?_:new Error("WebGL unavailable")}n.setPixelRatio(Math.min(window.devicePixelRatio,2)),t.appendChild(n.domElement),n.domElement.addEventListener("webglcontextlost",_=>_.preventDefault(),!1);const s=new W1,o=new _n(50,1,.1,100);let r;const a=void 0;{const[{EffectComposer:_},{RenderPass:d},{OutputPass:m}]=await Promise.all([zs(()=>import("./EffectComposer-C4atVw5Q.js"),__vite__mapDeps([0,1,2]),import.meta.url),zs(()=>import("./RenderPass-KQhw2aXB.js"),__vite__mapDeps([3,2]),import.meta.url),zs(()=>import("./OutputPass-DCX_F2An.js"),__vite__mapDeps([4,2]),import.meta.url)]);if(n.toneMapping=su,n.toneMappingExposure=.86,r=new _(n),r.addPass(new d(s,o)),r.addPass(new m),i.grade){const{ShaderPass:v}=await zs(async()=>{const{ShaderPass:M}=await import("./ShaderPass-Be1fnOm6.js");return{ShaderPass:M}},__vite__mapDeps([1,2]),import.meta.url),x=i.grade;r.addPass(new v({uniforms:{tDiffuse:{value:null},saturation:{value:x.saturation??1},contrast:{value:x.contrast??1},brightness:{value:x.brightness??0},tint:{value:new I(...x.tint??[1,1,1])}},vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:["uniform sampler2D tDiffuse; uniform float saturation; uniform float contrast; uniform float brightness; uniform vec3 tint;","varying vec2 vUv;","void main(){","  vec4 c = texture2D(tDiffuse, vUv);","  vec3 col = (c.rgb - 0.5) * contrast + 0.5;","  float l = dot(col, vec3(0.299, 0.587, 0.114));","  col = mix(vec3(l), col, saturation) * tint + brightness;","  gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);","}"].join(`
`)}))}}const c=()=>{const _=t.clientWidth||window.innerWidth,d=t.clientHeight||window.innerHeight;_===0||d===0||(n.setSize(_,d),r?.setSize(_,d),o.aspect=_/d,o.updateProjectionMatrix())};c(),window.addEventListener("resize",c),typeof ResizeObserver<"u"&&new ResizeObserver(()=>c()).observe(t);const l=[],h=new Av;let p=!1;const f=()=>{const _=h.getDelta();try{for(const d of l)d(_);r?r.render():n.render(s,o)}catch(d){p||(p=!0,console.error("[render loop] frame error, continuing:",d))}};n.setAnimationLoop(f);let u=!1;const g=_=>{_!==u&&(u=_,_?n.setAnimationLoop(null):(h.getDelta(),n.setAnimationLoop(f)))};return n.domElement.addEventListener("webglcontextrestored",()=>{c(),u||n.setAnimationLoop(f)},!1),{renderer:n,scene:s,camera:o,services:e,bloom:a,onFrame:_=>l.push(_),setPaused:g}}const ba=i=>(i??"").trim().toLowerCase().split(/[-_]/)[0].replace(/[^a-z]/g,"");function Gv(i){const{supported:e,fallback:t="en",platform:n,param:s="lang"}=i,o=c=>!!c&&e.includes(c),r=[];try{r.push(ba(n?.getLang?.()))}catch{}try{r.push(ba(new URLSearchParams(location.search).get(s)))}catch{}for(const c of navigator.languages??[navigator.language])r.push(ba(c));const a=r.find(o)??t;try{document.documentElement.lang=a}catch{}return a}const Vv={unavailable:"Unavailable",backTomorrow:"Back tomorrow",limitReached:"Ad limit reached",readyIn:i=>`Ready in ${i}`,leftToday:i=>`${i} left today`},Wv=(i=new Date)=>`${i.getFullYear()}-${String(i.getMonth()+1).padStart(2,"0")}-${String(i.getDate()).padStart(2,"0")}`;class Xv{constructor(e,t=20,n="adGate",s=Vv){this.save=e,this.globalDailyMax=t,this.saveKey=n,this.str=s,this.offers=new Map}register(...e){for(const t of e)this.offers.set(t.id,t)}state(){const e=this.save.get(this.saveKey,{day:"",used:{},at:{}}),t=Wv();return e.day!==t?{day:t,used:{},at:e.at??{}}:{day:t,used:e.used??{},at:e.at??{}}}totalUsed(e){let t=0;for(const n of Object.keys(e.used))t+=e.used[n]??0;return t}check(e){const t=this.offers.get(e);if(!t)return{ok:!1,reason:"unknown",waitSec:0,left:0,label:this.str.unavailable};const n=this.state(),s=n.used[e]??0,o=Math.max(0,t.dailyMax-s);if(o===0)return{ok:!1,reason:"daily",waitSec:0,left:0,label:this.str.backTomorrow};if(this.totalUsed(n)>=this.globalDailyMax)return{ok:!1,reason:"global",waitSec:0,left:o,label:this.str.limitReached};const r=Math.max(0,Date.now()-(n.at[e]??0)),a=Math.ceil(Math.max(0,t.cooldownSec*1e3-r)/1e3);return a>0?{ok:!1,reason:"cooldown",waitSec:a,left:o,label:this.str.readyIn(qv(a))}:{ok:!0,reason:"ok",waitSec:0,left:o,label:this.str.leftToday(o)}}available(e){return this.check(e).ok}consume(e){const t=this.state();t.used[e]=(t.used[e]??0)+1,t.at[e]=Date.now(),this.save.set(this.saveKey,t)}}function qv(i){return i<60?`${i}s`:`${Math.floor(i/60)}:${String(i%60).padStart(2,"0")}`}const Zs=class Zs{constructor(){this.ctx=null,this.muted=!1,this.master=null,this.volume=1}ensure(){if(!this.ctx){const e=window.AudioContext??window.webkitAudioContext;e&&(this.ctx=new e),this.ctx&&(this.master=this.ctx.createGain(),this.master.gain.value=this.volume,this.master.connect(this.ctx.destination))}return this.ctx}setVolume(e){this.volume=Math.max(0,Math.min(4,e)),this.master&&(this.master.gain.value=this.volume)}resume(){const e=this.ensure();e&&e.state==="suspended"&&e.resume()}suspend(){this.ctx&&this.ctx.state==="running"&&this.ctx.suspend()}get running(){return this.ctx?.state==="running"}setMuted(e){this.muted=e}get isMuted(){return this.muted}tone(e,t,n,s,o=0){const r=this.ensure();if(!r||this.muted)return;const a=r.createOscillator(),c=r.createGain();a.type=n,a.frequency.value=e;const l=r.currentTime+o;c.gain.setValueAtTime(1e-4,l),c.gain.exponentialRampToValueAtTime(s,l+.012),c.gain.exponentialRampToValueAtTime(1e-4,l+t),a.connect(c).connect(this.master??r.destination),a.start(l),a.stop(l+t+.02)}play(e,t=0){switch(e){case"drop":this.tone(200,.11,"square",.12);break;case"merge":{const n=Math.min(Math.max(t-1,0),Zs.SCALE.length-1);this.tone(Zs.SCALE[n],.13,"triangle",.16);break}case"combo":{const n=1+Math.min(t,6)*.045,s=[523.25,659.25,783.99,1046.5];s.forEach((o,r)=>this.tone(o*n,.13,r===s.length-1?"triangle":"square",.14,r*.06)),this.tone(1567.98*n,.16,"sine",.09,s.length*.06);break}case"over":this.tone(150,.5,"sine",.2);break;case"tap":this.tone(440*Math.pow(2,Math.min(Math.max(t,0),12)/12),.05,"sine",.1);break;case"boost":this.tone(660,.16,"triangle",.16);break;case"grab":this.tone(880,.04,"sine",.06);break;case"exit":{this.tone(320,.09,"triangle",.14),this.tone(196,.12,"sine",.1),this.tone(1046.5,.18,"sine",.1,.03),this.tone(1567.98,.14,"sine",.06,.05);break}case"star":{const n=1+Math.min(Math.max(t,0),3)*.16;this.tone(783.99*n,.1,"triangle",.14),this.tone(1174.66*n,.14,"sine",.09,.02);break}case"win":{const n=[523.25,659.25,783.99,1046.5,1318.51];n.forEach((s,o)=>this.tone(s,.18,o>=3?"triangle":"square",.15,o*.075)),this.tone(1567.98,.4,"sine",.1,n.length*.075),this.tone(2093,.3,"sine",.06,n.length*.075+.05);break}}}};Zs.SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51];let Mc=Zs;const $v=130.81;class pr{constructor(e){this.ctx=null,this.master=null,this.noiseBuf=null,this.timer=null,this.nextTime=0,this.step=0,this.playing=!1,this.muted=!1,this.volume=1,this.index=0,this.tracks=[{name:"Chill",bpm:82,wave:"triangle",gain:.1,scale:[0,3,5,7,10],prog:[0,-2,-5,-4],hat:!1},{name:"Upbeat",bpm:118,wave:"square",gain:.08,scale:[0,2,4,7,9],prog:[0,5,-3,-1],hat:!0},{name:"Arcade",bpm:140,wave:"sawtooth",gain:.06,scale:[0,2,3,5,7,10],prog:[0,-5,3,-2],hat:!0},{name:"Ambient",bpm:64,wave:"sine",gain:.09,scale:[0,2,5,7,9],prog:[0,-3,-7,-5],hat:!1},{name:"Stone",bpm:72,wave:"triangle",gain:.085,scale:[0,3,7,10],prog:[0,-4,-2,-7],hat:!1},{name:"Drift",bpm:88,wave:"sine",gain:.075,scale:[0,2,4,7,11],prog:[0,4,-3,2],hat:!1},{name:"Sunbeam",bpm:96,wave:"triangle",gain:.085,scale:[0,2,4,7,9],prog:[0,7,5,7],hat:!1,swing:.18,pad:[0,4,7],lead:"x..xx.x.x..xx.x.",bass:"x..x..x.x..x..x."},{name:"Bounce",bpm:118,wave:"square",gain:.07,scale:[0,2,4,7,9],prog:[0,5,7,5],hat:!0,swing:.2,pad:[0,4,7],lead:"x.x.xx..x.x.xx..",bass:"x...x...x...x..."},{name:"Skiprope",bpm:132,wave:"triangle",gain:.07,scale:[0,2,4,7,9],prog:[0,5,10,7],hat:!0,swing:.22,pad:[0,4,7],lead:"xx.x.x.xxx.x.x.x",bass:"x..x..x...x.x..."},{name:"Blossom",bpm:84,wave:"sine",gain:.08,scale:[0,2,4,7,9],prog:[0,5,2,7],hat:!1,swing:.12,pad:[0,4,7],lift:24,lead:"x..x..x...x.x...",bass:"x.......x......."},{name:"Fiesta",bpm:108,wave:"sawtooth",gain:.055,scale:[0,2,4,7,9],prog:[0,7,10,5],hat:!0,swing:.25,pad:[0,4,7],lead:"x.xx.xx.x.xx.xx.",bass:"x..x.x..x..x.x.."}],e&&e.length&&(this.tracks=e)}ensure(){if(!this.ctx){const e=window.AudioContext??window.webkitAudioContext;if(!e)return null;this.ctx=new e,this.master=this.ctx.createGain(),this.master.gain.value=this.muted?0:this.volume,this.master.connect(this.ctx.destination);const t=Math.floor(this.ctx.sampleRate*.2);this.noiseBuf=this.ctx.createBuffer(1,t,this.ctx.sampleRate);const n=this.noiseBuf.getChannelData(0);for(let s=0;s<t;s++)n[s]=Math.random()*2-1}return this.ctx}get trackName(){return this.tracks[this.index].name}get track(){return this.index}get isPlaying(){return this.playing}start(e=this.index){const t=this.ensure();t&&(t.state==="suspended"&&t.resume(),this.index=e,this.step=0,this.playing=!0,this.nextTime=t.currentTime+.1,this.timer==null&&(this.timer=setInterval(()=>this.schedule(),25)))}stop(){this.playing=!1,this.timer!=null&&(clearInterval(this.timer),this.timer=null)}suspend(){this.stop(),this.ctx&&this.ctx.state==="running"&&this.ctx.suspend()}setTrack(e){const t=this.tracks.length;this.index=(e%t+t)%t,this.step=0}next(){return this.setTrack(this.index+1),this.trackName}setVolume(e){this.volume=Math.max(0,Math.min(4,e)),this.master&&(this.master.gain.value=this.muted?0:this.volume)}setMuted(e){this.muted=e,this.master&&(this.master.gain.value=e?0:this.volume)}schedule(){const e=this.ctx;if(!e||!this.playing)return;const t=this.tracks[this.index],n=60/t.bpm/2;for(;this.nextTime<e.currentTime+.12;)this.playStep(this.step,this.nextTime,t,n),this.step++,this.nextTime+=n}freq(e){return $v*Math.pow(2,e/12)}voice(e,t,n,s,o){const r=this.ctx,a=r.createOscillator(),c=r.createGain();a.type=s,a.frequency.value=e,c.gain.setValueAtTime(1e-4,t),c.gain.exponentialRampToValueAtTime(o,t+.02),c.gain.exponentialRampToValueAtTime(1e-4,t+n),a.connect(c).connect(this.master),a.start(t),a.stop(t+n+.02)}hat(e,t){const n=this.ctx;if(!this.noiseBuf)return;const s=n.createBufferSource();s.buffer=this.noiseBuf;const o=n.createBiquadFilter();o.type="highpass",o.frequency.value=7e3;const r=n.createGain();r.gain.setValueAtTime(t,e),r.gain.exponentialRampToValueAtTime(1e-4,e+.05),s.connect(o).connect(r).connect(this.master),s.start(e),s.stop(e+.06)}static hit(e,t,n){return e?e[t%e.length]==="x":n}playStep(e,t,n,s){const o=e%16,r=n.prog[Math.floor(o/4)%n.prog.length],a=t+(o%2===1?(n.swing??0)*s:0);if(pr.hit(n.bass,o,o%2===0)&&this.voice(this.freq(r-12),a,.26,"triangle",n.gain*.6),pr.hit(n.lead,o,!0)){const c=n.scale[o%n.scale.length];this.voice(this.freq(r+c+(n.lift??12)),a,.16,n.wave,n.gain*.4)}if(o%4===0){const c=n.pad??[0];for(const l of c)this.voice(this.freq(r+l),t,.5,"sine",n.gain*.3/c.length)}n.hat&&o%2===1&&this.hat(a,n.gain*1.2)}}const Jc={"hud.shop":"Shop","hud.daily":"Daily streak","hud.ach":"Achievements","hud.meadow":"Butterfly Meadow","hud.map":"Level select","hud.pause":"Pause","hud.moves":"moves","hud.best":"⭐ best {n}","btn.gotit":"Got it","btn.close":"Close","btn.play":"Play","btn.playArrow":"▶ Play","btn.resume":"Resume","btn.claim":"Claim","btn.on":"On","btn.off":"Off",wormtip:"👆 Drag the head","ho.title":"Cocoon Crossing","ho.tab.basics":"Basics","ho.tab.obstacles":"Obstacles","ho.tab.modes":"Modes","ho.b.drag":"Drag a worm's <b>head</b> — it crawls cell by cell. The tail just follows.","ho.b.home":"Bring every worm to the cocoon of <b>its own colour</b>.","ho.b.stars":"Fewer moves, more stars. The move limit is generous — but not endless.","ho.b.help":"Stuck? Use <b>Hint</b>, <b>Undo</b> or <b>Skip</b> below — earn more by clearing levels.","ho.b.journey":"<b>Journey</b> — 140 levels across 7 chapters. Each chapter opens a new garden.","ho.b.zen":"<b>Zen</b> — endless boards, no stars and no progress to lose. Clear one and the next drifts in.","ho.b.daily":"<b>Daily</b> — one puzzle a day, with a butterfly you can only catch that day.","ho.b.cocoon":"Clearing a level grows a <b>cocoon</b>. It hatches a few hours later — 6 butterfly species to collect.","ho.b.flock":"Tap a butterfly you have raised to pick <b>which flock flies up</b> when you win.","lose.moves":"Out of moves","lose.stuck":"No way through","lose.undo":"↩️ Undo last move","lose.undoN":"↩️ Undo last move ({n})","lose.subStuck":"No move left that reaches a cocoon · {n} moves used","lose.subMoves":"{n} moves used · best possible {par}","lose.retry":"↻ Retry","lose.map":"🗺 Level map","ch.title":"Chapter unlocked","ch.titleN":"Chapter {n} unlocked","ch.use":"Use it now","ch.later":"Later","win.title":"Solved!","win.replay":"↻ Replay","win.next":"▶ Next level","win.levels":"🗺 Levels","win.meadow":"🦋 Meadow","win.enter":"▶ Enter {name}","win.movesPar":"{n} moves · best possible {par}","win.movesOnly":"{n} moves","win.chapterCleared":"🎉 <b>{name}</b> chapter cleared!","win.nextUp":"Next up: <b>{name}</b>","win.nextUpObs":"Next up: <b>{name}</b> — new: {emoji} {obs}","map.title":"Levels","map.zenName":"Zen mode","map.zenDesc":"Endless calm — no stars, no timer","map.sub":"{cleared} / {total} cleared · ★ {stars}/{max}","map.playStar":"★ {n} · {name}","map.playStarNeed":"★ {n} · {name} — ≤{need}","map.replayName":"▶ Replay {n} · {name}","map.playName":"▶ Play {n} · {name}","map.tabStart":"start","pause.title":"Paused","pause.howto":"How to play","pause.daily":"📅 Daily streak","pause.ach":"🏅 Achievements","pause.restart":"↻ Restart level","pause.next":"⇄ Next level","pause.sound":"🔊 Sound","pause.trackTip":"Change music track","pause.musicNow":"Music: {name} — tap to change","shop.title":"Shop","shop.chapterReward":"Chapter {n} reward","ach.title":"Achievements","ach.claimAll":"Claim all","ach.claimAllN":"Claim all ({n})","ach.ready":"Ready to claim","ach.progress":"In progress","ach.unlocked":"Unlocked","ach.subReady":"{n} ready to claim · {got}/{total} unlocked","ach.subUnlocked":"{got}/{total} unlocked","ach.rwSkin":"{name} skin","ach.rwSkinUnlocked":"{name} skin unlocked","ach.then":"then {list}","login.title":"Daily streak","login.reward":"Daily reward","login.comeDaily":"Come back every day","login.comeTomorrow":"Come back tomorrow","login.day7":"Come back every day — day 7 is the big one.","login.doneToday":"Done for today","login.dayN":"Day {n}","login.streak":"Streak: {n} · next reward tomorrow.","meadow.title":"Butterfly Meadow","meadow.zenBtn":"🍃 Zen mode — endless, no stars","meadow.sub":"{owned} / {total} species · {raised} raised","meadow.cocoonEmpty":"Clear a level to grow a <b>cocoon</b> — it hatches into a butterfly.","meadow.cocoonRipe":"A cocoon is ripening — hatches in <b>{t}</b>. Come back to open it!","meadow.cocoonReady":"Your cocoon is ready!","meadow.hatch":"✨ Hatch","meadow.hatched":"{art} <b>{name}</b> butterfly! <b>+{coins}</b> coins","meadow.hatchedSkin":"{art} <b>{name}</b> butterfly! <b>+{coins}</b> coins · new skin!","msg.starBonus":"★ {at} stars — +{bonus} coins!","msg.coinsN":"+{n} coins","msg.raiseFirst":"Raise {art} {name} butterfly first","msg.flockOff":"Flock back to worm colours","msg.flockOn":"{name} flock equipped","msg.legendarySkin":"✨ Legendary — new worm skin unlocked!","msg.zenLoading":"Loading Zen levels…","msg.zenFail":"Could not load Zen levels — try again","msg.zenStart":"🍃 Zen — no stars, no timer. Just play.","msg.zenNew":"🍃 New board","msg.outOf":"Out of {name}","msg.stillSearching":"Still searching — try that again","msg.nothingUndo":"Nothing to undo yet","msg.noSkipDaily":"No skip in the daily — solve it or leave.","msg.noAd":"No ad available — try again later","msg.starterEnjoy":"Starter pack — enjoy!","msg.megaPack":"Mega pack!","msg.plusItem":"+{n} {name}","msg.plusOne":"+1 {name}","msg.skinOn":"{name} on","msg.skinUnlocked":"{name} unlocked","msg.sceneOn":"{name} on","msg.sceneUnlocked":"{name} unlocked","msg.track":"🎵 {name}","msg.dailyEarned":"Daily butterfly earned — a {name} joins your meadow! +{coins} coins","msg.dailyReplay":"Daily already solved today — nice replay!","deal.watchAd":"Watch ad","deal.watchLeft":"Watch a short ad · {n} left today","deal.freeCoins":"Free coins","deal.refill":"Refill","deal.outRefill":"Out of {name} — refill one","deal.starter":"Starter pack","deal.starterDesc":"+{n} of every helper · one-time","deal.mega":"Mega pack","deal.megaDesc":"+{n} of all {count} helpers","deal.megaBonus":"Mega bonus!","deal.dealPlus":"+{n} {name}","hud.retry":"Retry","hud.retryTip":"Restart this level","tab.free":"Free","tab.helpers":"Helpers","tab.skins":"Skins","tab.scenes":"Scenes","btn.free":"FREE","btn.claimed":"Claimed","btn.worn":"Worn","btn.wear":"Wear","btn.use":"Use","deal.todays":"Today's deal","deal.todaysDesc":"{name} ×{q} · 40% off","deal.freeItem":"Free {name} ×1","deal.itemNow":"{name} ×1 now","deal.packRow":"{name} ×{q}","deal.packDesc":"{desc} · have {n}","skin.wormSuffix":"{desc} · worm skin","scene.themeSuffix":"{desc} · scene theme","coins.plus":"+{n} coins","shop.allDone":"All done here","shop.comeMore":"Come back tomorrow for more","shop.starNext":"★ {have}/{at} → +{coins} coins","shop.starAll":"★ {have} — all star rewards claimed","obs.crossing":"Crossing","obs.crossing.t":"The sideways worm crosses over; the up-down worm goes under.","obs.wall":"Wall","obs.wall.t":"Solid — nothing gets through. Route around it.","obs.bush":"Thorn bush","obs.bush.t":"You can squeeze in but not turn — the worm must go straight through.","obs.gate":"One-way gate","obs.gate.t":"You may pass only in the arrow’s direction.","obs.mud":"Mud","obs.mud.t":"A step into mud costs 2 moves instead of 1.","obs.rock":"Rock","obs.rock.t":"Crawl into a rock to push it — but only onto open ground.","obs.ice":"Ice","obs.ice.t":"Step onto ice and you slide until you hit something — all in one move.","obs.weak":"Cracked tile","obs.weak.t":"Cross it once — the moment your body leaves, it caves into a pit.","obs.timer":"Timed post","obs.timer.t":"It rises and falls every move — slip past while it is down.","obs.magnet":"Magnet","obs.magnet.t":"After every move it pulls nearby rocks one cell closer.","ach.clear1":"First Crossing","ach.clear1.d":"Clear your first level","ach.clear10":"Getting Warm","ach.clear10.d":"Clear 10 levels","ach.clear40":"Trailblazer","ach.clear40.d":"Clear 40 levels","ach.clear90":"Deep in the Thicket","ach.clear90.d":"Clear 90 levels","ach.clear140":"Every Cocoon Home","ach.clear140.d":"Clear all 140 levels","ach.stars30":"Star Gazer","ach.stars30.d":"Collect 30 stars","ach.stars150":"Star Hoarder","ach.stars150.d":"Collect 150 stars","ach.stars300":"Constellation","ach.stars300.d":"Collect 300 stars","ach.stars420":"Nothing Left to Prove","ach.stars420.d":"Collect all 420 stars","ach.perfect10":"Neat Worker","ach.perfect10.d":"Finish 10 levels in the fewest moves","ach.perfect50":"No Wasted Moves","ach.perfect50.d":"Finish 50 levels in the fewest moves","ach.key1":"Keystone","ach.key1.d":"Clear a bridge-only level","ach.key12":"Bridge Builder","ach.key12.d":"Clear all 24 Keystone levels","ach.streak3":"Regular","ach.streak3.d":"3-day daily streak","ach.streak7":"Devoted","ach.streak7.d":"7-day daily streak","ach.skins3":"Dressed Up","ach.skins3.d":"Own 3 worm skins","skin.classic":"Classic","skin.classic.d":"The original glossy grub","skin.satin":"Satin","skin.satin.d":"Soft matte finish","skin.chrome":"Chrome","skin.chrome.d":"Polished metal shell","skin.glow":"Glowworm","skin.glow.d":"Lights up from within","skin.royal":"Royal Jelly","skin.royal.d":"Earned, not bought — clear every level","scene.garden":"Garden","scene.garden.d":"Fresh spring beds","scene.dusk":"Desert Dusk","scene.dusk.d":"Warm sand under a violet sky","scene.moonlit":"Moonlit","scene.moonlit.d":"Cool blue night, silver stone","scene.autumn":"Autumn Grove","scene.autumn.d":"Fallen leaves, low amber sun","scene.mist":"Morning Mist","scene.mist.d":"Pale haze, colour drained","scene.lavender":"Lavender Fields","scene.lavender.d":"Violet rows at golden hour","scene.jungle":"Deep Jungle","scene.jungle.d":"Humid emerald canopy","scene.ember":"Ember Moss","scene.ember.d":"Warm ash over old stone","scene.frost":"Frostfall","scene.frost.d":"Blue shadow on fresh snow","rar.0":"Common","rar.1":"Rare","rar.2":"Legendary","rar.notfound":"{name} — not found yet","bfly.0":"Meadow","bfly.1":"Amber","bfly.2":"Coral","bfly.3":"Sky","bfly.4":"Plum","bfly.5":"Mint","help.hint":"Hint","help.hint.d":"Show the best next move","help.undo":"Undo","help.undo.d":"Take back your last move — costs no moves","help.skip":"Skip","help.skip.d":"Clear this level and move on","lv.Tutorial":"Tutorial","lv.Crossing":"Crossing","lv.Meadow":"Meadow","lv.Sprout":"Sprout","lv.Grove":"Grove","lv.Garden":"Garden","lv.Thicket":"Thicket","lv.Tangle":"Tangle","lv.First Bridge":"First Bridge","lv.Keystone":"Keystone"},Yv={"hud.shop":"Магазин","hud.daily":"Ежедневная серия","hud.ach":"Достижения","hud.meadow":"Луг бабочек","hud.map":"Выбор уровня","hud.pause":"Пауза","hud.moves":"ходов","hud.best":"⭐ рекорд {n}","btn.gotit":"Понятно","btn.close":"Закрыть","btn.play":"Играть","btn.playArrow":"▶ Играть","btn.resume":"Продолжить","btn.claim":"Забрать","btn.on":"Вкл","btn.off":"Выкл",wormtip:"👆 Тяни за голову","ho.title":"Cocoon Crossing","ho.tab.basics":"Основы","ho.tab.obstacles":"Препятствия","ho.tab.modes":"Режимы","ho.b.drag":"Тяни за <b>голову</b> гусеницы — она ползёт по клеткам. Хвост тянется следом.","ho.b.home":"Приведи каждую гусеницу в кокон <b>своего цвета</b>.","ho.b.stars":"Меньше ходов — больше звёзд. Лимит ходов щедрый, но не бесконечный.","ho.b.help":"Застрял? Внизу есть <b>Подсказка</b>, <b>Отмена</b> и <b>Пропуск</b> — их дают за пройденные уровни.","ho.b.journey":"<b>Путешествие</b> — 140 уровней в 7 главах. Каждая глава открывает новый сад.","ho.b.zen":"<b>Дзен</b> — бесконечные поля, без звёзд и без потери прогресса. Пройдёшь одно — приплывёт следующее.","ho.b.daily":"<b>Ежедневный</b> — одна головоломка в день с бабочкой, которую можно поймать только сегодня.","ho.b.cocoon":"За пройденный уровень растёт <b>кокон</b>. Через пару часов он раскроется — собери 6 видов бабочек.","ho.b.flock":"Нажми на выращенную бабочку, чтобы выбрать, <b>какая стайка взлетит</b> при победе.","lose.moves":"Ходы закончились","lose.stuck":"Прохода нет","lose.undo":"↩️ Отменить ход","lose.undoN":"↩️ Отменить ход ({n})","lose.subStuck":"Нет хода, ведущего к кокону · использовано ходов: {n}","lose.subMoves":"Использовано ходов: {n} · лучший результат {par}","lose.retry":"↻ Заново","lose.map":"🗺 Карта уровней","ch.title":"Глава открыта","ch.titleN":"Глава {n} открыта","ch.use":"Применить сейчас","ch.later":"Позже","win.title":"Решено!","win.replay":"↻ Заново","win.next":"▶ Дальше","win.levels":"🗺 Уровни","win.meadow":"🦋 Луг","win.enter":"▶ Войти в «{name}»","win.movesPar":"{n} ходов · лучший результат {par}","win.movesOnly":"{n} ходов","win.chapterCleared":"🎉 Глава «<b>{name}</b>» пройдена!","win.nextUp":"Далее: <b>{name}</b>","win.nextUpObs":"Далее: <b>{name}</b> — новое: {emoji} {obs}","map.title":"Уровни","map.zenName":"Режим Дзен","map.zenDesc":"Бесконечный покой — без звёзд и таймера","map.sub":"{cleared} / {total} пройдено · ★ {stars}/{max}","map.playStar":"★ {n} · {name}","map.playStarNeed":"★ {n} · {name} — ≤{need}","map.replayName":"▶ Заново {n} · {name}","map.playName":"▶ Играть {n} · {name}","map.tabStart":"старт","pause.title":"Пауза","pause.howto":"Как играть","pause.daily":"📅 Ежедневная серия","pause.ach":"🏅 Достижения","pause.restart":"↻ Заново уровень","pause.next":"⇄ Следующий уровень","pause.sound":"🔊 Звук","pause.trackTip":"Сменить музыку","pause.musicNow":"Музыка: {name} — нажми, чтобы сменить","shop.title":"Магазин","shop.chapterReward":"Награда главы {n}","ach.title":"Достижения","ach.claimAll":"Забрать всё","ach.claimAllN":"Забрать всё ({n})","ach.ready":"Можно забрать","ach.progress":"В процессе","ach.unlocked":"Открыто","ach.subReady":"Готово к получению: {n} · открыто {got}/{total}","ach.subUnlocked":"Открыто {got}/{total}","ach.rwSkin":"скин {name}","ach.rwSkinUnlocked":"Скин {name} открыт","ach.then":"далее {list}","login.title":"Ежедневная серия","login.reward":"Ежедневная награда","login.comeDaily":"Заходи каждый день","login.comeTomorrow":"Возвращайся завтра","login.day7":"Заходи каждый день — день 7 самый большой.","login.doneToday":"На сегодня всё","login.dayN":"День {n}","login.streak":"Серия: {n} · следующая награда завтра.","meadow.title":"Луг бабочек","meadow.zenBtn":"🍃 Режим Дзен — бесконечно, без звёзд","meadow.sub":"{owned} / {total} видов · выращено {raised}","meadow.cocoonEmpty":"Пройди уровень, чтобы вырастить <b>кокон</b> — из него выйдет бабочка.","meadow.cocoonRipe":"Кокон созревает — раскроется через <b>{t}</b>. Загляни позже!","meadow.cocoonReady":"Кокон готов!","meadow.hatch":"✨ Раскрыть","meadow.hatched":"Бабочка <b>{name}</b>! <b>+{coins}</b> монет","meadow.hatchedSkin":"Бабочка <b>{name}</b>! <b>+{coins}</b> монет · новый скин!","msg.starBonus":"★ {at} звёзд — +{bonus} монет!","msg.coinsN":"+{n} монет","msg.raiseFirst":"Сначала вырасти бабочку {name}","msg.flockOff":"Стайка — по цветам гусениц","msg.flockOn":"Стайка {name} выбрана","msg.legendarySkin":"✨ Легендарно — открыт новый скин гусеницы!","msg.zenLoading":"Загрузка уровней Дзен…","msg.zenFail":"Не удалось загрузить Дзен — попробуй ещё раз","msg.zenStart":"🍃 Дзен — без звёзд и таймера. Просто играй.","msg.zenNew":"🍃 Новое поле","msg.outOf":"Закончилось: {name}","msg.stillSearching":"Всё ещё ищу — попробуй ещё раз","msg.nothingUndo":"Отменять пока нечего","msg.noSkipDaily":"В ежедневном нет пропуска — реши или выйди.","msg.noAd":"Реклама недоступна — попробуй позже","msg.starterEnjoy":"Стартовый набор — пользуйся!","msg.megaPack":"Мега-набор!","msg.plusItem":"+{n} {name}","msg.plusOne":"+1 {name}","msg.skinOn":"{name} — надет","msg.skinUnlocked":"{name} — открыт","msg.sceneOn":"{name} — включён","msg.sceneUnlocked":"{name} — открыт","msg.track":"🎵 {name}","msg.dailyEarned":"Ежедневная бабочка получена — {name} прилетела на луг! +{coins} монет","msg.dailyReplay":"Ежедневный уже решён сегодня — приятно переиграть!","deal.watchAd":"Смотреть рекламу","deal.watchLeft":"Короткая реклама · осталось сегодня: {n}","deal.freeCoins":"Бесплатные монеты","deal.refill":"Пополнить","deal.outRefill":"Закончилось: {name} — пополнить","deal.starter":"Стартовый набор","deal.starterDesc":"+{n} каждого помощника · один раз","deal.mega":"Мега-набор","deal.megaDesc":"+{n} всех {count} помощников","deal.megaBonus":"Мега-бонус!","deal.dealPlus":"+{n} {name}","hud.retry":"Заново","hud.retryTip":"Перезапустить уровень","tab.free":"Бесплатно","tab.helpers":"Помощники","tab.skins":"Скины","tab.scenes":"Сцены","btn.free":"БЕСПЛАТНО","btn.claimed":"Забрано","btn.worn":"Надет","btn.wear":"Надеть","btn.use":"Вкл","deal.todays":"Предложение дня","deal.todaysDesc":"{name} ×{q} · −40%","deal.freeItem":"Бесплатно {name} ×1","deal.itemNow":"{name} ×1 сейчас","deal.packRow":"{name} ×{q}","deal.packDesc":"{desc} · есть {n}","skin.wormSuffix":"{desc} · скин гусеницы","scene.themeSuffix":"{desc} · тема сцены","coins.plus":"+{n} монет","shop.allDone":"Здесь всё","shop.comeMore":"Загляни завтра за новым","shop.starNext":"★ {have}/{at} → +{coins} монет","shop.starAll":"★ {have} — все звёздные награды забраны","obs.crossing":"Перекрёсток","obs.crossing.t":"Горизонтальная гусеница проходит поверху, вертикальная — понизу.","obs.wall":"Стена","obs.wall.t":"Сплошная — не пройти. Обходи стороной.","obs.bush":"Колючий куст","obs.bush.t":"Пролезть можно, но не повернуть — гусеница идёт только напрямую.","obs.gate":"Односторонние ворота","obs.gate.t":"Пройти можно только по направлению стрелки.","obs.mud":"Грязь","obs.mud.t":"Шаг в грязь стоит 2 хода вместо 1.","obs.rock":"Камень","obs.rock.t":"Вползи в камень, чтобы толкнуть его — но только на свободную клетку.","obs.ice":"Лёд","obs.ice.t":"Ступив на лёд, скользишь до препятствия — всё за один ход.","obs.weak":"Треснувшая плита","obs.weak.t":"Пройди по ней раз — как только тело сойдёт, она обвалится в яму.","obs.timer":"Столб с таймером","obs.timer.t":"Поднимается и опускается каждый ход — проскочи, пока он опущен.","obs.magnet":"Магнит","obs.magnet.t":"После каждого хода притягивает ближние камни на клетку.","ach.clear1":"Первый перекрёсток","ach.clear1.d":"Пройди первый уровень","ach.clear10":"Разогрев","ach.clear10.d":"Пройди 10 уровней","ach.clear40":"Первопроходец","ach.clear40.d":"Пройди 40 уровней","ach.clear90":"В самой чаще","ach.clear90.d":"Пройди 90 уровней","ach.clear140":"Все коконы дома","ach.clear140.d":"Пройди все 140 уровней","ach.stars30":"Звездочёт","ach.stars30.d":"Собери 30 звёзд","ach.stars150":"Собиратель звёзд","ach.stars150.d":"Собери 150 звёзд","ach.stars300":"Созвездие","ach.stars300.d":"Собери 300 звёзд","ach.stars420":"Доказывать больше нечего","ach.stars420.d":"Собери все 420 звёзд","ach.perfect10":"Аккуратный","ach.perfect10.d":"Пройди 10 уровней за минимум ходов","ach.perfect50":"Ни одного лишнего хода","ach.perfect50.d":"Пройди 50 уровней за минимум ходов","ach.key1":"Ключевой камень","ach.key1.d":"Пройди уровень только через мост","ach.key12":"Мостостроитель","ach.key12.d":"Пройди все 24 уровня Keystone","ach.streak3":"Постоянный","ach.streak3.d":"Серия из 3 дней","ach.streak7":"Преданный","ach.streak7.d":"Серия из 7 дней","ach.skins3":"Принарядился","ach.skins3.d":"Имей 3 скина гусениц","skin.classic":"Классика","skin.classic.d":"Оригинальная глянцевая гусеница","skin.satin":"Сатин","skin.satin.d":"Мягкая матовая отделка","skin.chrome":"Хром","skin.chrome.d":"Полированный металлический панцирь","skin.glow":"Светлячок","skin.glow.d":"Светится изнутри","skin.royal":"Маточное молочко","skin.royal.d":"Заработан, не куплен — пройди все уровни","scene.garden":"Сад","scene.garden.d":"Свежие весенние грядки","scene.dusk":"Пустынные сумерки","scene.dusk.d":"Тёплый песок под фиолетовым небом","scene.moonlit":"Лунный свет","scene.moonlit.d":"Прохладная синяя ночь, серебристый камень","scene.autumn":"Осенняя роща","scene.autumn.d":"Опавшие листья, низкое янтарное солнце","scene.mist":"Утренний туман","scene.mist.d":"Бледная дымка, цвета поблёкли","scene.lavender":"Лавандовые поля","scene.lavender.d":"Фиолетовые ряды в золотой час","scene.jungle":"Глубокие джунгли","scene.jungle.d":"Влажный изумрудный полог","scene.ember":"Тлеющий мох","scene.ember.d":"Тёплый пепел на старом камне","scene.frost":"Снегопад","scene.frost.d":"Синяя тень на свежем снегу","rar.0":"Обычная","rar.1":"Редкая","rar.2":"Легендарная","rar.notfound":"{name} — ещё не найдена","bfly.0":"Луговая","bfly.1":"Янтарная","bfly.2":"Коралловая","bfly.3":"Небесная","bfly.4":"Сливовая","bfly.5":"Мятная","help.hint":"Подсказка","help.hint.d":"Показать лучший следующий ход","help.undo":"Отмена","help.undo.d":"Вернуть последний ход — ходы не тратятся","help.skip":"Пропуск","help.skip.d":"Пройти этот уровень и двигаться дальше","lv.Tutorial":"Обучение","lv.Crossing":"Перекрёсток","lv.Meadow":"Луг","lv.Sprout":"Росток","lv.Grove":"Роща","lv.Garden":"Сад","lv.Thicket":"Чаща","lv.Tangle":"Клубок","lv.First Bridge":"Первый мост","lv.Keystone":"Ключевой камень"},Xu=["en","ru"],Kv={en:Jc,ru:Yv};let mr="en";const Ea=()=>mr,Zv=i=>(mr=Xu.includes(i)?i:"en",mr);function Q(i,e){let t=Kv[mr][i]??Jc[i]??i;if(e)for(const n of Object.keys(e))t=t.split(`{${n}}`).join(String(e[n]));return t}function Os(i){const e=i.match(/^(.*?)(\s+\d+)?$/),t=(e?.[1]??i).trim(),n=e?.[2]??"",s=`lv.${t}`;return(s in Jc?Q(s):t)+n}function jv(i=document){for(const e of i.querySelectorAll("[data-i18n]")){const t=e.dataset.i18n;t&&(e.innerHTML=Q(t))}for(const e of i.querySelectorAll("[data-i18n-title]")){const t=e.getAttribute("data-i18n-title");if(t){const n=Q(t);e.title=n,e.hasAttribute("aria-label")&&e.setAttribute("aria-label",n)}}}const Jv=[{name:"Dewdrop",bpm:68,wave:"sine",gain:.085,scale:[0,2,4,7,9],prog:[0,5,2,7],hat:!1,swing:.1,pad:[0,4,7],lift:24,lead:"x...x..x..x.x...",bass:"x.......x......."},{name:"Trellis",bpm:84,wave:"triangle",gain:.08,scale:[0,2,4,7,9],prog:[0,7,5,7],hat:!1,swing:.16,pad:[0,4,7],lead:"x..x.x....x.x..x",bass:"x..x....x..x...."},{name:"Clover",bpm:100,wave:"triangle",gain:.075,scale:[0,2,4,7,9],prog:[0,5,10,7],hat:!1,swing:.2,pad:[0,4,7],lead:"x.xx..x.x.xx..x.",bass:"x..x..x.x..x..x."},{name:"Lanternfly",bpm:62,wave:"sine",gain:.09,scale:[0,2,4,7,9],prog:[0,2,5,7],hat:!1,swing:.14,pad:[0,4,7],lift:24,lead:"x.....x....x....",bass:"x.......x......."},{name:"Pollen",bpm:92,wave:"triangle",gain:.075,scale:[0,2,4,7,9],prog:[0,10,5,7],hat:!1,swing:.18,pad:[0,4,7],lift:24,lead:"x.x..xx.x.x..x..",bass:"x...x...x...x..."}];var lt=(i=>(i[i.Ground=0]="Ground",i[i.Wall=1]="Wall",i[i.Cross=2]="Cross",i[i.Bush=3]="Bush",i[i.GateE=4]="GateE",i[i.GateW=5]="GateW",i[i.GateS=6]="GateS",i[i.GateN=7]="GateN",i[i.Mud=8]="Mud",i[i.Ice=9]="Ice",i[i.Weak=10]="Weak",i[i.TimerA=11]="TimerA",i[i.TimerB=12]="TimerB",i[i.Magnet=13]="Magnet",i))(lt||{});const io=i=>i===11||i===12,qu=(i,e)=>i===11?e%2===0:e%2===1,Qc=i=>i>=4&&i<=7,$u=i=>i-4,Qv=[1,-1,0,0],e_=[0,0,1,-1],t_=[1,0,3,2];function n_(i){return i<2?0:1}function i_(i){return i<2?1:2}const gr=(i,e)=>e%i.W,vr=(i,e)=>(e-e%i.W)/i.W;function ui(i,e,t){const n=gr(i,e)+Qv[t],s=vr(i,e)+e_[t];return n<0||s<0||n>=i.W||s>=i.H?-1:s*i.W+n}function s_(i,e,t){const n=gr(i,e),s=vr(i,e),o=gr(i,t),r=vr(i,t);return o===n+1&&r===s?0:o===n-1&&r===s?1:r===s+1&&o===n?2:r===s-1&&o===n?3:-1}const qn=(i,e)=>i*3+e,gs=i=>i.worms.every(e=>e.home);function o_(i){return{color:i.color,cells:i.cells.slice(),tracks:i.tracks.slice(),cocoon:i.cocoon,home:i.home}}function as(i){return{grid:i.grid,worms:i.worms.map(o_),moveBudget:i.moveBudget,minMoves:i.minMoves,rocks:i.rocks?i.rocks.slice():[],gone:i.gone?i.gone.slice():void 0,steps:i.steps}}const Fh=new WeakMap,r_=i=>{let e=Fh.get(i.terrain);return e===void 0&&(e=i.terrain.some(io),Fh.set(i.terrain,e)),e};function Oh(i){let e=i.worms.map(t=>t.home?"H":t.cells.join(".")).join("|");return i.rocks&&i.rocks.length&&(e+=`#${i.rocks.join(".")}`),i.gone&&i.gone.length&&(e+=`~${i.gone.slice().sort((t,n)=>t-n).join(".")}`),r_(i.grid)&&(e+=(i.steps??0)%2===0?"!0":"!1"),e}function yc(i){const e=new Set;for(const t of i.worms)if(!t.home)for(let n=0;n<t.cells.length;n++)e.add(qn(t.cells[n],t.tracks[n]));return e}function Bh(i,e){const t=i.worms[e.worm];if(t.home||e.end===1)return null;const n=i.grid,s=e.end===1,o=s?t.cells.slice().reverse():t.cells.slice(),r=s?t.tracks.slice().reverse():t.tracks.slice(),a=o.length,c=o[0],l=o[1];if(n.terrain[c]===lt.Cross||n.terrain[c]===lt.Bush){const k=s_(n,c,l);if(k===-1||e.dir!==t_[k])return null}const h=ui(n,c,e.dir);if(h<0||n.terrain[h]===lt.Wall||Qc(n.terrain[h])&&e.dir!==$u(n.terrain[h])||i.gone&&i.gone.includes(h)||io(n.terrain[h])&&!qu(n.terrain[h],i.steps??0))return null;for(let k=0;k<i.worms.length;k++)if(k!==e.worm&&i.worms[k].cocoon===h)return null;const p=n.terrain[h]===lt.Cross?i_(e.dir):0,f=qn(h,p),u=qn(o[a-1],r[a-1]),g=yc(i);if(g.delete(u),f!==u&&g.has(f))return null;const _=i.rocks??[],d=_.indexOf(h);let m=_;if(d>=0){const k=ui(n,h,e.dir);if(k<0||!Ku(n,k)||_.includes(k))return null;for(const y of i.worms)if(y.cocoon===k)return null;if(yc(i).has(qn(k,0)))return null;m=_.slice(),m[d]=k}const v=[h,...o.slice(0,a-1)],x=[p,...r.slice(0,a-1)],M=as(i);M.rocks=m===_?M.rocks:m;const P=s?v.slice().reverse():v,T=s?x.slice().reverse():x,R=M.worms[e.worm];return R.cells=P,R.tracks=T,h===R.cocoon&&(R.home=!0,R.cells=[],R.tracks=[]),M}const zh=(i,e,t)=>{const n=new Set(i.worms[t].cells);for(const s of e.worms[t].cells)n.delete(s);return[...n]},a_=i=>{const e=i.grid,t=e.W,n=[];for(let c=0;c<e.terrain.length;c++)e.terrain[c]===lt.Magnet&&n.push(c);if(!n.length||!i.rocks.length)return i.rocks;const s=yc(i),o=new Set(i.worms.filter(c=>!c.home).map(c=>c.cocoon)),r=new Set(i.rocks),a=i.rocks.slice();for(let c=0;c<a.length;c++){const l=a[c],h=l%t,p=(l-h)/t;for(const f of n){const u=f%t,g=(f-u)/t;if(h!==u&&p!==g)continue;const _=h===u?g>p?2:3:u>h?0:1;let d=!0;for(let v=ui(e,l,_);v!==f&&d;v=ui(e,v,_)){if(v<0){d=!1;break}(e.terrain[v]===lt.Wall||r.has(v)||s.has(qn(v,0))||o.has(v))&&(d=!1)}if(!d)continue;const m=ui(e,l,_);if(!(m===f||m<0)&&!(!Ku(e,m)||r.has(m)||s.has(qn(m,0))||o.has(m))){r.delete(l),r.add(m),a[c]=m;break}}}return a};function Yu(i,e){let t=Bh(i,e);if(!t)return null;const n=i.grid,s=zh(i,t,e.worm);let o=t.worms[e.worm];for(let c=0;c<40&&!o.home&&n.terrain[o.cells[0]]===lt.Ice;c++){const l=Bh(t,{worm:e.worm,end:0,dir:e.dir});if(!l)break;s.push(...zh(t,l,e.worm)),t=l,o=t.worms[e.worm]}const r=new Set(t.worms.flatMap(c=>c.home?[]:c.cells)),a=s.filter(c=>n.terrain[c]===lt.Weak&&!r.has(c));return a.length&&(t.gone=[...t.gone??[],...a.filter(c=>!(t.gone??[]).includes(c))]),t.rocks=a_(t),t.steps=(i.steps??0)+1,t}const Ku=(i,e)=>{if(e<0)return!1;const t=i.terrain[e];return t===lt.Ground||t===lt.Mud||t===lt.Bush},Zu=2;function ju(i,e){const t=i.worms[e.worm];if(!t||t.cells.length===0)return 1;const n=e.end===0?t.cells[0]:t.cells[t.cells.length-1],s=ui(i.grid,n,e.dir);return s>=0&&i.grid.terrain[s]===lt.Mud?Zu:1}function c_(i){const e=[];for(let t=0;t<i.worms.length;t++)if(!i.worms[t].home)for(const n of[0])for(let s=0;s<4;s=s+1){const o={worm:t,end:n,dir:s},r=Yu(i,o);r&&e.push({move:o,next:r,cost:ju(i,o)})}return e}function Hh(i,e){const t=i.grid;let n=0;for(let s=0;s<i.worms.length;s++){const o=i.worms[s];if(o.home||!o.cells.length)continue;if(e){const l=e[s],h=Math.min(l[o.cells[0]],l[o.cells[o.cells.length-1]]);n+=Number.isFinite(h)?h:0;continue}const r=o.cocoon%t.W,a=(o.cocoon-r)/t.W;let c=1/0;for(const l of[o.cells[0],o.cells[o.cells.length-1]]){const h=l%t.W,p=(l-h)/t.W,f=Math.abs(h-r)+Math.abs(p-a);f<c&&(c=f)}n+=c}return n}function l_(i){const e=new Set;for(const t of i.worms)if(!t.home)for(let n=0;n<t.cells.length;n++){if(i.grid.terrain[t.cells[n]]!==lt.Cross)continue;const s=t.cells[n];if(t.tracks[n]===1&&e.has(qn(s,2))||t.tracks[n]===2&&e.has(qn(s,1)))return!0;e.add(qn(s,t.tracks[n]))}return!1}class Ju{constructor(){this.a=[]}get size(){return this.a.length}push(e,t){this.a.push({cost:e,idx:t});let n=this.a.length-1;for(;n>0;){const s=n-1>>1;if(this.a[s].cost<=this.a[n].cost)break;[this.a[s],this.a[n]]=[this.a[n],this.a[s]],n=s}}pop(){const e=this.a[0],t=this.a.pop();if(this.a.length){this.a[0]=t;let n=0;for(;;){const s=n*2+1,o=s+1;let r=n;if(s<this.a.length&&this.a[s].cost<this.a[r].cost&&(r=s),o<this.a.length&&this.a[o].cost<this.a[r].cost&&(r=o),r===n)break;[this.a[r],this.a[n]]=[this.a[n],this.a[r]],n=r}}return e}}function h_(i){const e=i.grid,t=e.W*e.H,n=o=>e.terrain[o]===lt.Ice?0:e.terrain[o]===lt.Mud?Zu:1,s=[];for(const o of i.worms){const r=new Array(t).fill(1/0);if(!o.home){r[o.cocoon]=0;const a=new Uint8Array(t),c=new Ju;for(c.push(0,o.cocoon);c.size;){const{idx:l}=c.pop();if(!a[l]){a[l]=1;for(let h=0;h<4;h=h+1){const p=ui(e,l,h);if(p<0||e.terrain[p]===lt.Wall)continue;const f=r[l]+n(l);f<r[p]&&(r[p]=f,c.push(f,p))}}}}s.push(r)}return s}function u_(i,e=2e5,t=60){if(gs(i))return{solved:!0,minMoves:0,path:[],usesCrossing:!1,nodes:0};const n=Oh(i),s=h_(i),o=[{lv:i,prev:-1,move:null,cost:0,cross:!1,key:n}],r=new Map([[n,0]]),a=new Set,c=new Ju;c.push(Hh(i,s),0);let l=0,h=1/0;for(;c.size;){const{idx:p}=c.pop(),f=o[p];if(!a.has(f.key)&&(a.add(f.key),!(f.cost>t))){if(gs(f.lv)){const u=[];for(let _=p;_>=0;_=o[_].prev)u.push(o[_]);u.reverse();const g=[];for(const _ of u)_.move&&g.push(_.move);return{solved:!0,minMoves:f.cost,path:g,usesCrossing:f.cross,nodes:l}}for(const{move:u,next:g,cost:_}of c_(f.lv)){if(l++,l>e)return{solved:!1,minMoves:-1,path:[],usesCrossing:!1,nodes:l};const d=Oh(g);if(a.has(d))continue;const m=f.cost+_;if(m>t||m>=h)continue;const v=r.get(d);if(v!==void 0&&v<=m)continue;const x=Hh(g,s);m+x>=h||(r.set(d,m),gs(g)&&(h=m),o.push({lv:g,prev:p,move:u,cost:m,cross:f.cross||l_(g),key:d}),c.push(m+x,o.length-1))}}}return{solved:!1,minMoves:-1,path:[],usesCrossing:!1,nodes:l}}const Sc=6e5;function d_(i,e,t=Sc){if(gs(i))return{move:null,beTac:!1,thangDuoc:!0};if(e<=0)return{move:null,beTac:!0,thangDuoc:!1};const n=u_(i,t,e);return n.solved&&n.path.length?{move:n.path[0],beTac:!1,thangDuoc:!0}:{move:null,beTac:n.nodes<=t,thangDuoc:!1}}const Ta=[{id:"crossing",emoji:"🌉",name:"Crossing",tip:"The sideways worm crosses over; the up-down worm goes under.",has:i=>i.grid.terrain.includes(lt.Cross)},{id:"wall",emoji:"🧱",name:"Wall",tip:"Solid — nothing gets through. Route around it.",has:i=>i.grid.terrain.includes(lt.Wall)},{id:"bush",emoji:"🌵",name:"Thorn bush",tip:"You can squeeze in but not turn — the worm must go straight through.",has:i=>i.grid.terrain.includes(lt.Bush)},{id:"gate",emoji:"➡️",name:"One-way gate",tip:"You may pass only in the arrow’s direction.",has:i=>i.grid.terrain.some(Qc)},{id:"mud",emoji:"🟫",name:"Mud",tip:"A step into mud costs 2 moves instead of 1.",has:i=>i.grid.terrain.includes(lt.Mud)},{id:"rock",emoji:"🪨",name:"Rock",tip:"Crawl into a rock to push it — but only onto open ground.",has:i=>i.rocks.length>0},{id:"ice",emoji:"🧊",name:"Ice",tip:"Step onto ice and you slide until you hit something — all in one move.",has:i=>i.grid.terrain.includes(lt.Ice)},{id:"weak",emoji:"🕳️",name:"Cracked tile",tip:"Cross it once — the moment your body leaves, it caves into a pit.",has:i=>i.grid.terrain.includes(lt.Weak)},{id:"timer",emoji:"⏱️",name:"Timed post",tip:"It rises and falls every move — slip past while it is down.",has:i=>i.grid.terrain.some(io)},{id:"magnet",emoji:"🧲",name:"Magnet",tip:"After every move it pulls nearby rocks one cell closer.",has:i=>i.grid.terrain.includes(lt.Magnet)}],_r=[{id:"classic",name:"Classic",desc:"The original glossy grub",icon:"🐛",price:0,roughness:.34,metalness:.02,emissiveIntensity:.05,beadScale:1},{id:"satin",name:"Satin",desc:"Soft matte finish",icon:"🧶",price:220,roughness:.82,metalness:0,emissiveIntensity:.03,beadScale:1.04},{id:"chrome",name:"Chrome",desc:"Polished metal shell",icon:"🔩",price:380,roughness:.12,metalness:.88,emissiveIntensity:.02,beadScale:.97},{id:"glow",name:"Glowworm",desc:"Lights up from within",icon:"✨",price:420,roughness:.44,metalness:0,emissiveIntensity:.55,beadScale:1.02},{id:"royal",name:"Royal Jelly",desc:"Earned, not bought — clear every level",icon:"👑",price:-1,roughness:.18,metalness:.45,emissiveIntensity:.3,beadScale:1.08}],Ks=_r[0].id,Xn=i=>_r.find(e=>e.id===i)??_r[0],Qu=()=>_r.filter(i=>i.price>0),el={id:"garden",name:"Garden",desc:"Fresh spring beds",icon:"🌿",price:0,chuong:1,vuon:{dat:3822387,datDa:4866100,la:4877127,la2:6062164,la3:6984800,hoa:13070296,nam:14715558,namCuong:15260870,namDom:16181714,rao:5981746,coKhe:6261820},den:{troi:15135487,datPhanXa:5797423,hemi:1,key:16774109,keyI:1.85,bu:12375807,buI:.32}},f_={id:"dusk",name:"Desert Dusk",desc:"Warm sand under a violet sky",icon:"🏜️",price:260,vuon:{dat:6313535,datDa:4537134,la:7891792,la2:9339232,la3:10720880,hoa:14709322,nam:13208163,namCuong:15128765,namDom:15918799,rao:7033144,coKhe:8227410},canh:{lop:{phuNenGan:.62,phuNenXa:.8,phuNenRatXa:1.4,laBauNam:.25,laNhonDay:.45,laNhonPhu:.35,buiDung:.9,coLaKim:.8},dang:{buiDung:"co"},prop:{hoa:.4,cuc:.2,nam:0,da:3,soi:2,canhKho:.8},kin:.08,rao:{thanh:1,thua:.26,buoc:1.35,cao:.85}},den:{troi:14272238,datPhanXa:9073232,hemi:1.14,key:16772827,keyI:1.95,bu:13215999,buI:.32}},p_={id:"moonlit",name:"Moonlit",desc:"Cool blue night, silver stone",icon:"🌙",price:380,vuon:{dat:3886168,datDa:3881524,la:5007992,la2:6260112,la3:7775144,hoa:10324960,nam:11577046,namCuong:14080488,namDom:15264757,rao:4143684,coKhe:5077618},canh:{lop:{buiDung:.8,laNhonPhu:.8},prop:{hoa:.6,cuc:.8,nam:2.2,soi:1.2},rao:{thua:.05}},den:{troi:14083835,datPhanXa:4481146,hemi:1.12,key:14478335,keyI:1.88,bu:10470378,buI:.4}},m_={id:"autumn",name:"Autumn Grove",desc:"Fallen leaves, low amber sun",icon:"🍂",price:0,chuong:2,vuon:{dat:4209720,datDa:5000268,la:7167020,la2:8878660,la3:10391897,hoa:13611139,nam:11899001,namCuong:15325371,namDom:16050645,rao:5521450,coKhe:8286297},canh:{lop:{phuNenGan:1.5,phuNenXa:1.4,phuNenRatXa:1.2,laBauNam:1.2,buiDung:.45,coLaKim:.45},prop:{hoa:.25,cuc:.4,nam:1.8,da:1.2,canhKho:1},rao:{thua:.1}},den:{troi:16773602,datPhanXa:7232068,hemi:1.08,key:16772826,keyI:1.88,bu:14207152,buI:.32}},g_={id:"mist",name:"Morning Mist",desc:"Pale haze, colour drained",icon:"🌫️",price:0,chuong:3,vuon:{dat:5656646,datDa:4475996,la:9208944,la2:10919302,la3:12564126,hoa:15260088,nam:13219738,namCuong:15524559,namDom:16183522,rao:5721150,coKhe:9079408},canh:{lop:{phuNenGan:1.6,phuNenXa:2.05,phuNenRatXa:1.45,laNhonDay:.75,laNhonPhu:.65,buiDung:.4,coLaKim:1.15},dang:{laBauNam:"co"},prop:{hoa:.4,cuc:1.4,nam:.5,soi:1.2},rao:{cao:.82,thanh:1,day:.85,thua:.08}},den:{troi:16773853,datPhanXa:8024156,hemi:1.16,key:16774886,keyI:1.72,bu:14471352,buI:.36}},v_={id:"lavender",name:"Lavender Fields",desc:"Violet rows at golden hour",icon:"💜",price:0,chuong:4,vuon:{dat:4536914,datDa:4998192,la:6116728,la2:7826836,la3:9537453,hoa:14129874,nam:12626127,namCuong:14933230,namDom:15854839,rao:4865606,coKhe:7302028},canh:{lop:{coLaKim:1.2,buiDung:1.1,laBauNam:.5,laNhonPhu:.7,phuNenGan:1.5},prop:{hoa:2.2,cuc:.6,nam:.4},rao:{cao:.78,buoc:.85}},den:{troi:14998779,datPhanXa:6049648,hemi:1.05,key:16510719,keyI:1.82,bu:12166888,buI:.34}},__={id:"jungle",name:"Deep Jungle",desc:"Humid emerald canopy",icon:"🌴",price:0,chuong:5,vuon:{dat:2373678,datDa:4469796,la:2777426,la2:3833961,la3:4890245,hoa:14512032,nam:13666906,namCuong:14673608,namDom:15725533,rao:4207914,coKhe:4164190},canh:{lop:{laBauNam:1.5,laNhonDay:1.2,buiDung:1.4,phuNenGan:1.3,coLaKim:1.2},dang:{laNhonDay:"bau",phuNenXa:"bau"},prop:{hoa:1,cuc:.5,nam:2,da:.3,soi:.5},rao:{thanh:0,thua:.22,buoc:1.25,cao:1.15}},den:{troi:14217442,datPhanXa:3103300,hemi:.98,key:15400946,keyI:1.8,bu:10475709,buI:.32}},x_={id:"ember",name:"Ember Moss",desc:"Warm ash over old stone",icon:"🔥",price:0,chuong:6,vuon:{dat:5916224,datDa:4610142,la:9584956,la2:11097164,la3:12610142,hoa:14213352,nam:11567216,namCuong:14734540,namDom:15722464,rao:3813163,coKhe:9067076},canh:{lop:{phuNenGan:.72,phuNenXa:.95,phuNenRatXa:1.3,laBauNam:.3,laNhonDay:.5,laNhonPhu:.4,buiDung:.35,coLaKim:.6},prop:{hoa:0,cuc:.2,nam:.3,da:3.5,soi:2.2,canhKho:1.6},kin:.09,rao:{thanh:0,cao:.55,thua:.3,day:1.2}},den:{troi:16767428,datPhanXa:9067080,hemi:1.3,key:16766126,keyI:1.9,bu:14721164,buI:.36}},M_={id:"frost",name:"Frostfall",desc:"Blue shadow on fresh snow",icon:"❄️",price:0,chuong:7,vuon:{dat:5333099,datDa:4867648,la:6127506,la2:7707050,la3:9614274,hoa:14674677,nam:12766678,namCuong:15331574,namDom:16186109,rao:4868688,coKhe:8230044},canh:{lop:{phuNenGan:.78,phuNenXa:.85,laBauNam:.35,laNhonPhu:.5,buiDung:.5,coLaKim:1.1},dang:{laBauNam:"nhon"},prop:{hoa:0,cuc:.3,nam:.2,uTuyet:1.6,da:1.4,soi:1.2},kin:.1,rao:{cao:.9,thanh:1,day:1.25,buoc:.9}},den:{troi:15398143,datPhanXa:6189696,hemi:1.15,key:15792383,keyI:1.78,bu:12111842,buI:.4}},tl=[el,m_,g_,v_,__,x_,M_,f_,p_],Gh=20,Aa=el.id,nr=i=>tl.find(e=>e.id===i)??el,y_=()=>tl.filter(i=>i.price>0),Vh=()=>tl.filter(i=>i.chuong!==void 0).sort((i,e)=>i.chuong-e.chuong),Zt=[{id:"hint",icon:"💡",name:"Hint",desc:"Show the best next move"},{id:"undo",icon:"↩️",name:"Undo",desc:"Take back your last move — costs no moves"},{id:"skip",icon:"⏭️",name:"Skip",desc:"Clear this level and move on"}],xr=3,Mr=90,wc=2,bc=200,ed=3,Ec=110,yr=5,S_=.4,Wh=100,Ca=75,Tc=40,w_=10,Ra=[{at:15,coins:80},{at:45,coins:150},{at:90,coins:260},{at:160,coins:420},{at:250,coins:600},{at:350,coins:900},{at:420,coins:1200}],b_=2,Gs=[{kind:"coins",amount:60},{kind:"helper",helper:"hint",qty:2},{kind:"coins",amount:110},{kind:"helper",helper:"undo",qty:2},{kind:"coins",amount:160},{kind:"helper",helper:"skip",qty:1},{kind:"mega"}],E_=6*36e5,T_=12*36e5,us=["Meadow","Amber","Coral","Sky","Plum","Mint"],Xh=["#8ede3a","#fbbf24","#ff6b6b","#22d3ee","#b794ff","#6ee7b7"],A_=[60,130,240],qh=100,Kt=(i=new Date)=>`${i.getFullYear()}-${String(i.getMonth()+1).padStart(2,"0")}-${String(i.getDate()).padStart(2,"0")}`,Ac=i=>{let e=2166136261;for(let t=0;t<i.length;t++)e^=i.charCodeAt(t),e=Math.imul(e,16777619);return e>>>0};class C_{constructor(e){this.save=e,this.reload()}reload(){const e=this.save.get("econ",null);this.coins=e?.coins??0;const t={hint:this.save.get("h.hint",3),undo:this.save.get("h.undo",3),skip:this.save.get("h.skip",1)};this.helpers={...t,...e?.helpers??{}},this.paid=new Map(Object.entries(e?.paid??{}).map(([o,r])=>[+o,r])),this.claimedStars=new Set(e?.starClaimed??[]),this.lastDaily=e?.lastDaily??"",this.starter=e?.starter??!1,this.lastDeal=e?.lastDeal??"",this.loginCount=e?.loginCount??0,this.lastLogin=e?.lastLogin??"",this.ownedChuDe=new Set([Aa,...e?.chuDe??[]]);const n=e?.chuDeBat??Aa;this.chuDe=this.ownedChuDe.has(n)&&nr(n).id===n?n:Aa,this.ownedSkins=new Set([Ks,...e?.skins??[]]);const s=e?.skin??Ks;this.skin=this.ownedSkins.has(s)&&Xn(s).id===s?s:Ks,this.claimedAch=new Set(e?.achClaimed??[]),this.bfChon=e?.bfChon??-1,this.cocoonAt=e?.cocoonAt??0,this.cocoonN=e?.cocoonN??0,this.meadow=e?.meadow??[],this.dailyLog=e?.dailyLog??[]}persist(){const e={coins:this.coins,helpers:this.helpers,paid:Object.fromEntries([...this.paid].map(([t,n])=>[String(t),n])),starClaimed:[...this.claimedStars],lastDaily:this.lastDaily,starter:this.starter,lastDeal:this.lastDeal,loginCount:this.loginCount,lastLogin:this.lastLogin,skins:[...this.ownedSkins],skin:this.skin,chuDe:[...this.ownedChuDe],chuDeBat:this.chuDe,achClaimed:[...this.claimedAch],bfChon:this.bfChon,cocoonAt:this.cocoonAt,cocoonN:this.cocoonN,meadow:this.meadow,dailyLog:this.dailyLog};this.save.set("econ",e)}ownsSkin(e){return this.ownedSkins.has(e)}ownedSkinCount(){return this.ownedSkins.size}equippedSkin(){return this.skin}buySkin(e){const t=Xn(e);return t.id!==e||t.price<=0||this.ownedSkins.has(e)||!this.spend(t.price)?!1:(this.ownedSkins.add(e),this.skin=e,this.persist(),!0)}grantSkin(e){return Xn(e).id!==e||this.ownedSkins.has(e)?!1:(this.ownedSkins.add(e),this.persist(),!0)}equipSkin(e){return this.ownedSkins.has(e)?(this.skin=e,this.persist(),!0):!1}moHetDeTest(){}ownsChuDe(e){return this.ownedChuDe.has(e)}equippedChuDe(){return this.chuDe}buyChuDe(e){const t=nr(e);return t.id!==e||t.price<=0||this.ownedChuDe.has(e)||!this.spend(t.price)?!1:(this.ownedChuDe.add(e),this.chuDe=e,this.persist(),!0)}grantChuDe(e){return nr(e).id!==e||this.ownedChuDe.has(e)?!1:(this.ownedChuDe.add(e),this.persist(),!0)}equipChuDe(e){return this.ownedChuDe.has(e)?(this.chuDe=e,this.persist(),!0):!1}isAchClaimed(e){return this.claimedAch.has(e)}achClaimedSet(){return this.claimedAch}markAchClaimed(e){this.claimedAch.add(e),this.persist()}earn(e){this.coins=Math.max(0,this.coins+e),this.persist()}spend(e){return e<0||this.coins<e?!1:(this.coins-=e,this.persist(),!0)}add(e,t){this.helpers[e]+=t,this.persist()}use(e){return this.helpers[e]<=0?!1:(this.helpers[e]--,this.persist(),!0)}buyRefill(e){return this.spend(Tc)?(this.helpers[e]++,this.persist(),!0):!1}payLevel(e,t){const n=this.paid.get(e)??0;if(t<=n)return 0;const s=(t-n)*w_;return this.paid.set(e,t),this.coins+=s,this.persist(),s}pendingStarMilestones(e){return Ra.filter(t=>e>=t.at&&!this.claimedStars.has(t.at))}claimStarMilestone(e,t){const n=Ra.find(s=>s.at===e);return!n||t<e||this.claimedStars.has(e)?0:(this.claimedStars.add(e),this.earn(n.coins),n.coins)}nextStarMilestone(e){return Ra.find(t=>e<t.at)??null}dailyReady(){return this.lastDaily!==Kt()}claimDaily(){return this.dailyReady()?(this.lastDaily=Kt(),this.earn(Wh),Wh):0}loginReady(){return this.lastLogin!==Kt()}loginClaimIndex(){const e=new Date;return e.setDate(e.getDate()-1),this.lastLogin===Kt(e)?this.loginCount%Gs.length:0}loginClaimedCount(){if(this.loginReady())return this.loginClaimIndex();const e=Gs.length;return((this.loginCount-1)%e+e)%e+1}claimLogin(){if(!this.loginReady())return null;const e=new Date;e.setDate(e.getDate()-1);const t=this.lastLogin===Kt(e),n=t?this.loginCount%Gs.length:0,s=Gs[n];if(s.kind==="coins")this.coins+=s.amount;else if(s.kind==="helper")this.helpers[s.helper]+=s.qty;else for(const o of Zt)this.helpers[o.id]+=b_;return this.loginCount=t?this.loginCount+1:1,this.lastLogin=Kt(),this.persist(),s}buyPack(e){return this.spend(Mr)?(this.helpers[e]+=xr,this.persist(),!0):!1}buyMega(){if(!this.spend(bc))return!1;for(const e of Zt)this.helpers[e.id]+=wc;return this.persist(),!0}starterAvailable(){return!this.starter}buyStarter(){if(this.starter||!this.spend(Ec))return!1;for(const e of Zt)this.helpers[e.id]+=ed;return this.starter=!0,this.persist(),!0}dealHelper(){return Zt[Ac(Kt())%Zt.length].id}dealPrice(){const e=Mr/xr;return Math.round(e*yr*(1-S_)/10)*10}dealReady(){return this.lastDeal!==Kt()}buyDeal(){return!this.dealReady()||!this.spend(this.dealPrice())?!1:(this.helpers[this.dealHelper()]+=yr,this.lastDeal=Kt(),this.persist(),!0)}hasCocoon(){return this.cocoonAt>0}hatchDurMs(){return this.cocoonN===0?E_:T_}placeCocoon(e=Date.now()){return this.cocoonAt>0?!1:(this.cocoonAt=e,this.persist(),!0)}cocoonMsLeft(){return this.cocoonAt>0?this.cocoonAt+this.hatchDurMs()-Date.now():-1}cocoonReady(){return this.cocoonAt>0&&this.cocoonMsLeft()<=0}hatchCocoon(){if(!this.cocoonReady())return null;const e=Math.random(),t=e<.06?2:e<.3?1:0,n=Math.floor(Math.random()*us.length);this.meadow.push({sp:n,r:t,day:Kt()}),this.cocoonAt=0,this.cocoonN++;const s=A_[t];this.coins+=s;let o;if(t===2){const r=Qu().find(a=>!this.ownedSkins.has(a.id));r&&(this.ownedSkins.add(r.id),o=r.id)}return this.persist(),{sp:n,r:t,coins:s,skinId:o}}chonBuom(e){return e>=0&&!this.meadow.some(t=>t.sp===e)?!1:(this.bfChon=e,this.persist(),!0)}buomDaChon(){return this.bfChon}meadowList(){return this.meadow}meadowCount(){return this.meadow.length}dailyDone(){return this.dailyLog.includes(Kt())}markDailyDone(){const e=Kt();if(this.dailyLog.includes(e))return{sp:-1,coins:0,already:!0};this.dailyLog.push(e);const t=Ac(e)%us.length;return this.meadow.push({sp:t,r:1,day:e,daily:!0}),this.coins+=qh,this.persist(),{sp:t,coins:qh,already:!1}}dailyCalendar(e=7){const t=Kt(),n=[];for(let s=e-1;s>=0;s--){const o=new Date;o.setDate(o.getDate()-s);const r=Kt(o);n.push({day:r,done:this.dailyLog.includes(r),today:r===t})}return n}dailyStreak(){let e=0;const t=new Date;for(this.dailyLog.includes(Kt(t))||t.setDate(t.getDate()-1);this.dailyLog.includes(Kt(t));)e++,t.setDate(t.getDate()-1);return e}}const Pn=[{id:"clear1",name:"First Crossing",desc:"Clear your first level",icon:"🎯",metric:"cleared",need:1,reward:{kind:"coins",amount:40}},{id:"clear10",name:"Getting Warm",desc:"Clear 10 levels",icon:"🧭",metric:"cleared",need:10,reward:{kind:"helper",helper:"undo",qty:3}},{id:"clear40",name:"Trailblazer",desc:"Clear 40 levels",icon:"🗺️",metric:"cleared",need:40,reward:{kind:"coins",amount:150}},{id:"clear90",name:"Deep in the Thicket",desc:"Clear 90 levels",icon:"⛰️",metric:"cleared",need:90,reward:{kind:"helper",helper:"hint",qty:4}},{id:"clear140",name:"Every Cocoon Home",desc:"Clear all 140 levels",icon:"👑",metric:"cleared",need:140,reward:{kind:"skin",skin:"royal"}},{id:"stars30",name:"Star Gazer",desc:"Collect 30 stars",icon:"⭐",metric:"stars",need:30,reward:{kind:"coins",amount:70}},{id:"stars150",name:"Star Hoarder",desc:"Collect 150 stars",icon:"🌟",metric:"stars",need:150,reward:{kind:"helper",helper:"skip",qty:2}},{id:"stars300",name:"Constellation",desc:"Collect 300 stars",icon:"✨",metric:"stars",need:300,reward:{kind:"coins",amount:260}},{id:"stars420",name:"Nothing Left to Prove",desc:"Collect all 420 stars",icon:"💎",metric:"stars",need:420,reward:{kind:"mega"}},{id:"perfect10",name:"Neat Worker",desc:"Finish 10 levels in the fewest moves",icon:"📐",metric:"perfect",need:10,reward:{kind:"coins",amount:90}},{id:"perfect50",name:"No Wasted Moves",desc:"Finish 50 levels in the fewest moves",icon:"🎖️",metric:"perfect",need:50,reward:{kind:"mega"}},{id:"key1",name:"Keystone",desc:"Clear a bridge-only level",icon:"🌉",metric:"keystone",need:1,reward:{kind:"coins",amount:120}},{id:"key12",name:"Bridge Builder",desc:"Clear all 24 Keystone levels",icon:"🏛️",metric:"keystone",need:24,reward:{kind:"coins",amount:600}},{id:"streak3",name:"Regular",desc:"3-day daily streak",icon:"📅",metric:"streak",need:3,reward:{kind:"helper",helper:"undo",qty:3}},{id:"streak7",name:"Devoted",desc:"7-day daily streak",icon:"🔥",metric:"streak",need:7,reward:{kind:"coins",amount:180}},{id:"skins3",name:"Dressed Up",desc:"Own 3 worm skins",icon:"🎨",metric:"skins",need:3,reward:{kind:"coins",amount:110}}],Bs=(i,e)=>Pn.filter(t=>i[t.metric]>=t.need&&!e.has(t.id)),R_=(i,e)=>i*311+e*733,td=(i,e)=>{const t=Math.sin(i+e*43.117)*43758.5453;return t-Math.floor(t)},nl={nhon:{W:.26,tp:.72,sp:.8,keel:.16,curl:.1,gan:.045,nGan:4,len:1},bau:{W:.34,tp:.58,sp:.5,keel:.22,curl:.13,gan:.055,nGan:5,len:1},co:{W:.09,tp:.9,sp:1,keel:.05,curl:.55,gan:.02,nGan:0,len:2.2},canh:{W:.3,tp:.52,sp:.42,keel:-.16,curl:-.06,gan:.03,nGan:0,len:.62}},P_=(i,e)=>Math.max(i.W*.015,i.W*Math.pow(Math.sin(Math.PI*Math.pow(e,i.tp)),i.sp)),nd=(i,e,t)=>{const n=P_(i,e),s=Math.abs(t),o=i.gan*Math.pow(1-s,3)*(1-e*.7),r=i.nGan>0?i.gan*.22*s*Math.sin(e*i.nGan*Math.PI*2-s*1.6):0;return[t*n,e*i.len,-i.keel*t*t*(n/i.W)-i.curl*e*e+o+r]},Cc=-1.18,k_=.115,ir=(i,e,t,n)=>{const s=Math.abs(i)-(t/2+.45),o=Math.abs(e)-(n/2+.45),r=Math.max(s,o);if(r<=0)return Cc;const a=Math.min(1,r/1.2),c=Math.sin(i*.34-e*.27)*Math.cos(i*.23+e*.39)+.45*Math.sin(i*.95+e*.78)*Math.cos(i*.71-e*1.09);return Cc+c*k_*a*a*(3-2*a)/1.45},id=.008,$h=new Map,sd=(i,e,t)=>{const n=`${i}|${Math.round(e/.02)}|${Math.round(t/.05)}`,s=$h.get(n);if(s!==void 0)return s;const o=nl[i],r=Math.cos(e),a=Math.sin(e),c=Math.cos(t),l=Math.sin(t);let h=0;for(let f=0;f<=12;f++)for(let u=0;u<=6;u++){const[g,_,d]=nd(o,f/12,u/3-1),m=g*r*l+_*r*c-d*a;m<h&&(h=m)}const p=-h;return $h.set(n,p),p},L_=(i,e)=>Math.round((i+e)*1.6),D_=(i,e)=>Math.max(6,Math.round(i*e)),I_=.16,N_=.075,U_=.34,Yh=.72,F_=(i,e,t,n,s,o,r=!1,a=i.dang?nl[i.dang].len:1)=>{const c=je=>td(o,je),{off:l,trong:h,ngoai:p,sMin:f,sMax:u,dep:g,nghieng:_,chum:d}=i,m=Math.floor(e/d),v=e%d,x=m%4,M=Math.ceil(t/d),P=Math.max(1,Math.ceil(M/4)),T=(x<2?n:s)+h+p,R=Math.max(.001,p-h),k=Math.min(P,Math.max(1,Math.round(Math.sqrt(P*R/T)))),H=Math.ceil(P/k),y=Math.floor(m/4),w=y%H,G=Math.floor(y/H)%k,z=(w+.5+(c(l+m*6)-.5)*Yh)/H-.5,B=h+(G+.5+(c(l+m*6+1)-.5)*Yh)/k*R,ie=n/2+B,V=s/2+B;let ce,ee;x===0?(ce=z*(n+B*2),ee=-V):x===1?(ce=z*(n+B*2),ee=V):x===2?(ce=-ie,ee=z*(s+B*2)):(ce=ie,ee=z*(s+B*2));const Te=f+c(l+e*6+2)*(u-f),Re=d>1?v/d*6.283+c(l+m*6+4)*6.283+(c(l+5500+e)-.5)*.5:c(l+e*6+4)*6.283,Me=(r?0:-Math.PI/2)+_*(.9+c(l+e*6+3)*.8),$e=(c(l+e*6+5)-.5)*(r?.24:.7),ve=od({ngaX:Me,phuongVi:Re,nghiengZ:$e}),ne=Math.hypot(ve.x,ve.z)||1,me=d>1?U_*Te*a:0,we=ve.x/ne*me+(c(l+3300+e)-.5)*.12,xe=ve.z/ne*me+(c(l+4400+e)-.5)*.12,He=g+c(l+6600+m)*I_+v*N_,Ue=i.dang?Math.max(He,ir(ce+we,ee+xe,n,s)-id+sd(i.dang,Me,$e)*Te):He;return{x:ce+we,y:Ue,z:ee+xe,s:Te,ngaX:Me,phuongVi:Re,nghiengZ:$e,lech:B,cum:m,gocX:ce,gocZ:ee}},od=(i,e)=>{const t=Math.cos(i.ngaX),n=Math.sin(i.ngaX),s=Math.cos(i.phuongVi),o=Math.sin(i.phuongVi),r=Math.cos(i.nghiengZ),a=Math.sin(i.nghiengZ);return{x:o*r*n-s*a,y:t*r,z:o*a+s*r*n}},Kh="YXZ",rd={phuNenGan:{dang:"nhon",k:7,off:2100,trong:.5,ngoai:3.6,sMin:.32,sMax:.62,dep:-1.15,nghieng:.75,chum:3},phuNenXa:{dang:"nhon",min:!1,k:8,off:5900,trong:3.2,ngoai:11,sMin:.4,sMax:.82,dep:-1.15,nghieng:.75,chum:3},phuNenRatXa:{dang:"bau",min:!1,bong:!1,k:11,off:8800,trong:7,ngoai:19,sMin:.55,sMax:1.15,dep:-1.15,nghieng:.66,chum:4},laBauNam:{dang:"bau",k:2.2,off:2600,trong:.6,ngoai:4.2,sMin:.45,sMax:.92,dep:-1.1,nghieng:.7,chum:3},laNhonDay:{dang:"nhon",k:4.2,off:100,trong:.55,ngoai:6,sMin:.42,sMax:.88,dep:-1.08,nghieng:.7,chum:3},laNhonPhu:{dang:"nhon",k:3.8,off:900,trong:.52,ngoai:4.4,sMin:.36,sMax:.72,dep:-1.02,nghieng:.63,chum:3},buiDung:{dang:"bau",k:1.7,off:3300,trong:1.5,ngoai:3.4,sMin:.45,sMax:.85,dep:-.92,nghieng:.42,chum:3},coLaKim:{dang:"co",k:2.2,off:1700,trong:.5,ngoai:3.6,sMin:.34,sMax:.7,dep:-1.08,nghieng:.1,chum:3}},O_=["coLaKim"],Di={};function B_(i){for(const e of Object.keys(Di))delete Di[e];Object.assign(Di,i??{})}const z_=i=>Di.lop?.[i]??1,H_=i=>Di.dang?.[i]??rd[i].dang,G_=["uTuyet","canhKho"],Ai=i=>Di.prop?.[i]??(G_.includes(i)?0:1),V_=()=>({buoc:1,cao:1,thanh:2,day:1,thua:0,...Di.rao??{}}),sn={top:5139249,soil:7038560,pad:8036947,kerb:8682091},Lt={dat:3822387,datDa:4866100,la:4877127,la2:6062164,la3:6984800,hoa:13070296,nam:14715558,nam2:11104196,namCuong:15260870,namDom:16181714,rao:5981746,coKhe:6261820},gn={wall:10857393,mound:11560218,bush:9184368,gate:8141549,mud:4008468,rock:16514303,ice:64716,weak:328970,timer:16530630,magnet:160},Rn={wallDark:7304572,wallCap:12765131,moundTurf:13668156,bushLight:12728978,gateArrow:12891645,timerSocket:6034760,iceGloss:15400191,gateGlow:9133302};function W_(i){Object.assign(Lt,i.vuon),B_(i.canh)}const nt=[{name:"Tutorial",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[5,6,7],tracks:[0,0,0],cocoon:9,home:!1},{color:2282478,cells:[19,18,17],tracks:[0,0,0],cocoon:15,home:!1}],moveBudget:20,minMoves:12,rocks:[]}},{name:"Crossing",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[11,10],tracks:[0,0],cocoon:14,home:!1},{color:2282478,cells:[7,2],tracks:[0,0],cocoon:22,home:!1}],moveBudget:11,minMoves:6,rocks:[]}},{name:"Meadow 1",level:{grid:{W:4,H:4,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[4,8,12],tracks:[0,0,0],cocoon:9,home:!1},{color:2282478,cells:[10,6,2],tracks:[0,0,0],cocoon:11,home:!1}],moveBudget:7,minMoves:3,rocks:[]}},{name:"Sprout 1",level:{grid:{W:5,H:4,terrain:[0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0]},worms:[{color:16739179,cells:[2,7,12],tracks:[0,0,0],cocoon:8,home:!1},{color:2282478,cells:[0,5],tracks:[0,0],cocoon:15,home:!1},{color:16498468,cells:[11,6,1],tracks:[0,0,0],cocoon:16,home:!1}],moveBudget:14,minMoves:8,rocks:[]}},{name:"Sprout 2",level:{grid:{W:5,H:4,terrain:[1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[12,13,14],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[11,10],tracks:[0,0],cocoon:6,home:!1},{color:16498468,cells:[16,17,18],tracks:[0,0,0],cocoon:1,home:!1}],moveBudget:16,minMoves:9,rocks:[]}},{name:"Sprout 3",level:{grid:{W:5,H:4,terrain:[0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0]},worms:[{color:16739179,cells:[5,10,15],tracks:[0,0,0],cocoon:18,home:!1},{color:2282478,cells:[11,6,1],tracks:[0,0,0],cocoon:16,home:!1},{color:16498468,cells:[2,7,12],tracks:[0,0,0],cocoon:8,home:!1}],moveBudget:17,minMoves:10,rocks:[]}},{name:"Sprout 4",level:{grid:{W:5,H:4,terrain:[0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[8,3],tracks:[0,0],cocoon:0,home:!1},{color:2282478,cells:[11,12,13],tracks:[0,0,0],cocoon:7,home:!1},{color:16498468,cells:[17,18],tracks:[0,0],cocoon:15,home:!1}],moveBudget:17,minMoves:10,rocks:[]}},{name:"Grove 1",level:{grid:{W:5,H:5,terrain:[0,0,1,0,0,0,0,0,0,0,0,3,2,0,1,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[13,18,23],tracks:[0,0,0],cocoon:1,home:!1},{color:2282478,cells:[22,21],tracks:[0,0],cocoon:7,home:!1},{color:16498468,cells:[6,5],tracks:[0,0],cocoon:0,home:!1}],moveBudget:19,minMoves:11,rocks:[]}},{name:"Grove 2",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,2,0,0,0,0,0,0,1,0,0,0,0,0,3,0,0,1,0,0]},worms:[{color:16739179,cells:[16,21],tracks:[0,0],cocoon:1,home:!1},{color:2282478,cells:[12,11,10],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[9,14],tracks:[0,0],cocoon:18,home:!1}],moveBudget:20,minMoves:12,rocks:[]}},{name:"Grove 3",level:{grid:{W:5,H:5,terrain:[0,0,1,0,0,0,0,0,0,0,0,0,3,0,0,1,0,2,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[18,13],tracks:[0,0],cocoon:16,home:!1},{color:2282478,cells:[11,6,1],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[10,5],tracks:[0,0],cocoon:21,home:!1}],moveBudget:22,minMoves:13,rocks:[]}},{name:"Grove 4",level:{grid:{W:5,H:5,terrain:[0,1,0,0,0,0,0,0,0,3,0,0,0,1,0,0,0,2,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[14,19],tracks:[0,0],cocoon:2,home:!1},{color:2282478,cells:[8,3],tracks:[0,0],cocoon:4,home:!1},{color:16498468,cells:[12,7],tracks:[0,0],cocoon:23,home:!1}],moveBudget:22,minMoves:13,rocks:[]}},{name:"Grove 5",level:{grid:{W:5,H:5,terrain:[0,0,1,0,0,0,1,0,0,3,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[8,13,18],tracks:[0,0,0],cocoon:12,home:!1},{color:2282478,cells:[21,20],tracks:[0,0],cocoon:11,home:!1},{color:16498468,cells:[15,10],tracks:[0,0],cocoon:7,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"Grove 6",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,3,2,0,0,0,0,0,0]},worms:[{color:16739179,cells:[16,11,6],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[24,19,14],tracks:[0,0,0],cocoon:13,home:!1},{color:16498468,cells:[10,5],tracks:[0,0],cocoon:22,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"Grove 7",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,2,0,0,0,0,0,1,0,0,0,3,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[5,0],tracks:[0,0],cocoon:8,home:!1},{color:2282478,cells:[23,18,13],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[7,2],tracks:[0,0],cocoon:24,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"Grove 8",level:{grid:{W:5,H:5,terrain:[0,1,0,0,0,0,0,0,0,0,0,2,0,0,0,1,0,3,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[2,3,4],tracks:[0,0,0],cocoon:13,home:!1},{color:2282478,cells:[16,21],tracks:[0,0],cocoon:6,home:!1},{color:16498468,cells:[0,5],tracks:[0,0],cocoon:19,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"Grove 9",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,2,0,3,0,1,0,0,0,0,0,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[1,6],tracks:[0,0],cocoon:20,home:!1},{color:2282478,cells:[18,17,16],tracks:[0,0,0],cocoon:11,home:!1},{color:16498468,cells:[4,3,2],tracks:[0,0,0],cocoon:7,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"Grove 10",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,1,0,0,0,0,3,0,0,0,2,0,0,1,0,0,0,0,0]},worms:[{color:16739179,cells:[15,10],tracks:[0,0],cocoon:18,home:!1},{color:2282478,cells:[6,11],tracks:[0,0],cocoon:20,home:!1},{color:16498468,cells:[22,23,24],tracks:[0,0,0],cocoon:4,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"Grove 11",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,3,2,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[0,1,2],tracks:[0,0,0],cocoon:5,home:!1},{color:2282478,cells:[3,4],tracks:[0,0],cocoon:13,home:!1},{color:16498468,cells:[20,21],tracks:[0,0],cocoon:12,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"Grove 12",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,2,0,1,0,0,3,0,0,0,1,0,0,0]},worms:[{color:16739179,cells:[6,7],tracks:[0,0],cocoon:18,home:!1},{color:2282478,cells:[16,11],tracks:[0,0],cocoon:23,home:!1},{color:16498468,cells:[2,1,0],tracks:[0,0,0],cocoon:8,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"Grove 13",level:{grid:{W:5,H:5,terrain:[0,0,3,0,0,0,2,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0]},worms:[{color:16739179,cells:[7,12,17],tracks:[0,0,0],cocoon:3,home:!1},{color:2282478,cells:[13,18],tracks:[0,0],cocoon:16,home:!1},{color:16498468,cells:[0,1],tracks:[0,0],cocoon:14,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"First Bridge 1",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,0,0,0,0,0,1,0,2,0,0,0,0,0,0,0,0,3,0,0]},worms:[{color:16739179,cells:[1,0],tracks:[0,0],cocoon:6,home:!1},{color:2282478,cells:[7,12],tracks:[0,0],cocoon:4,home:!1},{color:16498468,cells:[17,16,15],tracks:[0,0,0],cocoon:5,home:!1},{color:9363002,cells:[18,19],tracks:[0,0],cocoon:8,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"First Bridge 2",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,0,0,3,0,0,0,0,0,0,0,0,2,0,0,0,1,0,0,0]},worms:[{color:16739179,cells:[7,6,5],tracks:[0,0,0],cocoon:9,home:!1},{color:2282478,cells:[23,24],tracks:[0,0],cocoon:12,home:!1},{color:16498468,cells:[20,15],tracks:[0,0],cocoon:10,home:!1},{color:9363002,cells:[2,1,0],tracks:[0,0,0],cocoon:13,home:!1}],moveBudget:23,minMoves:14,rocks:[]}},{name:"First Bridge 3",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,2,0,0,1,0,3,0,0,1,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[9,14],tracks:[0,0],cocoon:6,home:!1},{color:2282478,cells:[21,20],tracks:[0,0],cocoon:1,home:!1},{color:16498468,cells:[18,23],tracks:[0,0],cocoon:19,home:!1},{color:9363002,cells:[2,3,4],tracks:[0,0,0],cocoon:17,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"First Bridge 4",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,2,0,0,0,3,0,0,0,0,1,0,0,1,0,0,0,0,0,0]},worms:[{color:16739179,cells:[5,0],tracks:[0,0],cocoon:16,home:!1},{color:2282478,cells:[11,12,13],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[19,14],tracks:[0,0],cocoon:8,home:!1},{color:9363002,cells:[21,22,23],tracks:[0,0,0],cocoon:20,home:!1}],moveBudget:25,minMoves:15,rocks:[]}},{name:"First Bridge 5",level:{grid:{W:5,H:5,terrain:[0,0,0,0,1,0,0,2,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]},worms:[{color:16739179,cells:[12,17,22],tracks:[0,0,0],cocoon:16,home:!1},{color:2282478,cells:[10,15],tracks:[0,0],cocoon:11,home:!1},{color:16498468,cells:[9,14,19],tracks:[0,0,0],cocoon:3,home:!1},{color:9363002,cells:[2,1,0],tracks:[0,0,0],cocoon:21,home:!1}],moveBudget:26,minMoves:16,rocks:[]}},{name:"First Bridge 6",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,1,0,0,2,3,0,0,1,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[22,23,24],tracks:[0,0,0],cocoon:21,home:!1},{color:2282478,cells:[1,2,3],tracks:[0,0,0],cocoon:14,home:!1},{color:16498468,cells:[8,7,6],tracks:[0,0,0],cocoon:20,home:!1},{color:9363002,cells:[10,11],tracks:[0,0],cocoon:5,home:!1}],moveBudget:28,minMoves:17,rocks:[]}},{name:"First Bridge 7",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,3,0,0,0,0,0,1,0,0,0,1,0,0,2,0,0,0,0,0,0]},worms:[{color:16739179,cells:[6,7,8],tracks:[0,0,0],cocoon:20,home:!1},{color:2282478,cells:[3,2,1],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[22,17,12],tracks:[0,0,0],cocoon:14,home:!1},{color:9363002,cells:[24,19],tracks:[0,0],cocoon:16,home:!1}],moveBudget:28,minMoves:17,rocks:[]}},{name:"First Bridge 8",level:{grid:{W:5,H:5,terrain:[0,0,0,1,1,0,0,2,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[16,17,18],tracks:[0,0,0],cocoon:5,home:!1},{color:2282478,cells:[11,12,13],tracks:[0,0,0],cocoon:15,home:!1},{color:16498468,cells:[2,1,0],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[24,23],tracks:[0,0],cocoon:22,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"First Bridge 9",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,1,0,0,3,0,0,0,0,0,0,0,0,2,0,0,0,1,0,0]},worms:[{color:16739179,cells:[11,12,13],tracks:[0,0,0],cocoon:23,home:!1},{color:2282478,cells:[5,10],tracks:[0,0],cocoon:8,home:!1},{color:16498468,cells:[14,19],tracks:[0,0],cocoon:4,home:!1},{color:9363002,cells:[21,16],tracks:[0,0],cocoon:24,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"First Bridge 10",level:{grid:{W:5,H:5,terrain:[0,0,1,0,0,0,0,0,0,0,1,0,0,2,0,0,0,3,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[11,6,1],tracks:[0,0,0],cocoon:15,home:!1},{color:2282478,cells:[20,21],tracks:[0,0],cocoon:16,home:!1},{color:16498468,cells:[22,23,24],tracks:[0,0,0],cocoon:3,home:!1},{color:9363002,cells:[19,14,9],tracks:[0,0,0],cocoon:8,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"First Bridge 11",level:{grid:{W:5,H:5,terrain:[0,0,1,0,0,0,0,0,2,0,0,0,0,3,0,0,0,0,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[5,0],tracks:[0,0],cocoon:3,home:!1},{color:2282478,cells:[19,14],tracks:[0,0],cocoon:1,home:!1},{color:16498468,cells:[16,11,6],tracks:[0,0,0],cocoon:20,home:!1},{color:9363002,cells:[7,12,17],tracks:[0,0,0],cocoon:4,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"First Bridge 12",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,3,1]},worms:[{color:16739179,cells:[18,17,16],tracks:[0,0,0],cocoon:20,home:!1},{color:2282478,cells:[2,7,12],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[10,15],tracks:[0,0],cocoon:13,home:!1},{color:9363002,cells:[9,14,19],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"First Bridge 13",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1,0,3,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[6,1],tracks:[0,0],cocoon:24,home:!1},{color:2282478,cells:[14,9,4],tracks:[0,0,0],cocoon:19,home:!1},{color:16498468,cells:[3,8],tracks:[0,0],cocoon:11,home:!1},{color:9363002,cells:[12,7,2],tracks:[0,0,0],cocoon:16,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"First Bridge 14",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,3,0,1,0,0,2,0,0,0,0,0,1,0]},worms:[{color:16739179,cells:[10,15,20],tracks:[0,0,0],cocoon:0,home:!1},{color:2282478,cells:[18,19],tracks:[0,0],cocoon:6,home:!1},{color:16498468,cells:[11,16,21],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[2,1],tracks:[0,0],cocoon:8,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"First Bridge 15",level:{grid:{W:5,H:5,terrain:[0,0,0,1,0,0,0,2,0,0,0,0,0,0,0,0,1,0,0,0,3,0,0,0,0]},worms:[{color:16739179,cells:[13,18,23],tracks:[0,0,0],cocoon:15,home:!1},{color:2282478,cells:[19,14],tracks:[0,0],cocoon:17,home:!1},{color:16498468,cells:[10,11,12],tracks:[0,0,0],cocoon:22,home:!1},{color:9363002,cells:[2,1,0],tracks:[0,0,0],cocoon:4,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"First Bridge 16",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,1,0,3,0,1,0,0,0]},worms:[{color:16739179,cells:[11,16],tracks:[0,0],cocoon:3,home:!1},{color:2282478,cells:[10,15,20],tracks:[0,0,0],cocoon:2,home:!1},{color:16498468,cells:[8,13,18],tracks:[0,0,0],cocoon:1,home:!1},{color:9363002,cells:[5,6],tracks:[0,0],cocoon:22,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"First Bridge 17",level:{grid:{W:5,H:5,terrain:[0,3,0,0,0,1,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,1,0,0,0]},worms:[{color:16739179,cells:[3,8],tracks:[0,0],cocoon:18,home:!1},{color:2282478,cells:[16,11,6],tracks:[0,0,0],cocoon:20,home:!1},{color:16498468,cells:[22,23,24],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[10,15],tracks:[0,0],cocoon:14,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"First Bridge 18",level:{grid:{W:5,H:5,terrain:[0,0,0,0,0,1,0,0,2,0,0,0,0,0,0,0,0,1,3,0,0,0,0,0,0]},worms:[{color:16739179,cells:[11,6,1],tracks:[0,0,0],cocoon:9,home:!1},{color:2282478,cells:[22,21,20],tracks:[0,0,0],cocoon:12,home:!1},{color:16498468,cells:[24,19,14],tracks:[0,0,0],cocoon:4,home:!1},{color:9363002,cells:[3,2],tracks:[0,0],cocoon:0,home:!1}],moveBudget:34,minMoves:21,rocks:[]}},{name:"Garden 1",level:{grid:{W:6,H:5,terrain:[1,0,8,0,0,0,0,0,0,9,0,0,0,0,2,9,0,0,0,0,0,9,1,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[24,25,26],tracks:[0,0,0],cocoon:6,home:!1},{color:2282478,cells:[20,19],tracks:[0,0],cocoon:28,home:!1},{color:16498468,cells:[7,8],tracks:[0,0],cocoon:16,home:!1},{color:9363002,cells:[11,17],tracks:[0,0],cocoon:1,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 2",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,1,0,0,0,0,9,9,0,2,0,0,0,0,0,8,0,0,0,1,0,0,1]},worms:[{color:16739179,cells:[9,10,11],tracks:[0,0,0],cocoon:28,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:23,home:!1},{color:16498468,cells:[6,12,18],tracks:[0,0,0],cocoon:7,home:!1},{color:9363002,cells:[25,19],tracks:[0,0],cocoon:21,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 3",level:{grid:{W:6,H:5,terrain:[0,0,0,0,1,0,0,0,2,0,1,0,0,1,8,0,0,0,0,0,0,0,9,0,0,0,0,0,9,0]},worms:[{color:16739179,cells:[12,18,24],tracks:[0,0,0],cocoon:1,home:!1},{color:2282478,cells:[9,15,21],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[6,0],tracks:[0,0],cocoon:27,home:!1},{color:9363002,cells:[19,20],tracks:[0,0],cocoon:25,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 4",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,0,0,0,0,2,0,0,0,0,9,8,0,0,0,0,9,0,1,0,0,0,9,1,0,0]},worms:[{color:16739179,cells:[13,19,25],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[17,23],tracks:[0,0],cocoon:24,home:!1},{color:16498468,cells:[4,3],tracks:[0,0],cocoon:0,home:!1},{color:9363002,cells:[11,5],tracks:[0,0],cocoon:16,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 5",level:{grid:{W:6,H:5,terrain:[0,0,8,0,0,0,0,1,0,2,0,0,0,1,0,0,0,0,0,0,1,9,9,9,0,0,0,0,0,0]},worms:[{color:16739179,cells:[11,5],tracks:[0,0],cocoon:25,home:!1},{color:2282478,cells:[16,15,14],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[28,27,26],tracks:[0,0,0],cocoon:3,home:!1},{color:9363002,cells:[12,18,24],tracks:[0,0,0],cocoon:6,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 6",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,1,0,2,9,9,0,0,1,0,1,0,0,0,0,0,0,0,0,8,0,0,0,0,0,0]},worms:[{color:16739179,cells:[10,16],tracks:[0,0],cocoon:22,home:!1},{color:2282478,cells:[0,1],tracks:[0,0],cocoon:29,home:!1},{color:16498468,cells:[17,11],tracks:[0,0],cocoon:3,home:!1},{color:9363002,cells:[18,19],tracks:[0,0],cocoon:2,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 7",level:{grid:{W:6,H:5,terrain:[0,0,1,0,0,0,0,0,8,0,9,1,0,0,2,0,9,1,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[20,21,22],tracks:[0,0,0],cocoon:0,home:!1},{color:2282478,cells:[7,1],tracks:[0,0],cocoon:4,home:!1},{color:16498468,cells:[24,18,12],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[15,9,3],tracks:[0,0,0],cocoon:13,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 8",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,1,0,0,0,2,0,0,8,0,0,0,0,0,0,1,9,0,0,0,0,0,9,1,0]},worms:[{color:16739179,cells:[24,18,12],tracks:[0,0,0],cocoon:0,home:!1},{color:2282478,cells:[9,8,7],tracks:[0,0,0],cocoon:23,home:!1},{color:16498468,cells:[25,19],tracks:[0,0],cocoon:15,home:!1},{color:9363002,cells:[3,2],tracks:[0,0],cocoon:22,home:!1}],moveBudget:29,minMoves:18,rocks:[]}},{name:"Garden 9",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,1,1,0,8,2,0,0,1,0,0,0,0,0,9,9,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[4,3,2],tracks:[0,0,0],cocoon:14,home:!1},{color:2282478,cells:[22,21],tracks:[0,0],cocoon:5,home:!1},{color:16498468,cells:[17,16],tracks:[0,0],cocoon:0,home:!1},{color:9363002,cells:[26,27],tracks:[0,0],cocoon:29,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 10",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,1,0,8,1,9,9,9,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[14,20,26],tracks:[0,0,0],cocoon:28,home:!1},{color:2282478,cells:[24,18,12],tracks:[0,0,0],cocoon:25,home:!1},{color:16498468,cells:[17,16],tracks:[0,0],cocoon:6,home:!1},{color:9363002,cells:[29,23],tracks:[0,0],cocoon:13,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 11",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,8,0,0,2,0,0,0,0,0,9,0,1,0,0,0,9,0,0,1,0,1,0,0,0,0]},worms:[{color:16739179,cells:[18,19],tracks:[0,0],cocoon:13,home:!1},{color:2282478,cells:[6,7],tracks:[0,0],cocoon:21,home:!1},{color:16498468,cells:[17,11],tracks:[0,0],cocoon:27,home:!1},{color:9363002,cells:[1,2,3],tracks:[0,0,0],cocoon:10,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 12",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,1,0,0,0,0,0,0,0,2,8,0,0,0,0,0,0,9,1,0,0,0,0,9,1,0]},worms:[{color:16739179,cells:[17,16],tracks:[0,0],cocoon:12,home:!1},{color:2282478,cells:[2,1],tracks:[0,0],cocoon:23,home:!1},{color:16498468,cells:[19,20],tracks:[0,0],cocoon:11,home:!1},{color:9363002,cells:[9,8,7],tracks:[0,0,0],cocoon:3,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 13",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,2,0,8,0,0,0,9,0,0,1,0,0,9,0]},worms:[{color:16739179,cells:[5,11,17],tracks:[0,0,0],cocoon:26,home:!1},{color:2282478,cells:[7,8],tracks:[0,0],cocoon:24,home:!1},{color:16498468,cells:[15,21,27],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[4,3,2],tracks:[0,0,0],cocoon:9,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 14",level:{grid:{W:6,H:5,terrain:[1,0,0,0,0,0,0,0,0,0,2,8,0,0,0,9,0,0,0,0,1,9,1,0,0,0,0,9,0,0]},worms:[{color:16739179,cells:[4,3,2],tracks:[0,0,0],cocoon:16,home:!1},{color:2282478,cells:[24,18],tracks:[0,0],cocoon:5,home:!1},{color:16498468,cells:[17,23,29],tracks:[0,0,0],cocoon:1,home:!1},{color:9363002,cells:[8,9],tracks:[0,0],cocoon:7,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 15",level:{grid:{W:6,H:5,terrain:[0,1,0,1,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,8,0,0,9,0,1,0,0,0,9,0]},worms:[{color:16739179,cells:[7,8],tracks:[0,0],cocoon:17,home:!1},{color:2282478,cells:[12,6,0],tracks:[0,0,0],cocoon:27,home:!1},{color:16498468,cells:[4,10,16],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[20,14],tracks:[0,0],cocoon:2,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 16",level:{grid:{W:6,H:5,terrain:[1,0,0,0,0,0,0,0,0,0,9,9,0,0,1,1,0,0,0,8,0,0,2,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[7,8,9],tracks:[0,0,0],cocoon:18,home:!1},{color:2282478,cells:[27,26],tracks:[0,0],cocoon:16,home:!1},{color:16498468,cells:[4,5],tracks:[0,0],cocoon:20,home:!1},{color:9363002,cells:[3,2,1],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 17",level:{grid:{W:6,H:5,terrain:[0,0,8,0,0,0,0,0,0,0,2,0,1,1,9,1,0,0,0,0,9,0,0,0,0,0,9,0,0,0]},worms:[{color:16739179,cells:[16,22,28],tracks:[0,0,0],cocoon:6,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:23,home:!1},{color:16498468,cells:[19,18],tracks:[0,0],cocoon:25,home:!1},{color:9363002,cells:[7,8,9],tracks:[0,0,0],cocoon:27,home:!1}],moveBudget:31,minMoves:19,rocks:[]}},{name:"Garden 18",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,9,2,0,0,0,0,9,0,0,0,0,0,8,0,1,0,0,1,1,0,0,0]},worms:[{color:16739179,cells:[27,28,29],tracks:[0,0,0],cocoon:11,home:!1},{color:2282478,cells:[12,18,24],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[19,13,7],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[3,2,1],tracks:[0,0,0],cocoon:15,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 19",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,0,0,0,0,2,9,9,0,0,0,0,1,0,8,0,0,1,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[3,2],tracks:[0,0],cocoon:24,home:!1},{color:2282478,cells:[7,13],tracks:[0,0],cocoon:6,home:!1},{color:16498468,cells:[22,23],tracks:[0,0],cocoon:12,home:!1},{color:9363002,cells:[20,19],tracks:[0,0],cocoon:17,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 20",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,1,0,9,9,0,0,0,0,8,0,0,0,1,0,2,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[3,2],tracks:[0,0],cocoon:14,home:!1},{color:2282478,cells:[1,7,13],tracks:[0,0,0],cocoon:28,home:!1},{color:16498468,cells:[12,6,0],tracks:[0,0,0],cocoon:4,home:!1},{color:9363002,cells:[15,9],tracks:[0,0],cocoon:23,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 21",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,0,0,0,0,0,8,1,0,2,0,0,0,1,0,9,9,0,0,0,0,1,0]},worms:[{color:16739179,cells:[26,25,24],tracks:[0,0,0],cocoon:10,home:!1},{color:2282478,cells:[15,21],tracks:[0,0],cocoon:5,home:!1},{color:16498468,cells:[11,17],tracks:[0,0],cocoon:18,home:!1},{color:9363002,cells:[2,8],tracks:[0,0],cocoon:0,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 22",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,0,9,9,9,0,0,0,1,1,0,0,0,0,0,0,2,8,0,0,1,0,0,0]},worms:[{color:16739179,cells:[11,5],tracks:[0,0],cocoon:27,home:!1},{color:2282478,cells:[12,18,24],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[16,17],tracks:[0,0],cocoon:4,home:!1},{color:9363002,cells:[13,7,1],tracks:[0,0,0],cocoon:6,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 23",level:{grid:{W:6,H:5,terrain:[0,0,8,0,0,0,0,1,0,0,0,0,1,0,0,0,2,0,0,0,9,0,0,1,0,0,9,0,0,0]},worms:[{color:16739179,cells:[9,15],tracks:[0,0],cocoon:8,home:!1},{color:2282478,cells:[13,19,25],tracks:[0,0,0],cocoon:21,home:!1},{color:16498468,cells:[17,11,5],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[4,10],tracks:[0,0],cocoon:24,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 24",level:{grid:{W:6,H:5,terrain:[0,0,8,0,0,0,0,0,2,0,1,1,0,0,0,0,0,0,0,1,0,0,9,9,0,0,0,0,0,0]},worms:[{color:16739179,cells:[7,1],tracks:[0,0],cocoon:28,home:!1},{color:2282478,cells:[15,9,3],tracks:[0,0,0],cocoon:5,home:!1},{color:16498468,cells:[26,20,14],tracks:[0,0,0],cocoon:21,home:!1},{color:9363002,cells:[18,12,6],tracks:[0,0,0],cocoon:13,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 25",level:{grid:{W:6,H:5,terrain:[0,0,1,0,0,0,0,1,0,1,9,9,0,0,0,0,2,0,0,0,0,0,0,0,0,8,0,0,0,0]},worms:[{color:16739179,cells:[23,22,21],tracks:[0,0,0],cocoon:20,home:!1},{color:2282478,cells:[4,5],tracks:[0,0],cocoon:28,home:!1},{color:16498468,cells:[12,18],tracks:[0,0],cocoon:3,home:!1},{color:9363002,cells:[27,26],tracks:[0,0],cocoon:24,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 26",level:{grid:{W:6,H:5,terrain:[0,0,1,0,0,0,0,2,0,0,9,9,0,0,1,0,0,0,0,0,0,0,0,0,0,8,0,0,1,0]},worms:[{color:16739179,cells:[19,20,21],tracks:[0,0,0],cocoon:17,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:16,home:!1},{color:16498468,cells:[6,12,18],tracks:[0,0,0],cocoon:8,home:!1},{color:9363002,cells:[27,26],tracks:[0,0],cocoon:0,home:!1}],moveBudget:32,minMoves:20,rocks:[]}},{name:"Garden 27",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,0,0,0,2,0,0,0,8,0,0,1,9,9,0,0,0,0,0,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[2,3,4],tracks:[0,0,0],cocoon:21,home:!1},{color:2282478,cells:[7,6],tracks:[0,0],cocoon:11,home:!1},{color:16498468,cells:[20,14],tracks:[0,0],cocoon:9,home:!1},{color:9363002,cells:[25,26],tracks:[0,0],cocoon:18,home:!1}],moveBudget:34,minMoves:21,rocks:[]}},{name:"Garden 28",level:{grid:{W:6,H:5,terrain:[0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,1,0,8,0,0,0,1,9,9,0,0,1,0,0,0]},worms:[{color:16739179,cells:[4,10,16],tracks:[0,0,0],cocoon:0,home:!1},{color:2282478,cells:[6,12,18],tracks:[0,0,0],cocoon:14,home:!1},{color:16498468,cells:[13,19,25],tracks:[0,0,0],cocoon:1,home:!1},{color:9363002,cells:[29,28,27],tracks:[0,0,0],cocoon:24,home:!1}],moveBudget:34,minMoves:21,rocks:[]}},{name:"Garden 29",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,0,0,0,0,1,9,9,0,0,2,0,1,0,0,8,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[3,4,5],tracks:[0,0,0],cocoon:27,home:!1},{color:2282478,cells:[26,20],tracks:[0,0],cocoon:7,home:!1},{color:16498468,cells:[21,15],tracks:[0,0],cocoon:13,home:!1},{color:9363002,cells:[17,23,29],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:35,minMoves:22,rocks:[]}},{name:"Garden 30",level:{grid:{W:6,H:5,terrain:[0,1,0,0,0,0,0,0,2,0,0,0,0,0,0,1,0,0,0,0,0,0,9,8,0,0,1,0,9,0]},worms:[{color:16739179,cells:[7,13,19],tracks:[0,0,0],cocoon:16,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:25,home:!1},{color:16498468,cells:[18,12,6],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[10,11],tracks:[0,0],cocoon:0,home:!1}],moveBudget:35,minMoves:22,rocks:[]}},{name:"Tangle 1",level:{grid:{W:6,H:6,terrain:[0,0,1,0,0,0,0,0,1,0,0,3,0,0,0,0,10,0,0,8,2,0,0,8,0,3,10,2,0,1,0,0,0,0,0,0]},worms:[{color:16739179,cells:[32,31,30],tracks:[0,0,0],cocoon:35,home:!1},{color:2282478,cells:[12,6,0],tracks:[0,0,0],cocoon:7,home:!1},{color:16498468,cells:[5,4,3],tracks:[0,0,0],cocoon:18,home:!1},{color:9363002,cells:[22,28,34],tracks:[0,0,0],cocoon:33,home:!1}],moveBudget:31,minMoves:19,rocks:[13]}},{name:"Tangle 2",level:{grid:{W:6,H:6,terrain:[0,0,10,8,0,0,0,0,3,13,0,0,8,0,0,0,10,0,0,1,0,0,0,0,1,0,0,2,2,0,3,0,0,0,0,1]},worms:[{color:16739179,cells:[23,17,11],tracks:[0,0,0],cocoon:31,home:!1},{color:2282478,cells:[26,20,14],tracks:[0,0,0],cocoon:25,home:!1},{color:16498468,cells:[13,7,1],tracks:[0,0,0],cocoon:10,home:!1},{color:9363002,cells:[34,33,32],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:31,minMoves:19,rocks:[21]}},{name:"Tangle 3",level:{grid:{W:6,H:6,terrain:[3,3,0,0,10,0,0,0,0,10,2,1,0,2,0,0,0,0,0,0,0,1,0,0,13,0,0,0,1,0,0,0,0,8,0,8]},worms:[{color:16739179,cells:[17,23,29],tracks:[0,0,0],cocoon:16,home:!1},{color:2282478,cells:[8,7,6],tracks:[0,0,0],cocoon:12,home:!1},{color:16498468,cells:[30,31,32],tracks:[0,0,0],cocoon:5,home:!1},{color:9363002,cells:[20,19,18],tracks:[0,0,0],cocoon:34,home:!1}],moveBudget:31,minMoves:19,rocks:[27]}},{name:"Tangle 4",level:{grid:{W:6,H:6,terrain:[3,0,10,0,1,0,0,0,0,3,2,10,0,0,2,0,0,0,0,0,8,0,0,0,0,13,0,0,0,1,8,0,1,0,0,0]},worms:[{color:16739179,cells:[23,22,21],tracks:[0,0,0],cocoon:5,home:!1},{color:2282478,cells:[15,16,17],tracks:[0,0,0],cocoon:6,home:!1},{color:16498468,cells:[28,27,26],tracks:[0,0,0],cocoon:8,home:!1},{color:9363002,cells:[12,18,24],tracks:[0,0,0],cocoon:33,home:!1}],moveBudget:31,minMoves:19,rocks:[13]}},{name:"Tangle 5",level:{grid:{W:6,H:6,terrain:[0,0,0,1,0,0,1,0,0,8,0,0,3,0,0,8,0,0,0,0,0,0,2,10,10,0,0,2,0,1,0,0,0,3,0,0]},worms:[{color:16739179,cells:[19,13,7],tracks:[0,0,0],cocoon:14,home:!1},{color:2282478,cells:[4,10,16],tracks:[0,0,0],cocoon:25,home:!1},{color:16498468,cells:[2,1,0],tracks:[0,0,0],cocoon:8,home:!1},{color:9363002,cells:[17,11,5],tracks:[0,0,0],cocoon:34,home:!1}],moveBudget:32,minMoves:20,rocks:[20]}},{name:"Tangle 6",level:{grid:{W:6,H:6,terrain:[0,0,10,8,0,0,0,0,2,0,1,0,0,0,0,1,0,3,0,1,0,0,0,0,0,0,13,8,2,10,3,0,0,0,0,0]},worms:[{color:16739179,cells:[13,7,1],tracks:[0,0,0],cocoon:18,home:!1},{color:2282478,cells:[33,34,35],tracks:[0,0,0],cocoon:16,home:!1},{color:16498468,cells:[0,6,12],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[21,22,23],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:32,minMoves:20,rocks:[14]}},{name:"Tangle 7",level:{grid:{W:6,H:6,terrain:[0,8,0,0,0,0,3,0,0,10,10,0,0,13,0,2,2,0,0,0,1,0,0,0,0,0,3,8,0,0,0,0,0,1,1,0]},worms:[{color:16739179,cells:[23,29,35],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[18,24,30],tracks:[0,0,0],cocoon:31,home:!1},{color:16498468,cells:[3,4,5],tracks:[0,0,0],cocoon:21,home:!1},{color:9363002,cells:[14,8,2],tracks:[0,0,0],cocoon:11,home:!1}],moveBudget:32,minMoves:20,rocks:[25]}},{name:"Tangle 8",level:{grid:{W:6,H:6,terrain:[0,0,0,8,0,1,3,0,0,0,2,0,0,0,0,2,0,1,0,0,1,10,0,3,0,0,0,0,0,0,0,0,0,8,10,0]},worms:[{color:16739179,cells:[25,26,27],tracks:[0,0,0],cocoon:4,home:!1},{color:2282478,cells:[12,13,14],tracks:[0,0,0],cocoon:1,home:!1},{color:16498468,cells:[30,24,18],tracks:[0,0,0],cocoon:31,home:!1},{color:9363002,cells:[16,22,28],tracks:[0,0,0],cocoon:29,home:!1}],moveBudget:32,minMoves:20,rocks:[7]}},{name:"Tangle 9",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,3,8,0,0,2,0,1,0,0,1,10,1,8,0,0,0,0,0,10,0,0,2,0,3,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[7,13,19],tracks:[0,0,0],cocoon:12,home:!1},{color:2282478,cells:[0,1,2],tracks:[0,0,0],cocoon:3,home:!1},{color:16498468,cells:[30,24,18],tracks:[0,0,0],cocoon:8,home:!1},{color:9363002,cells:[33,32,31],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:32,minMoves:20,rocks:[22]}},{name:"Tangle 10",level:{grid:{W:6,H:6,terrain:[1,10,10,0,0,0,0,0,0,3,0,0,0,0,0,0,2,0,0,0,2,0,8,0,3,0,0,0,8,0,0,0,0,0,1,1]},worms:[{color:16739179,cells:[33,32,31],tracks:[0,0,0],cocoon:11,home:!1},{color:2282478,cells:[19,13,7],tracks:[0,0,0],cocoon:30,home:!1},{color:16498468,cells:[18,12,6],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[3,4,5],tracks:[0,0,0],cocoon:26,home:!1}],moveBudget:34,minMoves:21,rocks:[15]}},{name:"Tangle 11",level:{grid:{W:6,H:6,terrain:[0,0,0,10,0,3,0,0,0,2,0,3,10,13,2,8,1,1,0,0,1,0,0,8,0,0,0,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[34,28,22],tracks:[0,0,0],cocoon:2,home:!1},{color:2282478,cells:[21,27,33],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[18,24,30],tracks:[0,0,0],cocoon:32,home:!1},{color:9363002,cells:[8,7,6],tracks:[0,0,0],cocoon:10,home:!1}],moveBudget:34,minMoves:21,rocks:[25]}},{name:"Tangle 12",level:{grid:{W:6,H:6,terrain:[0,0,0,3,1,0,0,2,0,0,0,0,3,0,10,0,0,13,8,0,10,2,0,1,0,0,0,8,0,0,0,0,0,1,0,0]},worms:[{color:16739179,cells:[30,31,32],tracks:[0,0,0],cocoon:1,home:!1},{color:2282478,cells:[10,9,8],tracks:[0,0,0],cocoon:6,home:!1},{color:16498468,cells:[22,28,34],tracks:[0,0,0],cocoon:11,home:!1},{color:9363002,cells:[25,19,13],tracks:[0,0,0],cocoon:35,home:!1}],moveBudget:34,minMoves:21,rocks:[15]}},{name:"Tangle 13",level:{grid:{W:6,H:6,terrain:[0,0,0,0,10,0,0,0,1,0,1,0,0,0,0,0,2,3,0,0,1,0,0,13,0,0,0,2,8,0,0,3,10,0,8,0]},worms:[{color:16739179,cells:[24,18,12],tracks:[0,0,0],cocoon:35,home:!1},{color:2282478,cells:[19,13,7],tracks:[0,0,0],cocoon:29,home:!1},{color:16498468,cells:[15,9,3],tracks:[0,0,0],cocoon:33,home:!1},{color:9363002,cells:[0,1,2],tracks:[0,0,0],cocoon:14,home:!1}],moveBudget:34,minMoves:21,rocks:[21]}},{name:"Tangle 14",level:{grid:{W:6,H:6,terrain:[1,0,0,10,0,0,0,2,0,3,0,3,0,0,0,0,10,1,8,8,2,0,0,13,0,0,0,0,1,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[33,34,35],tracks:[0,0,0],cocoon:13,home:!1},{color:2282478,cells:[2,8,14],tracks:[0,0,0],cocoon:15,home:!1},{color:16498468,cells:[24,25,26],tracks:[0,0,0],cocoon:27,home:!1},{color:9363002,cells:[32,31,30],tracks:[0,0,0],cocoon:10,home:!1}],moveBudget:34,minMoves:21,rocks:[21]}},{name:"Tangle 15",level:{grid:{W:6,H:6,terrain:[1,10,0,3,0,8,1,0,0,0,10,0,0,0,0,0,0,0,0,2,0,2,0,0,0,3,0,0,0,1,0,8,0,0,0,0]},worms:[{color:16739179,cells:[24,18,12],tracks:[0,0,0],cocoon:22,home:!1},{color:2282478,cells:[32,33,34],tracks:[0,0,0],cocoon:13,home:!1},{color:16498468,cells:[7,8,9],tracks:[0,0,0],cocoon:4,home:!1},{color:9363002,cells:[28,27,26],tracks:[0,0,0],cocoon:11,home:!1}],moveBudget:35,minMoves:22,rocks:[16]}},{name:"Tangle 16",level:{grid:{W:6,H:6,terrain:[8,3,0,0,0,0,0,0,1,0,0,1,0,0,8,0,2,0,0,0,0,0,13,0,0,0,3,0,2,0,10,10,0,1,0,0]},worms:[{color:16739179,cells:[19,13,7],tracks:[0,0,0],cocoon:32,home:!1},{color:2282478,cells:[6,12,18],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[3,4,5],tracks:[0,0,0],cocoon:34,home:!1},{color:9363002,cells:[23,29,35],tracks:[0,0,0],cocoon:2,home:!1}],moveBudget:35,minMoves:22,rocks:[20]}},{name:"Tangle 17",level:{grid:{W:6,H:6,terrain:[0,0,8,0,0,1,0,0,13,0,10,0,0,0,0,0,10,0,8,0,0,2,2,0,3,0,0,1,3,0,1,0,0,0,0,0]},worms:[{color:16739179,cells:[35,29,23],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[25,19,13],tracks:[0,0,0],cocoon:1,home:!1},{color:16498468,cells:[12,6,0],tracks:[0,0,0],cocoon:17,home:!1},{color:9363002,cells:[32,33,34],tracks:[0,0,0],cocoon:31,home:!1}],moveBudget:37,minMoves:23,rocks:[26]}},{name:"Tangle 18",level:{grid:{W:6,H:6,terrain:[0,10,1,0,0,1,0,0,0,0,0,0,0,0,0,2,8,0,1,0,0,0,3,3,0,0,0,2,0,8,0,0,0,10,0,0]},worms:[{color:16739179,cells:[14,20,26],tracks:[0,0,0],cocoon:10,home:!1},{color:2282478,cells:[9,8,7],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[30,31,32],tracks:[0,0,0],cocoon:24,home:!1},{color:9363002,cells:[0,6,12],tracks:[0,0,0],cocoon:35,home:!1}],moveBudget:37,minMoves:23,rocks:[25]}},{name:"Tangle 19",level:{grid:{W:6,H:6,terrain:[0,0,0,0,8,1,0,0,0,2,0,0,0,1,0,8,0,0,0,0,10,0,0,0,10,2,1,0,13,3,0,0,0,0,3,0]},worms:[{color:16739179,cells:[11,17,23],tracks:[0,0,0],cocoon:19,home:!1},{color:2282478,cells:[32,31,30],tracks:[0,0,0],cocoon:33,home:!1},{color:16498468,cells:[3,2,1],tracks:[0,0,0],cocoon:27,home:!1},{color:9363002,cells:[6,7,8],tracks:[0,0,0],cocoon:35,home:!1}],moveBudget:37,minMoves:23,rocks:[10]}},{name:"Tangle 20",level:{grid:{W:6,H:6,terrain:[8,10,0,3,0,0,0,1,2,0,10,1,0,0,0,0,0,0,0,0,3,2,0,0,13,0,0,0,8,0,0,0,1,0,0,0]},worms:[{color:16739179,cells:[6,12,18],tracks:[0,0,0],cocoon:5,home:!1},{color:2282478,cells:[13,14,15],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[17,23,29],tracks:[0,0,0],cocoon:16,home:!1},{color:9363002,cells:[35,34,33],tracks:[0,0,0],cocoon:31,home:!1}],moveBudget:37,minMoves:23,rocks:[27]}},{name:"Tangle 21",level:{grid:{W:6,H:6,terrain:[1,10,0,0,0,0,10,2,3,8,0,1,0,3,0,0,0,13,0,0,1,2,0,0,0,0,0,0,0,0,0,0,0,8,0,0]},worms:[{color:16739179,cells:[27,28,29],tracks:[0,0,0],cocoon:23,home:!1},{color:2282478,cells:[30,24,18],tracks:[0,0,0],cocoon:14,home:!1},{color:16498468,cells:[3,4,5],tracks:[0,0,0],cocoon:12,home:!1},{color:9363002,cells:[19,25,31],tracks:[0,0,0],cocoon:2,home:!1}],moveBudget:37,minMoves:23,rocks:[15]}},{name:"Tangle 22",level:{grid:{W:6,H:6,terrain:[0,10,0,0,0,0,0,1,8,0,8,0,0,0,0,0,13,0,0,0,2,2,0,3,0,1,1,0,0,0,0,10,0,0,3,0]},worms:[{color:16739179,cells:[12,18,24],tracks:[0,0,0],cocoon:22,home:!1},{color:2282478,cells:[2,3,4],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[29,28,27],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[5,11,17],tracks:[0,0,0],cocoon:30,home:!1}],moveBudget:37,minMoves:23,rocks:[13]}},{name:"Tangle 23",level:{grid:{W:6,H:6,terrain:[0,1,0,0,0,0,0,2,3,0,10,8,10,0,8,0,0,3,0,0,0,0,2,0,0,13,0,1,0,0,1,0,0,0,0,0]},worms:[{color:16739179,cells:[2,3,4],tracks:[0,0,0],cocoon:18,home:!1},{color:2282478,cells:[32,33,34],tracks:[0,0,0],cocoon:20,home:!1},{color:16498468,cells:[23,29,35],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[9,15,21],tracks:[0,0,0],cocoon:31,home:!1}],moveBudget:37,minMoves:23,rocks:[13]}},{name:"Tangle 24",level:{grid:{W:6,H:6,terrain:[0,0,8,1,8,10,0,0,0,0,0,0,0,0,0,0,2,10,0,0,0,0,13,0,0,2,0,0,1,3,0,0,1,3,0,0]},worms:[{color:16739179,cells:[13,7,1],tracks:[0,0,0],cocoon:11,home:!1},{color:2282478,cells:[12,6,0],tracks:[0,0,0],cocoon:31,home:!1},{color:16498468,cells:[10,9,8],tracks:[0,0,0],cocoon:27,home:!1},{color:9363002,cells:[18,24,30],tracks:[0,0,0],cocoon:34,home:!1}],moveBudget:37,minMoves:23,rocks:[19]}},{name:"Thicket 1",level:{grid:{W:6,H:6,terrain:[0,3,12,0,0,0,0,3,2,0,0,1,0,2,0,0,0,11,8,0,0,0,1,0,0,0,0,4,0,0,0,1,0,0,8,0]},worms:[{color:16739179,cells:[9,15,21],tracks:[0,0,0],cocoon:30,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:20,home:!1},{color:16498468,cells:[26,25,24],tracks:[0,0,0],cocoon:33,home:!1},{color:9363002,cells:[23,29,35],tracks:[0,0,0],cocoon:16,home:!1},{color:12031231,cells:[0,6,12],tracks:[0,0,0],cocoon:10,home:!1}],moveBudget:34,minMoves:21,rocks:[28]}},{name:"Thicket 2",level:{grid:{W:6,H:6,terrain:[0,1,8,0,0,0,0,0,5,0,0,0,0,0,12,0,2,0,0,0,2,0,3,1,1,0,0,0,0,0,11,0,8,0,0,3]},worms:[{color:16739179,cells:[9,10,11],tracks:[0,0,0],cocoon:15,home:!1},{color:2282478,cells:[31,25,19],tracks:[0,0,0],cocoon:13,home:!1},{color:16498468,cells:[26,27,28],tracks:[0,0,0],cocoon:34,home:!1},{color:9363002,cells:[18,12,6],tracks:[0,0,0],cocoon:29,home:!1},{color:12031231,cells:[3,4,5],tracks:[0,0,0],cocoon:0,home:!1}],moveBudget:35,minMoves:22,rocks:[]}},{name:"Thicket 3",level:{grid:{W:6,H:6,terrain:[3,1,0,1,0,0,0,0,0,0,0,0,0,0,2,0,0,3,0,0,2,0,0,8,0,0,5,11,1,0,12,0,0,0,8,0]},worms:[{color:16739179,cells:[8,7,6],tracks:[0,0,0],cocoon:33,home:!1},{color:2282478,cells:[22,16,10],tracks:[0,0,0],cocoon:35,home:!1},{color:16498468,cells:[31,25,19],tracks:[0,0,0],cocoon:32,home:!1},{color:9363002,cells:[12,18,24],tracks:[0,0,0],cocoon:4,home:!1},{color:12031231,cells:[21,15,9],tracks:[0,0,0],cocoon:2,home:!1}],moveBudget:35,minMoves:22,rocks:[]}},{name:"Thicket 4",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,1,2,3,0,0,0,0,0,0,2,0,8,1,0,0,7,0,0,0,0,0,0,11,1,8,0,0,3,0,12]},worms:[{color:16739179,cells:[10,16,22],tracks:[0,0,0],cocoon:19,home:!1},{color:2282478,cells:[27,26,25],tracks:[0,0,0],cocoon:34,home:!1},{color:16498468,cells:[2,1,0],tracks:[0,0,0],cocoon:23,home:!1},{color:9363002,cells:[14,13,12],tracks:[0,0,0],cocoon:9,home:!1},{color:12031231,cells:[5,4,3],tracks:[0,0,0],cocoon:11,home:!1}],moveBudget:35,minMoves:22,rocks:[]}},{name:"Thicket 5",level:{grid:{W:6,H:6,terrain:[0,0,1,0,11,0,0,0,0,0,0,1,8,0,2,0,3,3,0,1,7,0,0,0,0,2,8,0,0,0,0,12,0,0,0,0]},worms:[{color:16739179,cells:[27,21,15],tracks:[0,0,0],cocoon:3,home:!1},{color:2282478,cells:[13,7,1],tracks:[0,0,0],cocoon:29,home:!1},{color:16498468,cells:[33,34,35],tracks:[0,0,0],cocoon:28,home:!1},{color:9363002,cells:[8,9,10],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[30,24,18],tracks:[0,0,0],cocoon:32,home:!1}],moveBudget:35,minMoves:22,rocks:[22]}},{name:"Thicket 6",level:{grid:{W:6,H:6,terrain:[11,0,0,0,0,0,1,0,2,0,0,3,1,0,0,4,0,3,0,0,0,0,2,0,0,0,0,0,0,0,0,0,12,1,8,8]},worms:[{color:16739179,cells:[21,20,19],tracks:[0,0,0],cocoon:23,home:!1},{color:2282478,cells:[3,2,1],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[18,24,30],tracks:[0,0,0],cocoon:31,home:!1},{color:9363002,cells:[27,28,29],tracks:[0,0,0],cocoon:26,home:!1},{color:12031231,cells:[16,10,4],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:35,minMoves:22,rocks:[7,13]}},{name:"Thicket 7",level:{grid:{W:6,H:6,terrain:[0,0,0,1,0,0,0,0,3,11,8,0,0,0,0,2,0,0,8,2,0,12,0,3,0,7,0,0,1,0,1,0,0,0,0,0]},worms:[{color:16739179,cells:[14,20,26],tracks:[0,0,0],cocoon:22,home:!1},{color:2282478,cells:[33,34,35],tracks:[0,0,0],cocoon:27,home:!1},{color:16498468,cells:[13,7,1],tracks:[0,0,0],cocoon:2,home:!1},{color:9363002,cells:[5,11,17],tracks:[0,0,0],cocoon:24,home:!1},{color:12031231,cells:[12,6,0],tracks:[0,0,0],cocoon:31,home:!1}],moveBudget:38,minMoves:24,rocks:[16]}},{name:"Thicket 8",level:{grid:{W:6,H:6,terrain:[0,0,0,11,0,0,3,12,0,0,0,8,0,1,0,2,0,1,0,3,2,0,0,0,0,8,0,4,1,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[32,33,34],tracks:[0,0,0],cocoon:31,home:!1},{color:2282478,cells:[10,9,8],tracks:[0,0,0],cocoon:35,home:!1},{color:16498468,cells:[24,18,12],tracks:[0,0,0],cocoon:26,home:!1},{color:9363002,cells:[21,22,23],tracks:[0,0,0],cocoon:5,home:!1},{color:12031231,cells:[2,1,0],tracks:[0,0,0],cocoon:16,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Thicket 9",level:{grid:{W:6,H:6,terrain:[0,0,0,8,0,1,0,4,11,0,2,0,0,1,0,2,12,0,0,0,0,3,0,1,0,0,0,0,8,3,0,0,0,0,0,0]},worms:[{color:16739179,cells:[33,34,35],tracks:[0,0,0],cocoon:22,home:!1},{color:2282478,cells:[18,19,20],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[27,26,25],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[0,6,12],tracks:[0,0,0],cocoon:2,home:!1},{color:12031231,cells:[32,31,30],tracks:[0,0,0],cocoon:17,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Thicket 10",level:{grid:{W:6,H:6,terrain:[0,0,0,0,1,8,3,0,2,0,0,0,0,0,1,0,2,0,0,0,12,0,3,0,0,0,7,0,11,0,0,8,0,1,0,0]},worms:[{color:16739179,cells:[3,2,1],tracks:[0,0,0],cocoon:9,home:!1},{color:2282478,cells:[11,17,23],tracks:[0,0,0],cocoon:7,home:!1},{color:16498468,cells:[13,19,25],tracks:[0,0,0],cocoon:32,home:!1},{color:9363002,cells:[15,21,27],tracks:[0,0,0],cocoon:35,home:!1},{color:12031231,cells:[24,18,12],tracks:[0,0,0],cocoon:30,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Thicket 11",level:{grid:{W:6,H:6,terrain:[0,0,0,0,1,1,0,0,0,0,0,0,8,6,2,0,2,0,0,0,0,3,0,0,11,3,0,0,0,0,0,12,0,1,0,8]},worms:[{color:16739179,cells:[29,28,27],tracks:[0,0,0],cocoon:15,home:!1},{color:2282478,cells:[8,9,10],tracks:[0,0,0],cocoon:26,home:!1},{color:16498468,cells:[20,19,18],tracks:[0,0,0],cocoon:34,home:!1},{color:9363002,cells:[3,2,1],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[11,17,23],tracks:[0,0,0],cocoon:7,home:!1}],moveBudget:38,minMoves:24,rocks:[22]}},{name:"Thicket 12",level:{grid:{W:6,H:6,terrain:[8,0,0,1,0,1,12,0,2,0,0,0,1,0,7,0,0,0,0,0,0,0,2,0,0,0,8,0,0,0,3,0,0,0,11,3]},worms:[{color:16739179,cells:[20,19,18],tracks:[0,0,0],cocoon:29,home:!1},{color:2282478,cells:[33,27,21],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[9,10,11],tracks:[0,0,0],cocoon:25,home:!1},{color:9363002,cells:[13,7,1],tracks:[0,0,0],cocoon:32,home:!1},{color:12031231,cells:[15,16,17],tracks:[0,0,0],cocoon:23,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Thicket 13",level:{grid:{W:6,H:6,terrain:[0,0,1,0,0,0,0,0,0,0,1,0,0,3,2,0,2,0,1,0,8,0,0,0,11,5,0,0,0,0,12,0,8,0,0,3]},worms:[{color:16739179,cells:[15,21,27],tracks:[0,0,0],cocoon:12,home:!1},{color:2282478,cells:[5,4,3],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[8,7,6],tracks:[0,0,0],cocoon:33,home:!1},{color:9363002,cells:[29,23,17],tracks:[0,0,0],cocoon:19,home:!1},{color:12031231,cells:[22,28,34],tracks:[0,0,0],cocoon:31,home:!1}],moveBudget:38,minMoves:24,rocks:[26]}},{name:"Thicket 14",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,0,0,0,4,0,1,0,0,2,0,0,0,8,0,8,2,3,12,1,0,0,0,0,0,0,1,11,0,0,3]},worms:[{color:16739179,cells:[27,26,25],tracks:[0,0,0],cocoon:29,home:!1},{color:2282478,cells:[0,1,2],tracks:[0,0,0],cocoon:6,home:!1},{color:16498468,cells:[17,16,15],tracks:[0,0,0],cocoon:10,home:!1},{color:9363002,cells:[3,4,5],tracks:[0,0,0],cocoon:12,home:!1},{color:12031231,cells:[19,13,7],tracks:[0,0,0],cocoon:33,home:!1}],moveBudget:40,minMoves:25,rocks:[28]}},{name:"Thicket 15",level:{grid:{W:6,H:6,terrain:[1,1,3,0,0,0,0,0,6,0,0,0,0,0,11,0,2,0,0,0,2,8,3,0,0,0,0,0,0,0,0,0,1,8,0,12]},worms:[{color:16739179,cells:[27,26,25],tracks:[0,0,0],cocoon:31,home:!1},{color:2282478,cells:[18,24,30],tracks:[0,0,0],cocoon:34,home:!1},{color:16498468,cells:[19,13,7],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[11,10,9],tracks:[0,0,0],cocoon:17,home:!1},{color:12031231,cells:[3,4,5],tracks:[0,0,0],cocoon:12,home:!1}],moveBudget:40,minMoves:25,rocks:[15,28]}},{name:"Thicket 16",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,0,6,0,0,11,0,0,12,2,2,0,0,8,0,1,0,3,0,1,8,0,0,0,1,0,0,0,0,0,3]},worms:[{color:16739179,cells:[12,6,0],tracks:[0,0,0],cocoon:1,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:8,home:!1},{color:16498468,cells:[26,27,28],tracks:[0,0,0],cocoon:9,home:!1},{color:9363002,cells:[33,32,31],tracks:[0,0,0],cocoon:34,home:!1},{color:12031231,cells:[23,17,11],tracks:[0,0,0],cocoon:19,home:!1}],moveBudget:40,minMoves:25,rocks:[16]}},{name:"Thicket 17",level:{grid:{W:6,H:6,terrain:[11,0,0,8,0,0,0,2,4,1,0,0,0,0,0,0,12,0,0,0,3,1,2,0,0,8,0,0,0,1,3,0,0,0,0,0]},worms:[{color:16739179,cells:[18,12,6],tracks:[0,0,0],cocoon:19,home:!1},{color:2282478,cells:[17,11,5],tracks:[0,0,0],cocoon:24,home:!1},{color:16498468,cells:[33,32,31],tracks:[0,0,0],cocoon:1,home:!1},{color:9363002,cells:[15,14,13],tracks:[0,0,0],cocoon:10,home:!1},{color:12031231,cells:[26,27,28],tracks:[0,0,0],cocoon:2,home:!1}],moveBudget:40,minMoves:25,rocks:[]}},{name:"Thicket 18",level:{grid:{W:6,H:6,terrain:[0,0,0,0,1,0,11,0,7,2,0,8,0,0,0,0,0,8,0,0,0,2,0,0,12,0,0,0,3,3,1,1,0,0,0,0]},worms:[{color:16739179,cells:[18,19,20],tracks:[0,0,0],cocoon:23,home:!1},{color:2282478,cells:[13,7,1],tracks:[0,0,0],cocoon:12,home:!1},{color:16498468,cells:[22,16,10],tracks:[0,0,0],cocoon:35,home:!1},{color:9363002,cells:[32,33,34],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[27,26,25],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:40,minMoves:25,rocks:[]}},{name:"Thicket 19",level:{grid:{W:6,H:6,terrain:[12,0,0,0,8,0,1,0,0,8,2,0,11,0,0,0,1,0,3,0,2,0,5,0,0,0,0,0,0,1,3,0,0,0,0,0]},worms:[{color:16739179,cells:[31,32,33],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[15,21,27],tracks:[0,0,0],cocoon:24,home:!1},{color:16498468,cells:[11,17,23],tracks:[0,0,0],cocoon:5,home:!1},{color:9363002,cells:[3,2,1],tracks:[0,0,0],cocoon:28,home:!1},{color:12031231,cells:[13,19,25],tracks:[0,0,0],cocoon:26,home:!1}],moveBudget:41,minMoves:26,rocks:[14,8]}},{name:"Thicket 20",level:{grid:{W:6,H:6,terrain:[0,1,0,0,0,0,0,0,2,0,0,0,12,2,3,0,0,0,11,0,0,1,0,0,0,5,0,1,0,0,8,8,0,3,0,0]},worms:[{color:16739179,cells:[9,10,11],tracks:[0,0,0],cocoon:0,home:!1},{color:2282478,cells:[17,16,15],tracks:[0,0,0],cocoon:5,home:!1},{color:16498468,cells:[20,26,32],tracks:[0,0,0],cocoon:19,home:!1},{color:9363002,cells:[4,3,2],tracks:[0,0,0],cocoon:7,home:!1},{color:12031231,cells:[23,29,35],tracks:[0,0,0],cocoon:22,home:!1}],moveBudget:41,minMoves:26,rocks:[28]}},{name:"Thicket 21",level:{grid:{W:6,H:6,terrain:[0,0,12,0,3,0,1,4,0,0,0,0,0,2,0,0,1,0,0,3,2,0,0,0,0,0,8,0,11,0,0,8,0,0,1,0]},worms:[{color:16739179,cells:[18,24,30],tracks:[0,0,0],cocoon:33,home:!1},{color:2282478,cells:[23,29,35],tracks:[0,0,0],cocoon:12,home:!1},{color:16498468,cells:[8,9,10],tracks:[0,0,0],cocoon:1,home:!1},{color:9363002,cells:[5,11,17],tracks:[0,0,0],cocoon:25,home:!1},{color:12031231,cells:[27,21,15],tracks:[0,0,0],cocoon:22,home:!1}],moveBudget:41,minMoves:26,rocks:[]}},{name:"Thicket 22",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,0,8,2,3,0,1,1,0,12,0,4,0,0,0,3,0,0,11,1,8,2,0,0,0,0,0,0,0,0,0]},worms:[{color:16739179,cells:[3,4,5],tracks:[0,0,0],cocoon:6,home:!1},{color:2282478,cells:[31,32,33],tracks:[0,0,0],cocoon:29,home:!1},{color:16498468,cells:[15,21,27],tracks:[0,0,0],cocoon:19,home:!1},{color:9363002,cells:[2,1,0],tracks:[0,0,0],cocoon:17,home:!1},{color:12031231,cells:[34,28,22],tracks:[0,0,0],cocoon:13,home:!1}],moveBudget:41,minMoves:26,rocks:[]}},{name:"Thicket 23",level:{grid:{W:6,H:6,terrain:[8,0,0,0,0,0,0,0,0,3,1,0,3,1,0,2,0,8,0,2,0,11,1,0,0,7,0,0,0,0,12,0,0,0,0,0]},worms:[{color:16739179,cells:[3,4,5],tracks:[0,0,0],cocoon:18,home:!1},{color:2282478,cells:[6,7,8],tracks:[0,0,0],cocoon:1,home:!1},{color:16498468,cells:[26,27,28],tracks:[0,0,0],cocoon:16,home:!1},{color:9363002,cells:[32,33,34],tracks:[0,0,0],cocoon:2,home:!1},{color:12031231,cells:[35,29,23],tracks:[0,0,0],cocoon:24,home:!1}],moveBudget:41,minMoves:26,rocks:[20]}},{name:"Thicket 24",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,11,8,2,3,0,0,0,0,0,0,0,4,0,12,0,1,1,0,0,0,8,1,0,2,0,0,3,0,0,0,0]},worms:[{color:16739179,cells:[12,13,14],tracks:[0,0,0],cocoon:15,home:!1},{color:2282478,cells:[3,2,1],tracks:[0,0,0],cocoon:0,home:!1},{color:16498468,cells:[11,10,9],tracks:[0,0,0],cocoon:4,home:!1},{color:9363002,cells:[17,23,29],tracks:[0,0,0],cocoon:19,home:!1},{color:12031231,cells:[33,34,35],tracks:[0,0,0],cocoon:30,home:!1}],moveBudget:41,minMoves:26,rocks:[]}},{name:"Keystone 1",level:{grid:{W:6,H:6,terrain:[0,0,0,3,0,1,0,0,2,0,0,0,0,0,0,8,0,1,1,2,0,0,12,0,3,4,0,0,0,1,0,8,0,0,0,11]},worms:[{color:16739179,cells:[0,6,12],tracks:[0,0,0],cocoon:27,home:!1},{color:2282478,cells:[1,7,13],tracks:[0,0,0],cocoon:21,home:!1},{color:16498468,cells:[32,33,34],tracks:[0,0,0],cocoon:30,home:!1},{color:9363002,cells:[9,10,11],tracks:[0,0,0],cocoon:4,home:!1},{color:12031231,cells:[14,20,26],tracks:[0,0,0],cocoon:16,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Keystone 2",level:{grid:{W:6,H:6,terrain:[3,1,0,0,0,0,0,0,2,0,8,1,1,0,12,0,0,0,1,0,3,0,0,0,0,8,2,0,4,0,0,0,0,0,11,0]},worms:[{color:16739179,cells:[31,32,33],tracks:[0,0,0],cocoon:27,home:!1},{color:2282478,cells:[2,3,4],tracks:[0,0,0],cocoon:35,home:!1},{color:16498468,cells:[9,15,21],tracks:[0,0,0],cocoon:6,home:!1},{color:9363002,cells:[19,13,7],tracks:[0,0,0],cocoon:30,home:!1},{color:12031231,cells:[17,23,29],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:38,minMoves:24,rocks:[16]}},{name:"Keystone 3",level:{grid:{W:6,H:6,terrain:[1,0,0,1,0,0,3,0,1,0,0,0,0,0,5,0,2,0,0,8,0,0,0,0,1,0,0,0,2,0,8,12,0,11,3,0]},worms:[{color:16739179,cells:[1,7,13],tracks:[0,0,0],cocoon:2,home:!1},{color:2282478,cells:[35,29,23],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[9,15,21],tracks:[0,0,0],cocoon:12,home:!1},{color:9363002,cells:[17,11,5],tracks:[0,0,0],cocoon:20,home:!1},{color:12031231,cells:[25,26,27],tracks:[0,0,0],cocoon:18,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Keystone 4",level:{grid:{W:6,H:6,terrain:[0,0,0,3,1,0,0,0,0,0,0,8,0,0,0,1,0,0,3,6,2,12,0,0,0,2,11,8,0,0,1,1,0,0,0,0]},worms:[{color:16739179,cells:[13,7,1],tracks:[0,0,0],cocoon:24,home:!1},{color:2282478,cells:[34,28,22],tracks:[0,0,0],cocoon:33,home:!1},{color:16498468,cells:[8,9,10],tracks:[0,0,0],cocoon:2,home:!1},{color:9363002,cells:[29,23,17],tracks:[0,0,0],cocoon:14,home:!1},{color:12031231,cells:[12,6,0],tracks:[0,0,0],cocoon:35,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Keystone 5",level:{grid:{W:6,H:6,terrain:[1,0,0,0,0,0,0,0,0,0,0,0,3,1,1,2,3,0,0,0,0,0,2,12,8,0,6,1,0,0,0,8,0,0,0,11]},worms:[{color:16739179,cells:[10,9,8],tracks:[0,0,0],cocoon:28,home:!1},{color:2282478,cells:[17,11,5],tracks:[0,0,0],cocoon:18,home:!1},{color:16498468,cells:[19,20,21],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[32,33,34],tracks:[0,0,0],cocoon:30,home:!1},{color:12031231,cells:[3,2,1],tracks:[0,0,0],cocoon:6,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Keystone 6",level:{grid:{W:6,H:6,terrain:[3,0,12,1,0,0,1,0,0,0,0,0,0,4,0,0,2,0,0,8,0,0,8,0,0,2,1,0,3,0,0,0,0,11,1,0]},worms:[{color:16739179,cells:[9,10,11],tracks:[0,0,0],cocoon:17,home:!1},{color:2282478,cells:[30,24,18],tracks:[0,0,0],cocoon:32,home:!1},{color:16498468,cells:[20,14,8],tracks:[0,0,0],cocoon:7,home:!1},{color:9363002,cells:[23,29,35],tracks:[0,0,0],cocoon:4,home:!1},{color:12031231,cells:[27,21,15],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:38,minMoves:24,rocks:[]}},{name:"Keystone 7",level:{grid:{W:6,H:6,terrain:[0,0,0,0,1,1,0,0,0,2,0,3,0,2,0,0,0,0,0,0,1,0,0,11,0,0,0,0,4,0,8,12,0,8,3,1]},worms:[{color:16739179,cells:[10,16,22],tracks:[0,0,0],cocoon:26,home:!1},{color:2282478,cells:[6,7,8],tracks:[0,0,0],cocoon:17,home:!1},{color:16498468,cells:[15,21,27],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[24,18,12],tracks:[0,0,0],cocoon:32,home:!1},{color:12031231,cells:[1,2,3],tracks:[0,0,0],cocoon:25,home:!1}],moveBudget:40,minMoves:25,rocks:[]}},{name:"Keystone 8",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,0,8,1,4,2,8,0,0,0,0,2,0,0,1,0,3,0,0,1,3,11,0,0,0,0,1,0,0,0,12]},worms:[{color:16739179,cells:[22,28,34],tracks:[0,0,0],cocoon:4,home:!1},{color:2282478,cells:[1,2,3],tracks:[0,0,0],cocoon:33,home:!1},{color:16498468,cells:[13,14,15],tracks:[0,0,0],cocoon:20,home:!1},{color:9363002,cells:[29,23,17],tracks:[0,0,0],cocoon:27,home:!1},{color:12031231,cells:[12,6,0],tracks:[0,0,0],cocoon:18,home:!1}],moveBudget:40,minMoves:25,rocks:[]}},{name:"Keystone 9",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,1,8,2,0,0,0,0,0,0,0,7,3,0,1,0,0,2,0,0,0,8,3,12,0,1,0,0,0,1,11]},worms:[{color:16739179,cells:[13,14,15],tracks:[0,0,0],cocoon:21,home:!1},{color:2282478,cells:[31,32,33],tracks:[0,0,0],cocoon:25,home:!1},{color:16498468,cells:[3,2,1],tracks:[0,0,0],cocoon:29,home:!1},{color:9363002,cells:[12,18,24],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[9,10,11],tracks:[0,0,0],cocoon:5,home:!1}],moveBudget:40,minMoves:25,rocks:[20]}},{name:"Keystone 10",level:{grid:{W:6,H:6,terrain:[0,1,3,1,0,8,0,0,0,4,0,0,3,0,0,1,0,0,11,12,2,0,0,0,0,2,0,0,0,0,1,0,0,0,0,8]},worms:[{color:16739179,cells:[22,16,10],tracks:[0,0,0],cocoon:31,home:!1},{color:2282478,cells:[32,33,34],tracks:[0,0,0],cocoon:24,home:!1},{color:16498468,cells:[17,23,29],tracks:[0,0,0],cocoon:0,home:!1},{color:9363002,cells:[26,27,28],tracks:[0,0,0],cocoon:4,home:!1},{color:12031231,cells:[8,7,6],tracks:[0,0,0],cocoon:13,home:!1}],moveBudget:40,minMoves:25,rocks:[]}},{name:"Keystone 11",level:{grid:{W:6,H:6,terrain:[3,0,3,0,0,1,0,0,0,0,0,0,0,4,0,2,0,0,0,0,0,11,0,0,0,2,0,0,8,8,1,0,1,12,1,0]},worms:[{color:16739179,cells:[24,18,12],tracks:[0,0,0],cocoon:3,home:!1},{color:2282478,cells:[22,16,10],tracks:[0,0,0],cocoon:4,home:!1},{color:16498468,cells:[11,17,23],tracks:[0,0,0],cocoon:19,home:!1},{color:9363002,cells:[7,8,9],tracks:[0,0,0],cocoon:1,home:!1},{color:12031231,cells:[26,20,14],tracks:[0,0,0],cocoon:35,home:!1}],moveBudget:41,minMoves:26,rocks:[27]}},{name:"Keystone 12",level:{grid:{W:6,H:6,terrain:[3,0,0,0,11,0,1,8,0,1,2,0,12,0,0,3,2,0,0,0,0,0,0,0,0,1,8,6,0,1,0,0,0,0,0,0]},worms:[{color:16739179,cells:[33,32,31],tracks:[0,0,0],cocoon:35,home:!1},{color:2282478,cells:[22,21,20],tracks:[0,0,0],cocoon:19,home:!1},{color:16498468,cells:[17,11,5],tracks:[0,0,0],cocoon:28,home:!1},{color:9363002,cells:[2,8,14],tracks:[0,0,0],cocoon:1,home:!1},{color:12031231,cells:[30,24,18],tracks:[0,0,0],cocoon:23,home:!1}],moveBudget:43,minMoves:27,rocks:[13]}},{name:"Keystone 13",level:{grid:{W:6,H:6,terrain:[0,0,0,3,0,0,1,0,0,1,0,0,0,0,2,0,0,0,8,11,8,0,0,0,0,2,0,1,5,1,0,12,0,0,0,3]},worms:[{color:16739179,cells:[17,11,5],tracks:[0,0,0],cocoon:12,home:!1},{color:2282478,cells:[21,22,23],tracks:[0,0,0],cocoon:8,home:!1},{color:16498468,cells:[13,7,1],tracks:[0,0,0],cocoon:24,home:!1},{color:9363002,cells:[16,10,4],tracks:[0,0,0],cocoon:30,home:!1},{color:12031231,cells:[32,33,34],tracks:[0,0,0],cocoon:0,home:!1}],moveBudget:43,minMoves:27,rocks:[26]}},{name:"Keystone 14",level:{grid:{W:6,H:6,terrain:[0,0,0,8,0,0,0,0,1,0,0,0,0,0,0,2,11,0,0,0,3,2,1,1,0,8,6,0,0,0,0,12,1,3,0,0]},worms:[{color:16739179,cells:[11,10,9],tracks:[0,0,0],cocoon:17,home:!1},{color:2282478,cells:[0,6,12],tracks:[0,0,0],cocoon:19,home:!1},{color:16498468,cells:[27,28,29],tracks:[0,0,0],cocoon:5,home:!1},{color:9363002,cells:[18,24,30],tracks:[0,0,0],cocoon:34,home:!1},{color:12031231,cells:[13,7,1],tracks:[0,0,0],cocoon:2,home:!1}],moveBudget:43,minMoves:27,rocks:[]}},{name:"Keystone 15",level:{grid:{W:6,H:6,terrain:[1,0,0,0,0,0,8,0,0,7,0,0,1,0,0,2,12,0,1,3,0,3,2,0,0,0,0,0,8,0,0,0,0,0,11,1]},worms:[{color:16739179,cells:[26,25,24],tracks:[0,0,0],cocoon:29,home:!1},{color:2282478,cells:[30,31,32],tracks:[0,0,0],cocoon:13,home:!1},{color:16498468,cells:[23,17,11],tracks:[0,0,0],cocoon:7,home:!1},{color:9363002,cells:[4,3,2],tracks:[0,0,0],cocoon:10,home:!1},{color:12031231,cells:[8,14,20],tracks:[0,0,0],cocoon:33,home:!1}],moveBudget:44,minMoves:28,rocks:[27]}},{name:"Keystone 16",level:{grid:{W:6,H:6,terrain:[0,8,0,0,0,0,0,2,0,0,2,0,0,1,8,0,0,0,1,11,0,3,0,0,0,12,0,6,0,0,3,1,0,0,1,0]},worms:[{color:16739179,cells:[0,6,12],tracks:[0,0,0],cocoon:2,home:!1},{color:2282478,cells:[23,29,35],tracks:[0,0,0],cocoon:9,home:!1},{color:16498468,cells:[5,11,17],tracks:[0,0,0],cocoon:33,home:!1},{color:9363002,cells:[28,22,16],tracks:[0,0,0],cocoon:15,home:!1},{color:12031231,cells:[20,26,32],tracks:[0,0,0],cocoon:3,home:!1}],moveBudget:46,minMoves:29,rocks:[8]}},{name:"Keystone 17",level:{grid:{W:6,H:6,terrain:[0,0,0,3,0,3,0,0,0,1,0,8,12,0,1,0,0,0,0,1,0,2,0,1,0,0,4,0,2,0,0,11,8,0,0,0]},worms:[{color:16739179,cells:[18,24,30],tracks:[0,0,0],cocoon:13,home:!1},{color:2282478,cells:[2,1,0],tracks:[0,0,0],cocoon:20,home:!1},{color:16498468,cells:[22,16,10],tracks:[0,0,0],cocoon:25,home:!1},{color:9363002,cells:[6,7,8],tracks:[0,0,0],cocoon:17,home:!1},{color:12031231,cells:[35,34,33],tracks:[0,0,0],cocoon:15,home:!1}],moveBudget:46,minMoves:29,rocks:[]}},{name:"Keystone 18",level:{grid:{W:6,H:6,terrain:[0,0,0,0,0,0,0,0,0,3,0,1,8,0,2,3,8,0,0,0,0,0,0,1,0,0,1,2,4,11,0,0,0,12,0,1]},worms:[{color:16739179,cells:[30,24,18],tracks:[0,0,0],cocoon:5,home:!1},{color:2282478,cells:[13,19,25],tracks:[0,0,0],cocoon:10,home:!1},{color:16498468,cells:[8,7,6],tracks:[0,0,0],cocoon:32,home:!1},{color:9363002,cells:[2,3,4],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[20,21,22],tracks:[0,0,0],cocoon:17,home:!1}],moveBudget:47,minMoves:30,rocks:[]}},{name:"Keystone 19",level:{grid:{W:6,H:6,terrain:[0,1,8,0,0,0,0,1,0,0,0,0,0,1,11,2,2,0,0,0,0,0,0,0,12,5,0,0,3,0,0,0,1,8,3,0]},worms:[{color:16739179,cells:[18,12,6],tracks:[0,0,0],cocoon:31,home:!1},{color:2282478,cells:[20,21,22],tracks:[0,0,0],cocoon:35,home:!1},{color:16498468,cells:[11,17,23],tracks:[0,0,0],cocoon:0,home:!1},{color:9363002,cells:[10,9,8],tracks:[0,0,0],cocoon:27,home:!1},{color:12031231,cells:[3,4,5],tracks:[0,0,0],cocoon:19,home:!1}],moveBudget:49,minMoves:31,rocks:[]}},{name:"Keystone 20",level:{grid:{W:6,H:6,terrain:[0,0,1,0,3,0,1,8,0,0,0,12,0,0,8,2,0,1,0,0,3,2,0,0,0,0,6,0,0,0,0,0,0,0,11,1]},worms:[{color:16739179,cells:[18,24,30],tracks:[0,0,0],cocoon:29,home:!1},{color:2282478,cells:[13,19,25],tracks:[0,0,0],cocoon:5,home:!1},{color:16498468,cells:[16,22,28],tracks:[0,0,0],cocoon:27,home:!1},{color:9363002,cells:[31,32,33],tracks:[0,0,0],cocoon:0,home:!1},{color:12031231,cells:[8,9,10],tracks:[0,0,0],cocoon:23,home:!1}],moveBudget:49,minMoves:31,rocks:[]}},{name:"Keystone 21",level:{grid:{W:6,H:6,terrain:[0,3,8,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,6,0,1,0,8,2,1,0,12,3,11,0,0,1,1]},worms:[{color:16739179,cells:[10,9,8],tracks:[0,0,0],cocoon:7,home:!1},{color:2282478,cells:[3,4,5],tracks:[0,0,0],cocoon:24,home:!1},{color:16498468,cells:[0,6,12],tracks:[0,0,0],cocoon:22,home:!1},{color:9363002,cells:[15,16,17],tracks:[0,0,0],cocoon:32,home:!1},{color:12031231,cells:[20,19,18],tracks:[0,0,0],cocoon:11,home:!1}],moveBudget:49,minMoves:31,rocks:[]}},{name:"Keystone 22",level:{grid:{W:6,H:6,terrain:[1,0,0,8,0,0,0,0,3,1,0,0,0,0,0,3,0,0,0,2,7,0,0,0,0,1,0,2,12,1,8,0,0,0,0,11]},worms:[{color:16739179,cells:[12,13,14],tracks:[0,0,0],cocoon:6,home:!1},{color:2282478,cells:[33,32,31],tracks:[0,0,0],cocoon:7,home:!1},{color:16498468,cells:[21,22,23],tracks:[0,0,0],cocoon:2,home:!1},{color:9363002,cells:[17,11,5],tracks:[0,0,0],cocoon:18,home:!1},{color:12031231,cells:[16,10,4],tracks:[0,0,0],cocoon:24,home:!1}],moveBudget:50,minMoves:32,rocks:[]}},{name:"Keystone 23",level:{grid:{W:6,H:6,terrain:[0,0,0,0,3,8,0,2,2,0,1,0,0,0,1,0,0,0,3,0,0,0,0,8,0,7,11,0,0,12,1,1,0,0,0,0]},worms:[{color:16739179,cells:[1,2,3],tracks:[0,0,0],cocoon:35,home:!1},{color:2282478,cells:[16,22,28],tracks:[0,0,0],cocoon:24,home:!1},{color:16498468,cells:[34,33,32],tracks:[0,0,0],cocoon:27,home:!1},{color:9363002,cells:[21,15,9],tracks:[0,0,0],cocoon:19,home:!1},{color:12031231,cells:[12,6,0],tracks:[0,0,0],cocoon:17,home:!1}],moveBudget:53,minMoves:34,rocks:[]}},{name:"Keystone 24",level:{grid:{W:6,H:6,terrain:[0,3,1,11,0,0,0,0,0,2,0,0,3,12,8,0,0,0,0,1,6,1,0,0,0,0,2,0,0,1,0,0,8,0,0,0]},worms:[{color:16739179,cells:[5,11,17],tracks:[0,0,0],cocoon:23,home:!1},{color:2282478,cells:[22,28,34],tracks:[0,0,0],cocoon:31,home:!1},{color:16498468,cells:[8,7,6],tracks:[0,0,0],cocoon:0,home:!1},{color:9363002,cells:[18,24,30],tracks:[0,0,0],cocoon:25,home:!1},{color:12031231,cells:[4,10,16],tracks:[0,0,0],cocoon:33,home:!1}],moveBudget:79,minMoves:51,rocks:[15]}}],Be=1.7,ad=.09,il=.18,Ft=ad+il,cd=.9,ld=cd+il,Zh=ld-Ft;function gt(i,e,t){const n=gr(i,e),s=vr(i,e);return new I((n-(i.W-1)/2)*Be,t,(s-(i.H-1)/2)*Be)}function X_(i){return i===1?ld:Ft}const Qe=.38,Rc=.88,jh=Qe*(1.5*1.05*Rc-1);class q_{constructor(e,t=Xn(Ks)){this.group=new Ot,this.nodes=[],this.beadCount=0,this.beadGeo=new Dt(1,10,8),this.legCount=0,this.legGeo=new Dt(1,10,8),this.segs=0,this.dummy=new Mt,this.heading=0,this.headingInit=!1,this.strainDir=new I,this.strainAmt=0,this.strainEnd=0,this.jt=0,this.tmpA=new I,this.tmpB=new I,this.tmpC=new I,this.wavePhase=0,this.wiggle=0,this.pts=[],this.idleClock=0,this.eyes=[],this.antennae=[],this.eyePhase=Math.random()*6,this.blinkEvery=3.2+Math.random()*2.4,this.burrowing=!1,this.burrowT=0,this.burrowTarget=new I,this.burrowEnd=0,this.burrowFwdX=1,this.burrowFwdZ=0,this.sealed=!1,this.scratch=new I,this.headMats=[],this.beadScale=t.beadScale;const n=new qe(e),s={h:0,s:0,l:0};n.getHSL(s),n.setHSL(s.h,Math.min(1,s.s*1.22),Math.min(.95,s.l*1.08));const o=new qe(16765500);this.mat=new ms({color:n,roughness:t.roughness,metalness:t.metalness,emissive:n,emissiveIntensity:t.emissiveIntensity+.13,clearcoat:.6,clearcoatRoughness:.32});const r=n.clone();{const v={h:0,s:0,l:0};r.getHSL(v),r.setHSL(v.h+(.14-v.h)*.14,Math.min(1,v.s),Math.min(.9,v.l+.07))}const a=n.clone();{const v={h:0,s:0,l:0};a.getHSL(v),a.setHSL(v.h,Math.min(1,v.s*1.02),v.l*.9)}const c=new qe(16245322);this.mat.onBeforeCompile=v=>{v.uniforms.uDark={value:a},v.uniforms.uLight={value:r},v.uniforms.uSpot={value:c},v.uniforms.uSegs={value:this.segs||5},this.uSegsUniform=v.uniforms.uSegs,v.vertexShader=v.vertexShader.replace("#include <common>",`#include <common>
attribute float aSeg;
varying float vTopness;
varying float vSeg;
varying vec3 vWorld;`).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
  vTopness = objectNormal.y;`).replace("#include <begin_vertex>",`#include <begin_vertex>
  vSeg = aSeg;`).replace("#include <project_vertex>",`#include <project_vertex>
  vWorld = mvPosition.xyz;`),v.fragmentShader=v.fragmentShader.replace("#include <common>",`#include <common>
uniform vec3 uDark;
uniform vec3 uLight;
uniform vec3 uSpot;
uniform float uSegs;
varying float vTopness;
varying float vSeg;
varying vec3 vWorld;`).replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
  { float F = 26.0;
    vec3 g = vec3(
      cos(vWorld.x*F)*sin(vWorld.y*F)*sin(vWorld.z*F),
      sin(vWorld.x*F)*cos(vWorld.y*F)*sin(vWorld.z*F),
      sin(vWorld.x*F)*sin(vWorld.y*F)*cos(vWorld.z*F));
    normal = normalize(normal + g * 0.055); }
`).replace("#include <color_fragment>",`#include <color_fragment>
  diffuseColor.rgb = mix(uDark, uLight, smoothstep(-0.9, 0.9, vTopness));
  float wave = cos(vSeg * uSegs * 6.2831853);
  float groove = smoothstep(0.05, 0.95, -wave);
  diffuseColor.rgb *= (1.0 - 0.14 * groove);
  float grain = sin(vWorld.x*31.0)*sin(vWorld.y*31.0)*sin(vWorld.z*31.0);
  diffuseColor.rgb *= (1.0 - 0.025 * (0.5 + 0.5 * grain));
`)},this.accentMat=new ms({color:o,roughness:.42,emissive:o,emissiveIntensity:.12,clearcoat:.5}),this.headMat=new ms({color:n,roughness:Math.max(t.roughness,.62),metalness:t.metalness,emissive:n,emissiveIntensity:t.emissiveIntensity+.06,clearcoat:0,clearcoatRoughness:.5}),this.headMat.onBeforeCompile=v=>{v.uniforms.uDark={value:a},v.uniforms.uLight={value:r},v.vertexShader=v.vertexShader.replace("#include <common>",`#include <common>
varying float vTopness;
varying vec3 vLocal;`).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
  vTopness = objectNormal.y;`).replace("#include <begin_vertex>",`#include <begin_vertex>
  vLocal = position;`),v.fragmentShader=v.fragmentShader.replace("#include <common>",`#include <common>
uniform vec3 uDark;
uniform vec3 uLight;
varying float vTopness;
varying vec3 vLocal;`).replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
  { float F = 24.0;
    vec3 g = vec3(
      cos(vLocal.x*F)*sin(vLocal.y*F)*sin(vLocal.z*F),
      sin(vLocal.x*F)*cos(vLocal.y*F)*sin(vLocal.z*F),
      sin(vLocal.x*F)*sin(vLocal.y*F)*cos(vLocal.z*F));
    normal = normalize(normal + g * 0.045); }
`).replace("#include <color_fragment>",`#include <color_fragment>
  diffuseColor.rgb = mix(uDark, uLight, smoothstep(-0.9, 0.9, vTopness));
  float hg = sin(vLocal.x*29.0)*sin(vLocal.y*29.0)*sin(vLocal.z*29.0);
  diffuseColor.rgb *= (1.0 - 0.025 * (0.5 + 0.5 * hg));`)},this.head=new Ot;const l=new ze(new Dt(Qe*1.5,32,24),this.headMat);l.scale.set(1,1.05,1.06),l.castShadow=!0,this.head.add(l);const h=new Xe({color:16645631,roughness:.22}),p=new Xe({color:2064505,roughness:.18}),f=new Xe({color:528660,roughness:.1}),u=new ri({color:16777215}),g=new Xe({color:2760726,roughness:.5}),_=new Xe({color:16748448,roughness:.55,transparent:!0,opacity:.5}),d=new Xe({color:3806240,roughness:.35});for(const v of[-1,1]){const x=new Ot;x.add(new ze(new Dt(Qe*.5,20,16),h));const M=new ze(new Dt(Qe*.27,18,14),p);M.position.set(Qe*.28,-Qe*.02,0);const P=new ze(new Dt(Qe*.13,16,12),f);P.position.set(Qe*.5,-Qe*.03,0);const T=new ze(new Dt(Qe*.11,10,10),u);T.position.set(Qe*.47,Qe*.2,Qe*.06);const R=new ze(new Dt(Qe*.055,8,8),u);R.position.set(Qe*.44,-Qe*.14,-Qe*.05),x.add(M,P,T,R),x.position.set(Qe*1.08,Qe*.02,v*Qe*.4),x.rotation.y=-v*.08,this.eyes.push(x),this.head.add(x);const k=new ze(new Dt(Qe*.26,10,8),g);k.scale.set(.55,.2,1),k.position.set(Qe*1.26,Qe*.5,v*Qe*.4),k.rotation.z=-v*.22,this.head.add(k);const H=new ze(new Dt(Qe*.3,12,10),_);H.scale.set(.45,.7,.95),H.position.set(Qe*1.12,-Qe*.34,v*Qe*.64),this.head.add(H);const y=new Ot,w=new ze(new an(Qe*.045,Qe*.06,Qe*1.35,6),this.mat);w.position.y=Qe*.675;const G=new ze(new Dt(Qe*.2,12,10),this.accentMat);G.position.y=Qe*1.35,y.add(w,G),y.position.set(Qe*.5,Qe*1.02,v*Qe*.32),y.rotation.set(-.14,0,v*.52),y.userData.side=v,this.antennae.push(y),this.head.add(y)}const m=new ze(new En(Qe*.2,Qe*.05,8,18,Math.PI),d);m.rotation.set(0,Math.PI/2,Math.PI),m.position.set(Qe*1.44,-Qe*.5,0),this.head.add(m),this.head.scale.setScalar(Rc),this.group.add(this.head)}sync(e,t,n=!1){if(e.home||e.cells.length===0){this.group.visible=!1;return}this.group.visible=!0;const s=e.cells.length;this.nodes.length!==s&&(this.nodes=e.cells.map(()=>({cur:new I,tgt:new I})),this.rebuildBeads(s),n=!0);const o=e.tracks.map(r=>X_(r));for(let r=0;r<s;r++){let a=o[r];r>0&&(a=Math.max(a,o[r-1]-Zh)),r<s-1&&(a=Math.max(a,o[r+1]-Zh)),this.nodes[r].tgt.copy(gt(t,e.cells[r],a)),n&&this.nodes[r].cur.copy(this.nodes[r].tgt)}}burrow(e,t=0){this.burrowing=!0,this.burrowT=0,this.burrowEnd=t,this.burrowTarget.copy(e),this.group.visible=!0,this.sealed=!1,this.headMats.length||this.head.traverse(n=>{const s=n.material;for(const o of Array.isArray(s)?s:s?[s]:[])this.headMats.includes(o)||this.headMats.push(o)});for(const n of this.headMats)n.transparent=!0,n.opacity=1;if(this.nodes.length){const n=this.nodes.length-1,s=t===0?0:n,o=this.nodes[s].cur.x,r=this.nodes[s].cur.z;if(t===0)for(let l=n;l>0;l--)this.nodes[l].cur.copy(this.nodes[l-1].cur);else for(let l=0;l<n;l++)this.nodes[l].cur.copy(this.nodes[l+1].cur);this.nodes[s].cur.set(e.x,this.nodes[s].cur.y,e.z);const a=this.nodes[s].cur.x-o,c=this.nodes[s].cur.z-r;if(a*a+c*c>1e-6){this.burrowFwdX=a,this.burrowFwdZ=c;const l=Math.hypot(a,c);this.burrowFwdX/=l,this.burrowFwdZ/=l,t===0&&(this.heading=-Math.atan2(c,a),this.headingInit=!0)}}}strain(e,t,n){Math.abs(e)>=Math.abs(t)?this.strainDir.set(Math.sign(e),0,0):this.strainDir.set(0,0,Math.sign(t)),this.strainAmt=1,this.strainEnd=n}lag(){let e=0;for(const t of this.nodes)e=Math.max(e,t.cur.distanceTo(t.tgt));return e}rebuildBeads(e){this.inst&&this.group.remove(this.inst),this.beadCount=Math.max(150,e*48),this.inst=new vn(this.beadGeo,this.mat,this.beadCount),this.inst.userData.wormBeads=!0,this.inst.castShadow=!0,this.inst.frustumCulled=!1,this.inst.instanceMatrix.setUsage(mc),this.group.add(this.inst);const t=new Float32Array(this.beadCount);for(let s=0;s<this.beadCount;s++)t[s]=s/(this.beadCount-1);for(this.beadGeo.setAttribute("aSeg",new ai(t,1));this.pts.length<this.beadCount;)this.pts.push(new I);this.segs=Math.max(5,Math.min(12,Math.round((e-1)*2.4)+1)),this.uSegsUniform&&(this.uSegsUniform.value=this.segs),this.legInst&&this.group.remove(this.legInst);const n=this.segs;this.legCount=n*2,this.legInst=new vn(this.legGeo,this.accentMat,this.legCount),this.legInst.userData.wormLegs=!0,this.legInst.castShadow=!0,this.legInst.frustumCulled=!1,this.legInst.instanceMatrix.setUsage(mc),this.group.add(this.legInst)}update(e){if(!this.inst)return;if(this.burrowing){this.animBurrow(e);return}if(!this.group.visible||this.nodes.length<2)return;let t=0;for(const f of this.nodes)t+=f.cur.distanceTo(f.tgt);t/=this.nodes.length,this.tmpC.copy(this.nodes[0].cur);const n=1-Math.pow(9e-4,e);for(const f of this.nodes)f.cur.lerp(f.tgt,n);const s=this.tmpC.distanceTo(this.nodes[0].cur);this.wavePhase+=s*5.2;const o=Math.min(1,t/.3);this.wiggle+=(o-this.wiggle)*Math.min(1,e*9),this.idleClock+=e;const r=Math.max(0,1-this.wiggle*4),a=1+.03*Math.sin(this.idleClock*1.7)*r;this.strainAmt=Math.max(0,this.strainAmt-e*4);const c=this.tmpA.set(0,0,0);if(this.strainAmt>.001){this.jt+=e;const f=this.tmpB.set(-this.strainDir.z,0,this.strainDir.x);c.copy(this.strainDir).multiplyScalar(.15*this.strainAmt).addScaledVector(f,Math.sin(this.jt*34)*.03*this.strainAmt)}else this.jt=0;const l=new lr(this.nodes.map(f=>f.cur).slice().reverse(),!1,"centripetal",.5),h=this.beadCount,p=this.segs;for(let f=0;f<h;f++)l.getPoint(f/(h-1),this.pts[f]);for(let f=0;f<h;f++){const u=f/(h-1),g=this.pts[f];if(this.wiggle>.001){const M=this.pts[Math.max(0,f-1)],P=this.pts[Math.min(h-1,f+1)],T=P.x-M.x,R=P.z-M.z,k=Math.hypot(T,R);if(k>1e-5){const H=Math.min(1,(1-u)/.22)*Math.min(1,u/.1),y=.09*this.wiggle*H*Math.sin(u*1.15*Math.PI*2-this.wavePhase);g.x+=-R/k*y,g.z+=T/k*y}}const _=this.strainEnd===0?u:1-u,d=Math.max(0,(_-.45)/.55);c.lengthSq()>0&&g.addScaledVector(c,d*d);const m=.82+.18*Math.min(1,f/8),v=.94+.06*Math.cos(u*p*Math.PI*2),x=1+.03*Math.sin(u*6.5-this.idleClock*2)*r;this.dummy.position.copy(g),this.dummy.scale.setScalar(Qe*this.beadScale*m*v*a*x),this.dummy.rotation.set(0,0,0),this.dummy.updateMatrix(),this.inst.setMatrixAt(f,this.dummy.matrix)}this.inst.instanceMatrix.needsUpdate=!0,this.writeLegs(h,r),this.animHead(e,r,c)}writeLegs(e,t,n,s=1){if(this.legInst&&this.legCount>0){this.legInst.visible=!0;const o=this.legCount/2;let r=0;for(let a=0;a<o;a++){const c=a/o,l=Math.min(e-2,Math.max(1,Math.round(c*(e-1)))),h=this.pts[l],p=this.pts[l-1],f=this.pts[l+1];let u=f.x-p.x,g=f.z-p.z;const _=Math.hypot(u,g)||1;u/=_,g/=_;const d=-g,m=u,v=a*2-this.wavePhase*1.4-this.idleClock*2.2*t,x=n?n(c):!1;for(const M of[-1,1]){if(x){this.dummy.position.copy(h),this.dummy.scale.setScalar(1e-4),this.dummy.rotation.set(0,0,0),this.dummy.updateMatrix(),this.legInst.setMatrixAt(r++,this.dummy.matrix);continue}const P=Math.max(0,Math.sin(v+(M>0?0:Math.PI)))*Qe*.12*s,T=h.x+d*M*Qe*1.12,R=h.z+m*M*Qe*1.12;this.dummy.position.set(T,h.y-il+Qe*.387+P,R),this.dummy.scale.set(Qe*.52,Qe*.17,Qe*.2),this.dummy.rotation.set(0,-Math.atan2(m*M,d*M),-.84),this.dummy.updateMatrix(),this.legInst.setMatrixAt(r++,this.dummy.matrix)}}this.legInst.instanceMatrix.needsUpdate=!0}}animHead(e,t,n){const s=this.nodes[0].cur,o=this.nodes[1].cur,r=s.x-o.x,a=s.z-o.z;if(r*r+a*a>1e-4){const p=-Math.atan2(a,r);if(!this.headingInit)this.heading=p,this.headingInit=!0;else{let f=p-this.heading;f=Math.atan2(Math.sin(f),Math.cos(f)),this.heading+=f*Math.min(1,e*12)}}this.head.position.copy(s),this.strainEnd===0&&n.lengthSq()>0&&this.head.position.add(n),this.head.position.y+=jh+.02*Math.sin(this.idleClock*1.7+.4)*t,this.head.rotation.y=this.heading+.07*Math.sin(this.idleClock*.8)*t,this.head.rotation.z=.05*Math.sin(this.idleClock*1.15)*t;const c=(this.idleClock+this.eyePhase)%this.blinkEvery,l=c<.15?Math.sin(c/.15*Math.PI):0;for(const p of this.eyes)p.scale.set(1,1-l*.9,1);const h=this.idleClock*2.6+this.eyePhase;for(const p of this.antennae){const f=p.userData.side;p.rotation.z=f*.52+.16*Math.sin(h+(f>0?0:1.1)),p.rotation.x=-.14+.12*Math.sin(h*.8+(f>0?.5:1.7))}}animBurrow(e){if(!this.inst||this.nodes.length<2){this.group.visible=!1,this.burrowing=!1,this.sealed=!0;return}const t=2;this.burrowT+=e,this.wavePhase+=e*9;const n=Math.min(1,this.burrowT/t),s=n*n*(3-2*n),o=this.burrowTarget.y,r=this.burrowTarget.x,a=this.burrowTarget.z,c=new lr(this.nodes.map(v=>v.cur).slice().reverse(),!1,"centripetal",.5),l=this.beadCount,h=this.burrowEnd===0,p=v=>h?v+s:v-s,f=v=>v>1||v<0,u=h?1:0;for(let v=0;v<l;v++){const x=v/(l-1),M=p(x),P=this.pts[v];if(f(M))c.getPoint(u,P),this.dummy.position.copy(P),this.dummy.scale.setScalar(1e-4);else{c.getPoint(M,P);const T=.82+.18*Math.min(1,v/8);this.dummy.position.copy(P),this.dummy.scale.setScalar(Qe*this.beadScale*T)}this.dummy.rotation.set(0,0,0),this.dummy.updateMatrix(),this.inst.setMatrixAt(v,this.dummy.matrix)}this.inst.instanceMatrix.needsUpdate=!0,this.writeLegs(l,1,v=>f(p(v)),1.9);const g=p(1);let _;h?(_=Math.min(1,s/.35),c.getPoint(1,this.scratch)):(_=g<=0?1:0,c.getPoint(Math.max(0,Math.min(1,g)),this.scratch));const d=this.scratch;this.head.position.set(d.x+(r-d.x)*_,d.y+(o-d.y)*_+jh*(1-_)+.02,d.z+(a-d.z)*_),this.head.rotation.set(0,this.heading,0),this.head.scale.setScalar(Rc);const m=h?Math.min(1,s/.45):Math.max(0,(s-.55)/.45);for(const v of this.headMats)v.opacity=Math.max(0,1-m);this.head.visible=m<1,n>=1&&(this.burrowing=!1,this.sealed=!0,this.head.visible=!0,this.group.visible=!1)}takeSealed(){return this.sealed?(this.sealed=!1,!0):!1}isBurrowing(){return this.burrowing}endWorld(e,t,n){const s=n===0?e.cells[0]:e.cells[e.cells.length-1];return gt(t,s,Ft)}dispose(){this.beadGeo.dispose(),this.legGeo.dispose(),this.mat.dispose(),this.headMat.dispose(),this.accentMat.dispose(),this.inst?.dispose(),this.legInst?.dispose()}}const Jh=.62,os=ad,$o=.6,Yo=-.62,Qh=1,$_=.5,js=class js{constructor(){this.group=new Ot,this.moves=0,this.celebrated=!1,this.worms=[],this.cocoons=[],this.flockT=-1,this.flockMau=null,this.finaleCho=!1,this.rockMeshes=[],this.cocMeshes=[],this.rockTo=[],this.padOf=new Int32Array(0),this.padT=new Float32Array(0),this.padAmp=new Float32Array(0),this.padPos=[],this.aimWorm=-1,this.aimEnd=0,this.aimT=0,this.dots=[],this.hintT=-1,this.flies=[],this.parts=[],this.fx=[],this.gioUniforms=[],this.partGeo=new Dt(1,6,5),this.t=0,this._seed=1,this.dummyPad=new Mt}setFlockColor(e){this.flockMau=e}spawn(e,t,n,s){for(let o=0;o<n;o++){const r=new ze(this.partGeo,new ri({color:t,transparent:!0,opacity:1})),a=s==="dust"?.06+Math.random()*.05:s==="jet"?.055+Math.random()*.05:.05+Math.random()*.06;r.scale.setScalar(a),r.position.copy(e);const c=Math.random()*Math.PI*2,l=s==="dust"?.5+Math.random()*.7:s==="jet"?.25+Math.random()*.5:1.2+Math.random()*1.6,h=new I(Math.cos(c)*l,s==="dust"?.5+Math.random()*.6:s==="jet"?6.5+Math.random()*2:1.4+Math.random()*1.8,Math.sin(c)*l),p=s==="dust"?5:s==="jet"?7:2.4,f=s==="dust"?.42:s==="jet"?1.7:.75;this.parts.push({m:r,vel:h,grav:p,age:0,life:f}),this.group.add(r)}}khuVuon(e,t){const n=R_(e,t),s=fe=>td(n,fe),o=new co(e+30,t+30,96,96);{const fe=o.attributes.position,q=new Float32Array(fe.count*3),A=new qe(Lt.dat),oe=new qe(Lt.datDa),$=new qe;for(let X=0;X<fe.count;X++){const j=fe.getX(X),ue=fe.getY(X);fe.setZ(X,ir(j,-ue,e,t)-Cc);const ae=1*Math.sin(j*.35-ue*.27)*Math.cos(j*.24+ue*.41)+.62*Math.sin(j*.9+ue*.71)*Math.cos(j*.58-ue*1.03)+.3*Math.sin(j*2.1-ue*1.7)*Math.cos(j*1.55+ue*2.35),C=1+.15*ae,S=Math.sin(j*.21+ue*.13)*Math.cos(j*.11-ue*.19),F=Math.min(1,Math.max(0,(S+.15)/.9)),W=F*F*(3-2*F);$.copy(A).lerp(oe,W);const Y=Math.sin(j*2.3-ue*1.9)*Math.cos(j*2.1+ue*2.7)+.5*Math.sin(j*4.7+ue*4.1);$.multiplyScalar(1+.15*Y*W);const te=1+.035*ae;q[X*3]=$.r*C*te,q[X*3+1]=$.g*C,q[X*3+2]=$.b*C/te}o.setAttribute("color",new xn(q,3)),o.computeVertexNormals()}const r=new ze(o,new Xe({color:16777215,vertexColors:!0,roughness:1}));r.rotation.x=-Math.PI/2,r.position.y=-1.18,r.receiveShadow=!0,this.group.add(r);const a=(fe,q=!0)=>{const A=nl[fe],oe=q?12:8,$=3,X=2*$+1,j=[],ue=[];for(let C=0;C<=oe;C++)for(let S=0;S<X;S++)j.push(...nd(A,C/oe,S/$-1));for(let C=0;C<oe;C++)for(let S=0;S<X-1;S++){const F=C*X+S,W=F+1,Y=F+X,te=Y+1;ue.push(F,Y,W,W,Y,te)}const ae=new jt;return ae.setAttribute("position",new dt(j,3)),ae.setIndex(ue),ae.computeVertexNormals(),ae},c=(fe,q,A,oe,$,X,j,ue,ae,C,S=!1,F,W=.09,Y=1,te,Ce=!0)=>{const ge=new vn(fe,q,A),pe=q.userData?.gioSau;pe&&(ge.customDepthMaterial=pe),ge.castShadow=Ce,ge.instanceColor=new ai(new Float32Array(A*3),3);const Ne=new Mt;Ne.rotation.order=Kh;const de=new qe,Pe=[];fe.computeBoundingBox();const Ze=Math.max(.001,(fe.boundingBox?.max.y??1)-(fe.boundingBox?.min.y??0)),Ye={off:oe,trong:$,ngoai:X,sMin:j,sMax:ue,dep:ae,nghieng:C,chum:Y,dang:te};for(let Ee=0;Ee<A;Ee++){const Ve=F_(Ye,Ee,A,e,t,n,S,Ze),{s:Ke,lech:ht}=Ve;Ne.position.set(Ve.x,Ve.y,Ve.z),Ne.scale.setScalar(Ke),Ne.rotation.set(Ve.ngaX,Ve.phuongVi,Ve.nghiengZ),Ne.updateMatrix(),ge.setMatrixAt(Ee,Ne.matrix);const N=Math.min(1,(ht-$)/9),_e=1-.14*N,Z=1+W*(2*s(oe+7777+Ee)-1)+.1*(.5-N);F?(de.setHex(F(Ee)),de.setRGB(de.r*_e*Z,de.g*_e,de.b*_e/Z)):de.setRGB(_e*Z,_e,_e/Z),ge.instanceColor.setXYZ(Ee,de.r,de.g,de.b);const re=od(Ve),ke=Math.hypot(re.x,re.z)||1;Pe.push({x:Ne.position.x,y:Ne.position.y,z:Ne.position.z,s:Ke,sang:_e,hx:re.x/ke,hz:re.z/ke})}return this.group.add(ge),Pe},l=L_(e,t),h=`
uniform float uGio;
uniform float uBien;
uniform float uDai;`,p=(fe,q,A)=>{fe.uniforms.uGio={value:0},fe.uniforms.uBien={value:q},fe.uniforms.uDai={value:A},this.gioUniforms.push(fe.uniforms.uGio),fe.vertexShader=fe.vertexShader.replace("#include <common>","#include <common>"+h).replace("#include <begin_vertex>",`#include <begin_vertex>
  {
    float w = clamp(position.y / uDai, 0.0, 1.0);
    w *= w;
    vec3 goc = vec3(0.0);
    #ifdef USE_INSTANCING
      goc = instanceMatrix[3].xyz;
    #endif
    float ph = goc.x * 0.42 + goc.z * 0.31;
    float g = sin(uGio * 1.7 + ph) * 0.62 + sin(uGio * 2.9 + ph * 1.7) * 0.38;
    transformed.x += g * w * uBien;
    transformed.z += g * 0.45 * w * uBien;
  }`)},f=(fe,q,A)=>{const oe=new Nu({depthPacking:mu});return oe.onBeforeCompile=$=>p($,q,A),fe.userData.gioSau=oe,fe.onBeforeCompile=$=>p($,q,A),fe},u=(fe,q)=>new qe(fe).multiplyScalar(q),g=f(new Xe({color:Lt.la,emissive:u(Lt.la,.15),roughness:.95,side:zt}),.16,1),_=f(new Xe({color:Lt.la2,emissive:u(Lt.la2,.15),roughness:.92,side:zt}),.17,1),d=f(new Xe({color:Lt.la3,emissive:u(Lt.la3,.15),roughness:.52,side:zt}),.18,1),m=fe=>D_(l,fe),v=.1,x=(fe,q,A=v)=>{const oe=z_(fe);if(oe<=0)return[];const $=rd[fe],X=H_(fe);return c(a(X,$.min??!0),q,m($.k*oe),$.off,$.trong,$.ngoai,$.sMin,$.sMax,$.dep,$.nghieng,O_.includes(fe),void 0,A,$.chum,X,$.bong??!0)},M=[...x("phuNenGan",_)];M.push(...x("phuNenXa",g)),M.push(...x("phuNenRatXa",_)),M.push(...x("laBauNam",d)),M.push(...x("laNhonDay",g)),M.push(...x("laNhonPhu",_)),M.push(...x("buiDung",d)),x("coLaKim",f(new Xe({color:Lt.la2,emissive:u(Lt.la2,.15),roughness:.95,side:zt}),.42,2.2),.09);{const fe=M.length,q=new an(.55,1,1,5,1,!0);q.translate(0,.5,0);const A=new vn(q,new Xe({color:new qe(Lt.la).multiplyScalar(.45),roughness:1}),fe);A.castShadow=!0,A.receiveShadow=!0;const oe=new Mt,$=new I,X=new I(0,1,0);for(let j=0;j<fe;j++){const ue=M[j],ae=ir(ue.x,ue.z,e,t),C=ue.y-(ae-.04);if(C<=.02){oe.scale.setScalar(0),oe.updateMatrix(),A.setMatrixAt(j,oe.matrix);continue}const S=.35*C;oe.position.set(ue.x-ue.hx*S,ae-.04,ue.z-ue.hz*S),$.set(ue.hx*S,C,ue.hz*S).normalize(),oe.quaternion.setFromUnitVectors(X,$);const F=.027*ue.s;oe.scale.set(F,Math.hypot(C,S),F),oe.updateMatrix(),A.setMatrixAt(j,oe.matrix)}this.group.add(A)}const P=new hs(.5,1);P.scale(1,.42,1),c(P,new Xe({color:sn.kerb,roughness:1,flatShading:!0}),m(2*Ai("soi")),2400,1.6,11,.3,.72,-1.16,.05,!0);const T=new hs(.5,0);T.scale(1,.62,1),c(T,new Xe({color:new qe(sn.kerb).multiplyScalar(.86),roughness:1,flatShading:!0}),m(.35*Ai("da")),6100,2.4,12,.72,1.45,-1.22,.05,!0);const R=Ai("uTuyet");if(R>0){const fe=new hs(.5,1);fe.scale(1.5,.3,1.5),c(fe,new Xe({color:Lt.namDom,roughness:.95,flatShading:!0}),m(.55*R),7700,1.8,12,.85,2,-1.2,.05,!0)}const k=Ai("canhKho");if(k>0){const fe=new an(.05,.1,1,5,1,!0);c(fe,new Xe({color:Lt.rao,roughness:1,flatShading:!0}),m(.45*k),8300,1.5,10.5,.9,2.2,-1.15,.86,!1)}const H=new Xe({color:Lt.hoa,roughness:.72,side:zt}),y=new Xe({color:16643818,roughness:.8,side:zt}),w=new Xe({color:15972159,roughness:.7}),G=(fe,q,A,oe,$,X,j,ue,ae,C,S,F)=>{const W=new Mt,Y=new qe;W.rotation.order=Kh;const te=sd("canh",-Math.PI/2+.3,0),Ce=6;for(let ge=0;ge<X;ge++){const pe=ge%4,Ne=s(j+ge*7)-.5,de=ue+s(j+ge*7+1)*(ae-ue),Pe=e/2+de,Ze=t/2+de,Ye=pe===0||pe===1?Ne*(e+de*2):pe===2?-Pe:Pe,Ee=pe===0?-Ze:pe===1?Ze:Ne*(t+de*2),Ve=C*(.82+s(j+ge*7+2)*.42),Ke=s(j+ge*7+3)*6.283,ht=Math.min(1,(de-ue)/9);Y.setScalar(1-.14*ht);const N=Math.max(S,ir(Ye,Ee,e,t)-id+te*Ve);for(let _e=0;_e<F;_e++){const Z=Ke+_e/F*6.283;W.position.set(Ye,N+Ve*.02,Ee),W.scale.setScalar(Ve),W.rotation.set(-Math.PI/2+.3+s(j+ge*7+4+_e)*.12,-Z,0),W.updateMatrix();const re=ge*F+_e;fe.setMatrixAt(re,W.matrix),fe.instanceColor.setXYZ(re,Y.r,Y.g,Y.b)}if(W.position.set(Ye,N+Ve*.05,Ee),W.scale.set(Ve*.17,Ve*.15,Ve*.17),W.rotation.set(0,0,0),W.updateMatrix(),q.setMatrixAt(oe+ge,W.matrix),q.instanceColor.setXYZ(oe+ge,Y.r,Y.g,Y.b),A)for(let _e=0;_e<Ce;_e++){const Z=Ke+_e/Ce*6.283+.4;W.position.set(Ye+Math.cos(Z)*Ve*.15,N+Ve*.1,Ee+Math.sin(Z)*Ve*.15),W.scale.setScalar(Ve*.045),W.rotation.set(0,0,0),W.updateMatrix();const re=$+ge*Ce+_e;A.setMatrixAt(re,W.matrix),A.instanceColor.setXYZ(re,Y.r,Y.g,Y.b)}}},z=Math.round(Math.max(6,Math.round(l*.35))*Ai("hoa")),B=Math.round(Math.max(8,Math.round(l*.45))*Ai("cuc")),ie=(fe,q,A)=>{const oe=new vn(fe,q,A);oe.instanceColor=new ai(new Float32Array(A*3),3);const $=q.userData?.gioSau;return $&&(oe.customDepthMaterial=$),oe.castShadow=!0,this.group.add(oe),oe},V=6,ce=5,ee=ie(a("canh"),H,z*V),Te=ie(a("canh",!1),y,B*ce),Re=ie(new Dt(1,9,7),w,z+B),Me=new Xe({color:16774358,roughness:.55}),$e=ie(new Dt(1,6,5),Me,(z+B)*6);G(ee,Re,$e,0,0,z,3100,1,4.6,.58,-1.12,V),G(Te,Re,$e,z,z*6,B,4200,.6,4,.32,-1.14,ce);const ve=-.66,ne=.68,me=Math.round(Math.max(4,Math.round(l*.22))*Ai("nam")),we=new Dt(1,10,7,0,Math.PI*2,0,Math.PI/2);we.scale(1,ne,1);const xe=fe=>s(6100+fe)<.55?Lt.nam:Lt.nam2,He=c(we,new Xe({color:16777215,roughness:.7}),me,5300,1,3.4,.26,.52,ve,.05,!0,xe);c(new an(.2,.26,2.2,7),new Xe({color:Lt.namCuong,roughness:.9}),me,5300,1,3.4,.26,.52,ve-.26,.05,!0);const Ue=new En(.98,.1,6,14);Ue.rotateX(Math.PI/2),c(Ue,new Xe({color:16777215,roughness:.72}),me,5300,1,3.4,.26,.52,ve,.05,!0,xe);const je=ie(new Dt(1,6,4),new Xe({color:Lt.namDom,roughness:.8}),He.length*3);{const fe=new Mt,q=new qe;He.forEach((A,oe)=>{for(let $=0;$<3;$++){const X=s(7e3+oe*3+$)*6.283,j=A.s*(.3+s(7400+oe*3+$)*.34),ue=ve+ne*Math.sqrt(Math.max(0,A.s*A.s-j*j));fe.position.set(A.x+Math.cos(X)*j,ue,A.z+Math.sin(X)*j),fe.scale.setScalar(A.s*.17),fe.rotation.set(0,0,0),fe.updateMatrix();const ae=oe*3+$;je.setMatrixAt(ae,fe.matrix),q.setScalar(A.sang),je.instanceColor.setXYZ(ae,q.r,q.g,q.b)}})}{const fe=V_(),q=3.8,A=-1.18,oe=1.1*fe.cao,$=.7*fe.buoc,X=e+q*2,j=t+q*2,ue=Math.ceil(X/$)+1,ae=Math.ceil(j/$)+1,C=pe=>fe.thua>0&&s(9700+pe)<fe.thua;let S=0;for(let pe=0;pe<ue;pe++)C(pe)||S++,C(pe+500)||S++;for(let pe=0;pe<ae;pe++)C(pe+1e3)||S++,C(pe+1500)||S++;const F=S+fe.thanh*4,W=new vn(new Ut(1,1,1),new Xe({color:new qe(Lt.rao).multiplyScalar(1-.14*.51),roughness:1,flatShading:!0}),F),Y=new Mt;let te=0;const Ce=(pe,Ne,de)=>{if(C(de))return;const Pe=oe*(.86+s(9e3+de)*.28);Y.position.set(pe,A+Pe/2,Ne),Y.scale.set(.15*fe.day,Pe,.09*fe.day),Y.rotation.set(0,0,(s(9400+de)-.5)*.1),Y.updateMatrix(),W.setMatrixAt(te++,Y.matrix)};for(let pe=0;pe<ue;pe++){const Ne=-X/2+pe*$;Ce(Ne,-(t/2+q),pe),Ce(Ne,t/2+q,pe+500)}for(let pe=0;pe<ae;pe++){const Ne=-j/2+pe*$;Ce(-(e/2+q),Ne,pe+1e3),Ce(e/2+q,Ne,pe+1500)}const ge=[A+oe*.34,A+oe*.72].slice(0,fe.thanh);for(const pe of ge)for(const Ne of[-1,1])Y.position.set(0,pe,Ne*(t/2+q+.06)),Y.scale.set(X,.1,.055),Y.rotation.set(0,0,0),Y.updateMatrix(),W.setMatrixAt(te++,Y.matrix),Y.position.set(Ne*(e/2+q+.06),pe,0),Y.scale.set(.055,.1,j),Y.updateMatrix(),W.setMatrixAt(te++,Y.matrix);W.count=te,W.castShadow=!0,this.group.add(W)}}capNhatChop(e,t){e.position.y=Yo+t*Qh+.02}fxRing(e,t,n,s,o,r){const a=new ze(new En(.5,.055,8,28),new ri({color:t,transparent:!0,opacity:r,depthWrite:!1}));a.rotation.x=-Math.PI/2,a.position.copy(e),a.scale.setScalar(n),this.group.add(a),this.fx.push({m:a,kind:"ring",age:0,life:o,from:n,to:s,mo:r})}fxColumn(e,t){const n=new ze(new an(.26,.34,1,14,1,!0),new ri({color:t,transparent:!0,opacity:.55,depthWrite:!1,side:zt}));n.position.copy(e),n.position.y=Ft+.5,n.scale.set(1,.35,1),this.group.add(n),this.fx.push({m:n,kind:"column",age:0,life:1.1,from:.35,to:3.4,mo:.62})}load(e,t=Xn(Ks)){for(this.worms.forEach(u=>u.dispose()),this.worms=[],this.flies=[],this.parts=[],this.fx=[];this.group.children.length;){const u=this.group.children[0];this.group.remove(u),u.traverse(g=>{const _=g;_.geometry&&_.geometry!==this.partGeo&&_.geometry!==this.wingGeo&&_.geometry.dispose();const d=_.material;Array.isArray(d)?d.forEach(v=>v.dispose()):d?.dispose();const m=g;m.isInstancedMesh&&m.dispose()})}this.gioUniforms=[],this.level=e,this.moves=0,this.celebrated=!1,this.flockT=-1;const n=e.grid,s=n.W*Be,o=n.H*Be,r=new ze(new Ut(s+.9,1.2,o+.9),new Xe({color:sn.soil,roughness:.95}));r.position.y=-.6,r.receiveShadow=!0;const a=new ze(new Ut(s,.12,o),new Xe({color:sn.top,roughness:.9}));a.receiveShadow=!0,this.group.add(r,a);{const u=n.W*131+n.H*977,g=P=>{const T=Math.sin(u+P*78.233)*43758.5453;return T-Math.floor(T)},_=.4,d=.21,m=new vn(new Ut(1,1,1),new Xe({color:16777215,roughness:.97}),8);m.instanceColor=new ai(new Float32Array(24),3);{const P=new Mt,T=new qe;[[0,o/2+d,s+_*2+.02,_,.24,0,sn.kerb],[0,-(o/2+d),s+_*2+.02,_,.24,0,sn.kerb],[s/2+d,0,_,o+_*2+.02,.24,0,sn.kerb],[-(s/2+d),0,_,o+_*2+.02,.24,0,sn.kerb],[0,o/2+.43,s+.9,.06,.2,-.02,sn.soil],[0,-(o/2+.43),s+.9,.06,.2,-.02,sn.soil],[s/2+.43,0,.06,o+.9,.2,-.02,sn.soil],[-(s/2+.43),0,.06,o+.9,.2,-.02,sn.soil]].forEach(([k,H,y,w,G,z,B],ie)=>{P.position.set(k,z,H),P.scale.set(y,G,w),P.rotation.set(0,0,0),P.updateMatrix(),m.setMatrixAt(ie,P.matrix),T.setHex(B),m.instanceColor.setXYZ(ie,T.r,T.g,T.b)})}m.castShadow=m.receiveShadow=!0,this.group.add(m);const v=(n.W+n.H)*3,x=new vn(new hs(.075,0),new Xe({color:sn.soil,roughness:1,flatShading:!0}),v);x.castShadow=!0;const M=new Mt;for(let P=0;P<v;P++){const T=P%4,R=g(P*3)-.5,k=.06+g(P*3+1)*.3,H=s/2+k,y=o/2+k;T===0?M.position.set(R*s,.13,-y):T===1?M.position.set(R*s,.13,y):T===2?M.position.set(-H,.13,R*o):M.position.set(H,.13,R*o);const w=.6+g(P*3+2)*.9;M.scale.set(w,w*.7,w),M.rotation.set(g(P+40)*3,g(P+50)*3,g(P+60)*3),M.updateMatrix(),x.setMatrixAt(P,M.matrix)}this.group.add(x)}this.khuVuon(s,o),this.padOf=new Int32Array(n.W*n.H).fill(-1),this.padPos=[];const c=u=>u===lt.Mud||u===lt.Ice||u===lt.Weak||io(u);for(let u=0;u<n.terrain.length;u++){if(n.terrain[u]===lt.Wall||c(n.terrain[u]))continue;const g=gt(n,u,0);this.padOf[u]=this.padPos.length,this.padPos.push({x:g.x,z:g.z})}this.padT=new Float32Array(this.padPos.length).fill(-1),this.padAmp=new Float32Array(this.padPos.length).fill(1);const l=new Ut(Be*.9,.07,Be*.9),h=new vn(l,new Xe({color:sn.pad,roughness:.9}),this.padPos.length);h.receiveShadow=!0,h.instanceMatrix.setUsage(mc);const p=new qe;h.instanceColor=new ai(new Float32Array(this.padPos.length*3),3);for(let u=0;u<this.padPos.length;u++){const g=Math.abs(this.padPos[u].x)/Math.max(.001,(n.W-1)*Be/2),_=Math.abs(this.padPos[u].z)/Math.max(.001,(n.H-1)*Be/2),d=Math.max(g,_)**2,m=T=>T-Math.floor(T),v=m(Math.sin(this.padPos[u].x*12.9898+this.padPos[u].z*78.233)*43758.5453),x=m(Math.sin(this.padPos[u].x*39.3468+this.padPos[u].z*11.1357)*24634.6345),M=(1-.08*d)*(1+.055*(2*v-1)),P=1+.05*(2*x-1);p.setRGB(M*P,M,M/P),h.instanceColor.setXYZ(u,p.r,p.g,p.b)}this.pads=h,this.group.add(h),this.writePads();{const u=[],g=_=>{const d=Math.sin(n.W*17.3+n.H*41.7+_*63.11)*43758.5453;return d-Math.floor(d)};for(let _=1;_<n.W;_++)for(let d=1;d<n.H;d++)[_-1+(d-1)*n.W,_+(d-1)*n.W,_-1+d*n.W,_+d*n.W].some(x=>n.terrain[x]===lt.Wall)||g(_*31+d*7)>.45||u.push({x:(_-n.W/2)*Be,z:(d-n.H/2)*Be});if(u.length>0){const _=new vn(new $s(.055,1,4),new Xe({color:Lt.coKhe,roughness:1,flatShading:!0}),u.length*3),d=new Mt;u.forEach((m,v)=>{for(let x=0;x<3;x++){const M=.13+g(v*9+x)*.1;d.position.set(m.x+(g(v*9+x+3)-.5)*.05,.06+M/2,m.z+(g(v*9+x+5)-.5)*.05),d.scale.set(1,M,1),d.rotation.set((g(v*9+x+7)-.5)*.5,g(v*9+x+8)*6.283,(g(v*9+x+9)-.5)*.5),d.updateMatrix(),_.setMatrixAt(v*3+x,d.matrix)}}),_.castShadow=!0,this.group.add(_)}}this.cocMeshes=[];for(let u=0;u<n.terrain.length;u++)if(n.terrain[u]===lt.Wall){const g=new Xe({color:gn.wall,roughness:1,flatShading:!0}),_=new Xe({color:Rn.wallDark,roughness:1,flatShading:!0}),d=new Xe({color:Rn.wallCap,roughness:1,flatShading:!0}),m=gt(n,u,0),v=R=>{const k=Math.sin(u*71.3+R*19.7)*43758.5;return k-Math.floor(k)},x=new Ot,M=new ze(new Ut(Be*.58,.46,Be*.58),g);M.position.y=.23,M.rotation.y=(v(1)-.5)*.24;const P=new ze(new Ut(Be*.46,.3,Be*.46),_);P.position.set((v(2)-.5)*.1,.6,(v(3)-.5)*.1),P.rotation.y=(v(4)-.5)*.7;const T=new ze(new Ut(Be*.42,.07,Be*.42),d);T.position.set(P.position.x,.78,P.position.z),T.rotation.y=P.rotation.y;for(const R of[M,P,T])R.castShadow=!0,R.receiveShadow=!0,x.add(R);for(let R=0;R<3;R++){const k=.09+v(R+5)*.07,H=new ze(new Ut(k,k*.7,k),g),y=v(R+8)*Math.PI*2,w=Be*.3+v(R+11)*.16;H.position.set(Math.cos(y)*w,k*.35,Math.sin(y)*w),H.rotation.y=v(R+14)*1.5,H.castShadow=!0,x.add(H)}x.position.copy(m),this.group.add(x)}else if(n.terrain[u]===lt.Mud){const g=new Xe({color:gn.mud,roughness:.22,metalness:.1}),_=new Ot,d=v=>{const x=Math.sin(u*53.1+v*27.9)*43758.5;return x-Math.floor(x)},m=new ze(new an(Be*.36,Be*.33,.05,14),g);m.position.y=.02,m.receiveShadow=!0,_.add(m);for(let v=0;v<3;v++){const x=.05+d(v)*.05,M=new ze(new Dt(x,8,6),g),P=d(v+4)*Math.PI*2,T=d(v+7)*Be*.22;M.position.set(Math.cos(P)*T,.04,Math.sin(P)*T),_.add(M)}_.position.copy(gt(n,u,os-.02-.025)),this.group.add(_)}else if(n.terrain[u]===lt.Ice){const g=new Xe({color:gn.ice,roughness:.05,metalness:.08,emissive:gn.ice,emissiveIntensity:.14}),_=new Xe({color:Rn.iceGloss,roughness:.02,metalness:.05,emissive:Rn.iceGloss,emissiveIntensity:.3}),d=new Ot,m=new ze(new Ut(Be*.9,.05,Be*.9),g);m.receiveShadow=!0,d.add(m);for(const[v,x,M,P]of[[0,Be*.44,Be*.9,.028],[0,-Be*.44,Be*.9,.028],[Be*.44,0,.028,Be*.9],[-Be*.44,0,.028,Be*.9]]){const T=new ze(new Ut(M,.052,P),_);T.position.set(v,.008,x),d.add(T)}for(let v=-1;v<=1;v++){const x=new ze(new Ut(Be*(v===0?.62:.44),.01,.03),_);x.position.set(v*Be*.06,.031,v*Be*.2),d.add(x)}d.position.copy(gt(n,u,os+.01-.025)),this.group.add(d)}else if(n.terrain[u]===lt.Weak){const g=new Xe({color:gn.weak,roughness:.95}),_=new Ot,d=new ze(new Ut(Be*.88,.04,Be*.88),g);d.receiveShadow=!0,_.add(d);const m=new Xe({color:sn.top,roughness:1});for(const[v,x]of[[Be*.8,.04],[.04,Be*.8]]){const M=new ze(new Ut(v,.012,x),m);M.position.y=.026,_.add(M)}_.position.copy(gt(n,u,os-.005-.02)),this.group.add(_)}else if(io(n.terrain[u])){const g=new Xe({color:gn.timer,roughness:.5,metalness:.2}),_=new Xe({color:Rn.timerSocket,roughness:.85}),d=new ze(new an(Be*.26,Be*.24,.04,16),_);d.position.copy(gt(n,u,os-.03)),d.receiveShadow=!0,this.group.add(d);const m=new ze(new En(Be*.29,.045,8,20),g);m.rotation.x=-Math.PI/2,m.position.copy(gt(n,u,os)),m.receiveShadow=!0,this.group.add(m);const v=new Ot,x=new ze(new an(Be*.15,Be*.22,.62,14),g);x.castShadow=!0,v.add(x);const M=new ze(new an(Be*.185,Be*.155,.06,14),g);M.position.y=.32,M.castShadow=!0,v.add(M);for(const P of[.1,.2]){const T=new ze(new En(Be*.17,.022,6,16),_);T.rotation.x=-Math.PI/2,T.position.y=P,v.add(T)}v.position.copy(gt(n,u,.31)),this.group.add(v),this.cocMeshes.push({mesh:v,t:n.terrain[u]})}else if(n.terrain[u]===lt.Magnet){const g=new Xe({color:gn.magnet,roughness:.35,metalness:.55}),_=new Ot,d=new ze(new En(Be*.24,.07,8,16,Math.PI),g);d.rotation.x=-Math.PI/2,d.position.y=.1,_.add(d);for(const m of[-1,1]){const v=new ze(new an(.07,.07,.2,8),g);v.position.set(m*Be*.24,.2,0),v.castShadow=!0,_.add(v)}_.position.copy(gt(n,u,os)),this.group.add(_)}else if(n.terrain[u]===lt.Bush){const g=new Xe({color:gn.bush,roughness:1,flatShading:!0}),_=new Xe({color:Rn.bushLight,roughness:1,flatShading:!0}),d=new Ot,m=v=>{const x=Math.sin(u*37.7+v*91.3)*43758.5;return x-Math.floor(x)};for(let v=0;v<7;v++){const x=.3+m(v)*.22,M=new ze(new $s(.1+m(v+9)*.05,x,4),v%2?g:_),P=m(v+20)*Math.PI*2,T=m(v+30)*Be*.3;M.position.set(Math.cos(P)*T,x/2,Math.sin(P)*T),M.rotation.set((m(v+40)-.5)*.5,m(v+50)*3,(m(v+60)-.5)*.5),M.castShadow=!0,d.add(M)}d.position.copy(gt(n,u,.06)),this.group.add(d)}else if(Qc(n.terrain[u])){const g=$u(n.terrain[u]),_=new Xe({color:gn.gate,roughness:.8,flatShading:!0}),d=new Xe({color:Rn.gateArrow,emissive:Rn.gateGlow,emissiveIntensity:.45,roughness:.5}),m=new Ot,v=g<2?0:1;for(const P of[-1,1]){const T=new ze(new an(.07,.085,.62,8),_);v===0?T.position.set(0,.31,P*Be*.3):T.position.set(P*Be*.3,.31,0),T.castShadow=!0,m.add(T)}const x=new ze(new Ut(v===0?.12:Be*.72,.1,v===0?Be*.72:.12),_);x.position.y=.66,x.castShadow=!0,m.add(x);const M=new ze(new $s(.22,.42,4),d);M.position.y=.03,M.rotation.x=-Math.PI/2,M.rotation.z=[-Math.PI/2,Math.PI/2,Math.PI,0][g],m.add(M),m.position.copy(gt(n,u,.06)),this.group.add(m)}else if(n.terrain[u]===lt.Cross){const g=cd,_=Be/2,d=new Xe({color:gn.mound,roughness:1,flatShading:!0}),m=new Xe({color:Rn.moundTurf,roughness:1,flatShading:!0}),v=.4,x=.7,M=Be*.62,P=new fr;P.moveTo(-_,0),P.quadraticCurveTo(-_*.62,g*.88,-.3,g),P.lineTo(.3,g),P.quadraticCurveTo(_*.62,g*.88,_,0),P.lineTo(-_,0);const T=new ur;T.moveTo(-v,0),T.lineTo(-v,x-v),T.absarc(0,x-v,v,Math.PI,0,!0),T.lineTo(v,0),T.lineTo(-v,0),P.holes.push(T);const R=new Kc(P,{depth:M,bevelEnabled:!1,curveSegments:10});R.translate(0,0,-M/2);const k=new ze(R,d);k.position.copy(gt(n,u,0)),k.castShadow=k.receiveShadow=!0,this.group.add(k);const H=new ze(new Ut(.62,.07,M*.94),m);H.position.copy(gt(n,u,g-.035)),H.receiveShadow=!0,this.group.add(H);{const y=$=>{const X=Math.sin(u*71.3+$*27.1)*43758.5453;return X-Math.floor(X)},w=$=>{const X=Math.min(1,Math.max(0,$)),j=1-X;return{x:j*j*_+2*j*X*(_*.62)+X*X*.3,y:2*j*X*(g*.88)+X*X*g}},Te=new Xe({color:16777215,roughness:.9,flatShading:!0,side:zt}),Re=new Xe({color:16643818,roughness:.8,side:zt}),Me=new vn(new Dt(1,6,4),Te,34);Me.instanceColor=new ai(new Float32Array(102),3);const $e=new vn(new Dt(1,6,5),Re,11),ve=new Mt,ne=gt(n,u,0),me=($,X,j,ue)=>{const ae=X%2?1:-1,C=w(.1+y(ue+X*3)*.64),S=(y(ue+X*3+1)-.5)*M*.9;ve.position.set(ne.x+ae*C.x,C.y+j*.4,ne.z+S),ve.scale.set(j,j*.5,j*(1.6+y(ue+X*3+2)*1.4)),ve.rotation.set(0,y(ue+X*3+5)*6.283,ae*.5),ve.updateMatrix(),$.setMatrixAt(X,ve.matrix)},we=new qe(Lt.la),xe=new qe(Rn.moundTurf);for(let $=0;$<10;$++)me(Me,$,.09,500),Me.instanceColor.setXYZ($,we.r,we.g,we.b);for(let $=0;$<5;$++)me($e,$,.055,900);const He=.58,Ue=x-v,je=M/2+.025,fe=M/2+.008,q=M/2+.015;let A=10,oe=5;for(const $ of[-1,1]){for(let X=0;X<6;X++){const j=(35+110*(X+.5)/6+(y(A*3)-.5)*10)*Math.PI/180,ue=.055+y(A*3+1)*.03;ve.position.set(ne.x+Math.cos(j)*He,Ue+Math.sin(j)*He,ne.z+$*je),ve.scale.set(ue*1.5,ue,ue),ve.rotation.set(0,0,j),ve.updateMatrix(),Me.setMatrixAt(A,ve.matrix),Me.instanceColor.setXYZ(A,we.r,we.g,we.b),A++}for(let X=0;X<6;X++){const j=X>>1,ue=X%2?1:-1,ae=w(.16+j*.19),C=ae.y*(.45+j*.06);ve.position.set(ne.x+ue*ae.x,C,ne.z+$*fe),ve.scale.set(.11,.028,.028),ve.rotation.set(0,0,0),ve.updateMatrix(),Me.setMatrixAt(A,ve.matrix),Me.instanceColor.setXYZ(A,xe.r,xe.g,xe.b),A++}for(let X=0;X<3;X++){const j=(48+84*(X+.5)/3)*Math.PI/180,ue=.042+y(oe*3+2)*.022;ve.position.set(ne.x+Math.cos(j)*(He+.03),Ue+Math.sin(j)*(He+.03),ne.z+$*q),ve.scale.set(ue,ue,ue*.7),ve.rotation.set(0,0,0),ve.updateMatrix(),$e.setMatrixAt(oe,ve.matrix),oe++}}Me.castShadow=$e.castShadow=!0,this.group.add(Me,$e)}}this.syncCoc(),this.rockMeshes=[],this.rockTo=[];const f=new Xe({color:gn.rock,roughness:.75,flatShading:!0});for(const u of e.rocks??[]){const g=new Ot,_=new ze(new Yc(Be*.3,0),f);_.scale.set(1,.82,1),_.castShadow=_.receiveShadow=!0,g.add(_);const d=g;d.position.copy(gt(n,u,Be*.26)),this.rockMeshes.push(d),this.rockTo.push(d.position.clone()),this.group.add(g)}this.cocoons=[];for(const u of e.worms){const g=this.makeCocoon(u),_=[];g.traverse(M=>{const P=M.material;P&&"emissiveIntensity"in P&&!_.includes(P)&&_.push(P)});let d,m;g.traverse(M=>{M.userData.coil&&(d=M),M.userData.knot&&(m=M)});const v=d?.geometry.index?.count??0;d&&d.geometry.setDrawRange(0,Math.floor(v*$o)),m&&(this.capNhatChop(m,$o),m.visible=!1),this.cocoons.push({g,mats:_,base:_.map(M=>M.emissiveIntensity),gulp:-1,puffed:!1,occupied:!1,hatch:-1e3,cracked:!1,aimScale:1,coil:d,coilCount:v,knot:m,seal:-1}),this.group.add(g);const x=new q_(u.color,t);x.sync(u,n,!0),this.worms.push(x),this.group.add(x.group)}this.aimWorm=-1,this.dots=[],this.dotMat=new ri({color:16777215,transparent:!0,depthWrite:!1});for(let u=0;u<7;u++){const g=new ze(this.partGeo,this.dotMat);g.visible=!1,this.dots.push(g),this.group.add(g)}this.hintMat=new ri({color:16765286,transparent:!0,depthWrite:!1}),this.hintRing=new ze(new En(Be*.36,.07,8,26),this.hintMat),this.hintRing.rotation.x=Math.PI/2,this.hintRing.visible=!1,this.hintT=-1,this.group.add(this.hintRing)}showHint(e,t,n){!this.hintRing||!this.hintMat||(this.hintMat.color.setHex(this.level.worms[e]?.color??16765286),this.hintRing.position.copy(gt(this.level.grid,n,Ft+.08)),this.hintRing.visible=!0,this.hintT=0,this.aim(e,t))}clearHint(){this.hintT=-1,this.hintRing&&(this.hintRing.visible=!1)}updateHint(e){if(this.hintT<0||!this.hintRing||!this.hintMat)return;if(this.hintT+=e,this.hintT>=js.HINT_SEC){this.clearHint();return}const t=this.hintT*4.2;this.hintRing.scale.setScalar(1+Math.sin(t)*.16);const n=js.HINT_SEC-this.hintT;this.hintMat.opacity=n<1?n:.9}aim(e,t=0){this.aimWorm=e,this.aimEnd=t,e>=0&&this.dotMat&&this.dotMat.color.setHex(this.level.worms[e]?.color??16777215)}updateAim(e){const t=this.aimWorm>=0?this.level.worms[this.aimWorm]:void 0,n=!!t&&!t.home&&t.cells.length>0,s=Math.min(1,e*10);this.finaleCho&&!this.worms.some(f=>f.isBurrowing())&&!this.cocoons.some(f=>f.seal>=0)&&(this.finaleCho=!1,this.beginFinale());for(let f=0;f<this.cocoons.length;f++){const u=this.cocoons[f],g=n&&f===this.aimWorm,_=n?g?1.1+Math.sin(this.aimT*7)*.035:.93:1;u.aimScale=R0.lerp(u.aimScale,_,s);const d=u.aimScale;if(this.worms[f]?.takeSealed()){u.seal=0,u.gulp=0,u.puffed=!1,this.onCocoonSealed?.(f);const M=this.level.worms[f]?.color??16777215,P=u.g.position.clone();P.y=Ft+.06;const T=u.g.position.clone();T.y=Ft+.34;const R=u.g.position.clone();R.y=Ft+.62,this.spawn(P,16774108,16,"dust"),this.spawn(T,M,26,"spark"),this.spawn(R,16774108,14,"spark"),this.fxRing(P,16774108,.18,1.9,.4,1),this.fxRing(P,M,.22,3,.68,.8),this.fxRing(P,16774108,.3,4,.9,.42),this.fxColumn(u.g.position.clone(),M),this.spawn(P,M,16,"jet"),this.spawn(P,16774108,10,"jet")}if(u.seal>=0){u.seal+=e;const M=Math.min(1,u.seal/$_),P=1-Math.pow(1-M,3),T=$o+(1-$o)*P;u.coil&&u.coil.geometry.setDrawRange(0,Math.floor(u.coilCount*T)),u.knot&&(this.capNhatChop(u.knot,T),u.knot.visible=M>.78,u.knot.scale.setScalar(Math.min(1,(M-.78)/.22))),M>=1&&(u.seal=-1,u.coil&&u.coil.geometry.setDrawRange(0,u.coilCount),u.knot&&(this.capNhatChop(u.knot,1),u.knot.visible=!0,u.knot.scale.setScalar(1)))}let m=1,v=1,x=0;if(u.gulp>=0){u.gulp+=e;const M=u.gulp/.75;if(M>0&&M<1){const P=Math.sin(M*Math.PI*3.2)*Math.exp(-3.6*M);if(v=1-P*.44,m=1+P*.3,x=Math.max(0,1-M)*2.1,!u.puffed&&M>.55){u.puffed=!0;const T=u.g.position.clone();T.y=Ft+.1,this.spawn(T,16774108,8,"dust")}}else M>=1&&(u.gulp=-1,u.puffed=!1)}if(u.occupied&&u.hatch<=-900&&(v*=1+Math.sin(this.t*2.1+f)*.022,m*=1-Math.sin(this.t*2.1+f)*.015,x+=.12),u.hatch>-900&&(u.hatch+=e,u.hatch>=0)){const M=u.g.position.clone();M.y=Ft+.35,u.cracked||(u.cracked=!0,this.spawn(M,16774108,14,"spark"),this.spawn(M,this.level.worms[f]?.color??16777215,10,"spark"),x=1.2);const P=Math.min(1,u.hatch/.35);m*=1+P*.25,v*=Math.max(0,1-P*1.1),u.hatch>=.35&&(u.g.visible=!1,this.flyOut(M,this.level.worms[f]?.color??16777215),u.hatch=-1e3,u.occupied=!1)}u.g.scale.set(d*m,d*v,d*m);for(let M=0;M<u.mats.length;M++){const P=(n?g?u.base[M]*2.2+.3:u.base[M]*.2:u.base[M])+x;u.mats[M].emissiveIntensity+=(P-u.mats[M].emissiveIntensity)*s}}if(!n||!t){for(const f of this.dots)f.visible=!1;return}this.aimT+=e;const o=this.aimEnd===0?t.cells[0]:t.cells[t.cells.length-1],r=gt(this.level.grid,o,Ft),a=gt(this.level.grid,t.cocoon,Ft+.55),c=(r.x+a.x)/2,l=(r.z+a.z)/2,h=Math.max(r.y,a.y)+.55+r.distanceTo(a)*.12,p=this.dots.length;for(let f=0;f<p;f++){const u=(this.aimT*.55+f/p)%1,g=1-u,_=this.dots[f];_.position.set(g*g*r.x+2*g*u*c+u*u*a.x,g*g*r.y+2*g*u*h+u*u*a.y,g*g*r.z+2*g*u*l+u*u*a.z),_.scale.setScalar(.075*Math.sin(Math.PI*u)),_.visible=!0}}makeCocoon(e){const t=new Ot,n=e.color,s=new qe(n).lerp(new qe(16774880),.12).getHex(),o=5.5,r=176,a=[];for(let u=0;u<=r;u++){const g=u/r,_=g*o*Math.PI*2,d=.06+.38*Math.pow(1-g,.8);a.push(new I(Math.cos(_)*d,Yo+g*Qh,Math.sin(_)*d))}const c=new ze(new jc(new lr(a,!1,"centripetal",.5),r,.115,8,!1),new ms({color:s,emissive:n,emissiveIntensity:.26,roughness:.34,clearcoat:.6,clearcoatRoughness:.3}));c.castShadow=!0,c.userData.coil=!0,t.add(c);const l=new qe(sn.top).multiplyScalar(.42).getHex(),h=new ze(new dr(.3,20),new Xe({color:l,roughness:1,transparent:!0,opacity:.55}));h.rotation.x=-Math.PI/2,h.position.y=Yo+.02,t.add(h);const p=new ze(new En(.58,.115,8,26),new ms({color:s,emissive:n,emissiveIntensity:.18,roughness:.42,clearcoat:.5,clearcoatRoughness:.35}));p.rotation.x=Math.PI/2,p.position.y=Yo+.115,p.castShadow=!0,t.add(p);const f=new ze(new Dt(.115,12,9),new ms({color:s,emissive:n,emissiveIntensity:.26,roughness:.34,clearcoat:.6}));return f.castShadow=!0,f.userData.knot=!0,t.add(f),t.position.copy(gt(this.level.grid,e.cocoon,.7)),t}wingShape(){if(this.wingGeo)return this.wingGeo;const e=new fr;return e.moveTo(0,.02),e.bezierCurveTo(.06,.3,.3,.38,.4,.16),e.bezierCurveTo(.46,.02,.34,-.03,.23,-.02),e.bezierCurveTo(.33,-.14,.27,-.32,.11,-.27),e.bezierCurveTo(.03,-.23,.01,-.1,0,.02),this.wingGeo=new Zc(e,8),this.wingGeo}flyOut(e,t,n=0){const s=new Ot,o=[],r=[],a=new qe(t).lerp(new qe(16777215),.55).getHex();for(const f of[-1,1]){const u=new Ot,g=new Xe({color:t,emissive:t,emissiveIntensity:.3,side:zt,roughness:.55,transparent:!0}),_=new ze(this.wingShape(),g);_.rotation.x=-Math.PI/2,_.scale.x=f,u.add(_);const d=new Xe({color:a,emissive:a,emissiveIntensity:.35,side:zt,roughness:.5,transparent:!0}),m=new ze(new dr(.075,10),d);m.rotation.x=-Math.PI/2,m.position.set(f*.27,.004,.17),u.add(m),s.add(u),r.push(u),o.push(g,d)}const c=new Xe({color:2761008,roughness:.6,transparent:!0}),l=new ze(new $c(.035,.2,4,8),c);l.rotation.x=Math.PI/2,s.add(l),o.push(c);for(const f of[-1,1]){const u=new ze(new an(.006,.004,.15,4),c);u.position.set(f*.03,.03,.17),u.rotation.set(1.05,0,f*.35),s.add(u)}s.position.copy(e),this.group.add(s);const h=this._r()*Math.PI*2,p=.45+this._r()*.5;n>0&&(s.visible=!1),this.flies.push({g:s,wings:r,mats:o,age:-n,life:2.9,vy:.75+this._r()*.4,vx:Math.cos(h)*p,vz:Math.sin(h)*p,ph:this._r()*Math.PI*2,flap:15+this._r()*5})}beginFinale(){let e=0;for(const t of this.cocoons)t.occupied&&(t.cracked=!1,t.hatch=-e*.22,e++);this.flockT=e*.22+.55}spawnFlock(e){const t=this.flockMau!==null?[this.flockMau]:e.worms.map(s=>s.color),n=Math.max(6,t.length*3);for(let s=0;s<n;s++){const o=this._r()*Math.PI*2,r=this._r()*.7,a=new I(Math.cos(o)*r,Ft+.2+this._r()*.5,Math.sin(o)*r);this.flyOut(a,t[s%t.length],s*.09)}e.worms.forEach(s=>this.spawn(gt(e.grid,s.cocoon,Ft+.5),s.color,6,"spark"))}_r(){return this._seed=this._seed*1103515245+12345&2147483647,this._seed/2147483647}applyStep(e){const t=this.level.worms[e.worm];if(!t||t.home||t.cells.length<2)return!1;const n=this.level.worms.map(c=>c.home),s=e.end===0?t.cells.length-1:0,o={end:e.end,cell:t.cells[s],track:t.tracks[s]},r=Yu(this.level,e);if(!r)return!1;this.clearHint(),this.moves+=ju(this.level,e),this.level=r,this.syncCoc();for(let c=0;c<r.worms.length;c++){const l=r.worms[c];!n[c]&&l.home?(this.worms[c].burrow(gt(r.grid,l.cocoon,.62),e.end),this.cocoons[c]&&(this.cocoons[c].occupied=!0),this.spawn(gt(r.grid,l.cocoon,Ft+.25),l.color,10,"spark"),this.spawn(gt(r.grid,l.cocoon,Ft+.25),16777215,5,"spark")):l.home||this.worms[c].sync(l,r.grid)}const a=r.worms[e.worm];if(!a.home&&a.cells.length){const c=e.end===0?a.cells[0]:a.cells[a.cells.length-1];this.spawn(gt(r.grid,c,Ft-.3),15391152,3,"dust"),this.emitStepFx(c),this.emitStepFx(o.cell,.55)}for(let c=0;c<this.rockMeshes.length;c++){const l=r.rocks?.[c];if(l===void 0)continue;const h=gt(r.grid,l,Be*.26);this.rockTo[c].equals(h)||(this.rockTo[c].copy(h),this.spawn(gt(r.grid,l,Ft-.2),gn.rock,5,"dust"),this.emitStepFx(l))}return gs(r)&&!this.celebrated&&(this.celebrated=!0,this.finaleCho=!0),!0}writePads(){if(this.pads){for(let e=0;e<this.padPos.length;e++){const t=this.padT[e];let n=.055,s=1;if(t>=0){const o=t/Jh,r=Math.sin(o*Math.PI*2.4)*Math.exp(-3*o);n+=r*.34*this.padAmp[e],s=1+r*.62*this.padAmp[e]}this.dummyPad.position.set(this.padPos[e].x,n,this.padPos[e].z),this.dummyPad.scale.set(1,s,1),this.dummyPad.updateMatrix(),this.pads.setMatrixAt(e,this.dummyPad.matrix)}this.pads.instanceMatrix.needsUpdate=!0}}emitStepFx(e,t=1){const n=this.padOf[e];n!==void 0&&n>=0&&(this.padT[n]=0,this.padAmp[n]=t)}syncCoc(){const e=this.level.steps??0;for(const{mesh:t,t:n}of this.cocMeshes){const s=qu(n,e);t.position.y=s?-.28:.31}}solved(){return gs(this.level)}wormLag(e){return this.worms[e]?.lag()??0}strain(e,t,n,s){this.worms[e]?.strain(n,s,t)}update(e){this.t+=e;for(const n of this.gioUniforms)n.value=this.t;for(const n of this.worms)n.update(e);this.updateAim(e),this.updateHint(e),this.flockT>0&&(this.flockT-=e,this.flockT<=0&&this.spawnFlock(this.level));let t=!1;for(let n=0;n<this.padT.length;n++)this.padT[n]<0||(this.padT[n]+=e,this.padT[n]>=Jh&&(this.padT[n]=-1),t=!0);t&&this.writePads();for(let n=0;n<this.rockMeshes.length;n++){const s=this.rockMeshes[n];s.position.distanceToSquared(this.rockTo[n])>1e-6&&s.position.lerp(this.rockTo[n],Math.min(1,e*11))}for(let n=this.flies.length-1;n>=0;n--){const s=this.flies[n];if(s.age+=e,s.age<0)continue;s.g.visible=!0;const o=s.age,r=Math.sin(o*s.flap+s.ph),a=s.vy+Math.max(0,r)*.85-.25,c=(s.vx+Math.sin(o*2.3+s.ph)*.5)*e,l=(s.vz+Math.cos(o*1.9+s.ph*1.7)*.5)*e;if(s.g.position.x+=c,s.g.position.y+=a*e,s.g.position.z+=l,c*c+l*l>1e-8){let u=Math.atan2(c,l)-s.g.rotation.y;u=Math.atan2(Math.sin(u),Math.cos(u)),s.g.rotation.y+=u*Math.min(1,e*6)}s.g.rotation.z=Math.sin(o*1.9+s.ph)*.16;const h=r*.85;s.wings[0].rotation.z=.35+h,s.wings[1].rotation.z=-.35-h;const p=1-Math.max(0,(s.age-(s.life-.7))/.7);for(const f of s.mats)f.opacity=p;if(s.age>=s.life){this.group.remove(s.g),s.g.traverse(f=>{const u=f;u.geometry&&u.geometry!==this.wingGeo&&u.geometry.dispose()});for(const f of s.mats)f.dispose();this.flies.splice(n,1)}}for(let n=this.fx.length-1;n>=0;n--){const s=this.fx[n];s.age+=e;const o=Math.min(1,s.age/s.life),r=1-Math.pow(1-o,3);if(s.kind==="ring"){const a=s.from+(s.to-s.from)*r;s.m.scale.set(a,a,a)}else s.m.scale.set(1-.55*r,s.from+(s.to-s.from)*r,1-.55*r);s.m.material.opacity=Math.max(0,(1-o)*s.mo),o>=1&&(this.group.remove(s.m),s.m.geometry.dispose(),s.m.material.dispose(),this.fx.splice(n,1))}for(let n=this.parts.length-1;n>=0;n--){const s=this.parts[n];s.age+=e,s.vel.y-=s.grav*e,s.m.position.addScaledVector(s.vel,e);const o=1-s.age/s.life;s.m.material.opacity=Math.max(0,o),s.m.scale.setScalar(Math.max(.001,s.m.scale.x*(1-e*1.2))),s.age>=s.life&&(this.group.remove(s.m),s.m.material.dispose(),this.parts.splice(n,1))}}};js.HINT_SEC=4.5;let Pc=js;const he=i=>document.getElementById(i),eu='<svg class="ad-glyph" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2f9e44"/><rect x="5" y="13" width="22" height="14" rx="2.8" fill="#fff"/><path d="M14 17 L21.5 20 L14 23 Z" fill="#1f5d24"/><rect x="5" y="6" width="22" height="5.6" rx="1.4" fill="#fff"/><path d="M7.8 6 L10.3 6 L8.1 11.6 L5.6 11.6 Z" fill="#1f5d24"/><path d="M13 6 L15.5 6 L13.3 11.6 L10.8 11.6 Z" fill="#1f5d24"/><path d="M18.2 6 L20.7 6 L18.5 11.6 L16 11.6 Z" fill="#1f5d24"/><path d="M23.4 6 L25.9 6 L23.7 11.6 L21.2 11.6 Z" fill="#1f5d24"/></svg>';async function Y_(){const i=await Hv({saveNamespace:"cocoon-crossing",transparent:!0,bloom:!0,grade:{saturation:1.08,contrast:1.01,brightness:.02,tint:[1.03,1,.95]},preserveDrawingBuffer:!1}),{scene:e,camera:t,renderer:n}=i,s=window.matchMedia?.("(pointer: coarse)")?.matches??!1;s&&n.setPixelRatio(Math.min(window.devicePixelRatio,1.5)),n.shadowMap.enabled=!0,n.shadowMap.type=nu;const o=new bv(15135487,5797423,1);e.add(o);const r=new Rh(16774109,1.85);r.position.set(6,12,5),r.castShadow=!0,r.shadow.mapSize.set(s?512:1024,s?512:1024),r.shadow.camera.near=1,r.shadow.camera.far=60;const a=r.shadow.camera;a.left=-12,a.right=12,a.top=12,a.bottom=-12,a.updateProjectionMatrix(),e.add(r);const c=new Rh(14084351,.32);c.position.set(-8,6,-6),e.add(c);const l=b=>{const D=nr(b);W_(D),o.color.setHex(D.den.troi),o.groundColor.setHex(D.den.datPhanXa),o.intensity=D.den.hemi,r.color.setHex(D.den.key),r.intensity=D.den.keyI,c.color.setHex(D.den.bu),c.intensity=D.den.buI},h=new Pc;e.add(h.group);const p=new Mc,f=new pr(Jv),u=()=>{p.running&&te||(p.resume(),te=!0,Ce())};for(const b of["pointerdown","touchend","keydown","click"])window.addEventListener(b,u,{capture:!0,passive:!0});h.onCocoonSealed=()=>{p.play("star")},i.services.platform.onMuteChange?.(b=>p.setMuted(b));let g=0,_,d=!1,m=0,v=.72,x=20;const M=.42,P=1.15,T=()=>{const b=Math.sin(v),D=Math.cos(v);t.position.set(x*b*Math.sin(m),x*D,x*b*Math.cos(m)),t.lookAt(0,0,0)},R=nt.reduce((b,D)=>Math.max(b,D.level.grid.W,D.level.grid.H),1),k=()=>{const b=(window.innerWidth||1)/(window.innerHeight||1),D=R*Be*(b<.85?1.08:1.3),J=t.fov*Math.PI/180,le=D/2/Math.tan(J/2),be=D/2/Math.tan(2*Math.atan(Math.tan(J/2)*b)/2);x=Math.max(le,be)*1.02,T()},H=()=>{const b=h.level.minMoves,D=h.level.moveBudget,le=D-h.moves<=3?' class="low"':"";he("moves").innerHTML=`<b${le}>${h.moves}</b>/${D} <small>${Q("hud.moves")}</small>`,he("best").textContent=b>0?`${Q("hud.best",{n:b})}${h.moves===b?" ✓":""}`:"",he("lvname").textContent=z?Ea()==="ru"?"🍃 Дзен":"🍃 Zen":`${g+1}. ${Os(nt[g].name)}`,hd()};let y=!1,w=null;const G=()=>Ac(Kt())%Math.min(nt.length,80);let z=!1,B=null,ie=0,V=!1;const ce=b=>{y=!1,z=b!==void 0,g=Math.max(0,Math.min(g,nt.length-1)),_=as(b??nt[g].level),l(L.equippedChuDe()),h.load(as(_),Xn(L.equippedSkin())),d=!1,At=[],he("win").classList.remove("show"),he("lose").classList.remove("show"),Bi(),k(),H(),kt(),rl(),Ar.length=0,fd(_),ul(!fo)},ee=new Cv,Te=new Se,Re=new si(new I(0,1,0),0),Me=new I,$e=n.domElement;let ve=null,ne=[],me=!1,we=!1,xe=0;const He=new I,Ue=new ze(new En(Be*.5,.06,8,24),new Xe({color:16777215,emissive:16777215,emissiveIntensity:.9,roughness:.4}));Ue.rotation.x=Math.PI/2,Ue.visible=!1,e.add(Ue);const je=b=>{const D=$e.getBoundingClientRect();return Te.x=(b.clientX-D.left)/D.width*2-1,Te.y=-((b.clientY-D.top)/D.height)*2+1,ee.setFromCamera(Te,t),ee.ray.intersectPlane(Re,Me)?Me.clone():null},fe=(b,D)=>{const J=h.level.worms[b];return D===0?J.cells[0]:J.cells[J.cells.length-1]},q=b=>{const D=[],J=(Be*1.2)**2,le=h.level.grid;return h.level.worms.forEach((be,se)=>{if(!be.home)for(const Oe of[0]){const ct=Oe===0?be.cells[0]:be.cells[be.cells.length-1],Rt=gt(le,ct,Ft).distanceToSquared(b);Rt<J&&D.push({worm:se,end:Oe,d:Rt})}}),D.sort((be,se)=>be.d-se.d),D.map(({worm:be,end:se})=>({worm:be,end:se}))},A=.5,oe=()=>{if(!ve||d)return;const b=h.level.grid,D=gt(b,fe(ve.worm,ve.end),0),J=(He.x-D.x)/Be,le=(He.z-D.z)/Be;if(Math.abs(J)<A&&Math.abs(le)<A){we=!1;return}const be=J>0?0:1,se=le>0?2:3,Oe=Math.abs(J)>=Math.abs(le)?[be,se]:[se,be],ct=Vt=>n_(Vt)===0?Math.abs(J):Math.abs(le),Rt=Oe.filter((Vt,en)=>en===0||ct(Vt)>=A);if(h.wormLag(ve.worm)>Be*.5)return;const at=fe(ve.worm,ve.end),xt=[ve];if(!me)for(const Vt of ne)Vt.worm===ve.worm&&Vt.end===ve.end||fe(Vt.worm,Vt.end)===at&&xt.push(Vt);for(const Vt of Rt)for(const en of xt){const Vr={level:as(h.level),moves:h.moves};if(h.applyStep({worm:en.worm,end:en.end,dir:Vt})){en!==ve&&(ve=en,h.aim(en.worm,en.end)),me=!0,Ts(Vr);const Mo=h.level.worms[ve.worm].home;Mo?p.play("boost"):(p.play("tap",ve.worm%2*3+xe%5),xe++),we=!1,H(),Mo&&(ve=null,Ue.visible=!1,h.aim(-1)),X();return}}const Gt=Math.hypot(J,le)||1;h.strain(ve.worm,ve.end,J/Gt,le/Gt),we||(p.play("drop"),we=!0)},$=b=>{d||(d=!0,ve=null,we=!1,Ue.visible=!1,h.aim(-1),p.play("drop",2),b?vl(!0):setTimeout(()=>{d&&!h.solved()&&vl(!1)},700))},X=()=>{if(!d){if(h.solved()){if(d=!0,ve=null,we=!1,Ue.visible=!1,h.aim(-1),y){const b=L.markDailyDone();w=b.already?null:{sp:b.sp,coins:b.coins},Ae()}else z?L.placeCocoon()&&Fe():ho(g,h.moves);p.play("combo",3),setTimeout(()=>{d&&h.solved()&&yd()},4200);return}h.moves>=h.level.moveBudget&&$(!1)}};let j=null;$e.addEventListener("pointerdown",b=>{if(u(),ul(!1),d)return;$e.setPointerCapture(b.pointerId);const D=je(b),J=D?q(D):[];J.length&&D?(ve=J[0],fo||(fo=!0,ae.set("learnedDrag",!0)),ne=J,me=!1,He.copy(D),xe=0,h.aim(ve.worm,ve.end)):j={x:b.clientX,y:b.clientY}}),$e.addEventListener("pointermove",b=>{if(ve&&!d){const D=je(b);D&&He.copy(D)}else j&&(m-=(b.clientX-j.x)*.006,v=Math.max(M,Math.min(P,v-(b.clientY-j.y)*.006)),j={x:b.clientX,y:b.clientY},T())});const ue=()=>{ve=null,ne=[],me=!1,j=null,we=!1,Ue.visible=!1,h.aim(-1)};$e.addEventListener("pointerup",()=>{ue(),_d()}),$e.addEventListener("pointercancel",ue);const ae=i.services.save;let C=!1,S=!1,F=!1,W=ae.get("sfxOn",!0),Y=ae.get("musicOn",!0);f.setTrack(ae.get("musicTrack",0)),f.setVolume(1.6);let te=!1;const Ce=()=>{const b=S||C||F;p.setMuted(b||!W),b?p.suspend():p.resume();const D=b||!Y;f.setMuted(D),D?f.suspend():te&&f.start()};i.services.platform.onMuteChange?.(b=>{S=b,Ce()}),Ce();const ge=["howto","paused","map","win","chuong","shop","login","ach","meadow"],pe=()=>ge.some(b=>he(b).classList.contains("show")),Ne=i.services.platform;Zv(Gv({supported:Xu,platform:Ne})),jv();const de=b=>Q(`obs.${b.id}`),Pe=b=>Q(`obs.${b.id}.t`),Ze=b=>Q(`ach.${b.id}`),Ye=b=>Q(`ach.${b.id}.d`),Ee=b=>Q(`skin.${b.id}`),Ve=b=>Q(`skin.${b.id}.d`),Ke=b=>Q(`scene.${b.id}`),ht=b=>Q(`scene.${b.id}.d`),N=b=>Q(`help.${b.id}`),_e=b=>Q(`help.${b.id}.d`),Z=b=>Q(`bfly.${b}`);let re=!1,ke=!1;const De=1100;let rt=!1,Ct=0,Yt;const ut=()=>{rt||(rt=!0,Ne.gameplayStart())},Jt=()=>{rt&&(rt=!1,Ct=Date.now(),Ne.gameplayStop())},Mn=b=>{if(b===re)return;if(re=b,clearTimeout(Yt),!b){Jt();return}const D=Math.max(0,De-(Date.now()-Ct));D===0?ut():Yt=setTimeout(()=>{re&&ut()},D)},pi=()=>Mn(ke&&!d&&!C&&!document.hidden&&!pe());i.services.ads.gameplayLive=()=>re,i.services.ads.onAdChange(b=>{C=b,i.setPaused(b||ge.filter(D=>D!=="win").some(D=>he(D).classList.contains("show"))),b?(p.setMuted(!0),p.suspend()):Ce()}),document.addEventListener("visibilitychange",pi),document.addEventListener("visibilitychange",()=>{F=document.visibilityState==="hidden",Ce()});const Bi=()=>{const b=pe();i.setPaused(ge.filter(D=>D!=="win").some(D=>he(D).classList.contains("show"))),b&&ue(),he("helpers").style.display=b?"none":"",pi()},wt=b=>{he(b).classList.add("show"),Bi()},ft=b=>{he(b).classList.remove("show"),Bi()},et=(b,D)=>{const J=document.getElementById(b);if(!J){const le=`[cocoon] onTap: no element with id="${b}" — HTML and main.ts are out of sync`;console.error(le);return}J.addEventListener("click",()=>{u(),p.play("tap"),D()})},mi=()=>{const b=he("pause-music");b.textContent=Q(Y?"btn.on":"btn.off"),b.classList.toggle("off",!Y);const D=he("pause-track");D.textContent=window.innerWidth<=430?"🎵":`🎵 ${f.trackName}`,D.classList.toggle("off",!Y),D.title=Q("pause.musicNow",{name:f.trackName})},Kn=()=>{const b=he("pause-sound");b.textContent=Q(W?"btn.on":"btn.off"),b.classList.toggle("off",!W)};Kn(),mi(),et("howto-ok",()=>ft("howto")),et("howto-x",()=>ft("howto")),et("btn-meadow",()=>{Nt(),wt("meadow")}),et("meadow-x",()=>{ft("meadow"),clearInterval(Ie)}),et("meadow-close",()=>{ft("meadow"),clearInterval(Ie)}),et("paused-x",()=>ft("paused")),et("map-x",()=>ft("map")),et("login-x",()=>ft("login")),et("btn-pause",()=>wt("paused")),et("pause-resume",()=>ft("paused")),et("pause-howto",()=>{he("paused").classList.remove("show"),ol(0),wt("howto")}),et("pause-daily",()=>{ft("paused"),vo(),wt("login")}),et("pause-ach",()=>{ft("paused"),gl()}),et("pause-restart",()=>{ft("paused"),it()}),et("pause-next",()=>{if(ft("paused"),z&&B){ie=(ie+1)%B.length,ce(B[ie]);return}g=(g+1)%nt.length,ce()});const Ht=new Set(ae.get("cleared",[])),gi=b=>b===0||Ht.has(b-1),Un=new Map(Object.entries(ae.get("bestMoves",{})).map(([b,D])=>[+b,D])),lo=()=>ae.set("bestMoves",Object.fromEntries(Un)),ho=(b,D,J=!0)=>{const le=Un.get(b);(le===void 0||D<le)&&(Un.set(b,D),lo()),!Ht.has(b)&&(Ht.add(b),ae.set("cleared",[...Ht]),J&&ye(b,D),J&&L.placeCocoon()&&Fe(),Es())};let Fn=null;const Es=()=>{for(const b of Vh()){const D=(b.chuong-1)*Gh-1;D<0||!Ht.has(D)||L.grantChuDe(b.id)&&(Fn=b)}},E=b=>{const D=Un.get(b);return D===void 0?0:Hr(D,nt[b].level.minMoves)},U=()=>nt.reduce((b,D,J)=>b+E(J),0),K=b=>{const D=E(b),J=nt[b].level.minMoves;return D===0||D>=3||J<=0?null:D===1?Math.ceil(J*1.5):J},L=new C_(ae),O=b=>L.use(b)?(kt(),!0):!1,ye=(b,D)=>{const J=L.payLevel(b,Hr(D,nt[b].level.minMoves)),le=L.pendingStarMilestones(U());let be=0;for(const se of le)be+=L.claimStarMilestone(se.at,U());Ae(),kt(),jn(),be>0?mt(Q("msg.starBonus",{at:le[le.length-1].at,bonus:be})):J>0&&mt(`+${J} coins`)},Ae=()=>{he("coins").textContent=String(L.coins)};let Ie;const Fe=()=>{he("btn-meadow").classList.toggle("dot",L.cocoonReady())},Je=()=>{const b=L.buomDaChon();h.setFlockColor(b>=0?parseInt(Xh[b].slice(1),16):null)},tt=b=>{const D="#"+[1,3,5].map(J=>Math.round(parseInt(b.slice(J,J+2),16)*.68).toString(16).padStart(2,"0")).join("");return`<svg class="bf-ico" viewBox="0 0 32 28" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M15 14C9 2 1 3 2.6 11c1 5 7.4 4 12.4 3z" fill="${b}"/><path d="M17 14c6-12 14-11 12.4-3-1 5-7.4 4-12.4 3z" fill="${b}"/><path d="M15 15c-5 9-11 9-10 3 .8-4.6 6-4.2 10-3z" fill="${D}"/><path d="M17 15c5 9 11 9 10 3-.8-4.6-6-4.2-10-3z" fill="${D}"/><ellipse cx="16" cy="14.6" rx="1.4" ry="6.2" fill="#2f2436"/><path d="M15.4 9.2 12.9 5.6M16.6 9.2 19.1 5.6" stroke="#2f2436" stroke-width="1.1" stroke-linecap="round" fill="none"/></svg>`},Ge=()=>{const b=L.meadowList(),D=us.map(()=>-1);for(const le of b)le.r>D[le.sp]&&(D[le.sp]=le.r);const J=D.filter(le=>le>=0).length;he("meadow-grid").innerHTML=us.map((le,be)=>{const se=D[be],Oe=Z(be),ct=se>=0?`${Q(`rar.${se}`)} ${Oe}`:Q("rar.notfound",{name:Oe}),Rt=L.buomDaChon()===be;return`<div class="bf${se>=0?` have r${se}`:""}${Rt?" chon":""}" title="${ct}">${tt(Xh[be])}<span class="nm">${Oe}</span></div>`}).join(""),he("meadow-sub").textContent=Q("meadow.sub",{owned:J,total:us.length,raised:L.meadowCount()}),[...he("meadow-grid").querySelectorAll(".bf")].forEach((le,be)=>{le.onclick=()=>{if(D[be]<0){p.play("tap"),mt(Q("msg.raiseFirst",{art:/^[AEIOU]/.test(us[be])?"an":"a",name:Z(be)}));return}const se=L.buomDaChon()===be;L.chonBuom(se?-1:be)&&(p.play("boost"),Je(),Ge(),mt(se?Q("msg.flockOff"):Q("msg.flockOn",{name:Z(be)})))}})},pt=()=>{const b=he("cocoon-slot");if(!L.hasCocoon()){b.className="",b.innerHTML=`<div class="big">🌱</div><div class="t">${Q("meadow.cocoonEmpty")}</div>`;return}if(!L.cocoonReady()){b.className="";const D=Math.max(1,Math.ceil(L.cocoonMsLeft()/6e4)),J=Math.floor(D/60),le=D%60,be=Ea()==="ru"?"ч":"h",se=Ea()==="ru"?"м":"m",Oe=J>0?le>0?`${J}${be} ${le}${se}`:`${J}${be}`:`${le}${se}`;b.innerHTML=`<div class="big">🐛</div><div class="t">${Q("meadow.cocoonRipe",{t:Oe})}</div>`;return}b.className="ready",b.innerHTML=`<div class="big">🥚</div><div class="t">${Q("meadow.cocoonReady")}</div><button class="btn" id="cocoon-hatch">${Q("meadow.hatch")}</button>`,he("cocoon-hatch").addEventListener("click",()=>{const D=L.hatchCocoon();if(!D)return;p.play("boost");const J=`${D.r>0?Q(`rar.${D.r}`)+" ":""}${Z(D.sp)}`,le=/^[AEIOU]/.test(J)?"An":"A";b.innerHTML=`<div class="big">🦋</div><div class="t">${Q(D.skinId?"meadow.hatchedSkin":"meadow.hatched",{art:le,name:J,coins:D.coins})}</div>`,Ae(),Fe(),Ge(),D.skinId&&mt(Q("msg.legendarySkin"))},{once:!0})},yt=()=>{const b=nt.findIndex((D,J)=>!Ht.has(J));g=b<0?nt.length-1:b,ce()},Et=()=>{g=G(),ce(),y=!0},Qt=async()=>{if(!V){if(!B){V=!0,mt(Q("msg.zenLoading"));try{B=(await zs(async()=>{const{ZEN:b}=await import("./zen.gen-JYpuYcRg.js");return{ZEN:b}},[],import.meta.url)).ZEN}catch{mt(Q("msg.zenFail"));return}finally{V=!1}}ft("meadow"),ft("map"),clearInterval(Ie),ie=Math.floor(Math.random()*B.length),ce(B[ie]),mt(Q("msg.zenStart"))}},it=()=>{y?Et():z&&B?ce(B[ie]):ce()},We=()=>{const b=L.dailyDone(),D=L.dailyCalendar(7).map(le=>`<span class="dcell${le.done?" done":""}${le.today?" today":""}">${le.done?"🦋":"·"}</span>`).join(""),J=L.dailyStreak();he("daily-card").innerHTML=`<div class="dhead">🗓 Daily Challenge${J>1?` · ${J}-day streak`:""}</div><div class="dcal">${D}</div>`+(b?'<div class="dstate">✓ Solved today — a fresh butterfly waits tomorrow.</div>':`<button class="btn" id="daily-play">▶ Play today's puzzle</button>`),b||he("daily-play").addEventListener("click",()=>{ft("meadow"),clearInterval(Ie),Et()},{once:!0})},Nt=()=>{We(),Ge(),pt(),Fe(),clearInterval(Ie),Ie=setInterval(()=>{he("meadow").classList.contains("show")?pt():clearInterval(Ie)},3e4)};(()=>{const b=`<button class="hb" id="hb-restart" title="${Q("hud.retryTip")}" aria-label="${Q("hud.retryTip")}"><span class="ic">↻</span><span class="lb">${Q("hud.retry")}</span></button>`;he("helpers").innerHTML=b+Zt.map(D=>`
      <button class="hb" id="hb-${D.id}" title="${_e(D)}" aria-label="${N(D)}">
        <span class="ic">${D.icon}</span><span class="lb">${N(D)}</span><span class="badge" id="hb-${D.id}-n">0</span>
      </button>`).join("")})();const kt=()=>{for(const b of Zt){const D=L.helpers[b.id];he(`hb-${b.id}`).classList.toggle("empty",D<=0),he(`hb-${b.id}-n`).textContent=D>0?String(D):"🔒"}vi(bt)},Zn=40;let At=[];const Ts=b=>{At.push(b),At.length>Zn&&At.shift()};let bt=!1,pn=!1;const vi=b=>{he("hb-hint").classList.toggle("nudge",b&&L.helpers.hint>0&&!d&&!pn)},ln=b=>{he("hb-restart").classList.toggle("nudge",b&&!d)},_i=b=>{pn!==b&&(pn=b,ln(b),vi(bt))};let As;const uo=()=>{clearTimeout(As),As=setTimeout(()=>{if(d)return;const b=h.moves,D=h.level.moveBudget-h.moves,J=(le,be)=>{if(!(h.moves!==b||d)){if(_i(le.beTac),le.beTac){$(!0);return}be&&!le.thangDuoc&&po(h.level,D,se=>J(se,!1),Sc*4)}};po(h.level,D,le=>J(le,!0))},700)},hd=()=>{const b=h.level.minMoves;bt=!d&&b>0&&h.moves>=Math.ceil(b*1.5),vi(bt),h.moves>0&&!d?uo():(clearTimeout(As),_i(!1))},ud=he("hint").innerHTML;let sl;const mt=b=>{he("hint").textContent=b,clearTimeout(sl),sl=setTimeout(()=>{he("hint").innerHTML=ud},1800)},dd=["ho.tab.basics","ho.tab.obstacles","ho.tab.modes"],ol=b=>{[...he("howto").querySelectorAll(".ht")].forEach(J=>J.classList.toggle("on",J.dataset.t===String(b))),[...he("howto-tabs").querySelectorAll(".tab")].forEach((J,le)=>J.classList.toggle("on",le===b));const D=he("howto").querySelector(".col-body");D&&(D.scrollTop=0)};he("howto-tabs").innerHTML=dd.map((b,D)=>`<button class="tab${D===0?" on":""}">${Q(b)}</button>`).join(""),[...he("howto-tabs").querySelectorAll(".tab")].forEach((b,D)=>{b.onclick=()=>{p.play("tap"),ol(D)}}),he("howto-obs").innerHTML=Ta.map(b=>`<li><span class="ic">${b.emoji}</span><span><b>${de(b)}</b> — ${Pe(b)}</span></li>`).join("");const zi=new Set(ae.get("seenObstacles",[])),Ar=[];let Cr;const rl=()=>{clearTimeout(Cr),he("tip").classList.remove("show")},Rr=()=>{const b=Ar.shift();if(!b){rl();return}he("tip-ic").textContent=b.emoji,he("tip-name").textContent=de(b),he("tip-txt").textContent=Pe(b),he("tip").classList.add("show"),p.play("tap"),clearTimeout(Cr),Cr=setTimeout(Rr,7e3)};et("tip-ok",Rr);const fd=b=>{const D=Ta.filter(J=>!zi.has(J.id)&&J.has(b));D.length&&(D.forEach(J=>zi.add(J.id)),ae.set("seenObstacles",[...zi]),Ar.push(...D),Rr())};let fo=ae.get("learnedDrag",!1),Cs=-1,al;const pd=6e3,Pr=new I,cl=()=>{Cs=-1,he("wormtip").classList.remove("show")},md=()=>h.level.worms.findIndex(b=>!b.home&&b.cells.length>0),ll=()=>{if(Cs<0)return;const b=h.level.worms[Cs];if(!b||b.home||!b.cells.length){cl();return}Pr.copy(gt(h.level.grid,b.cells[0],Ft+.55)).project(t);const D=$e.getBoundingClientRect(),J=he("wormtip"),le=J.offsetWidth/2,be=D.left+(Pr.x*.5+.5)*D.width;J.style.left=`${Math.round(Math.min(Math.max(be,le+6),window.innerWidth-le-6))}px`,J.style.top=`${Math.round(D.top+(-Pr.y*.5+.5)*D.height)}px`},hl=()=>{if(d||pe())return;const b=md();b<0||(Cs=b,he("wormtip").classList.add("show"),ll())},ul=b=>{clearTimeout(al),cl(),!d&&(b?hl():al=setTimeout(hl,pd))},kr=b=>{const D=Zt.find(J=>J.id===b);mt(Q("msg.outOf",{name:N(D)})),ml()};let Lr=!1,gd=0;const Dr=new Map;let xi=null;try{xi=new Worker(new URL(""+new URL("hint.worker-DvzlKoGh.js",import.meta.url).href,import.meta.url),{type:"module"}),xi.onmessage=b=>{const D=Dr.get(b.data.id);D&&(Dr.delete(b.data.id),D(b.data))},xi.onerror=()=>{xi=null}}catch{xi=null}const po=(b,D,J,le=Sc)=>{if(!xi){J(d_(b,D,le));return}const be=++gd;Dr.set(be,J),xi.postMessage({id:be,level:as(b),nodeCap:le,conLai:D})};et("hb-hint",()=>{if(d)return;if(L.helpers.hint<=0){kr("hint");return}if(Lr)return;Lr=!0,he("hb-hint").classList.add("thinking");const b=h.moves;po(h.level,h.level.moveBudget-h.moves,({move:D,beTac:J})=>{if(Lr=!1,he("hb-hint").classList.remove("thinking"),h.moves!==b||d)return;if(J){_i(!0),$(!0);return}if(!D){mt(Q("msg.stillSearching"));return}if(!O("hint"))return;const le=h.level.worms[D.worm],be=D.end===0?le.cells[0]:le.cells[le.cells.length-1];h.showHint(D.worm,D.end,ui(h.level.grid,be,D.dir)),p.play("tap",6)})}),et("hb-restart",()=>it());const dl=()=>{if(!At.length||L.helpers.undo<=0||!O("undo"))return;const b=At.pop();h.load(as(b.level),Xn(L.equippedSkin())),h.moves=b.moves,ve=null,we=!1,Ue.visible=!1,k(),H(),p.play("drop")};et("hb-undo",()=>{if(!d){if(!At.length){mt(Q("msg.nothingUndo"));return}if(L.helpers.undo<=0){kr("undo");return}dl()}}),et("hb-skip",()=>{if(d)return;if(y){mt(Q("msg.noSkipDaily"));return}if(z&&B){ie=(ie+1)%B.length,ce(B[ie]),mt(Q("msg.zenNew"));return}if(L.helpers.skip<=0){kr("skip");return}if(!O("skip"))return;const b=nt[g].level.minMoves;if(ho(g,b>0?Math.ceil(b*1.5)+1:1,!1),g>=nt.length-1){Vi(),wt("map");return}g++,ce()});const Hi=new Xv(ae,1/0),mo="freecoins",go="refill";Hi.register({id:mo,dailyMax:8,cooldownSec:45},{id:go,dailyMax:10,cooldownSec:30});let Ir=!1;const fl=async(b,D)=>{if(Ir)return!1;const J=Hi.check(b);if(!J.ok)return p.play("tap"),mt(J.reason==="cooldown"?`⏳ ${J.label}`:`🔒 ${J.label}`),!1;Ir=!0;try{return await i.services.ads.rewarded()?(Hi.consume(b),mt(D()),p.play("combo",4),!0):(mt(Q("msg.noAd")),!1)}finally{Ir=!1,Ae(),kt(),Rs()}},yn=(b,D,J,le,be,se)=>`<div class="srow${be?"":" off"}"${se?` data-ad="${se.offer}" data-ad-sub="${se.okSub}"`:""}>
       <span class="sic">${b}</span>
       <span class="stxt"><b>${D}</b><small>${J}</small></span>
       <button class="sbtn" ${be?"":"disabled"}>${le}</button>
     </div>`,Nr=[],pl=[{id:"qua",ten:"tab.free"},{id:"mon",ten:"tab.helpers"},{id:"da",ten:"tab.skins"},{id:"canh",ten:"tab.scenes"}];let Ur="qua";const Rs=()=>{if(!he("shop").classList.contains("show"))return;he("shop-coins").textContent=String(L.coins),Nr.length=0;const b=[],D=(se,Oe,ct)=>{se===Ur&&(b.push(Oe),Nr.push(ct))},J=L.dailyReady();D("qua",yn("🎁",Q("login.reward"),Q(J?"login.comeDaily":"login.comeTomorrow"),Q(J?"btn.free":"btn.claimed"),J),()=>{const se=L.claimDaily();se&&(p.play("boost"),mt(Q("coins.plus",{n:se})))});const le=Hi.check(mo),be=Q("deal.watchLeft",{n:le.left});if(D("qua",yn(eu,Q("deal.freeCoins"),le.ok?be:le.label,`+${Ca}`,le.ok,{offer:mo,okSub:be}),()=>void fl(mo,()=>(L.earn(Ca),Q("coins.plus",{n:Ca})))),L.starterAvailable()&&D("qua",yn("🎉",Q("deal.starter"),Q("deal.starterDesc",{n:ed}),`${Ec}`,L.coins>=Ec),()=>{L.buyStarter()&&(p.play("boost"),mt(Q("msg.starterEnjoy")))}),L.dealReady()){const se=Zt.find(Oe=>Oe.id===L.dealHelper());D("qua",yn(se.icon,Q("deal.todays"),Q("deal.todaysDesc",{name:N(se),q:yr}),`${L.dealPrice()}`,L.coins>=L.dealPrice()),()=>{L.buyDeal()&&(p.play("boost"),mt(Q("deal.dealPlus",{n:yr,name:N(se)})))})}for(const se of Zt){if(L.helpers[se.id]>0)continue;const Oe=Hi.check(go),ct=Q("deal.watchLeft",{n:Oe.left});D("mon",yn(eu,Q("deal.freeItem",{name:N(se)}),Oe.ok?ct:Oe.label,"+1",Oe.ok,{offer:go,okSub:ct}),()=>void fl(go,()=>(L.add(se.id,1),Q("msg.plusOne",{name:N(se)})))),D("mon",yn(se.icon,Q("deal.itemNow",{name:N(se)}),Q("deal.outRefill",{name:N(se)}),`${Tc}`,L.coins>=Tc),()=>{L.buyRefill(se.id)&&(p.play("boost"),mt(Q("msg.plusOne",{name:N(se)})))})}for(const se of Zt)D("mon",yn(se.icon,Q("deal.packRow",{name:N(se),q:xr}),Q("deal.packDesc",{desc:_e(se),n:L.helpers[se.id]}),`${Mr}`,L.coins>=Mr),()=>{L.buyPack(se.id)&&(p.play("boost"),mt(Q("msg.plusItem",{n:xr,name:N(se)})))});D("mon",yn("🧰",Q("deal.mega"),Q("deal.megaDesc",{n:wc,count:Zt.length}),`${bc}`,L.coins>=bc),()=>{L.buyMega()&&(p.play("boost"),mt(Q("msg.megaPack")))});for(const se of Qu()){const Oe=L.ownsSkin(se.id),ct=L.equippedSkin()===se.id;D("da",yn(se.icon,Ee(se),Oe?Ve(se):Q("skin.wormSuffix",{desc:Ve(se)}),ct?Q("btn.worn"):Oe?Q("btn.wear"):`${se.price}`,ct?!1:Oe||L.coins>=se.price),()=>{if(Oe){L.equipSkin(se.id)&&(p.play("tap",6),mt(Q("msg.skinOn",{name:Ee(se)})),it());return}L.buySkin(se.id)&&(p.play("boost"),mt(Q("msg.skinUnlocked",{name:Ee(se)})),it())})}for(const se of Vh()){const Oe=L.ownsChuDe(se.id),ct=L.equippedChuDe()===se.id,Rt=(se.chuong-1)*Gh;D("canh",yn(se.icon,Ke(se),Oe?ht(se):Q("shop.chapterReward",{n:se.chuong}),ct?Q("btn.on"):Oe?Q("btn.use"):`🔒 ${Rt}`,Oe&&!ct),()=>{L.equipChuDe(se.id)&&(p.play("tap",6),mt(Q("msg.sceneOn",{name:Ke(se)})),it())})}for(const se of y_()){const Oe=L.ownsChuDe(se.id),ct=L.equippedChuDe()===se.id;D("canh",yn(se.icon,Ke(se),Oe?ht(se):Q("scene.themeSuffix",{desc:ht(se)}),ct?Q("btn.on"):Oe?Q("btn.use"):`${se.price}`,ct?!1:Oe||L.coins>=se.price),()=>{if(Oe){L.equipChuDe(se.id)&&(p.play("tap",6),mt(Q("msg.sceneOn",{name:Ke(se)})),it());return}L.buyChuDe(se.id)&&(p.play("boost"),mt(Q("msg.sceneUnlocked",{name:Ke(se)})),it())})}he("shop-tabs").innerHTML=pl.map(se=>`<button class="tab${se.id===Ur?" on":""}">${Q(se.ten)}</button>`).join(""),[...he("shop-tabs").querySelectorAll(".tab")].forEach((se,Oe)=>{se.onclick=()=>{Ur=pl[Oe].id,Rs()}}),he("shop-body").innerHTML=b.length?b.join(""):`<div class="srow off"><span class="sic">✓</span><span class="stxt"><b>${Q("shop.allDone")}</b><small>${Q("shop.comeMore")}</small></span></div>`,[...he("shop-body").querySelectorAll(".srow")].forEach((se,Oe)=>{const ct=se.querySelector(".sbtn");ct.onclick=()=>{ct.disabled||(Nr[Oe](),Ae(),kt(),Rs(),jn())}}),he("shop-next").textContent=(()=>{const se=L.nextStarMilestone(U());return se?Q("shop.starNext",{have:U(),at:se.at,coins:se.coins}):Q("shop.starAll",{have:U()})})()};setInterval(()=>{if(he("shop").classList.contains("show"))for(const b of[...he("shop-body").querySelectorAll(".srow[data-ad]")]){const D=Hi.check(b.dataset.ad??""),J=b.querySelector("small");J&&(J.textContent=D.ok?b.dataset.adSub??"":D.label),b.classList.toggle("off",!D.ok);const le=b.querySelector(".sbtn");le&&(le.disabled=!D.ok)}},1e3);const ml=()=>{wt("shop"),Rs()};et("btn-zen",()=>void Qt()),et("map-zen",()=>void Qt()),et("shop-close",()=>ft("shop")),et("btn-shop",ml),et("shop-x",()=>ft("shop"));const vd="Keystone ",Mi=()=>({cleared:Ht.size,stars:U(),perfect:nt.reduce((b,D,J)=>b+(E(J)>=3?1:0),0),streak:L.loginClaimedCount(),skins:L.ownedSkinCount(),keystone:nt.reduce((b,D,J)=>b+(D.name.startsWith(vd)&&Ht.has(J)?1:0),0)}),Fr=b=>{if(b.kind==="coins")return L.earn(b.amount),Q("coins.plus",{n:b.amount});if(b.kind==="helper")return L.add(b.helper,b.qty),Q("msg.plusItem",{n:b.qty,name:N(Zt.find(D=>D.id===b.helper))});if(b.kind==="skin"){const D=Xn(b.skin);return L.grantSkin(b.skin),Q("ach.rwSkinUnlocked",{name:Ee(D)})}for(const D of Zt)L.add(D.id,wc);return Q("deal.megaBonus")},Or=()=>{const b=Mi(),D=Bs(b,L.achClaimedSet()),J=Pn.filter(at=>L.isAchClaimed(at.id)).length;he("ach-sub").textContent=D.length?Q("ach.subReady",{n:D.length,got:J,total:Pn.length}):Q("ach.subUnlocked",{got:J,total:Pn.length});const le=at=>{const xt=b[at.metric],Gt=xt>=at.need,Vt=L.isAchClaimed(at.id),en=at.reward,Vr=en.kind==="coins"?`+${en.amount} 💰`:en.kind==="helper"?Q("msg.plusItem",{n:en.qty,name:N(Zt.find(Td=>Td.id===en.helper))}):en.kind==="skin"?Q("ach.rwSkin",{name:Ee(Xn(en.skin))}):Q("deal.mega"),Mo=Vt?"arow got":Gt?"arow done":"arow",bd=Vt?'<span class="atag">✓</span>':Gt?`<button class="sbtn">${Q("btn.claim")}</button>`:`<span class="atag">${Math.min(xt,at.need)}/${at.need}</span>`,Ed=Vt?"":`<span class="abar"><i style="width:${Math.min(100,xt/at.need*100).toFixed(0)}%"></i></span>`;return`<div class="${Mo}" data-id="${at.id}">
        <span class="sic">${at.icon}</span>
        <span class="stxt"><b>${Ze(at)}</b><small>${Ye(at)} · ${Vr}</small>${Ed}</span>${bd}</div>`},be=Pn.filter(at=>b[at.metric]>=at.need&&!L.isAchClaimed(at.id)),se=[];for(const at of new Set(Pn.map(xt=>xt.metric))){const xt=Pn.filter(Gt=>Gt.metric===at&&b[Gt.metric]<Gt.need).sort((Gt,Vt)=>Gt.need-Vt.need);xt.length&&se.push({a:xt[0],sau:xt.slice(1).map(Gt=>Gt.need)})}se.sort((at,xt)=>b[xt.a.metric]/xt.a.need-b[at.a.metric]/at.a.need);const Oe=Pn.filter(at=>L.isAchClaimed(at.id)),ct=(at,xt)=>`<div class="agrp">${at} · ${xt}</div>`;let Rt="";be.length&&(Rt+=ct(Q("ach.ready"),be.length)+be.map(le).join("")),se.length&&(Rt+=ct(Q("ach.progress"),se.length),Rt+=se.map(({a:at,sau:xt})=>le(at)+(xt.length?`<div class="anext">${Q("ach.then",{list:xt.join(" · ")})}</div>`:"")).join("")),Oe.length&&(Rt+=ct(Q("ach.unlocked"),Oe.length)+`<div class="atrophy">${Oe.map(at=>`<span title="${Ze(at)}">${at.icon}</span>`).join("")}</div>`),he("ach-body").innerHTML=Rt,he("ach-all").style.display=be.length>=2?"":"none",he("ach-all").textContent=Q("ach.claimAllN",{n:be.length}),[...he("ach-body").querySelectorAll(".arow.done .sbtn")].forEach(at=>{at.onclick=()=>{const xt=at.closest(".arow").dataset.id,Gt=Pn.find(Vt=>Vt.id===xt);L.isAchClaimed(xt)||Mi()[Gt.metric]<Gt.need||(L.markAchClaimed(xt),mt(Fr(Gt.reward)),p.play("combo",4),Ae(),kt(),Or(),jn())}})};et("ach-all",()=>{const b=Mi(),D=Pn.filter(le=>b[le.metric]>=le.need&&!L.isAchClaimed(le.id));if(!D.length)return;let J=0;for(const le of D){L.markAchClaimed(le.id);const be=L.coins;Fr(le.reward),J+=L.coins-be}p.play("combo",5),mt(J>0?`${D.length} unlocked · +${J} coins`:`${D.length} unlocked`),Ae(),kt(),Or(),jn()});const gl=()=>{wt("ach"),Or()};et("ach-close",()=>ft("ach")),et("ach-x",()=>ft("ach")),et("btn-ach",gl);const jn=()=>{const b=Bs(Mi(),L.achClaimedSet()).length>0,D=L.loginReady();he("btn-ach").classList.toggle("dot",b),he("btn-login").classList.toggle("dot",D);const J=window.matchMedia("(max-width: 560px)").matches;he("btn-pause").classList.toggle("dot",J&&(b||D))},vo=()=>{const b=L.loginClaimIndex(),D=L.loginClaimedCount(),J=L.loginReady();he("login-grid").innerHTML=Gs.map((le,be)=>{const se=le.kind==="coins"?`${le.amount}`:le.kind==="helper"?`${Zt.find(ct=>ct.id===le.helper).icon}×${le.qty}`:"🧰";return`<div class="${be<D?"day got":J&&be===b?"day now":"day"}"><small>${Q("login.dayN",{n:be+1})}</small><b>${se}</b>${be<D?"<i>✓</i>":""}</div>`}).join(""),he("login-claim").style.display=J?"":"none",he("login-close").classList.toggle("ghost",J),he("login-close").textContent=Q(J?"btn.close":"login.doneToday"),he("login-sub").textContent=J?Q("login.day7"):Q("login.streak",{n:D})};et("login-claim",()=>{const b=L.claimLogin();if(!b)return;p.play("combo",3);const D=b.kind==="coins"?Q("coins.plus",{n:b.amount}):b.kind==="helper"?Q("msg.plusItem",{n:b.qty,name:N(Zt.find(J=>J.id===b.helper))}):Q("deal.megaBonus");mt(D),Ae(),kt(),vo(),jn()}),et("login-close",()=>ft("login")),et("btn-login",()=>{vo(),wt("login")});let Br=!1;const _d=()=>{if(!(Br||d||h.moves<1||pe())){if(!L.cocoonReady()&&!L.loginReady()){Br=!0;return}Br=!0,setTimeout(()=>{d||pe()||(L.cocoonReady()?(Nt(),wt("meadow")):L.loginReady()&&(vo(),wt("login")))},450)}},Gi=20,zr=()=>Math.max(1,Math.ceil(nt.length/Gi));let Ps=0;const xd=()=>{const b=he("map-tabs");b.classList.toggle("hidden",zr()<2);let D="";for(let J=0;J<zr();J++){const le=J*Gi,be=Math.min(nt.length,le+Gi);let se=0,Oe=0;for(let Rt=le;Rt<be;Rt++)Ht.has(Rt)&&se++,gi(Rt)&&Oe++;const ct=Oe?se?`${se}/${be-le}`:Q("map.tabStart"):"🔒";D+=`<button class="tab${J===Ps?" on":""}" data-pg="${J}"><span class="rg"><b>${le+1}</b><i>–${be}</i></span><span class="sub">${ct}</span></button>`}b.innerHTML=D},Vi=()=>{he("map-sub").textContent=Q("map.sub",{cleared:Ht.size,total:nt.length,stars:U(),max:nt.length*3}),xd();const b=he("map-play"),D=nt.findIndex((Oe,ct)=>!Ht.has(ct)),J=D<0?nt.findIndex((Oe,ct)=>E(ct)<3):-1;if(J>=0){const Oe=K(J);b.textContent=Oe?Q("map.playStarNeed",{n:J+1,name:Os(nt[J].name),need:Oe}):Q("map.playStar",{n:J+1,name:Os(nt[J].name)}),b.dataset.target=String(J)}else{const Oe=D<0?nt.length-1:D;b.textContent=Q(Ht.has(Oe)?"map.replayName":"map.playName",{n:Oe+1,name:Os(nt[Oe].name)}),b.dataset.target=String(Oe)}const le=Ps*Gi,be=Math.min(nt.length,le+Gi);let se="";for(let Oe=le;Oe<be;Oe++){const ct=nt[Oe],Rt=gi(Oe),at=Rt?(Ht.has(Oe)?"lv done":"lv")+(Oe===g?" now":""):"lv locked",xt=E(Oe),Gt=Rt?`<span class="n">${Oe+1}</span><span class="nm">${Os(ct.name)}</span>`+(xt?`<span class="st">${"★".repeat(xt)}${"☆".repeat(3-xt)}</span>`:""):'<span class="lk">🔒</span>';se+=`<div class="${at}" data-lv="${Rt?Oe:""}">${Gt}</div>`}he("map-grid").innerHTML=se};he("map-tabs").addEventListener("click",b=>{const D=b.target.closest("[data-pg]");if(!D)return;const J=+D.dataset.pg;J!==Ps&&(Ps=J,p.play("tap"),Vi(),he("map-grid").scrollTop=0)}),he("map-grid").addEventListener("click",b=>{const D=b.target.closest(".lv");!D||!D.dataset.lv||(p.play("tap"),g=+D.dataset.lv,ft("map"),ce())}),et("btn-map",()=>{Ps=Math.min(zr()-1,Math.floor(g/Gi)),Vi(),wt("map")}),et("map-close",()=>ft("map")),he("map-play").addEventListener("click",()=>{u(),p.play("boost");const b=Number(he("map-play").dataset.target);g=Number.isFinite(b)?b:0,ft("map"),ce()});const Hr=(b,D)=>D<=0||b<=D?3:b<=Math.ceil(D*1.5)?2:1,_o=b=>b.replace(/\s+\d+$/,""),Md=b=>{if(b+1>=nt.length)return null;const D=_o(nt[b+1].name);if(_o(nt[b].name)===D)return null;let J;for(let le=b+1;le<nt.length&&_o(nt[le].name)===D&&!J;le++)J=Ta.find(be=>!zi.has(be.id)&&be.has(nt[le].level));return{next:D,obs:J}},yd=()=>{if(Ne.happytime(),z&&B){ie=(ie+1)%B.length,ce(B[ie]);return}const b=nt[g].level.minMoves,D=Hr(h.moves,b);if(y){he("win-stars").innerHTML=[0,1,2].map(se=>`<span${se<D?"":' class="off"'}>★</span>`).join("");const be=w;he("win-sub").textContent=be?Q("msg.dailyEarned",{name:Z(be.sp),coins:be.coins}):Q("msg.dailyReplay"),he("win-next").textContent=Q("win.meadow"),wt("win");return}{const se=Bs(Mi(),L.achClaimedSet())[0];he("win-ach").hidden=!se,se&&(he("wa-ic").textContent=se.icon,he("wa-name").textContent=Ze(se),he("wa-rw").textContent=Ye(se))}he("win-stars").innerHTML=[0,1,2].map(be=>`<span${be<D?"":' class="off"'}>★</span>`).join(""),he("win-sub").textContent=b>0?Q("win.movesPar",{n:h.moves,par:b}):Q("win.movesOnly",{n:h.moves});const J=g>=nt.length-1;he("win-next").innerHTML=`${Q(J?"win.levels":"win.next")}<span class="tudi"></span>`;const le=Md(g);if(le){const be=Q(`lv.${_o(nt[g].name)}`),se=Q(`lv.${le.next}`);he("win-sub").innerHTML=Q("win.chapterCleared",{name:be})+"<br>"+(le.obs?Q("win.nextUpObs",{name:se,emoji:le.obs.emoji,obs:de(le.obs)}):Q("win.nextUp",{name:se})),he("win-next").innerHTML=`${Q("win.enter",{name:se})}<span class="tudi"></span>`}Ne.leaderboardReady?.()&&Ne.submitScore?.(U()),wt("win"),yl()},vl=(b=!1)=>{const D=nt[g].level.minMoves,J=L.helpers.undo;he("lose-title").textContent=Q(b?"lose.stuck":"lose.moves"),he("lose-sub").textContent=b?Q("lose.subStuck",{n:h.moves}):Q("lose.subMoves",{n:h.moves,par:D});const le=At[At.length-1];he("lose-undo").style.display="none",he("lose-undo").textContent=Q("lose.undoN",{n:J}),J>0&&le&&po(le.level,le.level.moveBudget-le.moves,({thangDuoc:be})=>{!be||!he("lose").classList.contains("show")||(he("lose-undo").style.display="")}),wt("lose")};et("lose-retry",()=>{ft("lose"),i.services.ads.interstitial().then(it)}),et("lose-map",()=>{ft("lose"),Vi(),wt("map")}),et("lose-undo",()=>{L.helpers.undo<=0||!At.length||(ft("lose"),d=!1,dl())}),et("wa-claim",()=>{const b=Bs(Mi(),L.achClaimedSet())[0];if(!b){he("win-ach").hidden=!0;return}L.markAchClaimed(b.id),mt(Fr(b.reward)),p.play("combo",4),Ae(),kt(),jn();const D=Bs(Mi(),L.achClaimedSet())[0];he("win-ach").hidden=!D,D?(he("wa-ic").textContent=D.icon,he("wa-name").textContent=D.name,he("wa-rw").textContent=D.desc):yl()}),et("win-replay",()=>{ft("win"),it()});const _l=()=>{if(y){yt(),Nt(),wt("meadow");return}if(g>=nt.length-1){Vi(),wt("map");return}g++,ce()},xl=()=>{if(Gr(),ft("win"),Fn){Sd();return}_l()};et("win-next",xl);const Ml=2500;let xo;function Gr(){clearTimeout(xo),xo=void 0,he("win-next").classList.remove("dang-tudi")}const yl=()=>{if(Gr(),!he("win-ach").hidden||y||g>=nt.length-1||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const b=he("win-next");b.style.setProperty("--tudi",`${Ml}ms`),b.offsetWidth,b.classList.add("dang-tudi"),xo=setTimeout(xl,Ml)};he("win").addEventListener("pointerdown",()=>{xo&&Gr()},!0);const Sd=()=>{const b=Fn;b&&(he("ch-ic").textContent=b.icon,he("ch-title").textContent=Q("ch.titleN",{n:b.chuong}),he("ch-sub").textContent=`${Ke(b)} — ${ht(b)}`,wt("chuong"))},Sl=b=>{const D=Fn;Fn=null,ft("chuong"),D&&b&&L.equipChuDe(D.id),_l()};et("ch-use",()=>Sl(!0)),et("ch-later",()=>Sl(!1)),Es(),Fn=null,Je();const wl=nt.findIndex((b,D)=>!Ht.has(D));g=wl<0?nt.length-1:wl,et("pause-sound",()=>{W=!W,ae.set("sfxOn",W),Ce(),Kn()}),et("pause-music",()=>{Y=!Y,ae.set("musicOn",Y),Y&&p.running&&(te=!0),Ce(),mi()}),et("pause-track",()=>{f.next(),ae.set("musicTrack",f.track),Y&&p.running&&(te=!0,Ce()),mi(),mt(`🎵 ${f.trackName}`)}),window.addEventListener("resize",()=>k()),window.addEventListener("orientationchange",()=>setTimeout(()=>k(),50));const wd=b=>{h.update(Math.min(b,1/30)),ve&&!d&&(oe(),ve&&(Ue.position.copy(gt(h.level.grid,fe(ve.worm,ve.end),Ft+.05)),Ue.visible=!0)),Cs>=0&&ll(),pi()};i.onFrame(wd);const bl=b=>{const D=he("pause-user"),J=b?.username?.trim();if(!J){D.hidden=!0;return}const le=he("pu-av"),be=b?.avatarUrl?.trim();le.onerror=()=>{le.hidden=!0},le.hidden=!be,be&&(le.src=be),he("pu-name").textContent=J,D.hidden=!1};Ne.getUser?.().then(bl).catch(()=>{}),Ne.onAuthChange?.(b=>{ae.invalidate(),L.reload(),Ht.clear();for(const D of ae.get("cleared",[]))Ht.add(D);Un.clear();for(const[D,J]of Object.entries(ae.get("bestMoves",{})))Un.set(+D,J);zi.clear();for(const D of ae.get("seenObstacles",[]))zi.add(D);fo=ae.get("learnedDrag",!1),W=ae.get("sfxOn",!0),Y=ae.get("musicOn",!0),Ce(),l(L.equippedChuDe()),Je(),Es(),Fn=null,Ae(),kt(),H(),jn(),Fe(),Kn(),mi(),he("shop").classList.contains("show")&&Rs(),he("map").classList.contains("show")&&Vi(),bl(b),console.info("[cocoon] auth đổi — đã nạp lại dữ liệu tài khoản:",b?.username??"(khách)")}),Ae(),Ne.ready(),i.services.ads.startInterstitial(),ce(),ke=!0,pi(),jn(),Fe()}Y_().catch(i=>console.error("[cocoon] main failed",i));export{su as A,jt as B,Av as C,dt as F,so as H,jd as L,ze as M,ci as N,Ru as O,Z_ as R,Tt as S,j0 as U,Se as V,Ni as W,qe as a,_t as b,Jd as c,Qd as d,t0 as e,n0 as f,Yn as g};
