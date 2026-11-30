// Сохраняем последовательными запросами: поздний ответ не затирает новый ввод.
export function initTaskEditorAutosave({overlay,save,delay=500}){
 const fields=overlay.querySelector('.fc-week-task-fields'),status=overlay.querySelector('[data-task-autosave]');
 let version=0,saved=0,timer,pending=null,disposed=false;
 function message(text,error=false){status.textContent=text;status.style.color=error?'var(--danger,#b42318)':'';}
 async function flush(){
  clearTimeout(timer);
  if(pending)return pending;
  pending=(async()=>{
   while(!disposed&&saved<version){
    const current=version;message('Сохраняется…');
    try{await save();saved=current;message(saved===version?'Сохранено':'Сохраняется…');}
    catch(error){message('Не сохранено: '+error.message+' Измените поле, чтобы повторить.',true);return false;}
   }
   return saved===version;
  })();
  try{return await pending;}finally{pending=null;}
 }
 function changed(event){if(event.isComposing)return;version++;message('Есть изменения…');clearTimeout(timer);timer=setTimeout(flush,delay);}
 fields.addEventListener('input',changed);fields.addEventListener('change',changed);
 const unload=event=>{if(saved<version){event.preventDefault();event.returnValue='';}};
 window.addEventListener('beforeunload',unload);
 function dispose(){disposed=true;clearTimeout(timer);document.removeEventListener('keydown',escape,true);window.removeEventListener('beforeunload',unload);observer.disconnect();}
 async function close(){if(await flush()){dispose();overlay.remove();return true;}return false;}
 function escape(event){if(event.key!=='Escape'||event.isComposing||!overlay.isConnected)return;event.preventDefault();event.stopImmediatePropagation();close();}
 document.addEventListener('keydown',escape,true);
 const observer=new MutationObserver(()=>{if(!overlay.isConnected)dispose();});observer.observe(document.body,{childList:true});
 overlay.closeEditor=close;overlay.flushEditor=flush;
 message('Изменения сохраняются автоматически');
 return {flush,close};
}
