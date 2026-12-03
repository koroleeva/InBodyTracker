
import UIComponent from './UIComponent.js';
import TranslationService from './TranslationService.js';

export default class ExerciseWidget extends UIComponent {
    constructor(options) {
        super(options);
        this.store = options.store;
        this.category = 8;
        this.controller = null;
        this.translator = new TranslationService();
        this.categories = [[8,'Руки'],[11,'Грудь'],[12,'Спина'],[9,'Ноги'],[10,'Пресс'],[13,'Плечи']];
        this.exercises = [];
        this.visible = 0;
        this.next = null;
        this.loading = false;
    }

    render() {
        if (this.element) return this.element;
        super.render();
        const description = document.createElement('p');
        description.textContent = 'Выбери группу мышц для тренировки';
        this.recommendation = document.createElement('div');
        this.recommendation.className = 'exercise-recommendation';
        this.recommendation.setAttribute('aria-live', 'polite');

        this.updateRecommendation(true);
        const filters = document.createElement('div');
        filters.className = 'exercise-filters';
        for (const [id, name] of this.categories) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = name;
            button.classList.toggle('active', id === this.category);
            button.setAttribute('aria-pressed', String(id === this.category));
            this.listen(button, 'click', () => {
                this.category = id;
                for (const item of filters.querySelectorAll('button')) {
                    item.classList.toggle('active', item === button);
                    item.setAttribute('aria-pressed', String(item === button));
                }
                this.loadExercises();
            });
            filters.append(button);
        }
        this.results = document.createElement('div');
        this.results.className = 'exercise-results';
        this.status = document.createElement('p');
        this.status.className = 'exercise-status';
        this.status.setAttribute('role', 'status');
        this.more = document.createElement('button');
        this.more.type = 'button';
        this.more.className = 'exercise-more';
        this.more.textContent = 'Показать ещё';
        this.more.hidden = true;
        this.listen(this.more, 'click', () => this.showMore());
        const sources = document.createElement('p');
        sources.className = 'exercise-sources';
        for (const [name, url] of [['wger API','https://wger.de/'],['MyMemory API','https://mymemory.translated.net/']]) {
            if (sources.childNodes.length) sources.append(' · ');
            const link = document.createElement('a');
            link.className = 'api-source';
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = name;
            sources.append(link);
        }
        sources.prepend('Источники: ');
        this.content.append(
            this.recommendation,
            description,
            filters,
            this.results,
            this.status,
            this.more,
            sources
        );

        if (this.store) {
            this.listen(this.store, 'change', () => {
                this.updateRecommendation();
            });
        }
        this.loadExercises();
        return this.element;
    }

    // Рекомендации по результатам последнего замера.

    updateRecommendation(initial = false) {

        const latest = this.store?.getLatest();
        const segments = latest?.segments ?? {};

        const groups = [
            { id: 'leftArm', name: 'Левая рука', category: 8, group: 'рук' },
            { id: 'rightArm', name: 'Правая рука', category: 8, group: 'рук' },
            { id: 'leftLeg', name: 'Левая нога', category: 9, group: 'ног' },
            { id: 'rightLeg', name: 'Правая нога', category: 9, group: 'ног' },
            { id: 'trunk', name: 'Туловище', category: 12, group: 'спины, груди и пресса' }
        ];

        const values = groups.map(group => ({
            ...group,
            value: segments[group.id]?.musclePercent
        })).filter(group =>
            Number.isFinite(group.value) &&
            group.value > 0
        );

        const low = values
            .filter(group => group.value < 90)
            .sort((a, b) => a.value - b.value);

        const title = document.createElement('h3');
        title.textContent = 'Персональная рекомендация';

        const message = document.createElement('p');
        const detail = document.createElement('p');

        detail.className = 'recommendation-detail';

        if (!values.length) {

            message.textContent =
                'Добавь замер с процентными показателями сегментов тела, чтобы получить персональную подборку.';

            detail.textContent =
                'Пока можешь самостоятельно выбрать группу мышц.';

        } else if (low.length) {

            const target = low[0];

            message.textContent =
                `Обрати внимание на упражнения для мышц ${target.group}.`;

            detail.textContent = low.map(group =>
                `${group.name}: ${group.value.toLocaleString('ru-RU')}%`
            ).join(' · ');

            if (initial) {
                this.category = target.category;
            }

        } else {

            message.textContent =
                'Среди введённых показателей нет значений ниже условной границы 90%.';

            detail.textContent =
                'Выбирай упражнения для сбалансированной тренировки.';
        }

        const note = document.createElement('small');

        note.textContent =
            'Подборка основана на условных границах проекта и не является медицинской рекомендацией.';

        this.recommendation.replaceChildren(
            title,
            message,
            detail,
            note
        );
    }



    async loadExercises() {
        this.controller?.abort();
        this.controller = new AbortController();
        this.exercises = [];
        this.visible = 0;
        this.loading = false;
        this.results.replaceChildren();
        const url = new URL('https://wger.de/api/v2/exerciseinfo/');
        url.searchParams.set('category', this.category);
        url.searchParams.set('limit', '20');
        url.searchParams.set('format', 'json');
        this.next = url.href;
        await this.showMore();
    }

    async showMore() {
        if (this.loading) return;
        const controller = this.controller;
        const signal = controller.signal;
        this.loading = true;
        this.more.disabled = true;
        this.status.textContent = 'Загрузка упражнений...';
        this.results.setAttribute('aria-busy', 'true');
        try {
            while (this.exercises.length - this.visible < 4 && this.next) {
                const url = new URL(this.next, 'https://wger.de');
                if (url.origin !== 'https://wger.de') throw new Error('Некорректный адрес API');
                const response = await fetch(url, {signal});
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                if (signal.aborted) return;
                this.exercises.push(...(data.results ?? []));
                this.next = data.next ?? null;
            }
            const batch = this.exercises.slice(this.visible, this.visible + 4);
            this.visible += batch.length;
            const cards = batch.map(exercise => this.createCard(exercise, signal));
            this.results.append(...cards.map(item => item.card));
            this.status.textContent = this.visible ? '' : 'Упражнения не найдены';
            this.more.textContent = 'Показать ещё';
            this.more.hidden = !(this.visible < this.exercises.length || this.next);
            for (const item of cards) {
                if (signal.aborted) return;
                await item.translate();
            }
        } catch (error) {
            if (signal.aborted) return;
            this.status.textContent = 'Не удалось загрузить упражнения';
            this.more.textContent = 'Повторить запрос';
            this.more.hidden = false;
            console.error(error);
        } finally {
            if (this.controller === controller && !signal.aborted) {
                this.loading = false;
                this.more.disabled = false;
                this.results.setAttribute('aria-busy', 'false');
            }
        }
    }

    plainText(html) {
        return new DOMParser().parseFromString(html || '', 'text/html').body.textContent.trim();
    }

    async translate(text, signal) {
        if (!text || /[а-яё]/i.test(text)) return text;
        const dictionary = {
            'reverse barbell wrist curl': 'Обратное сгибание запястий со штангой',
            'barbell wrist curl': 'Сгибание запястий со штангой',
            'triceps brachii': 'Трицепс', 'biceps brachii': 'Бицепс',
            'anterior deltoid': 'Передняя дельтовидная мышца',
            'pectoralis major': 'Большая грудная мышца'
        };
        return dictionary[text.trim().toLowerCase()] ?? await this.translator.translate(text, signal);
    }

    createCard(exercise, signal) {
        const translations = exercise.translations ?? [];
        const translation = translations.find(item => item.language === 11)
            ?? translations.find(item => item.language === 2) ?? translations[0];
        const name = translation?.name ?? 'Без названия';
        const card = document.createElement('article');
        card.className = 'exercise-card';
        const media = document.createElement('div');
        media.className = 'exercise-media';
        const placeholder = document.createElement('div');
        placeholder.className = 'exercise-placeholder';
        placeholder.textContent = '🏋 Изображение отсутствует';
        media.append(placeholder);
        const picture = exercise.images?.[0];
        let image;
        if (picture?.image) {
            image = document.createElement('img');
            image.alt = name;
            image.loading = 'lazy';
            image.addEventListener('load', () => { placeholder.hidden = true; }, {once:true, signal});
            image.addEventListener('error', () => { image.remove(); placeholder.hidden = false; }, {once:true, signal});
            image.src = picture.image;
            media.append(image);
        }
        const info = document.createElement('div');
        info.className = 'exercise-info';
        const title = document.createElement('h3');
        title.textContent = name;
        const muscles = document.createElement('p');
        const names = (exercise.muscles ?? []).map(m => m.name_en || m.name).filter(Boolean);
        muscles.textContent = names.join(', ') || `Группа: ${this.categories.find(([id]) => id === this.category)?.[1] ?? 'Не указана'}`;
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Подробнее';
        const description = document.createElement('p');
        const original = this.plainText(translation?.description);
        description.textContent = original || 'Описание отсутствует';
        let translating = false;
        let translated = false;
        details.addEventListener('toggle', async () => {
            if (!details.open || translating || translated || !original || signal.aborted) return;
            translating = true;
            const result = await this.translate(original, signal);
            if (!signal.aborted) {
                description.textContent = result;
                translated = result !== original || /[а-яё]/i.test(original);
            }
            translating = false;
        }, {signal});
        details.append(summary, description);
        const author = document.createElement('small');
        author.textContent = [translation?.license_author || exercise.license_author,
            translation?.license?.short_name || exercise.license?.short_name].filter(Boolean).join(' · ');
        info.append(title, muscles, details, author);
        if (picture?.license_author) {
            const credit = document.createElement('small');
            credit.textContent = `Фото: ${picture.license_author}`;
            info.append(credit);
        }
        card.append(media, info);
        return {card, translate: async () => {
            const translatedName = await this.translate(name, signal);
            if (signal.aborted) return;
            title.textContent = translatedName;
            if (image) image.alt = translatedName;
            if (names.length) {
                const parts = [];
                for (const text of names) {
                    if (signal.aborted) return;
                    parts.push(await this.translate(text, signal));
                }
                if (!signal.aborted) muscles.textContent = parts.join(', ');
            }
        }};
    }

    destroy() {
        this.controller?.abort();
        this.controller = null;
        this.results = null;
        super.destroy();
    }
}
