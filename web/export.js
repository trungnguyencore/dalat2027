// Xuất bảng chi phí đa định dạng: Excel (.xlsx có công thức sống =SUM, =IF), HTML tương tác/in PDF, JSON.
(function () {
  const escXml = s => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const escHtml = s => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  // Chuyển chỉ số cột (0-based) sang chữ cột Excel: 0->A, 25->Z, 26->AA
  function colLetter(idx) {
    let n = idx + 1, out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  // CRC-32 cho định dạng ZIP STORE chuẩn (tạo .xlsx thuần JS, không cần thư viện ngoài)
  const CRC_TBL = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TBL[i] = c >>> 0;
  }
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TBL[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    return Uint8Array.from(Buffer.from(str, 'utf8'));
  }

  function makeZip(entries) {
    const locals = [];
    const centrals = [];
    let offset = 0;

    for (const ent of entries) {
      const nameB = encodeUtf8(ent.name);
      const dataB = typeof ent.content === 'string' ? encodeUtf8(ent.content) : ent.content;
      const crc = crc32(dataB);
      const size = dataB.length;

      const lh = new Uint8Array(30 + nameB.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 flag
      lv.setUint16(8, 0, true);      // STORE (method 0)
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5821, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameB.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameB, 30);
      locals.push(lh, dataB);

      const ch = new Uint8Array(46 + nameB.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5821, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameB.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameB, 46);
      centrals.push(ch);

      offset += lh.length + dataB.length;
    }

    const cdSize = centrals.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const out = new Uint8Array(offset + cdSize + eocd.length);
    let pos = 0;
    for (const part of locals) { out.set(part, pos); pos += part.length; }
    for (const part of centrals) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  function cellStr(ref, text, styleIdx) {
    return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t>${escXml(text)}</t></is></c>`;
  }
  function cellNum(ref, num, styleIdx) {
    const v = Math.round(Number(num) * 10) / 10;
    return `<c r="${ref}" s="${styleIdx}"><v>${v}</v></c>`;
  }
  const escFormula = s => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function cellFormula(ref, formula, cachedVal, styleIdx) {
    const vTag = (cachedVal !== null && cachedVal !== undefined && Number.isFinite(Number(cachedVal)))
      ? `<v>${Math.round(Number(cachedVal) * 10) / 10}</v>`
      : '';
    return `<c r="${ref}" s="${styleIdx}"><f>${escFormula(formula)}</f>${vTag}</c>`;
  }
  function cellEmpty(ref, styleIdx) {
    return `<c r="${ref}" s="${styleIdx}"/>`;
  }

  function statusLabel(st) {
    if (st === 'paid') return 'Đủ';
    if (st === 'short') return 'Thiếu';
    if (st === 'skip') return 'Không cần';
    return 'Chưa';
  }

  // Tạo file Excel .xlsx hoàn chỉnh với 2 sheet & công thức sống (=SUM, =IF(K4="","",J4-K4), cross-sheet)
  function buildXlsxBytes(payload) {
    const { members, rows, totals, getStatus } = payload;
    const nMem = members.length;
    const firstMemCol = 3; // D (0=A STT, 1=B Mục chi, 2=C Ngày)
    const lastMemCol = firstMemCol + nMem - 1;
    const sumCol = lastMemCol + 1;
    const actCol = sumCol + 1;
    const surCol = actCol + 1;
    const stCol = surCol + 1;
    const noteCol = stCol + 1;

    const firstMemL = colLetter(firstMemCol);
    const lastMemL = colLetter(lastMemCol);
    const sumL = colLetter(sumCol);
    const actL = colLetter(actCol);
    const surL = colLetter(surCol);
    const stL = colLetter(stCol);
    const noteL = colLetter(noteCol);

    const s1Rows = [];
    s1Rows.push(`<row r="1" ht="28" customHeight="1">${cellStr('A1', 'BẢNG CHI PHÍ ĐÀ LẠT 2027 (Đơn vị: nghìn đồng - k)', 1)}</row>`);
    s1Rows.push(`<row r="2" ht="20" customHeight="1">${cellStr('A2', 'Mọi ô Tổng đóng (=SUM), Phần dư (=Tổng đóng − Thực chi) và hàng TỔNG đều là công thức Excel sống — sửa số tự tính lại.', 2)}</row>`);

    const hCells = [
      cellStr('A3', 'STT', 3),
      cellStr('B3', 'Mục chi', 3),
      cellStr('C3', 'Ngày', 3),
      ...members.map((m, i) => cellStr(colLetter(firstMemCol + i) + '3', m.name, 3)),
      cellStr(sumL + '3', 'Tổng đóng', 3),
      cellStr(actL + '3', 'Thực chi', 3),
      cellStr(surL + '3', 'Phần dư', 3),
      cellStr(stL + '3', 'Tiến độ', 3),
      cellStr(noteL + '3', 'Ghi chú', 3)
    ];
    s1Rows.push(`<row r="3" ht="26" customHeight="1">${hCells.join('')}</row>`);

    const startR = 4;
    const dataRows = rows.length ? rows : [['empty', { item: '(Chưa có mục chi)', date: '', vals: {}, actual: 0, note: '' }]];
    dataRows.forEach(([id, r], idx) => {
      const rn = startR + idx;
      const cs = totals.colSums[id] || 0;
      const act = totals.colActuals[id] || 0;
      const sur = totals.colSurplus[id];
      const cells = [
        cellNum('A' + rn, idx + 1, 16),
        cellStr('B' + rn, r.item || 'Chưa đặt tên', 6),
        cellStr('C' + rn, r.date || '', 5)
      ];
      let paidCnt = 0, reqCnt = 0, skipCnt = 0, shortCnt = 0;
      members.forEach((m, mi) => {
        const ref = colLetter(firstMemCol + mi) + rn;
        const val = Math.max(0, Number(r.vals?.[m.id]) || 0);
        const st = getStatus ? getStatus(r, m.id) : (r.paid?.[m.id] ? 'paid' : '');
        if (st === 'skip') skipCnt++;
        else {
          reqCnt++;
          if (st === 'paid') paidCnt++;
          else if (st === 'short') shortCnt++;
        }
        const sIdx = st === 'paid' ? 8 : st === 'short' ? 9 : st === 'skip' ? 10 : 7;
        if (val > 0) cells.push(cellNum(ref, val, sIdx));
        else if (st === 'skip') cells.push(cellStr(ref, 'Không cần', 10));
        else cells.push(cellEmpty(ref, sIdx));
      });

      // Công thức Tổng đóng = SUM(D4:I4)
      cells.push(cellFormula(sumL + rn, `SUM(${firstMemL}${rn}:${lastMemL}${rn})`, cs, 11));
      // Thực chi
      if (act > 0) cells.push(cellNum(actL + rn, act, 7));
      else cells.push(cellEmpty(actL + rn, 7));
      // Công thức Phần dư = IF(K4="","",J4-K4)
      const surStyle = sur == null ? 7 : sur < -0.4 ? 13 : 12;
      cells.push(cellFormula(surL + rn, `IF(${actL}${rn}="","",${sumL}${rn}-${actL}${rn})`, sur, surStyle));

      const progParts = [`${paidCnt}/${reqCnt} Đủ`];
      if (shortCnt) progParts.push(`${shortCnt} Thiếu`);
      if (skipCnt) progParts.push(`${skipCnt} Không cần`);
      cells.push(cellStr(stL + rn, progParts.join(' · '), 5));
      cells.push(cellStr(noteL + rn, r.note || '', 4));

      s1Rows.push(`<row r="${rn}" ht="22" customHeight="1">${cells.join('')}</row>`);
    });

    const lastR = startR + dataRows.length - 1;
    const totR = lastR + 1;
    const totCells = [
      cellEmpty('A' + totR, 14),
      cellStr('B' + totR, 'TỔNG CỘNG', 14),
      cellEmpty('C' + totR, 14),
      ...members.map((m, i) => {
        const cl = colLetter(firstMemCol + i);
        return cellFormula(cl + totR, `SUM(${cl}${startR}:${cl}${lastR})`, totals.bal[m.id] || 0, 15);
      }),
      cellFormula(sumL + totR, `SUM(${sumL}${startR}:${sumL}${lastR})`, totals.grand || 0, 15),
      cellFormula(actL + totR, `SUM(${actL}${startR}:${actL}${lastR})`, totals.grandActual || 0, 15),
      cellFormula(surL + totR, `SUM(${surL}${startR}:${surL}${lastR})`, totals.hasAnyActual ? (totals.grandSurplus || 0) : 0, (totals.grandSurplus || 0) < -0.4 ? 13 : 15),
      cellStr(stL + totR, `${rows.length} mục`, 14),
      cellStr(noteL + totR, 'Công thức tự cập nhật khi sửa số', 14)
    ];
    s1Rows.push(`<row r="${totR}" ht="25" customHeight="1">${totCells.join('')}</row>`);

    const colsXml = [
      `<col min="1" max="1" width="6" customWidth="1"/>`,
      `<col min="2" max="2" width="30" customWidth="1"/>`,
      `<col min="3" max="3" width="11" customWidth="1"/>`,
      `<col min="${firstMemCol + 1}" max="${lastMemCol + 1}" width="13" customWidth="1"/>`,
      `<col min="${sumCol + 1}" max="${surCol + 1}" width="14" customWidth="1"/>`,
      `<col min="${stCol + 1}" max="${stCol + 1}" width="24" customWidth="1"/>`,
      `<col min="${noteCol + 1}" max="${noteCol + 1}" width="32" customWidth="1"/>`
    ].join('');

    const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="21"/>
  <cols>${colsXml}</cols>
  <sheetData>${s1Rows.join('')}</sheetData>
  <mergeCells count="2"><mergeCell ref="A1:${noteL}1"/><mergeCell ref="A2:${noteL}2"/></mergeCells>
</worksheet>`;

    // Sheet 2: Tổng hợp theo thành viên (dùng công thức tham chiếu chéo sang 'Chi phi')
    const s2Rows = [];
    s2Rows.push(`<row r="1" ht="26" customHeight="1">${cellStr('A1', 'TỔNG HỢP CHI PHÍ THEO THÀNH VIÊN', 1)}</row>`);
    s2Rows.push(`<row r="2" ht="24" customHeight="1">${[
      cellStr('A2', 'STT', 3),
      cellStr('B2', 'Thành viên', 3),
      cellStr('C2', 'Tổng đã đóng', 3),
      cellStr('D2', 'Mục Đủ', 3),
      cellStr('E2', 'Mục Thiếu', 3),
      cellStr('F2', 'Không cần', 3),
      cellStr('G2', 'Chưa đóng', 3)
    ].join('')}</row>`);

    members.forEach((m, i) => {
      const rn = 3 + i;
      const cl = colLetter(firstMemCol + i);
      let cPaid = 0, cShort = 0, cSkip = 0, cPend = 0;
      for (const [, r] of rows) {
        const st = getStatus ? getStatus(r, m.id) : (r.paid?.[m.id] ? 'paid' : '');
        if (st === 'paid') cPaid++;
        else if (st === 'short') cShort++;
        else if (st === 'skip') cSkip++;
        else cPend++;
      }
      s2Rows.push(`<row r="${rn}" ht="22" customHeight="1">${[
        cellNum('A' + rn, i + 1, 16),
        cellStr('B' + rn, m.name, 6),
        cellFormula('C' + rn, `'Chi phi'!${cl}${totR}`, totals.bal[m.id] || 0, 11),
        cellNum('D' + rn, cPaid, 16),
        cellNum('E' + rn, cShort, 16),
        cellNum('F' + rn, cSkip, 16),
        cellNum('G' + rn, cPend, 16)
      ].join('')}</row>`);
    });
    const s2Tot = 3 + members.length;
    s2Rows.push(`<row r="${s2Tot}" ht="24" customHeight="1">${[
      cellEmpty('A' + s2Tot, 14),
      cellStr('B' + s2Tot, 'TỔNG NHÓM', 14),
      cellFormula('C' + s2Tot, `SUM(C3:C${s2Tot - 1})`, totals.grand || 0, 15),
      cellFormula('D' + s2Tot, `SUM(D3:D${s2Tot - 1})`, null, 14),
      cellFormula('E' + s2Tot, `SUM(E3:E${s2Tot - 1})`, null, 14),
      cellFormula('F' + s2Tot, `SUM(F3:F${s2Tot - 1})`, null, 14),
      cellFormula('G' + s2Tot, `SUM(G3:G${s2Tot - 1})`, null, 14)
    ].join('')}</row>`);

    const sheet2Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="21"/>
  <cols>
    <col min="1" max="1" width="6" customWidth="1"/>
    <col min="2" max="2" width="18" customWidth="1"/>
    <col min="3" max="3" width="16" customWidth="1"/>
    <col min="4" max="7" width="13" customWidth="1"/>
  </cols>
  <sheetData>${s2Rows.join('')}</sheetData>
  <mergeCells count="1"><mergeCell ref="A1:G1"/></mergeCells>
</worksheet>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="#,##0&quot;k&quot;"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="11"/><color rgb="FF141A17"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF525F58"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF141A17"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF1E4D3B"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF8A5A12"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E4D3B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE7F1EC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6F4EC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDF3DF"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF0F2F1"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0DBD5"/></left>
      <right style="thin"><color rgb="FFD0DBD5"/></right>
      <top style="thin"><color rgb="FFD0DBD5"/></top>
      <bottom style="thin"><color rgb="FFD0DBD5"/></bottom>
    </border>
    <border>
      <left style="thin"><color rgb="FFB7C9C0"/></left>
      <right style="thin"><color rgb="FFB7C9C0"/></right>
      <top style="medium"><color rgb="FF1E4D3B"/></top>
      <bottom style="medium"><color rgb="FF1E4D3B"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="17">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="6" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="2" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="6" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Chi phi" sheetId="1" r:id="rId1"/>
    <sheet name="Thanh vien" sheetId="2" r:id="rId2"/>
  </sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;

    const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    return makeZip([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: rootRelsXml },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', content: wbRelsXml },
      { name: 'xl/styles.xml', content: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
      { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml }
    ]);
  }

  // Xuất file HTML độc lập đẹp, có thể sửa số & tự tính lại công thức trực tiếp + nút In / PDF
  function buildHtmlReport(payload) {
    const { members, rows, totals, getStatus } = payload;
    const fmtK = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + 'k';
    const nowStr = new Date().toLocaleString('vi-VN', { hour12: false });

    const bodyRows = rows.map(([id, r], idx) => {
      const cs = totals.colSums[id] || 0;
      const act = totals.colActuals[id] || 0;
      const sur = totals.colSurplus[id];
      const surTxt = sur == null ? '—' : sur > 0.4 ? `Dư ${fmtK(sur)}` : sur < -0.4 ? `Thiếu ${fmtK(Math.abs(sur))}` : 'Đủ';
      const surCls = sur == null ? 'mute' : sur < -0.4 ? 'warn' : 'ok';
      return `<tr>
        <td class="c">${idx + 1}</td>
        <td><strong>${escHtml(r.item || 'Chưa đặt tên')}</strong>${r.note ? `<div class="sub">${escHtml(r.note)}</div>` : ''}</td>
        <td class="c">${escHtml(r.date || '')}</td>
        ${members.map(m => {
          const v = Math.max(0, Number(r.vals?.[m.id]) || 0);
          const st = getStatus ? getStatus(r, m.id) : (r.paid?.[m.id] ? 'paid' : '');
          return `<td class="num st-${st || 'pend'}"><span class="ed" contenteditable="true" data-col="${escHtml(m.id)}">${v > 0 ? v : ''}</span><span class="pill p-${st || 'pend'}">${escHtml(statusLabel(st))}</span></td>`;
        }).join('')}
        <td class="num sum" data-rsum="1">${fmtK(cs)}</td>
        <td class="num"><span class="ed" contenteditable="true" data-act="1">${act > 0 ? act : ''}</span></td>
        <td class="c sur ${surCls}" data-rsur="1">${escHtml(surTxt)}</td>
      </tr>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bảng chi phí Đà Lạt 2027</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#eef3f0;color:#141a17;margin:0;padding:24px}
  .sheet{max-width:1180px;margin:0 auto;background:#fff;border:1px solid #cdd9d2;border-radius:16px;padding:20px;box-shadow:0 8px 28px rgba(18,34,26,.08)}
  .top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
  h1{margin:0;font-size:20px;color:#1e4d3b}
  .meta{font-size:12.5px;color:#525f58}
  .btn{background:#1e4d3b;color:#fff;border:none;border-radius:9px;padding:8px 14px;font-weight:700;cursor:pointer}
  .kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px}
  .kpi{background:#f3f7f5;border:1px solid #d5e2db;border-radius:12px;padding:10px 14px;text-align:center}
  .kpi small{display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:#525f58}
  .kpi b{font-size:19px;color:#1e4d3b}
  .wrap{overflow-x:auto}
  table{width:100%;border-collapse:collapse;font-size:13.5px}
  th,td{border:1px solid #cfdcd5;padding:8px 9px}
  thead th{background:#1e4d3b;color:#fff;font-weight:700;white-space:nowrap}
  tbody tr:nth-child(even){background:#f7faf8}
  tfoot td{background:#e5f0eb;font-weight:800;border-top:2px solid #1e4d3b;color:#141a17}
  .c{text-align:center}.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .sum{font-weight:800;color:#1e4d3b;background:#edf5f1}
  .sub{font-size:11.5px;color:#525f58;font-style:italic;margin-top:2px}
  .ed{display:inline-block;min-width:34px;padding:2px 5px;border-radius:5px;border:1px dashed transparent}
  .ed:focus{outline:none;border-color:#1e4d3b;background:#fff}
  .pill{display:inline-block;margin-left:5px;font-size:10.5px;font-weight:700;padding:1.5px 6px;border-radius:99px}
  .p-paid{background:#e3f3ea;color:#1d6643}.p-short{background:#fdf0d5;color:#8a5a12}.p-skip{background:#ecefed;color:#6b7670}.p-pend{background:#f2f4f3;color:#64706a}
  .sur.ok{color:#1d6643;font-weight:800}.sur.warn{color:#9a5b10;font-weight:800}.sur.mute{color:#7c8882}
  @media print{body{background:#fff;padding:0}.sheet{border:none;box-shadow:none}.btn{display:none}}
</style>
</head>
<body>
<div class="sheet">
  <div class="top">
    <div>
      <h1>BẢNG CHI PHÍ ĐÀ LẠT 2027 (Đơn vị: k)</h1>
      <div class="meta">Xuất lúc ${escHtml(nowStr)} · Nhấp trực tiếp vào số để sửa, tổng &amp; phần dư tự tính lại</div>
    </div>
    <button class="btn" onclick="window.print()">In / Lưu PDF</button>
  </div>
  <div class="kpis">
    <div class="kpi"><small>Tổng đóng</small><b id="k-grand">${fmtK(totals.grand)}</b></div>
    <div class="kpi"><small>Thực chi</small><b id="k-act">${totals.hasAnyActual ? fmtK(totals.grandActual) : '—'}</b></div>
    <div class="kpi"><small>Quỹ dư</small><b id="k-sur">${totals.hasAnyActual ? (totals.grandSurplus > 0.4 ? 'Dư ' + fmtK(totals.grandSurplus) : totals.grandSurplus < -0.4 ? 'Thiếu ' + fmtK(Math.abs(totals.grandSurplus)) : 'Đủ') : '—'}</b></div>
  </div>
  <div class="wrap">
    <table id="t">
      <thead><tr><th>STT</th><th>Mục chi</th><th>Ngày</th>${members.map(m => `<th>${escHtml(m.name)}</th>`).join('')}<th>Tổng đóng</th><th>Thực chi</th><th>Phần dư</th></tr></thead>
      <tbody>${bodyRows || `<tr><td colspan="${members.length + 6}" class="c">Chưa có dữ liệu</td></tr>`}</tbody>
      <tfoot><tr><td></td><td class="c">TỔNG</td><td></td>${members.map(m => `<td class="num" data-msum="${escHtml(m.id)}">${fmtK(totals.bal[m.id] || 0)}</td>`).join('')}<td class="num sum" id="f-grand">${fmtK(totals.grand)}</td><td class="num" id="f-act">${totals.hasAnyActual ? fmtK(totals.grandActual) : '—'}</td><td class="c" id="f-sur">${totals.hasAnyActual ? (totals.grandSurplus > 0.4 ? 'Dư ' + fmtK(totals.grandSurplus) : totals.grandSurplus < -0.4 ? 'Thiếu ' + fmtK(Math.abs(totals.grandSurplus)) : 'Đủ') : '—'}</td></tr></tfoot>
    </table>
  </div>
</div>
<script>
(function(){
  const fmt=n=>Math.round(n).toLocaleString('vi-VN')+'k';
  const num=s=>{const v=Number(String(s||'').replace(/[^0-9.,]/g,'').replace(',','.'));return Number.isFinite(v)&&v>0?v:0;};
  function recalc(){
    const mSum={};let grand=0,actSum=0,surSum=0,hasAct=false;
    document.querySelectorAll('#t tbody tr').forEach(tr=>{
      let rs=0;
      tr.querySelectorAll('[data-col]').forEach(el=>{const id=el.dataset.col,v=num(el.textContent);rs+=v;mSum[id]=(mSum[id]||0)+v;});
      const rEl=tr.querySelector('[data-rsum]');if(rEl)rEl.textContent=fmt(rs);
      grand+=rs;
      const aEl=tr.querySelector('[data-act]'),a=aEl?num(aEl.textContent):0;
      const sEl=tr.querySelector('[data-rsur]');
      if(a>0){hasAct=true;actSum+=a;const d=rs-a;surSum+=d;if(sEl){sEl.textContent=d>0.4?'Dư '+fmt(d):d<-0.4?'Thiếu '+fmt(Math.abs(d)):'Đủ';sEl.className='c sur '+(d<-0.4?'warn':'ok');}}
      else if(sEl){sEl.textContent='—';sEl.className='c sur mute';}
    });
    document.querySelectorAll('[data-msum]').forEach(el=>el.textContent=fmt(mSum[el.dataset.msum]||0));
    document.getElementById('f-grand').textContent=document.getElementById('k-grand').textContent=fmt(grand);
    document.getElementById('f-act').textContent=document.getElementById('k-act').textContent=hasAct?fmt(actSum):'—';
    const st=hasAct?(surSum>0.4?'Dư '+fmt(surSum):surSum<-0.4?'Thiếu '+fmt(Math.abs(surSum)):'Đủ'):'—';
    document.getElementById('f-sur').textContent=document.getElementById('k-sur').textContent=st;
  }
  document.getElementById('t').addEventListener('input',recalc);
})();
</script>
</body>
</html>`;
  }

  function buildJsonReport(payload) {
    const { members, rows, totals, getStatus } = payload;
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      unit: 'nghìn đồng (k)',
      members,
      summary: {
        grandTotal: totals.grand,
        grandActual: totals.hasAnyActual ? totals.grandActual : null,
        grandSurplus: totals.hasAnyActual ? totals.grandSurplus : null,
        byMember: totals.bal
      },
      items: rows.map(([id, r], idx) => ({
        stt: idx + 1,
        id,
        item: r.item || '',
        date: r.date || '',
        note: r.note || '',
        values: r.vals || {},
        status: Object.fromEntries(members.map(m => [m.id, getStatus ? getStatus(r, m.id) : (r.paid?.[m.id] ? 'paid' : '')])),
        total: totals.colSums[id] || 0,
        actual: totals.colActuals[id] || 0,
        surplus: totals.colSurplus[id]
      }))
    }, null, 2);
  }

  function downloadBlob(data, filename, mime) {
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.SheetExport = {
    colLetter,
    buildXlsxBytes,
    buildHtmlReport,
    buildJsonReport,
    downloadXlsx: (payload, filename = 'dalat2027-chiphi.xlsx') =>
      downloadBlob(buildXlsxBytes(payload), filename, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
    downloadHtml: (payload, filename = 'dalat2027-chiphi.html') =>
      downloadBlob(buildHtmlReport(payload), filename, 'text/html;charset=utf-8'),
    downloadJson: (payload, filename = 'dalat2027-chiphi.json') =>
      downloadBlob(buildJsonReport(payload), filename, 'application/json;charset=utf-8')
  };

  // ========== XUẤT TOÀN BỘ LỊCH TRÌNH (XLSX, HTML/PDF, ICS, JSON, CSV) ==========
  const fmtHHMM = min => {
    const m = Math.max(0, Math.min(1439, Math.round(Number(min) || 0)));
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };
  const fmtDurShort = min => {
    const m = Math.max(0, Math.round(Number(min) || 0));
    if (m < 60) return `${m}p`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h}g${r}p` : `${h}g`;
  };
  const icsEsc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const icsStamp = (dateStr, min) => {
    const d = String(dateStr || '').replace(/-/g, '');
    const m = Math.max(0, Math.min(1439, Math.round(Number(min) || 0)));
    return `${d}T${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00`;
  };

  function flattenTripRows(payload) {
    const rows = [];
    for (const day of (payload.days || [])) {
      (day.stops || []).forEach((s, idx) => {
        rows.push({
          dayKey: day.key,
          dayNum: day.num,
          dayTitle: `Ngày ${day.num}${day.dateLabel ? ' (' + day.dateLabel + ')' : ''}`,
          date: day.date,
          session: s.session || '',
          idx: idx + 1,
          arrMin: typeof s.arrMin === 'number' ? s.arrMin : null,
          arr: typeof s.arrMin === 'number' ? fmtHHMM(s.arrMin) : '—',
          stay: Number(s.stay) || 60,
          name: s.name || '',
          cat: s.cat || '',
          zone: s.zone || '',
          avgCost: Math.round(Number(s.avgCost) || 0),
          legKm: typeof s.legKm === 'number' ? Math.round(s.legKm * 10) / 10 : 0,
          legMin: Math.round(Number(s.legMin) || 0),
          altName: s.altName || '',
          open: s.open || '',
          addr: s.addr || '',
          note: s.note || '',
          mapsUrl: s.mapsUrl || ''
        });
      });
    }
    return rows;
  }

  function buildTripStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.##"/></numFmts>
  <fonts count="6">
    <font><sz val="11"/><color rgb="FF141A17"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF354A40"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF141A17"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF1E4D3B"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E4D3B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE7F1EC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4F8F6"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0DBD5"/></left>
      <right style="thin"><color rgb="FFD0DBD5"/></right>
      <top style="thin"><color rgb="FFD0DBD5"/></top>
      <bottom style="thin"><color rgb="FFD0DBD5"/></bottom>
    </border>
    <border>
      <left style="thin"><color rgb="FFB7C9C0"/></left>
      <right style="thin"><color rgb="FFB7C9C0"/></right>
      <top style="medium"><color rgb="FF1E4D3B"/></top>
      <bottom style="medium"><color rgb="FF1E4D3B"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="14">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;
  }

  function buildTripXlsxBytes(payload) {
    const flat = flattenTripRows(payload);
    const days = payload.days || [];
    const nMem = Math.max(1, Number(payload.memberCount) || 6);
    const lg = payload.logistics || {};

    const s1 = [];
    s1.push(`<row r="1" ht="28" customHeight="1">${cellStr('A1', 'LỊCH TRÌNH ĐÀ LẠT 2027 — TOÀN BỘ 3N2Đ (12–14/01/2027)', 1)}</row>`);
    const g2Txt = lg.group2 ? `${lg.group2.title}: ${lg.group2.members} — ${lg.group2.note}` : '11/1: Nhóm 2 lên trước nhận Home phụ & thuê xe';
    const g1Txt = lg.group1 ? `${lg.group1.title}: ${lg.group1.members} — ${lg.group1.note}` : '11/1 tối: Nhóm 1 tới ~3h sáng 12/1 hội quân tại Home chính';
    s1.push(`<row r="2" ht="20" customHeight="1">${cellStr('A2', g2Txt, 2)}</row>`);
    s1.push(`<row r="3" ht="20" customHeight="1">${cellStr('A3', g1Txt, 2)}</row>`);

    const hdr = ['Ngày', 'Buổi', 'STT', 'Giờ đến', 'Thời lượng', 'Địa điểm', 'Loại', 'Khu vực', 'Chi phí TB (k)', 'Quãng đường (km)', 'Di chuyển (phút)', 'Plan phụ (X)', 'Giờ mở cửa', 'Địa chỉ / Ghi chú'];
    s1.push(`<row r="4" ht="26" customHeight="1">${hdr.map((h, i) => cellStr(colLetter(i) + '4', h, 3)).join('')}</row>`);

    const startR = 5;
    const data = flat.length ? flat : [{ dayTitle: '—', session: '—', idx: 1, arr: '—', stay: 0, name: '(Chưa có lịch)', cat: '', zone: '', avgCost: 0, legKm: 0, legMin: 0, altName: '', open: '', addr: '', note: '' }];
    let sumCost = 0, sumKm = 0, sumMin = 0;
    data.forEach((r, i) => {
      const rn = startR + i;
      const isAlt = i % 2 === 1;
      const stTxt = isAlt ? 11 : 6;
      const stCtr = isAlt ? 12 : 5;
      const stNum = isAlt ? 13 : 4;
      sumCost += r.avgCost;
      sumKm += r.legKm;
      sumMin += r.legMin;
      const memo = [r.addr, r.note].filter(Boolean).join(' · ');
      const cells = [
        cellStr('A' + rn, r.dayTitle, stCtr),
        cellStr('B' + rn, r.session, stCtr),
        cellNum('C' + rn, r.idx, stCtr),
        cellStr('D' + rn, r.arr, stCtr),
        cellStr('E' + rn, r.stay ? fmtDurShort(r.stay) : '—', stCtr),
        cellStr('F' + rn, r.name, stTxt),
        cellStr('G' + rn, r.cat, stCtr),
        cellStr('H' + rn, r.zone, stTxt),
        cellNum('I' + rn, r.avgCost, stNum),
        cellNum('J' + rn, r.legKm, stNum),
        cellNum('K' + rn, r.legMin, stNum),
        cellStr('L' + rn, r.altName, stTxt),
        cellStr('M' + rn, r.open, stCtr),
        cellStr('N' + rn, memo, stTxt)
      ];
      s1.push(`<row r="${rn}" ht="22" customHeight="1">${cells.join('')}</row>`);
    });

    const endR = startR + data.length - 1;
    const totR = endR + 1;
    s1.push(`<row r="${totR}" ht="25" customHeight="1">${[
      cellStr('A' + totR, 'TỔNG CỘNG', 7),
      cellEmpty('B' + totR, 7), cellEmpty('C' + totR, 7), cellEmpty('D' + totR, 7), cellEmpty('E' + totR, 7),
      cellStr('F' + totR, `${flat.length} điểm tham quan / ăn uống`, 7),
      cellEmpty('G' + totR, 7), cellEmpty('H' + totR, 7),
      cellFormula('I' + totR, `SUM(I${startR}:I${endR})`, sumCost, 8),
      cellFormula('J' + totR, `SUM(J${startR}:J${endR})`, Math.round(sumKm * 10) / 10, 8),
      cellFormula('K' + totR, `SUM(K${startR}:K${endR})`, sumMin, 8),
      cellEmpty('L' + totR, 7), cellEmpty('M' + totR, 7), cellEmpty('N' + totR, 7)
    ].join('')}</row>`);

    const s1Cols = `<cols>${[
      [1, 18], [2, 10], [3, 6], [4, 10], [5, 11], [6, 30], [7, 13], [8, 22], [9, 14], [10, 14], [11, 14], [12, 24], [13, 18], [14, 38]
    ].map(([i, w]) => `<col min="${i}" max="${i}" width="${w}" customWidth="1"/>`).join('')}</cols>`;
    const lastColL = colLetter(hdr.length - 1);
    const s1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  ${s1Cols}
  <sheetData>${s1.join('')}</sheetData>
  <mergeCells count="3">
    <mergeCell ref="A1:${lastColL}1"/>
    <mergeCell ref="A2:${lastColL}2"/>
    <mergeCell ref="A3:${lastColL}3"/>
  </mergeCells>
  <pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

    // Sheet 2: Tổng quan & Dự trù
    const s2 = [];
    s2.push(`<row r="1" ht="28" customHeight="1">${cellStr('A1', 'TỔNG QUAN & DỰ TRÙ CHI PHÍ ĐÀ LẠT 2027', 1)}</row>`);
    s2.push(`<row r="2" ht="24" customHeight="1">${['Ngày', 'Số điểm', 'Quãng đường (km)', 'Ăn chơi dự kiến/người (k)', 'Chỗ ở / Ghi chú'].map((h, i) => cellStr(colLetter(i) + '2', h, 3)).join('')}</row>`);
    days.forEach((d, idx) => {
      const rn = 3 + idx;
      const dCost = (d.stops || []).reduce((a, s) => a + Math.round(Number(s.avgCost) || 0), 0);
      const dKm = typeof d.totalDistKm === 'number' ? Math.round(d.totalDistKm * 10) / 10 : (d.stops || []).reduce((a, s) => a + (Number(s.legKm) || 0), 0);
      s2.push(`<row r="${rn}" ht="22" customHeight="1">${[
        cellStr('A' + rn, `Ngày ${d.num}${d.dateLabel ? ' (' + d.dateLabel + ')' : ''}`, 6),
        cellNum('B' + rn, (d.stops || []).length, 5),
        cellNum('C' + rn, Math.round(dKm * 10) / 10, 4),
        cellNum('D' + rn, dCost, 4),
        cellStr('E' + rn, d.startTime ? `Xuất phát ${d.startTime}` : '', 6)
      ].join('')}</row>`);
    });
    const dEnd = 2 + days.length;
    const dTot = dEnd + 1;
    const totStops = days.reduce((a, d) => a + (d.stops || []).length, 0);
    const totKm = days.reduce((a, d) => a + (typeof d.totalDistKm === 'number' ? d.totalDistKm : 0), 0);
    const totEat = days.reduce((a, d) => a + (d.stops || []).reduce((x, s) => x + Math.round(Number(s.avgCost) || 0), 0), 0);
    s2.push(`<row r="${dTot}" ht="24" customHeight="1">${[
      cellStr('A' + dTot, 'CỘNG 3 NGÀY', 7),
      cellFormula('B' + dTot, `SUM(B3:B${dEnd})`, totStops, 7),
      cellFormula('C' + dTot, `SUM(C3:C${dEnd})`, Math.round(totKm * 10) / 10, 8),
      cellFormula('D' + dTot, `SUM(D3:D${dEnd})`, totEat, 8),
      cellStr('E' + dTot, payload.homeName || '', 7)
    ].join('')}</row>`);

    const bStart = dTot + 2;
    s2.push(`<row r="${bStart}" ht="24" customHeight="1">${[
      cellStr('A' + bStart, 'Hạng mục dự trù', 3),
      cellStr('B' + bStart, '1 người (k)', 3),
      cellStr('C' + bStart, `${nMem} người (k)`, 3),
      cellStr('D' + bStart, 'Ghi chú', 3),
      cellEmpty('E' + bStart, 3)
    ].join('')}</row>`);
    const bItems = (payload.budget?.items || []).filter(([label]) => !/dự phòng/i.test(label));
    let br = bStart + 1;
    let bSub = 0;
    const bFirst = br;
    bItems.forEach(([label, val]) => {
      const v = Math.round(Number(val) || 0);
      bSub += v;
      s2.push(`<row r="${br}" ht="21" customHeight="1">${[
        cellStr('A' + br, label, 6),
        cellNum('B' + br, v, 4),
        cellFormula('C' + br, `B${br}*${nMem}`, v * nMem, 4),
        cellStr('D' + br, '', 6), cellEmpty('E' + br, 6)
      ].join('')}</row>`);
      br++;
    });
    const bLast = br - 1;
    const bufRate = Number(payload.budget?.bufferRate ?? 0.1);
    const bufVal = Math.round(bSub * bufRate);
    const bufR = br++;
    s2.push(`<row r="${bufR}" ht="21" customHeight="1">${[
      cellStr('A' + bufR, `Dự phòng (${Math.round(bufRate * 100)}%)`, 6),
      cellFormula('B' + bufR, `SUM(B${bFirst}:B${bLast})*${bufRate}`, bufVal, 4),
      cellFormula('C' + bufR, `B${bufR}*${nMem}`, bufVal * nMem, 4),
      cellStr('D' + bufR, 'Phát sinh nhẹ', 6), cellEmpty('E' + bufR, 6)
    ].join('')}</row>`);
    const grandR = br;
    const gPer = bSub + bufVal;
    s2.push(`<row r="${grandR}" ht="25" customHeight="1">${[
      cellStr('A' + grandR, 'TỔNG DỰ TRÙ', 7),
      cellFormula('B' + grandR, `SUM(B${bFirst}:B${bufR})`, gPer, 8),
      cellFormula('C' + grandR, `B${grandR}*${nMem}`, gPer * nMem, 8),
      cellStr('D' + grandR, 'Đơn vị: nghìn đồng (k)', 7), cellEmpty('E' + grandR, 7)
    ].join('')}</row>`);

    const s2Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="32" customWidth="1"/>
    <col min="2" max="2" width="14" customWidth="1"/>
    <col min="3" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="24" customWidth="1"/>
    <col min="5" max="5" width="30" customWidth="1"/>
  </cols>
  <sheetData>${s2.join('')}</sheetData>
  <mergeCells count="1"><mergeCell ref="A1:E1"/></mergeCells>
  <pageSetup orientation="portrait" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;
    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
    const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Lịch trình 3N2Đ" sheetId="1" r:id="rId1"/>
    <sheet name="Tổng quan &amp; Dự trù" sheetId="2" r:id="rId2"/>
  </sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;
    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    return makeZip([
      { name: '[Content_Types].xml', content: contentTypes },
      { name: '_rels/.rels', content: rootRels },
      { name: 'xl/workbook.xml', content: wbXml },
      { name: 'xl/_rels/workbook.xml.rels', content: wbRels },
      { name: 'xl/styles.xml', content: buildTripStylesXml() },
      { name: 'xl/worksheets/sheet1.xml', content: s1Xml },
      { name: 'xl/worksheets/sheet2.xml', content: s2Xml }
    ]);
  }

  function buildTripHtml(payload) {
    const nowStr = new Date().toLocaleString('vi-VN');
    const lg = payload.logistics || {};
    const nMem = Math.max(1, Number(payload.memberCount) || 6);
    const totalPer = Math.round(Number(payload.budget?.total) || 0);
    const dayCards = (payload.days || []).map(d => {
      const stopsHtml = (d.stops || []).map((s, idx) => {
        const legTxt = s.legKm ? `<div class="leg">Di chuyển ${fmtDurShort(s.legMin)} · ${s.legKm.toFixed(1)} km</div>` : '';
        const altTxt = s.altName ? `<div class="alt">Plan phụ (X): <b>${escHtml(s.altName)}</b></div>` : '';
        const mapLink = s.mapsUrl ? `<a class="ml" href="${escHtml(s.mapsUrl)}" target="_blank" rel="noopener noreferrer">Maps ↗</a>` : '';
        return `${legTxt}<div class="st">
          <div class="tm">${typeof s.arrMin === 'number' ? fmtHHMM(s.arrMin) : '—'}<small>${s.stay ? fmtDurShort(s.stay) : ''}</small></div>
          <div class="bd">
            <div class="sh"><strong>${idx + 1}. ${escHtml(s.name)}</strong><span class="pr">${s.avgCost ? Math.round(s.avgCost).toLocaleString('vi-VN') + 'k' : 'Miễn phí'}</span></div>
            <div class="mt">${escHtml(s.session)} · ${escHtml(s.cat)}${s.zone ? ' · ' + escHtml(s.zone) : ''}${s.open ? ' · Mở: ' + escHtml(s.open) : ''} ${mapLink}</div>
            ${s.addr ? `<div class="ad">${escHtml(s.addr)}</div>` : ''}
            ${altTxt}
          </div>
        </div>`;
      }).join('');
      return `<section class="day">
        <div class="dh"><h2>Ngày ${d.num}${d.dateLabel ? ' · ' + escHtml(d.dateLabel) : ''}</h2><span>Xuất phát ${escHtml(d.startTime || '—')} · ${(d.stops || []).length} điểm${typeof d.totalDistKm === 'number' && d.totalDistKm > 0 ? ' · ~' + d.totalDistKm.toFixed(1) + ' km' : ''}</span></div>
        ${stopsHtml || '<p class="empty">Chưa có địa điểm.</p>'}
      </section>`;
    }).join('');
    return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lịch trình Đà Lạt 2027</title>
<style>
  *{box-sizing:border-box}body{margin:0;padding:24px;font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif;background:#eef3f0;color:#141a17}
  .doc{max-width:920px;margin:0 auto;display:grid;gap:16px}
  .hero,.day,.lg{background:#fff;border:1px solid #d5e2db;border-radius:16px;padding:18px 20px;box-shadow:0 6px 20px rgba(24,60,44,.07)}
  .hero{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,#1e4d3b,#2c6e54);color:#fff}
  .hero h1{margin:0 0 4px;font-size:22px}.hero p{margin:0;opacity:.9;font-size:13px}
  .btn{background:#fff;color:#1e4d3b;border:none;border-radius:10px;padding:9px 15px;font-weight:700;cursor:pointer}
  .lg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
  .lg div{background:#f3f7f5;border:1px solid #d9e5de;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45}
  .dh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:2px solid #1e4d3b;padding-bottom:8px;margin-bottom:10px}
  .dh h2{margin:0;font-size:18px;color:#1e4d3b}.dh span{font-size:12.5px;color:#525f58;font-weight:600}
  .leg{font-size:12px;color:#1e4d3b;font-weight:700;padding:4px 0 4px 78px}
  .st{display:grid;grid-template-columns:68px minmax(0,1fr);gap:10px;padding:9px 0;border-bottom:1px dashed #d5e2db}
  .st:last-child{border-bottom:none}
  .tm{text-align:center;font-weight:800;font-size:14px;color:#1e4d3b;background:#edf5f1;border-radius:9px;padding:6px 4px;align-self:start}
  .tm small{display:block;font-size:11px;font-weight:600;color:#525f58;margin-top:2px}
  .sh{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
  .pr{font-size:12px;font-weight:800;color:#1e4d3b;background:#edf5f1;border-radius:99px;padding:2px 8px;white-space:nowrap}
  .mt{font-size:12.5px;color:#525f58;margin-top:3px}.ad{font-size:12px;color:#68746d;margin-top:2px}
  .alt{font-size:12px;color:#1e4d3b;margin-top:3px}.ml{color:#1e4d3b;font-weight:700;text-decoration:none;margin-left:6px}
  @media print{body{background:#fff;padding:0}.btn{display:none}.hero,.day,.lg{box-shadow:none;break-inside:avoid}}
</style></head><body><div class="doc">
  <div class="hero">
    <div><h1>Lịch trình Đà Lạt 2027 · 3N2Đ</h1><p>Chỗ ở: ${escHtml(payload.homeName || 'Home chính (khu trung tâm)')} · Dự trù ~${totalPer.toLocaleString('vi-VN')}k/người (${nMem} người) · Xuất ${escHtml(nowStr)}</p></div>
    <button class="btn" onclick="window.print()">In / Lưu PDF</button>
  </div>
  ${(lg.group2 || lg.group1 || lg.departure) ? `<div class="lg">
    ${lg.group2 ? `<div><strong>${escHtml(lg.group2.title)}</strong><br>${escHtml(lg.group2.members)}<br>${escHtml(lg.group2.note)}</div>` : ''}
    ${lg.group1 ? `<div><strong>${escHtml(lg.group1.title)}</strong><br>${escHtml(lg.group1.members)}<br>${escHtml(lg.group1.note)}</div>` : ''}
    ${lg.departure ? `<div><strong>${escHtml(lg.departure.title)}</strong><br>${escHtml(lg.departure.members)}<br>${escHtml(lg.departure.note)}</div>` : ''}
  </div>` : ''}
  ${dayCards}
</div></body></html>`;
  }

  function buildTripIcs(payload) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DaLat2027//Trip Planner//VI',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Đà Lạt 2027',
      'X-WR-TIMEZONE:Asia/Ho_Chi_Minh'
    ];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const pushEv = (uid, startDate, startMin, endDate, endMin, summary, loc, desc) => {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uid}@dalat2027`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=Asia/Ho_Chi_Minh:${icsStamp(startDate, startMin)}`,
        `DTEND;TZID=Asia/Ho_Chi_Minh:${icsStamp(endDate, endMin)}`,
        `SUMMARY:${icsEsc(summary)}`,
        loc ? `LOCATION:${icsEsc(loc)}` : '',
        desc ? `DESCRIPTION:${icsEsc(desc)}` : '',
        'END:VEVENT'
      );
    };
    const lg = payload.logistics || {};
    if (lg.group2) {
      pushEv('g2-arrive', '2027-01-11', 720, '2027-01-11', 1439, 'Nhóm 2 lên trước · Check-in Home phụ & thuê xe', payload.homeSubName || '38/5 Trần Phú, Đà Lạt', `${lg.group2.members} — ${lg.group2.note}`);
    }
    if (lg.group1) {
      pushEv('g1-arrive', '2027-01-11', 1200, '2027-01-12', 180, 'Nhóm 1 di chuyển lên Đà Lạt', payload.homeName || 'Trung tâm Đà Lạt', `${lg.group1.members} — ${lg.group1.note}`);
    }
    if (lg.departure) {
      pushEv('stay-thach', '2027-01-14', 1290, '2027-01-14', 1439, 'Sang nhà Thạch (Xào Bò)', 'Đà Lạt, Lâm Đồng', lg.departure.note);
      pushEv('return-sg', '2027-01-15', 1200, '2027-01-15', 1439, 'Đà Lạt → Sài Gòn (Về nhà)', 'Đà Lạt → TP.HCM', lg.departure.note);
    }
    for (const d of (payload.days || [])) {
      if (!d.date) continue;
      let cursor = typeof d.startMin === 'number' ? d.startMin : 480;
      (d.stops || []).forEach((s, idx) => {
        const rawStart = typeof s.arrMin === 'number' ? s.arrMin : cursor;
        const startM = Math.max(0, Math.min(1424, Math.round(rawStart)));
        const stayM = Math.max(30, Number(s.stay) || 60);
        const endM = Math.min(1439, Math.max(startM + 15, startM + stayM));
        cursor = Math.min(1424, endM + 15);
        const desc = [s.cat, s.zone, s.open ? 'Mở: ' + s.open : '', s.altName ? 'Plan phụ: ' + s.altName : '', s.mapsUrl || ''].filter(Boolean).join(' · ');
        pushEv(`d${d.num}-s${idx + 1}`, d.date, startM, d.date, endM, `[N${d.num}] ${s.name}`, s.addr || 'Đà Lạt, Lâm Đồng', desc);
      });
    }
    lines.push('END:VCALENDAR');
    return lines.filter(Boolean).join('\r\n');
  }

  function buildTripCsv(payload) {
    const safeCell = v => {
      const s = String(v ?? '');
      return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
    };
    const q = v => `"${safeCell(v).replace(/"/g, '""')}"`;
    const head = ['Ngày', 'Buổi', 'STT', 'Giờ đến', 'Thời lượng', 'Địa điểm', 'Loại', 'Khu vực', 'Chi phí TB (k)', 'Quãng đường (km)', 'Di chuyển (phút)', 'Plan phụ (X)', 'Giờ mở cửa', 'Địa chỉ / Ghi chú'];
    const lines = [head.map(q).join(',')];
    for (const r of flattenTripRows(payload)) {
      lines.push([r.dayTitle, r.session, r.idx, r.arr, r.stay ? fmtDurShort(r.stay) : '', r.name, r.cat, r.zone, r.avgCost, r.legKm, r.legMin, r.altName, r.open, [r.addr, r.note].filter(Boolean).join(' · ')].map(q).join(','));
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  function buildTripJson(payload) {
    return JSON.stringify({ exportedAt: new Date().toISOString(), ...payload }, null, 2);
  }

  window.TripExport = {
    buildTripXlsxBytes,
    buildTripHtml,
    buildTripIcs,
    buildTripCsv,
    buildTripJson,
    downloadTripXlsx: (payload, fn = 'dalat2027-lichtrinh.xlsx') =>
      downloadBlob(buildTripXlsxBytes(payload), fn, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
    downloadTripHtml: (payload, fn = 'dalat2027-lichtrinh.html') =>
      downloadBlob(buildTripHtml(payload), fn, 'text/html;charset=utf-8'),
    downloadTripIcs: (payload, fn = 'dalat2027-lichtrinh.ics') =>
      downloadBlob(buildTripIcs(payload), fn, 'text/calendar;charset=utf-8'),
    downloadTripCsv: (payload, fn = 'dalat2027-lichtrinh.csv') =>
      downloadBlob(buildTripCsv(payload), fn, 'text/csv;charset=utf-8'),
    downloadTripJson: (payload, fn = 'dalat2027-lichtrinh.json') =>
      downloadBlob(buildTripJson(payload), fn, 'application/json;charset=utf-8')
  };
})();
