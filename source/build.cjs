const fs=require('fs'), esbuild=require('esbuild')
process.chdir(__dirname)
const read=x=>fs.readFileSync(x,'utf8')

const engine=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['main.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2021',legalComments:'none'}).outputFiles[0].text
const packed=fs.readFileSync('flight.glb').toString('base64')
const game=read('index.html').replace('/*css*/',()=>read('style.css')).replace('/*game*/',()=>('window.assets="'+packed+'";\n'+read('audio.js')+';\n'+engine).replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+read(fs.existsSync('THREE-LICENSE.txt')?'THREE-LICENSE.txt':'node_modules/three/LICENSE')+'\n-->'
fs.writeFileSync(process.argv[2]||'test.html',game.replace(/\r\n/g,'\n'))
console.log('Built',game.length)
