import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
const script = readFileSync('web/share.js','utf8');
let connect, scan;
const ids = [];
const card = asin => ({
  dataset: {asin}, matches: () => Boolean(asin), buttons: [],
  querySelector(selector) { return selector === '#productTitle' || this.buttons[0]; },
  append(b) { this.buttons.push(b); }
});
const cards = [card('B000000001'),card('invalid')];
const title = card(null);
const env = {
  location:{origin:'https://www.amazon.com.example.net',pathname:'/dp/B000000002/'},
  window:{addEventListener(_,fn){connect=fn}, removeEventListener(){}},
  document:{
    querySelectorAll:()=>cards,
    querySelector:s=>s.startsWith('input') ? null : title,
    createElement:()=>({style:{},addEventListener(_,fn){this.click=fn}})
  },
  MutationObserver:class {constructor(fn){scan=fn} observe(){}},
  requestAnimationFrame:fn=>fn()
};
assert.equal(runInNewContext(script,env),false);
env.location.origin='https://www.amazon.com';
assert.equal(runInNewContext(script,env),true);
assert.equal(runInNewContext(script,env),false);
connect({source:null,data:'family-port-v1',ports:[{postMessage:id=>ids.push(id)}]});
function click(host,isTrusted=true){
  assert.equal(host.buttons.length,1);
  host.buttons[0].click({isTrusted,preventDefault(){},stopPropagation(){}});
}
assert.equal(cards[1].buttons.length,0);
click(cards[0],false);
click(cards[0]);
click(title);
cards[0].dataset.asin='B000000003';
cards.push(card('B000000004'));
scan();
scan();
click(cards[0]);
click(cards[2]);
assert.deepEqual(ids,['B000000001','B000000002','B000000003','B000000004']);
console.log('Mock listing and product sharing checks passed');
