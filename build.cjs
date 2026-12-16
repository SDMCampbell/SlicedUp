const fs = require('node:fs')
const html = fs.readFileSync('index.html','utf8')
fs.writeFileSync('Kiru.html', html.replace(/<script src="(\w+).js"><\/script>/g,
  (_, name) => '<script>\n' + fs.readFileSync(name+'.js','utf8') + '\n</script>'))
// Inline the history data as well so that the gallery works over file://.
const history = JSON.parse(fs.readFileSync('versions/timeline.json','utf8'))
// Preserve the original experiments. Only in the gallery, guard an empty
// stroke list so holding still or starting Demo can render the first frame.
// Intern whole script blocks shared by these builds for the offline gallery.
const blocks = new Map()
for(const v of history.versions){
  if(v.version<38 || v.version>54)continue
  const html=fs.readFileSync(v.path,'utf8')
    .replace('&&age>cuts.at(-1).hit','&&cuts.length&&age>cuts.at(-1).hit')
  v.preview=html.split('<script>').map(part=>{
    if(!blocks.has(part))blocks.set(part,blocks.size)
    return blocks.get(part)
  })
}
history.blocks=[...blocks.keys()]
const template = fs.readFileSync('tools/history.html','utf8')
fs.writeFileSync('Kiru-History.html', template.replace('/*HISTORY*/null',
  () => JSON.stringify(history).replaceAll('<','\\u003c')))
