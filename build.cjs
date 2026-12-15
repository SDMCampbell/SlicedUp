const fs = require('node:fs')
const html = fs.readFileSync('index.html','utf8')
fs.writeFileSync('Kiru.html', html.replace(/<script src="(\w+).js"><\/script>/g,
  (_, name) => '<script>\n' + fs.readFileSync(name+'.js','utf8') + '\n</script>'))
