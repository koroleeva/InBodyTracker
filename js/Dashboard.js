
// Класс управления дашбордом

export default class Dashboard {

    #widgets = [];
    #registry = new Map();
    #counter = 0;

    constructor(container) {
        this.container = container;
    }

    // Регистрация нового типа виджета

    registerWidget(type, WidgetClass, title, container) {
        this.#registry.set(type, {
            WidgetClass,
            title,
            container
        });
    }

    // Добавление виджета

    addWidget(widgetType, options = {}) {
        const config = this.#registry.get(widgetType);

        if (!config) {
            console.error('Неизвестный тип виджета');
            return;
        }

        const widget = new config.WidgetClass({
            ...options,
            id: `${widgetType}-${++this.#counter}`,
            title: config.title,
            onClose: id => this.removeWidget(id)
        });

        const container =
            config.container || this.container;

        container.appendChild(widget.render());

        this.#widgets.push(widget);

        return widget;
    }

    // Удаление виджета

    removeWidget(widgetId) {
        const index = this.#widgets.findIndex(
            widget => widget.id === widgetId
        );

        if (index === -1) {
            return;
        }

        const widget = this.#widgets[index];
        const restoreFocus = widget.element?.contains(document.activeElement);
        widget.destroy();
        if (restoreFocus) document.querySelector('#add-widget')?.focus();
        this.#widgets.splice(index, 1);
    }

    // Получение списка активных виджетов

    getWidgets() {
        return [...this.#widgets];
    }

    // Удаление всех виджетов

    destroy() {
        this.#widgets.forEach(widget => {
            widget.destroy();
        });

        this.#widgets = [];
    }
}
