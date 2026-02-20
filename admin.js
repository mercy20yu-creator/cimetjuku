document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin JS loaded');
    
    const API_BASE = 'http://localhost:5000/api';
    
    let students = [];
    let subjects = [];
    let questions = [];
    let codes = [];
    let results = [];
    let backendAvailable = false;
    let syncQueue = [];
    
    const preCodes = [
        'EXAM2025A', 'K8LQW2Z9', 'MNRB7TXC', 'P2VJ9KEL', 'QZ5HSR3N', 'TXYB6WQJ', 'L3MNO8PV', 'G7RTS2KX', 'B9QWERTY', 'ZXCVBNM1',
        'ASDFGHJ2', 'QWERTYU3', 'POIUYTRE', 'LKJHGFDS', 'MNBVCXZ1', 'QAZXSWED', 'CVFRTGBN', 'HYKLUOIP', 'JEDCRFVT', 'GBNHYJUM',
        'KIOLPZXD', 'Q1W2E3R4', 'T5Y6U7I8', 'O9P0LKMN', 'BVCXZSDF', 'GHJKLQAZ', 'WSXEDCRF', 'VTGBYHNU', 'JMKIOLP9', 'N8B7V6C5',
        'X4Z3A2S1', 'DGFHJKLM', 'QAZWSXED', 'CRFVTGBY', 'HNUJMIKO', 'LPPOIUYT', 'R5E4W3Q2', 'Z1X2C3V4', 'B5N6M7A8', 'S9D8F7G6',
        'H5J4K3L2', 'QWERTY12', 'ASDFGH34', 'ZXCVBN56', 'POIUYT78', 'LKJHGF90', 'MNBVCX12', 'QAZXSW34', 'EDCRFV56', 'TGBYHN78',
        'UJMIKO90', 'LPOKMIJN', 'BHYGVTFD', 'RDCESWAX', 'ZSEXDRCT', 'FVTGBYHN', 'UJMIKOLP', 'Q1W2E3R4', 'T5Y6U7I8', 'O9P0A1S2',
        'D3F4G5H6', 'J7K8L9Z0', 'X1C2V3B4', 'N5M6Q7W8', 'E9R0T1Y2', 'U3I4O5P6', 'A7S8D9F0', 'G1H2J3K4', 'L5Z6X7C8'
    ];

    function loadFromLocalStorage() {
        const storedStudents = localStorage.getItem('students');
        students = storedStudents ? JSON.parse(storedStudents) : [];
        
        const storedSubjects = localStorage.getItem('subjects');
        subjects = storedSubjects ? JSON.parse(storedSubjects) : [
            { _id: '1', name: 'Mathematics', duration: 2, questions: 50 },
            { _id: '2', name: 'Science', duration: 2, questions: 50 },
            { _id: '3', name: 'Art', duration: 2, questions: 50 },
            { _id: '4', name: 'Commercial', duration: 2, questions: 50 }
        ];
        
        const storedQuestions = localStorage.getItem('questions');
        questions = storedQuestions ? JSON.parse(storedQuestions) : [];
        
        const storedCodes = localStorage.getItem('codes');
        codes = storedCodes ? JSON.parse(storedCodes) : [];
        
        const storedResults = localStorage.getItem('results');
        results = storedResults ? JSON.parse(storedResults) : [];
        
        const storedSyncQueue = localStorage.getItem('syncQueue');
        syncQueue = storedSyncQueue ? JSON.parse(storedSyncQueue) : [];
        
        if (codes.length === 0) {
            preCodes.forEach(codeStr => {
                codes.push({ 
                    _id: Date.now() + Math.random().toString(), 
                    code: codeStr, 
                    subjects: ['Mathematics'], 
                    maxStudents: 1, 
                    duration: 60, 
                    used: 0 
                });
            });
            saveToLocalStorage();
        }
        
        if (subjects.length === 0) {
            subjects = [
                { _id: '1', name: 'Mathematics', duration: 2, questions: 50 },
                { _id: '2', name: 'Science', duration: 2, questions: 50 },
                { _id: '3', name: 'Art', duration: 2, questions: 50 },
                { _id: '4', name: 'Commercial', duration: 2, questions: 50 }
            ];
            saveToLocalStorage();
        }
        
        console.log('Loaded from localStorage:', {
            students: students.length,
            subjects: subjects.length,
            questions: questions.length,
            codes: codes.length,
            results: results.length
        });
    }

    function saveToLocalStorage() {
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('subjects', JSON.stringify(subjects));
        localStorage.setItem('questions', JSON.stringify(questions));
        localStorage.setItem('codes', JSON.stringify(codes));
        localStorage.setItem('results', JSON.stringify(results));
        localStorage.setItem('syncQueue', JSON.stringify(syncQueue));
        console.log('Saved to localStorage');
    }

    async function fetchFromBackend() {
        try {
            const response = await fetch(`${API_BASE}/health`, { 
                method: 'GET',
                timeout: 5000 
            });
            
            if (response.ok) {
                const data = await response.json();
                backendAvailable = data.status === 'connected';
                
                if (backendAvailable) {
                    await fetchAllFromBackend();
                    console.log('Backend available, data synced');
                }
            }
        } catch (err) {
            console.log('Backend not available, using localStorage:', err.message);
            backendAvailable = false;
            // Always load from localStorage when backend is not available
            loadFromLocalStorage();
        }
        
        return backendAvailable;
    }

    async function fetchAllFromBackend() {
        try {
            const [studentsRes, subjectsRes, questionsRes, codesRes, resultsRes] = await Promise.all([
                fetch(`${API_BASE}/students`),
                fetch(`${API_BASE}/subjects`),
                fetch(`${API_BASE}/questions`),
                fetch(`${API_BASE}/codes`),
                fetch(`${API_BASE}/exams/results`)
            ]);
            
            if (studentsRes.ok) students = await studentsRes.json();
            if (subjectsRes.ok) subjects = await subjectsRes.json();
            if (questionsRes.ok) questions = await questionsRes.json();
            if (codesRes.ok) codes = await codesRes.json();
            if (resultsRes.ok) results = await resultsRes.json();
            
            saveToLocalStorage();
        } catch (err) {
            console.log('Error fetching from backend:', err.message);
        }
    }

    function startBackendCheck() {
        setInterval(async () => {
            await fetchFromBackend();
            if (backendAvailable) {
                loadAllData();
            }
        }, 30000);
    }

    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', async function() {
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            if (email === 'cimetedu19@gmail.com' && password === 'Cimet@19global') {
                document.getElementById('login-form').style.display = 'none';
                document.getElementById('dashboard').style.display = 'block';
                
                loadFromLocalStorage();
                await fetchFromBackend();
                startBackendCheck();
                loadAllData();
            } else {
                alert('Invalid credentials');
            }
        });
    }

    const dashboard = document.getElementById('dashboard');
    if (dashboard && dashboard.style.display !== 'none') {
        loadFromLocalStorage();
        fetchFromBackend();
        startBackendCheck();
        loadAllData();
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            document.querySelectorAll('.tab-content').forEach(content => {
                content.style.display = 'none';
                content.classList.remove('fade-in');
            });
            const activeTab = document.getElementById(this.dataset.tab + '-tab');
            activeTab.style.display = 'block';
            setTimeout(() => activeTab.classList.add('fade-in'), 10);
        });
    });

    function loadAllData() {
        loadStudents();
        loadSubjects();
        loadQuestions();
        loadCodes();
        loadResults();
    }

    let editingQuestionId = null;

    // STUDENTS
    document.getElementById('add-student-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const name = document.getElementById('student-name').value;
        const email = document.getElementById('student-email').value;
        const status = document.getElementById('student-status').value;
        const payment = document.getElementById('student-payment').value;
        
        const studentData = { 
            name, 
            email, 
            status: status || 'pending', 
            payment: payment || 'pending',
            createdAt: Date.now()
        };
        
        studentData._id = Date.now().toString() + Math.random().toString().slice(2, 8);
        students.push(studentData);
        saveToLocalStorage();
        
        if (backendAvailable) {
            try {
                await fetch(`${API_BASE}/students`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(studentData)
                });
            } catch (err) {
                console.log('Backend sync failed, data saved locally');
            }
        }
        
        loadStudents();
        this.reset();
        showNotification('Student added successfully!');
    });

    function loadStudents() {
        document.getElementById('total-students').textContent = students.length;
        const tbody = document.querySelector('#students-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        students.forEach(student => {
            const row = `<tr>
                <td>${student.name}</td>
                <td>${student.email}</td>
                <td>${student.status || 'pending'}</td>
                <td>${student.payment || 'pending'}</td>
                <td>
                    <button onclick="approveStudent('${student._id}')">Approve</button>
                    <button onclick="declineStudent('${student._id}')">Decline</button>
                    <button onclick="verifyPayment('${student._id}')">Verify Pay</button>
                    <button onclick="deleteStudent('${student._id}')">Delete</button>
                </td>
            </tr>`;
            tbody.innerHTML += row;
        });
    }

    window.approveStudent = function(id) {
        const student = students.find(s => s._id === id);
        if (student) {
            student.status = 'approved';
            saveToLocalStorage();
            loadStudents();
            showNotification('Student approved!');
        }
    };

    window.declineStudent = function(id) {
        const student = students.find(s => s._id === id);
        if (student) {
            student.status = 'rejected';
            saveToLocalStorage();
            loadStudents();
            showNotification('Student declined!');
        }
    };

    window.verifyPayment = function(id) {
        const student = students.find(s => s._id === id);
        if (student) {
            student.payment = 'verified';
            saveToLocalStorage();
            loadStudents();
            showNotification('Payment verified!');
        }
    };

    window.deleteStudent = function(id) {
        if (confirm('Are you sure you want to delete this student?')) {
            students = students.filter(s => s._id !== id);
            saveToLocalStorage();
            loadStudents();
            showNotification('Student deleted!');
        }
    };

    // SUBJECTS
    document.getElementById('add-subject-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        let name = document.getElementById('subject-name').value.trim();
        if (!name) {
            name = document.getElementById('subject-dropdown').value;
        }
        if (!name) {
            alert('Please enter or select a subject name.');
            return;
        }
        const duration = parseInt(document.getElementById('subject-duration').value) || 2;
        const questionsCount = parseInt(document.getElementById('subject-questions').value) || 50;
        
        const subjectData = { 
            name, 
            duration, 
            questions: questionsCount,
            createdAt: Date.now()
        };
        
        subjectData._id = Date.now().toString() + Math.random().toString().slice(2, 8);
        subjects.push(subjectData);
        saveToLocalStorage();
        
        if (backendAvailable) {
            try {
                await fetch(`${API_BASE}/subjects`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(subjectData)
                });
            } catch (err) {
                console.log('Backend sync failed, data saved locally');
            }
        }
        
        loadSubjects();
        this.reset();
        showNotification('Subject added successfully!');
    });

    function loadSubjects() {
        const tbody = document.querySelector('#subjects-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        subjects.forEach(subject => {
            const row = `<tr>
                <td>${subject.name}</td>
                <td>${subject.duration || 2}h</td>
                <td>${subject.questions || 50}</td>
                <td><button onclick="deleteSubject('${subject._id}')">Delete</button></td>
            </tr>`;
            tbody.innerHTML += row;
        });
        updateSubjectOptions();
        loadSubjectCheckboxes();
    }

    window.deleteSubject = function(id) {
        if (confirm('Are you sure you want to delete this subject?')) {
            subjects = subjects.filter(s => s._id !== id);
            saveToLocalStorage();
            loadSubjects();
            showNotification('Subject deleted!');
        }
    };

    // QUESTIONS
    document.getElementById('add-question-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const questionText = document.getElementById('question-text').value;
        const options = [
            document.getElementById('option1').value,
            document.getElementById('option2').value,
            document.getElementById('option3').value,
            document.getElementById('option4').value
        ];
        const correct = parseInt(document.getElementById('correct-answer').value);
        const subject = document.getElementById('question-subject').value;

        if (!questionText || options.some(o => !o) || !subject) {
            alert('Please fill in all fields');
            return;
        }

        const questionData = { 
            question: questionText, 
            options, 
            correct, 
            subject,
            createdAt: Date.now()
        };

        questionData._id = Date.now().toString() + Math.random().toString().slice(2, 8);
        questions.push(questionData);
        saveToLocalStorage();
        
        if (backendAvailable) {
            try {
                await fetch(`${API_BASE}/questions`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(questionData)
                });
            } catch (err) {
                console.log('Backend sync failed, data saved locally');
            }
        }
        
        loadQuestions();
        this.reset();
        showNotification('Question added successfully!');
    });

    function loadQuestions() {
        const tbody = document.querySelector('#questions-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        const grouped = {};
        questions.forEach(q => {
            if (!grouped[q.subject]) grouped[q.subject] = [];
            grouped[q.subject].push(q);
        });
        
        Object.keys(grouped).forEach((subject, index) => {
            if (index > 0) {
                const barrier = `<tr><td colspan="6" style="border-top: 3px solid #007bff; height: 10px;"></td></tr>`;
                tbody.innerHTML += barrier;
            }
            let subjectNum = 1;
            grouped[subject].forEach(q => {
                const row = `<tr>
                    <td>${q.subject}</td>
                    <td>${subjectNum}.</td>
                    <td>${q.question}</td>
                    <td>${(q.options || []).join(', ')}</td>
                    <td>${(q.options || [])[q.correct] || ''}</td>
                    <td><button onclick="deleteQuestion('${q._id}')">Delete</button></td>
                </tr>`;
                tbody.innerHTML += row;
                subjectNum++;
            });
        });
        updateSubjectOptions();
    }

    window.deleteQuestion = function(id) {
        if (confirm('Are you sure you want to delete this question?')) {
            questions = questions.filter(q => q._id !== id);
            saveToLocalStorage();
            loadQuestions();
            showNotification('Question deleted!');
        }
    };

    // CODES
    let selectedSubjects = [];
    
    function generateUniqueCode() {
        let code;
        do {
            code = '';
            for (let i = 0; i < 9; i++) {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                code += chars.charAt(Math.floor(Math.random() * chars.length));
            }
        } while (codes.some(c => c.code === code));
        return code;
    }
    
    function loadSubjectCheckboxes() {
        const container = document.getElementById('subject-checkboxes');
        if (!container) return;
        container.innerHTML = '';
        subjects.forEach(subject => {
            const label = document.createElement('label');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = subject.name;
            checkbox.onchange = () => updateSelectedSubjects();
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(' ' + subject.name));
            container.appendChild(label);
            container.appendChild(document.createElement('br'));
        });
    }

    function updateSelectedSubjects() {
        selectedSubjects = Array.from(document.querySelectorAll('#subject-checkboxes input:checked')).map(cb => cb.value);
        document.getElementById('selected-count').textContent = selectedSubjects.length;
        document.getElementById('selected-subjects').textContent = selectedSubjects.join(', ');
    }

    document.getElementById('generate-code-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const duration = parseInt(document.getElementById('exam-duration').value);

        if (selectedSubjects.length === 0) {
            alert('Please select at least one subject.');
            return;
        }
        if (!duration || duration <= 0) {
            alert('Please enter a positive exam duration.');
            return;
        }

        const code = generateUniqueCode();
        const codeData = { 
            code, 
            subjects: selectedSubjects, 
            maxStudents: 1, 
            duration: duration, 
            used: 0,
            createdAt: Date.now()
        };
        
        codeData._id = Date.now().toString() + Math.random().toString().slice(2, 8);
        codes.push(codeData);
        saveToLocalStorage();
        
        if (backendAvailable) {
            try {
                await fetch(`${API_BASE}/codes`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(codeData)
                });
            } catch (err) {
                console.log('Backend sync failed, data saved locally');
            }
        }
        
        loadCodes();
        alert(`Code generated: ${code}\nSubjects: ${selectedSubjects.join(', ')}\nDuration: ${duration} minutes`);
        this.reset();
        selectedSubjects = [];
        document.querySelectorAll('#subject-checkboxes input').forEach(cb => cb.checked = false);
        document.getElementById('selected-count').textContent = '0';
        document.getElementById('selected-subjects').textContent = '';
        showNotification('Exam code generated!');
    });

    function loadCodes() {
        const tbody = document.querySelector('#codes-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        codes.forEach(code => {
            const row = `<tr>
                <td>${code.code}</td>
                <td>${code.subjects.join(', ')}</td>
                <td>${code.duration} min</td>
                <td>${code.used || 0}/${code.maxStudents}</td>
                <td>
                    <button onclick="accessExamLocally('${code.code}')">Access Exam</button>
                    <button onclick="deleteCode('${code._id}')" style="background-color: #dc3545; margin-left: 5px;">Delete</button>
                </td>
            </tr>`;
            tbody.innerHTML += row;
        });
    }

    window.accessExamLocally = function(code) {
        window.open(`exam.html?code=${code}`, '_blank');
    };

    window.deleteCode = function(id) {
        if (confirm('Are you sure you want to delete this code?')) {
            codes = codes.filter(c => c._id !== id);
            saveToLocalStorage();
            loadCodes();
            showNotification('Code deleted!');
        }
    };

    // RESULTS
    function loadResults() {
        const tbody = document.querySelector('#results-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        results.forEach(result => {
            const row = `<tr>
                <td>${result.student || result.name || 'Unknown'}</td>
                <td>${result.overallScore}%</td>
                <td>${result.breakdown || 'N/A'}</td>
            </tr>`;
            tbody.innerHTML += row;
        });
    }

    document.getElementById('export-csv-btn')?.addEventListener('click', function() {
        const csv = 'Student,Overall Score,Subject Breakdown\n' + results.map(r => `${r.student || 'Unknown'},${r.overallScore},${r.breakdown || 'N/A'}`).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'results.csv';
        a.click();
        showNotification('Results exported!');
    });

    // Delete All Results
    document.getElementById('delete-all-results-btn')?.addEventListener('click', function() {
        if (confirm('Are you sure you want to delete ALL results? This action cannot be undone.')) {
            results = [];
            saveToLocalStorage();
            loadResults();
            showNotification('All results deleted!');
        }
    });

    // Delete All Students
    document.getElementById('delete-all-students-btn')?.addEventListener('click', function() {
        if (confirm('Are you sure you want to delete ALL students? This action cannot be undone.')) {
            students = [];
            saveToLocalStorage();
            loadStudents();
            showNotification('All students deleted!');
        }
    });

    // Delete All Subjects
    document.getElementById('delete-all-subjects-btn')?.addEventListener('click', function() {
        if (confirm('Are you sure you want to delete ALL subjects? This action cannot be undone.')) {
            subjects = [];
            saveToLocalStorage();
            loadSubjects();
            showNotification('All subjects deleted!');
        }
    });

    // Delete All Questions
    document.getElementById('delete-all-questions-btn')?.addEventListener('click', function() {
        if (confirm('Are you sure you want to delete ALL questions? This action cannot be undone.')) {
            questions = [];
            saveToLocalStorage();
            loadQuestions();
            showNotification('All questions deleted!');
        }
    });

    // Delete All Codes
    document.getElementById('delete-all-codes-btn')?.addEventListener('click', function() {
        if (confirm('Are you sure you want to delete ALL exam codes? This action cannot be undone.')) {
            codes = [];
            saveToLocalStorage();
            loadCodes();
            showNotification('All codes deleted!');
        }
    });

    function updateSubjectOptions() {
        const selects = ['question-subject', 'filter-subject', 'subject-dropdown'];
        selects.forEach(id => {
            const select = document.getElementById(id);
            if (!select) return;
            const currentValue = select.value;
            select.innerHTML = '<option value="">Select Subject</option>';
            subjects.forEach(subject => {
                select.innerHTML += `<option value="${subject.name}">${subject.name}</option>`;
            });
            select.value = currentValue;
        });
    }

    function showNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = 'position: fixed; bottom: 20px; right: 20px; background: #28a745; color: white; padding: 15px 25px; border-radius: 5px; z-index: 10000; animation: fadeIn 0.3s;';
        notification.textContent = message;
        document.body.appendChild(notification);
        setTimeout(() => {
            notification.style.animation = 'fadeOut 0.3s';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    loadFromLocalStorage();
    console.log('Admin initialized with localStorage');
});
