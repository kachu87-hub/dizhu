# ==== v9.0 整合（v90mod.js）：母版字串替換 ====
# 設計寬 0 是有效值（原 `|| 14` 會把 0 當成沒填）
rep("  const hw = (parseFloat(document.getElementById('desWidth').value) || 14) / 2;", "  const hw = v90Num('desWidth', 14) / 2;")
rep("  const roadW = parseFloat(document.getElementById('desWidth').value) || 14.0;", "  const roadW = v90Num('desWidth', 14.0);")
rep("    const halfW = (parseFloat(document.getElementById('desWidth').value) || 14) / 2 + (parseFloat(document.getElementById('secExt').value) || 10);", "    const halfW = v90Num('desWidth', 14) / 2 + v90Num('secExt', 10);")
rep("  const halfRoadW = (parseFloat(document.getElementById('corridorWidth').value) || 14.0) / 2;", "  const halfRoadW = v90Num('corridorWidth', 14.0) / 2;", 2)
rep("  return { W: W > 0 ? W : 14, HL:", "  return { W: W >= 0 ? W : 14, HL:")
rep('id="corridorWidth" value="14.0" min="1"', 'id="corridorWidth" value="14.0" min="0"')
rep('id="desWidth" value="14.0" min="1"', 'id="desWidth" value="14.0" min="0"')
rep("v = f === 'W' ? Math.max(0.5, v) : Math.max(0, v);", "v = Math.max(0, v);")
# 平面樁號剖線抽稀
rep("    const shouldDrawLine = isSel || (!isCurveKey && showCentipede) || (isCurveKey && showCurveCentipede);", "    const shouldDrawLine = (isSel || (!isCurveKey && showCentipede) || (isCurveKey && showCurveCentipede)) && v90KeepLine(sec, isSel);")
