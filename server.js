const http = require('http');
const { WebSocketServer } = require('ws');
const crypto = require('crypto');
const PORT = Number(process.env.PORT || 3000);
const server = http.createServer((req,res)=>{
  res.writeHead(200, {'content-type':'text/plain; charset=utf-8'});
  res.end('Kotost Strike online relay is running. Connect with WebSocket.\n');
});
const wss = new WebSocketServer({server});
const clients = new Map();
const rooms = new Map();
const code = () => Math.random().toString(36).slice(2,8).toUpperCase();
const send = (ws,obj) => { if(ws.readyState===1) ws.send(JSON.stringify(obj)); };
function roomView(r){return {code:r.code,mode:r.mode,capacity:r.capacity,host:r.host,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,team:p.team}))};}
function broadcast(r,obj,except=null){for(const p of r.players.values())if(p.ws!==except)send(p.ws,obj);}
function remove(ws){const p=clients.get(ws);if(!p)return;clients.delete(ws);if(!p.room)return;const r=rooms.get(p.room);if(!r)return;r.players.delete(p.id);broadcast(r,{type:'playerLeft',id:p.id});if(!r.players.size){rooms.delete(r.code);return;}if(r.host===p.id)r.host=r.players.keys().next().value;broadcast(r,{type:'room',room:roomView(r)});}
function addToRoom(p,r){if(r.players.size>=r.capacity)throw Error('Комната заполнена');p.room=r.code;p.team=[...r.players.values()].filter(x=>x.team===0).length<r.capacity/2?0:1;r.players.set(p.id,p);send(p.ws,{type:'room',room:roomView(r)});broadcast(r,{type:'room',room:roomView(r)},p.ws);if(r.quick&&r.players.size===r.capacity){r.started=true;broadcast(r,{type:'matchStart',room:roomView(r)});}}
function makeRoom(p,mode,quick=false){const capacity=mode==='comp'?10:4;let c;do{c=code()}while(rooms.has(c));const r={code:c,mode,capacity,host:p.id,players:new Map(),quick,started:false};rooms.set(c,r);addToRoom(p,r);return r;}
wss.on('connection',ws=>{
 const p={id:crypto.randomUUID(),ws,name:'Игрок',room:null,team:0,state:null};clients.set(ws,p);send(ws,{type:'welcome',id:p.id});
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return;}try{
  if(m.type==='hello'){p.name=String(m.name||'Игрок').slice(0,18);return;}
  if(m.type==='createRoom'){if(p.room)remove(ws);makeRoom(p,m.mode==='comp'?'comp':'duo');return;}
  if(m.type==='quickMatch'){
   if(p.room)remove(ws);const mode=m.mode==='comp'?'comp':'duo';const r=[...rooms.values()].find(x=>x.quick&&x.mode===mode&&!x.started&&x.players.size<x.capacity);
   if(r)addToRoom(p,r);else makeRoom(p,mode,true);return;
  }
  if(m.type==='joinRoom'){
   if(p.room)remove(ws);const r=rooms.get(String(m.code||'').toUpperCase());if(!r)throw Error('Комната не найдена');addToRoom(p,r);return;
  }
  if(m.type==='startRoom'){
   const r=rooms.get(p.room);if(!r||r.host!==p.id)throw Error('Только создатель комнаты может начать матч');if(r.players.size<2)throw Error('Нужно минимум 2 игрока');r.started=true;broadcast(r,{type:'matchStart',room:roomView(r)});return;
  }
  if(m.type==='state'){
   const r=rooms.get(p.room);if(!r||!r.started)return;const s=m.player||{};
   p.state={x:Number(s.x)||0,z:Number(s.z)||0,y:Number(s.y)||0,yaw:Number(s.yaw)||0,pitch:Number(s.pitch)||0,moving:!!s.moving,hp:Math.max(0,Math.min(100,Number(s.hp)||100)),char:Number(s.char)||0,team:p.team,name:p.name};
   broadcast(r,{type:'state',player:{id:p.id,...p.state}},ws);return;
  }
  if(m.type==='leave'){remove(ws);send(ws,{type:'left'});return;}
 }catch(e){send(ws,{type:'error',message:e.message||'Ошибка'});}});
 ws.on('close',()=>remove(ws));ws.on('error',()=>remove(ws));
});
server.listen(PORT,()=>console.log(`Kotost Strike online relay listening on ${PORT}`));
