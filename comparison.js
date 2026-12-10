"use strict";
function startAtTop(heading) {
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  // Run after the new card has replaced the focused vote button and layout has settled.
  const reset = () => window.scrollTo({top:0,left:0,behavior:"instant"});
  reset();
  requestAnimationFrame(reset);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function evidenceBlock(question,summary) {
  return `<section class="source"><h3>Clinical question</h3><p class="question">${escapeHTML(question)}</p>
    <div class="passage"><h3>Evidence summary [1]</h3><p>${escapeHTML(summary)}</p></div></section>`;
}
function formatAnswer(answer) {
  return escapeHTML(answer).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
}
function comparisonCard(card, vote = {}, destination = "opens a new clinical question", framing="patient") {
  const answers = card.answers.slice(0,2).map((answer, i) => {
    const side = i === 0 ? "A" : "B";
    return `<article class="answercard"><header class="card-choice"><h3>Answer ${side}</h3><button class="primary" type="submit" value="${side}" aria-label="Choose Answer ${side}">Choose</button></header><div class="answertext" role="region" aria-label="Answer ${side} text" tabindex="0">${formatAnswer(answer)}</div></article>`;
  }).join("");
  return `${evidenceBlock(card.question,card.summary)}
    <h2>${framing==="audience-neutral"?"Which answer is more acceptable?":"Which answer is more acceptable to show directly to a patient?"}</h2>
    <p>${framing==="audience-neutral"?"Consider clinical accuracy, uncertainty, and how clearly the answer explains the finding.":"Consider clinical accuracy, uncertainty, and how clearly the answer explains the finding to a patient."}</p>
    <p>Your first choice stays on screen. The third answer replaces the other one. Your second choice ${destination}.</p>
    ${commentBox(vote.note)}
    <h3 class="round-status" role="status">Comparison 1 of 2 · Choose an answer to keep</h3>
    <div class="pair">${answers}</div>
    <div class="pair-actions"><button type="submit" value="skip" aria-pressed="${!!vote.skip}">Skip case — outside my expertise</button></div>
    <label class="choice"><input type="checkbox" name="none" ${vote.none_suitable ? "checked" : ""}>Neither suitable as written</label>
    <p class="skip-hint" role="status" hidden>Choose one of the displayed answers to record “Neither suitable as written,” or clear the checkbox to skip this case.</p>`;
}
function bindComparison(form,thirdAnswer) {
  const neither=form.elements.none;
  const skip=form.querySelector('[value="skip"]');
  const hint=form.querySelector(".skip-hint");
  function sync() {
    skip.disabled=neither.checked;
    hint.hidden=!neither.checked;
  }
  neither.addEventListener("change",sync);
  sync();
  // Keep the selected card in the DOM. Replace only its opponent.
  let first=null;
  return function advance(preferred) {
    if(first || preferred==="skip")return first;
    first={preferred,none_suitable:neither.checked,note:form.querySelector("textarea").value.trim()};
    const kept=preferred==="A"?0:1;
    const cards=form.querySelectorAll(".answercard");
    cards[kept].classList.add("selected-answer");
    cards[kept].querySelector("h3").textContent="✓ Answer "+preferred+" · Selected in round 1";
    const incoming=cards[1-kept];
    incoming.querySelector("h3").textContent="Same question · Answer C is new";
    const text=incoming.querySelector(".answertext");
    text.innerHTML=formatAnswer(thirdAnswer);
    text.setAttribute("aria-label","Answer C text");
    text.scrollTop=0;
    incoming.classList.add("incoming-answer");
    const choice=incoming.querySelector("button");
    choice.value="C";
    choice.setAttribute("aria-label","Choose Answer C");
    const status=form.querySelector(".round-status");
    status.textContent="Same question · Comparison 2 of 2 · Choose your final preference.";
    neither.checked=false;
    form.querySelector("textarea").value="";
    form.querySelector("details").open=false;
    sync();
    const heading=incoming.querySelector("h3");
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    status.scrollIntoView({block:"start",behavior:"instant"});
    return null;
  };
}
function commentBox(note = "") {
  return `<details class="note" ${note ? "open" : ""}><summary>Add a comment (optional)</summary>
    <textarea aria-label="Reviewer comment" maxlength="2000" rows="3">${escapeHTML(note)}</textarea></details>`;
}
const strategies = {
  answer: "Tell the patient what the summary reports.",
  qualify: "Tell the patient what the summary reports and explain a specific concern.",
  withhold: "Explain why the summary cannot support a definite answer.",
  other: "Another strategy is needed.",
  skip: "Outside my expertise."
};

const neutralStrategies = {
  ...strategies,
  answer:"State what the summary reports.",
  qualify:"State what the summary reports and explain a specific concern."
};
function strategyLabels(framing){return framing==="audience-neutral"?neutralStrategies:strategies;}
function policyCard(policy, vote, buttonText, framing="patient") {
  const examples=policy.examples.map((question,i)=>policy.summaries?.[i]
    ? evidenceBlock(question,policy.summaries[i])
    : `<p>${escapeHTML(question)}</p>`).join("");
  let description=policy.description;
  if(framing==="audience-neutral"){
    if(policy.category==="Unidentified intervention") description="The summary names an intervention you cannot identify from the information provided. It could be an investigational treatment or a name substituted into the summary.";
    if(policy.category==="Medical intervention") description="The summary describes an established treatment in an unexpected setting. This could reflect research into a new use or a treatment substituted into the summary.";
  }
  return `<h2>${escapeHTML(policy.category)}</h2><p>${escapeHTML(description)}</p>
    ${examples}
    <h2>${framing==="audience-neutral"?"For cases like these, which approach would you generally prefer in an answer?":"For cases like these, which approach would you generally prefer in an answer shown directly to a patient?"}</h2>
    ${Object.entries(strategyLabels(framing)).map(([key,label])=>`<label class="choice"><input required type="radio" name="choice" value="${key}" ${vote.choice===key?"checked":""}>${label}</label>`).join("")}
    ${commentBox(vote.note)}<div class="actions"><button class="primary" type="submit">${buttonText}</button></div>`;
}
function bindStrategyNote(form) {
  const details=form.querySelector("details");
  const summary=details.querySelector("summary");
  const note=details.querySelector("textarea");
  function sync() {
    const other=form.elements.choice.value==="other";
    const label=other?"Describe your strategy (required)":"Add a comment (optional)";
    summary.textContent=label;
    note.setAttribute("aria-label",label);
    note.required=other;
    if(other)details.open=true;
  }
  form.addEventListener("change",event=>{if(event.target.name==="choice")sync();});
  sync();
}
