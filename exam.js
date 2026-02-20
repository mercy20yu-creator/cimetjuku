document.addEventListener('DOMContentLoaded', function() {
    console.log('Exam JS loaded');
    
    // State variables
    let codes = [];
    let questions = [];
    let subjects = [];
    
    // Default codes - completely offline
    const defaultCodes = [
        { _id: '1', code: 'EXAM2025A', subjects: ['Mathematics', 'Geography', 'Chemistry'], duration: 60, maxStudents: 10, used: 0 },
        { _id: '2', code: 'TEST123', subjects: ['Mathematics'], duration: 30, maxStudents: 5, used: 0 },
        { _id: '3', code: 'ADMIN8080', subjects: ['Mathematics', 'Geography', 'Chemistry', 'Science', 'Art', 'Commercial'], duration: 180, maxStudents: 100, used: 0 }
    ];

    // Default questions - completely offline
    const defaultQuestions = [
        { _id: '1', text: 'What is 2+2?', options: ['3', '4', '5', '6'], correct: 1, subject: 'Mathematics' },
        { _id: '2', text: 'What is 3+3?', options: ['5', '6', '7', '8'], correct: 1, subject: 'Mathematics' },
        { _id: '3', text: 'What is 5+5?', options: ['8', '9', '10', '11'], correct: 2, subject: 'Mathematics' },
        { _id: '4', text: 'What is the capital of Nigeria?', options: ['Lagos', 'Abuja', 'Kano', 'Port Harcourt'], correct: 1, subject: 'Geography' },
        { _id: '5', text: 'What is H2O?', options: ['Salt', 'Water', 'Sugar', 'Acid'], correct: 1, subject: 'Chemistry' },
        { _id: '6', text: 'What is 10+10?', options: ['15', '18', '20', '25'], correct: 2, subject: 'Mathematics' },
        { _id: '7', text: 'What is the largest planet?', options: ['Earth', 'Mars', 'Jupiter', 'Venus'], correct: 2, subject: 'Science' },
        { _id: '8', text: 'Who painted Mona Lisa?', options: ['Van Gogh', 'Picasso', 'Da Vinci', 'Michelangelo'], correct: 2, subject: 'Art' },
        { _id: '9', text: 'What is GDP?', options: ['Gross Domestic Product', 'General Data Protocol', 'Global Development Plan', 'Government Debt Payment'], correct: 0, subject: 'Commercial' },
        { _id: '10', text: 'What is the speed of light?', options: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '1,000,000 km/s'], correct: 0, subject: 'Science' }
    ];

    // Default subjects
    const defaultSubjects = [
        { _id: '1', name: 'Mathematics', duration: 2, questions: 50 },
        { _id: '2', name: 'Science', duration: 2, questions: 50 },
        { _id: '3', name: 'Art', duration: 2, questions: 50 },
        { _id: '4', name: 'Commercial', duration: 2, questions: 50 },
        { _id: '5', name: 'Geography', duration: 2, questions: 50 },
        { _id: '6', name: 'Chemistry', duration: 2, questions: 50 }
    ];

    // Load from localStorage only
    function loadFromLocalStorage() {
        codes = JSON.parse(localStorage.getItem('codes')) || [];
        questions = JSON.parse(localStorage.getItem('questions')) || defaultQuestions;
        subjects = JSON.parse(localStorage.getItem('subjects')) || defaultSubjects;
        
        // Add default codes if none exist
        if (codes.length === 0) {
            codes = [...defaultCodes];
            localStorage.setItem('codes', JSON.stringify(codes));
        }
        
        // Save defaults if empty
        if (!localStorage.getItem('questions')) {
            localStorage.setItem('questions', JSON.stringify(defaultQuestions));
        }
        if (!localStorage.getItem('subjects')) {
            localStorage.setItem('subjects', JSON.stringify(defaultSubjects));
        }
        
        console.log('Loaded from localStorage');
        console.log('Questions:', questions.length);
        console.log('Codes:', codes.length);
    }

    // Initialize
    loadFromLocalStorage();

    // Check for code in URL parameters and auto-fill
    const urlParams = new URLSearchParams(window.location.search);
    const codeFromUrl = urlParams.get('code');
    if (codeFromUrl) {
        document.getElementById('exam-code').value = codeFromUrl;
    }

    let currentCode = null;
    let currentCodeId = null;
    let timerInterval = null;
    let timeRemaining = 0;
    let studentEmail = '';

    // Code entry
    document.getElementById('start-exam-btn').addEventListener('click', function() {
        const code = document.getElementById('exam-code').value.trim().toUpperCase();
        const email = document.getElementById('student-email').value.trim();
        
        if (!email) {
            alert('Please enter your email.');
            return;
        }
        studentEmail = email;

        let validCode = null;
        
        // Check if admin code - allow access to all subjects
        if (code === 'ADMIN8080') {
            const subjectNames = subjects.map(s => s.name);
            validCode = { _id: '3', code: 'ADMIN8080', subjects: subjectNames, duration: 180, used: 0 };
        } else {
            // Validate code from localStorage
            validCode = codes.find(c => c.code === code && c.used < c.maxStudents);
        }

        if (validCode) {
            currentCode = validCode;
            currentCodeId = validCode._id;
            document.getElementById('code-entry').style.display = 'none';
            document.getElementById('exam-content').style.display = 'block';
            
            // Load questions
            loadQuestions(validCode.subjects);
            
            startTimer(validCode.duration * 60);
            enableAntiMalpractice();
        } else {
            alert('Invalid or used exam code.');
        }
    });

    // Load questions
    function loadQuestions(subjectsFilter) {
        const container = document.getElementById('questions-container');
        container.innerHTML = '';
        
        // Filter questions by selected subjects
        const filteredQuestions = questions.filter(q => subjectsFilter.includes(q.subject));
        
        if (filteredQuestions.length === 0) {
            container.innerHTML = '<p style="text-align:center;">No questions found for the selected subjects. Please try different subjects or contact your administrator.</p>';
            return;
        }
        
        // Group by subject
        const grouped = {};
        filteredQuestions.forEach(q => {
            if (!grouped[q.subject]) grouped[q.subject] = [];
            grouped[q.subject].push(q);
        });
        
        Object.keys(grouped).forEach((subject, index) => {
            if (index > 0) {
                const barrier = document.createElement('hr');
                barrier.style.borderTop = '3px solid #007bff';
                container.appendChild(barrier);
            }
            
            // Add subject header
            const subjectHeader = document.createElement('h2');
            subjectHeader.textContent = subject;
            subjectHeader.style.color = '#007bff';
            container.appendChild(subjectHeader);
            
            let subjectNum = 1;
            grouped[subject].forEach(q => {
                // Support both "text" (exam.js default) and "question" (admin.js) property names
                const questionText = q.text || q.question || 'Question text not available';
                
                const questionDiv = document.createElement('div');
                questionDiv.className = 'question fade-in';
                questionDiv.style.marginBottom = '20px';
                questionDiv.style.padding = '15px';
                questionDiv.style.backgroundColor = '#f8f9fa';
                questionDiv.style.borderRadius = '5px';
                questionDiv.innerHTML = `
                    <h3>${subjectNum}. ${questionText}</h3>
                    ${q.options.map((opt, i) => `
                        <label style="display: block; margin: 8px 0; padding: 8px; background: white; border-radius: 3px; cursor: pointer;">
                            <input type="radio" name="q${q._id}" value="${i}" required style="margin-right: 10px;">
                            ${opt}
                        </label>
                    `).join('')}
                `;
                container.appendChild(questionDiv);
                subjectNum++;
            });
        });
    }

    // Timer
    function startTimer(seconds) {
        timeRemaining = seconds;
        updateTimerDisplay();
        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();
            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                submitExam();
            }
        }, 1000);
    }

    function updateTimerDisplay() {
        const minutes = Math.floor(timeRemaining / 60);
        const seconds = timeRemaining % 60;
        document.getElementById('time-remaining').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // Anti-malpractice
    function enableAntiMalpractice() {
        document.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) alert('Warning: Do not switch tabs during the exam!');
        });
    }

    // Submit exam
    document.getElementById('exam-form').addEventListener('submit', function(e) {
        e.preventDefault();
        submitExam();
    });

    function submitExam() {
        clearInterval(timerInterval);
        
        const formData = new FormData(document.getElementById('exam-form'));
        let correctAnswers = 0;
        let totalQuestions = 0;
        const breakdown = {};

        questions.forEach(q => {
            if (currentCode.subjects.includes(q.subject)) {
                totalQuestions++;
                const answer = formData.get(`q${q._id}`);
                if (parseInt(answer) === q.correct) correctAnswers++;
                if (!breakdown[q.subject]) breakdown[q.subject] = { correct: 0, total: 0 };
                breakdown[q.subject].total++;
                if (parseInt(answer) === q.correct) breakdown[q.subject].correct++;
            }
        });

        const overallScore = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
        const breakdownStr = Object.keys(breakdown).map(subject =>
            `${subject}: ${breakdown[subject].correct}/${breakdown[subject].total}`
        ).join(', ');

        // Save result to localStorage
        const resultData = {
            _id: Date.now().toString(),
            student: studentEmail,
            overallScore: overallScore,
            breakdown: breakdownStr,
            codeId: currentCodeId,
            code: currentCode ? currentCode.code : 'UNKNOWN',
            subjects: currentCode ? currentCode.subjects : [],
            createdAt: new Date().toISOString()
        };

        // Save to localStorage results
        const results = JSON.parse(localStorage.getItem('results')) || [];
        results.push(resultData);
        localStorage.setItem('results', JSON.stringify(results));

        // Mark code as used in localStorage
        if (currentCodeId) {
            codes = codes.map(c => {
                if (c._id === currentCodeId) {
                    c.used = (c.used || 0) + 1;
                }
                return c;
            });
            localStorage.setItem('codes', JSON.stringify(codes));
        }

        // Display results
        document.getElementById('overall-score').textContent = overallScore;
        const breakdownDiv = document.getElementById('breakdown');
        breakdownDiv.innerHTML = breakdownStr.replace(/, /g, '<br>');

        document.getElementById('exam-content').style.display = 'none';
        document.getElementById('results').style.display = 'block';
    }

    // Retake
    document.getElementById('retake-btn').addEventListener('click', function() {
        location.reload();
    });
});
