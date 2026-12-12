#!/bin/bash
# usage: runall.sh outdir
O=$1; mkdir -p $O; cd "$(dirname "$0")"
ls *.js | xargs -P ${P:-6} -I{} sh -c "NODE_PATH=$(npm root -g) timeout 600 node {} > $O/{}.log 2>&1; echo \$? > $O/{}.rc"
for f in *.js; do if grep -q noerr $O/$f.log; then r=ok; else r="FAIL rc=$(cat $O/$f.rc)"; fi; echo "$f $r"; done | grep -v " ok$"
