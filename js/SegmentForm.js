
export default class SegmentForm {

    constructor(button) {
        this.button = button;
        this.values = {};
        this.dialog = null;

        this.segments = [
            { id: 'leftArm', name: 'Левая рука' },
            { id: 'rightArm', name: 'Правая рука' },
            { id: 'trunk', name: 'Туловище' },
            { id: 'leftLeg', name: 'Левая нога' },
            { id: 'rightLeg', name: 'Правая нога' }
        ];

        this.fields = [
            { id: 'muscle', name: 'Безжировая масса, кг' },
            { id: 'musclePercent', name: 'Референс, %' },
            { id: 'fat', name: 'Жир, кг' },
            { id: 'fatPercent', name: 'Референс, %' }
        ];

        this.render();

        this.openHandler = () => this.open();

        this.button.addEventListener(
            'click', this.openHandler
        );
    }

    render() {
        this.dialog = document.createElement('dialog');
        this.dialog.className = 'segment-dialog';

        this.dialog.innerHTML = `
            <form id="segment-form">

                <div class="segment-header">
                    <h2>Сегменты тела</h2>
                    <button type="button"
                        class="segment-close"
                        aria-label="Закрыть">×</button>
                </div>

                <p class="segment-description">
                    Введи показатели из отчёта InBody
                </p>

                <div class="table-wrapper">
                    <table class="segment-input-table">
                        <thead>
                            <tr>
                                <th>Сегмент</th>
                                ${this.fields.map(field => `
                                    <th>${field.name}</th>
                                `).join('')}
                            </tr>
                        </thead>

                        <tbody>
                            ${this.segments.map(segment => `
                                <tr>
                                    <td>${segment.name}</td>

                                    ${this.fields.map(field => `
                                        <td>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                name="${segment.id}-${field.id}"
                                                aria-label="${segment.name}: ${field.name}"
                                                placeholder="—"
                                                required
                                            >
                                        </td>
                                    `).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <p class="segment-description">
                    Проценты переноси из отчёта InBody,
                    не рассчитывая их самостоятельно.
                </p>

                <div class="segment-actions">
                    <button type="button"
                        class="segment-cancel">
                        Отмена
                    </button>

                    <button type="submit"
                        class="segment-save">
                        Сохранить сегменты
                    </button>
                </div>

            </form>
        `;

        document.body.append(this.dialog);

        this.form = this.dialog.querySelector('form');

        this.form.onsubmit = event => {
            event.preventDefault();
            this.save();
        };

        this.dialog.querySelector(
            '.segment-close'
        ).onclick = () => this.dialog.close();

        this.dialog.querySelector(
            '.segment-cancel'
        ).onclick = () => this.dialog.close();
    }

    open() {
        this.form.reset();

        this.segments.forEach(segment => {
            this.fields.forEach(field => {

                const input = this.form.elements[
                    `${segment.id}-${field.id}`
                ];

                input.value =
                    this.values[segment.id]?.[field.id] ?? '';
            });
        });

        this.dialog.showModal();
    }

    save() {
        const data = new FormData(this.form);

        this.values = {};

        this.segments.forEach(segment => {

            this.values[segment.id] = {};

            this.fields.forEach(field => {

                const name = `${segment.id}-${field.id}`;

                this.values[segment.id][field.id] =
                    Number(data.get(name));
            });
        });

        this.button.textContent = '✓ Сегменты заполнены';

        this.dialog.close();
    }

    getValues() {
        return structuredClone(this.values);
    }

    reset() {
        this.values = {};
        this.form.reset();
        this.button.textContent = 'Сегменты тела';
    }

    destroy() {
        this.button.removeEventListener(
            'click', this.openHandler
        );

        this.form.onsubmit = null;

        this.dialog.querySelector(
            '.segment-close'
        ).onclick = null;

        this.dialog.querySelector(
            '.segment-cancel'
        ).onclick = null;

        this.dialog.remove();
    }
}
