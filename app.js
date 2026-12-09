"use strict";
const API_BASE = "https://evidence-review-panel.zhangsiyu1103.workers.dev";
let preview = false;
let packet=null, previewPhase=1, previewVotes=[{},{}];
const previewAssignments=new Map();
const toolsBar=document.querySelector("#preview-tools");
const picker=document.querySelector("#case-number");
const part=document.querySelector("#part");
part.onchange=()=>{previewPhase=Number(part.value);updatePicker();load(Number(picker.value)||0);};

const assignment=document.querySelector("#assignment");
for(let i=1;i<=3;i++) assignment.add(new Option("Reviewer "+i,i));
function updatePicker(){

  const keep=picker.value;
  picker.replaceChildren();
  if(previewPhase<=2){packet[previewPhase-1].forEach((_,i)=>picker.add(new Option(String(i+1),i)));part.value=String(previewPhase);picker.value=Number(keep)<picker.length ? keep||"0" : "0";}else part.selectedIndex=-1;
}
async function openPreview(){
  const panel=assignment.value;
  const r=await fetch(API_BASE+"/api/pairs30/preview?panel="+panel,{headers:{Authorization:"Bearer "+code}});
  if(!r.ok)throw Error("Could not open this assignment. Check the organizer code and try again.");
  const data=await r.json();
  if(panel!==assignment.value || !code)return;
  if(!preview || previewPhase===3)previewPhase=1;
  packet=data; preview=true;
  if(!previewAssignments.has(panel))previewAssignments.set(panel,[{},{}]);
  previewVotes=previewAssignments.get(panel);
  updatePicker(); toolsBar.hidden=false; await load(Number(picker.value)||0);
}
assignment.onchange=()=>openPreview().catch(e=>message(e.message));

picker.onchange=()=>load(Number(picker.value));
function previewState(url,body){
  if(previewPhase===3)return {phase:3};
  const cases=packet[previewPhase-1],votes=previewVotes[previewPhase-1];
  if(body){
    if(body.finish){previewPhase++;updatePicker();return {submitted:true};}
    votes[body.index]=body;return {saved:true};
  }
  const index=Number(new URL(url,location.href).searchParams.get("i")||0);
  picker.value=String(index);
  const review = index === cases.length ? cases.map((card,i)=>({label:card.category || card.question,vote:votes[i]})) : undefined;
  return {phase:previewPhase,framing:packet[2],index,review,total:cases.length,saved:Object.keys(votes).length,vote:votes[index],...cases[index]};
}
const requestedPanel = new URLSearchParams(location.search).get("panel");
const assignedPanel = /^[1-3]$/.test(requestedPanel || "") ? Number(requestedPanel) : null;
const resumeKey = "pairs30-resume-" + (assignedPanel || "public");
const view = document.querySelector("#view");
const leave = document.querySelector("#leave");
const notice = document.querySelector("#notice");
const resultsEntry=new URLSearchParams(location.search).get("organizer")==="results";
let showingResults=false;
function organizerMode(results){
  showingResults=results;
  toolsBar.querySelector(".preview-fields").hidden=results;
  toolsBar.querySelector(":scope > span").hidden=results;
  document.querySelector("#organizer-title").textContent=results?"Organizer results":"Organizer preview";
  document.querySelector("#organizer-switch").textContent=results?"Open practice preview":"View reviewer results";
}
function resultChoice(v,answers){
  if(!v)return "No first-round choice recorded";
  const a=answers["ABC".indexOf(v.preferred)];
  const label=v.skip?"Skipped":a?`Answer ${v.preferred} (${a.arm})`:"No selection";
  return escapeHTML(label)+(v.none_suitable?" · Neither suitable as written":"")+
    (v.note?`<br>Comment: ${escapeHTML(v.note)}`:"");
}
async function openResults(){
  const sessionCode=code;
  const response=await fetch(API_BASE+"/api/pairs30/results",{headers:{Authorization:"Bearer "+code}});
  if(!response.ok)throw Error("Could not load reviewer results. Check the organizer passcode and try again.");
  const reviewers=await response.json();
  if(sessionCode!==code)return;
  organizerMode(true);
  preview=true;toolsBar.hidden=false;leave.hidden=false;dirty=false;message("");
  document.querySelector("#saved-status").textContent="";
  view.innerHTML='<h1>Saved reviewer results</h1>'+reviewers.map(r=>{
    const status=r.phase===3?"Submitted":r.phase===1 && !r.policies.length?"Not started":"In progress";
    return `<section><h2>Reviewer ${r.id} · ${status}</h2><p>Survey framing: ${r.framing==="audience-neutral"?"Acceptability (audience unspecified)":"Patient-facing acceptability"}</p><p>${r.policies.length} of 4 policies · ${r.cases.length} of 30 cases saved</p>
      ${r.policies.length?`<h3>Policy selections</h3><ul>${r.policies.map(p=>`<li><strong>${escapeHTML(p.category)}</strong> — ${escapeHTML(strategyLabels(r.framing)[p.vote.choice])}${p.vote.note?" · "+escapeHTML(p.vote.note):""}</li>`).join("")}</ul>`:""}
      ${r.cases.length?`<h3>Case selections</h3>${r.cases.map(c=>`<details class="answercard"><summary>Case ${c.position+1} · ${escapeHTML(c.question)}</summary><p>First comparison: ${resultChoice(c.vote.first,c.answers)}</p><p>Final choice: ${resultChoice(c.vote,c.answers)}</p>${c.answers.map((a,i)=>`<h4>Answer ${"ABC"[i]} · ${escapeHTML(a.arm)}</h4><div class="answertext">${formatAnswer(a.text)}</div>`).join("")}</details>`).join("")}`:""}</section>`;
  }).join("");
  startAtTop(view.querySelector("h1"));
}
document.querySelector("#organizer-switch").onclick=async()=>{
  try{
    if(showingResults){organizerMode(false);await openPreview();}
    else await openResults();
  }catch(error){message(error.message);}
};
const resetEntry=new URLSearchParams(location.search).get("organizer")==="reset";
let code = resultsEntry || resetEntry || new URLSearchParams(location.search).has("preview") ? "" : sessionStorage.getItem(resumeKey) || "";
let dirty = false;
function message(text) { notice.textContent=text; notice.hidden=!text; }
const resetButton=document.querySelector("#open-reset");
const resetDialog=document.querySelector("#reset-dialog");
resetButton.onclick=()=>{
  resetDialog.returnValue="";
  resetDialog.showModal();
};
resetDialog.onclose=async()=>{
  if(resetDialog.returnValue!=="erase" || !preview || resetButton.disabled)return;
  resetButton.disabled=true;
  const sessionCode=code;
  try{
    const response=await fetch(API_BASE+"/api/pairs30/reset",{
      method:"POST",headers:{Authorization:"Bearer "+sessionCode,"Content-Type":"application/json"},
      body:JSON.stringify({confirmation:"erase-all-reviewer-responses"})
    });
    if(!response.ok)throw Error("Reset could not be confirmed. Check the connection and organizer login.");
    if(sessionCode!==code)return;
    previewAssignments.clear();
    previewVotes=[{},{}];
    previewAssignments.set(assignment.value,previewVotes);
    previewPhase=1;
    updatePicker();
    if(showingResults){await openResults();return;}
    await load(0,false,"All reviewer responses were erased. All three reviewers are back at Part 1.");
  }catch(error){if(sessionCode===code)message(error.message);}
  finally{resetButton.disabled=false;}
};
function signout() {
  if (!preview) sessionStorage.removeItem(resumeKey);
  organizerMode(false); previewAssignments.clear(); preview=false; packet=null; previewVotes=[{},{}]; toolsBar.hidden=true;
  code=""; dirty=false; entry();
}
async function api(url, body) {
  if(preview)return previewState(url,body);
  const options={headers:{Authorization:"Bearer "+code}};
  if (body) Object.assign(options,{method:"POST",body:JSON.stringify(body)});
  const response=await fetch(API_BASE+url,options);
  const data=await response.json();
  if (!response.ok) {
    if (response.status===401) signout();
    throw Error(data.error || "Unable to save. Please try again.");
  }
  return data;
}
function entry() {
  message(""); document.querySelector("#saved-status").textContent=""; leave.hidden=true;
  view.replaceChildren(document.querySelector("#entry").content.cloneNode(true));
  if(resultsEntry){
    view.querySelector(".intro").innerHTML="<h1>Reviewer results</h1><p>Sign in to see saved policy selections, comparisons, and submission status.</p>";
    view.querySelector(".login h2").textContent="Organizer sign-in";
    view.querySelector(".login p").textContent="Use your organizer passcode to view results.";
    view.querySelector("label[for=code]").textContent="Organizer passcode";
  }else if(resetEntry){
    view.querySelector(".intro").innerHTML="<h1>Reset reviewer responses</h1><p>Sign in to review the reset. Erasing responses requires a separate confirmation.</p>";
    view.querySelector(".login h2").textContent="Organizer sign-in";
    view.querySelector(".login p").textContent="Enter the organizer passcode to open the reset confirmation.";
    view.querySelector("label[for=code]").textContent="Organizer passcode";
    view.querySelector(".login button").textContent="Review reset…";
  }
  document.querySelector("#login").onsubmit=async e=>{
    e.preventDefault();code=document.querySelector("#code").value.trim();
    await load();
  };
}
leave.onclick=()=>{if (!dirty || confirm("Leave without saving changes to this case?")) signout();};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
async function load(i, editing=false, confirmation="") {
  const sessionCode=code;
  if(confirmation){
    dirty=false;
    message("");
    document.querySelector("#saved-status").textContent=confirmation;
    view.innerHTML='<p>Loading the next screen…</p>';
    window.scrollTo(0,0);
  }
  try {
    const state=await api("/api/pairs30/review"+(Number.isInteger(i)?"?i="+i:""));
    if(code!==sessionCode)return;
    if(state.organizer){
      if(!resetEntry && !new URLSearchParams(location.search).has("preview")){await openResults();return;}
      await openPreview();
      if(resetEntry && preview && code===sessionCode)resetButton.click();
      return;
    }
    if((resetEntry || resultsEntry) && !preview){
      signout();
      message("This page requires the organizer passcode.");
      return;
    }
    if(!preview)sessionStorage.setItem(resumeKey,code); leave.hidden=false;dirty=false;message("");
    render(state,editing);
    document.querySelector("#saved-status").textContent=confirmation;
    startAtTop(view.querySelector("h1"));
  } catch(e){
    if(confirmation && code===sessionCode){
      view.innerHTML='<p>The next screen could not be loaded.</p><button type="button">Retry loading</button>';
      const retry=view.querySelector("button");
      retry.onclick=()=>load(i,editing,confirmation);
      retry.focus();
    }else message(e.message);
  }
}
function choiceLabel(vote,framing) {
  if(!vote)return "No saved choice";
  if(vote.choice)return strategyLabels(framing)[vote.choice];
  if(vote.skip)return "Outside my expertise";
  return "Answer "+vote.preferred+(vote.none_suitable?" · Neither suitable as written":"");
}
function render(s,editing) {
  if(s.phase===3) {
    if(preview){
      view.innerHTML='<section class="boundary"><h1>Preview complete</h1><p>Use Part above to reopen either part.</p></section>';
      return;
    }
    view.innerHTML='<section class="boundary"><div class="rule"></div><h1>Review submitted</h1><p>Your preferences have been saved. Thank you for your independent review.</p></section>';return;
  }
  const ranking=s.phase===2;
  const title=ranking?"Answer comparisons":"Category policies";
  if (s.index===s.total) {
    const submitButton='<button class="primary" data-finish>'+(ranking?"Submit comparisons":"Lock strategies & continue")+'</button>';
    view.innerHTML='<section class="boundary"><div class="rule"></div><h1>'+title+'</h1><p>'+s.saved+' of '+s.total+' choices saved.</p><p>'+
      (ranking?"Final submission pending.":"Submit your strategies to open the answer comparisons. Your strategy choices will then be locked.")+
      '</p>'+submitButton+'<ol class="review-list">'+s.review.map((item,i)=>`<li><strong>${escapeHTML(item.label)}</strong>
        <span>Saved choice: ${escapeHTML(choiceLabel(item.vote,s.framing))}</span>
        <button data-edit="${i}" aria-label="Edit ${ranking?"case":"category"} ${i+1}">Edit</button></li>`).join("")+
      '</ol>'+submitButton+'</section>';
    view.querySelectorAll("[data-edit]").forEach(button=>button.onclick=()=>load(Number(button.dataset.edit),true));
    const controls=view.querySelectorAll("button");
    async function finish(){
      const sessionCode=code;
      controls.forEach(button=>button.disabled=true);
      try{
        await api("/api/pairs30/review",{phase:s.phase,framing:s.framing,finish:true});
        if(code!==sessionCode)return;
        if(ranking){
          message("");
          document.querySelector("#saved-status").textContent="";
          render({phase:3});
          const heading=view.querySelector("h1");
          heading.tabIndex=-1;
          heading.focus();
          window.scrollTo(0,0);
        }else await load(undefined,false,"Strategies submitted and locked.");
      }catch(error){
        message(error.message);
        controls.forEach(button=>button.disabled=false);
      }
    }
    view.querySelectorAll("[data-finish]").forEach(button=>button.onclick=finish);
    return;
  }
  const v=s.vote || {};
  const stats="Part "+s.phase+" of 2 · "+title;
  const destination=editing || s.index===s.total-1 ? "saves your preference and opens your review summary" : "saves your preference and opens a new clinical question";
  const content = ranking ? comparisonCard(s,v.first || {},destination,s.framing) : policyCard(s,v,editing?"Save change":"Save and continue",s.framing);
  view.innerHTML = `<div class="bar"><span>${stats}</span><h1>${ranking?"Case":"Category"} ${s.index+1} of ${s.total}</h1></div>
    <div class="progress"><i style="width:${100*s.saved/s.total}%"></i></div>
    ${s.vote?`<p>Saved choice: <strong>${escapeHTML(choiceLabel(v,s.framing))}</strong></p>`:""}
    ${ranking && s.index===0?"<p>You’ve chosen a general approach for each category. Now judge each pair on its own merits, using the question, the evidence, and the answers as written.</p>":""}
    <form class="task">${content}
    <button type="button" id="prev" ${!editing && s.index===0?"hidden":""}>${editing?"Return to list":"Back"}</button></form>`;
  const form=view.querySelector("form");
  const advance=ranking ? bindComparison(form,s.answers[2]) : null;
  if(!ranking)bindStrategyNote(form);
  form.oninput=e=>{
    dirty=true;
    message("");
  };
  form.querySelector("#prev").onclick=()=>{if (!dirty || confirm("Discard edits to this card?"))load(editing?s.total:s.index-1);};
  form.onsubmit=async e=>{
    e.preventDefault();
    const body={phase:s.phase,framing:s.framing,index:s.index,note:form.querySelector("textarea").value.trim()};
    if(ranking) {
      if(!e.submitter)return;
      const preferred=e.submitter.value;
      const first=advance(preferred);
      if(!first && preferred!=="skip"){dirty=true;return;}
      Object.assign(body,{first,preferred,skip:preferred==="skip",none_suitable:form.elements.none.checked});
    } else {
      body.choice=form.elements.choice.value;
      if(body.choice==="other" && !body.note){
        form.querySelector("details").open=true;
        form.querySelector("textarea").focus();
        message("Describe the other strategy in the comment.");
        return;
      }
    }
    const controls=Array.from(form.elements).filter(control=>!control.disabled);
    controls.forEach(control=>control.disabled=true);
    const sessionCode=code;
    try{
      const result=await api("/api/pairs30/review",body);
      if(code!==sessionCode)return;
      if(result.phase===3){await load();return;}
      const label=ranking?"Case":"Category";
      await load(editing?s.total:s.index+1,false,`${label} ${s.index+1} saved: ${choiceLabel(body,s.framing)}`);
    }catch(error){message(error.message);}
    finally{controls.forEach(control=>control.disabled=false);}
  };
}
if(code)load();else entry();
