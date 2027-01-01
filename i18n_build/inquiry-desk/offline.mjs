import {read} from './database.mjs'
const modules=['model','demo','app'].map(name=>read('desk/'+name+'.js').replace(/^import .*|^const \{team,seed\}=.*$/gm,'').replace(/^export /gm,''))
process.stdout.write(read('desk/index.tpl').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('desk/style.css')+'</style>')
 .replace('<script type="module" src="./app.js"></script>',()=>'<script type="module">'+modules.join('\n')+'</script>'))
