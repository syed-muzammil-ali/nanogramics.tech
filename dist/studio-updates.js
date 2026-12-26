
(() => {
 const entry=document.getElementById('agent-entry');
 if(entry) entry.addEventListener('submit',event=>{
   event.preventDefault();
   const question=document.getElementById('agent-question').value.trim();
   try {sessionStorage.setItem('nanogramics-agent-question',question)} catch {}
   location.href='talk-to-our-agent.html';
 });
 const opener=document.getElementById('open-agent-page');
 if(!opener) return;
 let question='';
 try {question=sessionStorage.getItem('nanogramics-agent-question')||'';sessionStorage.removeItem('nanogramics-agent-question')} catch {}

 const deadline=Date.now()+15000;
 function attempt(){
   const root=document.getElementById('nanogramics-agent')?.shadowRoot;
   const dialog=root?.querySelector('dialog');
   if(dialog && !dialog.open) opener.click();
   const input=root?.querySelector('dialog[open] input[aria-label="Chat message"]');
   if(input){
     if(!question){input.focus();return}
     const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
     setter.call(input,question);
     input.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
     requestAnimationFrame(()=>input.form?.requestSubmit());
     return;
   }
   if(Date.now()<deadline) requestAnimationFrame(attempt);
 }
 requestAnimationFrame(attempt);
})();
