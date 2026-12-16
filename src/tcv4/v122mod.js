/* ============ v12.2：回歸比對用開關 ============
   V121.off＝1 時，曲型副壩／原圖壩截斷回到 v12.0 算法（翼牆、設計半寬），供與舊版比對的回歸測試使用；
   預設關閉，使用者畫面與數量不受影響。用 v122Cut62(false) 切換，會清掉護岸截斷快取並重建。 */
V121.off = 0;
{ const _rz = rvZones; rvZones = function () {
    if (!V121.off) return _rz.apply(this, arguments);
    const o = V121.rv; V121.rv = null;
    try { return _rz.apply(this, arguments); } finally { V121.rv = o; }
  }; }
function v122Cut62(on) {
  V121.off = on ? 0 : 1;
  (state.revs || []).forEach(r => { r._pck = null; r._v121 = null; r._v121g = null; });
  RV_SIG = ''; RV_ZDIRTY = true; ST_SIG = '';
  rebuildAlignmentAndSections();
}
