import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import vmModule from 'node:vm';

const html = fs.readFileSync('www/index.html', 'utf8');
const css = fs.readFileSync('www/modern-classic.css', 'utf8');
const mobile = fs.readFileSync('www/option62-mobile-sheets.js', 'utf8');
const adapter = fs.readFileSync('scripts/apply-modern-classic-option62.mjs', 'utf8');
const recovery = fs.readFileSync('www/option62-auth-recovery.js', 'utf8');

test('real Builder contains exactly one of each existing input and action', () => {
  for (const id of ['builderView','pickerList','pickerSearch','builderFiltersHub',
    'circuitRounds','restBetweenSets','restBetweenRounds','circuitList',
    'circuitName','saveCircuit','saveForFuture','launchCircuit']) {
    const count = [...html.matchAll(new RegExp('id=["\\\x27]' + id + '["\\\x27]', 'g'))].length;
    assert.equal(count, 1, id + ' must appear once in source HTML');
  }
});

test('mobile script uses existing nodes without cloning them', () => {
  assert.match(mobile, /\.current-circuit-rounds-stack/);
  assert.match(mobile, /selectedSheet\.body\.append\(selectedPanel\)/);
  assert.match(mobile, /roundSheet\.body\.append\(rounds\)/);
  assert.match(mobile, /selectedHome\.after\(selectedPanel\)/);
  assert.match(mobile, /roundsHome\.after\(rounds\)/);
  assert.doesNotMatch(mobile, /cloneNode\s*\(/);
  assert.match(mobile, /target\.showModal\(\)/);
  assert.match(mobile, /#launchCircuit/);
});

test('responsive CSS keeps library scroll independent', () => {
  assert.match(css, /#builderView \.library-picker\s*\{[^}]*height:clamp\(/s);
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /#builderView \.ks-mobile-builder-actions/);
  assert.match(css, /\.ks-mobile-builder-sheet\[open\]/);
  assert.doesNotMatch(css, /\.video-wrap\s*\{[^}]*transform\s*:/s);
});

test('actual build adapter injects both linked assets once and guards repeated runs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-option62-'));
  try {
    fs.mkdirSync(path.join(dir, 'www'), {recursive:true});
    fs.copyFileSync('www/index.html', path.join(dir, 'www/index.html'));
    const proc = spawnSync(process.execPath, [path.resolve('scripts/apply-modern-classic-option62.mjs')], {
      cwd: dir, encoding: 'utf8'
    });
    assert.equal(proc.status, 0, proc.stderr || proc.stdout);
    const output = fs.readFileSync(path.join(dir,'www/index.html'),'utf8');
    assert.equal(output.split('href="modern-classic.css"').length-1, 1);
    assert.equal(output.split('src="option62-mobile-sheets.js"').length-1, 1);
    assert.equal(output.split('src="option62-auth-recovery.js"').length-1, 1);
    assert.match(output, /ks-modern-classic-enhancements/);
    const repeated = spawnSync(process.execPath,[path.resolve('scripts/apply-modern-classic-option62.mjs')], {
      cwd: dir, encoding: 'utf8'
    });
    assert.notEqual(repeated.status, 0, 'adapter must fail closed if invoked twice');
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
});

test('recovery module uses Supabase reset link and authenticated password update', () => {
  assert.match(recovery, /resetPasswordForEmail\(/);
  assert.match(recovery, /redirectTo: window\.location\.origin \+ window\.location\.pathname/);
  assert.match(recovery, /event === 'PASSWORD_RECOVERY'/);
  assert.match(recovery, /auth\.updateUser\(\{password: password\.value\}\)/);
  assert.match(recovery, /password\.value !== confirm\.value/);
  assert.match(recovery, /auth\.signOut\(\)/);
  assert.doesNotMatch(recovery, /console\.log\s*\(/);
});

test('manual add remains enabled for exercises without playable media', () => {
  const picker = html.slice(html.indexOf('function renderPicker(){'), html.indexOf('async function loadMediaHealthIssues'));
  assert.match(picker, /data-add="\$\{ex\.id\}"/);
  assert.match(picker, /Add to Circuit · No Video/);
  assert.doesNotMatch(picker, /Provider media has not yet been recovered/);
});

test('ordinary three-exercise circuit advances from movement 2 to 3', () => {
  const start = html.indexOf('function next(){');
  const end = html.indexOf('function prev(){', start);
  assert.ok(start > 0 && end > start, 'next function boundaries should exist');
  const source = html.slice(start, end);
  const vm = requireVm();
  const screen = [];
  const context = {
    programIntroPending:false,
    getActiveItems:() => [{id:'KS-QA-001'},{id:'KS-QA-005'},{id:'KS-QA-002'}],
    stopTimer:()=>{},stopAllMovementVideo:()=>{},
    activeProgramBehavior:()=>'sequence',
    activeProgramSetCount:()=>1,
    programCurrentSet:1,
    currentExercise:0,
    renderPlayer:()=>screen.push(context.currentExercise),
    showRoundComplete:()=>{throw Error('premature round completion')},
    activeCircuit:{restBetweenSets:0},
    programFlowSide:0
  };
  vm.runInNewContext(source + '\\nnext(); next();', context);
  assert.deepEqual(screen, [1,2]);
  assert.equal(context.currentExercise,2);
});
function requireVm() { return vmModule; }
