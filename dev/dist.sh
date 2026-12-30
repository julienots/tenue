# version à livrer : un seul script, tout en local
cd "$(dirname "$0")/.."; rm -rf dist; mkdir -p dist
node_modules/.bin/esbuild site/main.js --bundle --minify --format=esm --target=es2022 --alias:three/addons=./node_modules/three/examples/jsm --alias:three=./node_modules/three/build/three.module.js --outfile=dist/main.js --legal-comments=eof
cp -r site/style.css site/athlete.glb site/public.glb site/fonts site/son dist/
python3 - <<'P'
import re
s=open('site/index.html').read(); s=re.sub(r'<script type="importmap">.*?</script>\n','',s,flags=re.S); open('dist/index.html','w').write(s)
P
du -sh dist
