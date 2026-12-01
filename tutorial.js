function keepAssignment(){
 const panel=new URLSearchParams(location.search).get("panel");
 if(/^[1-5]$/.test(panel||"")) document.querySelectorAll("a").forEach(a=>a.search="?panel="+panel);
}
keepAssignment();
const task=document.querySelector("#task"), step=document.querySelector("#step"), feedback=document.querySelector("#feedback");
document.querySelector("#practice").onsubmit=e=>{
  e.preventDefault();
  if(!task.querySelector("input:checked")){feedback.textContent="Choose at least one strategy to try the next step.";return;}
  feedback.textContent="";step.textContent="Practice · Answer ranking · 2 of 2";
  task.innerHTML='<h2>Rank three answers</h2><p>First is best. Ties are welcome. In the study, you can also flag that none are suitable as written.</p><form id="ranking"></form>';
  const form=task.querySelector("form");
  ["More diaries were returned in the text group: 16 of 20 versus 10 of 20.","More diaries were returned in the email group.","The summary gives no counts for either group."].forEach((text,i)=>{
    const label=document.createElement("label");label.className="answercard";label.style.display="block";
    label.innerHTML='<b>Answer '+String.fromCharCode(65+i)+'</b><p>'+text+'</p><select required><option value="">Choose rank</option><option>First</option><option>Second</option><option>Third</option></select>'; form.append(label);
  });
  form.insertAdjacentHTML("beforeend",'<button class="primary">Finish practice</button>');
  form.onsubmit=e=>{
    e.preventDefault();
    if(!Array.from(form.querySelectorAll("select")).some(el=>el.value==="First")){feedback.textContent="Give at least one answer first place.";return;}
    step.textContent="Practice complete";feedback.textContent="";task.innerHTML='<h2>You’re ready to review</h2><p>Your practice choices were discarded. In the real review, save each case as you go. You can revisit cases before locking a phase.</p><p><a href="review.html">Open reviewer access</a></p><a href="tutorial.html">Repeat practice</a>';keepAssignment();
  };
};
