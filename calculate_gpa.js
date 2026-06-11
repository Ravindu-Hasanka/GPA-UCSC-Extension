(() => {
  'use strict';

  const DASHBOARD_ID = 'ucsc-gpa-dashboard';
  const STYLE_ID = 'ucsc-gpa-extension-style';
  const CHECKBOX_CLASS = 'ucsc-gpa-include-checkbox';
  const GPV_CAP_GRADE = 'C+';

  const gradePointValue = new Map([
    ['A+', 4.0],
    ['A', 4.0],
    ['A-', 3.7],
    ['B+', 3.3],
    ['B', 3.0],
    ['B-', 2.7],
    ['C+', 2.3],
    ['C', 2.0],
    ['C-', 1.7],
    ['D+', 1.3],
    ['D', 1.0],
    ['E', 0.0],
    ['F', 0.0],
  ]);

  const excludedStatuses = new Set(['CM', 'MC', 'EC', 'NC', 'CN', 'WH']);

  const getGradePoint = (result) => gradePointValue.get(normalizeResult(result));

  const normalizeText = (value) => (value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

  const normalizeResult = (value) => normalizeText(value).toUpperCase();

  const parseNumber = (value) => {
    const match = normalizeText(value).match(/-?\d+(\.\d+)?/);
    return match ? Number(match[0]) : 0;
  };

  const parseSubjectKey = (subject) => normalizeText(subject)
    .toLowerCase()
    .replace(/^\s*[\u00a0\s]+/, '')
    .replace(/\s+/g, ' ');

  const formatNumber = (value, digits = 4) => Number.isFinite(value) ? value.toFixed(digits) : '—';

  const getClassName = (gpa) => {
    if (!Number.isFinite(gpa)) return '—';
    if (gpa >= 3.7) return 'First Class';
    if (gpa >= 3.3) return 'Second Class (Upper Division)';
    if (gpa >= 3.0) return 'Second Class (Lower Division)';
    return 'No class / Pass';
  };

  const isResultsTable = (table) => {
    const headers = Array.from(table.querySelectorAll('thead th, tr:first-child th'))
      .map((header) => normalizeText(header.textContent).toLowerCase());

    return headers.includes('subject')
      && headers.includes('credits')
      && headers.includes('result');
  };

  const fixPageLayout = () => {
    document.documentElement.style.overflowY = 'auto';
    document.body.classList.remove('d-flex', 'align-items-center');
    document.body.style.display = 'block';
    document.body.style.alignItems = 'initial';
    document.body.style.justifyContent = 'initial';
    document.body.style.minHeight = 'auto';
    document.body.style.overflowY = 'auto';
    document.body.style.paddingTop = '0';

    const primary = document.getElementById('primary');
    if (primary) {
      primary.classList.add('ucsc-gpa-page');
      primary.style.maxWidth = '1200px';
      primary.style.margin = '0 auto';
      primary.style.padding = '24px 16px 64px';
    }
  };

  const injectStyles = () => {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      body { background: #f6f8fb !important; }
      .ucsc-gpa-page > .row:first-child {
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 18px;
        padding: 16px 10px;
        margin: 0 0 18px 0 !important;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
      }
      .ucsc-gpa-page h2 { line-height: 1.25; }
      #${DASHBOARD_ID} {
        background: #ffffff;
        border: 1px solid #dbe3ef;
        border-radius: 20px;
        padding: 20px;
        margin: 18px 0 26px;
        box-shadow: 0 14px 35px rgba(15, 23, 42, 0.10);
      }
      #${DASHBOARD_ID} .ucsc-gpa-title-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      #${DASHBOARD_ID} h3 { margin: 0; font-weight: 800; color: #0f172a; }
      #${DASHBOARD_ID} .ucsc-gpa-subtitle { color: #64748b; margin: 4px 0 0; }
      #${DASHBOARD_ID} .ucsc-gpa-card-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
        gap: 12px;
        margin: 12px 0 18px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-card {
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 14px;
        background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
      }
      #${DASHBOARD_ID} .ucsc-gpa-label {
        display: block;
        color: #64748b;
        font-size: 0.82rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        margin-bottom: 6px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-value {
        display: block;
        color: #0f172a;
        font-size: 1.5rem;
        line-height: 1.15;
        font-weight: 800;
      }
      #${DASHBOARD_ID} .ucsc-gpa-value.small { font-size: 1.05rem; }
      #${DASHBOARD_ID} .ucsc-gpa-section-title {
        font-size: 1rem;
        font-weight: 800;
        color: #0f172a;
        margin: 18px 0 10px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-breakdown {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 16px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-mini-table {
        width: 100%;
        border-collapse: collapse;
        overflow: hidden;
        border-radius: 12px;
        border: 1px solid #e2e8f0;
      }
      #${DASHBOARD_ID} .ucsc-gpa-mini-table th,
      #${DASHBOARD_ID} .ucsc-gpa-mini-table td {
        padding: 9px 10px;
        border-bottom: 1px solid #e2e8f0;
        font-size: 0.92rem;
      }
      #${DASHBOARD_ID} .ucsc-gpa-mini-table th { background: #f1f5f9; color: #334155; }
      #${DASHBOARD_ID} .ucsc-gpa-mini-table tr:last-child td { border-bottom: 0; }
      #${DASHBOARD_ID} .ucsc-gpa-note {
        color: #64748b;
        font-size: 0.88rem;
        margin-top: 12px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-estimator {
        border: 1px dashed #cbd5e1;
        border-radius: 14px;
        background: #f8fafc;
        padding: 14px;
        margin-top: 16px;
      }
      #${DASHBOARD_ID} .ucsc-gpa-estimator textarea {
        min-height: 70px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }
      .ucsc-gpa-table-wrapper {
        overflow-x: auto;
        background: #ffffff;
        border-radius: 14px;
        border: 1px solid #e2e8f0;
        margin-bottom: 22px;
        box-shadow: 0 8px 22px rgba(15, 23, 42, 0.06);
      }
      table.ucsc-result-table {
        margin-bottom: 0 !important;
        min-width: 820px;
      }
      table.ucsc-result-table thead th {
        background: #0f172a !important;
        color: #ffffff !important;
        border-color: #1e293b !important;
        vertical-align: middle;
      }
      table.ucsc-result-table td { vertical-align: middle; }
      table.ucsc-result-table .ucsc-gpa-muted-cell {
        color: #64748b !important;
        background: #f8fafc !important;
      }
      table.ucsc-result-table .ucsc-gpa-repeat-cell {
        color: #92400e !important;
        background: #fffbeb !important;
      }
      .ucsc-gpa-page .ayear_con h2 {
        float: none !important;
        display: inline-block;
        margin: 20px 0 10px;
        font-weight: 800;
        color: #0f172a;
      }
      .ucsc-gpa-page .ayear_con { clear: both; }
      @media (max-width: 576px) {
        #${DASHBOARD_ID} { padding: 14px; border-radius: 16px; }
        #${DASHBOARD_ID} .ucsc-gpa-value { font-size: 1.25rem; }
        .ucsc-gpa-page { padding-left: 10px !important; padding-right: 10px !important; }
      }
    `;
    document.head.appendChild(style);
  };

  const collectCourseRows = (tables) => {
    const rows = [];

    tables.forEach((table, tableIndex) => {
      const tableRows = Array.from(table.querySelectorAll('tbody tr, tr')).filter((row) => {
        const firstCell = row.querySelector('td, th');
        return firstCell && normalizeText(firstCell.textContent).toLowerCase() !== 'subject';
      });

      tableRows.forEach((row, rowIndex) => {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length < 5) return;

        const result = normalizeResult(cells[4].textContent);
        const credits = parseNumber(cells[3].textContent);
        const gradePoint = getGradePoint(result);
        const isGrade = gradePoint !== undefined;
        const isExcludedStatus = excludedStatuses.has(result);
        const isCountable = credits > 0 && isGrade && !isExcludedStatus;

        rows.push({
          order: rows.length,
          table,
          row,
          cells,
          subject: normalizeText(cells[0].textContent),
          subjectKey: parseSubjectKey(cells[0].textContent),
          academicYear: `Year ${tableIndex + 1}`,
          displayedYear: normalizeText(cells[1].textContent).replace(/^\[|\]$/g, ''),
          semester: normalizeText(cells[2].textContent).replace(/^\[|\]$/g, ''),
          credits,
          result,
          originalGradePoint: gradePoint,
          calculationGradePoint: gradePoint,
          calculationResult: result,
          isGrade,
          isExcludedStatus,
          isCountable,
          isAutoExcluded: !isCountable,
          autoExcludeReason: getInitialExcludeReason({ credits, result, isGrade, isExcludedStatus }),
          checkbox: null,
          gpvCell: null,
          includeCell: null,
          noteCell: null,
        });
      });
    });

    applyRepeatRules(rows);
    return rows;
  };

  const getInitialExcludeReason = ({ credits, result, isGrade, isExcludedStatus }) => {
    if (credits <= 0) return '0 credits';
    if (isExcludedStatus) return `${result} status`;
    if (!isGrade) return 'Not a GPA grade';
    return '';
  };

  const applyRepeatRules = (rows) => {
    const grouped = new Map();

    rows.filter((row) => row.isCountable).forEach((row) => {
      if (!grouped.has(row.subjectKey)) grouped.set(row.subjectKey, []);
      grouped.get(row.subjectKey).push(row);
    });

    grouped.forEach((attempts) => {
      if (attempts.length < 2) return;

      attempts.sort((a, b) => a.order - b.order);
      const bestAttempt = attempts.reduce((best, current) => {
        if (current.originalGradePoint > best.originalGradePoint) return current;
        if (current.originalGradePoint === best.originalGradePoint && current.order > best.order) return current;
        return best;
      }, attempts[0]);

      attempts.forEach((attempt) => {
        if (attempt !== bestAttempt) {
          attempt.isAutoExcluded = true;
          attempt.autoExcludeReason = 'Lower repeat attempt';
        }
      });

      const firstAttempt = attempts[0];
      if (bestAttempt !== firstAttempt && bestAttempt.originalGradePoint > getGradePoint(GPV_CAP_GRADE)) {
        bestAttempt.calculationResult = GPV_CAP_GRADE;
        bestAttempt.calculationGradePoint = getGradePoint(GPV_CAP_GRADE);
        bestAttempt.autoExcludeReason = `Repeat counted as ${GPV_CAP_GRADE}`;
      }
    });
  };

  const ensureTableColumns = (tables, rows) => {
    tables.forEach((table) => {
      table.classList.add('ucsc-result-table', 'table', 'table-bordered', 'table-hover', 'align-middle');

      const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
      if (headerRow && !headerRow.dataset.ucscGpaExtended) {
        ['GPV Used', 'Included in GPA', 'Note'].forEach((title) => {
          const headerCell = document.createElement('th');
          headerCell.textContent = title;
          headerRow.appendChild(headerCell);
        });
        headerRow.dataset.ucscGpaExtended = 'true';
      }

      if (!table.parentElement.classList.contains('ucsc-gpa-table-wrapper')) {
        const wrapper = document.createElement('div');
        wrapper.className = 'ucsc-gpa-table-wrapper';
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
      }
    });

    rows.forEach((row) => {
      if (row.row.dataset.ucscGpaExtended) return;

      row.gpvCell = document.createElement('td');
      row.gpvCell.textContent = getGpvDisplay(row);
      if (!row.isCountable) row.gpvCell.classList.add('ucsc-gpa-muted-cell');
      if (row.autoExcludeReason.startsWith('Repeat counted')) row.gpvCell.classList.add('ucsc-gpa-repeat-cell');

      row.includeCell = document.createElement('td');
      const switchWrapper = document.createElement('div');
      switchWrapper.className = 'form-check form-switch mb-0';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = `${CHECKBOX_CLASS} form-check-input`;
      checkbox.checked = row.isCountable && !row.isAutoExcluded;
      checkbox.disabled = !row.isCountable || row.isAutoExcluded;
      checkbox.title = checkbox.disabled ? (row.autoExcludeReason || 'Not included') : 'Include / exclude from GPA';
      checkbox.addEventListener('change', recalculateAndRender);

      row.checkbox = checkbox;
      switchWrapper.appendChild(checkbox);
      row.includeCell.appendChild(switchWrapper);
      if (checkbox.disabled) row.includeCell.classList.add('ucsc-gpa-muted-cell');

      row.noteCell = document.createElement('td');
      row.noteCell.textContent = row.autoExcludeReason || '';
      if (row.autoExcludeReason.startsWith('Repeat counted')) row.noteCell.classList.add('ucsc-gpa-repeat-cell');
      else if (row.autoExcludeReason) row.noteCell.classList.add('ucsc-gpa-muted-cell');

      row.row.append(row.gpvCell, row.includeCell, row.noteCell);
      row.row.dataset.ucscGpaExtended = 'true';
    });
  };

  const getGpvDisplay = (row) => {
    if (!row.isCountable) return '—';
    const display = row.calculationGradePoint.toFixed(2);
    if (row.calculationResult !== row.result) return `${display} (${row.calculationResult})`;
    return display;
  };

  const renderDashboardShell = (primary) => {
    let dashboard = document.getElementById(DASHBOARD_ID);
    if (dashboard) return dashboard;

    dashboard = document.createElement('section');
    dashboard.id = DASHBOARD_ID;
    dashboard.innerHTML = `
      <div class="ucsc-gpa-title-row">
        <div>
          <h3>GPA Summary</h3>
          <p class="ucsc-gpa-subtitle">Calculated from the currently visible result table. Use the switches to exclude optional courses.</p>
        </div>
      </div>

      <div class="ucsc-gpa-card-grid">
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Overall GPA</span><span class="ucsc-gpa-value" id="ucsc-gpa-overall">—</span></div>
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Class</span><span class="ucsc-gpa-value small" id="ucsc-gpa-class">—</span></div>
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Included Credits</span><span class="ucsc-gpa-value" id="ucsc-gpa-credits">—</span></div>
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Grade Points</span><span class="ucsc-gpa-value" id="ucsc-gpa-points">—</span></div>
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Counted Courses</span><span class="ucsc-gpa-value" id="ucsc-gpa-course-count">—</span></div>
        <div class="ucsc-gpa-card"><span class="ucsc-gpa-label">Excluded / Status</span><span class="ucsc-gpa-value" id="ucsc-gpa-excluded-count">—</span></div>
      </div>

      <div class="ucsc-gpa-breakdown">
        <div>
          <div class="ucsc-gpa-section-title">Year GPA</div>
          <table class="ucsc-gpa-mini-table"><thead><tr><th>Year</th><th>Credits</th><th>GPA</th></tr></thead><tbody id="ucsc-gpa-year-body"></tbody></table>
        </div>
        <div>
          <div class="ucsc-gpa-section-title">Semester GPA</div>
          <table class="ucsc-gpa-mini-table"><thead><tr><th>Year / Semester</th><th>Credits</th><th>GPA</th></tr></thead><tbody id="ucsc-gpa-semester-body"></tbody></table>
        </div>
      </div>

      <div class="ucsc-gpa-section-title">Grade Distribution</div>
      <table class="ucsc-gpa-mini-table"><thead><tr><th>Grade</th><th>Courses</th><th>Credits</th></tr></thead><tbody id="ucsc-gpa-grade-body"></tbody></table>

      <div class="ucsc-gpa-estimator">
        <label for="ucsc-gpa-estimate-input" class="form-label fw-bold">Estimate GPA with future expected results</label>
        <textarea class="form-control" id="ucsc-gpa-estimate-input" placeholder="Example: 2:A,3:B+,8:A-">2:A,2:A,1:A,8:A</textarea>
        <div class="d-flex gap-2 align-items-center flex-wrap mt-2">
          <button type="button" class="btn btn-dark btn-sm" id="ucsc-gpa-estimate-button">Estimate</button>
          <span id="ucsc-gpa-estimate-result" class="fw-bold"></span>
        </div>
      </div>
      <p class="ucsc-gpa-note">Note: This is a client-side helper calculation, not an official university transcript or official GPA statement.</p>
    `;

    const firstYearBlock = primary.querySelector('.ayear_con') || primary.querySelector('table');
    if (firstYearBlock) primary.insertBefore(dashboard, firstYearBlock);
    else primary.appendChild(dashboard);

    dashboard.querySelector('#ucsc-gpa-estimate-button').addEventListener('click', estimateFutureGpa);
    return dashboard;
  };

  const getSelectedRows = () => window.__ucscGpaRows.filter((row) => (
    row.isCountable
    && row.checkbox
    && row.checkbox.checked
    && !row.checkbox.disabled
  ));

  function recalculateAndRender() {
    const selectedRows = getSelectedRows();
    const totals = selectedRows.reduce((acc, row) => {
      acc.credits += row.credits;
      acc.points += row.credits * row.calculationGradePoint;
      acc.courseCount += 1;
      return acc;
    }, { credits: 0, points: 0, courseCount: 0 });

    const gpa = totals.credits > 0 ? totals.points / totals.credits : NaN;

    setText('ucsc-gpa-overall', formatNumber(gpa));
    setText('ucsc-gpa-class', getClassName(gpa));
    setText('ucsc-gpa-credits', String(totals.credits));
    setText('ucsc-gpa-points', totals.points.toFixed(2));
    setText('ucsc-gpa-course-count', String(totals.courseCount));
    setText('ucsc-gpa-excluded-count', String(window.__ucscGpaRows.length - selectedRows.length));

    renderGroupedBreakdown('ucsc-gpa-year-body', selectedRows, (row) => row.academicYear);
    renderGroupedBreakdown('ucsc-gpa-semester-body', selectedRows, (row) => `${row.academicYear} / Sem ${row.semester}`);
    renderGradeDistribution(selectedRows);
    estimateFutureGpa(false);
  }

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  const renderGroupedBreakdown = (tbodyId, rows, getKey) => {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;

    const grouped = new Map();
    rows.forEach((row) => {
      const key = getKey(row);
      if (!grouped.has(key)) grouped.set(key, { credits: 0, points: 0 });
      const entry = grouped.get(key);
      entry.credits += row.credits;
      entry.points += row.credits * row.calculationGradePoint;
    });

    tbody.innerHTML = Array.from(grouped.entries()).map(([key, value]) => {
      const gpa = value.credits > 0 ? value.points / value.credits : NaN;
      return `<tr><td>${escapeHtml(key)}</td><td>${value.credits}</td><td>${formatNumber(gpa)}</td></tr>`;
    }).join('') || '<tr><td colspan="3">No included courses</td></tr>';
  };

  const renderGradeDistribution = (rows) => {
    const tbody = document.getElementById('ucsc-gpa-grade-body');
    if (!tbody) return;

    const grouped = new Map();
    rows.forEach((row) => {
      const key = row.calculationResult;
      if (!grouped.has(key)) grouped.set(key, { courses: 0, credits: 0 });
      const entry = grouped.get(key);
      entry.courses += 1;
      entry.credits += row.credits;
    });

    const order = Array.from(gradePointValue.keys());
    tbody.innerHTML = Array.from(grouped.entries())
      .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
      .map(([grade, value]) => `<tr><td>${escapeHtml(grade)}</td><td>${value.courses}</td><td>${value.credits}</td></tr>`)
      .join('') || '<tr><td colspan="3">No included courses</td></tr>';
  };

  function estimateFutureGpa(showInvalid = true) {
    const input = document.getElementById('ucsc-gpa-estimate-input');
    const output = document.getElementById('ucsc-gpa-estimate-result');
    if (!input || !output) return;

    const value = input.value.trim();
    if (!value) {
      output.textContent = '';
      return;
    }

    const selectedRows = getSelectedRows();
    let credits = selectedRows.reduce((sum, row) => sum + row.credits, 0);
    let points = selectedRows.reduce((sum, row) => sum + row.credits * row.calculationGradePoint, 0);

    const tokens = value.split(',').map((token) => token.trim()).filter(Boolean);
    const valid = tokens.every((token) => /^\d+(\.\d+)?:[A-Za-z][+-]?$/.test(token));
    if (!valid) {
      if (showInvalid) output.textContent = 'Invalid input. Use format like 2:A,3:B+,8:A-';
      return;
    }

    for (const token of tokens) {
      const [creditText, resultText] = token.split(':');
      const credit = Number(creditText);
      const grade = normalizeResult(resultText);
      const gradePoint = getGradePoint(grade);
      if (!Number.isFinite(credit) || gradePoint === undefined) {
        if (showInvalid) output.textContent = `Invalid grade: ${grade}`;
        return;
      }
      credits += credit;
      points += credit * gradePoint;
    }

    const expectedGpa = credits > 0 ? points / credits : NaN;
    output.textContent = `Expected GPA: ${formatNumber(expectedGpa)}`;
  }

  const escapeHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const initialise = () => {
    if (document.getElementById(DASHBOARD_ID)) return;

    const primary = document.getElementById('primary');
    const tables = Array.from(document.querySelectorAll('#primary table, table')).filter(isResultsTable);
    if (!primary || !tables.length) return;

    fixPageLayout();
    injectStyles();

    const rows = collectCourseRows(tables);
    window.__ucscGpaRows = rows;

    renderDashboardShell(primary);
    ensureTableColumns(tables, rows);
    recalculateAndRender();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialise, { once: true });
  } else {
    initialise();
  }
})();
