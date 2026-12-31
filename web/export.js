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
})();
