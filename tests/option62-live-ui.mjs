import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const origin='https://option62-builder-r2.kinetosphere-staging.pages.dev/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(() => typeof window.renderPlayer==='function' && typeof window.renderPicker==='function',{timeout:45000});
  // Synthetic browser state only. No Supabase insert, account credentials or real provider data.
  await page.evaluate(() => {
    const code = `
      exercises=[
        {id:"KS-BROWSER-001",name:"QA March",category:"Cyclical",source:"OPEX",movementTypes:["Cyclical"],muscleGroups:["Quads"],equipmentTags:["Bodyweight"]},
        {id:"KS-BROWSER-002",name:"QA Hinge",category:"Bend",source:"OPEX",movementTypes:["Bend"],muscleGroups:["Hamstrings"],equipmentTags:["Bodyweight"]},
        {id:"KS-BROWSER-003",name:"QA Squat",category:"Squat",source:"OPEX",movementTypes:["Squat"],muscleGroups:["Quads"],equipmentTags:["Bodyweight"]}
      ];
      workingCircuit=[];
      accessibleProviderSources=new Set(["OPEX"]);
      if(el("pickerSearch")) el("pickerSearch").value="";
      renderPicker();
    `;
    const node=document.createElement('script');
    node.textContent=code;
    document.body.append(node);
    node.remove();
  });
  const add=page.locator('#pickerList [data-add]');
  assert.equal(await add.count(),3,'No-media exercise should show Add buttons');
  await add.first().click();
  assert.equal(await page.locator('#circuitList .circuit-item').count(),1);
  await page.evaluate(() => {
    const script=document.createElement('script');
    script.textContent=`
      workingCircuit=[
        {exerciseId:"KS-BROWSER-001",prescription:"30 sec"},
        {exerciseId:"KS-BROWSER-002",prescription:"10 reps"},
        {exerciseId:"KS-BROWSER-003",prescription:"10 reps"}
      ];
      renderCircuit();
      prepareCurrentBuilderCircuitForPlayer();
      currentExercise=0;currentRound=1;resetProgramExecutionState();
      showView("player");
    `;
    document.body.append(script);script.remove();
  });
  await page.waitForFunction(() => document.querySelector('#movementName')?.textContent?.includes('QA March'));
  await page.locator('#nextBtn').click();
  await page.waitForFunction(() => document.querySelector('#movementName')?.textContent?.includes('QA Hinge'));
  await page.locator('#nextBtn').click();
  await page.waitForFunction(() => document.querySelector('#movementName')?.textContent?.includes('QA Squat'));
  assert.equal((await page.locator('#exerciseMetric').textContent()).trim(),'3 / 3');
  assert.equal(errors.length,0,'No browser script errors expected: '+errors.join('; '));
  console.log('PASS: real staging browser manual add + 1→2→3 Player navigation');
} finally {
  await browser.close();
}
