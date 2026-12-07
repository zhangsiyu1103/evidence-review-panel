"use strict";
async function practice() {
  const step=document.querySelector("#step");
  const form=document.querySelector("#practice");
  const response=await fetch("practice.json?v=pairs30");
  if(!response.ok)throw Error("Practice cases could not be loaded. Reload to try again.");
  const cases=await response.json();
  let index=0;
  function title(text) {
    step.textContent=text;
    step.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function showComparison() {
    title(`Practice case ${index+1} of ${cases.length}`);
    form.innerHTML=comparisonCard(cases[index]);
    form.onsubmit=event=>{
      event.preventDefault();
      index++;
      if(index===cases.length){
        title("Practice complete");
        form.innerHTML='<a href="review.html">Start the study</a>';
      }else if(index===1){
        title("First practice comparison complete");
        form.innerHTML='<a href="review.html">Start the study</a> <button type="button">Continue practice</button>';
        form.querySelector("button").onclick=showComparison;
      }else showComparison();
    };
  }
  form.innerHTML=policyCard({category:"Unidentified intervention",description:"A summary uses an unfamiliar intervention name without defining it.",examples:["A fatigue study compares an intervention called Nalo with usual care.","A pain study compares a tablet called Vemi with placebo."]},{},"Continue to practice comparison");
  bindStrategyNote(form);
  form.onsubmit=event=>{
    event.preventDefault();
    if(form.elements.choice.value==="other" && !form.querySelector("textarea").value.trim()){
      form.querySelector("details").open=true;
      form.querySelector("textarea").focus();
      step.textContent="Describe your practice strategy before continuing.";
      return;
    }
    document.querySelector(".practice-guide").hidden=true;
    showComparison();
  };
}
practice().catch(error=>{document.querySelector("#step").textContent=error.message;});
