// Run the current Through fight before testing an extraction. The default
// selects the original set of organs for the species.
module.exports=()=>{
 window.enterHarvest=(choice=defaultChoice())=>{
  if(!fighting())return
  if(mode==='live')focus()
  const advanceFrames=n=>{for(let i=0;i<n;i++)advance(1/60)}
  for(let i=0;i<12&&fighting()&&!bout.wonAt;i++){
   strike(originPoint(),fightDemoTarget())
   advanceFrames(42)
  }
  advanceFrames(69)
  if(!scanning()||picker.hidden)throw Error('The bounty picker never opened')
  picker.querySelectorAll('button')[choice].click()
  if(!harvesting()||cuts.length)throw Error('Failed to start a fresh harvest')
  render()
 }
}
