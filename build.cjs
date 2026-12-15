const fs = require('node:fs')
const html = fs.readFileSync('index.html','utf8')
fs.writeFileSync('Kiru.html', html.replace(/<script src="(\w+).js"><\/script>/g,
  (_, name) => '<script>\n' + fs.readFileSync(name+'.js','utf8') + '\n</script>'))
// Inline the history data as well so that the gallery works over file://.
const history = JSON.parse(fs.readFileSync('versions/timeline.json','utf8'))
const template = fs.readFileSync('tools/history.html','utf8')
fs.writeFileSync('Kiru-History.html', template.replace('/*HISTORY*/null',
  () => JSON.stringify(history).replaceAll('<','\\u003c')))
