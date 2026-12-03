
 // Отображение сегментов и сравнение замеров.
export default class SegmentAnalysis {
    constructor(store) {
        this.store = store;
        this.mode = 'muscle';
        this.selected = 'leftArm';

        this.map = document.querySelector('#body-map');
        this.buttons = [...document.querySelectorAll('.body-switch button')];
        this.rows = [...document.querySelectorAll('#segments-column tbody tr')];
        this.summary = document.querySelector('#segments-column article:last-child p');

        // Контуры анатомической модели.
        const arm = `
            M 145 94
            C 128 87 112 92 106 107
            C 100 119 103 130 101 140
            C 89 156 86 174 88 186
            C 77 200 70 217 65 232
            L 57 249
            C 51 251 46 255 41 259
            L 29 268
            Q 25 272 29 274
            Q 33 275 39 271
            L 46 267
            Q 43 276 39 284
            L 34 296
            Q 32 301 36 302
            Q 39 302 41 297
            L 49 282
            L 43 302
            Q 42 307 46 308
            Q 49 308 51 303
            L 57 285
            L 53 302
            Q 52 307 56 307
            Q 59 306 60 301
            L 65 285
            L 63 297
            Q 63 302 66 301
            Q 69 300 70 296
            L 76 275
            Q 79 264 73 253
            C 82 236 96 221 102 204
            Q 106 193 108 184
            C 123 165 128 147 126 132
            Q 134 115 145 94 Z
        `;

        const trunk = `
            M 145 94
            Q 156 86 160 76
            L 180 76
            Q 184 86 195 94
            C 211 91 225 96 229 110
            Q 222 126 215 141
            C 211 162 204 180 204 198
            Q 204 216 213 235
            Q 191 253 180 272
            Q 170 286 160 272
            Q 149 253 127 235
            Q 136 216 136 198
            C 136 180 129 162 125 141
            Q 118 126 111 110
            C 115 96 129 91 145 94 Z
        `;

        
        const leg = `
            M 132 235
            Q 149 249 167 279
            C 167 305 158 334 151 359
            Q 147 373 148 386
            C 153 407 148 431 142 454
            L 137 480
            Q 141 490 137 500
            Q 134 509 135 517
            C 137 525 129 529 121 527
            Q 111 526 112 519
            Q 115 508 122 497
            L 125 481
            Q 124 459 120 438
            C 115 417 116 399 122 382
            Q 124 369 121 355
            C 111 323 113 278 121 252
            Q 125 241 132 235 Z
        `;


        const armLines = `
            M 106 112 Q 119 101 132 111
            M 103 139
            C 91 156 92 175 99 184
            C 113 172 121 150 120 137
            M 99 190
            C 94 211 78 231 65 250
            M 90 194 Q 81 218 70 232
            M 57 252 Q 65 257 73 253
            M 47 268 Q 58 263 66 270
            M 57 270 Q 59 278 57 285
        `;

        const trunkLines = `
            M 160 82 L 170 105 L 180 82
            M 170 105 L 170 241

            M 121 112
            Q 145 94 169 113
            L 169 140
            Q 145 158 126 138

            M 219 112
            Q 195 94 171 113
            L 171 140
            Q 195 158 214 138

            M 136 153 Q 148 169 155 181
            M 204 153 Q 192 169 185 181

            M 151 166 Q 160 160 170 166
            M 170 166 Q 180 160 189 166

            M 151 188 Q 160 183 170 188
            M 170 188 Q 180 183 189 188

            M 151 210 Q 160 205 170 210
            M 170 210 Q 180 205 189 210

            M 151 166 Q 146 204 160 240
            M 189 166 Q 194 204 180 240

            M 128 235 Q 151 244 170 275
            M 212 235 Q 189 244 170 275
        `;

        const legLines = `
            M 135 252
            C 123 284 124 323 138 352
            Q 144 367 144 375

            M 153 275
            C 157 307 148 337 138 352

            M 122 375 Q 135 387 148 375
            M 125 389 Q 135 397 145 389

            M 134 401
            C 125 421 128 449 132 477

            M 144 405 Q 141 444 136 474

            M 125 491 Q 131 496 137 491
        `;

        // Координаты подписей и линий-указателей.
        this.parts = [
            {
                id: 'leftArm',
                name: 'Левая рука',
                path: arm,
                lines: armLines,
                mirror: true,
                x: 300,
                y: 135,
                leader: 'M 283 145 L 262 150 L 239 165'
            },
            {
                id: 'rightArm',
                name: 'Правая рука',
                path: arm,
                lines: armLines,
                mirror: false,
                x: 40,
                y: 135,
                leader: 'M 57 145 L 78 150 L 101 165'
            },
            {
                id: 'trunk',
                name: 'Туловище',
                path: trunk,
                lines: trunkLines,
                mirror: false,
                x: 300,
                y: 210,
                leader: 'M 280 217 L 245 217 L 182 205'
            },
            {
                id: 'leftLeg',
                name: 'Левая нога',
                path: leg,
                lines: legLines,
                mirror: true,
                x: 295,
                y: 375,
                leader: 'M 275 382 L 251 382 L 211 403'
            },
            {
                id: 'rightLeg',
                name: 'Правая нога',
                path: leg,
                lines: legLines,
                mirror: false,
                x: 45,
                y: 375,
                leader: 'M 65 382 L 89 382 L 129 403'
            }
        ];

        this.controller = new AbortController();
        const options = { signal: this.controller.signal };

        this.buttons[0].textContent = 'Безжировая масса';

        this.buttons.forEach((button, i) => {
            button.addEventListener('click', () => {
                this.mode = i === 0 ? 'muscle' : 'fat';
                this.update();
            }, options);
        });

        this.map.addEventListener('click', event => {
            const part = event.target.closest('[data-part]');

            if (part) {
                this.selected = part.dataset.part;
                this.update();
            }
        }, options);

        this.map.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            const part = event.target.closest('[data-part]');
            if (!part) return;

            event.preventDefault();

            this.selected = part.dataset.part;
            this.update();

            this.map
                .querySelector(`[data-part="${this.selected}"]`)
                ?.focus();
        }, options);

        store.addEventListener('change', () => {
            this.update();
        }, options);

        this.update();
    }

    format(value) {
        return Number.isFinite(value)
            ? value.toLocaleString('ru-RU', {
                maximumFractionDigits: 2
            })
            : '—';
    }

    delta(value, previous, unit) {
        if (!Number.isFinite(value) ||
            !Number.isFinite(previous)) return '—';

        const diff = Math.round((value - previous) * 100) / 100;

        return `${diff > 0 ? '+' : ''}${this.format(diff)} ${unit}`;
    }

    color(value) {
        // Демонстрационные границы, не медицинские нормы InBody.
        return !Number.isFinite(value)
            ? '#55546b'
            : value < 90
                ? '#e6a05d'
                : value > 110
                    ? '#c38bf5'
                    : '#8980d8';
    }

    // Создание объёмного градиента для каждого сегмента.
    gradient(id, color) {
        return `
            <linearGradient id="gradient-${id}"
                x1="0%" y1="0%" x2="100%" y2="85%">

                <stop offset="0%"
                    stop-color="${color}"
                    stop-opacity="0.95"/>

                <stop offset="45%"
                    stop-color="${color}"
                    stop-opacity="0.75"/>

                <stop offset="100%"
                    stop-color="${color}"
                    stop-opacity="0.38"/>

            </linearGradient>
        `;
    }

    // Отображение отдельной части тела.
    renderPart(part, data, percent) {
        const value = data[part.id]?.[percent];
        const color = this.color(value);
        const active = part.id === this.selected;

        const transform = part.mirror
            ? 'translate(340 0) scale(-1 1)'
            : '';

        return `
            <g data-part="${part.id}"
                role="button"
                tabindex="0"
                aria-pressed="${active}"
                aria-label="${part.name}: ${this.format(value)} процентов"
                class="anatomy-part"
                style="cursor:pointer">

                <g transform="${transform}">

                    <path
                        d="${part.path}"
                        fill="url(#gradient-${part.id})"
                        stroke="${active ? '#f1e5ff' : '#aaa1c5'}"
                        stroke-width="${active ? 1.8 : 1.1}"
                        stroke-linejoin="round"
                        stroke-linecap="round"/>

                    <path
                        d="${part.lines}"
                        fill="none"
                        stroke="#e2d6f7"
                        stroke-opacity="0.28"
                        stroke-width="1"
                        stroke-linejoin="round"
                        stroke-linecap="round"
                        pointer-events="none"/>

                </g>

                <path
                    d="${part.leader}"
                    fill="none"
                    stroke="${color}"
                    stroke-width="1"
                    opacity="0.8"
                    pointer-events="none"/>

                <text
                    x="${part.x}"
                    y="${part.y}"
                    text-anchor="middle"
                    fill="${color}"
                    font-size="17"
                    font-weight="500">

                    ${this.format(value)}${Number.isFinite(value) ? '%' : ''}

                </text>

            </g>
        `;
    }

    update() {
        const latest = this.store.getLatest();
        const previous = this.store.getPrevious();

        const data = latest?.segments ?? {};
        const old = previous?.segments ?? {};

        const key = this.mode;
        const percent = key + 'Percent';

        this.buttons.forEach((button, i) => {
            const active = i === (key === 'muscle' ? 0 : 1);

            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));

            button.style.background = active
                ? '#50416e'
                : 'transparent';
        });

        this.map.style.display = 'flex';
        this.map.style.flexDirection = 'column';
        this.map.style.justifyContent = 'center';
        this.map.style.gap = '12px';

        // Анатомическая SVG-модель.
        this.map.innerHTML = `
            <svg
                viewBox="0 0 340 550"
                style="width:100%;max-height:480px;overflow:visible"
                aria-label="Сегменты тела">

                <defs>

                    <linearGradient id="head-gradient"
                        x1="0%" y1="0%" x2="100%" y2="100%">

                        <stop offset="0%" stop-color="#65617e"/>
                        <stop offset="100%" stop-color="#302c42"/>

                    </linearGradient>

                    ${this.parts.map(part =>
                        this.gradient(
                            part.id,
                            this.color(data[part.id]?.[percent])
                        )
                    ).join('')}

                </defs>

                <style>
                    .anatomy-part:hover {
                        filter: brightness(1.18);
                    }

                    .anatomy-part:focus-visible {
                        outline: none;
                        filter: brightness(1.3);
                    }
                </style>

                <!-- Шея -->
                <path
                    d="M 154 60
                       L 153 76
                       Q 148 86 135 91
                       L 170 106
                       L 205 91
                       Q 192 86 187 76
                       L 186 60 Z"
                    fill="url(#head-gradient)"
                    stroke="#aaa1c5"
                    stroke-width="1.1"/>

                <!-- Голова -->
                <path
                    d="M 170 12
                       C 151 12 145 25 146 41
                       Q 140 38 142 49
                       Q 143 56 149 58
                       C 152 69 160 78 170 80
                       C 180 78 188 69 191 58
                       Q 197 56 198 49
                       Q 200 38 194 41
                       C 195 25 189 12 170 12 Z"
                    fill="url(#head-gradient)"
                    stroke="#aaa1c5"
                    stroke-width="1.2"/>

                <!-- Анатомические линии шеи -->
                <path
                    d="M 156 77 L 170 101 L 184 77"
                    fill="none"
                    stroke="#aaa1c5"
                    stroke-width="0.8"
                    opacity="0.45"/>

                <!-- Ноги -->
                ${this.parts
                    .filter(part => part.id.endsWith('Leg'))
                    .map(part => this.renderPart(part, data, percent))
                    .join('')}

                <!-- Руки -->
                ${this.parts
                    .filter(part => part.id.endsWith('Arm'))
                    .map(part => this.renderPart(part, data, percent))
                    .join('')}

                <!-- Туловище -->
                ${this.renderPart(
                    this.parts.find(part => part.id === 'trunk'),
                    data,
                    percent
                )}

            </svg>
        `;

        // Легенда цветов.
        const legend = document.createElement('div');

        legend.style.cssText = `
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 8px 14px;
            font-size: 11px;
        `;

        legend.innerHTML = `
            <span>
                <span style="color:#c38bf5">●</span>
                Выше референса
            </span>

            <span>
                <span style="color:#8980d8">●</span>
                В пределах
            </span>

            <span>
                <span style="color:#e6a05d">●</span>
                Ниже референса
            </span>
        `;

        this.map.append(legend);

        // Значение выбранного сегмента.
        const detail = document.createElement('p');

        const name = this.parts.find(
            part => part.id === this.selected
        ).name;

        const value = data[this.selected]?.[key];

        detail.textContent = `${name}: ${
            Number.isFinite(value)
                ? this.format(value) + ' кг'
                : 'нет данных'
        }`;

        detail.style.textAlign = 'center';

        this.map.append(detail);

        const note = document.createElement('p');

        note.textContent =
            'Цветовые границы 90–110% условные, для демонстрации.';

        note.style.fontSize = '12px';
        note.style.textAlign = 'center';
        note.style.opacity = '0.65';

        this.map.append(note);

        // Таблица сегментов.
        this.parts.forEach((part, i) => {
            const value = data[part.id]?.[key];

            this.rows[i].cells[1].textContent =
                Number.isFinite(value)
                    ? this.format(value) + ' кг'
                    : '—';

            this.rows[i].cells[2].textContent =
                this.delta(value, old[part.id]?.[key], 'кг');
        });

        // Общая динамика измерений.
        this.summary.style.whiteSpace = 'pre-line';

        this.summary.textContent = latest && previous
            ? [
                `Вес: ${this.delta(latest.weight, previous.weight, 'кг')}`,
                `Жир: ${this.delta(latest.fat, previous.fat, 'п.п.')}`,
                `Мышцы: ${this.delta(latest.muscle, previous.muscle, 'кг')}`,
                `Вода: ${this.delta(latest.water, previous.water, 'л')}`
            ].join('\n\n')
            : 'Добавь замеры для сравнения результатов';
    }

    destroy() {
        this.controller.abort();
        this.map.replaceChildren();
    }
}
