const assignment=new URLSearchParams(location.search).get("panel");
const suffix=/^[1-5]$/.test(assignment||"")?"?panel="+assignment:"";
document.querySelector("#review-link").href="review.html"+suffix;
document.querySelector("#start").onsubmit=e=>{
 e.preventDefault();
 if(document.querySelector("#code").value.trim().toUpperCase()==="EVIDENCE") location.href="tutorial.html"+suffix;
 else document.querySelector("#message").textContent="Enter the public study code EVIDENCE.";
};
