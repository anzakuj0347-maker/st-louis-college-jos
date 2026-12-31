(function () {
  'use strict';

  let printTriggered = false;

  const A4_WIDTH_MM = 210;
  const A4_HEIGHT_MM = 297;
  const PAGE_MARGIN_MM = 4;
  const MM_TO_PX = 96 / 25.4;
  const FILL_TARGET = 0.97;
  const MAX_FILL_ZOOM = 1.6;
  const ZOOM_STEP = 0.02;
  const ZOOM_SAFETY = 0.04;
  const MAX_COMMENT_GROWTH_MM = 35;

  function getA4PrintSizePx() {
    const marginPx = PAGE_MARGIN_MM * MM_TO_PX * 2;
    return {
      width: Math.floor(A4_WIDTH_MM * MM_TO_PX - marginPx),
      height: Math.floor(A4_HEIGHT_MM * MM_TO_PX - marginPx)
    };
  }

  function getReportCard() {
    return document.querySelector('.student-report-card');
  }

  function applySubjectDensity() {
    const card = getReportCard();
    if (!card) return 0;

    const count = card.querySelectorAll('.report-card-table tbody tr').length;
    card.dataset.subjectCount = String(count);
    card.classList.remove(
      'student-report-card--compact',
      'student-report-card--dense',
      'student-report-card--extra-dense'
    );

    if (count >= 22) {
      card.classList.add('student-report-card--extra-dense');
    } else if (count >= 16) {
      card.classList.add('student-report-card--dense');
    } else if (count >= 11) {
      card.classList.add('student-report-card--compact');
    }

    return count;
  }

  function resetPageFill() {
    const card = getReportCard();
    if (!card) return;
    card.style.zoom = '';
    card.style.width = '';
    card.style.minHeight = '';
    card.querySelectorAll('.report-card-table tbody tr').forEach(function (row) {
      row.style.height = '';
    });
    const comment = card.querySelector('.report-card-principal-box');
    if (comment) comment.style.minHeight = '';
    const footer = card.querySelector('.report-card-footer');
    if (footer) footer.style.marginTop = '';
  }

  function isClipped(cell) {
    return cell.scrollWidth > cell.clientWidth + 1;
  }

  function hasClippedCells(card, baseline) {
    const cells = card.querySelectorAll('.report-card-table th, .report-card-table td');
    for (let i = 0; i < cells.length; i++) {
      if (baseline.has(cells[i])) continue;
      if (isClipped(cells[i])) return true;
    }
    return false;
  }

  // Enlarge a short report card so it covers the printable page instead of sitting in the middle.
  function fillPage(fit, page) {
    const card = getReportCard();
    if (!card) return;

    const target = page.height * FILL_TARGET;
    const alreadyClipped = new Set();
    card.querySelectorAll('.report-card-table th, .report-card-table td').forEach(function (cell) {
      if (isClipped(cell)) alreadyClipped.add(cell);
    });

    function applyZoom(zoom) {
      card.style.zoom = String(zoom);
      card.style.width = (page.width / zoom) + 'px';
    }

    let zoom = 1;
    for (let next = MAX_FILL_ZOOM; next > 1; next -= ZOOM_STEP) {
      applyZoom(next);
      if (fit.scrollHeight <= target && !hasClippedCells(card, alreadyClipped)) {
        zoom = Math.max(1, next - ZOOM_SAFETY);
        break;
      }
    }
    if (zoom === 1) {
      card.style.zoom = '';
      card.style.width = '';
    } else {
      applyZoom(zoom);
    }

    const rows = card.querySelectorAll('.report-card-table tbody tr');
    let extra = (target - fit.scrollHeight) / zoom;
    if (extra > 0 && rows.length) {
      const rowHeights = Array.prototype.map.call(rows, function (row) {
        return row.getBoundingClientRect().height / zoom;
      });
      const growth = Math.min(extra / rows.length, Math.min.apply(null, rowHeights));
      rows.forEach(function (row, i) {
        row.style.height = (rowHeights[i] + growth) + 'px';
      });
      extra = (target - fit.scrollHeight) / zoom;
    }

    const comment = card.querySelector('.report-card-principal-box');
    if (extra > 0 && comment) {
      const growth = Math.min(extra, MAX_COMMENT_GROWTH_MM * MM_TO_PX / zoom);
      comment.style.minHeight = (comment.getBoundingClientRect().height / zoom + growth) + 'px';
      extra = (target - fit.scrollHeight) / zoom;
    }

    const footer = card.querySelector('.report-card-footer');
    if (extra > 0 && footer) {
      footer.style.marginTop = extra + 'px';
    }
  }

  function resetPrintFit() {
    resetPageFill();
    const fit = document.querySelector('.print-result-fit');
    const stage = document.querySelector('.print-result-stage');
    if (fit) {
      fit.style.transform = '';
      fit.style.transformOrigin = '';
      fit.style.width = '';
      fit.style.maxWidth = '';
      fit.style.height = '';
      fit.style.maxHeight = '';
      fit.style.marginTop = '';
    }
    if (stage) {
      stage.style.width = '';
      stage.style.height = '';
    }
  }

  function fitResultToOnePage() {
    const stage = document.querySelector('.print-result-stage');
    const fit = document.querySelector('.print-result-fit');
    if (!fit || !stage) return;

    applySubjectDensity();
    resetPrintFit();

    const page = getA4PrintSizePx();
    stage.style.width = page.width + 'px';
    stage.style.height = page.height + 'px';
    fit.style.width = page.width + 'px';
    fit.style.maxWidth = page.width + 'px';

    // Width is handled by CSS (table-layout: fixed, 100%). Only shrink vertically when needed.
    const contentHeight = fit.scrollHeight;
    let scale = Math.min(1, page.height / contentHeight);

    if (scale >= 0.995) {
      fit.style.transform = '';
      fit.style.marginTop = '';
      fillPage(fit, page);
      return;
    }

    const subjectCount = Number(getReportCard()?.dataset.subjectCount || 0);
    const minScale = subjectCount >= 22 ? 0.5 : subjectCount >= 16 ? 0.55 : subjectCount >= 11 ? 0.62 : 0.78;
    scale = Math.max(minScale, scale);

    fit.style.transformOrigin = 'top center';
    fit.style.transform = 'scale(' + scale + ')';

    const scaledHeight = contentHeight * scale;
    fit.style.marginTop = Math.max(0, (page.height - scaledHeight) / 2) + 'px';
  }

  function runPrint() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fitResultToOnePage();
        requestAnimationFrame(function () {
          if (printTriggered) return;
          printTriggered = true;
          window.print();
        });
      });
    });
  }

  function schedulePrint() {
    const qrImage = document.querySelector('.print-result-qr-code');
    if (qrImage && !qrImage.complete) {
      qrImage.addEventListener('load', runPrint, { once: true });
      qrImage.addEventListener('error', runPrint, { once: true });
      setTimeout(runPrint, 1200);
      return;
    }
    setTimeout(runPrint, 150);
  }

  const printBtn = document.getElementById('printResultBtn');
  if (printBtn) {
    printBtn.addEventListener('click', function () {
      printTriggered = false;
      runPrint();
    });
  }

  window.addEventListener('beforeprint', fitResultToOnePage);
  window.addEventListener('afterprint', function () {
    printTriggered = false;
    resetPrintFit();
  });

  if (document.readyState === 'complete') {
    schedulePrint();
  } else {
    window.addEventListener('load', schedulePrint, { once: true });
  }
})();
