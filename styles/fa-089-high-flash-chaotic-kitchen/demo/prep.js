"use strict";
// The same self-contained render functions run on the page and in a local
// worker. No fetch or importScripts call is needed when opened from disk.
function cacheFrames(){
  const {renderSet}=createKitchen(createStudio());
  self.onmessage=event=>{
    for(const name of event.data){
      const bitmap=renderSet(name).transferToImageBitmap();
      self.postMessage({name,bitmap},[bitmap])
    }
  };
}
function prepareFrames(pending,accept,fallback){
  const source=[createStudio.toString(),createKitchen.toString(),cacheFrames.toString(),'cacheFrames();'].join('\n');
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  let worker;
  function release(){
    URL.revokeObjectURL(url);
    if(worker)worker.terminate()
  }
  try{
    worker=new Worker(url);
    worker.onmessage=event=>{
      const {name,bitmap}=event.data;
      accept(name,bitmap);
      if(name===pending[pending.length-1])release()
    };
    worker.onerror=event=>{event.preventDefault();release();fallback()};
    worker.postMessage(pending)
  }catch(error){release();fallback()}
}
