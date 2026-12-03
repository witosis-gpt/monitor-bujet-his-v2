(() => {
  const FONT = 'Arial';
  const WIDTH = 40 / 3;
  const HEIGHT = 7.5;
  const LEFT = .48;
  const CONTENT_WIDTH = 12.34;
  const TABLE_TOP = 1.76;
  const TABLE_BOTTOM = 6.79;
  const CELL_MARGIN = [.025, .055, .025, .055];
  const NARROW_CELL_MARGIN = [.025, .025, .025, .025];
  const BLUE = '00549F';
  const GREEN = '4BAF45';
  const INK = '18364A';
  const MUTED = '526979';
  const LIGHT = 'F1F5F8';
  const TOTAL = 'DCE8F0';
  const WHITE = 'FFFFFF';

  // Assets from Contoh Slide Master.pptx: slide 1, master 1 and layout 13.
  // Layout 13's slogan image uses the crop defined in the slide master's XML.
  const ASSETS = 'assets/module3-bkpm/';
  const image = (name, options = {}) => ({
    image: { path: ASSETS + name, x: 0, y: 0, w: WIDTH, h: HEIGHT, ...options }
  });

  const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 20 });
  const money = value => `Rp ${rupiah.format(value)}`;
  const ratio = (value, pagu) => pagu ? value / pagu : 0;
  const groupName = group => [group.code, group.label].filter(Boolean).join(' ');
  const cellMargin = header => header === 'NO' || header.startsWith('%') ? NARROW_CELL_MARGIN : CELL_MARGIN;

  function defineMasters(pptx) {
    pptx.defineSlideMaster({
      title: 'BKPM_COVER',
      background: { color: WHITE },
      objects: [
        image('body.png'),
        image('cover-photo.jpg', { transparency: 50 }),
        image('cover-overlay.png')
      ]
    });
    pptx.defineSlideMaster({
      title: 'BKPM_CONTENT',
      background: { color: WHITE },
      objects: [image('body.png')],
      slideNumber: {
        x: 12.35, y: 7.12, w: .45, h: .23,
        fontFace: FONT, fontSize: 10, color: MUTED, align: 'right', margin: 0
      }
    });
    pptx.defineSlideMaster({
      title: 'BKPM_CLOSING',
      background: { color: WHITE },
      objects: [
        image('closing-map.png'),
        image('closing-logo.png', { x: .246, y: .239, w: 2.754, h: .633 }),
        image('closing-slogan.png', { x: 10.647, y: .076, w: 2.562, h: .958 })
      ]
    });
  }

  function addText(slide, value, options) {
    slide.addText(value, {
      fontFace: FONT, margin: 0, valign: 'top', color: INK, ...options
    });
  }

  function createTextMeasurer() {
    const canvas = document.createElement('canvas').getContext('2d');
    const cache = new Map();
    return (value, fontSize, bold = false) => {
      const face = `${bold ? 'bold ' : ''}${fontSize}pt ${FONT}`;
      const key = face + '\n' + value;
      if (!cache.has(key)) {
        canvas.font = face;
        cache.set(key, canvas.measureText(value).width / 96);
      }
      return cache.get(key);
    };
  }

  function wrapLines(value, width, measure) {
    return String(value ?? '').split(/\r?\n/).flatMap(paragraph => {
      const lines = [];
      let line = '';
      for (const word of paragraph.trim().split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (measure(next) <= width) {
          line = next;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        // Keep rupiah digit groups together when a number spans multiple lines.
        const parts = /^-?\d[\d.,]*$/.test(word) ? word.match(/[^.,]+[.,]?/g) : [...word];
        for (const part of parts) {
          if (line && measure(line + part) > width) {
            lines.push(line);
            line = '';
          }
          line += part;
        }
      }
      return [...lines, line];
    });
  }

  function addCover(pptx, model) {
    const slide = pptx.addSlide({ masterName: 'BKPM_COVER' });
    const shared = { x: .8, color: WHITE };
    addText(slide, 'Laporan Pelaksanaan Kegiatan\ndan Penyerapan Anggaran', {
      ...shared, y: 1.65, w: 11.5, h: 1.65, fontSize: 34, bold: true, objectName: 'Title'
    });
    addText(slide, 'Deputi Bidang Hilirisasi Investasi Strategis', {
      ...shared, y: 3.55, w: 9, h: .55, fontSize: 21, bold: true
    });
    addText(slide, model.period, {
      ...shared, y: 4.25, w: 11.5, h: .50, fontSize: 20
    });
    addText(slide, `Jakarta, ${model.createdAt.toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    })}`, { ...shared, y: 5.58, w: 7, h: .40, fontSize: 15 });
  }

  function addClosing(pptx) {
    const slide = pptx.addSlide({ masterName: 'BKPM_CLOSING' });
    addText(slide, 'Terima Kasih', {
      x: .902, y: 3.82, w: 8.2, h: 1.18, color: '00B050',
      fontFace: 'Arial Black', fontSize: 63.5, bold: true, objectName: 'Title'
    });
    const options = { x: .9, w: 8.2, h: .29, fontSize: 16, color: BLUE };
    addText(slide, 'KEMENTERIAN INVESTASI DAN HILIRISASI/BKPM', {
      ...options, y: 5.12, bold: true
    });
    addText(slide, 'Jalan Jenderal Gatot Subroto No.44 Jakarta 12190 - Indonesia', {
      ...options, y: 5.52
    });
    addText(slide, [
      { text: 'T: +62 21 525 2008 | E: ' },
      { text: 'info@bkpm.go.id', options: { underline: true } }
    ], { ...options, y: 5.92 });
    addText(slide, 'www.bkpm.go.id', { ...options, y: 6.22, underline: true });
  }

  function addContentSlide(pptx, title, subtitle) {
    const slide = pptx.addSlide({ masterName: 'BKPM_CONTENT' });
    addText(slide, title, {
      x: LEFT, y: .83, w: 12.3, h: .47, fontSize: 25, color: BLUE, bold: true,
      objectName: 'Title'
    });
    addText(slide, subtitle, {
      x: .49, y: 1.33, w: 12.25, h: .40, fontSize: 12, color: MUTED,
      objectName: 'Subtitle'
    });
    return slide;
  }

  function addSource(slide, model, wrap, extraNotes = [], warning = '') {
    const source = `Sumber: Data SAKTI  |  SP2D: ${model.sources.sp2d}  |  Akrual: ${model.sources.accrual}`;
    const created = `Dibuat ${model.createdAt.toLocaleString('id-ID')}`;
    const sourceLines = wrap(`${source}  |  ${created}`, 11.6, 8.5);
    const footer = sourceLines.length <= 2
      ? sourceLines.join('\n')
      : `Sumber: Data SAKTI (${model.period}). Rincian berkas ada di catatan slide.`;
    addText(slide, footer, { x: LEFT, y: 6.96, w: 11.65, h: .38, fontSize: 8.5, color: MUTED });
    if (warning) {
      addText(slide, warning, { x: LEFT, y: 6.74, w: 12.3, h: .18, fontSize: 8.5, color: 'A32630' });
    }
    slide.addNotes([source, created, `Filter akun: ${model.accountFilter}`, ...extraNotes]);
  }

  function paginateTable(rows, widths, table, wrap) {
    const fontSize = table.fontSize;
    const usableHeight = TABLE_BOTTOM - TABLE_TOP;
    const lineHeight = fontSize * 1.12 / 72;
    const padding = .065;
    const height = lineCount => Math.max(table.minRow,
      lineCount * lineHeight + padding + Math.max(0, lineCount - 2) * .018);
    const cells = (values, bold) => values.map((value, index) => {
      const margin = cellMargin(table.headers[index]);
      return wrap(value, widths[index] - margin[1] - margin[3] - .015, fontSize, bold);
    });
    const header = cells(table.headers, true);
    const headerHeight = Math.max(.36, height(Math.max(...header.map(lines => lines.length))));
    const maxLines = Math.floor((usableHeight - headerHeight - padding) / (lineHeight + .018));
    const pages = [];
    let page = [];
    let used = headerHeight;

    for (const row of rows) {
      const wrapped = cells(row.values, row.total);
      const lineCount = Math.max(...wrapped.map(lines => lines.length));
      for (let start = 0; start < lineCount; start += maxLines) {
        const content = wrapped.map(lines => lines.slice(start, start + maxLines).join('\n'));
        const rowHeight = height(Math.min(maxLines, lineCount - start));
        if (page.length && used + rowHeight > usableHeight) {
          const last = page.at(-1);
          const carry = row.total && page.length > 1 && headerHeight + last.height + rowHeight <= usableHeight
            ? [page.pop()] : [];
          pages.push(page);
          page = carry;
          used = headerHeight + (carry[0]?.height || 0);
        }
        page.push({ ...row, content, height: rowHeight });
        used += rowHeight;
      }
    }
    if (page.length) pages.push(page);
    return { header: header.map(lines => lines.join('\n')), headerHeight, pages };
  }

  function addTableSlides(pptx, table, model, wrap) {
    const { header, headerHeight, pages } = paginateTable(table.rows, table.widths, table, wrap);
    pages.forEach((page, index) => {
      const suffix = pages.length > 1 ? ` · Bagian ${index + 1}/${pages.length}` : '';
      const slide = addContentSlide(pptx, index && table.continuation ? table.continuation : table.title,
        wrap(table.subtitle + suffix, 12.18, 12).join('\n'));

      const cellOptions = (column, fill, bold, isHeader) => ({
        fill: { color: fill }, color: isHeader ? WHITE : INK, bold, valign: 'ctr',
        lineSpacing: table.fontSize * 1.12,
        margin: cellMargin(table.headers[column]),
        align: table.textColumns.includes(column) ? 'left'
          : (isHeader || table.centerColumns.includes(column) ? 'center' : 'right')
      });
      const cells = [
        header.map((value, column) => ({ text: value, options: cellOptions(column, BLUE, true, true) })),
        ...page.map(({ content, total, ordinal }) => {
          const fill = total ? TOTAL : ordinal % 2 === 0 ? LIGHT : WHITE;
          return content.map((value, column) => ({
            text: value, options: cellOptions(column, fill, Boolean(total), false)
          }));
        })
      ];
      const baseHeights = [headerHeight, ...page.map(row => row.height)];
      const freeHeight = TABLE_BOTTOM - TABLE_TOP - baseHeights.reduce((sum, height) => sum + height, 0);
      // Give shorter tables the reference's breathing room without stretching sparse reports.
      const extra = Math.max(0, Math.min(table.extraRow, freeHeight / baseHeights.length));
      const rowH = baseHeights.map(height => height + extra);
      slide.addTable(cells, {
        x: LEFT, y: TABLE_TOP, w: CONTENT_WIDTH, h: rowH.reduce((sum, height) => sum + height, 0),
        colW: table.widths, rowH, margin: CELL_MARGIN,
        fontFace: FONT, fontSize: table.fontSize, valign: 'ctr', autoPage: false,
        border: { type: 'solid', pt: .75, color: WHITE }
      });
      addSource(slide, model, wrap, page.flatMap(row => row.path ? [row.path] : []));
    });
  }

  function addMainTables(pptx, model, wrap) {
    const metrics = ({ pagu, sp2d, accrual, potential, remaining }) => [
      money(pagu), money(sp2d), reportPercent(sp2d, pagu), money(accrual), money(potential),
      reportPercent(potential, pagu), money(remaining), reportPercent(remaining, pagu)
    ];
    const entries = groups => groups.map((group, ordinal) => ({
      ordinal, values: [ordinal + 1, groupName(group), ...metrics(group.totals)]
    }));
    const subtotal = { total: true, values: ['', 'SUB TOTAL', ...metrics(model.totals)] };
    const table = {
      headers: ['NO', model.allDirectorates ? 'ESELON II' : 'RO / KOMODITAS', 'PAGU', 'SP2D',
        '%\nSP2D', 'AKRUAL\nBERJALAN', 'POTENSI\nREALISASI', '%\nPOTENSI', 'SISA SETELAH\nPOTENSI', '% SISA'],
      widths: [.39, 2.38, 1.425, 1.425, .79, 1.275, 1.425, .95, 1.425, .855],
      textColumns: [1], centerColumns: [0], fontSize: 13, minRow: .36, extraRow: .40,
      title: 'Realisasi Anggaran dan Potensi Realisasi',
      subtitle: `${model.filterLabel} · ${model.period} · ${model.scopeName}`,
      rows: [...entries(model.groups), subtotal]
    };
    addTableSlides(pptx, table, model, wrap);
    const sorted = [...model.groups].sort((a, b) => b.totals.remaining - a.totals.remaining);
    addTableSlides(pptx, {
      ...table, title: 'Rincian Sisa Anggaran',
      subtitle: `${model.scopeName} · ${model.filterLabel} · Urut sisa anggaran terbesar`,
      rows: [...entries(sorted), subtotal]
    }, model, wrap);
  }

  function addAccountTables(pptx, model, wrap) {
    const values = ({ pagu, sp2d, accrual, potential, remaining }) => [
      money(pagu), money(sp2d), money(accrual), money(potential), money(remaining),
      reportPercent(remaining, pagu)
    ];
    for (const section of model.accountSections) {
      const rows = section.accounts.map((account, ordinal) => ({
        ordinal, values: [ordinal + 1, account.code, account.name, ...values(account.totals)]
      }));
      rows.push({ total: true, values: ['', '', section.totalLabel, ...values(section.totals)] });
      addTableSlides(pptx, {
        title: 'Sisa Anggaran per Akun',
        subtitle: `${section.label} · ${model.period} · ${model.filterLabel}`,
        headers: ['NO', 'AKUN', 'URAIAN', 'PAGU', 'SP2D', 'AKRUAL', 'POTENSI', 'SISA SETELAH\nPOTENSI', '% SISA'],
        widths: [.39, .764, 3, 1.488, 1.488, 1.37, 1.488, 1.488, .864],
        textColumns: [2], centerColumns: [0, 1], fontSize: 13, minRow: .28, extraRow: .13,
        rows
      }, model, wrap);
    }
  }

  function addAppendix(pptx, model, wrap) {
    addTableSlides(pptx, {
      title: 'Rincian Akun dengan Sisa Anggaran Terbesar',
      continuation: 'Rincian Akun — Lanjutan',
      subtitle: `${model.scopeName} · ${model.filterLabel} · ${model.period}`,
      headers: ['AKUN', 'URAIAN', 'DIREKTORAT', 'RO / KOMODITAS', 'PAGU', 'SP2D', 'AKRUAL',
        'POTENSI', 'SISA\nDEFINITIF', 'SISA\nSETELAH\nPOTENSI'],
      widths: [.70, 1.72, 1.25, 1.90, 1.15, 1.12, 1.05, 1.12, 1.12, 1.21],
      textColumns: [1, 2, 3], centerColumns: [0], fontSize: 12, minRow: .26, extraRow: .10,
      rows: model.accounts.map(({ row, totals, path }, ordinal) => ({
        ordinal, path, values: [
          row.accountCode, row.accountName, row.directorateName || model.directorateNames[row.directorateCode],
          row.roName || row.commodity || '-', money(totals.pagu), money(totals.sp2d),
          money(totals.accrual), money(totals.potential), money(totals.pagu - totals.sp2d),
          money(totals.remaining)
        ]
      }))
    }, model, wrap);
  }

  function addKpis(slide, model, measure) {
    const { pagu, sp2d, accrual, potential, remainingSp2d, remainingPotential } = model.summary;
    const share = value => pagu ? `${reportPercent(value, pagu)} dari pagu` : 'Pagu Rp 0';
    const boxes = [
      ['TOTAL PAGU', pagu, 'Alokasi anggaran'],
      ['REALISASI SP2D', sp2d, share(sp2d)],
      ['SISA DEFINITIF', remainingSp2d, 'Pagu − SP2D'],
      ['AKRUAL BERJALAN', accrual, model.sources.accrual === 'belum tersedia' ? 'Data akrual belum tersedia' : 'Dalam proses'],
      ['POTENSI REALISASI', potential, 'SP2D + akrual berjalan'],
      ['SISA SETELAH POTENSI', remainingPotential, 'Pagu − potensi realisasi']
    ];
    boxes.forEach(([label, amount, note], index) => {
      const x = LEFT + (index % 3) * 4.17;
      const y = 1.78 + Math.floor(index / 3) * 1.08;
      const green = index >= 4;
      const accent = green ? GREEN : BLUE;
      slide.addShape('rect', {
        x, y, w: 4.02, h: .96,
        fill: { color: green ? 'EDF7ED' : 'F0F6FB' }, line: { color: 'D6E3EA', width: 1 },
        shadow: { type: 'outer', color: '000000', opacity: .22, blur: 2.5, angle: 45, offset: 1.5 }
      });
      slide.addShape('rect', { x, y, w: .065, h: .96, fill: { color: accent }, line: { transparency: 100 } });
      addText(slide, label, { x: x + .18, y: y + .09, w: 3.7, h: .22, fontSize: 11, bold: true, color: MUTED });
      const amountText = money(amount).replace('Rp ', 'Rp');
      const fontSize = [23, 21, 19, 17].find(size => measure(amountText, size, true) < 3.71) || 16;
      addText(slide, amountText, {
        x: x + .18, y: y + .31, w: 3.75, h: .37,
        fontSize, bold: true, color: green ? '287D30' : BLUE
      });
      addText(slide, note, { x: x + .18, y: y + .72, w: 3.7, h: .21, fontSize: 10, color: MUTED });
    });
  }

  function addSummary(pptx, model, measure, wrap) {
    const heading = model.allDirectorates ? 'Serapan per direktorat' : 'Serapan per RO / komoditas';
    const sorted = [...model.groups].sort((a, b) =>
      ratio(b.totals.sp2d, b.totals.pagu) - ratio(a.totals.sp2d, a.totals.pagu));
    // Five rows match the approved slide. Continuations use the space below the heading.
    for (let start = 0; start < sorted.length;) {
      const first = start === 0;
      const groups = sorted.slice(start, start + (first ? 5 : 10));
      start += groups.length;
      const slide = addContentSlide(pptx, first ? 'Ringkasan Realisasi Anggaran' : `${heading} — Lanjutan`,
        `${model.scopeName} · ${model.period} · ${model.filterLabel}`);
      if (first) addKpis(slide, model, measure);
      const headingY = first ? 4.04 : 1.86;
      addText(slide, first ? heading : 'Persentase terhadap pagu', {
        x: LEFT, y: headingY, w: 7, h: .35, fontSize: 18, color: BLUE, bold: true
      });
      for (const [x, label, color] of [[9.1, 'SP2D', BLUE], [10.18, 'Akrual berjalan', GREEN]]) {
        slide.addShape('rect', { x, y: headingY + .08, w: .16, h: .16, fill: { color }, line: { transparency: 100 } });
        addText(slide, label, { x: x + .22, y: headingY + .04, w: 2, h: .25, fontSize: 11 });
      }

      const fullLabel = group => model.allDirectorates ? group.label : groupName(group);
      const labels = groups.map(fullLabel);
      const sp2d = groups.map(group => ratio(group.totals.sp2d, group.totals.pagu));
      const accrual = groups.map(group => ratio(group.totals.accrual, group.totals.pagu));
      const used = sp2d.map((value, index) => value + accrual[index]);
      const rest = used.map((value, index) => groups[index].totals.pagu > 0 ? Math.max(0, 1 - value) : 0);
      const min = Math.min(0, ...sp2d, ...accrual, ...used);
      const max = Math.max(1, ...sp2d, ...accrual, ...used);
      const plotY = headingY + .36;
      const step = .435;
      slide.addChart(pptx.ChartType.bar, [
        { name: 'SP2D (% pagu)', labels, values: sp2d },
        { name: 'Akrual berjalan (% pagu)', labels, values: accrual },
        { name: 'Sisa setelah potensi (% pagu)', labels, values: rest }
      ], {
        x: 4.05, y: plotY, w: 7.56, h: groups.length * step,
        layout: { x: .001, y: .001, w: .998, h: .998 },
        barDir: 'bar', barGrouping: 'stacked', barGapWidthPct: 88,
        chartColors: [BLUE, GREEN, 'E4ECF0'], showLegend: false, showValue: false,
        catAxisLabelPos: 'none', valAxisLabelPos: 'none', catAxisLineShow: false,
        valAxisLineShow: false, catAxisOrientation: 'maxMin', catGridLine: { style: 'none' },
        valGridLine: { style: 'none' }, valAxisMinVal: min, valAxisMaxVal: max,
        valAxisNumFmt: '0.00%', dataLabelFormatCode: '0.00%', showBorder: false
      });
      groups.forEach((group, index) => {
        const y = plotY + index * step;
        const text = wrap(fullLabel(group), 3.48, 10.5);
        const label = text.length > 2 && group.code ? group.code : text.slice(0, 2).join('\n');
        addText(slide, label, {
          x: LEFT, y, w: 3.52, h: step, valign: 'mid', fontSize: text.length > 1 ? 10.5 : 12
        });
        addText(slide, group.totals.pagu ? reportPercent(group.totals.sp2d + group.totals.accrual, group.totals.pagu) : '—',
          { x: 11.72, y, w: 1.06, h: step, valign: 'mid', fontSize: 12, bold: true, align: 'right' });
      });
      addSource(slide, model, wrap, [
        'Grafik memakai persentase pagu per kelompok. Angka di kanan menunjukkan SP2D ditambah akrual berjalan.',
        ...labels
      ], model.potentialMismatch
        ? 'Potensi pada ringkasan dihitung dari SP2D + akrual. Tabel memakai nilai potensi dari data laporan.'
        : '');
    }
  }

  window.addBkpmPowerPointSlides = function (pptx, model) {
    const measure = createTextMeasurer();
    const wrap = (value, width, size, bold) => wrapLines(value, width, text => measure(text, size, bold));
    defineMasters(pptx);
    addCover(pptx, model);
    if (model.showSummary) addSummary(pptx, model, measure, wrap);
    addMainTables(pptx, model, wrap);
    addAccountTables(pptx, model, wrap);
    if (model.accounts.length) addAppendix(pptx, model, wrap);
    addClosing(pptx);
  };
})();
