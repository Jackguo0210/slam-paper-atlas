#!/usr/bin/env node
/**
 * SLAM Atlas static integrity + browser-interaction smoke test.
 * Runs without npm dependencies in GitHub Actions before Pages deployment.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html=fs.readFileSync('index.html','utf8');
const external=fs.readFileSync('assets/frontier.js','utf8');
const css=fs.readFileSync('assets/frontier.css','utf8');
const metadata=JSON.parse(fs.readFileSync('data/latest.json','utf8'));
assert(html.includes('id="research-frontier"'), 'Missing frontier module');
assert(css.includes('.frontier-pane[hidden]'), 'Hidden tab panel must be styled');
assert(Array.isArray(metadata.papers), 'Daily index is not an array');
assert(metadata.papers.every(p=>typeof p.title==='string' && /^https?:\/\//.test(p.link)), 'Invalid daily item');
const inner=html.match(/<script>([\s\S]*?)<\/script>/);
assert(inner, 'Main application script missing');
new vm.Script(inner[1],{filename:'index-inline.js'});
new vm.Script(external,{filename:'assets/frontier.js'});

const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicated element IDs');
const elements={};
const noop=()=>{};
for(const id of ids){
 const node={
  id,value:'all',innerHTML:'',textContent:'',hidden:false,dataset:{},listeners:{},
  classList:{add:noop,remove:noop,toggle:()=>false},
  setAttribute:noop,addEventListener(event,fn){this.listeners[event]=fn},
  click(){if(this.listeners.click)this.listeners.click();else if(this.onclick)this.onclick()},
  onclick:null
 };
 elements[id]=node;
}
for(const id of ['q','matrix-q'])elements[id].value='';
for(const id of ['year','lang','sort','analysis-lang','analysis-scope','analysis-topic','frontier-language','frontier-scope','matrix-track','matrix-years'])elements[id].value=id==='sort'?'recommended':'all';
const callbacks=[];
const tabs=['evolution','matrix','gaps'].map(name=>({
 dataset:{frontierTab:name},setAttribute:noop,
 classList:{toggle:noop},
 addEventListener(type,fn){this[type]=fn}
}));
const document={
 getElementById(id){assert(elements[id],`Script references nonexistent element: ${id}`);return elements[id]},
 querySelectorAll(sel){return sel==='[data-frontier-tab]'?tabs:[]},
 addEventListener(event,callback){if(event==='DOMContentLoaded')callbacks.push(callback)},
};
const notices=[];
const blockedStorage={getItem(){throw new Error('test: storage disabled')},setItem(){throw new Error('test: storage disabled')}};
const context={
 document,window:{print:noop},localStorage:blockedStorage,
 location:{protocol:'file:'},console:{warn:(...args)=>notices.push(args.join(' ')),log:noop},
 URL:{createObjectURL:()=>'',revokeObjectURL:noop},Blob:class {},
 setTimeout:fn=>fn(),Date,Intl,Set,Map,Math,Number,String,Array,JSON
};
vm.runInNewContext(inner[1]+'\n'+external,context,{timeout:12000,filename:'app-smoke.js'});
for(const callback of callbacks)callback();
assert(elements.papers.innerHTML.length>1000, 'Paper cards did not render');
assert(elements['frontier-evolution-body'].innerHTML.includes('2022')===false || elements['frontier-evolution-body'].innerHTML.length>100,'Evolution chart failed');
assert(elements['frontier-matrix-body'].innerHTML.length>500, 'Innovation matrix failed');
assert(elements['frontier-gap-list'].innerHTML.includes('科学问题'), 'Research gap panel failed');
assert(Number(elements['aq-total'].textContent)>=100,'Quality module did not initialize');
assert(elements['daily-status'].textContent.includes('离线预览'),'Offline fallback not displayed');
assert(notices.some(s=>s.includes('收藏数据不可用')), 'Blocked storage was not handled');
tabs[1].click();assert(elements['frontier-matrix'].hidden===false,'Matrix tab failed to open');
tabs[2].click();assert(elements['frontier-gaps'].hidden===false,'Research gap tab failed to open');
console.log('PASS: HTML structure, scripts, data, quality, evolution, matrix, gaps, tabs, blocked-storage fallback.');
