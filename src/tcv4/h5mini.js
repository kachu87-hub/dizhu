/* ============================================================================
   v9.4 h5mini：極簡 HDF5 讀檔器（只讀，給 HEC-RAS 結果檔 *.p##.hdf 用）
   支援：superblock v0～v3、物件標頭 v1／v2（含接續區塊）、舊式群組（符號表＋B-tree v1）與精簡連結、
         資料集 compact／contiguous／chunked（B-tree v1）、deflate 與 shuffle 過濾器、
         資料型別：整數、浮點（4／8 bytes，little endian）、固定長度字串、複合型別（成員為上述型別）
   不支援：dense 連結（fractal heap）、可變長度字串、big endian、其他壓縮法（遇到會丟出錯誤訊息）
   用法：const f = await h5Open(arrayBuffer); const d = await f.get('Results/.../Water Surface'); d.shape, d.data
   ============================================================================ */
async function h5Inflate(u8) {
  if (typeof DecompressionStream === 'undefined') throw new Error('瀏覽器不支援 DecompressionStream（請用新版 Chrome／Edge）');
  const ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(); w.write(u8); w.close();
  const buf = await new Response(ds.readable).arrayBuffer(); return new Uint8Array(buf);
}
function h5Unshuffle(u8, sz) { const n = Math.floor(u8.length / sz), o = new Uint8Array(u8.length); for (let b = 0; b < sz; b++) for (let i = 0; i < n; i++) o[i * sz + b] = u8[b * n + i]; if (u8.length > n * sz) o.set(u8.subarray(n * sz), n * sz); return o; }
async function h5Open(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder('utf-8');
  const U = { 1: o => dv.getUint8(o), 2: o => dv.getUint16(o, true), 4: o => dv.getUint32(o, true), 8: o => { const lo = dv.getUint32(o, true), hi = dv.getUint32(o + 4, true); return hi === 0xffffffff && lo === 0xffffffff ? -1 : hi * 4294967296 + lo; } };
  const sig = [0x89, 0x48, 0x44, 0x46, 0x0d, 0x0a, 0x1a, 0x0a]; let base = -1;
  for (let p = 0; p < u8.length; p = p ? p * 2 : 512) { if (sig.every((c, i) => u8[p + i] === c)) { base = p; break; } if (p > u8.length) break; }
  if (base < 0) throw new Error('不是 HDF5 檔');
  const sbv = u8[base + 8]; let OS = 8, LS = 8, rootOH;
  if (sbv <= 1) { OS = u8[base + 13]; LS = u8[base + 14]; let p = base + 24 + (sbv === 1 ? 4 : 0); p += OS * 4; /* base, freespace, eof, driver */ rootOH = U[OS](p + LS); }
  else { OS = u8[base + 9]; LS = u8[base + 10]; const p = base + 12; rootOH = U[OS](p + OS * 3); }
  const A = a => (a < 0 ? -1 : a + base), rdO = o => U[OS](o), rdL = o => U[LS](o);
  const str0 = (o, max) => { let e = o; const lim = max ? o + max : u8.length; while (e < lim && u8[e] !== 0) e++; return td.decode(u8.subarray(o, e)); };
  // ---- 物件標頭 ----
  function msgs(addr) {
    addr = A(addr); const out = [];
    if (u8[addr] === 0x4f && u8[addr + 1] === 0x48 && u8[addr + 2] === 0x44 && u8[addr + 3] === 0x52) {   // v2 'OHDR'
      const fl = u8[addr + 5]; let p = addr + 6; if (fl & 0x20) p += 16; if (fl & 0x10) p += 4; const csz = 1 << (fl & 3), sz0 = U[csz](p); p += csz;
      const blocks = [[p, p + sz0]], track = !!(fl & 0x04);
      for (let bi = 0; bi < blocks.length; bi++) { let [q, end] = blocks[bi]; while (q + 4 <= end) { const t = u8[q], s = U[2](q + 1); q += 4; if (track) q += 2; if (q + s > end) break; if (t === 0x10) blocks.push([A(rdO(q)) + 4, A(rdO(q)) + rdL(q + OS) - 4]); else if (t) out.push({ t, o: q, s }); q += s; } }
      return out;
    }
    const nm = U[2](addr + 2), sz0 = U[4](addr + 8), blocks = [[addr + 16, addr + 16 + sz0]]; let cnt = 0;
    for (let bi = 0; bi < blocks.length && cnt < nm; bi++) { let [q, end] = blocks[bi]; while (q + 8 <= end && cnt < nm) { const t = U[2](q), s = U[2](q + 2); q += 8; cnt++; if (t === 0x10) blocks.push([A(rdO(q)), A(rdO(q)) + rdL(q + OS)]); else if (t) out.push({ t, o: q, s }); q += s; } }
    return out;
  }
  // ---- 群組 ----
  function lheap(a) { a = A(a); /* 'HEAP' */ return A(rdO(a + 8 + LS * 2)); }
  function symGroup(bt, hp) {
    const data = lheap(hp), res = {};
    const walk = a => { a = A(a); if (td.decode(u8.subarray(a, a + 4)) === 'SNOD') { const n = U[2](a + 6); let q = a + 8; for (let i = 0; i < n; i++) { const nmOff = rdL(q), oh = rdO(q + LS); res[str0(data + nmOff)] = oh; q += LS + OS + 4 + 4 + 16; } return; }
      const lvl = u8[a + 5], n = U[2](a + 6); let q = a + 8 + OS * 2; q += LS; /* key0 */ for (let i = 0; i < n; i++) { const c = rdO(q); walk(c); q += OS + LS; } void lvl; };
    walk(bt); return res;
  }
  function children(oh) {
    const M = msgs(oh), st = M.find(m => m.t === 0x11);
    if (st) return symGroup(rdO(st.o), rdO(st.o + OS));
    const res = {}; M.filter(m => m.t === 0x06).forEach(m => { let q = m.o; const fl = u8[q + 1]; q += 2; let lt = 0; if (fl & 0x08) { lt = u8[q]; q++; } if (fl & 0x04) q += 8; if (fl & 0x10) q++;
      const ls = 1 << (fl & 3), L = U[ls](q); q += ls; const nm = td.decode(u8.subarray(q, q + L)); q += L; if (lt === 0) res[nm] = rdO(q); });
    if (M.some(m => m.t === 0x02) && !Object.keys(res).length) { const li = M.find(m => m.t === 0x02), fl = u8[li.o + 1], fh = rdO(li.o + 2 + (fl & 1 ? 8 : 0)); if (fh >= 0) throw new Error('HDF5 群組使用 dense 連結儲存，DiZhu 讀檔器不支援'); }
    return res;
  }
  // ---- 資料型別 ----
  function dtype(o) {   // 回傳型別，並在 t.len 記錄本型別訊息長度（含 8 bytes 標頭）
    const cv = u8[o], cls = cv & 15, ver = cv >> 4, b0 = u8[o + 1], b1 = u8[o + 2], size = U[4](o + 4), P = o + 8;
    if (cls === 0) { if (b0 & 1) throw new Error('不支援 big endian'); return { k: 'i', size, signed: !!(b0 & 8), len: 12 }; }
    if (cls === 1) { if (b0 & 1) throw new Error('不支援 big endian'); return { k: 'f', size, len: 20 }; }
    if (cls === 3) return { k: 's', size, len: 8 };
    if (cls === 6) {
      const n = b0 | (b1 << 8), mem = []; let q = P;
      for (let i = 0; i < n; i++) {
        const nm = str0(q), L = new TextEncoder().encode(nm).length + 1; let off = 0;
        if (ver < 3) { q += Math.ceil(L / 8) * 8; off = U[4](q); q += 4; if (ver === 1) q += 28; }
        else { q += L; const bs = size < 256 ? 1 : size < 65536 ? 2 : size < 16777216 ? 3 : 4; for (let j = 0; j < bs; j++) off += u8[q + j] * Math.pow(256, j); q += bs; }
        const t = dtype(q); mem.push({ nm, off, t }); q += t.len;
      }
      return { k: 'c', size, mem, len: q - o };
    }
    throw new Error('不支援的 HDF5 資料型別 class ' + cls);
  }
  function val(t, d, o) {
    if (t.k === 'f') return t.size === 8 ? d.getFloat64(o, true) : d.getFloat32(o, true);
    if (t.k === 'i') { if (t.size === 1) return t.signed ? d.getInt8(o) : d.getUint8(o); if (t.size === 2) return t.signed ? d.getInt16(o, true) : d.getUint16(o, true); if (t.size === 4) return t.signed ? d.getInt32(o, true) : d.getUint32(o, true); const lo = d.getUint32(o, true), hi = t.signed ? d.getInt32(o + 4, true) : d.getUint32(o + 4, true); return hi * 4294967296 + lo; }
    if (t.k === 's') { const b = new Uint8Array(d.buffer, d.byteOffset + o, t.size); let e = b.indexOf(0); if (e < 0) e = t.size; return td.decode(b.subarray(0, e)).replace(/\s+$/, ''); }
    if (t.k === 'c') { const r = {}; t.mem.forEach(m => { r[m.nm] = val(m.t, d, o + m.off); }); return r; }
  }
  // ---- 資料集 ----
  async function dataset(oh) {
    const M = msgs(oh), ms = M.find(m => m.t === 1), mt = M.find(m => m.t === 3), ml = M.find(m => m.t === 8), mf = M.find(m => m.t === 11);
    if (!ms || !mt || !ml) throw new Error('不是資料集');
    const sv = u8[ms.o], rank = u8[ms.o + 1], shape = []; let q = ms.o + (sv === 1 ? 8 : 4); for (let i = 0; i < rank; i++) { shape.push(rdL(q)); q += LS; }
    const t = dtype(mt.o), n = shape.reduce((a, b) => a * b, 1), raw = new Uint8Array(n * t.size);
    const filt = []; if (mf) { const fv = u8[mf.o], nf = u8[mf.o + 1]; let p = mf.o + (fv === 1 ? 8 : 2); for (let i = 0; i < nf; i++) { const id = U[2](p); let nl = 0; if (fv === 1 || id >= 256) { nl = U[2](p + 2); } const nv = U[2](p + (fv === 1 || id >= 256 ? 6 : 4)); p += fv === 1 || id >= 256 ? 8 : 6; if (nl) p += fv === 1 ? Math.ceil(nl / 8) * 8 : nl; filt.push(id); p += nv * 4; if (fv === 1 && nv % 2) p += 4; } }
    const lv = u8[ml.o], lc = u8[ml.o + 1];
    if (lv !== 3) throw new Error('不支援的資料配置版本 ' + lv);
    if (lc === 0) { const s = U[2](ml.o + 2); raw.set(u8.subarray(ml.o + 4, ml.o + 4 + s)); }
    else if (lc === 1) { const a = rdO(ml.o + 2); if (a >= 0) raw.set(u8.subarray(A(a), A(a) + n * t.size)); }
    else if (lc === 2) {
      const dims = u8[ml.o + 2], bt = rdO(ml.o + 3), cd = []; let p = ml.o + 3 + OS; for (let i = 0; i < dims; i++) { cd.push(U[4](p)); p += 4; }
      const ch = cd.slice(0, rank), es = t.size, cN = ch.reduce((a, b) => a * b, 1), stride = shape.map((_, i) => shape.slice(i + 1).reduce((a, b) => a * b, 1)), cstr = ch.map((_, i) => ch.slice(i + 1).reduce((a, b) => a * b, 1));
      const leaves = []; const walk = a => { a = A(a); if (a < 0) return; const lvl = u8[a + 5], ne = U[2](a + 6); let q = a + 8 + OS * 2; const ks = 4 + 4 + 8 * dims;
        for (let i = 0; i < ne; i++) { const sz = U[4](q), fm = U[4](q + 4), off = []; for (let j = 0; j < dims; j++) off.push(U[8](q + 8 + 8 * j)); const c = rdO(q + ks); if (lvl === 0) leaves.push({ sz, fm, off, a: c }); else walk(c); q += ks + OS; } };
      if (bt >= 0) walk(bt);
      for (const L of leaves) {
        let b = u8.subarray(A(L.a), A(L.a) + L.sz);
        for (let i = filt.length - 1; i >= 0; i--) { if (L.fm & (1 << i)) continue; const id = filt[i]; if (id === 1) b = await h5Inflate(b); else if (id === 2) b = h5Unshuffle(b, es); else if (id === 3) { /* fletcher32：去掉尾端 4 bytes */ b = b.subarray(0, b.length - 4); } else throw new Error('不支援的 HDF5 壓縮法 #' + id); }
        for (let k = 0; k < cN; k++) { let r = k, gi = 0, ok = true; for (let d = 0; d < rank; d++) { const c = Math.floor(r / cstr[d]); r -= c * cstr[d]; const g = L.off[d] + c; if (g >= shape[d]) { ok = false; break; } gi += g * stride[d]; } if (ok) raw.set(b.subarray(k * es, k * es + es), gi * es); }
      }
    } else throw new Error('不支援的資料配置 ' + lc);
    const d = new DataView(raw.buffer), data = new Array(n); for (let i = 0; i < n; i++) data[i] = val(t, d, i * t.size);
    return { shape, data, type: t, row: (i) => data.slice(i * (stride0(shape)), (i + 1) * stride0(shape)) };
  }
  const stride0 = s => s.slice(1).reduce((a, b) => a * b, 1);
  function resolve(path) { let oh = rootOH; const parts = String(path).split('/').filter(Boolean); for (const p of parts) { const c = children(oh); if (!(p in c)) return null; oh = c[p]; } return oh; }
  return {
    list: path => { const oh = resolve(path || ''); return oh === null ? null : Object.keys(children(oh)); },
    has: path => resolve(path) !== null,
    get: async path => { const oh = resolve(path); if (oh === null) throw new Error('HDF5 找不到 ' + path); return dataset(oh); },
  };
}
