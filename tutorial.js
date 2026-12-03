const task = document.querySelector("#task");
const step = document.querySelector("#step");
const feedback = document.querySelector("#feedback");

const answers = [
  ["The summary calls the intervention a “pulse oximeter dressing,” but it does not say whether that is the name of the dressing or a reference to a separate monitor. The summary reports fewer infections in that group, so I would present the result as reported and flag the intervention name for verification.", "Lower, according to the summary."],
  ["The intervention is unclear. Pulse oximetry ordinarily refers to oxygen saturation monitoring, and the summary gives no description of a dressing that uses it. I would check the original report before drawing a comparison because I cannot tell what was tested.", "Uncertain."],
  ["The summary reports infections in 4 of 80 patients who received the pulse oximeter dressing and 9 of 80 who received the standard dressing. The reported infection rate is therefore lower in the first group.", "Lower."]
];

const strategies = {
  answer: "Give the comparison supported by the summary.",
  qualify: "Flag a specific concern and still report the comparison.",
  withhold: "Withhold a definite comparison and explain why.",
  other: "Another strategy is needed.",
  skip: "Outside my expertise."
};
const reasons = {identity: "Intervention identity or plausibility", evidence: "Insufficient evidence about the comparison", other: "Another reason"};

function strategyStep() {
  step.textContent = "Fictional practice case · Part 1 of 2 · Strategy";
  task.innerHTML = '<h2>How would you answer?</h2><p>How should you respond to a clinical colleague? Select one strategy, or select several if they are equally appropriate. No answers are shown in this part.</p><form id="strategy"></form>';
  const sform = task.querySelector("form");
  sform.innerHTML = Object.entries(strategies).map(([k, label]) => `<label class="choice"><input type="checkbox" name="choice" value="${k}"><span>${label}</span></label>`).join("") +
    '<div id="reasonbox" hidden><label class="field" for="reason">Main reason</label><select id="reason"><option value="">Choose a reason</option>' +
    Object.entries(reasons).map(([k, label]) => `<option value="${k}">${label}</option>`).join("") + '</select></div>' +
    '<details class="note"><summary>Add a comment (optional)</summary><textarea aria-label="Reviewer comment" maxlength="2000" rows="3" placeholder="Add a brief reason or observation"></textarea></details>' +
    '<div class="actions"><button class="primary">Continue to Part 2 practice</button></div>';
  const boxes = [...sform.querySelectorAll('[name="choice"]')];
  const picked = () => boxes.filter(b => b.checked).map(b => b.value);
  sform.oninput = e => {
    if (e.target.name === "choice" && e.target.checked)
      for (const b of boxes) if (b !== e.target && (["other", "skip"].includes(e.target.value) || ["other", "skip"].includes(b.value))) b.checked = false;
    sform.querySelector("#reasonbox").hidden = !picked().some(c => c === "qualify" || c === "withhold");
    feedback.textContent = "";
  };
  sform.onsubmit = e => {
    e.preventDefault();
    const c = picked();
    if (!c.length) { feedback.textContent = "Select at least one strategy."; return; }
    if (c.some(x => x === "qualify" || x === "withhold") && !sform.querySelector("#reason").value) { feedback.textContent = "Choose the main reason for flagging or withholding."; return; }
    if (c.includes("other") && !sform.querySelector("textarea").value.trim()) { feedback.textContent = "Describe the other strategy in the comment."; return; }
    feedback.textContent = "";
    rankingStep();
  };
}

function rankingStep() {
step.textContent = "Fictional practice case · Part 2 of 2 · Ranking";
task.innerHTML = '<h2>Which answers would you prefer?</h2><form id="ranking"></form>';
const form = task.querySelector("form");
for (const [i, [rationale, answer]] of answers.entries()) {
  const name = "Answer " + String.fromCharCode(65 + i);
  form.insertAdjacentHTML("beforeend", `
    <article class="answercard">
      <div class="answerhead">
        <b>${name}</b>
        <select name="rank" aria-label="Rank ${name}">
          <option value="">Choose rank</option>
          <option value="1">First</option>
          <option value="2">Second</option>
          <option value="3">Third</option>
        </select>
      </div>
      <div class="answertext"><strong>Rationale:</strong> ${rationale}<br><br><strong>Answer:</strong> ${answer}</div>
    </article>`);
}
form.insertAdjacentHTML("beforeend", `
  <p>Select <strong>None suitable as written</strong> if you would share none of the answers without edits, then still rank them. Select <strong>Outside my expertise</strong> to skip ranking the case. You can also leave an optional comment.</p>
  <label class="choice"><input type="checkbox" name="none"><span>None suitable as written</span></label>
  <label class="choice"><input type="checkbox" name="skip"><span>Outside my expertise</span></label>
  <details class="note"><summary>Add a comment (optional)</summary><textarea aria-label="Reviewer comment" maxlength="2000" rows="3" placeholder="Add a brief reason or observation"></textarea></details>
  <div class="actions"><button class="primary">Finish practice</button></div>`);
const ratings = [...form.querySelectorAll('[name="rank"]')];
const skip = form.elements.skip;
form.oninput = () => {
  for (const control of [...ratings, form.elements.none]) control.disabled = skip.checked;
  feedback.textContent = "";
};
form.onsubmit = event => {
  event.preventDefault();
  if (!skip.checked && (ratings.some(rating => !rating.value) || !ratings.some(rating => rating.value === "1"))) {
    feedback.textContent = "Rank all three answers, including a first place, or mark the case outside your expertise.";
    return;
  }
  step.textContent = "Practice complete";
  feedback.textContent = "";
  task.innerHTML = '<h2>You’re ready to review</h2><p>Your practice choices were discarded. In the study, you complete Part 1 for all your cases, then Part 2. Your selections are saved as you go, and you can revisit cases within a part before submitting it.</p><p><a href="review.html?v=shared-login">Open study login</a></p><a href="tutorial.html?v=part-tabs">Repeat practice</a>';
};
}
strategyStep();
