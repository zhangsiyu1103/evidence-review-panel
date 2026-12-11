"use strict";
async function practice() {
  const framing=new URLSearchParams(location.search).get("framing")==="patient"?"patient":"audience-neutral";
  const step=document.querySelector("#step");
  const form=document.querySelector("#practice");
  const response=await fetch("practice.json?v=three7");
  if(!response.ok)throw Error("Practice cases could not be loaded. Reload to try again.");
  const cases=await response.json();
  // Lead the current practice comparisons with the unedited study.
  if(framing==="audience-neutral") [cases[0],cases[4]]=[cases[4],cases[0]];
  let index=0;
  function title(text) {
    step.textContent=text;
    startAtTop(step);
  }
  function showComparison() {
    let destination="opens a new practice question";
    if(index===0)destination="lets you start the study or continue practice";
    if(index===cases.length-1)destination="finishes practice";
    form.innerHTML=comparisonCard(cases[index],{},destination,framing);
    const advance=bindComparison(form,cases[index].answers[2]);
    title(`Practice case ${index+1} of ${cases.length}`);
    form.onsubmit=event=>{
      event.preventDefault();
      if(!event.submitter)return;
      const selected=event.submitter.value;
      if(!advance(selected))return;
      index++;
      if(index===cases.length){
        form.innerHTML='<a href="review.html">Start the study</a>';
        title("Practice complete");
      }else if(index===1){
        form.innerHTML='<a href="review.html">Start the study</a> <button type="button">Continue practice</button>';
        title("First practice case complete");
        form.querySelector("button").onclick=showComparison;
      }else showComparison();
    };
  }
  const example=cases[2];
  form.innerHTML=policyCard({category:"Unidentified intervention",description:"This practice summary names an intervention using an invented term.",examples:[example.question],summaries:[example.summary]},{},"Continue to practice comparison",framing);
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
