
// Сервис автоматического перевода текстов.
export default class TranslationService {

    constructor() {
        this.api = 'https://api.mymemory.translated.net/get';
        this.prefix = 'inbody-translation-v1:';
    }

    // Разделение длинного текста с учётом лимита API.
    splitText(text) {
        const encoder = new TextEncoder();
        const chunks = [];
        let current = '';

        for (const word of text.split(/\s+/)) {
            const next = current
                ? `${current} ${word}`
                : word;

            if (encoder.encode(next).length > 450) {
                if (current) chunks.push(current);

                current = '';

                for (const char of word) {
                    if (encoder.encode(current + char).length > 450) {
                        chunks.push(current);
                        current = '';
                    }

                    current += char;
                }
            } else {
                current = next;
            }
        }

        if (current) chunks.push(current);

        return chunks;
    }

    // Перевод текста на русский язык.
    async translate(text, signal) {

        if (!text || !text.trim()) return text;

        const key = this.prefix + text;

        try {
            const cached = localStorage.getItem(key);

            if (cached !== null) return cached;

        } catch {
            // Продолжаем без кеша.
        }

        try {
            const chunks = this.splitText(text);
            const translatedParts = [];

            for (const chunk of chunks) {

                if (signal?.aborted) return text;

                const url = new URL(this.api);

                url.searchParams.set('q', chunk);
                url.searchParams.set('langpair', 'en|ru');

                const response = await fetch(url, {
                    signal
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const data = await response.json();

                if (
                    Number(data.responseStatus) !== 200 ||
                    data.quotaFinished
                ) {
                    throw new Error('Перевод недоступен');
                }

                const translated =
                    data.responseData?.translatedText;

                if (!translated ||
                    /MYMEMORY WARNING/i.test(translated)) {
                    throw new Error('Перевод не получен');
                }

                translatedParts.push(translated);
            }

            const result = translatedParts.join(' ');

            try {
                localStorage.setItem(key, result);
            } catch {
                // Если хранилище недоступно,
                // используем перевод без сохранения.
            }

            return result;

        } catch (error) {

            if (!signal?.aborted) {
                console.warn('Ошибка перевода:', error);
            }

            return text;
        }
    }
}
