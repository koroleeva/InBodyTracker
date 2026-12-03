
import UIComponent from './UIComponent.js';

export default class MetricWidget extends UIComponent {

    constructor(config) {
        super(config);

        this.store = config.store;
        this.metric = config.metric;
        this.unit = config.unit;
        this.color = config.color;
    }

    render() {
        if (this.element) {
            return this.element;
        }

        super.render();

        this.listen(this.store, 'change', () => {
            this.update();
        });

        this.update();

        return this.element;
    }

    update() {
        const measurements = this.store.getAll();
        const latest = this.store.getLatest();
        const previous = this.store.getPrevious();

        this.content.replaceChildren();

        // Текущее значение

        const value = document.createElement('div');
        value.className = 'metric';

        value.textContent = latest
            ? `${latest[this.metric]} ${this.unit}`
            : `— ${this.unit}`;

        this.content.append(value);

        // Изменение относительно предыдущего замера

        const change = document.createElement('p');
        change.className = 'metric-change';

        if (latest && previous) {
            const difference =
                latest[this.metric] - previous[this.metric];

            const sign = difference > 0 ? '+' : '';

            const changeUnit =
                this.metric === 'fat' ? 'п.п.' : this.unit;

            change.textContent =
                `${sign}${difference.toFixed(1)} ${changeUnit}`;

            change.style.color = this.color;

        } else {
            change.textContent = 'Недостаточно данных для сравнения';
        }

        this.content.append(change);

        // График

        const chart = document.createElement('div');
        chart.className = 'metric-chart';

        if (measurements.length === 0) {
            chart.textContent = 'Добавь первый замер';
        } else {
            chart.append(this.createChart(measurements));
        }

        this.content.append(chart);
    }

    createChart(measurements) {
        const ns = 'http://www.w3.org/2000/svg';

        const svg = document.createElementNS(ns, 'svg');

        svg.setAttribute('viewBox', '0 0 300 110');
        svg.setAttribute('role', 'img');
        svg.setAttribute(
            'aria-label',
            `График: ${this.title}`
        );

        const values = measurements.map(
            item => item[this.metric]
        );

        const min = Math.min(...values) - 0.5;
        const max = Math.max(...values) + 0.5;

        const points = values.map((value, index) => {

            const x = values.length === 1
                ? 150
                : 12 + index * 276 / (values.length - 1);

            const y = 80 -
                (value - min) / (max - min) * 65;

            return { x, y };
        });

        // Горизонтальные линии сетки

        for (let y = 15; y <= 80; y += 22) {
            const line = document.createElementNS(ns, 'line');

            line.setAttribute('x1', '0');
            line.setAttribute('x2', '300');
            line.setAttribute('y1', y);
            line.setAttribute('y2', y);
            line.setAttribute('stroke', '#ffffff12');

            svg.append(line);
        }

        // Линия графика

        const polyline = document.createElementNS(
            ns, 'polyline'
        );

        polyline.setAttribute(
            'points',
            points.map(p => `${p.x},${p.y}`).join(' ')
        );

        polyline.setAttribute('fill', 'none');
        polyline.setAttribute('stroke', this.color);
        polyline.setAttribute('stroke-width', '2.5');
        polyline.setAttribute('stroke-linejoin', 'round');

        svg.append(polyline);

        // Точки замеров

        points.forEach((point, index) => {

            const circle = document.createElementNS(
                ns, 'circle'
            );

            circle.setAttribute('cx', point.x);
            circle.setAttribute('cy', point.y);
            circle.setAttribute('r', '3.5');
            circle.setAttribute('fill', this.color);

            const tooltip = document.createElementNS(
                ns, 'title'
            );

            tooltip.textContent =
                `${measurements[index].date}: ` +
                `${values[index]} ${this.unit}`;

            circle.append(tooltip);
            svg.append(circle);
        });

        // Даты под графиком

        const addDate = (date, x, anchor) => {
            const text = document.createElementNS(ns, 'text');

            text.setAttribute('x', x);
            text.setAttribute('y', '103');
            text.setAttribute('fill', '#a5a3bc');
            text.setAttribute('font-size', '10');
            text.setAttribute('text-anchor', anchor);

            text.textContent = date
                .split('-')
                .reverse()
                .slice(0, 2)
                .join('.');

            svg.append(text);
        };

        addDate(measurements[0].date, 12, 'start');

        if (measurements.length > 1) {
            addDate(
                measurements.at(-1).date,
                288,
                'end'
            );
        }

        return svg;
    }
}
