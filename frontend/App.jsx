import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api'; // OR your IP for mobile access

function App() {
  const [view, setView] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseForm, setCourseForm] = useState({ title: '', description: '', lessons: [] });

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      setView('courses');
    }
  }, []);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const register = async () => {
    await axios.post(`${API}/register`, form);
    alert('Registered! Now login.');
    setView('login');
  };

  const login = async () => {
    const res = await axios.post(`${API}/login`, form);
    setToken(res.data.token);
    setUser(res.data.user);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    setView('courses');
  };

  const fetchCourses = async () => {
    const res = await axios.get(`${API}/courses`);
    setCourses(res.data);
  };

  useEffect(() => {
    if (view === 'courses') fetchCourses();
  }, [view]);

  const addCourse = async () => {
    const lessonsArray = courseForm.lessons.split(',').map(title => ({ title, content: '' }));
    await axios.post(`${API}/courses`, { ...courseForm, lessons: lessonsArray }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setCourseForm({ title: '', description: '', lessons: '' });
    fetchCourses();
  };

  const deleteCourse = async (id) => {
    await axios.delete(`${API}/courses/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    fetchCourses();
  };

  return (
    <div style={{ padding: 30, fontFamily: 'Arial' }}>
      <h1>📚 EduPro</h1>

      {view === 'login' && (
        <div>
          <h2>Login</h2>
          <input name="email" placeholder="Email" onChange={handleChange} /><br />
          <input name="password" type="password" placeholder="Password" onChange={handleChange} /><br />
          <button onClick={login}>Login</button>
          <p>Don't have an account? <span style={{ color: 'blue', cursor: 'pointer' }} onClick={() => setView('register')}>Register</span></p>
        </div>
      )}

      {view === 'register' && (
        <div>
          <h2>Register</h2>
          <input name="name" placeholder="Name" onChange={handleChange} /><br />
          <input name="email" placeholder="Email" onChange={handleChange} /><br />
          <input name="password" type="password" placeholder="Password" onChange={handleChange} /><br />
          <select name="role" onChange={handleChange}>
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
          </select><br />
          <button onClick={register}>Register</button>
          <p>Already have an account? <span style={{ color: 'blue', cursor: 'pointer' }} onClick={() => setView('login')}>Login</span></p>
        </div>
      )}

      {view === 'courses' && (
        <div>
          <h2>Welcome, {user?.name} ({user?.role})</h2>
          <button onClick={() => {
            setToken('');
            setUser(null);
            localStorage.clear();
            setView('login');
          }}>Logout</button>

          <h3>All Courses</h3>
          {courses.map(course => (
            <div key={course._id} style={{ border: '1px solid #ccc', padding: 10, marginBottom: 10 }}>
              <h4>{course.title}</h4>
              <p>{course.description}</p>
              <small>Instructor: {course.instructor?.name}</small><br />
              {user?.role === 'instructor' && user.id === course.instructor?._id && (
                <button onClick={() => deleteCourse(course._id)}>Delete</button>
              )}
            </div>
          ))}

          {user?.role === 'instructor' && (
            <div>
              <h3>Add New Course</h3>
              <input placeholder="Title" onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} /><br />
              <input placeholder="Description" onChange={e => setCourseForm({ ...courseForm, description: e.target.value })} /><br />
              <input placeholder="Lessons (comma-separated)" onChange={e => setCourseForm({ ...courseForm, lessons: e.target.value })} /><br />
              <button onClick={addCourse}>Add Course</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
