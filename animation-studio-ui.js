/* Category rail enhancement for Animation Studio. Uses existing category field and state. */
(function(){
 function init(){
  var root=document.getElementById('seasonal-effects-panel');
  var select=document.getElementById('as-category');
  if(!root||!select||root.querySelector('.as-category-rail'))return;
  var rail=document.createElement('div');rail.className='as-category-rail';rail.setAttribute('aria-label','Animation categories');
  Array.from(select.options).forEach(function(option,index){
   var b=document.createElement('button');b.type='button';b.textContent=option.textContent;b.setAttribute('aria-pressed',index===0?'true':'false');
   b.addEventListener('click',function(){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));rail.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});});
   rail.appendChild(b);
  });
  var layout=root.querySelector('.as-layout');
  if(layout){var label=document.createElement('div');label.className='as-workspace-label';label.textContent='ANIMATION CATEGORIES';layout.parentNode.insertBefore(label,layout);layout.parentNode.insertBefore(rail,layout);}
  select.addEventListener('change',function(){Array.from(rail.children).forEach(function(b,n){b.setAttribute('aria-pressed',String(select.options[n]&&select.options[n].value===select.value));});});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 var observer=new MutationObserver(init);observer.observe(document.documentElement,{childList:true,subtree:true});
})();