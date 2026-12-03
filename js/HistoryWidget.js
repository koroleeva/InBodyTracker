
import UIComponent from './UIComponent.js';

export default class HistoryWidget extends UIComponent {

    constructor(config) {
        super(config);
        this.store = config.store;
    }

    render() {
        if (this.element) {
            return this.element;
        }

        super.render();

        this.listen(this.store, 'change', () => {
            this.update();
        });

        // Один обработчик для всех кнопок удаления

        this.listen(this.content, 'click', event => {

            const button = event.target.closest(
                '[data-delete-id]'
            );

            if (!button) {
                return;
            }

            if (confirm('Удалить этот замер?')) {
                this.store.remove(button.dataset.deleteId);
            }
        });

        this.update();

        return this.element;
    }

    update() {
        const measurements = this.store.getAll().reverse();

        this.content.replaceChildren();

        if (measurements.length === 0) {
            const message = document.createElement('p');

            message.textContent =
                'Пока нет сохранённых замеров';

            this.content.append(message);
            return;
        }

        const wrapper = document.createElement('div');
        wrapper.className = 'table-wrapper';

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const header = document.createElement('tr');

        const columns = [
            'Дата',
            'Вес, кг',
            'Жир, %',
            'Мышцы, кг',
            'Вода, л',
            'Действия'
        ];

        columns.forEach(name => {
            const th = document.createElement('th');
            th.textContent = name;
            th.scope = 'col';
            header.append(th);
        });

        thead.append(header);
        table.append(thead);

        const tbody = document.createElement('tbody');

        measurements.forEach(item => {

            const row = document.createElement('tr');

            const values = [
                item.date.split('-').reverse().join('.'),
                item.weight,
                item.fat,
                item.muscle,
                item.water
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.append(cell);
            });

            const actions = document.createElement('td');

            const button = document.createElement('button');

            button.type = 'button';
            button.textContent = 'Удалить';
            button.className = 'delete-button';
            button.dataset.deleteId = item.id;

            actions.append(button);
            row.append(actions);

            tbody.append(row);
        });

        table.append(tbody);
        wrapper.append(table);

        this.content.append(wrapper);
    }
}
