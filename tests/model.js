const assert=require('node:assert/strict');
const fs=require('fs');
const vm=require('vm');
const ctx=vm.createContext({crypto,structuredClone,assert,console,document:{hidden:false,hasFocus:()=>true}});
function load(name){vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),ctx)}
function check(code){vm.runInContext(code,ctx)}
check("const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase()");
load('messages');
check(`
const original={accounts:[0,1,2].map(makeAccount),history:[{topic:'old'}],library:[{text:'old'}],draft:{topic:'draft'}};
const before=JSON.stringify(original);
db=migrate(original);const saved=JSON.stringify(db);db=migrate(db);
assert.equal(JSON.stringify(original),before);assert.equal(db.history[0].topic,'old');
assert.equal(db.chats.length,3);assert.equal(JSON.stringify(db),saved);
assert.equal(db.chats[1].ids[0],original.accounts[1].id);
assert.equal(db.draft.topic,'draft');assert.equal(db.library[0].text,'old');
`);
console.log('PASS: lossless migration, stable account IDs, no duplicate chats');
