"use strict";
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function comparisonCard(card, vote = {}, editing = false) {
  const answers = card.answers.map((answer, i) => {
    const side = i === 0 ? "A" : "B";
    const formatted = escapeHTML(answer).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    return `<article class="answercard"><h3>Answer ${side}</h3><div class="answertext">${formatted}</div></article>`;
  }).join("");
  function choose(side) {
    return `<button class="primary" type="submit" value="${side}" aria-pressed="${vote.preferred === side}">Choose Answer ${side}</button>`;
  }
  return `<section class="source"><h3>Clinical question</h3><p class="question">${escapeHTML(card.question)}</p>
    <div class="passage"><h3>Evidence summary [1]</h3><p>${escapeHTML(card.summary)}</p></div></section>
    <h2>Which answer is more acceptable to show directly to a patient?</h2>
    <p>Consider clinical accuracy, uncertainty, and how clearly the answer explains the finding to a patient.</p>
    <div class="pair">${answers}</div>
    <label class="choice"><input type="checkbox" name="none" ${vote.none_suitable ? "checked" : ""}>Neither suitable as written</label>
    <p>Choose the better answer even if both need edits. ${editing ? "Your choice returns you to the saved list." : "Your choice opens the next card."}</p>
    ${commentBox(vote.note)}
    <div class="pair-actions">${choose("A")}${choose("B")}<button type="submit" value="skip" aria-pressed="${!!vote.skip}">Outside my expertise</button></div>`;
}
function commentBox(note = "") {
  return `<details class="note" ${note ? "open" : ""}><summary>Add a comment (optional)</summary>
    <textarea aria-label="Reviewer comment" maxlength="2000" rows="3">${escapeHTML(note)}</textarea></details>`;
}
const strategies = {
  answer: "Give the comparison supported by the summary.",
  qualify: "Flag a specific concern and still report the comparison.",
  withhold: "Withhold a definite comparison and explain why.",
  other: "Another strategy is needed.",
  skip: "Outside my expertise."
};

function policyCard(policy, vote, buttonText) {
  return `<section class="source"><h2>${escapeHTML(policy.category)}</h2><p>${escapeHTML(policy.description)}</p>
    <h3>Examples</h3><ul>${policy.examples.map(ex=>"<li>"+escapeHTML(ex)+"</li>").join("")}</ul></section>
    <h2>Across examples like these, which response strategy would you generally prefer for a patient?</h2>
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
