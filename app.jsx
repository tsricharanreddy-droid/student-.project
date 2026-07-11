const { useState, useEffect } = React;

// --- Components ---

const Header = ({ theme, toggleTheme }) => (
  <header>
    <h1>Student Management</h1>
    <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  </header>
);

const DashboardStats = ({ students }) => {
  const total = students.length;
  const average = total > 0 ? (students.reduce((acc, curr) => acc + Number(curr.marks), 0) / total).toFixed(1) : 0;
  const passed = students.filter(s => Number(s.marks) >= 40).length;
  const passPercentage = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;

  return (
    <div className="stats-container">
      <div className="stat-card glass">
        <div className="stat-value">{total}</div>
        <div className="stat-label">Total Students</div>
      </div>
      <div className="stat-card glass">
        <div className="stat-value">{average}</div>
        <div className="stat-label">Average Marks</div>
      </div>
      <div className="stat-card glass">
        <div className="stat-value">{passPercentage}%</div>
        <div className="stat-label">Pass Rate</div>
      </div>
    </div>
  );
};

const StudentForm = ({ onAddStudent, existingRolls }) => {
  const [formData, setFormData] = useState({ roll: '', name: '', marks: '' });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.roll.trim()) newErrors.roll = 'Roll number is required';
    else if (existingRolls.includes(formData.roll.trim())) newErrors.roll = 'Roll number already exists';
    
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    
    const marksNum = Number(formData.marks);
    if (formData.marks === '' || isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      newErrors.marks = 'Marks must be between 0 and 100';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onAddStudent({
        id: Date.now().toString(),
        roll: formData.roll.trim(),
        name: formData.name.trim(),
        marks: Number(formData.marks)
      });
      setFormData({ roll: '', name: '', marks: '' });
      setErrors({});
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: null });
    }
  };

  return (
    <div className="form-section glass">
      <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>Add Student</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="roll">Roll Number</label>
          <input
            type="text"
            id="roll"
            name="roll"
            value={formData.roll}
            onChange={handleChange}
            placeholder="e.g. CS101"
          />
          {errors.roll && <div className="error-msg">{errors.roll}</div>}
        </div>
        
        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Jane Doe"
          />
          {errors.name && <div className="error-msg">{errors.name}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="marks">Marks (0-100)</label>
          <input
            type="number"
            id="marks"
            name="marks"
            value={formData.marks}
            onChange={handleChange}
            placeholder="e.g. 85"
          />
          {errors.marks && <div className="error-msg">{errors.marks}</div>}
        </div>

        <button type="submit" className="btn-primary">Add Student Record</button>
      </form>
    </div>
  );
};

const StudentCard = ({ student, onDelete }) => {
  const isPass = student.marks >= 40;
  return (
    <div className={`student-card glass ${isPass ? 'pass' : 'fail'}`}>
      <div className="student-header">
        <div>
          <div className="student-name">{student.name}</div>
          <div className="student-roll">Roll: {student.roll}</div>
        </div>
        <button className="btn-delete" onClick={() => onDelete(student.id)} title="Delete Record">
          ✕
        </button>
      </div>
      
      <div className="student-marks">{student.marks}/100</div>
      <div className={`status-badge ${isPass ? 'status-pass' : 'status-fail'}`}>
        {isPass ? 'Passed' : 'Failed'}
      </div>
    </div>
  );
};

const StudentList = ({ students, onDelete }) => {
  if (students.length === 0) {
    return <div className="empty-state glass">No students added yet. Add one to see them here!</div>;
  }

  return (
    <div className="students-grid">
      {students.map(student => (
        <StudentCard key={student.id} student={student} onDelete={onDelete} />
      ))}
    </div>
  );
};

// --- Main App Component ---

const App = () => {
  // Try to load state from localStorage if available, otherwise defaults
  const [students, setStudents] = useState(() => {
    try {
      const saved = localStorage.getItem('student-records');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('app-theme') || 'light';
    } catch {
      return 'light';
    }
  });

  // Effect to update body class and localStorage for theme
  useEffect(() => {
    document.body.className = theme === 'dark' ? 'dark-mode' : 'light-mode';
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  // Effect to save students to localStorage
  useEffect(() => {
    localStorage.setItem('student-records', JSON.stringify(students));
  }, [students]);

  const handleAddStudent = (student) => {
    setStudents(prev => [student, ...prev]);
  };

  const handleDeleteStudent = (id) => {
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const existingRolls = students.map(s => s.roll);

  return (
    <div className="container">
      <Header theme={theme} toggleTheme={toggleTheme} />
      <DashboardStats students={students} />
      
      <div className="main-grid">
        <StudentForm onAddStudent={handleAddStudent} existingRolls={existingRolls} />
        <div>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>Student Records</h2>
          <StudentList students={students} onDelete={handleDeleteStudent} />
        </div>
      </div>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
