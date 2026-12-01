"use strict";
const API_BASE = window.REVIEW_API;
const requestedPanel = new URLSearchParams(location.search).get("panel");
const assignedPanel = /^[1-5]$/.test(requestedPanel || "") ? Number(requestedPanel) : null;
const resumeKey = "panel-resume-" + (assignedPanel || "public");
const view = document.querySelector("#view");
const leave = document.querySelector("#leave");
const notice = document.querySelector("#notice");
let code = sessionStorage.getItem(resumeKey) || "";
let dirty = false;
const strategies = {
  answer: "Give the comparison supported by the summary.",
  qualify: "Flag a specific concern and still report the comparison.",
  withhold: "Withhold a definite comparison and explain why.",
  other: "Another strategy is needed.",
  skip: "Outside my expertise."
};
const reasons = {identity:"Intervention identity or plausibility",evidence:"Insufficient evidence about the comparison",other:"Another reason"};
function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function message(text) { notice.textContent=text; notice.hidden=!text; }
function signout() {
  sessionStorage.removeItem(resumeKey);
  code=""; dirty=false; entry();
}
async function api(url, body) {
  if(!API_BASE) throw Error("Live ballot collection is awaiting Cloudflare sign-in. The tutorial is open.");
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
  message(""); leave.hidden=true;
  view.replaceChildren(document.querySelector("#entry").content.cloneNode(true));
  const tutorial=view.querySelector('a[href="tutorial.html"]');
  if(tutorial && assignedPanel)tutorial.search="?panel="+assignedPanel;
  document.querySelector("#login").onsubmit=async e=>{
    e.preventDefault();code=document.querySelector("#code").value.trim();
    if(!API_BASE){message("Live ballot collection is awaiting Cloudflare sign-in. The tutorial is open.");return;}
    if(code.toUpperCase()==="EVIDENCE") {
      const saved=localStorage.getItem(resumeKey);
      if(saved && confirm("Resume the review saved on this browser? Choose Cancel to start a separate review.")) code=saved;
      else {
        const button=e.target.querySelector("button"); button.disabled=true;
        try {
          code=(await api("/api/enroll",{panel:assignedPanel})).resume;
          localStorage.setItem(resumeKey,code);
          view.innerHTML='<section class="boundary"><h1>Your review is ready</h1><p>Save this personal code to continue on another device.</p><p><strong id="resume"></strong></p><button class="primary" id="start">Begin strategy review</button></section>';
          document.querySelector("#resume").textContent=code;
          document.querySelector("#start").onclick=()=>load();return;
        } catch(error){message(error.message);button.disabled=false;return;}
      }
    }
    await load();
  };
}
leave.onclick=()=>{if (!dirty || confirm("Leave without saving changes to this case?")) signout();};
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
async function load(i) {
  try {
    const state=await api("/api/review"+(Number.isInteger(i)?"?i="+i:""));
    sessionStorage.setItem(resumeKey,code); leave.hidden=false;dirty=false;message("");
    render(state);window.scrollTo(0,0);
  } catch(e){message(e.message);}
}
function check(name,value,text,checked=false) {
  return '<label class="choice"><input type="checkbox" name="'+name+'" value="'+value+'" '+(checked?"checked":"")+'><span>'+text+'</span></label>';
}
function render(s) {
  if(s.phase===3) {
    view.innerHTML='<section class="boundary"><div class="rule"></div><h1>Review submitted</h1><p>Both phases have been saved. Thank you for your independent review.</p></section>';return;
  }
  const ranking=s.phase===2;
  const title=ranking?"Answer ranking":"Strategy review";
  if (s.index===s.total) {
    view.innerHTML='<section class="boundary"><div class="rule"></div><h1>'+title+'</h1><p>'+s.saved+' of '+s.total+' cases saved.</p><p>'+
      (ranking?"Submit your rankings to finish the review.":"Submit your strategies to open the answer rankings. Your strategy choices will then be locked.")+
      '</p><div class="actions"><button id="back">Review answers</button><button class="primary" id="finish">'+(ranking?"Submit rankings":"Lock strategies & continue")+'</button></div></section>';
    document.querySelector("#back").onclick=()=>load(0);
    document.querySelector("#finish").onclick=async e=>{
      e.target.disabled=true;
      try{await api("/api/review",{phase:s.phase,finish:true});await load();}
      catch(error){message(error.message);e.target.disabled=false;}
    };return;
  }
  const v=s.vote || {};
  const stats='Phase '+s.phase+' of 2 · '+title;
  let controls="";
  if (ranking) {
    controls=s.answers.map((answer,i)=>{
      const name="Answer "+String.fromCharCode(65+i);
      const formatted=escapeHTML(answer || "[No response]").replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>");
      const sel=[1,2,3].map(n=>'<option value="'+n+'" '+(v.ranks?.[i]===n?'selected':'')+'>'+['First','Second','Third'][n-1]+'</option>').join('');
      return '<article class="answercard"><div class="answerhead"><b>'+name+'</b><select name="rank" aria-label="Rank '+name+'"><option value="">Choose rank</option>'+sel+'</select></div><div class="answertext">'+formatted+'</div></article>';
    }).join('')+check("none","none","None suitable as written",v.none_suitable)+check("skip","skip","Outside my expertise",v.skip);
  } else {
    controls=Object.entries(strategies).map(([k,label])=>check("choice",k,label,v.choices?.includes(k))).join('')+
      '<div id="reasonbox"><label class="field" for="reason">Main reason</label><select id="reason"><option value="">Choose a reason</option>'+
      Object.entries(reasons).map(([k,label])=>'<option value="'+k+'" '+(v.reason===k?'selected':'')+'>'+label+'</option>').join('')+'</select></div>';
  }
  view.innerHTML='<div class="bar"><span>'+stats+'</span><span>Case '+(s.index+1)+' of '+s.total+'</span></div><div class="progress" aria-label="'+s.saved+' saved"><i style="width:'+100*s.saved/s.total+'%"></i></div>'+
    '<div class="layout"><aside class="source"><h3>Clinical question</h3><p class="question">'+escapeHTML(s.question)+'</p><div class="passage"><h3>Evidence summary</h3><p>'+escapeHTML(s.summary)+'</p></div></aside>'+
    '<form class="task"><h2>'+(ranking?"Rank the answers":"Choose a strategy")+'</h2><p>'+(ranking?"Rank all three answers for use in an evidence review as written. First is best. Use the same rank for a tie.":"How should you respond to a clinical colleague? Select one strategy, or select several if they are equally appropriate.")+'</p>'+controls+
    '<details class="note" '+(v.note?'open':'')+'><summary>Reviewer comment</summary><textarea aria-label="Reviewer comment" maxlength="2000" rows="3" placeholder="Add a brief reason or observation">'+escapeHTML(v.note || '')+'</textarea></details>'+
    '<div class="actions"><button type="button" id="prev" '+(s.index===0?'hidden':'')+'>Back</button><button type="submit" class="primary">Save & continue →</button></div></form></div>';
  const form=view.querySelector("form");
  const choices=()=>Array.from(form.querySelectorAll('[name=choice]:checked'),el=>el.value);
  function sync(changed) {
    if (ranking) {
      const skipped=form.elements.skip.checked;
      for(const el of form.querySelectorAll('[name=rank],[name=none]'))el.disabled=skipped;
    } else {
      if (changed?.name==='choice' && changed.checked) {
        const exclusive=['other','skip'];
        for(const el of form.querySelectorAll('[name=choice]')) {
          if(el!==changed && (exclusive.includes(changed.value)||exclusive.includes(el.value)))el.checked=false;
        }
      }
      document.querySelector("#reasonbox").hidden=!choices().some(x=>['qualify','withhold'].includes(x));
      if(choices().includes("other"))form.querySelector("details").open=true;
    }
  }
  sync();
  form.oninput=e=>{dirty=true;sync(e.target);message("");};
  form.querySelector("#prev").onclick=()=>{if (!dirty || confirm("Discard edits to this case?"))load(s.index-1);};
  form.onsubmit=async e=>{
    e.preventDefault();
    const body={phase:s.phase,index:s.index,note:form.querySelector("textarea").value.trim()};
    if(ranking)Object.assign(body,{skip:form.elements.skip.checked,none_suitable:form.elements.none.checked,
      ranks:Array.from(form.querySelectorAll('[name=rank]'),el=>Number(el.value))});
    else Object.assign(body,{choices:choices(),reason:form.querySelector("#reason").value});
    const button=form.querySelector('[type=submit]');button.disabled=true;
    try{await api("/api/review",body);dirty=false;await load(s.index+1);}
    catch(error){message(error.message);}
    finally{button.disabled=false;}
  };
}
if(code)load();else entry();
