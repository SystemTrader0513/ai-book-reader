const {test}=require('node:test');
const assert=require('node:assert/strict');
let core;try{core=require('../dist/core.js')}catch{core={}}
test('中文正文中 @姓 能定位变量触发区间',()=>{assert.equal(typeof core.findTrigger,'function');assert.deepEqual(core.findTrigger('尊敬的@姓',5),{start:3,end:5,query:'姓'})});
test('邮箱和已选择文字不触发菜单',()=>{assert.equal(core.findTrigger('a@bank.com',10),null);assert.equal(core.findTrigger('@姓',2,0),null)});
test('搜索中文、英文键与拼音',()=>{assert.ok(core.searchVariables('姓').some(v=>v.key==='customer.last_name'));assert.ok(core.searchVariables('limit').some(v=>v.key==='product.limit'));assert.ok(core.searchVariables('kahao').some(v=>v.key==='card.number'))});
test('重复占位符被替换，替换值保留美元字符且不会递归展开',()=>{const r=core.renderTemplate('{{customer.last_name}} / {{customer.last_name}} / {{product.name}}',{'customer.last_name':'$&','product.name':'{{card.number}}'});assert.equal(r.text,'$& / $& / {{card.number}}');assert.deepEqual(r.used,['customer.last_name','product.name']);assert.deepEqual(r.errors,[])});
test('未知变量、缺失值和残缺括号阻止导出',()=>{assert.ok(core.renderTemplate('{{unknown.key}}',{}).errors.length);assert.ok(core.renderTemplate('{{customer.last_name}}',{'customer.last_name':''}).errors.length);assert.ok(core.renderTemplate('你好 {{customer.last_name',{}).errors.length)});
test('数值 0 为有效示例值',()=>assert.equal(core.renderTemplate('{{product.limit}}',{'product.limit':0}).text,'0'));
test('English defaults replace unchanged built-in drafts while custom text is preserved',()=>{assert.equal(typeof core.migrateDraft,'function');assert.equal(core.migrateDraft({name:'交易提醒',channel:'短信',body:'A custom message'}).body,'A custom message');assert.equal(core.migrateDraft({name:'My draft',channel:'邮件',body:'My content'}).channel,'Email');});
