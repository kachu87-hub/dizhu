#!/bin/bash
# CI 核心回歸：虛擬專案 c01_core＋不需案場資料的測試。每支須印 noerr。
# 用法：NODE_PATH=$(npm root -g) bash src/tests/ci.sh   （輸出在 ${DIZHU_OUT:-/tmp/dizhu-ci/}）
cd "$(dirname "$0")"
export DIZHU_OUT=${DIZHU_OUT:-/tmp/dizhu-ci/}; export NODE_PATH=${NODE_PATH:-$(npm root -g)}
mkdir -p "$DIZHU_OUT"
T="c01_core.js p13_st3.js p13_tfr.js p17_v87.js p18_v871.js p19_v88.js p20_hl.js p21_slp.js p21_v90a.js p25_v92.js p2_acl4.js p2_bio.js p2_bio3.js p2_bio4.js p2_cat_bio.js p2_cdam4.js p2_dn1.js p2_grd10.js p2_grd7.js p2_nocode2.js p2_rv.js p2_tick.js p2_tick2.js p2_tt.js p2_tt2.js p2_ui2.js p44_v105edge.js p4_k1.js p6_pr.js p6_qsrc.js s57_full62.js p72_v128.js p73_v129.js p74_v130.js p75_v131.js p76_v132.js p77_v133.js p78_v134.js p79_v135.js p80_v136.js p81_v137.js p82_v138.js p83_v139.js p84_v140.js p85_v141.js p86_v142.js p87_v143.js p88_v144.js p89_v145.js p90_v146.js p91_v147.js "
echo $T | tr ' ' '\n' | xargs -P ${P:-3} -I{} sh -c 'timeout 900 node {} > "$DIZHU_OUT/{}.log" 2>&1; echo $? > "$DIZHU_OUT/{}.rc"'
bad=0; for f in $T; do if grep -q noerr "$DIZHU_OUT/$f.log"; then echo "ok   $f"; else echo "FAIL $f (rc=$(cat "$DIZHU_OUT/$f.rc"))"; tail -5 "$DIZHU_OUT/$f.log"; bad=1; fi; done
exit $bad
