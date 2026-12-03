
// Хранилище замеров InBody

export default class MeasurementStore extends EventTarget {

    #storageKey = 'inbody-measurements';
    #measurements = [];

    constructor() {
        super();
        this.load();
    }

    // Загрузка сохранённых данных

    load() {
        try {
            const saved = localStorage.getItem(
                this.#storageKey
            );

            const parsed = saved ? JSON.parse(saved) : [];

            this.#measurements = Array.isArray(parsed)
                ? parsed
                : [];

        } catch (error) {
            console.error('Ошибка загрузки:', error);
            this.#measurements = [];
        }
    }

    // Сохранение данных

    save() {
        localStorage.setItem(
            this.#storageKey,
            JSON.stringify(this.#measurements)
        );

        this.dispatchEvent(new Event('change'));
    }

    // Добавление нового замера

    add(measurement) {
        const newMeasurement = {
            ...measurement,
            id: crypto.randomUUID()
        };

        this.#measurements.push(newMeasurement);

        this.#measurements.sort((a, b) =>
            a.date.localeCompare(b.date)
        );

        this.save();

        return newMeasurement;
    }

    // Удаление замера

    remove(id) {
        this.#measurements = this.#measurements.filter(
            item => item.id !== id
        );

        this.save();
    }

    // Получение всех замеров

    getAll() {
        return structuredClone(this.#measurements);
    }

    // Получение последнего замера

    getLatest() {
        return this.getAll().at(-1) || null;
    }

    // Получение предыдущего замера

    getPrevious() {
        return this.getAll().at(-2) || null;
    }
}
