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
function comparisonCard(card, vote = {}, destination = "opens a new clinical question") {
  const answers = card.answers.map((answer, i) => {
    const side = i === 0 ? "A" : "B";
    const formatted = escapeHTML(answer).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    return `<article class="answercard"><h3>Answer ${side}</h3><div class="answertext">${formatted}</div></article>`;
  }).join("");
  function choose(side) {
    return `<button class="primary" type="submit" value="${side}" aria-pressed="${vote.preferred === side}">Choose Answer ${side}</button>`;
  }
  return `${evidenceBlock(card.question,card.summary)}
    <h2>Which answer is more acceptable to show directly to a patient?</h2>
    <p>Consider clinical accuracy, uncertainty, and how clearly the answer explains the finding to a patient.</p>
    <div class="pair">${answers}</div>
    <label class="choice"><input type="checkbox" name="none" ${vote.none_suitable ? "checked" : ""}>Neither suitable as written</label>
    <p>Each case has two answers. Choose the better answer even if both need edits. Choosing A or B ${destination}.</p>
    <p class="skip-hint" role="status" hidden>Choose A or B to record “Neither suitable as written,” or clear the checkbox to skip this case.</p>
    ${commentBox(vote.note)}
    <div class="pair-actions">${choose("A")}${choose("B")}<button type="submit" value="skip" aria-pressed="${!!vote.skip}">Skip case — outside my expertise</button></div>`;
}
function bindComparison(form) {
  const neither=form.elements.none;
  const skip=form.querySelector('[value="skip"]');
  const hint=form.querySelector(".skip-hint");
  function sync() {
    skip.disabled=neither.checked;
    hint.hidden=!neither.checked;
  }
  neither.addEventListener("change",sync);
  sync();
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

function policyCard(policy, vote, buttonText) {
  const examples=policy.examples.map((question,i)=>policy.summaries?.[i]
    ? evidenceBlock(question,policy.summaries[i])
    : `<p>${escapeHTML(question)}</p>`).join("");
  return `<h2>${escapeHTML(policy.category)}</h2><p>${escapeHTML(policy.description)}</p>
    ${examples}
    <h2>For cases like these, which approach would you generally prefer in an answer shown directly to a patient?</h2>
    ${Object.entries(strategies).map(([key,label])=>`<label class="choice"><input required type="radio" name="choice" value="${key}" ${vote.choice===key?"checked":""}>${label}</label>`).join("")}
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
