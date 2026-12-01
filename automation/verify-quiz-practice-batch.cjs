const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
(async()=>{
 const {loadBatch,expectedResponse,readJson,recordBatchTime,preserveOAuthReceipt,practiceGrade}=await import('./lib/quiz-batch-plan.mjs');
 const {matchingPresentation}=await import('../shared/quiz-matching-presentation.mjs');
 const {readWindArrow,windDrawingPlan,windArrowExample}=await import('../shared/quiz-wind-drawing.mjs');
 const {packet:p,counts:n,readingDirection,sha256:packetSha}=await loadBatch(process.argv[2]);
 const {grade,qaClass}=practiceGrade(p);
 const gradeUrl='https://it-class-tcwu.vercel.app/grade'+grade+'/115-1';
 const file=s=>path.join(p.outputDir,p.prefix+'-'+s+'.private.json');
 const plan=await readJson(file('plan')),ids=plan.ids;
 const {chromium}=require(process.env.QUIZ_PLAYWRIGHT_MODULE||'playwright');
 const browser=await chromium.connectOverCDP(process.env.CDP_URL,{timeout:12000});let page;
 const verificationScriptSha=require('node:crypto').createHash('sha256').update(await fs.readFile(__filename)).digest('hex');
 const proof={packetSha,verificationScriptSha,formalOAuth:true,bookReadingDirection:readingDirection,samples:[]};
 try{
  const context=browser.contexts()[0];
  for(const candidate of context.pages()){
   if(!candidate.url().startsWith('https://it-class-tcwu.vercel.app/'))continue;
   const cdp=await context.newCDPSession(candidate);const {targetInfo}=await cdp.send('Target.getTargetInfo');await cdp.detach();
   if(targetInfo.targetId===process.env.AI_WORK_BROWSER_TARGET_ID){page=candidate;break;}
  }
  assert.ok(page,'assigned formal target unavailable');page.setDefaultTimeout(30000);
  const identity=async()=>page.evaluate(async expected=>{
   const {supabase}=await import('/shared/auth.js');const {data,error}=await supabase.auth.getUser();
   if(error||data.user?.id!==expected.student||data.user?.email!==expected.studentEmail)throw Error('wrong dedicated OAuth identity');
   return true;
  },p.identities);
  await identity();const foreground=await context.newCDPSession(page);foreground.grantForegroundOnce('Page.bringToFront','Verify sampled textbook and persisted calculation');await foreground.send('Page.bringToFront');await foreground.detach();
  if(process.argv[3]==='library'){
   await page.goto(gradeUrl+'/quiz-library.html',{waitUntil:'domcontentloaded'});await identity();
   const total=await page.evaluate(async ({id,expectedGrade})=>{const {supabase}=await import('/shared/auth.js');const {data}=await supabase.auth.getUser();const {createQuizRequest}=await import('/shared/quiz-api.mjs');const go=await createQuizRequest({getSession:()=>({user:{id:data.user.id}})});const r=await go('library_sessions');if(r.role!=='student'||Number(r.grade)!==expectedGrade)throw Error('wrong library role');return r.sessions.find(s=>s.id===id)?.total;},{id:ids.session,expectedGrade:grade});
   assert.equal(total,n.questions);
   const card=page.locator('#cloud-papers [data-session-id="'+ids.session+'"]');
   await card.waitFor({state:'attached'});
   const supplemental=await card.evaluate(node=>Boolean(node.closest('.supplementary-papers')));
   if(![10,20].includes(total))assert.ok(supplemental,'Nonstandard practice paper must be in supplementary exercises');
   const hiddenFolders=await card.evaluate(node=>{let count=0;for(let e=node.parentElement;e&&e.id!=='cloud-papers';e=e.parentElement)if(e.matches('details:not([open])'))count++;return count;});
   for(let i=0;i<hiddenFolders;i++){
    const summary=page.locator('details:not([open])').filter({has:page.locator('[data-session-id="'+ids.session+'"]')}).first().locator('summary').first();
    await summary.click();
   }
   const link=card.locator('a.paper-start');
   await link.waitFor({state:'visible'});
   const url=new URL(await link.getAttribute('href'),page.url());
   assert.equal(url.searchParams.get('session'),ids.session);
   await link.click();await page.waitForURL(url.href);
   await page.locator('article.question[data-question-id]').first().waitFor({state:'visible'});
   await identity();
   await fs.writeFile(file('library-proof'),JSON.stringify({passed:true,questions:total,sources:n.sources,url:url.href,opened:true,supplemental,verificationScriptSha},null,2));
   await recordBatchTime(p,packetSha,'entry-verified');return;
  }
  await recordBatchTime(p,packetSha,'oauth-started');
  for(const s of ids.samples){
   const block=p.candidates.flatMap(c=>c.doc.blocks).find(b=>b.questions.some(q=>q.id===s.question_id));
   const question=block.questions.find(q=>q.id===s.question_id);
   const expected=plan.sampleExpected[s.question_id];assert.deepEqual(expected,expectedResponse(question,s.work,p.openResponses?.[s.question_id]));const ref=p.studyRows.find(r=>r.question_id===s.question_id);
   const primaryPage=p.pages.find(a=>a.printedPages.includes(ref.primary));const neighborPage=p.pages.filter(a=>a.id!==primaryPage.id).sort((a,b)=>Math.abs(a.printed-ref.primary)-Math.abs(b.printed-ref.primary))[0];assert.ok(neighborPage);const neighbor=neighborPage.printedPages[0];
   await page.goto(gradeUrl+'/quiz.html?cloud=1&session='+s.session,{waitUntil:'domcontentloaded',timeout:45000});
   const article=page.locator('article.question[data-question-id="'+s.question_id+'"]');await article.waitFor();await identity();
   assert.ok((await page.locator('body').innerText()).includes(qaClass+' \u73ed 30 \u865f'),'dedicated account not visibly identified');
   const read=()=>page.evaluate(async args=>{const {supabase}=await import('/shared/auth.js');const {data}=await supabase.auth.getUser();const {createQuizRequest}=await import('/shared/quiz-api.mjs');const go=await createQuizRequest({getSession:()=>({user:{id:data.user.id}})});const r=await go('resume',{session_id:args.session});return {version:r.version_id,pkg:r.study.packageId,refs:r.study.references,questions:r.document.questions,responses:r.responses,reviews:r.reviews};},s);
   const before=await read();assert.equal(before.version,s.version);assert.equal(before.pkg,s.pkg);assert.equal(before.questions.length,1);
   assert.deepEqual(before.refs[s.question_id],{bookId:plan.book,primary:ref.primary,references:ref.reference,fields:[]});
   const saved=before.responses[s.question_id]!==undefined;
   const single=question.type==='single';
   const open=question.type==='open';
   const wind=windDrawingPlan(question);
   const drawing=wind&&readWindArrow(expected.f.drawing,wind);
   const studentBoard=article.locator('.quiz-open-inputs .quiz-wind-drawing');
   const readResponse=state=>single?state.responses[s.question_id]:JSON.parse(state.responses[s.question_id]);
   const selectedRadio=single?article.locator('input[type=radio][value="'+expected+'"]'):null;
   const questionImageHashes=[],audioChecks=[];
   const fieldOptionImages=question.fields?.flatMap(field=>(field.options??[]).flatMap(option=>option.content.media))??[];
   const questionImages=[...question.prompt.media,...(single?question.options.flatMap(option=>option.content.media):fieldOptionImages)];
   const studentImages=[...block.material.media.map(asset=>({asset,scope:page})),...questionImages.map(asset=>({asset,scope:article}))];
   for(const {asset:image,scope} of studentImages.filter(({asset})=>asset.kind==='image')){
    const descriptor=p.mediaAssets?.find(asset=>asset.url===image.url);
    if(!descriptor)continue;
    const rendered=scope.locator('img[data-quiz-media-url="'+image.url+'"]').first();
    await rendered.scrollIntoViewIfNeeded();
    await page.waitForFunction(url=>{
     const img=[...document.querySelectorAll('img[data-quiz-media-url]')].find(item=>item.dataset.quizMediaUrl===url);
     return Boolean(img?.complete&&img.naturalWidth>0&&(img.currentSrc||img.src).startsWith('https://'));
    },image.url,{timeout:30000,polling:1000});
    const bytes=await rendered.evaluate(async img=>{
     const response=await fetch(img.currentSrc||img.src,{cache:'no-store'});
     if(!response.ok)throw Error('Original question image unavailable');
     const data=await response.arrayBuffer();
     const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
     return {hash,length:data.byteLength,mime:response.headers.get('content-type')};
    });
    assert.deepEqual(bytes,{hash:descriptor.sha256,length:descriptor.bytes,mime:descriptor.mime});
    questionImageHashes.push(bytes.hash);
   }
   const audible=[...block.material.media,...question.prompt.media].filter(asset=>asset.kind==='audio');
   const verifyAudio=async()=>{
    for(const asset of audible){
     const descriptor=p.mediaAssets.find(item=>item.url===asset.url);
     assert.ok(descriptor,'Original audio descriptor unavailable');
     const player=page.locator('audio[data-quiz-media-url="'+asset.url+'"]').first();
     await player.scrollIntoViewIfNeeded();
     await page.waitForFunction(url=>{
      const player=[...document.querySelectorAll('audio[data-quiz-media-url]')].find(el=>el.dataset.quizMediaUrl===url);
      return player?.src.startsWith('https://')&&!player.error;
     },asset.url,{timeout:30000,polling:1000});
     const played=await player.evaluate(async(player,expected)=>{
      if(!player.controls)throw Error('Audio playback controls unavailable');
      const response=await fetch(player.src,{cache:'no-store'});
      if(!response.ok)throw Error('Original audio unavailable');
      const data=await response.arrayBuffer();
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
      if(hash!==expected.sha256||data.byteLength!==expected.bytes||response.headers.get('content-type')?.split(';')[0]!==expected.mime)throw Error('Original audio bytes differ');
      try {
       await player.play();
       await new Promise(resolve=>setTimeout(resolve,450));
       if(player.currentTime<=0||!Number.isFinite(player.duration))throw Error('Original audio did not advance');
       player.pause();player.currentTime=0;
       await player.play();
       await new Promise(resolve=>setTimeout(resolve,300));
       if(player.currentTime<=0||player.error)throw Error('Original audio did not replay');
       return {hash,bytes:data.byteLength,playback:true,replay:true};
      }finally{player.pause();}
     },descriptor);
     audioChecks.push(played);
    }
   };
   if(saved){assert.deepEqual(readResponse(before),expected);assert.equal(before.reviews.find(r=>r.question_id===s.question_id)?.correct,open?null:true);}
   else assert.deepEqual(before.responses,{});
   const checkMatching=async()=>{await article.locator('.quiz-matching').waitFor();for(const f of question.fields){assert.equal(f.input,'single');const index=f.options.findIndex(o=>o.id===expected.f[f.id]);assert.equal(await article.locator('.qm-card[data-side=left][data-id=\"'+f.id+'\"] .qm-pair').innerText(),String.fromCharCode(65+index));}};
   const matching=matchingPresentation(question),isMatching=Boolean(matching);if(isMatching)assert.equal(matching.covered.size,question.fields.length);
   const sequenceCards=index=>article.locator('.quiz-sequence-list').nth(index).locator('[data-sequence-id]');
   const sequenceOrder=cards=>cards.evaluateAll(items=>items.map(item=>item.dataset.sequenceId));
   const setSequence=async(index,target)=>{
    const cards=sequenceCards(index);
    await cards.first().waitFor();
    for(const [position,id] of target.entries()){
     const order=await sequenceOrder(cards);
     const offset=order.indexOf(id)-position;
     assert.ok(offset>=0);
     const move=cards.filter({has:page.locator('[data-sequence-move=up]')});
     for(let i=0;i<offset;i++)await move.nth(order.indexOf(id)-i).locator('[data-sequence-move=up]').click();
    }
    await article.locator('.quiz-sequence-confirm').nth(index).click();
   };
   const checkPlain=async()=>{
    if(isMatching){await checkMatching();return;}
    for(const [i,f] of question.fields.entries()){
     if(f.input==='sequence'){
      await sequenceCards(i).first().waitFor();
      assert.deepEqual(await sequenceOrder(sequenceCards(i)),expected.f[f.id]);
     }else if(f.input==='set'){
      const chosen=expected.f[f.id];
      await article.locator('fieldset.quiz-field,.quiz-field-preview-set').nth(i).waitFor();
      const live=article.locator('fieldset.quiz-field').nth(i);
      if(await live.count()){const boxes=live.locator('input[type=checkbox]');assert.equal(await boxes.count(),f.options.length+1);for(const [j,o] of f.options.entries()){assert.equal(await boxes.nth(j).isChecked(),chosen.includes(o.id));if(saved)assert.ok(await boxes.nth(j).isDisabled());}assert.equal(await boxes.last().isChecked(),chosen.length===0);}
      else{assert.ok(saved);const rows=article.locator('.quiz-field-preview-set').nth(i).locator('.preview-option');for(const [j,o] of f.options.entries())assert.equal(await rows.nth(j).getAttribute('data-field-result'),chosen.includes(o.id)?'correct':null);if(chosen.length===0)assert.equal(await rows.last().getAttribute('data-field-result'),'correct');}
     }else if(f.input==='single'){
      const radios=article.locator('input[type=radio][name="field-'+s.question_id+'-'+f.id+'"]');await article.locator('input[type=radio][name="field-'+s.question_id+'-'+f.id+'"],.quiz-field-preview').first().waitFor();
      if(await radios.count()){
       assert.equal(await radios.count(),f.options.length);
       if(p.verifyPrintedPairOrder===true&&f.id==='pair'){
        assert.deepEqual(await radios.evaluateAll(items=>items.map(radio=>radio.value)),f.options.map(o=>o.id));
       }
       for(const [j,o] of f.options.entries()){assert.equal(await radios.nth(j).isChecked(),o.id===expected.f[f.id]);if(saved)assert.ok(await radios.nth(j).isDisabled());}
      }
      else{assert.ok(saved);const rows=article.locator('.quiz-field-preview').nth(i).locator('.preview-option');for(const [j,o] of f.options.entries())assert.equal(await rows.nth(j).getAttribute('data-field-result'),o.id===expected.f[f.id]?'correct':null);}
     }else if(!saved||await article.locator('#field-'+s.question_id+'-'+f.id).count())assert.equal(await article.locator('#field-'+s.question_id+'-'+f.id).inputValue(),expected.f[f.id]);
     else assert.ok((await article.innerText()).includes(expected.f[f.id]));
    }
   };
   const checkAnswer=async()=>{
    if(open){
     if(saved)assert.deepEqual(readResponse(await read()),expected);
     if(wind){
      assert.equal(await studentBoard.getAttribute('data-wind-arrow'),drawing.map(point=>point.label).join('→'));
      if(expected.f.direction!==undefined)assert.equal(await article.locator('#open-'+s.question_id+'-direction').inputValue(),expected.f.direction);
     }else if(!saved)for(const [id,value] of Object.entries(expected.f))assert.equal(await article.locator('#open-'+s.question_id+'-'+id).inputValue(),value);
     return;
    }
    if(single){
     if(!saved)assert.ok(await selectedRadio.isChecked());
     else assert.equal(readResponse(await read()),expected);
     return;
    }
    if(saved){if(question.work?.input==='expression'){const text=await article.innerText();assert.ok(text.includes(s.work));}else if(question.work)assert.equal(await article.locator('.quiz-saved-work svg polyline').count(),expected.w.strokes.length);else await checkPlain();return;}
    if(!question.work){await checkPlain();return;}
    for(const [id,value] of Object.entries(expected.f))assert.equal(await article.locator('#field-'+s.question_id+'-'+id).inputValue(),value);
    if(question.work?.input==='expression')assert.equal(await article.locator('#work-'+s.question_id).inputValue(),s.work);
    else assert.deepEqual(await article.locator('.camp-sketch-board').evaluate(svg=>({version:1,strokes:[...svg.querySelectorAll('polyline')].map(p=>p.getAttribute('points').split(' ').map(pair=>pair.split(',').map((v,i)=>Math.round(Number(v)/(i?360:600)*10000)/10000))),colors:[...svg.querySelectorAll('polyline')].map(p=>p.getAttribute('stroke'))})),expected.w);
   };
   const normalizedCell=s=>s.replace(/\s+/gu,' ').trim();
   const sourceTables=content=>(content.layout??[]).filter(part=>part.type==='table').map(part=>part.rows.map(row=>row.map(cell=>({
    text:normalizedCell(cell.map(run=>run.text??'').join('')),
    images:cell.filter(run=>run.type==='image').map(run=>content.media[run.media_index].url)
   }))));
   const commonTables=sourceTables(block.material),promptTables=sourceTables(question.prompt);
   const checkSourceTables=async()=>{
    for(const [inMaterial,expectedTables] of [[true,commonTables],[false,promptTables]]){
     if(!expectedTables.length)continue;
     const rendered=await article.locator('table.quiz-content-table').evaluateAll((tables,inMaterial)=>tables
      .filter(table=>Boolean(table.closest('section.material'))===inMaterial&&!table.closest('fieldset'))
      .map(table=>[...table.rows].map(row=>[...row.cells].map(cell=>{
       const textOnly=cell.cloneNode(true);
       for(const figure of textOnly.querySelectorAll('figure'))figure.remove();
       return {text:textOnly.textContent.replace(/\s+/gu,' ').trim(),images:[...cell.querySelectorAll('img')].map(img=>img.dataset.quizMediaUrl)};
      }))),inMaterial);
     assert.deepEqual(rendered,expectedTables,'Table cell order, text or image placement changed');
    }
   };
   const checks=[],book=page.locator('#lightbox');
   const assertPage=async number=>{
    const label='\u7b2c'+plan.assets.find(a=>a.printedPages.includes(number)).printedPages.join('\u2013')+'\u9801';
    await page.waitForFunction(label=>{const t=document.querySelector('.qtb-book-toolbar strong')?.textContent,img=document.querySelector('#lightbox-img'),status=document.querySelector('.qtb-reading-status');return t?.includes(label)&&img?.complete&&img.naturalWidth>9&&!status?.classList.contains('is-error')&&status?.textContent.includes('80%');},label,{timeout:35000,polling:5000});
    const hash=await page.locator('#lightbox-img').evaluate(async img=>{const r=await fetch(img.currentSrc||img.src);if(!r.ok)throw Error('page unavailable');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');});
    assert.equal(hash,plan.assets.find(a=>a.printedPages.includes(number)).sha);
   };
   for(const width of [1280,390]){
    await page.setViewportSize({width,height:960});
    await checkSourceTables();
    if(!saved){
     if(single){if(width===1280)await selectedRadio.check();}
     else if(open){
      if(wind){
       const reference=article.locator('.quiz-wind-reference');assert.equal(await reference.count(),0);
       if(await studentBoard.getAttribute('data-wind-arrow')!==drawing.map(point=>point.label).join('→')){
        for(const point of drawing)await studentBoard.getByRole('button',{name:point.label,exact:true}).click();
       }
       if(expected.f.direction!==undefined)await article.locator('#open-'+s.question_id+'-direction').fill(expected.f.direction);
      }else for(const [id,value] of Object.entries(expected.f))await article.locator('#open-'+s.question_id+'-'+id).fill(value);
     }
     else if(!question.work&&isMatching){await article.locator('.quiz-matching').waitFor();for(const [id,value] of Object.entries(expected.f)){await article.locator('.qm-card[data-side=left][data-id=\"'+id+'\"]').click();await article.locator('.qm-card[data-side=right][data-id=\"'+value+'\"]').click();}}
     else if(!question.work){for(const [i,f] of question.fields.entries()){
      if(f.input==='sequence'){if(width===1280)await setSequence(i,expected.f[f.id]);}
      else if(f.input==='set'){const boxes=article.locator('fieldset.quiz-field').nth(i).locator('input[type=checkbox]');for(const [j,o] of f.options.entries())await boxes.nth(j).setChecked(expected.f[f.id].includes(o.id));await boxes.last().setChecked(expected.f[f.id].length===0);}
      else if(f.input==='single')await article.locator('input[type=radio][name="field-'+s.question_id+'-'+f.id+'"][value="'+expected.f[f.id]+'"]').check();
      else await article.locator('#field-'+s.question_id+'-'+f.id).fill(expected.f[f.id]);
     }}
     else for(const [id,value] of Object.entries(expected.f))await article.locator('#field-'+s.question_id+'-'+id).fill(value);
     if(question.work?.input==='expression')await article.locator('#work-'+s.question_id).fill(s.work);
     else if(question.work&&width===1280){
      const board=article.locator('.camp-sketch-board');await board.scrollIntoViewIfNeeded();const rect=await board.boundingBox();assert.ok(rect&&rect.width>100);
      for(const stroke of expected.w.strokes){await page.mouse.move(rect.x+stroke[0][0]*rect.width,rect.y+stroke[0][1]*rect.height);await page.mouse.down();for(const point of stroke.slice(2))await page.mouse.move(rect.x+point[0]*rect.width,rect.y+point[1]*rect.height);await page.mouse.up();}
     }
    }
    if(width===1280&&audible.length)await verifyAudio();
    await checkAnswer();await article.locator('.qtb-entry').click();await book.waitFor();await assertPage(ref.primary);
    assert.equal(await book.locator('.qtb-book-toolbar [data-reading-direction]').getAttribute('data-reading-direction'),readingDirection);
    await book.getByRole('combobox',{name:/選擇教材頁碼$/}).selectOption(neighborPage.id);await assertPage(neighbor);
    await book.getByRole('button',{name:'\u56de\u672c\u984c\u9801',exact:true}).click();await assertPage(ref.primary);
    await book.locator('#lightbox-close').click();await book.waitFor({state:'hidden'});await checkAnswer();
    checks.push({width,pages:[ref.primary,neighbor],sha_verified:true,returned_to_primary:true,retained_answer_and_work:true,
     ...(commonTables.length?{common_tables_exact:commonTables.length}:{}),...(promptTables.length?{prompt_tables_exact:promptTables.length}:{})});
   }
   // Resume is checked before any submit; a saved exact response is never resent.
   if(!saved){await page.locator('#server-submit').click();await page.locator('#server-submit').waitFor({state:'detached'});}
   let after=await read();assert.deepEqual(readResponse(after),expected);assert.equal(after.reviews.find(r=>r.question_id===s.question_id)?.correct,open?null:true);
   await page.reload({waitUntil:'domcontentloaded'});await article.waitFor();after=await read();assert.deepEqual(readResponse(after),expected);
   let assessment={};
   if(open){
    const pending=after.reviews.find(row=>row.question_id===s.question_id);
    assert.equal(pending.correct,null);
    if(wind){
     const arrow=readWindArrow(windArrowExample(question.answer,wind),wind).map(point=>point.label).join('→');
     const ref=article.locator('.quiz-wind-reference .quiz-wind-drawing');
     await ref.waitFor({state:'visible'});
     assert.equal(await ref.getAttribute('data-wind-arrow'),arrow);
    }
    if(pending.assessment.status!=='self_checked'){
    const selfCheck=article.getByRole('button',{name:'我的答案符合重點',exact:true});
     await selfCheck.click();await selfCheck.waitFor({state:'detached'});
    }
    await page.reload({waitUntil:'domcontentloaded'});await article.waitFor();
    const checked=await read();
    assert.deepEqual(readResponse(checked),expected);
    const review=checked.reviews.find(row=>row.question_id===s.question_id);
    assert.equal(review.correct,null);
    assert.equal(review.assessment.status,'self_checked');assert.equal(review.assessment.rating,'understood');
    assessment={assessment_status:'self_checked',rating:'understood',self_checked_and_reopened:true};
   }
   proof.samples.push({source:s.source,question:s.question_id,session:s.session,version:s.version,package:s.pkg,checks,correct:open?null:true,saved_and_reopened:true,reused_saved_answer:saved,...assessment,...(questionImageHashes.length?{question_image_sha256:questionImageHashes}:{}),...(audioChecks.length?{audio_checks:audioChecks}:{})});
   await fs.writeFile(file('oauth-progress'),JSON.stringify(proof,null,2));
  }
  assert.equal(proof.samples.length,n.samples);proof.sampleCount=proof.samples.length;proof.passed=true;
  await preserveOAuthReceipt(file('oauth-proof'),{packet:p,counts:n,sha256:packetSha},proof);
  await recordBatchTime(p,packetSha,'oauth-finished');
 }catch(error){await fs.writeFile(file('oauth-error'),JSON.stringify({...proof,error:{message:error.message,stack:error.stack}},null,2));throw error;}
 finally{if(page)await page.close().catch(()=>{});await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
