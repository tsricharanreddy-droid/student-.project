const { useState, useMemo, useCallback, useEffect, useRef } = React;

/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */

const AVATAR_COLORS = [
  'linear-gradient(135deg, #6c5ce7, #a29bfe)',
  'linear-gradient(135deg, #00cec9, #55efc4)',
  'linear-gradient(135deg, #e17055, #fab1a0)',
  'linear-gradient(135deg, #fdcb6e, #f39c12)',
  'linear-gradient(135deg, #74b9ff, #0984e3)',
  'linear-gradient(135deg, #fd79a8, #e84393)',
  'linear-gradient(135deg, #00b894, #2ed573)',
  'linear-gradient(135deg, #636e72, #2d3436)',
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function getGrade(marks) {
  if (marks >= 90) return 'A';
  if (marks >= 75) return 'B';
  if (marks >= 60) return 'C';
  if (marks >= 40) return 'D';
  return 'F';
}

function getMarksColor(marks) {
  if (marks >= 90) return 'var(--success)';
  if (marks >= 75) return 'var(--info)';
  if (marks >= 60) return '#e67e22';
  if (marks >= 40) return 'var(--warning)';
  return 'var(--danger)';
}

/* ============================================================
   TOAST COMPONENT — notification system
   ============================================================ */

function Toast({ toasts, removeToast }) {
  return (
    <div className="toast-container" id="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type} ${t.exiting ? 'exit' : ''}`}>
          <span className="toast-icon">{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   DELETE CONFIRMATION MODAL
   ============================================================ */

function DeleteModal({ student, onConfirm, onCancel }) {
  if (!student) return null;
  return (
    <div className="modal-overlay" id="delete-modal" onClick={onCancel}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-icon">🗑️</div>
        <h3 className="modal-title">Delete Student Record?</h3>
        <p className="modal-desc">
          Are you sure you want to delete <strong>{student.name}</strong> (Roll #{student.roll})?
          This action cannot be undone.
        </p>
        <div className="modal-actions">
          <button className="btn btn-cancel" id="btn-cancel-delete" onClick={onCancel}>Cancel</button>
          <button className="btn btn-delete-confirm" id="btn-confirm-delete" onClick={() => onConfirm(student.id)}>Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   STATS BAR — dashboard statistics
   ============================================================ */

function StatsBar({ students }) {
  const stats = useMemo(() => {
    const total = students.length;
    if (total === 0) return { total: 0, pass: 0, fail: 0, avg: 0, top: 0, passRate: 0 };
    const pass = students.filter(s => Number(s.marks) >= 40).length;
    const fail = total - pass;
    const avg = (students.reduce((acc, s) => acc + Number(s.marks), 0) / total).toFixed(1);
    const top = Math.max(...students.map(s => Number(s.marks)));
    const passRate = ((pass / total) * 100).toFixed(0);
    return { total, pass, fail, avg, top, passRate };
  }, [students]);

  return (
    <div className="stats-bar" id="stats-bar">
      <div className="stat-card total">
        <div className="stat-icon">🎓</div>
        <div className="stat-info">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total Students</span>
        </div>
      </div>
      <div className="stat-card pass">
        <div className="stat-icon">✅</div>
        <div className="stat-info">
          <span className="stat-value">{stats.pass}</span>
          <span className="stat-label">Passed ({stats.passRate}%)</span>
        </div>
      </div>
      <div className="stat-card fail">
        <div className="stat-icon">❌</div>
        <div className="stat-info">
          <span className="stat-value">{stats.fail}</span>
          <span className="stat-label">Failed</span>
        </div>
      </div>
      <div className="stat-card avg">
        <div className="stat-icon">📊</div>
        <div className="stat-info">
          <span className="stat-value">{stats.avg || '—'}</span>
          <span className="stat-label">Average Marks</span>
        </div>
      </div>
      <div className="stat-card top">
        <div className="stat-icon">🏆</div>
        <div className="stat-info">
          <span className="stat-value">{stats.top || '—'}</span>
          <span className="stat-label">Highest Score</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   STUDENT FORM — add new students
   ============================================================ */

function StudentForm({ onAdd, existingRolls }) {
  const [form, setForm] = useState({ roll: '', name: '', marks: '' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const rollRef = useRef(null);

  function validate(data) {
    const errs = {};
    if (!data.roll.trim()) errs.roll = 'Roll number is required';
    else if (!/^\d+$/.test(data.roll.trim())) errs.roll = 'Must be a number';
    else if (existingRolls.includes(data.roll.trim())) errs.roll = 'Roll number already exists';

    if (!data.name.trim()) errs.name = 'Student name is required';
    else if (data.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    else if (!/^[a-zA-Z\s.'-]+$/.test(data.name.trim())) errs.name = 'Name can only contain letters and spaces';

    if (data.marks === '') errs.marks = 'Marks are required';
    else if (isNaN(data.marks) || Number(data.marks) < 0 || Number(data.marks) > 100) errs.marks = 'Marks must be 0-100';
    else if (!Number.isInteger(Number(data.marks))) errs.marks = 'Marks must be a whole number';

    return errs;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (touched[name]) {
      const newErrors = validate({ ...form, [name]: value });
      setErrors(prev => ({ ...prev, [name]: newErrors[name] || '' }));
    }
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    const newErrors = validate(form);
    setErrors(prev => ({ ...prev, [name]: newErrors[name] || '' }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setTouched({ roll: true, name: true, marks: true });
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onAdd({
      id: Date.now() + Math.random(),
      roll: form.roll.trim(),
      name: form.name.trim(),
      marks: form.marks.trim(),
    });
    setForm({ roll: '', name: '', marks: '' });
    setTouched({});
    setErrors({});
    rollRef.current?.focus();
  }

  return (
    <div className="form-panel" id="add-student-form">
      <div className="panel-header">
        <div className="panel-icon">➕</div>
        <div>
          <div className="panel-title">Add Student</div>
          <div className="panel-desc">Enter student details below</div>
        </div>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label className="form-label" htmlFor="input-roll">Roll Number</label>
          <input
            ref={rollRef}
            className={`form-input ${errors.roll && touched.roll ? 'error' : ''}`}
            id="input-roll"
            name="roll"
            type="text"
            placeholder="e.g. 101"
            value={form.roll}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="off"
          />
          {errors.roll && touched.roll && <div className="error-text">⚠ {errors.roll}</div>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="input-name">Student Name</label>
          <input
            className={`form-input ${errors.name && touched.name ? 'error' : ''}`}
            id="input-name"
            name="name"
            type="text"
            placeholder="e.g. Charan Reddy"
            value={form.name}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="off"
          />
          {errors.name && touched.name && <div className="error-text">⚠ {errors.name}</div>}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="input-marks">Marks (0-100)</label>
          <input
            className={`form-input ${errors.marks && touched.marks ? 'error' : ''}`}
            id="input-marks"
            name="marks"
            type="number"
            min="0"
            max="100"
            placeholder="e.g. 85"
            value={form.marks}
            onChange={handleChange}
            onBlur={handleBlur}
          />
          {errors.marks && touched.marks && <div className="error-text">⚠ {errors.marks}</div>}
        </div>
        <button type="submit" className="btn btn-primary" id="btn-add-student">
          <span>🎓</span> Add Student
        </button>
      </form>
    </div>
  );
}

/* ============================================================
   STUDENT TABLE ROW — editable row
   ============================================================ */

function StudentTableRow({ student, onDelete, onEdit, editingId, onSaveEdit, onCancelEdit, editForm, setEditForm }) {
  const marks = Number(student.marks);
  const grade = getGrade(marks);
  const pass = marks >= 40;
  const isEditing = editingId === student.id;

  return (
    <tr>
      <td>
        <span className="roll-badge">{isEditing ?
          <input className="edit-input" style={{ width: '60px' }} value={editForm.roll} onChange={e => setEditForm(p => ({ ...p, roll: e.target.value }))} /> :
          student.roll}
        </span>
      </td>
      <td>
        <div className="student-name-cell">
          <div className="student-avatar" style={{ background: getAvatarColor(student.name) }}>
            {getInitials(student.name)}
          </div>
          {isEditing ?
            <input className="edit-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /> :
            <span className="student-name">{student.name}</span>
          }
        </div>
      </td>
      <td>
        <div className="marks-display">
          {isEditing ?
            <input className="edit-input" type="number" style={{ width: '70px' }} min="0" max="100" value={editForm.marks} onChange={e => setEditForm(p => ({ ...p, marks: e.target.value }))} /> :
            <>
              <span className="marks-value" style={{ color: getMarksColor(marks) }}>{marks}</span>
              <div className="marks-bar-container">
                <div className="marks-bar" style={{ width: `${marks}%`, background: getMarksColor(marks) }} />
              </div>
            </>
          }
        </div>
      </td>
      <td><span className={`grade-badge grade-${grade}`}>{grade}</span></td>
      <td>
        <span className={`status-badge ${pass ? 'status-pass' : 'status-fail'}`}>
          <span className="status-dot" />
          {pass ? 'Pass' : 'Fail'}
        </span>
      </td>
      <td>
        <div className="action-btns">
          {isEditing ? (
            <>
              <button className="btn btn-save" title="Save" onClick={onSaveEdit}>💾</button>
              <button className="btn btn-secondary" title="Cancel" onClick={onCancelEdit}>✖</button>
            </>
          ) : (
            <>
              <button className="btn btn-edit" title="Edit" onClick={() => onEdit(student)}>✏️</button>
              <button className="btn btn-danger" title="Delete" onClick={() => onDelete(student)}>🗑️</button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

/* ============================================================
   STUDENT CARD — card view item
   ============================================================ */

function StudentCard({ student, onDelete, onEdit, editingId, onSaveEdit, onCancelEdit, editForm, setEditForm }) {
  const marks = Number(student.marks);
  const grade = getGrade(marks);
  const pass = marks >= 40;
  const isEditing = editingId === student.id;

  return (
    <div className={`student-card ${pass ? 'pass' : 'fail'}`}>
      <div className="card-header">
        <div className="card-student-info">
          <div className="card-avatar" style={{ background: getAvatarColor(student.name) }}>
            {getInitials(student.name)}
          </div>
          <div>
            {isEditing ?
              <input className="edit-input" value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} /> :
              <div className="card-student-name">{student.name}</div>
            }
            <div className="card-roll">Roll #{isEditing ?
              <input className="edit-input" style={{ width: '60px', display: 'inline' }} value={editForm.roll} onChange={e => setEditForm(p => ({ ...p, roll: e.target.value }))} /> :
              student.roll}
            </div>
          </div>
        </div>
        <span className={`status-badge ${pass ? 'status-pass' : 'status-fail'}`}>
          <span className="status-dot" />
          {pass ? 'Pass' : 'Fail'}
        </span>
      </div>
      <div className="card-body">
        <div className="card-stat">
          <div className="card-stat-label">Marks</div>
          <div className="card-stat-value" style={{ color: getMarksColor(marks) }}>
            {isEditing ?
              <input className="edit-input" type="number" min="0" max="100" value={editForm.marks} onChange={e => setEditForm(p => ({ ...p, marks: e.target.value }))} /> :
              marks
            }
          </div>
        </div>
        <div className="card-stat">
          <div className="card-stat-label">Grade</div>
          <div className="card-stat-value"><span className={`grade-badge grade-${grade}`}>{grade}</span></div>
        </div>
      </div>
      <div className="card-progress">
        <div className="progress-header">
          <span className="progress-label">Score</span>
          <span className="progress-value" style={{ color: getMarksColor(marks) }}>{marks}%</span>
        </div>
        <div className="progress-bar-outer">
          <div className="progress-bar-inner" style={{ width: `${marks}%`, background: getMarksColor(marks) }} />
        </div>
      </div>
      <div className="card-footer">
        {isEditing ? (
          <div className="action-btns">
            <button className="btn btn-save" onClick={onSaveEdit}>💾 Save</button>
            <button className="btn btn-secondary" onClick={onCancelEdit}>✖ Cancel</button>
          </div>
        ) : (
          <div className="action-btns">
            <button className="btn btn-edit" onClick={() => onEdit(student)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => onDelete(student)}>🗑️ Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   DONUT CHART — pass/fail percentage ring
   ============================================================ */

function DonutChart({ passCount, failCount }) {
  const total = passCount + failCount;
  const passPercent = total > 0 ? ((passCount / total) * 100).toFixed(1) : 0;
  const failPercent = total > 0 ? ((failCount / total) * 100).toFixed(1) : 0;
  const circumference = 2 * Math.PI * 52;
  const passOffset = total > 0 ? circumference - (circumference * passCount) / total : circumference;

  return (
    <div className="donut-chart">
      <div className="donut-ring">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle className="donut-track" cx="60" cy="60" r="52" />
          <circle className="donut-pass" cx="60" cy="60" r="52"
            strokeDasharray={circumference}
            strokeDashoffset={passOffset} />
        </svg>
        <div className="donut-center">
          <div className="donut-percent">{passPercent}%</div>
          <div className="donut-label-small">Pass Rate</div>
        </div>
      </div>
      <div className="donut-legend">
        <div className="legend-item">
          <span className="legend-dot pass" />
          <span>Passed</span>
          <span className="legend-value">{passCount} ({passPercent}%)</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot fail" />
          <span>Failed</span>
          <span className="legend-value">{failCount} ({failPercent}%)</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   ANALYSIS SECTION — grade distribution + top students
   ============================================================ */

function AnalysisSection({ students }) {
  if (students.length === 0) return null;

  const gradeData = useMemo(() => {
    const grades = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    students.forEach(s => { grades[getGrade(Number(s.marks))]++; });
    const max = Math.max(...Object.values(grades), 1);
    const gradeColors = {
      A: 'var(--success)', B: 'var(--info)', C: '#e67e22', D: 'var(--warning)', F: 'var(--danger)'
    };
    return Object.entries(grades).map(([g, count]) => ({
      grade: g, count, pct: ((count / max) * 100).toFixed(0), color: gradeColors[g]
    }));
  }, [students]);

  const topStudents = useMemo(() => {
    return [...students]
      .sort((a, b) => Number(b.marks) - Number(a.marks))
      .slice(0, 5);
  }, [students]);

  const passCount = students.filter(s => Number(s.marks) >= 40).length;
  const failCount = students.length - passCount;

  return (
    <div className="analysis-section" id="analysis-section">
      <div className="analysis-grid">
        {/* Pass/Fail Chart */}
        <div className="analysis-card">
          <div className="analysis-card-title">📈 Pass / Fail Analysis</div>
          <DonutChart passCount={passCount} failCount={failCount} />
        </div>

        {/* Grade Distribution */}
        <div className="analysis-card">
          <div className="analysis-card-title">📊 Grade Distribution</div>
          <div className="grade-distribution">
            {gradeData.map(g => (
              <div className="grade-bar-row" key={g.grade}>
                <span className="grade-bar-label">
                  <span className={`grade-badge grade-${g.grade}`}>{g.grade}</span>
                </span>
                <div className="grade-bar-track">
                  <div className="grade-bar-fill" style={{ width: `${g.pct}%`, background: g.color }}>
                    {g.count > 0 ? '' : ''}
                  </div>
                </div>
                <span className="grade-bar-count">{g.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Students */}
        <div className="analysis-card">
          <div className="analysis-card-title">🏅 Top Performers</div>
          <div className="top-students-list">
            {topStudents.map((s, i) => (
              <div className="top-student-row" key={s.id}>
                <div className={`rank-badge ${i < 3 ? `rank-${i + 1}` : 'rank-other'}`}>{i + 1}</div>
                <div className="student-avatar" style={{ background: getAvatarColor(s.name), width: 30, height: 30, fontSize: '0.7rem', borderRadius: 6 }}>
                  {getInitials(s.name)}
                </div>
                <span className="top-student-name">{s.name}</span>
                <span className="top-student-marks">{s.marks}/100</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   STUDENTS PANEL — list/table/card with search & sort
   ============================================================ */

function StudentsPanel({ students, onDelete, onUpdate }) {
  const [view, setView] = useState('table');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('roll-asc');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ roll: '', name: '', marks: '' });

  const filteredStudents = useMemo(() => {
    let list = students.filter(s =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.roll.includes(search) ||
      getGrade(Number(s.marks)).toLowerCase() === search.toLowerCase()
    );
    const [key, dir] = sort.split('-');
    list.sort((a, b) => {
      let va, vb;
      if (key === 'marks') { va = Number(a.marks); vb = Number(b.marks); }
      else if (key === 'name') { va = a.name.toLowerCase(); vb = b.name.toLowerCase(); }
      else { va = Number(a.roll); vb = Number(b.roll); }
      if (va < vb) return dir === 'asc' ? -1 : 1;
      if (va > vb) return dir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [students, search, sort]);

  function startEdit(student) {
    setEditingId(student.id);
    setEditForm({ roll: student.roll, name: student.name, marks: student.marks });
  }

  function saveEdit() {
    if (!editForm.roll.trim() || !editForm.name.trim() || editForm.marks === '') return;
    if (isNaN(editForm.marks) || Number(editForm.marks) < 0 || Number(editForm.marks) > 100) return;
    onUpdate(editingId, { roll: editForm.roll.trim(), name: editForm.name.trim(), marks: editForm.marks.trim() });
    setEditingId(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  function exportCSV() {
    const headers = ['Roll Number', 'Name', 'Marks', 'Grade', 'Status'];
    const rows = students.map(s => [s.roll, s.name, s.marks, getGrade(Number(s.marks)), Number(s.marks) >= 40 ? 'Pass' : 'Fail']);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'students.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="students-panel" id="students-panel">
      <div className="panel-header">
        <div className="panel-icon">📋</div>
        <div>
          <div className="panel-title">Student Records</div>
          <div className="panel-desc">{filteredStudents.length} of {students.length} student{students.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {students.length > 0 && (
        <div className="panel-toolbar">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              id="search-students"
              placeholder="Search by name, roll, or grade..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="sort-select" id="sort-students" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="roll-asc">Roll ↑</option>
            <option value="roll-desc">Roll ↓</option>
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
            <option value="marks-desc">Marks ↓</option>
            <option value="marks-asc">Marks ↑</option>
          </select>
          <div className="view-toggles">
            <button className={`btn btn-secondary ${view === 'table' ? 'active' : ''}`} id="btn-table-view" onClick={() => setView('table')}>📋</button>
            <button className={`btn btn-secondary ${view === 'card' ? 'active' : ''}`} id="btn-card-view" onClick={() => setView('card')}>🃏</button>
          </div>
          <button className="btn btn-export" id="btn-export" onClick={exportCSV}>📥 Export CSV</button>
        </div>
      )}

      {/* Conditional Rendering: Empty state vs student records */}
      {filteredStudents.length === 0 ? (
        <div className="empty-state" id="empty-state">
          <div className="empty-icon">{students.length === 0 ? '🎓' : '🔍'}</div>
          <div className="empty-title">
            {students.length === 0 ? 'No Students Yet' : 'No Results Found'}
          </div>
          <div className="empty-desc">
            {students.length === 0
              ? 'Start by adding your first student using the form on the left. Their records will appear here.'
              : `No students match "${search}". Try a different search term.`}
          </div>
        </div>
      ) : view === 'table' ? (
        <div style={{ overflowX: 'auto' }}>
          <table className="students-table" id="students-table">
            <thead>
              <tr>
                <th>Roll #</th>
                <th>Name</th>
                <th>Marks</th>
                <th>Grade</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(s => (
                <StudentTableRow
                  key={s.id}
                  student={s}
                  onDelete={setDeleteTarget}
                  onEdit={startEdit}
                  editingId={editingId}
                  onSaveEdit={saveEdit}
                  onCancelEdit={cancelEdit}
                  editForm={editForm}
                  setEditForm={setEditForm}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="students-grid" id="students-grid">
          {filteredStudents.map(s => (
            <StudentCard
              key={s.id}
              student={s}
              onDelete={setDeleteTarget}
              onEdit={startEdit}
              editingId={editingId}
              onSaveEdit={saveEdit}
              onCancelEdit={cancelEdit}
              editForm={editForm}
              setEditForm={setEditForm}
            />
          ))}
        </div>
      )}

      <DeleteModal
        student={deleteTarget}
        onConfirm={(id) => { onDelete(id); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* ============================================================
   APP — main application root
   ============================================================ */

function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('sms-theme');
    return saved || 'light';
  });
  const [students, setStudents] = useState(() => {
    try {
      const saved = localStorage.getItem('sms-students');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [toasts, setToasts] = useState([]);

  // Persist theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sms-theme', theme);
  }, [theme]);

  // Persist students
  useEffect(() => {
    localStorage.setItem('sms-students', JSON.stringify(students));
  }, [students]);

  // Toast helper
  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, exiting: false }]);
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 300);
    }, 3000);
  }, []);

  function addStudent(student) {
    setStudents(prev => [...prev, student]);
    showToast(`${student.name} added successfully!`, 'success');
  }

  function deleteStudent(id) {
    const student = students.find(s => s.id === id);
    setStudents(prev => prev.filter(s => s.id !== id));
    showToast(`${student?.name || 'Student'} removed`, 'error');
  }

  function updateStudent(id, updates) {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    showToast(`${updates.name} updated successfully!`, 'info');
  }

  const existingRolls = useMemo(() => students.map(s => s.roll), [students]);

  return (
    <>
      {/* Animated background blobs */}
      <div className="bg-blobs">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      <div className="app-container">
        {/* Header */}
        <header className="app-header" id="app-header">
          <div className="header-brand">
            <div className="header-logo">🎓</div>
            <div>
              <h1 className="header-title">Student Management System</h1>
              <div className="header-subtitle">Track • Analyze • Excel</div>
            </div>
          </div>
          <div className="header-actions">
            <button
              className="theme-toggle"
              id="btn-theme-toggle"
              onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </header>

        {/* Stats Dashboard */}
        <StatsBar students={students} />

        {/* Main Content: Form + Student Records */}
        <div className="main-layout">
          <StudentForm onAdd={addStudent} existingRolls={existingRolls} />
          <StudentsPanel students={students} onDelete={deleteStudent} onUpdate={updateStudent} />
        </div>

        {/* Analysis Section */}
        <AnalysisSection students={students} />

        {/* Footer */}
        <footer className="app-footer">
          <p>Student Management System © 2026 — Built with <span className="footer-heart">❤</span> and React</p>
        </footer>
      </div>

      {/* Toast Notifications */}
      <Toast toasts={toasts} />
    </>
  );
}

/* ---- Mount Application ---- */
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
