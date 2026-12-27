export PATH="$PWD/lane-tools/node/bin:$PATH"
cd lanes
node_modules/.bin/effect-tsgo tsc --noEmit -p apps/web/tsconfig.json --lib es2024,esnext.disposable,dom,dom.iterable > ../check-lanes.log 2>&1
status=$?
head -5 ../check-lanes.log|cut -c1-210
exit $status
