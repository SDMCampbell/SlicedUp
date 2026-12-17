// Only the game's own canvas and mixer feed the recording.
function filmFormat(){
 if(!canvas.captureStream||!window.MediaRecorder?.isTypeSupported||!window.File)return null
 return ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4']
  .find(type=>MediaRecorder.isTypeSupported(type))
}
function openRecorder(){
 const mimeType=filmFormat(),stream=canvas.captureStream(60)
 const chunks=[]
 let recorder,mix
 function release(){
  if(mix)gameMix.disconnect(mix)
  stream.getTracks().forEach(track=>track.stop())
 }
 try{
  if(!muted&&gameMix&&!offline&&ac.createMediaStreamDestination){
   mix=ac.createMediaStreamDestination()
   gameMix.connect(mix)
   for(const track of mix.stream.getAudioTracks())stream.addTrack(track)
  }
  recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000})
  const done=new Promise(resolve=>{
   let failed=false
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onerror=()=>{failed=true}
   recorder.onstop=()=>{
    release()
    const type=mimeType.split(';')[0]
    resolve(failed||!chunks.length?null:new Blob(chunks,{type}))
   }
  })
  recorder.start()
  return {recorder,done}
 }catch(error){
  release()
  throw error
 }
}
let recording=null,clipFile=null,clipToken=0
const saveClip=$('#downloadClip')
function clearClip(){
 endClip(false)
 clipToken++
 if(clipFile)URL.revokeObjectURL(saveClip.href)
 clipFile=null
 $('#shareClip').hidden=true
 $('#clipEdit').hidden=false;$('#newClip').hidden=true
 saveClip.removeAttribute('href');saveClip.hidden=true
 $('#makeClip').hidden=false
 $('#clipStatus').textContent=''
}
function endClip(complete){
 if(!recording)return
 const job=recording
 recording=null
 cinema.classList.remove('recording')
 $('#leaveFilm').firstChild.textContent='Results '
 if(job.recorder.state!=='inactive')job.recorder.stop()
 if(!complete){$('#clipStatus').textContent='Clip cancelled';return}
 const token=clipToken
 $('#clipStatus').textContent='Finishing clip…'
 $('#makeClip').hidden=true;$('#clipEdit').hidden=true
 job.done.then(blob=>{
  if(token!==clipToken)return
  if(!blob){
   $('#makeClip').hidden=false;$('#clipEdit').hidden=false
   $('#clipStatus').textContent='Recording failed. Try again.'
   return
  }
  const ext=blob.type==='video/mp4'?'mp4':'webm'
  const edit=$('#clipEdit').value==='1'?'Spotlight':'Full'
  const name='KIRU-'+level().name+'-'+style+'-'+edit+'.'+ext
  clipFile=new File([blob],name,{type:blob.type})
  saveClip.href=URL.createObjectURL(clipFile)
  saveClip.download=name;saveClip.hidden=false
  $('#newClip').hidden=false
  $('#shareClip').hidden=!canShareClip(clipFile)
  $('#clipStatus').textContent=ext.toUpperCase()+' · '+(blob.size/1000000).toFixed(1)+' MB'
 })
}
$('#makeClip').onclick=()=>{
 enableAudio()
 dialog.close();paused=false
 replay(Number($('#clipEdit').value),{sameTake:true});render()
 try{
  recording=openRecorder()
  cinema.classList.add('recording')
  $('#leaveFilm').firstChild.textContent='Cancel '
 }catch{
  finish()
  $('#clipStatus').textContent='Recording unavailable in this browser.'
 }
}
function interruptClip(){
 if(recording){
  finish()
  $('#clipStatus').textContent='Recording stopped. Keep this view open to make a clip.'
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptClip()})
function canShareClip(file){
 try{return !!(navigator.share&&navigator.canShare?.({files:[file]}))}
 catch{return false}
}
$('#shareClip').onclick=async()=>{
 if(!clipFile||!canShareClip(clipFile))return
 const file=clipFile
 try{await navigator.share({files:[file],title:'KIRU · '+level().name})}
 catch(error){
  if(file===clipFile&&error.name!=='AbortError')$('#clipStatus').textContent='Use Save clip to keep your film.'
 }
}
$('#newClip').onclick=()=>{clearClip();$('#clipEdit').focus()}
