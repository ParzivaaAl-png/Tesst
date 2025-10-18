// Глобальные переменные
let questions = [];
let currentTest = null;
let userAnswers = {};

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    initMobileOptimizations();
    loadFromLocalStorage();
    updateQuestionsCount();
});

// Мобильные оптимизации
function initMobileOptimizations() {
    document.addEventListener('touchstart', function() {}, {passive: true});
    
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(event) {
        const now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
}

// Добавление вопроса
function addQuestion() {
    const questionText = document.getElementById('questionText').value.trim();
    const hint = document.getElementById('questionHint').value.trim();
    const optionInputs = document.querySelectorAll('.option-input');
    const correctRadio = document.querySelector('input[name="correct"]:checked');
    
    // Валидация
    if (!questionText) {
        alert('Введите текст вопроса');
        return;
    }
    
    if (!correctRadio) {
        alert('Выберите правильный вариант ответа');
        return;
    }
    
    const options = [];
    let hasEmptyOptions = false;
    
    optionInputs.forEach((input, index) => {
        const text = input.value.trim();
        if (!text) {
            hasEmptyOptions = true;
        }
        options.push({
            text: text,
            isCorrect: index === parseInt(correctRadio.value)
        });
    });
    
    if (hasEmptyOptions) {
        alert('Заполните все варианты ответов');
        return;
    }
    
    // Создаем вопрос
    const question = {
        id: Date.now(),
        text: questionText,
        options: options,
        hint: hint,
        userAnswer: null,
        isCorrect: false
    };
    
    questions.push(question);
    updateQuestionsDisplay();
    updateQuestionsCount();
    clearQuestionForm();
    
    saveToLocalStorage();
}

// Очистка формы вопроса
function clearQuestionForm() {
    document.getElementById('questionText').value = '';
    document.getElementById('questionHint').value = '';
    
    const optionInputs = document.querySelectorAll('.option-input');
    optionInputs.forEach(input => input.value = '');
    
    const radios = document.querySelectorAll('input[name="correct"]');
    radios.forEach(radio => radio.checked = false);
}

// Обновление отображения вопросов
function updateQuestionsDisplay() {
    const container = document.getElementById('questionsContainer');
    container.innerHTML = '';
    
    questions.forEach((question, index) => {
        const questionCard = document.createElement('div');
        questionCard.className = 'question-card';
        questionCard.innerHTML = `
            <div class="question-header">
                <div class="question-text"><strong>Вопрос ${index + 1}:</strong> ${question.text}</div>
                <button class="delete-btn" onclick="deleteQuestion(${question.id})">🗑️ Удалить</button>
            </div>
            <div class="options-list">
                ${question.options.map((option, optIndex) => `
                    <div class="option-display ${option.isCorrect ? 'correct' : ''}">
                        ${optIndex + 1}. ${option.text} ${option.isCorrect ? ' ✅' : ''}
                    </div>
                `).join('')}
            </div>
            ${question.hint ? `<div class="hint-text"><strong>Подсказка:</strong> ${question.hint}</div>` : ''}
        `;
        container.appendChild(questionCard);
    });
}

// Удаление вопроса
function deleteQuestion(questionId) {
    if (confirm('Удалить этот вопрос?')) {
        questions = questions.filter(q => q.id !== questionId);
        updateQuestionsDisplay();
        updateQuestionsCount();
        saveToLocalStorage();
    }
}

// Обновление счетчика вопросов
function updateQuestionsCount() {
    document.getElementById('questionsCount').textContent = questions.length;
    const createBtn = document.getElementById('createTestBtn');
    createBtn.disabled = questions.length === 0;
}

// Создание теста
function createTest() {
    const title = document.getElementById('testTitle').value.trim() || 'Безымянный тест';
    const description = document.getElementById('testDescription').value.trim();
    
    if (questions.length === 0) {
        alert('Добавьте хотя бы один вопрос');
        return;
    }
    
    currentTest = {
        title: title,
        description: description,
        questions: JSON.parse(JSON.stringify(questions))
    };
    
    // Перемешиваем вопросы и ответы
    shuffleTest();
    
    // Переключаемся на режим тестирования
    document.getElementById('creatorSection').classList.add('hidden');
    document.getElementById('testSection').classList.remove('hidden');
    
    document.getElementById('testTitleDisplay').textContent = title;
    document.getElementById('testDescriptionDisplay').textContent = description;
    
    displayTestQuestions();
}

// Перемешивание вопросов и ответов
function shuffleTest() {
    if (!currentTest) return;
    
    // Перемешиваем вопросы
    currentTest.questions = shuffleArray(currentTest.questions);
    
    // Перемешиваем варианты ответов в каждом вопросе
    currentTest.questions.forEach(question => {
        // Сохраняем информацию о правильном ответе
        const correctOptionIndex = question.options.findIndex(opt => opt.isCorrect);
        const correctOption = question.options[correctOptionIndex];
        
        // Перемешиваем варианты
        question.options = shuffleArray(question.options);
        
        // Обновляем флаг правильности после перемешивания
        const newCorrectIndex = question.options.findIndex(opt => 
            opt.text === correctOption.text
        );
        question.options.forEach((opt, index) => {
            opt.isCorrect = index === newCorrectIndex;
        });
    });
    
    userAnswers = {};
    displayTestQuestions();
}

// Отображение вопросов теста
function displayTestQuestions() {
    const container = document.getElementById('testQuestions');
    container.innerHTML = '';
    
    currentTest.questions.forEach((question, index) => {
        const questionElement = document.createElement('div');
        questionElement.className = 'test-question';
        questionElement.innerHTML = `
            <h4>Вопрос ${index + 1}: ${question.text}</h4>
            <div class="options-grid">
                ${question.options.map((option, optIndex) => `
                    <label class="option-label ${userAnswers[question.id] === optIndex ? 'selected' : ''}">
                        <input 
                            type="radio" 
                            name="question_${question.id}" 
                            value="${optIndex}"
                            ${userAnswers[question.id] === optIndex ? 'checked' : ''}
                            onchange="selectAnswer(${question.id}, ${optIndex})"
                            style="display: none;">
                        ${option.text}
                    </label>
                `).join('')}
            </div>
        `;
        container.appendChild(questionElement);
    });
}

// Выбор ответа
function selectAnswer(questionId, optionIndex) {
    userAnswers[questionId] = optionIndex;
    
    // Обновляем стили выбранных вариантов
    document.querySelectorAll('.option-label').forEach(label => {
        label.classList.remove('selected');
    });
    
    document.querySelectorAll(`input[name="question_${questionId}"]`).forEach((radio, index) => {
        if (radio.checked) {
            radio.parentElement.classList.add('selected');
        }
    });
}

// Проверка результатов
function checkResults() {
    let correctCount = 0;
    const resultsContainer = document.getElementById('resultsContent');
    resultsContainer.innerHTML = '';
    
    currentTest.questions.forEach((question, index) => {
        const userAnswerIndex = userAnswers[question.id];
        const isCorrect = userAnswerIndex !== undefined && 
                         question.options[userAnswerIndex].isCorrect;
        
        if (isCorrect) correctCount++;
        
        const questionResult = document.createElement('div');
        questionResult.className = `question-card ${isCorrect ? 'correct' : 'incorrect'}`;
        questionResult.innerHTML = `
            <div class="question-header">
                <div class="question-text"><strong>Вопрос ${index + 1}:</strong> ${question.text}</div>
                <span>${isCorrect ? '✅' : '❌'}</span>
            </div>
            <div class="options-list">
                ${question.options.map((option, optIndex) => {
                    let className = '';
                    if (option.isCorrect) className = 'correct-answer';
                    else if (userAnswerIndex === optIndex && !option.isCorrect) className = 'wrong-answer';
                    
                    return `<div class="option-display ${className}">
                        ${optIndex + 1}. ${option.text} 
                        ${option.isCorrect ? ' ✅ Правильный' : ''}
                        ${userAnswerIndex === optIndex && !option.isCorrect ? ' ❌ Ваш ответ' : ''}
                    </div>`;
                }).join('')}
            </div>
            ${question.hint ? `<div class="hint-text"><strong>Объяснение:</strong> ${question.hint}</div>` : ''}
        `;
        resultsContainer.appendChild(questionResult);
    });
    
    // Показываем общий результат
    const score = Math.round((correctCount / currentTest.questions.length) * 100);
    let scoreClass = 'poor';
    if (score >= 80) scoreClass = 'good';
    else if (score >= 60) scoreClass = 'average';
    
    resultsContainer.innerHTML = `
        <div class="score ${scoreClass}">
            Ваш результат: ${correctCount} из ${currentTest.questions.length} (${score}%)
        </div>
    ` + resultsContainer.innerHTML;
    
    document.getElementById('results').classList.remove('hidden');
    document.getElementById('checkResultsBtn').classList.add('hidden');
}

// Начать заново
function startOver() {
    document.getElementById('testSection').classList.add('hidden');
    document.getElementById('creatorSection').classList.remove('hidden');
    document.getElementById('results').classList.add('hidden');
    document.getElementById('checkResultsBtn').classList.remove('hidden');
}

// Перезапустить тест
function restartTest() {
    shuffleTest();
    document.getElementById('results').classList.add('hidden');
    document.getElementById('checkResultsBtn').classList.remove('hidden');
}

// Вспомогательные функции
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// Локальное хранилище
function saveToLocalStorage() {
    localStorage.setItem('fff_test_questions', JSON.stringify(questions));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('fff_test_questions');
    if (saved) {
        questions = JSON.parse(saved);
        updateQuestionsDisplay();
    }
}
