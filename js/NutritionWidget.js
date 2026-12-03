
import UIComponent from './UIComponent.js';
import NutritionService from './NutritionService.js';

export default class NutritionWidget extends UIComponent {

    constructor(options) {
        super(options);

        this.store = options.store;
        this.service = new NutritionService();
        this.controller = null;

        this.goal = 'maintain';
        this.storageKey = 'inbody-nutrition-profile';

        this.profile = this.loadProfile();
    }

    // Загрузка сохранённых параметров

    loadProfile() {
        try {
            return JSON.parse(
                localStorage.getItem(this.storageKey)
            ) || {};
        } catch {
            return {};
        }
    }

    // Создание интерфейса

    render() {

        if (this.element) return this.element;

        super.render();

        this.content.innerHTML = `
            <p class="nutrition-intro">
                Рассчитай суточную калорийность и БЖУ
                с учётом состава тела и цели.
            </p>

            <div class="nutrition-measurements"></div>

            <form class="nutrition-form">

                <div class="nutrition-profile">

                    <label>
                        Возраст
                        <input name="age" type="number"
                            min="18" max="100"
                            placeholder="Лет" required>
                    </label>

                    <label>
                        Рост
                        <input name="height" type="number"
                            min="100" max="250"
                            placeholder="См" required>
                    </label>

                    <label>
                        Пол
                        <select name="sex" required>
                            <option value="">Выбрать</option>
                            <option value="female">Женский</option>
                            <option value="male">Мужской</option>
                        </select>
                    </label>

                    <label>
                        Физическая активность
                        <select name="activity" required>
                            <option value="">Выбрать</option>
                            <option value="sedentary">
                                Минимальная
                            </option>
                            <option value="light">
                                Лёгкая
                            </option>
                            <option value="moderate">
                                Средняя
                            </option>
                            <option value="active">
                                Высокая
                            </option>
                        </select>
                    </label>

                </div>

                <fieldset class="nutrition-goals">

                    <legend>Твоя цель</legend>

                    <label>
                        <input type="radio" name="goal"
                            value="lose">
                        Снижение процента жира
                    </label>

                    <label>
                        <input type="radio" name="goal"
                            value="gain">
                        Увеличение мышечной массы
                    </label>

                    <label>
                        <input type="radio" name="goal"
                            value="maintain" checked>
                        Рекомпозиция / поддержание
                    </label>

                </fieldset>

                <p class="nutrition-privacy">
                    При расчёте вес, процент жира, возраст,
                    рост, пол и активность передаются
                    сервису NutraPlanner.
                </p>

                <button type="submit"
                    class="nutrition-calculate">
                    Рассчитать КБЖУ
                </button>

            </form>

            <p class="nutrition-status" role="status"></p>

            <div class="nutrition-results"
                aria-live="polite"></div>

            <p class="nutrition-note">
                Расчёт ориентировочный, для здоровых взрослых.
                Не является медицинским назначением.
            </p>

            <a class="api-source"
                href="https://nutraplanner.com/developers"
                target="_blank"
                rel="noopener noreferrer">
                Источник данных: NutraPlanner API
            </a>
        `;

        this.form = this.content.querySelector(
            '.nutrition-form'
        );

        this.measurements = this.content.querySelector(
            '.nutrition-measurements'
        );

        this.results = this.content.querySelector(
            '.nutrition-results'
        );

        this.status = this.content.querySelector(
            '.nutrition-status'
        );

        this.restoreProfile();
        this.updateMeasurements();
        this.showEmpty();

        // Запуск расчёта

        this.listen(this.form, 'submit', event => {
            event.preventDefault();
            this.calculate();
        });

        // Изменение параметров и цели

        this.listen(this.form, 'change', event => {

            this.cancelRequest();

            this.results.replaceChildren();
            this.showEmpty();

            if (event.target.name === 'goal') {
                this.goal = event.target.value;

                if (this.form.checkValidity() &&
                    this.hasCalculated) {
                    this.calculate();
                }
            }
        });

        // Обновление при изменении замеров

        this.listen(this.store, 'change', () => {

            this.cancelRequest();
            this.updateMeasurements();

            this.results.replaceChildren();

            this.showEmpty();
        });

        return this.element;
    }

    // Восстановление параметров пользователя

    restoreProfile() {

        for (const key of [
            'age', 'height', 'sex', 'activity'
        ]) {
            if (this.profile[key] != null) {
                this.form.elements[key].value =
                    this.profile[key];
            }
        }
    }

    // Отображение последнего замера

    updateMeasurements() {

        const latest = this.store.getLatest();

        const format = (value, unit) =>
            Number.isFinite(value)
                ? `${value.toLocaleString('ru-RU')} ${unit}`
                : '—';

        const metrics = [
            ['Вес', format(latest?.weight, 'кг')],
            ['Жировая масса', format(latest?.fat, '%')],
            ['Мышечная масса', format(latest?.muscle, 'кг')]
        ];

        this.measurements.replaceChildren();

        for (const [name, value] of metrics) {

            const card = document.createElement('div');
            card.className = 'nutrition-metric';

            const label = document.createElement('span');
            label.textContent = name;

            const number = document.createElement('strong');
            number.textContent = value;

            card.append(label, number);
            this.measurements.append(card);
        }
    }

    showEmpty() {
        this.status.textContent = this.store.getLatest()
            ? 'Заполни параметры и выполни расчёт КБЖУ.'
            : 'Пока недостаточно данных. Добавь замер состава тела.';
    }

    // Отмена предыдущего запроса

    cancelRequest() {
        this.controller?.abort();
        this.controller = null;

        this.results?.setAttribute('aria-busy', 'false');
    }

    // Расчёт калорийности и БЖУ

    async calculate() {

        this.cancelRequest();
        this.results.replaceChildren();

        const latest = this.store.getLatest();

        if (!latest) {
            this.status.textContent =
                'Сначала добавь замер состава тела.';
            return;
        }

        if (!Number.isFinite(latest.weight) ||
            latest.weight <= 0 ||
            !Number.isFinite(latest.fat) ||
            latest.fat <= 0 ||
            latest.fat >= 100) {

            this.status.textContent =
                'Проверь вес и процент жира в последнем замере.';
            return;
        }

        if (!this.form.reportValidity()) return;

        const data = new FormData(this.form);

        this.profile = {
            age: Number(data.get('age')),
            height: Number(data.get('height')),
            sex: data.get('sex'),
            activity: data.get('activity')
        };

        this.goal = data.get('goal');

        try {
            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.profile)
            );
        } catch (error) {
            console.warn('Не удалось сохранить профиль', error);
        }

        const controller = new AbortController();
        this.controller = controller;

        this.status.textContent = 'Расчёт рекомендаций...';

        this.results.setAttribute('aria-busy', 'true');

        try {

            const result = await this.service.calculate(
                latest,
                this.profile,
                this.goal,
                controller.signal
            );

            if (controller.signal.aborted ||
                this.controller !== controller) return;

            if (result === null) {
                this.status.textContent = 'Сервис не вернул данные. Попробуй повторить расчёт.';
                return;
            }

            this.status.textContent = '';

            this.hasCalculated = true;

            this.displayResult(result);

        } catch (error) {

            if (controller.signal.aborted) return;

            this.status.textContent =
                'Не удалось получить рекомендации. ' +
                'Проверь параметры и повтори расчёт.';

            console.error(error);

        } finally {

            if (this.controller === controller) {
                this.results.setAttribute(
                    'aria-busy', 'false'
                );
            }
        }
    }

    // Отображение результатов

    displayResult(result) {

        const proteinEnergy = result.protein * 4;
        const fatEnergy = result.fat * 9;
        const carbsEnergy = result.carbs * 4;

        const total =
            proteinEnergy + fatEnergy + carbsEnergy;

        const proteinEnd = total
            ? proteinEnergy / total * 100 : 0;

        const fatEnd = total
            ? proteinEnd + fatEnergy / total * 100 : 0;

        const recommendations = {

            lose:
                'Умеренный дефицит калорий. ' +
                'Расчётная калорийность снижена на 10% ' +
                'от уровня поддержания.',

            gain:
                'Умеренный профицит калорий. ' +
                'Расчётная калорийность увеличена на 10% ' +
                'от уровня поддержания.',

            maintain:
                'Питание на уровне поддержания веса. ' +
                'Подходит как отправная точка для ' +
                'работы над составом тела.'
        };

        // Данные API вставляются только как текст.
        const make = (tag, className, value) => {
            const element = document.createElement(tag);
            if (className) element.className = className;
            if (value !== undefined) element.textContent = String(value);
            return element;
        };
        const layout = make('div', 'nutrition-result-layout');
        const chart = make('div', 'nutrition-chart');
        chart.setAttribute('aria-hidden', 'true');
        const center = make('div', 'nutrition-chart-center');
        center.append(make('strong', '', result.calories), make('span', '', 'ккал / день'));
        chart.append(center);
        const macros = make('div', 'nutrition-macros');
        for (const [name, value, type] of [
            ['Белки', result.protein, 'protein'],
            ['Жиры', result.fat, 'fats'],
            ['Углеводы', result.carbs, 'carbs']
        ]) {
            const row = make('div', `nutrition-macro ${type}`);
            row.append(make('span', '', name), make('strong', '', `${value} г`));
            macros.append(row);
        }
        layout.append(chart, macros);
        const energy = make('p', 'nutrition-energy');
        energy.append(
            document.createTextNode(`Целевая калорийность: ${result.calories} ккал`),
            make('br'), document.createTextNode(`Основной обмен: ${result.bmr} ккал`),
            make('br'), document.createTextNode(`Уровень поддержания: ${result.tdee} ккал`)
        );
        const advice = make('div', 'nutrition-advice');
        advice.append(make('h3', '', 'Рекомендация'), make('p', '', recommendations[result.goal]));
        this.results.replaceChildren(layout, energy, advice);

        chart.style.background = `
            conic-gradient(
                #b294ff 0% ${proteinEnd}%,
                #ed94c5 ${proteinEnd}% ${fatEnd}%,
                #89aaff ${fatEnd}% 100%
            )
        `;
    }

    // Удаление виджета

    destroy() {
        this.cancelRequest();
        super.destroy();
    }
}
