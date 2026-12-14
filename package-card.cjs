// Build the offline edition without third-party dependencies.
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const media = {};
for (const file of fs.readdirSync('assets')) {
  if (file === 'winter.webp') continue;
  const mime = { jpg:'image/jpeg', m4a:'audio/mp4', webp:'image/webp', ttf:'font/ttf' }[file.split('.').pop()];
  if (mime) media['assets/' + file] = 'data:' + mime + ';base64,' + fs.readFileSync('assets/' + file).toString('base64');
}
const css = read('style.css').replace(/url\((assets\/[^)]+)\)/g, (_,path) => {
  const url = media[path];
  if (!url) throw Error(path);
  delete media[path];
  return 'url(' + url + ')';
});
const script = read('app.js').replace("image.src = 'assets/' + file + '.jpg'", "image.src = media['assets/' + file + '.jpg']")
  .replace("new Audio('assets/' + note.id + '-meow.m4a')", "new Audio(media['assets/' + note.id + '-meow.m4a'])");
const licenses = ['greatvibes','cormorantgaramond'].map(name => read('assets/'+name+'-license.txt')).join('\n');
const html = read('index.html').replace(/<link rel="preload".*?>/, '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style><!--\n'+licenses+'\n-->')
  .replace('<script src="content.js"></script>', () => '<script>const media=' + JSON.stringify(media) + ';\n' + read('content.js') + '</script>')
  .replace('<script src="app.js"></script>', () => '<script>' + script + '</script>');
fs.writeFileSync('Lisowski-Christmas-2026.html', html);
