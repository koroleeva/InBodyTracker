
export default class NutritionService {

    constructor() {
        this.api =
            'https://nutraplanner.com/api/public/v1/calculators/';
    }

    // Отправка запроса к API

    async request(endpoint, params, signal) {

        const url = new URL(this.api + endpoint);

        url.search = new URLSearchParams(params).toString();

        const response = await fetch(url, { signal });

        if (!response.ok) {
            throw new Error(`Ошибка API: ${response.status}`);
        }

        if (response.status === 204) return null;
        return await response.json();
    }

    // Расчёт суточных энергозатрат

    async getTDEE(measurement, profile, signal) {

        return await this.request('tdee', {
            sex: profile.sex,
            age: profile.age,
            weight_kg: measurement.weight,
            height_cm: profile.height,
            activity: profile.activity,
            formula: 'katch_mcardle',
            body_fat_pct: measurement.fat
        }, signal);
    }

    // Расчёт белков, жиров и углеводов

    async getMacros(calories, signal) {

        return await this.request('macros', {
            calories,
            split: 'high_protein'
        }, signal);
    }

    // Расчёт питания в зависимости от цели

    async calculate(measurement, profile, goal, signal) {

        const energy = await this.getTDEE(
            measurement,
            profile,
            signal
        );

        if (energy == null || (typeof energy === 'object' && Object.keys(energy).length === 0)) return null;

        const coefficients = {
            lose: 0.9,
            gain: 1.1,
            maintain: 1
        };

        const coefficient = coefficients[goal];

        if (!coefficient) {
            throw new Error('Неизвестная цель');
        }

        if (!Number.isFinite(energy.tdee_kcal) ||
            energy.tdee_kcal <= 0 || !Number.isFinite(energy.bmr_kcal) || energy.bmr_kcal <= 0) {
            throw new Error('Некорректный ответ API');
        }

        const calories = Math.round(
            energy.tdee_kcal * coefficient
        );

        const macros = await this.getMacros(
            calories,
            signal
        );

        if (macros == null || (typeof macros === 'object' && Object.keys(macros).length === 0)) return null;

        const values = [
            macros.protein_g,
            macros.fat_g,
            macros.carbs_g
        ];

        if (!values.every(value =>
            Number.isFinite(value) && value >= 0
        ) || !values.some(value => value > 0)) {
            throw new Error('Некорректные значения БЖУ');
        }

        return {
            bmr: energy.bmr_kcal,
            tdee: energy.tdee_kcal,
            calories,
            protein: macros.protein_g,
            fat: macros.fat_g,
            carbs: macros.carbs_g,
            goal
        };
    }
}
