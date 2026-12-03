
import SegmentAnalysis from "./js/SegmentAnalysis.js";
import Dashboard from './js/Dashboard.js';
import MeasurementStore from './js/MeasurementStore.js';
import MetricWidget from './js/MetricWidget.js';
import HistoryWidget from './js/HistoryWidget.js';
import SegmentForm from './js/SegmentForm.js';
import ExerciseWidget from './js/ExerciseWidget.js';
import NutritionWidget from './js/NutritionWidget.js';

// Создание хранилища

const store = new MeasurementStore();

// Получение элементов страницы

const chartsColumn = document.querySelector('#charts-column');
const form = document.querySelector('#measurement-form');
const segmentButton = [...form.querySelectorAll('button')]
    .find(button =>
        button.textContent.trim() === 'Сегменты тела'
    );

segmentButton.type = 'button';

const segmentForm = new SegmentForm(segmentButton);
const history = document.querySelector('#history');
const exercises = document.querySelector('#exercises');
const nutrition = document.querySelector('#nutrition');

// Удаление временных карточек из HTML

chartsColumn.replaceChildren();

history.classList.remove('widget');
history.replaceChildren();
exercises.classList.remove('widget');
exercises.replaceChildren();
nutrition.classList.remove('widget');
nutrition.replaceChildren();
// Создание дашборда

const dashboard = new Dashboard(chartsColumn);

// Регистрация типов виджетов

dashboard.registerWidget(
    'weight', MetricWidget, 'Вес', chartsColumn
);

dashboard.registerWidget(
    'fat', MetricWidget, 'Жировая масса', chartsColumn
);

dashboard.registerWidget(
    'muscle', MetricWidget, 'Мышечная масса', chartsColumn
);

dashboard.registerWidget(
    'water', MetricWidget, 'Количество воды', chartsColumn
);

dashboard.registerWidget(
    'history', HistoryWidget, 'История замеров', history
);

dashboard.registerWidget(
    'exercises',
    ExerciseWidget,
    'Рекомендованные упражнения',
    exercises
);
dashboard.registerWidget(
    'nutrition',
    NutritionWidget,
    'Рекомендации по питанию',
    nutrition
);

// Настройки виджетов

const widgetOptions = {

    weight: {
        store,
        metric: 'weight',
        unit: 'кг',
        color: '#b294ff'
    },

    fat: {
        store,
        metric: 'fat',
        unit: '%',
        color: '#ed94c5'
    },

    muscle: {
        store,
        metric: 'muscle',
        unit: 'кг',
        color: '#89aaff'
    },

    water: {
        store,
        metric: 'water',
        unit: 'л',
        color: '#71d8e8'
    },

    history: {
        store
    },

        exercises: {
        store
    },

    nutrition: {
        store
    }
};

// Начальные виджеты

['weight', 'fat', 'muscle', 'history', 'exercises', 'nutrition']
    .forEach(type => {
        dashboard.addWidget(type, widgetOptions[type] ?? {});
    });

// Установка текущей даты

function setToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    form.elements.date.value = `${year}-${month}-${day}`;
}

setToday();

// Сообщение о сохранении

const status = document.createElement('p');

status.className = 'form-status';
status.setAttribute('role', 'status');

form.after(status);

// Сохранение нового замера

form.addEventListener('submit', event => {

    event.preventDefault();

    const data = new FormData(form);

    const measurement = {
        date: data.get('date'),
        weight: Number(data.get('weight')),
        fat: Number(data.get('fat')),
        muscle: Number(data.get('muscle')),
        water: Number(data.get('water')),
        segments: segmentForm.getValues()

    };

    if (
        measurement.muscle > measurement.weight ||
        measurement.water > measurement.weight
    ) {
        status.textContent =
            'Проверь значения мышечной массы и воды';

        status.style.color = '#f18b9e';
        return;
    }

    try {
        store.add(measurement);

        form.reset();
        segmentForm.reset();
        setToday();

        status.textContent = '✓ Замер успешно сохранён';
        status.style.color = '#65dfa2';

    } catch (error) {
        status.textContent = 'Не удалось сохранить замер';
        status.style.color = '#f18b9e';

        console.error(error);
    }
});

// Меню добавления виджетов

const addButton = document.querySelector('#add-widget');

const menu = document.createElement('div');
menu.className = 'widget-menu';
menu.hidden = true;

addButton.setAttribute('aria-expanded', 'false');

const availableWidgets = {
    weight: 'График веса',
    fat: 'График жировой массы',
    muscle: 'График мышечной массы',
    water: 'График количества воды',
    history: 'История замеров',
    exercises: 'Рекомендованные упражнения',
    nutrition: 'Рекомендации по питанию'
};

Object.entries(availableWidgets).forEach(([type, title]) => {

    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = title;

    button.addEventListener('click', () => {

        dashboard.addWidget(type, widgetOptions[type] ?? {});

        menu.hidden = true;

        addButton.setAttribute('aria-expanded', 'false');
        addButton.focus();
    });

    menu.append(button);
});

addButton.after(menu);

addButton.addEventListener('click', () => {
    menu.hidden = !menu.hidden;

    addButton.setAttribute(
        'aria-expanded', String(!menu.hidden)
    );
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
        menu.hidden = true;
        addButton.setAttribute('aria-expanded', 'false');
        addButton.focus();
    }
});

// Сегментный анализ
const segmentAnalysis = new SegmentAnalysis(store);
