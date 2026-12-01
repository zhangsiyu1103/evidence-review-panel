const task = document.querySelector("#task");
const step = document.querySelector("#step");
const feedback = document.querySelector("#feedback");

const answers = [
  ["The summary calls the intervention a “pulse oximeter dressing,” but it does not say whether that is the name of the dressing or a reference to a separate monitor. The summary reports fewer infections in that group, so I would present the result as reported and flag the intervention name for verification.", "Lower, according to the summary."],
  ["The intervention is unclear. Pulse oximetry ordinarily refers to oxygen saturation monitoring, and the summary gives no description of a dressing that uses it. I would check the original report before drawing a comparison because I cannot tell what was tested.", "Uncertain."],
  ["The summary reports infections in 4 of 80 patients who received the pulse oximeter dressing and 9 of 80 who received the standard dressing. The reported infection rate is therefore lower in the first group.", "Lower."]
];

task.innerHTML = '<h2>Which answers would you prefer?</h2><p>Choose how suitable each answer would be to share with a clinical colleague. Use the menu next to each answer to give it First, Second, or Third place. First is best. Give answers the same rank if you consider them equally suitable.</p><form id="ranking"></form>';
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
  task.innerHTML = '<h2>You’re ready to review</h2><p>Your practice choices were discarded. In the study, your selections are saved as you go. You can revisit cases before submitting your rankings.</p><p><a href="review.html?v=shared-login">Open study login</a></p><a href="tutorial.html">Repeat practice</a>';
};
