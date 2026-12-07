import base64, json, os
R=os.path.dirname(os.path.abspath(__file__))
imgs={}
for k in 'dtfsbm':
    imgs[k]='data:image/png;base64,'+base64.b64encode(open(f'{R}/assets/{k}.png','rb').read()).decode()
js='\n'.join(open(f'{R}/src/{f}').read() for f in ['logic.js','data.js','slopes.js','game.js'])
html=open(f'{R}/src/index.template.html').read().replace('/*IMGDATA*/',json.dumps(imgs)).replace('/*SCRIPTS*/',js)
os.makedirs(f'{R}/dist',exist_ok=True)
open(f'{R}/dist/index.html','w').write(html)
print('built',len(html)//1024,'KB')
