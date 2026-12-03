
// Базовый класс для всех виджетов

export default class UIComponent {

    constructor({ id, title, onClose }) {
        this.id = id;
        this.title = title;
        this.onClose = onClose;

        this.element = null;
        this.content = null;
        this.minimized = false;
        this.listeners = [];
    }

    // Создание виджета

    render() {
        if (this.element) {
            return this.element;
        }

        this.element = document.createElement('article');
        this.element.className = 'widget';
        this.element.id = this.id;

        const header = document.createElement('div');
        header.className = 'widget-header';

        const title = document.createElement('h2');
        title.textContent = this.title;

        const controls = document.createElement('div');
        controls.className = 'widget-controls';

        const minimizeButton = document.createElement('button');
        minimizeButton.type = 'button';
        minimizeButton.textContent = '−';
        minimizeButton.setAttribute('aria-label', 'Свернуть виджет');
        minimizeButton.setAttribute('aria-expanded', 'true');

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.textContent = '×';
        closeButton.setAttribute('aria-label', 'Удалить виджет');

        this.content = document.createElement('div');
        this.content.className = 'widget-content';
        this.content.id = `${this.id}-content`;

        minimizeButton.setAttribute(
            'aria-controls', this.content.id
        );

        this.listen(minimizeButton, 'click', () => {
            this.minimize();

            minimizeButton.textContent =
                this.minimized ? '+' : '−';

            minimizeButton.setAttribute(
                'aria-expanded', String(!this.minimized)
            );

            minimizeButton.setAttribute(
                'aria-label',
                this.minimized
                    ? 'Развернуть виджет'
                    : 'Свернуть виджет'
            );
        });

        this.listen(closeButton, 'click', () => {
            this.close();
        });

        controls.append(minimizeButton, closeButton);
        header.append(title, controls);

        this.element.append(header, this.content);

        return this.element;
    }

    // Добавление обработчика события

    listen(element, event, handler) {
        element.addEventListener(event, handler);

        this.listeners.push({
            element,
            event,
            handler
        });
    }

    // Сворачивание виджета

    minimize() {
        this.minimized = !this.minimized;
        this.content.hidden = this.minimized;
    }

    // Закрытие виджета

    close() {
        if (this.onClose) {
            this.onClose(this.id);
        } else {
            this.destroy();
        }
    }

    // Удаление виджета и обработчиков

    destroy() {
        this.listeners.forEach(item => {
            item.element.removeEventListener(
                item.event,
                item.handler
            );
        });

        this.listeners = [];

        if (this.element) {
            this.element.remove();
        }

        this.element = null;
        this.content = null;
        this.minimized = false;
    }
}
