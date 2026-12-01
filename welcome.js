document.querySelector("#start").onsubmit=e=>{
 e.preventDefault();
 if(document.querySelector("#code").value.trim().toUpperCase()==="EVIDENCE") location.href="tutorial.html";
 else document.querySelector("#message").textContent="Enter the public study code EVIDENCE.";
};
