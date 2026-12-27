set -e
export PATH="$PWD/lane-tools/node/bin:$PATH"
cd lanes/apps/web
APP_VERSION=0.1.18 VITE_RELEASE_CHANNEL=beta T3CODE_WEB_SOURCEMAP=false ../../node_modules/.bin/vp build > ../../../web-build.log 2>&1 || { tail -22 ../../../web-build.log; exit 1; }
tail -3 ../../../web-build.log
