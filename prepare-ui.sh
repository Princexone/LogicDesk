#!/bin/sh
# Run from the project root. Serve only the generated temporary directory...
set -eu
target=$(mktemp -d)
cp -R dist "$target/"
cp editor-test.js layout-test.html "$target/"
cd "$target"
sed 's|<script type=module|<script src="mock.js"></script><script type=module|' dist/index.html >dist/test-frame.html
cat >dist/mock.js <<'JS'
const cache=new Map()
Object.defineProperty(window,'localStorage',{value:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)}})
JS
sed 's|src="dist/"|src="test-frame.html"|' layout-test.html >dist/check.html
sed -i '/^<\/script>$/d' dist/check.html
cat editor-test.js >>dist/check.html
echo 'await runEditorChecks(frame,check,wait);out.textContent+="DONE";</script>' >>dist/check.html
grep -q 'src="mock.js"' dist/test-frame.html
grep -q 'src="test-frame.html"' dist/check.html
echo "Serve $target/dist locally and open /check.html"
